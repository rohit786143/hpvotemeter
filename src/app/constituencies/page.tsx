import React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ConstituencyExplorer } from "@/components/constituencies/ConstituencyExplorer";
import { getAllConstituenciesWithStats } from "@/lib/queries";
import { getAppUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "सभी 68 विधानसभा क्षेत्र – हिमाचल प्रदेश Opinion Poll 2027",
  description:
    "हिमाचल प्रदेश के सभी 12 जिलों की 68 विधानसभा सीटों की सूची, उम्मीदवार प्रोफाइल और लाइव 2027 Opinion Poll देखें।",
  alternates: {
    canonical: `${getAppUrl()}/constituencies`,
  },
};

export default async function ConstituenciesPage() {
  const constituencies = await getAllConstituenciesWithStats();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 rounded-3xl bg-[#0B1B3B] p-7 text-white sm:p-10">
            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200">
              Himachal Pradesh Legislative Assembly • 68 Seats
            </span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              सभी 68 विधानसभा क्षेत्र (All 68 Constituencies)
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              अपनी विधानसभा सीट या जिला खोजें, सूचीबद्ध उम्मीदवारों की जानकारी देखें और बिना रजिस्ट्रेशन अपनी राय दर्ज करें।
            </p>
          </div>

          <ConstituencyExplorer constituencies={constituencies} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
