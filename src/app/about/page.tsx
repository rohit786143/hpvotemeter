import React from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "हमारे बारे में (About Vote Meter)",
  description:
    "VOTE METER – हिमाचल प्रदेश की सभी 68 विधानसभा सीटों के लिए स्वतंत्र, निष्पक्ष और पारदर्शी ऑनलाइन जनमत प्लेटफॉर्म।",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-4xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white sm:p-10">
            <span className="rounded-full bg-orange-500/20 px-3 py-1 text-xs font-bold text-orange-300">
              About Vote Meter
            </span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              VOTE METER – जनता का मूड, जनता की आवाज़!
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              हिमाचल प्रदेश विधानसभा 2027 के लिए एक स्वतंत्र डिजिटल जनमत पहल।
            </p>
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700 shadow-sm sm:p-8">
            <section>
              <h2 className="text-xl font-extrabold text-[#0B1B3B]">हमारा उद्देश्य (Our Mission)</h2>
              <p className="mt-2">
                Vote Meter का उद्देश्य हिमाचल प्रदेश की सभी 68 विधानसभा सीटों के नागरिकों को एक आधुनिक, सरल और पारदर्शी मंच प्रदान करना है जहाँ वे अपने क्षेत्र के उम्मीदवारों के बारे में जानकारी प्राप्त कर सकें, नए संभावित नाम सुझा सकें और ऑनलाइन जनमत (Public Opinion Poll) में अपनी राय व्यक्त कर सकें।
              </p>
            </section>

            <section>
              <h2 className="text-xl font-extrabold text-[#0B1B3B]">स्वतंत्र एवं निष्पक्ष पहचान</h2>
              <p className="mt-2">
                Vote Meter एक पूर्णतः स्वतंत्र डिजिटल प्लेटफॉर्म है। इसका किसी भी राजनीतिक दल, उम्मीदवार, सरकारी विभाग या भारतीय निर्वाचन आयोग (Election Commission of India) से कोई आधिकारिक संबंध नहीं है।
              </p>
            </section>

            <section>
              <h2 className="text-xl font-extrabold text-[#0B1B3B]">डेटा अखंडता एवं पारदर्शिता</h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>प्लेटफॉर्म पर दिखाए जाने वाले सभी आंकड़े केवल वास्तविक वैध ऑनलाइन वोटों से गणना किए जाते हैं।</li>
                <li>हम कभी भी नकली या काल्पनिक वोट संख्या नहीं बनाते।</li>
                <li>एडमिन टीम केवल उम्मीदवार प्रोफाइल सत्यापन, पोल प्रबंधन और स्पैम रोकथाम का कार्य करती है — किसी भी एडमिन को सार्वजनिक वोट संख्या में गुप्त हेरफेर करने की सुविधा नहीं दी गई है।</li>
              </ul>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
