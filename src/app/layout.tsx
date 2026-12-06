import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Noto_Sans_Devanagari } from "next/font/google";
import { getAppUrl } from "@/lib/utils";
import { LiveTvTicker } from "@/components/layout/LiveTvTicker";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const appUrl = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "VOTE METER – हिमाचल प्रदेश Opinion Poll 2027 | जनता का मूड, जनता की आवाज़!",
    template: "%s | VOTE METER",
  },
  description:
    "हिमाचल प्रदेश की सभी 68 विधानसभा सीटों पर जनता का स्वतंत्र Opinion Poll 2027। बिना रजिस्ट्रेशन अपनी राय दर्ज करें, उम्मीदवार प्रोफाइल देखें और लाइव Opinion Trends जानें।",
  keywords: [
    "Vote Meter",
    "Himachal Pradesh Election 2027",
    "Himachal Opinion Poll 2027",
    "HP 68 Assembly Constituencies",
    "हिमाचल विधानसभा चुनाव 2027",
    "जनता का मूड",
  ],
  openGraph: {
    type: "website",
    locale: "hi_IN",
    siteName: "VOTE METER",
    title: "VOTE METER – हिमाचल प्रदेश Opinion Poll 2027",
    description: "जनता का मूड, जनता की आवाज़! हिमाचल की सभी 68 विधानसभा सीटों पर स्वतंत्र Public Opinion Poll.",
  },
  twitter: {
    card: "summary_large_image",
    title: "VOTE METER – हिमाचल प्रदेश Opinion Poll 2027",
    description: "जनता का मूड, जनता की आवाज़! हिमाचल की सभी 68 विधानसभा सीटों पर अपनी राय दें।",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="hi"
      className={`${jakarta.variable} ${devanagari.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 pb-[82px] text-slate-900 sm:pb-[58px]">
        {children}
        <LiveTvTicker />
      </body>
    </html>
  );
}
