export type OrderStatus = "awaiting_payment" | "new" | "accepted" | "in_progress" | "in_review" | "completed" | "rejected" | "cancelled";
export type PaymentStatus = "unpaid" | "pending" | "paid" | "failed" | "partially_refunded" | "refunded";
export type LeadStatus = "prospect" | "contacted" | "replied" | "quoted" | "won" | "lost";

export type User = {
  id: string; email: string; name: string; business_name: string; phone: string;
  role: "customer" | "admin"; disabled: boolean; referral_code: string; referred_by: string | null; source: string; created_at: Date;
};
export type Service = { id: number; slug: string; name: string; tagline: string; description: string; art: string; active: boolean; sort: number };
export type Package = {
  id: number; service_id: number; name: string; price_cents: number; features: string[]; delivery_days: number;
  revisions: number; featured: boolean; active: boolean; sort: number;
};
export type Brief = {
  business_name: string; industry: string; about: string; needs: string; audience: string; style: string; links: string; deadline: string;
};
export type Order = {
  id: string; number: string; user_id: string; package_id: number | null; service_name: string; package_name: string;
  delivery_days: number; revisions: number; subtotal_cents: number; discount_cents: number; total_cents: number; discount_code: string | null;
  status: OrderStatus; payment_status: PaymentStatus; refunded_cents: number; brief: Brief; admin_notes: string;
  stripe_session_id: string | null; stripe_payment_intent: string | null;
  created_at: Date; paid_at: Date | null; due_at: Date | null; completed_at: Date | null;
};
export type FileRow = { id: string; order_id: string | null; kind: "customer" | "deliverable" | "portfolio"; name: string; mime: string; size: number; url: string | null; created_at: Date };
export type Message = { id: string; order_id: string; from_admin: boolean; body: string; read_at: Date | null; created_at: Date };
export type Lead = {
  id: number; business: string; contact_name: string; email: string; phone: string; website: string; city: string; industry: string;
  needs: string[]; source: string; status: LeadStatus; warm: boolean; opted_out: boolean; value_cents: number; follow_up: string | null;
  user_id: string | null; created_at: Date; first_contacted_at: Date | null; won_at: Date | null;
};
export type Template = { id: number; kind: "outreach" | "social"; name: string; subject: string; body: string };
export type PortfolioItem = {
  id: number; title: string; category: string; description: string; is_concept: boolean; art: string | null; file_id: string | null; link: string; active: boolean; sort: number;
};

export const ORDER_STATUS: Record<OrderStatus, string> = {
  awaiting_payment: "Awaiting payment", new: "Received", accepted: "Accepted", in_progress: "In progress",
  in_review: "Ready for your review", completed: "Completed", rejected: "Declined", cancelled: "Cancelled",
};
export const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  unpaid: "Not paid", pending: "Payment processing", paid: "Paid", failed: "Payment failed",
  partially_refunded: "Partly refunded", refunded: "Refunded",
};
export const LEAD_STATUS: Record<LeadStatus, string> = {
  prospect: "To contact", contacted: "Contacted", replied: "Replied", quoted: "Quoted", won: "Won", lost: "Lost",
};
export const NEEDS = ["Website", "Redesign", "Logo", "Social graphics", "Flyers", "Branding", "Content"];
export type ActionState = { error?: string; ok?: string };
