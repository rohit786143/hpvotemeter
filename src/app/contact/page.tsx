import React from "react";
import type { Metadata } from "next";
import { Mail, MapPin, Shield } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ContactForm } from "@/components/contact/ContactForm";
import { getWebsiteSettings } from "@/lib/queries";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "संपर्क करें (Contact Us)",
  description: "Vote Meter टीम से संपर्क करें — सुझाव, उम्मीदवार प्रोफाइल सुधार या तकनीकी सहायता के लिए।",
};

export default async function ContactPage() {
  const settings = await getWebsiteSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 py-12">
        <div className="mx-auto max-w-5xl space-y-8 px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-[#0B1B3B] p-8 text-white sm:p-10">
            <span className="rounded-full bg-blue-500/20 px-3 py-1 text-xs font-bold text-blue-200">
              Contact Us
            </span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">संपर्क करें (Contact Vote Meter)</h1>
            <p className="mt-2 text-sm text-slate-300">
              उम्मीदवार प्रोफाइल में सुधार, मीडिया पूछताछ या तकनीकी सहायता के लिए हमें संदेश भेजें।
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <Mail className="h-5 w-5 text-blue-600" />
                <h2 className="mt-2 text-sm font-extrabold text-[#0B1B3B]">ईमेल (Email)</h2>
                <p className="mt-1 text-sm text-slate-600">{settings.contactEmail}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <MapPin className="h-5 w-5 text-orange-500" />
                <h2 className="mt-2 text-sm font-extrabold text-[#0B1B3B]">स्थान (Location)</h2>
                <p className="mt-1 text-sm text-slate-600">{settings.contactAddress}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <Shield className="h-5 w-5 text-emerald-600" />
                <h2 className="mt-2 text-sm font-extrabold text-[#0B1B3B]">प्रोफाइल सुधार (Corrections)</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  यदि किसी उम्मीदवार की जानकारी या फोटो में सुधार आवश्यक है, तो कृपया प्रमाणित विवरण सहित संपर्क करें।
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-2">
              <h2 className="mb-5 text-xl font-extrabold text-[#0B1B3B]">हमें संदेश भेजें</h2>
              <ContactForm />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
