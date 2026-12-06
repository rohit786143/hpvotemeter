import React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "पोल पद्धति (Poll Methodology)",
  description:
    "Vote Meter ओपिनियन पोल की गणना पद्धति, डिवाइस-आधारित डुप्लीकेट रोकथाम और इसकी सीमाओं की पारदर्शी जानकारी।",
};

export default function MethodologyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white">
            <h1 className="text-3xl font-extrabold">पोल पद्धति (Poll Methodology)</h1>
            <p className="mt-2 text-sm text-slate-300">
              पारदर्शी गणना, तकनीकी सुरक्षा और ईमानदार सीमाएं
            </p>
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">1. डेटा संग्रहण का स्वरूप</h2>
              <p className="mt-1.5">
                Vote Meter एक स्वैच्छिक (Opt-in) ऑनलाइन जनमत प्लेटफॉर्म है। इसके परिणाम केवल उन इंटरनेट उपयोगकर्ताओं की प्रतिक्रियाओं को दर्शाते हैं जिन्होंने स्वयं वेबसाइट पर आकर वोट किया है। यह वैज्ञानिक रैंडम सैंपलिंग या सभी मतदाताओं का प्रतिनिधि सर्वेक्षण नहीं है।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">2. डुप्लीकेट रोकथाम और एटॉमिक डेटाबेस सुरक्षा</h2>
              <p className="mt-1.5">
                हर वोट सर्वर-साइड पर सत्यापित होता है। डेटाबेस स्तर पर `UNIQUE(poll_id, device_id_hash)` नियम लागू है, जिससे एक ही समय में भेजे गए दो समान अनुरोधों में से भी केवल एक ही वैध वोट दर्ज होता है। अस्वीकृत डुप्लीकेट प्रयासों को कभी भी सार्वजनिक वोट संख्या में नहीं जोड़ा जाता।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">3. डिवाइस-आधारित पहचान की सीमा (Important Limitation)</h2>
              <p className="mt-1.5">
                हम पूरी ईमानदारी से स्पष्ट करते हैं कि ब्राउज़र/डिवाइस पहचानकर्ता स्थायी व्यक्ति-स्तर (Person-level) पहचान नहीं है। कोई उपयोगकर्ता ब्राउज़र कुकी साफ़ करके, दूसरा ब्राउज़र इस्तेमाल करके या अन्य डिवाइस से इस सीमा को बायपास कर सकता है। इसलिए यह प्रणाली &ldquo;प्रति व्यक्ति एक वोट&rdquo; की 100% गारंटी का दावा नहीं करती।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">4. वैध वोट, डुप्लीकेट और डेमो डेटा का पृथक्करण</h2>
              <p className="mt-1.5">
                एनालिटिक्स में वैध सार्वजनिक वोट, अस्वीकृत डुप्लीकेट प्रयास, संदिग्ध सबमिशन और किसी भी टेस्ट/डेमो रिकॉर्ड को पूरी तरह अलग रखा जाता है। सार्वजनिक पोल परिणामों में केवल वैध सार्वजनिक वोट ही गिने जाते हैं।
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
