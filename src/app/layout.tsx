import type { Metadata } from "next";
import "./globals.css";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { GovernanceProvider } from "@/context/GovernanceStore";
import AppShell from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: `GOVERNIN v4.0 — ${ACTIVE_ORG_PROFILE.orgShortName} COBIT 2019 Governance Suite`,
  description: `Platform Tata Kelola TI Berbasis COBIT 2019, Design Factors Studio, Evidence Vault S3 SHA-256 & WORM Audit Trail — ${ACTIVE_ORG_PROFILE.orgLegalName}`,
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
