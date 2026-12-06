import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Vote, BarChart3, ShieldCheck, UserPlus, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";

export const metadata: Metadata = {
  title: "यह कैसे काम करता है (How It Works)",
  description:
    "जानिए Vote Meter पर बिना रजिस्ट्रेशन के कैसे वोट दें, एक डिवाइस से एक वोट नियम कैसे काम करता है और नए उम्मीदवार का नाम कैसे सुझाएं।",
};

export default function HowItWorksPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-5xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white sm:p-10">
            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200">
              How It Works
            </span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Vote Meter कैसे काम करता है?
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">
              सरल, पारदर्शी और रजिस्ट्रेशन-मुक्त ऑनलाइन जनमत प्रक्रिया।
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: MapPin,
                step: "कदम 1",
                title: "अपनी विधानसभा चुनें",
                desc: "हिमाचल प्रदेश की सभी 68 विधानसभा सीटों में से अपना क्षेत्र या जिला खोजकर उसका समर्पित पेज खोलें।",
              },
              {
                icon: Vote,
                step: "कदम 2",
                title: "उम्मीदवार चुनकर अपनी राय दर्ज करें",
                desc: "बिना अकाउंट बनाए या लॉगिन किए अपनी पसंद के उम्मीदवार पर क्लिक करें और पुष्टि पॉपअप में अपना वोट कन्फर्म करें।",
              },
              {
                icon: BarChart3,
                step: "कदम 3",
                title: "अपने क्षेत्र का Opinion Trend देखें",
                desc: "वोट दर्ज होते ही अपने क्षेत्र के लाइव, अनौपचारिक ओपिनियन पोल परिणाम और चार्ट देखें।",
              },
            ].map((item) => (
              <div key={item.step} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <item.icon className="h-6 w-6" />
                </div>
                <p className="mt-4 text-xs font-bold text-orange-600">{item.step}</p>
                <h2 className="mt-1 text-lg font-extrabold text-[#0B1B3B]">{item.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5 text-[#0B1B3B]">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-extrabold">एक डिवाइस = एक पोल में एक वोट</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                डुप्लीकेट वोट रोकने के लिए ब्राउज़र में एक अनाम (Anonymous) सुरक्षित कुकी सहेजी जाती है और सर्वर पर उसका हैश (HMAC Hash) सुरक्षित रखा जाता है। एक डिवाइस से एक विधानसभा पोल में केवल एक वैध वोट स्वीकार किया जाता है, जबकि वही डिवाइस अन्य विधानसभा क्षेत्रों के पोल में भाग ले सकता है।
              </p>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5 text-[#0B1B3B]">
                <UserPlus className="h-5 w-5 text-blue-600" />
                <h2 className="text-lg font-extrabold">नया उम्मीदवार जोड़ने का सुझाव</h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                यदि आपके क्षेत्र के किसी संभावित उम्मीदवार का नाम सूची में नहीं है, तो आप विधानसभा पेज पर &ldquo;नया उम्मीदवार जोड़ने का अनुरोध करें&rdquo; फॉर्म भर सकते हैं। एक ही नाम के सभी सुझाव एक साथ गिने जाते हैं और एडमिन टीम के सत्यापन के बाद ही सूची में जोड़े जाते हैं।
              </p>
            </div>
          </div>

          <div className="text-center">
            <Link
              href="/constituencies"
              className="inline-flex items-center gap-2 rounded-2xl bg-[#0B1B3B] px-6 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-blue-700"
            >
              अभी अपनी विधानसभा चुनें
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
