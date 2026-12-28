import type { Metadata } from "next";
import { Schibsted_Grotesk, IBM_Plex_Mono } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { TickerBar } from "@/components/TickerBar";
import { WalletProvider } from "@/components/WalletProvider";
import "./globals.css";

const schibstedGrotesk = Schibsted_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Predictra — Real-World Risk Hedging on Stellar",
  description:
    "Binary prediction markets on Stellar settled by multi-oracle median with an automated circuit breaker.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${schibstedGrotesk.variable} ${ibmPlexMono.variable}`}
    >
      <body>
        <WalletProvider>
          <div className="sticky-head">
            <TickerBar />
            <Navbar />
          </div>
          <main className="shell page">{children}</main>
          <Footer />
        </WalletProvider>
      </body>
    </html>
  );
}
