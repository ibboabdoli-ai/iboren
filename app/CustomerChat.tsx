"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { isOnboardingPage } from "./lib/onboarding/paths";

const apiBase = "https://chat.proffera.se";

export default function CustomerChat() {
  const pathname = usePathname();
  if (!pathname || isOnboardingPage(pathname)) return null;
  return <Script id="iboren-proffera-chat" src={apiBase + "/widget.js?v=20260616-4"} strategy="afterInteractive" data-client-id="iboren" data-api-base={apiBase} />;
}
