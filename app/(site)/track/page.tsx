import { TrackForm } from "@/components/track-form";
import { Single } from "@/components/page";

export const metadata = { title: "Track an order" };
export default function Track() {
  return <Single title="Track an order" intro="Your order number starts with BF- and is in your confirmation email."><TrackForm /></Single>;
}
