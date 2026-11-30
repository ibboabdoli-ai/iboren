"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./admin.module.css";

const adminLinks = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/operations", label: "Operations" },
  { href: "/admin/public-requests", label: "Public requests" },
  { href: "/admin/time-reports", label: "Time reports" },
  { href: "/admin/payroll-basis", label: "Payroll basis" },
  { href: "/admin/payroll-paid", label: "Paid archive" },
  { href: "/supervisor", label: "Supervisor" },
  { href: "/profile", label: "Profile" }
];

export default function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav className={styles.adminNav} aria-label="Admin quick navigation">
      <div className={styles.adminNavLinks}>
        {adminLinks.map(({ href, label }) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
