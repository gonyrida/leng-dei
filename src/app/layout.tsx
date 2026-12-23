import type { Metadata } from "next";
import { Cormorant_Garamond, DM_Sans, Noto_Sans_Khmer } from "next/font/google";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const notoKhmer = Noto_Sans_Khmer({
  variable: "--font-khmer",
  subsets: ["khmer"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://lengdei-garden.org"),
  title: { default: "Leng Dei | Play with the Soil", template: "%s · Leng Dei" },
  description: "A social enterprise in Phnom Penh connecting people with soil, biodiversity, and environmental care.",
  openGraph: { siteName: "Leng Dei", locale: "en_KH", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${dmSans.variable} ${cormorant.variable} ${notoKhmer.variable}`}>
      <body>{children}</body>
    </html>
  );
}
