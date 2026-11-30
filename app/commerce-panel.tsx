"use client";

import { FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import Image from "next/image";
import PrivateOfferForm from "./private-offer-form";
import { fetchWithWebsiteSession } from "@/lib/client-website-session";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase";

function CommerceDialogScrollIndicator() {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const scrollRootRef = useRef<HTMLElement | null>(null);

  const updateScrollIndicator = useCallback(() => {
    const scrollRoot = scrollRootRef.current;
    const track = indicatorRef.current;
    const thumb = track?.querySelector<HTMLElement>(".commerce-dialog-scrollbar-thumb");
    if (!scrollRoot || !track || !thumb) return;

    const scrollRange = scrollRoot.scrollHeight - scrollRoot.clientHeight;
    const trackHeight = track.clientHeight;
    const canScroll = scrollRange > 1 && trackHeight > 0;
    track.dataset.visible = String(canScroll);
    track.setAttribute("aria-valuemax", String(Math.ceil(scrollRange)));
    track.setAttribute("aria-valuenow", String(Math.round(scrollRoot.scrollTop)));
    if (!canScroll) return;

    const thumbHeight = Math.min(trackHeight, Math.max(44, trackHeight * scrollRoot.clientHeight / scrollRoot.scrollHeight));
    const thumbTravel = trackHeight - thumbHeight;
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${scrollRoot.scrollTop / scrollRange * thumbTravel}px)`;
  }, []);

  useEffect(() => {
    const indicator = indicatorRef.current;
    const scrollRoot = indicator?.closest<HTMLElement>(".dialog-panel");
    const content = scrollRoot?.querySelector(".commerce-panel");
    if (!indicator || !scrollRoot || !content) return;

    scrollRootRef.current = scrollRoot;
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateScrollIndicator);
    observer?.observe(scrollRoot);
    observer?.observe(content);
    scrollRoot.addEventListener("scroll", updateScrollIndicator);
    scrollRoot.addEventListener("load", updateScrollIndicator, true);
    window.addEventListener("resize", updateScrollIndicator);
    updateScrollIndicator();
    return () => {
      observer?.disconnect();
      scrollRoot.removeEventListener("scroll", updateScrollIndicator);
      scrollRoot.removeEventListener("load", updateScrollIndicator, true);
      window.removeEventListener("resize", updateScrollIndicator);
      scrollRootRef.current = null;
    };
  }, [updateScrollIndicator]);

  const scrollToPointer = (clientY: number) => {
    const scrollRoot = scrollRootRef.current;
    const track = indicatorRef.current;
    const thumb = track?.querySelector<HTMLElement>(".commerce-dialog-scrollbar-thumb");
    if (!scrollRoot || !track || !thumb) return;

    const scrollRange = scrollRoot.scrollHeight - scrollRoot.clientHeight;
    const trackRect = track.getBoundingClientRect();
    const thumbTravel = trackRect.height - thumb.offsetHeight;
    if (scrollRange <= 0 || thumbTravel <= 0) return;

    const position = Math.min(1, Math.max(0, (clientY - trackRect.top - thumb.offsetHeight / 2) / thumbTravel));
    scrollRoot.scrollTop = position * scrollRange;
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const scrollRoot = scrollRootRef.current;
    if (!scrollRoot) return;

    const step = Math.max(40, scrollRoot.clientHeight * 0.1);
    switch (event.key) {
      case "ArrowDown":
        scrollRoot.scrollTop += step;
        break;
      case "ArrowUp":
        scrollRoot.scrollTop -= step;
        break;
      case "PageDown":
        scrollRoot.scrollTop += scrollRoot.clientHeight * 0.9;
        break;
      case "PageUp":
        scrollRoot.scrollTop -= scrollRoot.clientHeight * 0.9;
        break;
      case "Home":
        scrollRoot.scrollTop = 0;
        break;
      case "End":
        scrollRoot.scrollTop = scrollRoot.scrollHeight;
        break;
      default:
        return;
    }
    event.preventDefault();
    updateScrollIndicator();
  };

  return <div
    className="commerce-dialog-scrollbar"
    ref={indicatorRef}
    role="scrollbar"
    aria-label="Orders and Cart panel scroll"
    aria-controls="commerce-dialog-scroll-region"
    aria-orientation="vertical"
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={0}
    data-visible="false"
    tabIndex={0}
    onKeyDown={handleKeyDown}
    onPointerDown={(event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      scrollToPointer(event.clientY);
    }}
    onPointerMove={(event) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) scrollToPointer(event.clientY);
    }}
    onPointerUp={(event) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }}
    onPointerCancel={(event) => {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }}
  >
    <div className="commerce-dialog-scrollbar-thumb" aria-hidden="true" />
  </div>;
}

function PrivateOfferScrollPanel({ children }: { children: ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  const updateScrollIndicator = useCallback(() => {
    const viewport = scrollRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!viewport || !track || !thumb) return;

    const scrollRange = viewport.scrollHeight - viewport.clientHeight;
    const trackHeight = track.clientHeight;
    const canScroll = scrollRange > 1 && trackHeight > 0;
    track.dataset.visible = String(canScroll);
    if (!canScroll) return;

    const thumbHeight = Math.min(trackHeight, Math.max(24, trackHeight * viewport.clientHeight / viewport.scrollHeight));
    const thumbTravel = trackHeight - thumbHeight;
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${viewport.scrollTop / scrollRange * thumbTravel}px)`;
  }, []);

  useEffect(() => {
    const viewport = scrollRef.current;
    const content = viewport?.firstElementChild;
    if (!viewport || !content) return;

    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateScrollIndicator);
    observer?.observe(viewport);
    observer?.observe(content);
    viewport.addEventListener("load", updateScrollIndicator, true);
    window.addEventListener("resize", updateScrollIndicator);
    updateScrollIndicator();
    return () => {
      observer?.disconnect();
      viewport.removeEventListener("load", updateScrollIndicator, true);
      window.removeEventListener("resize", updateScrollIndicator);
    };
  }, [updateScrollIndicator]);

  return <div className="commerce-private-offer">
    <div className="commerce-private-offer-scroll-shell">
      <div
        className="commerce-private-offer-scroll"
        ref={scrollRef}
        onScroll={updateScrollIndicator}
        role="region"
        aria-label="Offer details"
        tabIndex={0}
      >
        <div className="commerce-private-offer-content">{children}</div>
      </div>
      <div className="commerce-private-scroll-track" ref={trackRef} data-visible="false" aria-hidden="true">
        <div className="commerce-private-scroll-thumb" ref={thumbRef} />
      </div>
    </div>
  </div>;
}

type Currency = "TZS" | "USD";
type CartListing = {
  id: number;
  mineral_name: string;
  color: string | null;
  comment: string | null;
  listing_type: string;
  weight: number;
  unit: string;
  price: number | string;
  currency: Currency;
  image_path: string | null;
  signed_image_url: string | null;
  seller_name: string;
  verified_seller: boolean;
  country: string;
  region: string;
  district: string;
  street: string;
  stone_certificate_path: string | null;
  status: string;
  is_active: boolean;
  marketplace_state: string;
};
type CartItem = { id: string; listing_id: number; listing: CartListing | null };
type OrderItem = {
  id: string;
  listing_id: number | null;
  private_offer_id?: string | null;
  mineral_name: string;
  weight: number;
  unit: string;
  total_price: string | number;
  seller_amount: string | number;
  platform_fee_amount: string | number;
  currency: Currency;
  status: string;
  seller_response_timed_out?: boolean;
  seller_response_deadline: string;
  seller_responded_at: string | null;
  shipping_carrier: string | null;
  tracking_number: string | null;
  shipment_group_key?: string | null;
  delivered_at: string | null;
  buyer_received_at?: string | null;
  disputed_at: string | null;
  dispute_reason: string | null;
  payout_reference: string | null;
  payout_group_key?: string | null;
  payout_receipt_url?: string | null;
  payout_bank_name?: string | null;
  payout_bank_account_number?: string | null;
  payout_bank_account_holder_name?: string | null;
  payout_bank_snapshot_at?: string | null;
  order?: {
    id: string;
    control_number: string;
    payment_status: string;
    payment_deadline: string | null;
    currency: Currency;
    buyer_name?: string;
    buyer_phone?: string;
    delivery_country?: string;
    delivery_region?: string;
    delivery_district?: string;
    delivery_address?: string;
  };
};
type BuyerOrder = {
  id: string;
  control_number: string;
  payment_status: string;
  payment_deadline: string | null;
  payment_reference: string | null;
  payment_note: string | null;
  total_amount: string | number;
  currency: Currency;
  seller_response_deadline: string;
  items: OrderItem[];
};
type PrivateOffer = {
  id: string;
  attempt_number: number;
  mineral_name: string;
  listing_type: string;
  weight: number;
  unit: string;
  smallest_stone_weight: number | null;
  largest_stone_weight: number | null;
  stone_weight_unit: string | null;
  color: string;
  shape: string;
  quality: string;
  country: string;
  region: string;
  district: string;
  seller_amount?: string | number;
  platform_fee_rate?: string | number;
  platform_fee_amount?: string | number;
  total_price: string | number;
  currency: Currency;
  status: string;
  availability_confirmed_at?: string | null;
  checkout_deadline?: string | null;
  signed_image_url: string | null;
  signed_certificate_url: string | null;
  certificate_file_name: string | null;
  certificate_content_type: string | null;
  decline_reason: string | null;
  decline_explanation: string | null;
};
type PrivateOfferThread = {
  id: string;
  request_id: number | null;
  side: "buyer" | "seller";
  state: string;
  close_reason: string | null;
  attempt_count: number;
  seller_username: string;
  request: { mineral_name: string; weight: string | number; unit: string; color: string; shape: string; quality: string; offer: string | number; currency: Currency; location: string } | null;
  offers: PrivateOffer[];
};
type CommerceData = {
  orderStatusChannel: string | null;
  profile: {
    display_name: string;
    email: string;
    phone: string | null;
    delivery_country: string | null;
    delivery_region: string | null;
    delivery_district: string | null;
    delivery_address: string | null;
  };
  cartItems: CartItem[];
  buyerOrders: BuyerOrder[];
  sellerItems: OrderItem[];
  buyerOrdersHasMore: boolean;
  sellerItemsHasMore: boolean;
  sellerOpenOrdersCount: number;
  buyerOpenOrdersCount: number;
  buyerHistoryCount: number;
  sellerHistoryItemCount: number;
  privateOffersCount: number;
  sellingCount: number;
  buyingCount: number;
  paymentMethods: { method: string; accountNumber: string }[];
  paymentInstructions: string;
  privateOffers: { threads: PrivateOfferThread[]; feeRate: number | null; usdEnabled: boolean };
};

type CommerceCounters = Pick<CommerceData, "sellerOpenOrdersCount" | "buyerOpenOrdersCount" | "privateOffersCount" | "sellingCount" | "buyingCount"> & {
  cartListingIds: number[];
};
type CommercePanelTab = "offers" | "cart" | "buying" | "selling";

function amount(value: number | string, currency: Currency) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: currency === "USD" ? 2 : 0,
  }).format(Number(value));
  return `${currency === "TZS" ? "TSh" : "$"} ${formatted}`;
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

const buyerShippedStatusLabel = "Your order has shipped. Confirm receipt. For a delivery issue, report it.";
const buyerDeliveredStatusLabel = "Carrier delivery confirmed. Confirm receipt. For a delivery problem, report it.";
const buyerReceiptConfirmedStatusLabel = "You confirmed receipt.";

