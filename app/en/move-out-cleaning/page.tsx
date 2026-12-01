import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import { EnglishServicePage } from "../EnglishServicePage";

export const metadata: Metadata = publicPageMetadata("/en/move-out-cleaning", {
  title: "Move-out cleaning in Södertälje and Stockholm – Iboren",
  description: "Send a structured request for move-out cleaning in Södertälje and Stockholm. Iboren collects size, address, date and special requirements.",
});

export default function EnglishMoveOutCleaningPage() {
  return <EnglishServicePage service="move" />;
}
