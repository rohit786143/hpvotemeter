import React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "गोपनीयता नीति (Privacy Policy)",
  description:
    "Vote Meter की गोपनीयता नीति, अनाम डिवाइस कुकी, डेटा सुरक्षा और डेटा प्रतिधारण नीति।",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white">
            <h1 className="text-3xl font-extrabold">गोपनीयता नीति (Privacy Policy)</h1>
            <p className="mt-2 text-sm text-slate-300">
              डेटा न्यूनतमकरण, गोपनीयता सुरक्षा और डेटा प्रतिधारण नीति (Data Retention Policy)
            </p>
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">1. कोई अनिवार्य पंजीकरण नहीं (No Mandatory Registration)</h2>
              <p className="mt-1.5">
                Vote Meter पर राय दर्ज करने के लिए किसी अकाउंट, लॉगिन, पासवर्ड, ईमेल या मोबाइल नंबर की आवश्यकता नहीं होती। हम अनावश्यक व्यक्तिगत जानकारी एकत्र नहीं करते।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">2. अनाम डिवाइस पहचानकर्ता (Anonymous Device Identifier)</h2>
              <p className="mt-1.5">
                एक ही पोल में डुप्लीकेट वोट रोकने के लिए आपके ब्राउज़र में एक यादृच्छिक (Cryptographically Random UUID) फर्स्ट-पार्टी कुकी (`vm_device_id`) सहेजी जाती है। डेटाबेस में कच्ची डिवाइस आईडी के बजाय उसका सुरक्षित HMAC-SHA256 हैश संग्रहीत किया जाता है। हम आक्रामक ब्राउज़र फ़िंगरप्रिंटिंग (Invasive Fingerprinting) का उपयोग नहीं करते।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">3. उम्मीदवार सुझाव डेटा</h2>
              <p className="mt-1.5">
                नए उम्मीदवार का सुझाव देते समय नाम और मोबाइल नंबर देना पूर्णतः वैकल्पिक है। यदि मोबाइल नंबर प्रदान किया जाता है, तो डुप्लीकेट सुझाव रोकने के लिए केवल उसका हैश सुरक्षित रूप से उपयोग किया जाता है और उसे सार्वजनिक रूप से कभी प्रदर्शित नहीं किया जाता।
              </p>
            </section>

            <section>
              <h2 className="text-lg font-extrabold text-[#0B1B3B]">4. डेटा प्रतिधारण एवं सुरक्षा (Data Retention & Security)</h2>
              <p className="mt-1.5">
                डिवाइस वोटिंग रिकॉर्ड केवल अधिकृत एडमिनिस्ट्रेटर द्वारा सुरक्षा ऑडिट और स्पैम रोकथाम के लिए मास्क किए गए रूप में देखे जा सकते हैं, और हर एक्सेस को ऑडिट लॉग में दर्ज किया जाता है। चुनाव अवधि समाप्त होने के बाद अनाम तकनीकी रिकॉर्ड को समयबद्ध तरीके से आर्काइव या हटाया जा सकता है।
              </p>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
