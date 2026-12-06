import React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "नियम और शर्तें (Terms & Conditions)",
  description: "Vote Meter के उपयोग की शर्तें और ऑनलाइन वोटिंग नियम।",
};

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white">
            <h1 className="text-3xl font-extrabold">नियम और शर्तें एवं वोटिंग नियम (Terms & Voting Rules)</h1>
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">1. ऑनलाइन वोटिंग नियम (Voting Rules)</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>प्रत्येक विधानसभा के सक्रिय पोल में एक डिवाइस से केवल एक वैध वोट स्वीकार किया जाता है।</li>
                <li>एक ही डिवाइस से हिमाचल की अन्य विधानसभा सीटों के पोल में अलग-अलग वोट दिया जा सकता है।</li>
                <li>बंद, रोके गए या समय-सीमा समाप्त हो चुके पोल में वोट स्वीकार नहीं किए जाएंगे।</li>
                <li>स्वचालित बॉट्स, स्क्रिप्ट्स या स्पैम के माध्यम से वोटिंग करने का प्रयास सख्त वर्जित है और दर-सीमा (Rate Limiting) द्वारा ब्लॉक किया जाएगा।</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">2. उम्मीदवार सुझाव नियम</h2>
              <p className="mt-1.5">
                जनता द्वारा सुझाए गए नाम स्वतः प्रकाशित नहीं होते। अधिक सुझाव संख्या किसी उम्मीदवार को आधिकारिक या स्वतः स्वीकृत नहीं बनाती। एडमिन टीम की समीक्षा के बाद ही नाम सूचीबद्ध किया जाता है।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">3. वैधानिक अनुपालन</h2>
              <p className="mt-1.5">
                उपयोगकर्ता इस प्लेटफॉर्म का उपयोग भारतीय कानूनों और निर्वाचन आयोग के दिशानिर्देशों के सम्मान में करने के लिए सहमत होते हैं। किसी भी कानूनी प्रतिबंध की अवधि के दौरान पोल अस्थायी रूप से रोके या बंद किए जा सकते हैं।
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
