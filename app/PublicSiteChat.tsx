"use client";

import { MessageCircle } from "lucide-react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { isOnboardingPage } from "./lib/onboarding/paths";
import { isAdminPath } from "./lib/adminPath";

const apiBase = "https://chat.proffera.se";

export default function PublicSiteChat() {
  const pathname = usePathname();
  const [enabled, setEnabled] = useState(false);
  const bookingForm = Boolean(pathname && /^\/(?:en\/)?boka-utan-konto(?:\/|$)/.test(pathname));
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const hidden = !pathname || isAdminPath(pathname) || isOnboardingPage(pathname);

  useEffect(() => {
    if (hidden || enabled || bookingForm) return;
    // Both the home header and the shared navigation expose the same chat position.
    const host = document.querySelector<HTMLElement>("header [data-chat-slot]");
    setSlot(host);
    if (host) return;
    // A streamed route can mount its header after this component.
    const observer = new MutationObserver(() => {
      const target = document.querySelector<HTMLElement>("header [data-chat-slot]");
      if (target) {
        setSlot(target);
        observer.disconnect();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname, hidden, enabled, bookingForm]);

  if (hidden) return null;
  // Hide a widget already loaded on another page when navigating to the form.
  if (bookingForm) return <style>{"#service-ai-chat-root { display: none !important; }"}</style>;

  return (
    <>
      {!enabled && slot && createPortal(
        <button
          type="button"
          className="chat-launch"
          onClick={() => setEnabled(true)}
          aria-label={pathname.startsWith("/en") ? "Open chat" : "Öppna chatt"}
          title={pathname.startsWith("/en") ? "Open chat" : "Öppna chatt"}
        >
          <MessageCircle size={20} aria-hidden="true" />
        </button>,
        slot
      )}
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
