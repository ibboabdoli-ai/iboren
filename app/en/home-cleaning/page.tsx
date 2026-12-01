import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import { EnglishServicePage } from "../EnglishServicePage";

export const metadata: Metadata = publicPageMetadata("/en/home-cleaning", {
  title: "Home cleaning in Södertälje and Stockholm – Iboren",
  description: "Send a clear request for home cleaning in Södertälje and Stockholm. Iboren collects address, size, rooms, date and special requests.",
});

export default function EnglishHomeCleaningPage() {
  return <EnglishServicePage service="home" />;
}
