import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  MapPin,
  Users,
  BarChart3,
  Calendar,
  Clock,
  ChevronRight,
  Home,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getConstituencyPageData, getStateOpinionPolls } from "@/lib/queries";
import { hashDeviceId, readDeviceIdFromCookies } from "@/lib/device";
import {
  POLL_STATUS_LABELS,
  cn,
  formatISTDate,
  formatISTDateTime,
  getAppUrl,
} from "@/lib/utils";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ShareButtons } from "@/components/constituencies/ShareButtons";
import { ConstituencyInteractiveSection } from "@/components/constituencies/ConstituencyInteractiveSection";
import { StateOpinionPolls } from "@/components/constituencies/StateOpinionPolls";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const c = await prisma.constituency.findUnique({ where: { slug } });
  if (!c) {
    return { title: "विधानसभा क्षेत्र नहीं मिला" };
  }

  const appUrl = getAppUrl();
  const voteCount = await prisma.vote.count({
    where: { constituencyId: c.id, isDemo: false },
  });
  const pageUrl = `${appUrl}/constituency/${c.slug}`;
  const ogImageUrl = `${appUrl}/constituency/${c.slug}/opengraph-image?v=${voteCount}`;
  const title = `${c.nameHi} विधानसभा Opinion Poll 2027 | Vote Meter`;
  const description = `मैंने वोट कर दिया — अब आपकी बारी! ${c.nameHi} (${c.name}, सीट #${c.number}, जिला ${c.districtHi}) में अभी तक ${voteCount} वोट दर्ज हुए हैं। जानिए कौन है आगे और अभी अपनी राय दें!`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
      locale: "hi_IN",
      siteName: "VOTE METER",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: `${c.nameHi} विधानसभा लाइव वोट स्टेटस 2027`,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function ConstituencyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rawDeviceId = await readDeviceIdFromCookies();
  const deviceIdHash = rawDeviceId ? hashDeviceId(rawDeviceId) : null;

  const data = await getConstituencyPageData(slug, deviceIdHash);
  if (!data) notFound();
  const statePolls = await getStateOpinionPolls(deviceIdHash);

  const {
    constituency,
    poll,
    totalValidVotes,
    hasVoted,
    votedCandidateId,
    candidates,
    suggestions,
    panchayats,
  } = data;

  const pollStatus = poll?.status ?? "DRAFT";
  const statusMeta = POLL_STATUS_LABELS[pollStatus] ?? POLL_STATUS_LABELS.DRAFT;
  const shareUrl = `${getAppUrl()}/constituency/${constituency.slug}`;
  const pageHeading = `${constituency.nameHi} विधानसभा – जनता का Opinion Poll 2027`;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1 py-4 sm:py-6">
        <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
          {/* Combined Top Row: Left Breadcrumb (#34 बल्ह) + Right Facebook News Channels Follow Links */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs sm:px-4">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
              <Link href="/" className="inline-flex items-center gap-1 hover:text-blue-600">
                <Home className="h-3.5 w-3.5" />
                होम
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link href="/constituencies" className="hover:text-blue-600">
                सभी 68 विधानसभाएं
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-bold text-slate-900">
                #{constituency.number} {constituency.nameHi}
              </span>
            </nav>

            {/* Inline Facebook News Channels Follow Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B1B3B] sm:text-[13px]">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#1877F2] text-white">
                  <svg className="h-3 w-3 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                </span>
                <span>हिमाचल की ताज़ा ख़बरों के लिए फ़ॉलो करें:</span>
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                <a
                  href="https://www.facebook.com/profile.php?id=61576368254500"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1877F2] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-[#1464CE] sm:text-xs"
                >
                  <svg className="h-3 w-3 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  Trending Himachal ↗
                </a>
                <span className="text-[11px] font-bold text-slate-400">और</span>
                <a
                  href="https://www.facebook.com/updatehimachalnews"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#1877F2] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-[#1464CE] sm:text-xs"
                >
                  <svg className="h-3 w-3 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  Update Himachal ↗
                </a>
              </div>
            </div>
          </div>

          {/* Constituency Hero Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-gradient-to-r from-[#07122A] via-[#0B1B3B] to-[#173571] p-6 text-white sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-orange-500 px-2.5 py-1 text-xs font-extrabold text-white">
                    सीट संख्या #{constituency.number}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold text-blue-100">
                    <MapPin className="h-3.5 w-3.5" />
                    जिला: {constituency.districtHi} ({constituency.district})
                  </span>
                </div>

                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold",
                    statusMeta.color
                  )}
                >
                  {statusMeta.hi} ({statusMeta.en})
                </span>
              </div>

              <h1 className="mt-4 text-2xl font-extrabold sm:text-4xl">{pageHeading}</h1>
              <p className="mt-2 max-w-3xl text-sm text-slate-300">
                {constituency.descriptionHi ||
                  `${constituency.nameHi} (${constituency.name}) विधानसभा क्षेत्र के लिए स्वतंत्र एवं पारदर्शी जनमत सर्वेक्षण 2027।`}
              </p>
            </div>

            {/* Key Metrics Bar */}
            <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-b border-slate-100 sm:grid-cols-5 sm:divide-y-0">
              <div className="p-4">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <BarChart3 className="h-3.5 w-3.5 text-blue-600" />
                  कुल वैध वोट
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#0B1B3B]">
                  {totalValidVotes.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="p-4">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Users className="h-3.5 w-3.5 text-emerald-600" />
                  सूचीबद्ध उम्मीदवार
                </p>
                <p className="mt-1 text-xl font-extrabold text-[#0B1B3B]">
                  {candidates.filter((c) => !c.slug.startsWith("nota-")).length}
                </p>
              </div>
              <div className="p-4">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  पोल प्रारंभ
                </p>
                <p className="mt-1 text-xs font-bold text-slate-800">
                  {poll ? formatISTDate(poll.startTime) : "—"}
                </p>
              </div>
              <div className="p-4">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Calendar className="h-3.5 w-3.5 text-orange-500" />
                  पोल समाप्ति
                </p>
                <p className="mt-1 text-xs font-bold text-slate-800">
                  {poll ? formatISTDate(poll.endTime) : "—"}
                </p>
              </div>
              <div className="col-span-2 p-4 sm:col-span-1">
                <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  अंतिम अपडेट
                </p>
                <p className="mt-1 text-xs font-bold text-slate-800">
                  {poll ? formatISTDateTime(poll.updatedAt) : "—"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 px-6 py-3.5">
              <p className="text-xs text-slate-600">
                अपने क्षेत्र के लोगों के साथ यह पोल साझा करें ताकि अधिक से अधिक लोग अपनी राय दर्ज कर सकें।
              </p>
              <ShareButtons url={shareUrl} title={pageHeading} />
            </div>
          </div>

          {/* Main 2-Column Layout: Left = Candidates, Request & Results | Right = CM & 2027 Govt Polls */}
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ConstituencyInteractiveSection
                constituency={constituency}
                poll={poll}
                pollEndTimeFormatted={poll ? formatISTDateTime(poll.endTime) : "—"}
                lastUpdatedFormatted={poll ? formatISTDateTime(poll.updatedAt) : "—"}
                initialCandidates={candidates}
                initialTotalVotes={totalValidVotes}
                initialHasVoted={hasVoted}
                initialVotedCandidateId={votedCandidateId}
                initialSuggestions={suggestions}
                panchayats={panchayats}
              />
            </div>

            <aside className="lg:col-span-4 lg:sticky lg:top-20">
              <StateOpinionPolls
                initialPolls={statePolls}
                constituencyId={constituency.id}
                layout="sidebar"
              />
            </aside>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