function buyerOrderStatusLabel(order: BuyerOrder) {
  if (order.items.some((item) => item.status === "disputed")) return "disputed";
  if (order.items.some((item) => item.status === "refund_due")) return "refund due";
  if (order.items.some((item) => item.status === "payout_due")) return "Seller payout pending";
  if (order.items.some((item) => item.status === "delivered")) return buyerDeliveredStatusLabel;
  if (order.items.some((item) => item.status === "shipped" && item.buyer_received_at)) {
    return buyerReceiptConfirmedStatusLabel;
  }
  if (order.items.some((item) => item.status === "shipped")) return buyerShippedStatusLabel;
  if (order.items.length > 0 && order.items.every((item) => item.status === "payout_paid")) return "Completed. The seller has been paid.";
  const status = order.payment_status;
  if (status === "awaiting_sellers" || status === "awaiting_seller") return "Awaiting seller to confirm availability";
  if (status === "awaiting_payment") return "Awaiting you to pay";
  if (status === "payment_submitted") return "You submitted payment for verification";
  if (status === "paid") return "Your payment is verified. Awaiting seller to dispatch your order.";
  return statusLabel(status);
}

function privateOfferStatusLabel(status: string, side: "buyer" | "seller", closeReason?: string | null, threadState?: string) {
  if (threadState === "closed") {
    if (closeReason === "seller_withdrew_offer") return side === "seller" ? "You withdrew the offer · closed" : "Seller withdrew the offer · closed";
    if (closeReason === "buyer_closed_offer") return side === "buyer" ? "You closed the offer" : "Buyer closed the offer";
    if (closeReason === "buyer_checkout_expired") return "Checkout expired · offer closed · request reopened";
    if (closeReason === "buyer_cancelled_checkout") return "Checkout cancelled · offer closed · request reopened";
    if (closeReason === "buyer_accepted_another_offer") return "Buyer accepted another offer · closed";
    if (closeReason === "private_order_failed") return "Order failed · offer closed";
    return "Offer closed";
  }
  if (status === "pending") return side === "buyer" ? "New offer · review needed" : "Waiting for buyer response";
  if (status === "accepted") return side === "buyer" ? "Seller finalizing mineral details" : "Your confirmation is needed";
  if (status === "declined") return side === "buyer" ? "You declined this offer" : "Buyer declined your offer";
  if (status === "awaiting_buyer_checkout") return side === "buyer" ? "Accepted · checkout required" : "Buyer accepted · checkout pending";
  if (status === "ordered") return "Order placed · see My orders";
  if (status === "closed" && threadState === "open") return "Checkout cancelled · request reopened";
  if (status === "closed") return "Offer closed";
  return statusLabel(status);
}

function offerDifference(requestOffer: string | number, sellerOffer: string | number, currency: Currency, side: "buyer" | "seller") {
  const requested = Number(requestOffer);
  const seller = Number(sellerOffer);
  if (!Number.isFinite(requested) || !Number.isFinite(seller)) return null;
  const difference = seller - requested;
  if (difference === 0) return side === "seller"
    ? "Your offer matches the buyer’s original request."
    : "Seller offer matches your requested offer.";
  const absoluteDifference = amount(Math.abs(difference), currency);
  if (side === "seller") {
    return difference > 0
      ? `Your offer is ${absoluteDifference} higher than the buyer’s original request.`
      : `Your offer is ${absoluteDifference} lower than the buyer’s original request.`;
  }
  return difference > 0
    ? `Seller offer is ${absoluteDifference} higher than your request.`
    : `Seller offer is ${absoluteDifference} lower than your request.`;
}

const completedOrderItemStatuses = new Set(["unavailable", "payout_paid", "refunded", "expired", "cancelled"]);

function isBuyerOrderHistory(order: BuyerOrder) {
  if (["expired", "cancelled"].includes(order.payment_status)) return true;
  return order.payment_status === "paid" && order.items.length > 0 &&
    order.items.every((item) => completedOrderItemStatuses.has(item.status));
}

function buyerOrderHistoryLabel(order: BuyerOrder) {
  if (order.payment_status === "cancelled" &&
    order.items.some((item) => item.seller_response_timed_out)) {
    return "Availability not confirmed in time";
  }
  if (order.items.some((item) => item.status === "payout_paid")) return "Completed. The seller has been paid.";
  return ["expired", "cancelled"].includes(order.payment_status) ? statusLabel(order.payment_status) : "completed";
}

function orderItemStatusLabel(item: OrderItem) {
  if (item.seller_response_timed_out) return "Seller didn’t confirm availability in time";
  if (item.status === "unavailable") return "Seller confirmed unavailable";
  if (item.status === "payout_due") return "Seller payout pending";
  if (item.status === "payout_paid") return "Completed. The seller has been paid.";
  if (item.status === "refund_due") return "Refund due";
  if (item.status === "delivered") return buyerDeliveredStatusLabel;
  if (item.status === "shipped" && item.buyer_received_at) {
    return buyerReceiptConfirmedStatusLabel;
  }
  if (item.status === "shipped") return buyerShippedStatusLabel;
  return statusLabel(item.status);
}

function sellerOrderItemStatusLabel(item: OrderItem) {
  if (item.status === "awaiting_seller") return "Awaiting you to confirm availability";
  if (item.status === "awaiting_payment" || item.status === "payment_submitted") return "Awaiting buyer to pay";
  if (item.status === "paid") return "Buyer payment verified. Include this item in its order shipment.";
  if (item.status === "shipped") return "You submitted tracking details. Awaiting delivery confirmation.";
  if (item.status === "delivered") return "Order delivered. Awaiting buyer to confirm receipt.";
  if (item.status === "payout_due") return "Your payout is due";
  if (item.status === "payout_paid") return "Your payout has been sent, view receipt.";
  if (item.status === "refund_due") return "Refund due";
  return orderItemStatusLabel(item);
}

