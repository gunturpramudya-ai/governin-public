import type { Metadata } from "next";
import "./globals.css";
import { GovernanceProvider } from "@/context/GovernanceStore";
import AppShell from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "GOVERNIN v2 — COBIT 2019 Governance & Policy Workbench",
  description:
    "Enterprise COBIT 2019 Assessor Workbench, Guided Survey & CAPA Remediation Platform — PT Nusantara Digital Tbk — COBIT 2019 Governance Suite",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        <GovernanceProvider>
          <AppShell>{children}</AppShell>
        </GovernanceProvider>
      </body>
    </html>
  );
}
