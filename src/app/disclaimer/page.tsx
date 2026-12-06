import React from "react";
import type { Metadata } from "next";
import { AlertTriangle } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getWebsiteSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "अस्वीकरण (Disclaimer)",
  description: "Vote Meter का कानूनी अस्वीकरण एवं निर्वाचन आयोग से असंबद्धता सूचना।",
};

export default async function DisclaimerPage() {
  const settings = await getWebsiteSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white">
            <h1 className="text-3xl font-extrabold">कानूनी अस्वीकरण (Legal Disclaimer)</h1>
          </div>

          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 shadow-sm sm:p-8">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-amber-600" />
              <div className="space-y-4">
                <p className="text-base font-bold leading-relaxed text-amber-950">
                  {settings.disclaimerHi}
                </p>
                <p className="text-sm leading-relaxed text-amber-900">
                  {settings.disclaimerEn}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
            <h2 className="text-lg font-extrabold text-[#0B1B3B]">अतिरिक्त स्पष्टीकरण</h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>Vote Meter का भारतीय निर्वाचन आयोग (Election Commission of India) या किसी सरकारी संस्थान से कोई संबंध नहीं है।</li>
              <li>वेबसाइट पर सूचीबद्ध या जनता द्वारा सुझाए गए नाम स्वतः आधिकारिक चुनावी नामांकन नहीं माने जाने चाहिए।</li>
              <li>चुनाव आचार संहिता या निर्वाचन अवधि के दौरान लागू होने वाले ओपिनियन पोल / एग्ज़िट पोल संबंधी भारतीय कानूनी प्रावधानों के अनुपालन हेतु पोल को किसी भी समय रोका या बंद किया जा सकता है।</li>
            </ul>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
