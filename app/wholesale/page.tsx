import { permanentRedirect } from "next/navigation";

// Wholesale products live in the shop, filtered
export default function WholesalePage() {
  permanentRedirect("/shop?wholesale=1");
}
