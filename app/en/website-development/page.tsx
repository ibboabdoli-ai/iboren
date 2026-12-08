import WebsiteDevelopmentPage from "../../WebsiteDevelopmentPage";
import { publicPageMetadata } from "../../lib/siteMetadata";

export const metadata = publicPageMetadata("/en/website-development", {
  title: "Website development in Södertälje | Iboren",
  description: "Iboren develops websites for individuals and businesses. Tell us about your project to discuss content, features, scope, timeline and price."
});

export default function Page() {
  return <WebsiteDevelopmentPage language="en" />;
}
