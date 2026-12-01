import { publicPageMetadata } from "../../lib/siteMetadata";
import type { Metadata } from "next";
import { EnglishServicePage } from "../EnglishServicePage";

export const metadata: Metadata = publicPageMetadata("/en/office-cleaning", {
  title: "Office cleaning in Södertälje and Stockholm – Iboren",
  description: "Send a clear request for office cleaning in Södertälje and Stockholm. Iboren collects location, area, frequency, preferred time and notes for a business quote.",
});

export default function EnglishOfficeCleaningPage() {
  return <EnglishServicePage service="office" />;
}
