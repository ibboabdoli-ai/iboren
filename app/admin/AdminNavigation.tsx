"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import PrivateLink from "../components/onboarding/PrivateLink";
import styles from "./admin.module.css";

const primaryLinks = [
  { href: "/admin", label: "Bokningar" },
  { href: "/admin/public-requests", label: "Förfrågningar" },
  { href: "/admin/operations", label: "Att göra" }
];

const toolLinks = [
  { href: "/admin/time-reports", label: "Tidrapporter" },
  { href: "/admin/payroll-basis", label: "Löneunderlag" },
  { href: "/admin/payroll-paid", label: "Utbetalningsarkiv" },
  { href: "/admin/reviews", label: "Kundomdömen" },
  { href: "/admin/analytics", label: "Besöksstatistik" },
  { href: "/admin/growth", label: "Synlighet · مرغی" },
  { href: "/admin#staff-access", label: "Personalbehörigheter" },
  { href: "/supervisor", label: "Arbetsledarvy" },
  { href: "/cleaner", label: "Personalvy · Svenska" },
  { href: "/en/cleaner", label: "Personalvy · English" },
  { href: "/profile", label: "Min profil" },
  { href: "/", label: "Till webbplatsen" }
];

export default function AdminNavigation() {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  useEffect(() => {
    function dismissOutside(event: PointerEvent) {
      const details = menu.current;
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) details.open = false;
    }

    document.addEventListener("pointerdown", dismissOutside, true);
    return () => document.removeEventListener("pointerdown", dismissOutside, true);
  }, []);

  return (
    <div className={styles.adminNav}>
      <div className={styles.adminNavInner}>
        <Link href="/admin" className={styles.adminBrand} onClick={closeMenu}>Iboren Admin</Link>
        <nav className={styles.adminNavLinks} aria-label="Administration">
          {primaryLinks.map(({ href, label }) => (
            <Link key={href} href={href} onClick={closeMenu} aria-current={pathname === href ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <details
          ref={menu}
          className={styles.adminTools}
          onBlur={(event) => {
            // A touch can blur the summary without a new focus target before the link activates.
            const nextFocus = event.relatedTarget;
            if (nextFocus && !event.currentTarget.contains(nextFocus)) closeMenu();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menu.current?.open) {
              closeMenu();
              summary.current?.focus();
            }
          }}
        >
          <summary ref={summary}>Verktyg <ChevronDown size={15} aria-hidden="true" /></summary>
          <nav className={styles.adminToolLinks} aria-label="Adminverktyg">
            <PrivateLink href="/admin/employees">Personalärenden</PrivateLink>
            {toolLinks.map(({ href, label }) => (
              <Link key={href} href={href} onClick={closeMenu} aria-current={pathname === href ? "page" : undefined}>
                {label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </div>
  );
}
