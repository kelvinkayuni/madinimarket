begin;

create schema if not exists private;

alter table public.account_subscriptions
  add column if not exists website_user_id_snapshot uuid,
  add column if not exists account_display_name text,
  add column if not exists account_username text;

update public.account_subscriptions as subscription
set website_user_id_snapshot = coalesce(subscription.website_user_id_snapshot, subscription.website_user_id),
    account_display_name = coalesce(subscription.account_display_name, account.display_name),
    account_username = coalesce(subscription.account_username, account.username)
from public.website_accounts as account
where account.id = subscription.website_user_id;

alter table public.account_subscriptions
  alter column website_user_id drop not null,
  drop constraint if exists account_subscriptions_website_user_id_fkey,
  add constraint account_subscriptions_website_user_id_fkey
    foreign key (website_user_id) references public.website_accounts (id) on delete set null;

alter table public.marketplace_orders
  add column if not exists buyer_id_snapshot uuid;

update public.marketplace_orders
set buyer_id_snapshot = buyer_id
where buyer_id is not null and buyer_id_snapshot is null;

alter table public.marketplace_orders
  alter column buyer_id drop not null,
  drop constraint if exists marketplace_orders_buyer_id_fkey,
  add constraint marketplace_orders_buyer_id_fkey
    foreign key (buyer_id) references public.website_accounts (id) on delete set null;

alter table public.marketplace_order_items
  add column if not exists seller_id_snapshot uuid;

update public.marketplace_order_items
set seller_id_snapshot = seller_id
where seller_id is not null and seller_id_snapshot is null;

alter table public.marketplace_private_offer_threads
  add column if not exists request_id_snapshot bigint;

update public.marketplace_private_offer_threads
set request_id_snapshot = request_id
where request_id is not null and request_id_snapshot is null;

alter table public.marketplace_private_offer_threads
  alter column request_id drop not null,
  alter column buyer_id drop not null,
  alter column seller_id drop not null,
  drop constraint if exists marketplace_private_offer_threads_request_id_fkey,
  drop constraint if exists marketplace_private_offer_threads_buyer_id_fkey,
  drop constraint if exists marketplace_private_offer_threads_seller_id_fkey,
  add constraint marketplace_private_offer_threads_request_id_fkey
    foreign key (request_id) references public.buy_requests (id) on delete set null,
  add constraint marketplace_private_offer_threads_buyer_id_fkey
    foreign key (buyer_id) references public.website_accounts (id) on delete set null,
  add constraint marketplace_private_offer_threads_seller_id_fkey
    foreign key (seller_id) references public.website_accounts (id) on delete set null;

create or replace function private.preserve_account_financial_history()
returns trigger
language plpgsql
security definer
set search_path = ''
as $preserve_account_financial_history$
begin
  update public.account_subscriptions
  set website_user_id_snapshot = coalesce(website_user_id_snapshot, old.id),
      account_display_name = coalesce(account_display_name, old.display_name),
      account_username = coalesce(account_username, old.username)
  where website_user_id = old.id and paid_at is not null;

  delete from public.account_subscriptions
  where website_user_id = old.id and paid_at is null;

  update public.marketplace_orders
  set buyer_id_snapshot = coalesce(buyer_id_snapshot, old.id)
  where buyer_id = old.id;

  update public.marketplace_order_items
  set seller_id_snapshot = coalesce(seller_id_snapshot, old.id)
  where seller_id = old.id;

  update public.marketplace_private_offer_threads
  set request_id_snapshot = coalesce(request_id_snapshot, request_id),
      buyer_deleted_at = case
        when buyer_id = old.id then coalesce(buyer_deleted_at, now())
        else buyer_deleted_at
      end,
      seller_deleted_at = case
        when seller_id = old.id then coalesce(seller_deleted_at, now())
        else seller_deleted_at
      end,
      state = case
        when state not in ('ordered', 'closed') then 'closed'
        else state
      end,
      closed_at = case
        when state not in ('ordered', 'closed') then coalesce(closed_at, now())
        else closed_at
      end,
      close_reason = case
        when state not in ('ordered', 'closed') then 'account_deleted'
        else close_reason
      end,
      updated_at = now()
  where buyer_id = old.id or seller_id = old.id;

  update public.marketplace_private_offers as offer
  set status = 'closed'
  where offer.status in ('pending', 'accepted', 'awaiting_buyer_checkout')
    and exists (
      select 1
      from public.marketplace_private_offer_threads as thread
      where thread.id = offer.thread_id
        and (thread.buyer_id = old.id or thread.seller_id = old.id)
    );

  return old;
end;
$preserve_account_financial_history$;

drop trigger if exists preserve_account_financial_history on public.website_accounts;

create trigger preserve_account_financial_history
before delete on public.website_accounts
for each row
execute function private.preserve_account_financial_history();

commit;