export default function CommercePanel({ onNotice, onCounters }: {
  onNotice: (message: string) => void;
  onCounters: (counts: CommerceCounters) => void;
}) {
  const [data, setData] = useState<CommerceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [activeTab, setActiveTab] = useState<CommercePanelTab>("buying");
  const [buyerOlderOrders, setBuyerOlderOrders] = useState<BuyerOrder[]>([]);
  const [sellerOlderItems, setSellerOlderItems] = useState<OrderItem[]>([]);
  const [buyerHistoryHasMore, setBuyerHistoryHasMore] = useState(false);
  const [sellerHistoryHasMore, setSellerHistoryHasMore] = useState(false);
  const [historyLoading, setHistoryLoading] = useState<"buyer" | "seller" | "">("");
  const [buyerOrderSearch, setBuyerOrderSearch] = useState("");
  const [sellerOrderSearch, setSellerOrderSearch] = useState("");
  const [buyerStatusFilter, setBuyerStatusFilter] = useState("all");
  const [sellerStatusFilter, setSellerStatusFilter] = useState("all");
  const [cartSearch, setCartSearch] = useState("");
  const [cartStatusFilter, setCartStatusFilter] = useState("all");
  const [expandedCartItemId, setExpandedCartItemId] = useState<string | null>(null);
  const [privateOfferSearch, setPrivateOfferSearch] = useState("");
  const [privateOfferStatusFilter, setPrivateOfferStatusFilter] = useState("all");
  const [selectedPrivateThreadId, setSelectedPrivateThreadId] = useState<string | null>(null);
  const [buyerActivePage, setBuyerActivePage] = useState(1);
  const [buyerHistoryPage, setBuyerHistoryPage] = useState(1);
  const [sellerActivePage, setSellerActivePage] = useState(1);
  const [sellerHistoryPage, setSellerHistoryPage] = useState(1);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [paymentReferences, setPaymentReferences] = useState<Record<string, string>>({});
  const [paymentNotes, setPaymentNotes] = useState<Record<string, string>>({});
  const [paymentProofFiles, setPaymentProofFiles] = useState<Record<string, string>>({});
  const [shipping, setShipping] = useState<Record<string, { carrier: string; tracking: string }>>({});
  const [disputeReasons, setDisputeReasons] = useState<Record<string, string>>({});
  const [disputeItems, setDisputeItems] = useState<Record<string, string>>({});
  const [acceptOffer, setAcceptOffer] = useState<PrivateOffer | null>(null);
  const [acceptRequestOffer, setAcceptRequestOffer] = useState<string | number | null>(null);
  const [acceptRequestCurrency, setAcceptRequestCurrency] = useState<Currency>("TZS");
  const [acceptRequestDetails, setAcceptRequestDetails] = useState<PrivateOfferThread["request"]>(null);
  const [declineOffer, setDeclineOffer] = useState<PrivateOffer | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const refreshSequence = useRef(0);
  const knownSellerPrivateOfferOrderIds = useRef<Set<string> | null>(null);

  const refresh = useCallback(async () => {
    const requestSequence = ++refreshSequence.current;
    const [response, offersResponse] = await Promise.all([
      fetchWithWebsiteSession("/api/commerce", { cache: "no-store" }),
      fetchWithWebsiteSession("/api/marketplace-offers", { cache: "no-store" }),
    ]);
    const [result, offersResult] = await Promise.all([response.json(), offersResponse.json()]);
    if (requestSequence !== refreshSequence.current) return;
    if (!response.ok) throw new Error(result.error ?? "Could not load your cart and orders.");
    if (!offersResponse.ok) throw new Error(offersResult.error ?? "Could not load private offers.");
    const commerce = { ...result, privateOffers: offersResult } as CommerceData;
    const sellerPrivateOfferOrderIds = new Set(
      commerce.sellerItems.flatMap((item) => item.private_offer_id ? [item.private_offer_id] : []),
    );
    if (knownSellerPrivateOfferOrderIds.current) {
      const newPrivateOfferOrder = [...sellerPrivateOfferOrderIds].some(
        (offerId) => !knownSellerPrivateOfferOrderIds.current?.has(offerId),
      );
      if (newPrivateOfferOrder) {
        setActiveTab((current) => current === "offers" ? "selling" : current);
      }
    }
    knownSellerPrivateOfferOrderIds.current = sellerPrivateOfferOrderIds;
    setData(commerce);
    setBuyerOlderOrders([]);
    setSellerOlderItems([]);
    setBuyerHistoryHasMore(commerce.buyerOrdersHasMore);
    setSellerHistoryHasMore(commerce.sellerItemsHasMore);
    onCounters({ ...commerce, cartListingIds: commerce.cartItems.map((item) => item.listing_id) });
    setBuyerName((current) => current || commerce.profile.display_name || "");
    setBuyerPhone((current) => current || commerce.profile.phone || "");
    setCountry((current) => current || commerce.profile.delivery_country || "");
    setRegion((current) => current || commerce.profile.delivery_region || "");
    setDistrict((current) => current || commerce.profile.delivery_district || "");
    setAddress((current) => current || commerce.profile.delivery_address || "");
    setLoading(false);
  }, [onCounters]);

  const openCartListingCertificate = async (listingId: number) => {
    const certificateTab = window.open("about:blank", "_blank");
    if (!certificateTab) {
      onNotice("Allow pop-ups to open this certificate.");
      return;
    }
    try {
      const response = await fetchWithWebsiteSession(`/api/listing-certificate?id=${listingId}`);
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error ?? "Could not open this certificate.");
      }
      const certificateUrl = URL.createObjectURL(await response.blob());
      certificateTab.location.href = certificateUrl;
      window.setTimeout(() => URL.revokeObjectURL(certificateUrl), 60_000);
    } catch (error) {
      certificateTab.close();
      onNotice(error instanceof Error ? error.message : "Could not open this certificate.");
    }
  };

  useEffect(() => {
    let active = true;
    void refresh().catch((error: unknown) => {
      if (active) onNotice(error instanceof Error ? error.message : "Could not load your cart and orders.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void refresh().catch((error: unknown) => {
        if (active) onNotice(error instanceof Error ? error.message : "Could not refresh your orders.");
      });
    };
    document.addEventListener("visibilitychange", refreshIfVisible);
    window.addEventListener("focus", refreshIfVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", refreshIfVisible);
      window.removeEventListener("focus", refreshIfVisible);
    };
  }, [onNotice, refresh]);

  useEffect(() => {
    if (!isSupabaseConfigured || !data?.orderStatusChannel) return;
    let active = true;
    let refreshTimer: number | undefined;
    const scheduleRefresh = () => {
      if (document.visibilityState !== "visible" || refreshTimer !== undefined) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = undefined;
        void refresh().catch((error: unknown) => {
          if (active) onNotice(error instanceof Error ? error.message : "Could not refresh your orders.");
        });
      }, 200);
    };
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel(`marketplace-order-status:${data.orderStatusChannel}`)
      .on("broadcast", { event: "order_status_changed" }, scheduleRefresh)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          scheduleRefresh();
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.warn(`Order status Realtime subscription status: ${status}.`);
        }
      });
    return () => {
      active = false;
      if (refreshTimer !== undefined) window.clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [data?.orderStatusChannel, onNotice, refresh]);

  const perform = async (key: string, action: string, values: Record<string, unknown>) => {
    setBusy(key);
    try {
      const response = await fetchWithWebsiteSession("/api/commerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...values }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "The request could not be completed.");
      if (result.warning) onNotice(result.warning);
      if (action === "relist_unavailable") onNotice("You confirmed the mineral is in stock and relisted it on the market.");
      if (action === "hide_order_history") {
        onNotice(`Removed this entry from your ${values.side === "buyer" ? "buying" : "selling"} order history. Transaction records remain available to Madinimarket.`);
      }
      if (action === "clear_order_history") {
        onNotice(`Cleared ${result.hiddenCount} entries from your ${values.side === "buyer" ? "buying" : "selling"} order history. Transaction records remain available to Madinimarket.`);
      }
      if (action === "delete_expired_order") onNotice("The expired order was removed from your history. Transaction records remain available to Madinimarket.");
      await refresh();
      return result;
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "The request could not be completed.");
      return null;
    } finally {
      setBusy("");
    }
  };

  const loadOlderHistory = async (type: "buyer" | "seller") => {
    if (!data || historyLoading) return;
    setHistoryLoading(type);
    try {
      const currentLength = type === "buyer"
        ? data.buyerOrders.length + buyerOlderOrders.length
        : data.sellerItems.length + sellerOlderItems.length;
      const response = await fetchWithWebsiteSession(`/api/commerce?history=${type}&offset=${currentLength}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? `Could not load ${type} order history.`);
      if (type === "buyer") {
        setBuyerOlderOrders((current) => [...current, ...result.buyerOrders as BuyerOrder[]]);
        setBuyerHistoryHasMore(Boolean(result.hasMore));
      } else {
        setSellerOlderItems((current) => [...current, ...result.sellerItems as OrderItem[]]);
        setSellerHistoryHasMore(Boolean(result.hasMore));
      }
    } catch (error) {
      onNotice(error instanceof Error ? error.message : `Could not load ${type} order history.`);
    } finally {
      setHistoryLoading("");
    }
  };

  const performPrivateOffer = async (key: string, values: Record<string, unknown>) => {
    setBusy(key);
    let actionSucceeded = false;
    try {
      const response = await fetchWithWebsiteSession("/api/marketplace-offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "The private offer action could not be completed.");
      actionSucceeded = true;
      await refresh();
      if (values.action === "checkout_offer" && result.order?.control_number) {
        setSelectedPrivateThreadId(null);
        setActiveTab("buying");
        if (result.order.payment_status === "awaiting_payment" && result.order.payment_deadline) {
          const paymentDeadline = new Date(result.order.payment_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" });
          onNotice(`Private order ${result.order.control_number} confirmed. The seller has confirmed availability; submit payment by ${paymentDeadline} East Africa time.`);
        } else {
          onNotice(`Private order ${result.order.control_number} confirmed. The seller response deadline is shown in My orders.`);
        }
      } else if (values.action === "decide_offer") {
        if (values.agree) {
          const checkoutDeadline = result.checkout_deadline
            ? new Date(result.checkout_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })
            : "the deadline shown in your private offer";
          onNotice(`Offer accepted. Complete checkout by ${checkoutDeadline} East Africa time. The mineral is reserved for you during this 30-minute window.`);
        } else {
          onNotice("Offer declined. The seller may send a revised offer if attempts remain.");
        }
      } else if (values.action === "cancel_offer_acceptance") {
        onNotice("Checkout cancelled. Your buyer request is available for new offers again.");
      } else if (values.action === "confirm_offer") {
        onNotice("Mineral details confirmed and sent to the buyer for checkout.");
      } else if (values.action === "close_offer_thread") {
        onNotice("Private offer closed. No more offers or revised attempts can be sent.");
      } else if (values.action === "delete_closed_offer_thread") {
        onNotice("The closed private offer was deleted from your view.");
      } else if (values.action === "clear_closed_offer_threads") {
        onNotice("All closed private offers were cleared from your view.");
      } else {
        onNotice("Private offer sent. The buyer can review it in their account.");
      }
      return true;
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "The private offer action could not be completed.");
      return actionSucceeded;
    } finally {
      setBusy("");
    }
  };

  const checkout = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = await perform("checkout", "checkout", {
      buyerName, buyerPhone, country, region, district, address,
    });
    if (result?.order?.control_number) {
      const deadline = result.order.seller_response_deadline
        ? new Date(result.order.seller_response_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })
        : "the deadline shown in My orders";
      onNotice(`Order ${result.order.control_number} confirmed. Sellers have until ${deadline} East Africa time to confirm availability.`);
    }
  };

  const submitPaymentProof = async (event: FormEvent<HTMLFormElement>, orderId: string) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setBusy(`payment-${orderId}`);
    try {
      const response = await fetchWithWebsiteSession("/api/commerce/payment-proof", {
        method: "POST",
        body: new FormData(formElement),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not submit payment proof.");
      formElement.reset();
      setPaymentReferences((current) => ({ ...current, [orderId]: "" }));
      setPaymentNotes((current) => ({ ...current, [orderId]: "" }));
      setPaymentProofFiles((current) => ({ ...current, [orderId]: "" }));
      await refresh();
      onNotice("Payment reference and proof submitted for admin verification.");
    } catch (error) {
      onNotice(error instanceof Error ? error.message : "Could not submit payment proof.");
    } finally {
      setBusy("");
    }
  };

  if (loading) return <p className="dialog-copy">Loading your cart and orders…</p>;
  if (!data) return <p className="dialog-copy">Your order details are unavailable. Close this panel and try again.</p>;
  const total = data.cartItems.reduce((sum, item) => sum + Number(item.listing?.price ?? 0), 0);
  const cartCurrency = data.cartItems[0]?.listing?.currency ?? "TZS";
  const allBuyerOrders = [...data.buyerOrders, ...buyerOlderOrders];
  const allSellerItems = [...data.sellerItems, ...sellerOlderItems];
  const activeBuyerOrders = allBuyerOrders.filter((order) => !isBuyerOrderHistory(order));
  const buyerOrderHistory = allBuyerOrders.filter(isBuyerOrderHistory);
  const activeSellerItems = allSellerItems.filter((item) => !completedOrderItemStatuses.has(item.status));
  const sellerItemHistory = allSellerItems.filter((item) => completedOrderItemStatuses.has(item.status));
  const buyerSearchTerm = buyerOrderSearch.trim().toLocaleLowerCase();
  const sellerSearchTerm = sellerOrderSearch.trim().toLocaleLowerCase();
  const matchesBuyerSearch = (order: BuyerOrder) => !buyerSearchTerm ||
    `${order.control_number} ${order.payment_status} ${order.items.map((item) => `${item.mineral_name} ${item.status}`).join(" ")}`.toLocaleLowerCase().includes(buyerSearchTerm);
  const matchesBuyerStatus = (order: BuyerOrder) => buyerStatusFilter === "all" ||
    order.payment_status === buyerStatusFilter || order.items.some((item) => item.status === buyerStatusFilter);
  const matchesSellerSearch = (item: OrderItem) => !sellerSearchTerm ||
    `${item.order?.control_number ?? ""} ${item.mineral_name} ${item.status}`.toLocaleLowerCase().includes(sellerSearchTerm);
  const matchesSellerStatus = (item: OrderItem) => sellerStatusFilter === "all"
    || (sellerStatusFilter === "awaiting_payment"
      ? ["awaiting_payment", "payment_submitted"].includes(item.status)
      : item.status === sellerStatusFilter);
  const filteredActiveBuyerOrders = activeBuyerOrders.filter((order) => matchesBuyerSearch(order) && matchesBuyerStatus(order));
  const filteredBuyerHistory = buyerOrderHistory.filter((order) => matchesBuyerSearch(order) && matchesBuyerStatus(order));
  const filteredActiveSellerItems = activeSellerItems.filter((item) => matchesSellerSearch(item) && matchesSellerStatus(item));
  const filteredSellerHistory = sellerItemHistory.filter((item) => matchesSellerSearch(item) && matchesSellerStatus(item));
  const pendingShipmentGroupsByOrder = new Map<string, OrderItem[]>();
  for (const item of allSellerItems) {
    if (item.status !== "paid" || item.shipping_carrier?.trim() || item.tracking_number?.trim() || !item.order?.id) continue;
    const group = pendingShipmentGroupsByOrder.get(item.order.id) ?? [];
    group.push(item);
    pendingShipmentGroupsByOrder.set(item.order.id, group);
  }
  const visiblePendingShipmentGroups = [...pendingShipmentGroupsByOrder.values()].filter((group) =>
    (sellerStatusFilter === "all" || sellerStatusFilter === "paid") &&
    group.some(matchesSellerSearch)
  );
  const orderPageSize = 10;
  const isCartListingMarketListed = (item: CartItem) => Boolean(item.listing && item.listing.is_active && item.listing.status === "approved" && item.listing.marketplace_state === "available");
  const filteredCartItems = data.cartItems.filter((item) => {
    const matchesSearch = !cartSearch.trim() || `${item.listing?.mineral_name ?? ""} ${item.listing?.color ?? ""} ${item.listing?.comment ?? ""} ${item.listing?.seller_name ?? ""}`.toLocaleLowerCase().includes(cartSearch.trim().toLocaleLowerCase());
    const matchesStatus = cartStatusFilter === "all" || (cartStatusFilter === "listed" ? isCartListingMarketListed(item) : !isCartListingMarketListed(item));
    return matchesSearch && matchesStatus;
  });
  const unavailableCartItemsCount = data.cartItems.filter((item) => !isCartListingMarketListed(item)).length;
  const filteredPrivateThreads = data.privateOffers.threads.filter((thread) => {
    const latestOffer = thread.offers[thread.offers.length - 1];
    const matchesSearch = !privateOfferSearch.trim() ||
      `${thread.seller_username} ${thread.request_id} ${thread.state} ${thread.request?.mineral_name ?? ""} ${latestOffer?.mineral_name ?? ""}`.toLocaleLowerCase().includes(privateOfferSearch.trim().toLocaleLowerCase());
    const matchesStatus = privateOfferStatusFilter === "all" ||
      (privateOfferStatusFilter === "closed" ? thread.state === "closed" : thread.state !== "closed");
    return matchesSearch && matchesStatus;
  });
  const visibleBuyerPrivateThreads = filteredPrivateThreads.filter((thread) => thread.side === "buyer");
  const visibleSellerPrivateThreads = filteredPrivateThreads.filter((thread) => thread.side === "seller");
  const selectedPrivateThread = data.privateOffers.threads.find((thread) => thread.id === selectedPrivateThreadId) ?? null;
  const selectedCheckoutOffer = selectedPrivateThread?.offers[selectedPrivateThread.offers.length - 1] ?? null;
  const checkoutOfferKey = selectedCheckoutOffer ? `checkout-offer-${selectedCheckoutOffer.id}` : "";
  const cancelAcceptanceKey = selectedCheckoutOffer ? `cancel-acceptance-${selectedCheckoutOffer.id}` : "";
  const checkoutBusy = checkoutOfferKey !== "" && busy === checkoutOfferKey;
  const cancelAcceptanceBusy = cancelAcceptanceKey !== "" && busy === cancelAcceptanceKey;
  const acceptOfferKey = acceptOffer ? `offer-${acceptOffer.id}` : "";
  const acceptOfferBusy = acceptOfferKey !== "" && busy === acceptOfferKey;
  const buyerActivePageCount = Math.max(1, Math.ceil(filteredActiveBuyerOrders.length / orderPageSize));
  const buyerHistoryPageCount = Math.max(1, Math.ceil(filteredBuyerHistory.length / orderPageSize));
  const sellerActivePageCount = Math.max(1, Math.ceil(filteredActiveSellerItems.length / orderPageSize));
  const sellerHistoryPageCount = Math.max(1, Math.ceil(filteredSellerHistory.length / orderPageSize));
  const currentBuyerActivePage = Math.min(buyerActivePage, buyerActivePageCount);
  const currentBuyerHistoryPage = Math.min(buyerHistoryPage, buyerHistoryPageCount);
  const currentSellerActivePage = Math.min(sellerActivePage, sellerActivePageCount);
  const currentSellerHistoryPage = Math.min(sellerHistoryPage, sellerHistoryPageCount);
  const visibleActiveBuyerOrders = filteredActiveBuyerOrders.slice((currentBuyerActivePage - 1) * orderPageSize, currentBuyerActivePage * orderPageSize);
  const visibleBuyerHistory = filteredBuyerHistory.slice((currentBuyerHistoryPage - 1) * orderPageSize, currentBuyerHistoryPage * orderPageSize);
  const visibleActiveSellerItems = filteredActiveSellerItems.slice((currentSellerActivePage - 1) * orderPageSize, currentSellerActivePage * orderPageSize);
  const visibleSellerHistory = filteredSellerHistory.slice((currentSellerHistoryPage - 1) * orderPageSize, currentSellerHistoryPage * orderPageSize);
  const completedSellerPayoutGroups = new Map<string, OrderItem[]>();
  for (const item of allSellerItems) {
    if (item.status !== "payout_paid" || !item.payout_group_key) continue;
    const group = completedSellerPayoutGroups.get(item.payout_group_key) ?? [];
    group.push(item);
    completedSellerPayoutGroups.set(item.payout_group_key, group);
  }
  const visibleCompletedSellerPayoutGroups = [...completedSellerPayoutGroups.entries()].filter(([, group]) =>
    (sellerStatusFilter === "all" || sellerStatusFilter === "payout_paid") &&
    group.some(matchesSellerSearch)
  );
  const renderOrderPagination = (totalItems: number, page: number, pageCount: number, label: string, onPageChange: (page: number) => void) => totalItems > orderPageSize
    ? <div className="commerce-pagination"><span>Showing {(page - 1) * orderPageSize + 1}–{Math.min(page * orderPageSize, totalItems)} of {totalItems} {label}</span><div><button className="button button-outline" type="button" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>Previous</button><span>Page {page} of {pageCount}</span><button className="button button-outline" type="button" disabled={page >= pageCount} onClick={() => onPageChange(page + 1)}>Next</button></div></div>
    : totalItems > 0 ? <p className="commerce-results-count">Showing {totalItems} {label}</p> : null;
  const renderBuyerOrder = (order: BuyerOrder, history = false) => {
    const shipmentGroups = new Map<string, OrderItem[]>();
    for (const item of order.items ?? []) {
      if (!item.shipping_carrier?.trim() || !item.tracking_number?.trim()) continue;
      const shipmentGroupKey = item.shipment_group_key ?? item.id;
      const group = shipmentGroups.get(shipmentGroupKey) ?? [];
      group.push(item);
      shipmentGroups.set(shipmentGroupKey, group);
    }

    return <details className="commerce-order" key={order.id}>
    <summary className="commerce-order-summary">
      <span><strong><span className="commerce-order-number">Order {order.control_number}</span></strong></span>
      <span className="commerce-order-summary-status">{history ? buyerOrderHistoryLabel(order) : buyerOrderStatusLabel(order)}</span>
      <strong className="commerce-order-summary-total">{amount(order.total_amount, order.currency)}</strong>
      <span className="commerce-disclosure-chevron" aria-hidden="true">⌄</span>
    </summary>
    <div className={`commerce-order-details${history ? " commerce-order-details-history" : ""}`}>
    {history
      ? <div className="commerce-history-entry-header">
          <button className="button button-outline commerce-history-entry-delete" type="button" disabled={busy !== ""} onClick={() => {
            if (window.confirm(`Remove order ${order.control_number} from your buying history? It will remain in Madinimarket records.`)) {
              void perform(`hide-buyer-history-${order.id}`, "hide_order_history", { side: "buyer", entryId: order.id });
            }
          }}>{busy === `hide-buyer-history-${order.id}` ? "Removing…" : "Delete from history"}</button>
        </div>
      : order.payment_deadline && order.payment_status === "awaiting_payment" && <p>Pay by {new Date(order.payment_deadline).toLocaleString()}</p>}
    {order.payment_status === "awaiting_payment" && <form className="commerce-payment-form" onSubmit={(event) => void submitPaymentProof(event, order.id)}>
      {data.paymentMethods.length
        ? <div className="commerce-payment-methods">
          <strong>Choose a payment method to view its details</strong>
          <div className="commerce-payment-method-list">
            {data.paymentMethods.map((method, index) => <details className="commerce-payment-method" key={`${method.method}-${index}`}>
              <summary>{method.method}</summary>
              <span>Account number / payment number: {method.accountNumber}</span>
            </details>)}
          </div>
          {data.paymentInstructions && <div className="commerce-payment-general-instructions">
            <strong>General instructions</strong><p>{data.paymentInstructions}</p>
          </div>}
        </div>
        : <p>Payment methods are not configured. Contact Madinimarket support before sending money.</p>}
      <label className="field-label">Payment transaction reference<input className="text-input" name="reference" required minLength={3} maxLength={120} value={paymentReferences[order.id] ?? ""} onChange={(event) => setPaymentReferences((current) => ({ ...current, [order.id]: event.target.value }))} /></label>
      <label className="field-label">Optional note<input className="text-input" name="note" maxLength={500} value={paymentNotes[order.id] ?? ""} onChange={(event) => setPaymentNotes((current) => ({ ...current, [order.id]: event.target.value }))} /></label>
      <label className="field-label">Payment receipt (PDF, JPEG, PNG · max 10 MB)<input className="text-input" name="proof" type="file" accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" required onChange={(event) => {
        const fileName = event.currentTarget.files?.[0]?.name ?? "";
        setPaymentProofFiles((current) => ({ ...current, [order.id]: fileName }));
      }} /><small>{paymentProofFiles[order.id] || "Choose a receipt image or PDF"}</small></label>
      <input type="hidden" name="orderId" value={order.id} />
      <button className="button button-dark" type="submit" disabled={busy === `payment-${order.id}` || !data.paymentMethods.length}>{busy === `payment-${order.id}` ? "Submitting…" : !data.paymentMethods.length ? "Payment details unavailable" : "Submit proof for verification"}</button>
    </form>}
    {(order.items ?? []).map((item) => <div className={`commerce-order-item${history ? " commerce-order-item-history-content" : ""}`} key={item.id}>
      <div>
        <strong>{item.mineral_name} · {item.weight} {item.unit}</strong>
        {history && <small>Total {amount(item.total_price, item.currency)}</small>}
        {item.status === "payout_due" && <small className="commerce-payout-note">Your order is complete. Madini Market is arranging the seller’s payment. No action is needed from you.</small>}
      </div>
    </div>)}
    {[...shipmentGroups.entries()].map(([shipmentGroupKey, items]) => {
      const receiptItem = items.find((item) =>
        ["shipped", "delivered"].includes(item.status) && !item.buyer_received_at,
      );
      const disputeCandidates = items.filter((item) =>
        ["shipped", "delivered", "payout_due"].includes(item.status) && !item.buyer_received_at,
      );
      const selectedDisputeItem = disputeCandidates.find((item) => item.id === disputeItems[shipmentGroupKey]);
      return <div className="commerce-delivery-details" key={shipmentGroupKey}>
        <strong>Shipment · {items.length} {items.length === 1 ? "item" : "items"}</strong>
        <span>Carrier: {items[0].shipping_carrier} · Tracking number: {items[0].tracking_number}</span>
        {receiptItem && <div className="commerce-item-actions">
          <button className="button button-dark" type="button" disabled={busy === `receipt-${receiptItem.id}`} onClick={() => void perform(`receipt-${receiptItem.id}`, "confirm_receipt", { itemId: receiptItem.id })}>{busy === `receipt-${receiptItem.id}` ? "Confirming receipt…" : "I received this shipment"}</button>
          <small>Only confirm if you have the package and everything is okay. After confirming, you cannot report a delivery issue.</small>
          <small>Madinimarket separately verifies carrier delivery.</small>
        </div>}
        {items.some((item) => item.status === "shipped" && item.buyer_received_at) &&
          <small>You confirmed receipt. Madinimarket still needs to verify carrier delivery. You cannot report an issue after confirming.</small>}
        {disputeCandidates.length > 0 && <div className="commerce-item-actions">
          <label className="field-label">Item to report
            <select className="text-input" value={selectedDisputeItem?.id ?? ""} onChange={(event) => setDisputeItems((current) => ({ ...current, [shipmentGroupKey]: event.target.value }))}>
              <option value="" disabled>Select an item</option>
              {disputeCandidates.map((item) => <option value={item.id} key={item.id}>{item.mineral_name} · {item.weight} {item.unit}</option>)}
            </select>
          </label>
          <label className="field-label">Report a delivery issue<textarea className="review-message" minLength={10} maxLength={500} value={disputeReasons[shipmentGroupKey] ?? ""} onChange={(event) => setDisputeReasons((current) => ({ ...current, [shipmentGroupKey]: event.target.value }))} /></label>
          <button className="button button-outline" type="button" disabled={!selectedDisputeItem || busy === `dispute-${selectedDisputeItem.id}`} onClick={() => {
            if (selectedDisputeItem) void perform(`dispute-${selectedDisputeItem.id}`, "dispute_delivery", { itemId: selectedDisputeItem.id, reason: disputeReasons[shipmentGroupKey] });
          }}>Open dispute for selected item</button>
          <small>Disputes are reviewed per item.</small>
        </div>}
      </div>;
    })}
    </div>
  </details>;
  };
  const renderSellerItem = (item: OrderItem, history = false) => {
    const deliveryShownInShipmentGroup = !history &&
      item.status === "paid" &&
      !item.shipping_carrier?.trim() &&
      !item.tracking_number?.trim();

    return <details className="commerce-seller-order-item" key={item.id}>
    <summary className="commerce-order-summary">
      <span><strong>{item.mineral_name} · {item.weight} {item.unit}</strong><small><span className="commerce-order-number">Order {item.order?.control_number}</span></small></span>
      <span className="commerce-order-summary-status">{history && !["expired", "cancelled", "unavailable", "refunded", "payout_paid"].includes(item.status) ? "completed" : sellerOrderItemStatusLabel(item)}</span>
      <strong className="commerce-order-summary-total">{amount(item.seller_amount, item.currency)}</strong>
      <span className="commerce-disclosure-chevron" aria-hidden="true">⌄</span>
    </summary>
    <div className={`commerce-order-details${history ? " commerce-order-details-history" : ""}`}>
    <div className={`commerce-order-item${history ? " commerce-order-item-history" : ""}`}>
    <div><strong>{item.mineral_name} · {item.weight} {item.unit}</strong>
      <small><span className="commerce-order-number">Order {item.order?.control_number}</span></small>
      <small>You receive {amount(item.seller_amount, item.currency)} before any separately managed payout</small>
      {item.status === "payout_due" && <small className="commerce-payout-note">Your order is complete. Madini Market will send your payout to your registered bank account. This status will update once payment is sent, and the receipt will appear here.</small>}
      {item.payout_reference && !item.payout_group_key && <small>Seller payout reference: {item.payout_reference}</small>}
      {item.status === "payout_paid" && !item.payout_group_key && <div className="commerce-delivery-details">
        <strong>Bank account used for this payout</strong>
        {item.payout_bank_name && item.payout_bank_account_number && item.payout_bank_account_holder_name ? <>
          <span>Bank Name: {item.payout_bank_name}</span>
          <span>Account Number: {item.payout_bank_account_number}</span>
          <span>Account Holder Name: {item.payout_bank_account_holder_name}</span>
          {item.payout_bank_snapshot_at && <small>Details captured {new Date(item.payout_bank_snapshot_at).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })} East Africa time</small>}
        </> : <span>No bank account details were recorded for this payout.</span>}
      </div>}
      {item.payout_receipt_url && !item.payout_group_key && <small><a className="certificate-file-link" href={item.payout_receipt_url} target="_blank" rel="noreferrer">View payout receipt</a></small>}
    </div>
    {history && <button className="button button-outline commerce-history-entry-delete" type="button" disabled={busy !== ""} onClick={() => {
      if (window.confirm(`Remove this item from your selling history? It will remain in Madinimarket records.`)) {
        void perform(`hide-seller-history-${item.id}`, "hide_order_history", { side: "seller", entryId: item.id });
      }
    }}>{busy === `hide-seller-history-${item.id}` ? "Removing…" : "Delete from history"}</button>}
    {item.status === "awaiting_seller" && <div className="commerce-item-actions">
      <button className="button button-dark" type="button" disabled={busy === `available-${item.id}` || busy === `unavailable-${item.id}`} onClick={() => void perform(`available-${item.id}`, "seller_availability", { itemId: item.id, available: true })}>{busy === `available-${item.id}` ? "Confirming availability…" : "Available"}</button>
      <button className="button button-outline" type="button" disabled={busy === `available-${item.id}` || busy === `unavailable-${item.id}`} onClick={() => void perform(`unavailable-${item.id}`, "seller_availability", { itemId: item.id, available: false })}>{busy === `unavailable-${item.id}` ? "Updating availability…" : "Unavailable"}</button>
      <small>Respond by {new Date(item.seller_response_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })} East Africa time</small>
    </div>}
    {["unavailable", "refunded"].includes(item.status) && item.listing_id && <div className="commerce-item-actions">
      <p className="commerce-warning">This mineral is hidden from the public market. Confirm that it is in stock before relisting it.</p>
      <button className="button button-outline" type="button" disabled={busy === `relist-${item.id}`} onClick={() => void perform(`relist-${item.id}`, "relist_unavailable", { itemId: item.id })}>{busy === `relist-${item.id}` ? "Relisting…" : "Confirm stock and relist"}</button>
    </div>}
    {["paid", "shipped", "delivered", "disputed", "payout_due", "payout_paid", "refund_due", "refunded"].includes(item.status) && item.order?.buyer_name && !deliveryShownInShipmentGroup && <div className="commerce-delivery-details">
      <strong>Deliver to</strong>
      <span>{item.order.buyer_name} · {item.order.buyer_phone}</span>
      <span>{item.order.delivery_address}, {item.order.delivery_district}, {item.order.delivery_region}, {item.order.delivery_country}</span>
      {item.shipping_carrier && <span>Carrier: {item.shipping_carrier} · Tracking: {item.tracking_number}</span>}
    </div>}
    {item.status === "disputed" && <p className="commerce-warning">Buyer dispute: {item.dispute_reason ?? "Awaiting admin review."}</p>}
    </div>
    </div>
  </details>;
  };

  return <div className="commerce-panel">
    <div className="dialog-kicker">BUYER & SELLER ORDERS</div>
    <h2 id="dialog-title">Orders and Cart</h2>
    <nav className="commerce-tabs" aria-label="Orders and cart sections">
      {([
        ["buying", "Buying", data.buyerOpenOrdersCount],
        ["selling", "Selling", data.sellerOpenOrdersCount],
        ["cart", "Cart", data.cartItems.length],
        ["offers", "Offers", data.privateOffersCount],
      ] as const).map(([tab, label, count]) => <button
        className={`commerce-tab${activeTab === tab ? " is-active" : ""}`}
        type="button"
        key={tab}
        aria-pressed={activeTab === tab}
        onClick={() => setActiveTab(tab)}
      >{label}<span>{count}</span></button>)}
    </nav>
    {activeTab === "offers" && <section className="commerce-section commerce-order-section">
      <h3>Private mineral offers <span className="commerce-section-count">{data.privateOffersCount}</span></h3>
      {data.privateOffers.threads.length > 0 && <div className="commerce-collection-tools">
        <label className="commerce-order-search">Search private offers<input className="text-input" type="search" value={privateOfferSearch} placeholder="Mineral, seller, or request number" onChange={(event) => { setPrivateOfferSearch(event.target.value); }} /></label>
        <label className="commerce-order-filter">Offer status<select className="text-input" value={privateOfferStatusFilter} onChange={(event) => { setPrivateOfferStatusFilter(event.target.value); }}><option value="all">All offers</option><option value="open">Open</option><option value="closed">Closed</option></select></label>
        {data.privateOffers.threads.some((thread) => thread.state === "closed") && <button className="button button-outline commerce-history-clear" type="button" disabled={busy !== ""} onClick={() => { if (window.confirm("Clear all closed private offers from your view?")) void performPrivateOffer("clear-closed-offers", { action: "clear_closed_offer_threads" }); }}>Clear closed offers</button>}
      </div>}
      {data.privateOffers.threads.length ? <div className="commerce-private-board">
        <details className="commerce-private-role-group" open>
          <summary className="commerce-private-group-heading"><span><strong>Your offers as a buyer</strong><small>{visibleBuyerPrivateThreads.length} offer{visibleBuyerPrivateThreads.length === 1 ? "" : "s"}</small></span><span className="commerce-private-group-count">{visibleBuyerPrivateThreads.length}</span><span className="commerce-disclosure-chevron" aria-hidden="true">⌄</span></summary>
          <div className="commerce-private-card-list">
            {visibleBuyerPrivateThreads.map((thread) => { const latest = thread.offers[thread.offers.length - 1]; return <button type="button" className="commerce-private-card" key={thread.id} onClick={() => setSelectedPrivateThreadId(thread.id)}>
              {latest?.signed_image_url ? <Image className="commerce-private-card-image" src={latest.signed_image_url} alt={`${latest.mineral_name} private offer`} width={90} height={90} unoptimized /> : <span className="commerce-private-card-image-placeholder" aria-hidden="true">M</span>}
              <span className="commerce-private-card-main"><span className="commerce-private-card-role">Buyer · {thread.request_id === null ? "Original request removed" : `Request #${thread.request_id}`}</span><strong>{latest?.mineral_name ?? thread.request?.mineral_name ?? "Private offer"}</strong><span className="commerce-private-card-description">Seller @{thread.seller_username}</span><span className="commerce-private-card-action">View request vs. offer comparison →</span></span>
              <span className="commerce-private-card-side">{latest && <span className="commerce-private-card-price">{amount(latest.total_price, latest.currency)}</span>}<span className="commerce-private-card-status">{privateOfferStatusLabel(latest?.status ?? thread.state, "buyer", thread.close_reason, thread.state)}</span>{latest?.status === "awaiting_buyer_checkout" && latest.checkout_deadline && <span className="commerce-private-card-meta">Complete by {new Date(latest.checkout_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })} East Africa time</span>}{thread.state === "open" && <span className="commerce-private-card-meta">Attempt {thread.attempt_count}/3</span>}</span>
            </button>; })}
          </div>
          {!visibleBuyerPrivateThreads.length && <p className="commerce-note">No offers received as a buyer match the current filter.</p>}
        </details>
        <details className="commerce-private-role-group" open>
          <summary className="commerce-private-group-heading"><span><strong>Your offers as a seller</strong><small>{visibleSellerPrivateThreads.length} offer{visibleSellerPrivateThreads.length === 1 ? "" : "s"}</small></span><span className="commerce-private-group-count">{visibleSellerPrivateThreads.length}</span><span className="commerce-disclosure-chevron" aria-hidden="true">⌄</span></summary>
          <div className="commerce-private-card-list">
            {visibleSellerPrivateThreads.map((thread) => { const latest = thread.offers[thread.offers.length - 1]; const remaining = Math.max(0, 3 - thread.attempt_count); return <button type="button" className="commerce-private-card" key={thread.id} onClick={() => setSelectedPrivateThreadId(thread.id)}>
              {latest?.signed_image_url ? <Image className="commerce-private-card-image" src={latest.signed_image_url} alt={`${latest.mineral_name} private offer`} width={90} height={90} unoptimized /> : <span className="commerce-private-card-image-placeholder" aria-hidden="true">M</span>}
              <span className="commerce-private-card-main"><span className="commerce-private-card-role">Seller · {thread.request_id === null ? "Original request removed" : `Request #${thread.request_id}`}</span><strong>{latest?.mineral_name ?? thread.request?.mineral_name ?? "Private offer"}</strong><span className="commerce-private-card-description">Buyer request</span><span className="commerce-private-card-action">View request vs. offer comparison →</span></span>
              <span className="commerce-private-card-side">{latest && <span className="commerce-private-card-price">{amount(latest.total_price, latest.currency)}</span>}<span className="commerce-private-card-status">{privateOfferStatusLabel(latest?.status ?? thread.state, "seller", thread.close_reason, thread.state)}</span>{latest?.status === "awaiting_buyer_checkout" && latest.checkout_deadline && <span className="commerce-private-card-meta">Checkout deadline: {new Date(latest.checkout_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })} East Africa time</span>}{thread.state === "open" && <span className="commerce-private-card-meta">Attempt {thread.attempt_count}/3 · {remaining} remaining</span>}</span>
            </button>; })}
          </div>
          {!visibleSellerPrivateThreads.length && <p className="commerce-note">No offers sent as a seller match the current filter.</p>}
        </details>
      </div> : <p className="commerce-note">No private mineral offers yet. You can send offers to buyer requests directly from the market.</p>}
    </section>}
    {activeTab === "cart" && <section className="commerce-section commerce-order-section">
      <h3>My cart ({data.cartItems.length})</h3>
      {data.cartItems.length ? <>
        <div className="commerce-cart-layout">
          <div className="commerce-cart-items">
            <div className="commerce-cart-items-heading">
              <h4>Items to order</h4>
              <span>{filteredCartItems.length} shown · {data.cartItems.length} total</span>
            </div>
            <div className="commerce-collection-tools">
              <label className="commerce-order-search">Search cart<input className="text-input" type="search" value={cartSearch} placeholder="Mineral or seller" onChange={(event) => setCartSearch(event.target.value)} /></label>
              <label className="commerce-order-filter">Market status<select className="text-input" value={cartStatusFilter} onChange={(event) => setCartStatusFilter(event.target.value)}><option value="all">All items</option><option value="listed">Currently listed</option><option value="unavailable">Unavailable</option></select></label>
            </div>
            <div className="commerce-cart-item-list" aria-label="Items in your cart">
              {filteredCartItems.map((item) => {
                const marketListed = isCartListingMarketListed(item);
                const itemStatus = marketListed ? "Listed" : item.listing?.marketplace_state === "reserved" ? "Reserved" : "Unavailable";
                const expanded = expandedCartItemId === item.id;
                return <article className="commerce-cart-item-entry" key={item.id}>
                  <div className="commerce-cart-item-card">
                    <button className="commerce-cart-item-toggle" type="button" aria-expanded={expanded} onClick={() => setExpandedCartItemId(expanded ? null : item.id)}>
                      <span className="commerce-cart-item-info">
                        <strong>{item.listing?.mineral_name ?? "Listing no longer available"}<ChevronDown size={13} aria-hidden="true" /></strong>
                        <span>{item.listing ? `${item.listing.listing_type === "batch" ? "Batch · " : ""}${item.listing.weight} ${item.listing.unit} · ${amount(item.listing.price, item.listing.currency)}` : "This listing is no longer available."}</span>
                      </span>
                    </button>
                    <span className={`commerce-cart-item-status${marketListed ? " is-available" : ""}`}>{itemStatus}</span>
                    <button className="button button-outline commerce-cart-remove" type="button" aria-label={`Remove ${item.listing?.mineral_name ?? "unavailable item"} from cart`} disabled={busy === `remove-${item.id}`} onClick={() => void perform(`remove-${item.id}`, "remove_from_cart", { cartItemId: item.id })}>Remove</button>
                  </div>
                  {expanded && item.listing && <div className="commerce-cart-listing-details">
                    {item.listing.signed_image_url && <Image src={item.listing.signed_image_url} alt={item.listing.mineral_name} width={120} height={120} unoptimized />}
                    <div className="commerce-cart-listing-description">
                      <strong>{item.listing.mineral_name}{item.listing.color ? ` · ${item.listing.color}` : ""}</strong>
                      {item.listing.verified_seller && <span className="commerce-cart-verified-seller">Verified seller</span>}
                      <span>Seller: {item.listing.seller_name}</span>
                      <span>{item.listing.listing_type === "batch" ? "Batch · " : ""}{item.listing.weight} {item.listing.unit}</span>
                      {item.listing.comment && <span>{item.listing.comment}</span>}
                      <span>{amount(item.listing.price, item.listing.currency)}</span>
                      <span>{[item.listing.street, item.listing.district, item.listing.region, item.listing.country].filter(Boolean).join(", ") || "Location not provided"}</span>
                      {item.listing.stone_certificate_path && <a href={`/api/listing-certificate?id=${item.listing.id}`} onClick={(event) => {
                        event.preventDefault();
                        void openCartListingCertificate(item.listing!.id);
                      }}>See certificate</a>}
                    </div>
                  </div>}
                </article>;
              })}
              {!filteredCartItems.length && <p className="commerce-note">No cart items match your search and status filter.</p>}
            </div>
          </div>
          <aside className="commerce-cart-checkout" aria-labelledby="commerce-cart-checkout-heading">
            <div className="commerce-cart-checkout-heading">
              <h4 id="commerce-cart-checkout-heading">Delivery and order form</h4>
              <p>This form submits all {data.cartItems.length} items in your cart as one order. “Listed” means currently on the market; it is not the seller’s order-specific confirmation.</p>
            </div>
            <ul className="commerce-cart-order-summary" aria-label="Items included in this order">
              {data.cartItems.map((item) => <li key={item.id}>
                <span>{item.listing?.mineral_name ?? "Listing no longer available"}</span>
                <strong>{item.listing ? amount(item.listing.price, item.listing.currency) : "Unavailable"}</strong>
              </li>)}
            </ul>
            <p className="commerce-total">Cart total <strong>{amount(total, cartCurrency)}</strong></p>
            {unavailableCartItemsCount > 0 && <p className="commerce-warning commerce-cart-unavailable-note">Remove or wait for the {unavailableCartItemsCount} unavailable {unavailableCartItemsCount === 1 ? "item" : "items"} before submitting the order.</p>}
            <form className="commerce-checkout" onSubmit={checkout}>
              <p className="commerce-note">After you submit the order, each seller must confirm their item’s availability. Items stay available to other buyers while in your cart; submitting reserves them while sellers check. A seller-confirmed unavailable mineral is removed from the market; if a seller does not respond by the deadline, that item is cancelled and released back to the market. You only pay for seller-confirmed items.</p>
              <label className="field-label">Your name<input className="text-input" required maxLength={120} value={buyerName} onChange={(event) => setBuyerName(event.target.value)} /></label>
              <label className="field-label">Phone number<input className="text-input" required maxLength={40} value={buyerPhone} onChange={(event) => setBuyerPhone(event.target.value)} /></label>
              <div className="field-row">
                <label className="field-label">Country<input className="text-input" required maxLength={100} value={country} onChange={(event) => setCountry(event.target.value)} /></label>
                <label className="field-label">Region<input className="text-input" required maxLength={100} value={region} onChange={(event) => setRegion(event.target.value)} /></label>
              </div>
              <div className="field-row">
                <label className="field-label">District<input className="text-input" required maxLength={100} value={district} onChange={(event) => setDistrict(event.target.value)} /></label>
                <label className="field-label">Street / delivery address<input className="text-input" required maxLength={300} value={address} onChange={(event) => setAddress(event.target.value)} /></label>
              </div>
              <button className="button button-dark" type="submit" disabled={busy === "checkout" || unavailableCartItemsCount > 0}>{busy === "checkout" ? "Submitting…" : "Submit cart order"}</button>
            </form>
          </aside>
        </div>
      </> : <p className="commerce-note">Your cart is empty. Add a mineral from the market to begin.</p>}
    </section>}
    {activeTab === "buying" && <section className="commerce-section commerce-order-section">
      <div className="commerce-section-heading">
        <div><h3>Buying orders</h3><p>Track payment, delivery, and completed purchases.</p></div>
        <span className="commerce-section-count">{data.buyerOpenOrdersCount} active</span>
      </div>
      <div className="commerce-order-tools">
        <label className="commerce-order-search">Search buying orders<input className="text-input" type="search" value={buyerOrderSearch} placeholder="Order number or mineral" onChange={(event) => { setBuyerOrderSearch(event.target.value); setBuyerActivePage(1); setBuyerHistoryPage(1); }} /></label>
        <label className="commerce-order-filter">Status<select className="text-input" value={buyerStatusFilter} onChange={(event) => { setBuyerStatusFilter(event.target.value); setBuyerActivePage(1); setBuyerHistoryPage(1); }}>
        <option value="all">All statuses</option><option value="awaiting_payment">Awaiting you to pay</option><option value="payment_submitted">You submitted payment for verification</option><option value="awaiting_seller">Awaiting seller to confirm availability</option><option value="paid">Your payment is verified. Awaiting seller to dispatch your order.</option><option value="shipped">{buyerShippedStatusLabel}</option><option value="delivered">{buyerDeliveredStatusLabel}</option><option value="disputed">Disputed</option><option value="payout_due">Seller payout pending</option><option value="payout_paid">Completed. The seller has been paid.</option><option value="refunded">Refunded</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option>
      </select></label>
      </div>
      <div className="commerce-order-subsection">
      <h4>Active orders <span className="commerce-section-count">{data.buyerOpenOrdersCount}</span></h4>
      {filteredActiveBuyerOrders.length
        ? <div className="commerce-list">{visibleActiveBuyerOrders.map((order) => renderBuyerOrder(order))}</div>
        : <p className="commerce-note">{activeBuyerOrders.length ? "No active buying orders match your search and status filter." : data.buyerOpenOrdersCount ? "Some older active orders are outside the recent list. Open Buying order history and load older orders to find them." : "No active buying orders."}</p>}
      {renderOrderPagination(filteredActiveBuyerOrders.length, currentBuyerActivePage, buyerActivePageCount, "active buying orders", setBuyerActivePage)}
      </div>
      <details className="commerce-history">
        <summary>Buying history <span className="commerce-section-count">{data.buyerHistoryCount}</span></summary>
        {data.buyerHistoryCount > 0 && <button className="button button-outline commerce-history-clear" type="button" disabled={busy !== ""} onClick={() => {
          if (window.confirm("Hide all entries from your buying order history? This only removes them from your view; transaction records remain available to Madinimarket.")) {
            void perform("clear-buyer-history", "clear_order_history", { side: "buyer" });
          }
        }}>{busy === "clear-buyer-history" ? "Clearing…" : "Clear all buying history"}</button>}
        {filteredBuyerHistory.length
          ? <div className="commerce-list commerce-history-list">{visibleBuyerHistory.map((order) => renderBuyerOrder(order, true))}</div>
          : <p className="commerce-note">{buyerOrderHistory.length ? "No history orders match your search and status filter." : "No completed or closed orders yet."}</p>}
        {filteredBuyerHistory.length > orderPageSize && renderOrderPagination(filteredBuyerHistory.length, currentBuyerHistoryPage, buyerHistoryPageCount, "buying history orders", setBuyerHistoryPage)}
        {buyerHistoryHasMore && <button className="button button-outline commerce-history-more" type="button" disabled={historyLoading !== ""} onClick={() => void loadOlderHistory("buyer")}>{historyLoading === "buyer" ? "Loading…" : "Load older orders"}</button>}
      </details>
    </section>}
    {activeTab === "selling" && <section className="commerce-section commerce-order-section">
      <div className="commerce-section-heading">
        <div><h3>Selling orders</h3><p>Manage seller responses, dispatch, and payout progress.</p></div>
        <span className="commerce-section-count">{data.sellerOpenOrdersCount} active</span>
      </div>
      <div className="commerce-order-tools">
        <label className="commerce-order-search">Search selling orders<input className="text-input" type="search" value={sellerOrderSearch} placeholder="Order number or mineral" onChange={(event) => { setSellerOrderSearch(event.target.value); setSellerActivePage(1); setSellerHistoryPage(1); }} /></label>
        <label className="commerce-order-filter">Status<select className="text-input" value={sellerStatusFilter} onChange={(event) => { setSellerStatusFilter(event.target.value); setSellerActivePage(1); setSellerHistoryPage(1); }}>
        <option value="all">All statuses</option><option value="awaiting_seller">Awaiting you to confirm availability</option><option value="awaiting_payment">Awaiting buyer to pay</option><option value="paid">Buyer payment verified. Deliver the order and submit carrier and tracking number.</option><option value="shipped">You submitted tracking details. Awaiting delivery confirmation.</option><option value="delivered">Order delivered. Awaiting buyer to confirm receipt.</option><option value="disputed">Disputed</option><option value="payout_due">Your payout is due</option><option value="payout_paid">Your payout has been sent, view receipt.</option><option value="refund_due">Refund due</option><option value="refunded">Refunded</option><option value="unavailable">Unavailable</option><option value="expired">Expired</option><option value="cancelled">Cancelled</option>
      </select></label>
      </div>
      <div className="commerce-order-subsection">
      <h4>Active orders <span className="commerce-section-count">{data.sellerOpenOrdersCount}</span></h4>
      {visiblePendingShipmentGroups.length > 0 && <div className="commerce-order-subsection">
        <h4>Ready to ship together</h4>
        <div className="commerce-list">
          {visiblePendingShipmentGroups.map((group) => {
            const firstItem = group[0];
            const shipment = shipping[firstItem.id];
            return <div className="commerce-order-item" key={`shipment-${firstItem.order?.id}`}>
              <div>
                <strong><span className="commerce-order-number">Order {firstItem.order?.control_number}</span></strong>
                {firstItem.order?.buyer_name && <div className="commerce-delivery-details">
                  <strong>Deliver to</strong>
                  <span>{firstItem.order.buyer_name} · {firstItem.order.buyer_phone}</span>
                  <span>{firstItem.order.delivery_address}, {firstItem.order.delivery_district}, {firstItem.order.delivery_region}, {firstItem.order.delivery_country}</span>
                </div>}
                <small>Enter one carrier and tracking number for these {group.length} {group.length === 1 ? "item" : "items"} going to the same delivery address.</small>
                {group.map((item) => <span key={item.id}>{item.mineral_name} · {item.weight} {item.unit}</span>)}
              </div>
              <div className="commerce-item-actions">
                <label className="field-label">Carrier<input className="text-input" value={shipment?.carrier ?? ""} onChange={(event) => setShipping((current) => ({ ...current, [firstItem.id]: { carrier: event.target.value, tracking: current[firstItem.id]?.tracking ?? "" } }))} /></label>
                <label className="field-label">Tracking number<input className="text-input" value={shipment?.tracking ?? ""} onChange={(event) => setShipping((current) => ({ ...current, [firstItem.id]: { carrier: current[firstItem.id]?.carrier ?? "", tracking: event.target.value } }))} /></label>
                <button className="button button-dark" type="button" disabled={busy === `dispatch-${firstItem.id}` || !shipment?.carrier?.trim() || !shipment?.tracking?.trim()} onClick={() => void perform(`dispatch-${firstItem.id}`, "seller_dispatch", { itemId: firstItem.id, carrier: shipment?.carrier, trackingNumber: shipment?.tracking })}>{busy === `dispatch-${firstItem.id}` ? "Submitting…" : `Submit tracking for ${group.length} ${group.length === 1 ? "item" : "items"}`}</button>
              </div>
            </div>;
          })}
        </div>
      </div>}
      {filteredActiveSellerItems.length
        ? <div className="commerce-list">{visibleActiveSellerItems.map((item) => renderSellerItem(item))}</div>
        : <p className="commerce-note">{activeSellerItems.length ? "No active selling orders match your search and status filter." : data.sellerOpenOrdersCount ? "Some older active orders are outside the recent list. Open Selling order history and load older orders to find them." : "No active selling orders."}</p>}
      {renderOrderPagination(filteredActiveSellerItems.length, currentSellerActivePage, sellerActivePageCount, "active selling orders", setSellerActivePage)}
      </div>
      <details className="commerce-history">
        <summary>Selling order history · items <span className="commerce-section-count">{data.sellerHistoryItemCount}</span></summary>
        {data.sellerHistoryItemCount > 0 && <button className="button button-outline commerce-history-clear" type="button" disabled={busy !== ""} onClick={() => {
          if (window.confirm("Hide all entries from your selling order history? This only removes them from your view; transaction records remain available to Madinimarket.")) {
            void perform("clear-seller-history", "clear_order_history", { side: "seller" });
          }
        }}>{busy === "clear-seller-history" ? "Clearing…" : "Clear all selling history"}</button>}
        {visibleCompletedSellerPayoutGroups.length > 0 && <div className="commerce-seller-payout-groups">
          <h4>Completed seller payouts</h4>
          {visibleCompletedSellerPayoutGroups.map(([payoutGroupKey, items]) => {
            const firstItem = items[0];
            const sellerAmount = items.reduce((total, item) => total + Number(item.seller_amount), 0);
            return <div className="commerce-delivery-details commerce-seller-payout-group" key={payoutGroupKey}>
              <strong><span className="commerce-order-number">Order {firstItem.order?.control_number}</span> · {items.length} {items.length === 1 ? "item" : "items"}</strong>
              {firstItem.shipping_carrier && firstItem.tracking_number && <span>Shipment: {firstItem.shipping_carrier} · Tracking {firstItem.tracking_number}</span>}
              <ul>{items.map((item) => <li key={item.id}>{item.mineral_name} · {item.weight} {item.unit}: {amount(item.seller_amount, item.currency)}</li>)}</ul>
              <strong>Total payout: {amount(sellerAmount, firstItem.currency)}</strong>
              {firstItem.payout_bank_name && firstItem.payout_bank_account_number && firstItem.payout_bank_account_holder_name ? <>
                <span>Bank Name: {firstItem.payout_bank_name}</span>
                <span>Account Number: {firstItem.payout_bank_account_number}</span>
                <span>Account Holder Name: {firstItem.payout_bank_account_holder_name}</span>
                {firstItem.payout_bank_snapshot_at && <small>Details captured {new Date(firstItem.payout_bank_snapshot_at).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })} East Africa time</small>}
              </> : <span>No bank account details were recorded for this payout.</span>}
              {firstItem.payout_reference && <span>Transaction reference: {firstItem.payout_reference}</span>}
              {firstItem.payout_receipt_url && <a className="certificate-file-link" href={firstItem.payout_receipt_url} target="_blank" rel="noreferrer">View payout receipt</a>}
            </div>;
          })}
        </div>}
        {filteredSellerHistory.length
          ? <div className="commerce-list commerce-history-list">{visibleSellerHistory.map((item) => renderSellerItem(item, true))}</div>
          : <p className="commerce-note">{sellerItemHistory.length ? "No history orders match your search and status filter." : "No completed or closed orders yet."}</p>}
        {filteredSellerHistory.length > orderPageSize && renderOrderPagination(filteredSellerHistory.length, currentSellerHistoryPage, sellerHistoryPageCount, "selling history items", setSellerHistoryPage)}
        {sellerHistoryHasMore && <button className="button button-outline commerce-history-more" type="button" disabled={historyLoading !== ""} onClick={() => void loadOlderHistory("seller")}>{historyLoading === "seller" ? "Loading…" : "Load older orders"}</button>}
      </details>
    </section>}
    {selectedPrivateThread && !acceptOffer && !declineOffer && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target) setSelectedPrivateThreadId(null); }}>
      <div className="dialog-card commerce-private-dialog" role="dialog" aria-modal="true" aria-labelledby="private-thread-title">
        <div className="dialog-kicker">{selectedPrivateThread.side === "buyer" ? "OFFERS AS BUYER" : "OFFERS AS SELLER"}</div>
        <h2 id="private-thread-title">{selectedPrivateThread.request?.mineral_name ?? "Private mineral offer"} · Request #{selectedPrivateThread.request_id}</h2>
        {selectedPrivateThread.offers.map((offer) => <PrivateOfferScrollPanel key={offer.id}>
          <div className="commerce-order-heading"><strong>Offer {offer.attempt_number} · {offer.mineral_name}</strong><span>{privateOfferStatusLabel(offer.status, selectedPrivateThread.side, selectedPrivateThread.close_reason, selectedPrivateThread.state)}</span></div>
          {offer.status === "awaiting_buyer_checkout" && offer.checkout_deadline && <p className="commerce-note">Checkout must be completed by {new Date(offer.checkout_deadline).toLocaleString("en-GB", { timeZone: "Africa/Dar_es_Salaam" })} East Africa time. If the deadline passes, the acceptance is cancelled, the request reopens, and other eligible offers become available again.</p>}
          {offer.status === "closed" && selectedPrivateThread.close_reason === "buyer_checkout_expired" && <p className="commerce-note">The checkout deadline passed before an order was created. No payment was taken; the buyer request and eligible competing offers are available again.</p>}
          {offer.status === "ordered" && <p className="commerce-note">The order has been created. Continue with payment, shipping, delivery confirmation, and dispute handling in My orders.</p>}
          {offer.signed_image_url && <div className="commerce-private-image"><Image src={offer.signed_image_url} alt={`${offer.mineral_name} private offer`} width={800} height={800} unoptimized /></div>}
          {selectedPrivateThread.request
            ? <div className="private-offer-comparison">
                {selectedPrivateThread.side === "buyer"
                ? <div className="private-offer-compare-column">
                    <span className="private-offer-compare-title">Your original request</span>
                    <span><strong>Mineral name:</strong> {selectedPrivateThread.request.mineral_name}</span>
                    <span><strong>Total weight:</strong> {selectedPrivateThread.request.weight} {selectedPrivateThread.request.unit}</span>
                    <span><strong>Color:</strong> {selectedPrivateThread.request.color}</span>
                    <span><strong>Shape:</strong> {selectedPrivateThread.request.shape}</span>
                    <span><strong>Quality:</strong> {selectedPrivateThread.request.quality}</span>
                    <span><strong>Location:</strong> {selectedPrivateThread.request.location}</span>
                    <strong className="private-offer-request-price">Your requested offer: {amount(selectedPrivateThread.request.offer, selectedPrivateThread.request.currency)}</strong>
                  </div>
                : <div className="private-offer-compare-column">
                    <span className="private-offer-compare-title">Your offer</span>
                    <span><strong>Mineral name:</strong> {offer.mineral_name}</span>
                    <span><strong>Total weight:</strong> {offer.weight} {offer.unit}</span>
                    <span><strong>Color:</strong> {offer.color}</span>
                    <span><strong>Shape:</strong> {offer.shape}</span>
                    <span><strong>Quality:</strong> {offer.quality}</span>
                    <span><strong>Country:</strong> {offer.country}</span>
                    <span><strong>Region:</strong> {offer.region}</span>
                    <span><strong>District:</strong> {offer.district}</span>
                    <strong className="private-offer-total-price">Seller’s offer — buyer should pay a total of: {amount(offer.total_price, offer.currency)}</strong>
                  </div>}
                {selectedPrivateThread.side === "buyer"
                ? <div className="private-offer-compare-column">
                    <span className="private-offer-compare-title">Seller’s offer</span>
                    <span><strong>Mineral name:</strong> {offer.mineral_name}</span>
                    <span><strong>Total weight:</strong> {offer.weight} {offer.unit}</span>
                    <span><strong>Color:</strong> {offer.color}</span>
                    <span><strong>Shape:</strong> {offer.shape}</span>
                    <span><strong>Quality:</strong> {offer.quality}</span>
                    <span><strong>Country:</strong> {offer.country}</span>
                    <span><strong>Region:</strong> {offer.region}</span>
                    <span><strong>District:</strong> {offer.district}</span>
                    <strong className="private-offer-total-price">Seller’s offer — buyer should pay a total of: {amount(offer.total_price, offer.currency)}</strong>
                  </div>
                : <div className="private-offer-compare-column">
                    <span className="private-offer-compare-title">Buyer’s original request</span>
                    <span><strong>Mineral name:</strong> {selectedPrivateThread.request.mineral_name}</span>
                    <span><strong>Total weight:</strong> {selectedPrivateThread.request.weight} {selectedPrivateThread.request.unit}</span>
                    <span><strong>Color:</strong> {selectedPrivateThread.request.color}</span>
                    <span><strong>Shape:</strong> {selectedPrivateThread.request.shape}</span>
                    <span><strong>Quality:</strong> {selectedPrivateThread.request.quality}</span>
                    <span><strong>Location:</strong> {selectedPrivateThread.request.location}</span>
                    <strong className="private-offer-request-price">Buyer’s requested offer: {amount(selectedPrivateThread.request.offer, selectedPrivateThread.request.currency)}</strong>
                  </div>}
                {selectedPrivateThread.request.currency === offer.currency && <p className="private-offer-difference">{offerDifference(selectedPrivateThread.request.offer, offer.total_price, offer.currency, selectedPrivateThread.side)}</p>}
              </div>
            : <p>Seller’s offer — buyer should pay a total of: <strong>{amount(offer.total_price, offer.currency)}</strong>{offer.seller_amount !== undefined && offer.platform_fee_amount !== undefined ? ` · Seller price ${amount(offer.seller_amount, offer.currency)} + Madinimarket fee ${amount(offer.platform_fee_amount, offer.currency)}` : ""}</p>}
          {offer.signed_certificate_url
            ? <a className="certificate-file-link" href={offer.signed_certificate_url} target="_blank" rel="noreferrer">View mineral certificate{offer.certificate_file_name ? `: ${offer.certificate_file_name}` : ""}</a>
            : selectedPrivateThread.side === "buyer"
              ? <p className="commerce-warning"><strong>No mineral certificate uploaded. Accept this offer at your own risk.</strong></p>
              : <p className="commerce-note"><strong>No mineral certificate was uploaded with this offer.</strong></p>}
          {selectedPrivateThread.side === "buyer" && offer.status === "pending" && <div className="commerce-private-actions"><button className="button button-dark" type="button" onClick={() => { setAcceptOffer(offer); setAcceptRequestOffer(selectedPrivateThread.request?.offer ?? null); setAcceptRequestCurrency(selectedPrivateThread.request?.currency ?? offer.currency); setAcceptRequestDetails(selectedPrivateThread.request); }}>Accept to buy</button><button className="button button-outline" type="button" onClick={() => { setDeclineOffer(offer); setDeclineReason(""); }}>Decline offer</button></div>}
          {selectedPrivateThread.side === "seller" && offer.status === "declined" && <p className="commerce-warning"><strong>Buyer declined:</strong> {offer.decline_reason}{offer.decline_explanation ? ` — ${offer.decline_explanation}` : ""}{selectedPrivateThread.state === "open" && <><br />Remaining offer attempts: {Math.max(0, 3 - offer.attempt_number)}.</>}</p>}
          {selectedPrivateThread.side === "seller" && (offer.status === "accepted" || offer.status === "awaiting_buyer_checkout") && <p className="commerce-note"><strong>Buyer accepted your offer.</strong> The buyer can now enter delivery details.</p>}
        </PrivateOfferScrollPanel>)}
        {selectedPrivateThread.side === "buyer" && selectedCheckoutOffer?.status === "awaiting_buyer_checkout" && <form className="commerce-checkout" onSubmit={(event) => { event.preventDefault(); if (busy !== "") return; void performPrivateOffer(checkoutOfferKey, { action: "checkout_offer", offerId: selectedCheckoutOffer.id, buyerName, buyerPhone, country, region, district, address }); }}>
          <h4>Confirm mineral and delivery details</h4>
          <p className="commerce-note">{selectedCheckoutOffer.availability_confirmed_at
            ? "The seller confirmed availability when sending this offer. Confirm your delivery details to create the order; the payment deadline starts after checkout."
            : "Confirm your delivery details to create the order. The seller must confirm availability before the payment window begins."}</p>
          <label className="field-label">Buyer name<input className="text-input" required maxLength={120} value={buyerName} onChange={(event) => setBuyerName(event.target.value)} /></label>
          <label className="field-label">Phone number<input className="text-input" required maxLength={40} value={buyerPhone} onChange={(event) => setBuyerPhone(event.target.value)} /></label>
          <div className="field-row"><label className="field-label">Country<input className="text-input" required value={country} onChange={(event) => setCountry(event.target.value)} /></label><label className="field-label">Region<input className="text-input" required value={region} onChange={(event) => setRegion(event.target.value)} /></label><label className="field-label">District<input className="text-input" required value={district} onChange={(event) => setDistrict(event.target.value)} /></label><label className="field-label">Street / address<input className="text-input" required maxLength={300} value={address} onChange={(event) => setAddress(event.target.value)} /></label></div>
          <button className="button button-dark" type="submit" disabled={busy !== ""} aria-busy={checkoutBusy}>{checkoutBusy ? "Confirming…" : "Confirm and continue"}</button>
          <button className="button button-outline" type="button" disabled={busy !== ""} aria-busy={cancelAcceptanceBusy} onClick={() => {
            if (window.confirm("Cancel this accepted offer and make your buyer request available for new offers again?")) {
              void performPrivateOffer(cancelAcceptanceKey, { action: "cancel_offer_acceptance", offerId: selectedCheckoutOffer.id });
            }
          }}>{cancelAcceptanceBusy ? "Cancelling…" : "Cancel accepted offer"}</button>
        </form>}
        {selectedPrivateThread.side === "seller" && selectedPrivateThread.state === "open" && ["declined", "closed"].includes(selectedPrivateThread.offers[selectedPrivateThread.offers.length - 1]?.status ?? "") && selectedPrivateThread.attempt_count < 3 && selectedPrivateThread.request && selectedPrivateThread.request_id !== null && data.privateOffers.feeRate !== null && <div className="commerce-revised-offer"><h4>{selectedPrivateThread.offers[selectedPrivateThread.offers.length - 1]?.status === "closed" ? "Send a new offer" : "Send a revised offer"} ({selectedPrivateThread.attempt_count}/3 used)</h4><PrivateOfferForm requestId={selectedPrivateThread.request_id} threadId={selectedPrivateThread.id} feeRate={data.privateOffers.feeRate} usdEnabled={data.privateOffers.usdEnabled} defaultCurrency={data.privateOffers.usdEnabled ? selectedPrivateThread.request.currency : "TZS"} submitting={busy === `revise-offer-${selectedPrivateThread.id}`} onSubmit={(details) => void performPrivateOffer(`revise-offer-${selectedPrivateThread.id}`, details)} /></div>}
        <div className="dialog-actions">
          {selectedPrivateThread.state === "open" && <button className="button button-outline" type="button" disabled={busy !== ""} onClick={() => {
            const isSeller = selectedPrivateThread.side === "seller";
            if (window.confirm(isSeller
              ? "Withdraw this offer? The buyer will no longer be able to accept it."
              : "Close this private offer? No more offers or revised attempts can be sent.")) {
              void performPrivateOffer(`close-offer-${selectedPrivateThread.id}`, { action: "close_offer_thread", threadId: selectedPrivateThread.id });
            }
          }}>{selectedPrivateThread.side === "seller" ? "Withdraw offer" : "Close offer"}</button>}
          {selectedPrivateThread.state === "closed" && <button className="button button-outline" type="button" disabled={busy !== ""} onClick={() => { if (window.confirm("Delete this closed private offer from your view?")) void performPrivateOffer(`delete-offer-${selectedPrivateThread.id}`, { action: "delete_closed_offer_thread", threadId: selectedPrivateThread.id }); }}>Delete closed offer</button>}
          <button className="button button-dark" type="button" disabled={busy !== ""} onClick={() => setSelectedPrivateThreadId(null)}>Close panel</button>
        </div>
      </div>
    </div>}
    {!acceptOffer && !declineOffer && <CommerceDialogScrollIndicator />}
    {(acceptOffer || declineOffer) && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.currentTarget === event.target && busy === "") { setAcceptOffer(null); setDeclineOffer(null); } }}>
      {acceptOffer && <div className="dialog-card commerce-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="accept-offer-title" aria-busy={acceptOfferBusy}>
        <div className="dialog-kicker">CONFIRM PURCHASE</div>
        <h2 id="accept-offer-title">Accept this offer to buy?</h2>
        {acceptRequestOffer !== null && <p><strong>Your requested offer:</strong> {amount(acceptRequestOffer, acceptRequestCurrency)}</p>}
        <p><strong>Seller’s offer — buyer should pay a total of:</strong> {amount(acceptOffer.total_price, acceptOffer.currency)}</p>
        {acceptRequestDetails && <div className="commerce-note"><strong>Compared mineral details</strong><br />Your request: {acceptRequestDetails.mineral_name}, {acceptRequestDetails.weight} {acceptRequestDetails.unit}, {acceptRequestDetails.color}, {acceptRequestDetails.shape}, {acceptRequestDetails.quality}, {acceptRequestDetails.location}<br />Seller offer: {acceptOffer.mineral_name}, {acceptOffer.weight} {acceptOffer.unit}, {acceptOffer.color}, {acceptOffer.shape}, {acceptOffer.quality}, {acceptOffer.district}, {acceptOffer.region}, {acceptOffer.country}</div>}
        {acceptOffer.signed_certificate_url
          ? <p><strong>Mineral certificate:</strong> Available to view privately.</p>
          : <p className="commerce-warning"><strong>No mineral certificate uploaded. Accept this offer at your own risk.</strong></p>}
        <p className="commerce-note"><strong>You will not pay until checkout.</strong> {acceptOffer.availability_confirmed_at
          ? "The seller confirmed availability with this offer. Confirming your delivery details starts the payment window."
          : "The seller will confirm availability after checkout."}</p>
        <p className="commerce-warning">By clicking Accept to Buy, you agree to purchase this mineral at the seller’s offered total price of {amount(acceptOffer.total_price, acceptOffer.currency)}.</p>
        <div className="dialog-actions"><button type="button" className="button button-outline" disabled={busy !== ""} onClick={() => setAcceptOffer(null)}>Cancel</button><button type="button" className="button button-dark" disabled={busy !== ""} aria-busy={acceptOfferBusy} onClick={async () => { const offer = acceptOffer; if (!offer || busy !== "") return; const succeeded = await performPrivateOffer(`offer-${offer.id}`, { action: "decide_offer", offerId: offer.id, agree: true }); if (succeeded) setAcceptOffer(null); }}>{acceptOfferBusy ? "Processing…" : "Accept to Buy"}</button></div>
      </div>}
      {declineOffer && <form className="dialog-card commerce-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="decline-offer-title" onSubmit={(event) => { event.preventDefault(); const offer = declineOffer; if (!declineReason) return; setDeclineOffer(null); void performPrivateOffer(`offer-${offer.id}`, { action: "decide_offer", offerId: offer.id, agree: false, declineReason }); }}>
        <div className="dialog-kicker">DECLINE OFFER</div>
        <h2 id="decline-offer-title">Decline this offer?</h2>
        <p className="commerce-note">The seller will see your reason. <strong>This action cannot be undone.</strong></p>
        <label className="field-label">Reason<select className="text-input" required value={declineReason} onChange={(event) => setDeclineReason(event.target.value)}><option value="">Choose a reason</option><option>Price is too high</option><option>Mineral details do not match</option><option>Certificate is missing or unsuitable</option><option>Photo is unclear</option><option>Changed my mind</option><option>Other reason</option></select></label>
        <div className="dialog-actions"><button type="button" className="button button-outline" onClick={() => setDeclineOffer(null)}>Cancel</button><button type="submit" className="button button-dark" disabled={busy !== "" || !declineReason}>Decline and send reason</button></div>
      </form>}
    </div>}
  </div>;
}
