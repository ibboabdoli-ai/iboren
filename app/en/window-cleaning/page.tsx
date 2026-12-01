import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import { EnglishServicePage } from "../EnglishServicePage";

export const metadata: Metadata = publicPageMetadata("/en/window-cleaning", {
  title: "Window cleaning in Södertälje and Stockholm – Iboren",
  description: "Send a clear request for window cleaning in Södertälje and Stockholm. Iboren collects property details, access notes and preferred date.",
});

export default function EnglishWindowCleaningPage() {
  return <EnglishServicePage service="windows" />;
}
