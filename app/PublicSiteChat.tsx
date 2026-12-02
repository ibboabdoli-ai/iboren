"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isOnboardingPage } from "./lib/onboarding/paths";
import { isAdminPath } from "./lib/adminPath";

const apiBase = "https://chat.proffera.se";

export default function PublicSiteChat() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const bookingForm = Boolean(pathname && /^\/(?:en\/)?boka-utan-konto(?:\/|$)/.test(pathname));
  if (!pathname || isAdminPath(pathname) || isOnboardingPage(pathname)) return null;
  // Hide a widget already loaded on another page when navigating to the form.
  if (bookingForm) return <style>{"#service-ai-chat-root { display: none !important; }"}</style>;

  return (
    <>
      {!enabled && <button type="button" onClick={() => setEnabled(true)} className="fixed bottom-4 right-4 z-40 rounded-full border border-gold/40 bg-burgundy px-4 py-3 text-sm font-bold text-porcelain shadow-lg hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold">{pathname.startsWith("/en") ? "Open chat" : "Öppna chatt"}</button>}
      {enabled && <Script
        id="iboren-proffera-chat"
        src={`${apiBase}/widget.js?v=20260616-4`}
        data-client-id="iboren"
        data-api-base={apiBase}
        strategy="afterInteractive"
      />}
    </>
  );
}
