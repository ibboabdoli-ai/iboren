import type { Metadata } from "next";
import EmployeeAdminPanel from "./EmployeeAdminPanel";

export const metadata: Metadata = {
  title: "Personalärenden | Iboren Admin",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminEmployeesPage() {
  return <EmployeeAdminPanel />;
}
