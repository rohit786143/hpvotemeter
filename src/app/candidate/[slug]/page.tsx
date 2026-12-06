import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  GraduationCap,
  Briefcase,
  Award,
  BarChart3,
  Vote,
  Crown,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CandidateQuestionSection } from "@/components/candidates/CandidateQuestionSection";
import { CANDIDATE_STATUS_LABELS, cn, getAppUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const candidate = await prisma.candidate.findUnique({
    where: { slug },
    include: { constituency: true, party: true },
  });
  if (!candidate || !candidate.isPublished || candidate.isArchived) {
    return { title: "उम्मीदवार प्रोफाइल नहीं मिली" };
  }

  const title = `${candidate.fullNameHi || candidate.fullName} – ${candidate.constituency.nameHi} विधानसभा | Vote Meter`;
  return {
    title: { absolute: title },
    description:
      candidate.shortBio ||
      `${candidate.fullName} (${candidate.party?.name || candidate.customPartyName || "Independent"}) – ${candidate.constituency.name} विधानसभा Opinion Poll 2027 प्रोफाइल।`,
    alternates: { canonical: `${getAppUrl()}/candidate/${candidate.slug}` },
  };
}

export default async function CandidateProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const candidate = await prisma.candidate.findUnique({
    where: { slug },
    include: {
      constituency: true,
      party: true,
      questions: {
        where: { status: "ANSWERED" },
        orderBy: { answeredAt: "desc" },
        take: 30,
      },
    },
  });

  if (!candidate || !candidate.isPublished || candidate.isArchived) {
    notFound();
  }

  const activePoll = await prisma.poll.findFirst({
    where: { constituencyId: candidate.constituencyId, isDemo: false },
    orderBy: { createdAt: "desc" },
  });

  const [candidateVotes, totalPollVotes] = activePoll
    ? await Promise.all([
        prisma.vote.count({
          where: { pollId: activePoll.id, candidateId: candidate.id, isDemo: false },
        }),
        prisma.vote.count({
          where: { pollId: activePoll.id, isDemo: false },
        }),
      ])
    : [0, 0];

  const voteShare =
    totalPollVotes > 0 ? Number(((candidateVotes / totalPollVotes) * 100).toFixed(1)) : 0;

  const partyName = candidate.party?.name ?? candidate.customPartyName ?? "Independent";
  const partyNameHi = candidate.party?.nameHi ?? candidate.customPartyName ?? "निर्दलीय";
  const partyCode = candidate.party?.shortCode ?? "IND";
  const partyColor = candidate.party?.colorHex ?? "#64748B";
  const statusMeta =
    CANDIDATE_STATUS_LABELS[candidate.status] ?? CANDIDATE_STATUS_LABELS.VOTE_METER_LISTED;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1 py-10">
        <div className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6 lg:px-8">
          <Link
            href={`/constituency/${candidate.constituency.slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft className="h-4 w-4" />
            {candidate.constituency.nameHi} विधानसभा पोल पर वापस जाएं
          </Link>

          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-gradient-to-r from-[#07122A] via-[#0B1B3B] to-[#1D4ED8] p-6 text-white sm:p-10">
              <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                {candidate.photoUrl ? (
                  <img
                    src={candidate.photoUrl}
                    alt={candidate.fullName}
                    className="h-32 w-32 shrink-0 rounded-3xl object-cover ring-4 ring-white/20"
                  />
                ) : (
                  <div
                    className="flex h-32 w-32 shrink-0 items-center justify-center rounded-3xl text-3xl font-extrabold text-white ring-4 ring-white/20"
                    style={{ backgroundColor: partyColor }}
                  >
                    {candidate.fullName
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}

                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-3 py-1 text-xs font-bold text-white"
                      style={{ backgroundColor: partyColor }}
                    >
                      {partyCode} • {partyNameHi}
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                        statusMeta.color
                      )}
                    >
                      {statusMeta.hi}
                    </span>
                    {candidate.isPremium && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/25 border border-amber-300/50 px-2.5 py-0.5 text-xs font-extrabold text-amber-200">
                        <Crown className="h-3.5 w-3.5" />
                        प्रीमियम प्रोफाइल
                      </span>
                    )}
                    {candidate.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified Profile
                      </span>
                    )}
                  </div>

                  <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                    {candidate.fullNameHi || candidate.fullName}
                  </h1>
                  {candidate.fullNameHi && (
                    <p className="text-base font-medium text-blue-200">{candidate.fullName}</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-orange-400" />
                      #{candidate.constituency.number} {candidate.constituency.nameHi} (
                      {candidate.constituency.district})
                    </span>
                    <span className="text-slate-300">• {partyName}</span>
                  </div>

                  {candidate.isPremium &&
                    (candidate.facebookUrl || candidate.instagramUrl || candidate.twitterUrl) && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {candidate.facebookUrl && (
                        <a
                          href={candidate.facebookUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-[#1877F2]"
                        >
                          Facebook
                        </a>
                      )}
                      {candidate.instagramUrl && (
                        <a
                          href={candidate.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-pink-600"
                        >
                          Instagram
                        </a>
                      )}
                      {candidate.twitterUrl && (
                        <a
                          href={candidate.twitterUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-black"
                        >
                          X (Twitter)
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Live Poll Stats for Candidate */}
            <div className="grid grid-cols-1 gap-4 border-b border-slate-100 bg-slate-50/70 p-6 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                  प्राप्त वैध वोट (Valid Votes)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[#0B1B3B]">
                  {candidateVotes.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-semibold text-slate-500">
                  वर्तमान वोट शेयर (Opinion Share)
                </p>
                <p className="mt-1 text-2xl font-extrabold text-blue-600">{voteShare}%</p>
              </div>
              <div className="flex items-center justify-center rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                <Link
                  href={`/constituency/${candidate.constituency.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B1B3B] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                >
                  <Vote className="h-4 w-4 text-orange-400" />
                  पोल में वोट करें
                </Link>
              </div>
            </div>

            {/* Biography & Optional Verified Details (Premium Feature) */}
            {candidate.isPremium ? (
              <div className="space-y-6 p-6 sm:p-10">
                {candidate.shortBio && (
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                      संक्षिप्त परिचय (Short Biography)
                    </h2>
                    <p className="mt-2 text-base leading-relaxed text-slate-700">
                      {candidate.shortBio}
                    </p>
                  </div>
                )}

                {candidate.detailedBio && (
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">
                      विस्तृत परिचय (Detailed Biography)
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {candidate.detailedBio}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {candidate.education && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                        <GraduationCap className="h-4 w-4 text-blue-600" />
                        शिक्षा (Education)
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {candidate.education}
                      </p>
                    </div>
                  )}

                  {candidate.profession && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                        <Briefcase className="h-4 w-4 text-emerald-600" />
                        पेशा (Profession)
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {candidate.profession}
                      </p>
                    </div>
                  )}

                  {candidate.previousPositions && (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                        <Award className="h-4 w-4 text-orange-500" />
                        पूर्व सार्वजनिक पद (Previous Positions)
                      </div>
                      <p className="mt-2 text-sm font-semibold text-slate-900">
                        {candidate.previousPositions}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-8 text-center">
                <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
                  इस उम्मीदवार के लिए विस्तृत प्रोफाइल, परिचय, सोशल मीडिया लिंक और सीधा सवाल-जवाब (प्रीमियम फीचर) अभी सक्रिय नहीं है।
                </p>
              </div>
            )}
          </div>

          {/* Public Q&A Section (Premium Candidates Only) */}
          {candidate.isPremium && (
            <CandidateQuestionSection
              candidateId={candidate.id}
              candidateName={candidate.fullNameHi || candidate.fullName}
              initialQuestions={candidate.questions.map((q) => ({
                id: q.id,
                askerName: q.askerName,
                questionText: q.questionText,
                answerText: q.answerText,
                createdAt: q.createdAt.toISOString(),
                answeredAt: q.answeredAt ? q.answeredAt.toISOString() : null,
              }))}
            />
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
