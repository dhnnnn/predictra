import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Predictra — Real-World Risk Hedging on Stellar",
  description: "Binary prediction markets settled by multi-oracle median with circuit breaker.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
