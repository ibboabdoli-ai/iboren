"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { isAdminPath } from "./lib/adminPath";

const apiBase = "https://chat.proffera.se";

export default function PublicSiteChat() {
  const pathname = usePathname();
  // The third-party popup obscures fields and actions on the booking form.
  if (!pathname || isAdminPath(pathname) || /^\/(?:en\/)?boka-utan-konto(?:\/|$)/.test(pathname)) return null;

  return (
    <Script
      id="iboren-proffera-chat"
      src={`${apiBase}/widget.js?v=20260616-4`}
      data-client-id="iboren"
      data-api-base={apiBase}
      strategy="afterInteractive"
    />
  );
}
