import type { Metadata } from "next";
import EmployeeOnboardingPanel from "./EmployeeOnboardingPanel";

export const metadata: Metadata = {
  title: "Mina personaluppgifter och avtal | Iboren",
  robots: { index: false, follow: false, nocache: true },
};

export default function CleanerOnboardingPage() {
  return <EmployeeOnboardingPanel />;
}
