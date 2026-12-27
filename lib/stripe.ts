import "server-only";
import Stripe from "stripe";

export const paymentsReady = () => !!(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
export const paymentMode = () => (/^[sr]k_live_/.test(process.env.STRIPE_SECRET_KEY ?? "") ? "live" : "test");

let client: Stripe | undefined;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY is not set");
  // STRIPE_API_BASE is only used by the automated tests.
  const base = process.env.STRIPE_API_BASE ? new URL(process.env.STRIPE_API_BASE) : null;
  return (client ??= new Stripe(process.env.STRIPE_SECRET_KEY, base
    ? { host: base.hostname, port: base.port, protocol: "http" }
    : {}));
}
