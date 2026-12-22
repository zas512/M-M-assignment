import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./review.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ledger Review | Candidate review",
  description: "Evidence-based résumé review for the Excel & Cost Accountant assessment.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={geistSans.variable}>
      <body>{children}</body>
    </html>
  );
}
