import React from "react";
import Link from "next/link";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { VoteMeterLogo } from "@/components/brand/VoteMeterLogo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-[#07122A] text-slate-300">
      {/* Mandatory Public Disclaimer Banner */}
      <div className="border-b border-white/10 bg-[#0B1B3B]">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-start sm:px-6 lg:px-8">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <p className="text-xs leading-relaxed text-slate-200">
            <strong className="font-semibold text-amber-300">अस्वीकरण (Disclaimer): </strong>
            Vote Meter पर दिखाए गए आंकड़े वेबसाइट पर प्राप्त वैध ऑनलाइन प्रतिक्रियाओं पर आधारित हैं। ये निर्वाचन आयोग के आधिकारिक आंकड़े नहीं हैं और इन्हें चुनाव परिणाम की भविष्यवाणी या सभी मतदाताओं की राय का प्रतिनिधि नहीं माना जाना चाहिए।
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <VoteMeterLogo variant="light" showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              हिमाचल प्रदेश की सभी 68 विधानसभा सीटों के लिए एक स्वतंत्र, पारदर्शी और रजिस्ट्रेशन-मुक्त Public Opinion Polling प्लेटफॉर्म।
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-slate-300">
                68 विधानसभा क्षेत्र
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-slate-300">
                12 जिले, हिमाचल प्रदेश
              </span>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-slate-300">
                100% स्वतंत्र एवं अनौपचारिक
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              प्लेटफॉर्म (Platform)
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/constituencies" className="hover:text-white transition">
                  सभी 68 विधानसभाएं (All 68 Seats)
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="hover:text-white transition">
                  यह कैसे काम करता है (How It Works)
                </Link>
              </li>
              <li>
                <Link href="/methodology" className="hover:text-white transition">
                  पोल पद्धति (Poll Methodology)
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition">
                  हमारे बारे में (About Vote Meter)
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  संपर्क करें (Contact Us)
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              पारदर्शिता एवं नीतियां (Legal)
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/disclaimer" className="hover:text-white transition">
                  अस्वीकरण (Disclaimer)
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-white transition">
                  गोपनीयता नीति (Privacy Policy)
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition">
                  नियम और शर्तें (Terms & Conditions)
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 text-blue-300 hover:text-blue-200 transition"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} VOTE METER – Himachal Pradesh 2027. Independent Public Opinion Platform.</p>
          <p>Not affiliated with the Election Commission of India or any Government body.</p>
        </div>
      </div>
    </footer>
  );
}
