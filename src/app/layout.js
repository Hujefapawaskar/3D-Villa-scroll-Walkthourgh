import { Marcellus, Mulish } from "next/font/google";
import Shell from "@/components/Shell";
import "./globals.css";

const marcellus = Marcellus({ weight: "400", subsets: ["latin"], variable: "--font-marcellus", display: "swap" });
const mulish = Mulish({ subsets: ["latin"], variable: "--font-mulish", display: "swap" });

// Where links to the pictures shown in previews lead. Vercel names its own address by itself
const { NEXT_PUBLIC_SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: host } = process.env;
const address = NEXT_PUBLIC_SITE_URL ?? (host ? `https://${host}` : "http://localhost:3000");

export const metadata = {
  metadataBase: new URL(address),
  title: { default: "BR Residences · Villa 07", template: "%s · BR Residences" },
  description: "One line. An entire home. Walk through Villa 07 from the blueprint to the horizon, then open it floor by floor.",
  openGraph: { type: "website", siteName: "BR Residences", images: ["/stills/dusk.webp"] },
};

export const viewport = { themeColor: "#dccfbe", viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${marcellus.variable} ${mulish.variable}`} suppressHydrationWarning>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
