import React from "react";
import Link from "next/link";
import {
  Vote,
  MapPin,
  Users,
  BarChart3,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Activity,
  UserPlus,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { HpLiveDistrictMap } from "@/components/constituencies/HpLiveDistrictMap";
import { StateOpinionPolls } from "@/components/constituencies/StateOpinionPolls";
import { hashDeviceId, readDeviceIdFromCookies } from "@/lib/device";
import {
  getLatestPollActivity,
  getLiveElectionSummary,
  getPlatformStats,
  getPopularSuggestions,
  getStateOpinionPolls,
} from "@/lib/queries";
import {
  POLL_STATUS_LABELS,
  SUGGESTION_STATUS_LABELS,
  cn,
  formatISTDateTime,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const rawDeviceId = await readDeviceIdFromCookies();
  const deviceIdHash = rawDeviceId ? hashDeviceId(rawDeviceId) : null;

  const stats = await getPlatformStats();
  const liveSummary = await getLiveElectionSummary();
  const popularSuggestions = await getPopularSuggestions(6);
  const latestActivity = await getLatestPollActivity(6);
  const statePolls = await getStateOpinionPolls(deviceIdHash);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero Section: Broadcast-Style Face-to-Face Leaders + Exact Single-Viewport Above-the-Fold Layout */}
        <section className="relative overflow-hidden bg-[#07122A] text-white">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(249,115,22,0.22),_transparent_50%),radial-gradient(ellipse_at_top_left,_rgba(37,99,235,0.32),_transparent_55%),radial-gradient(ellipse_at_center,_rgba(234,179,8,0.10),_transparent_45%)]" />
          <div className="relative mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6">
            <div className="grid grid-cols-1 items-center gap-4 lg:grid-cols-12 lg:gap-5">
              {/* Left Leader: Sukhvinder Singh Sukhu (Desktop - Perfectly Framed Circular Portrait) */}
              <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:items-center">
                <div className="relative flex flex-col items-center">
                  <div className="pointer-events-none absolute -inset-3 rounded-full bg-blue-500/25 blur-2xl" />
                  <div className="relative h-40 w-40 overflow-hidden rounded-full ring-4 ring-blue-500/50 shadow-2xl shadow-blue-950/80 xl:h-44 xl:w-44">
                    <img
                      src="/images/sukhu.jpg"
                      alt="सुखविंदर सिंह सुक्खू (Sukhvinder Singh Sukhu)"
                      className="h-full w-full object-cover object-top scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07122A]/60 via-transparent to-transparent" />
                  </div>
                  <div className="-mt-4 relative z-10 flex flex-col items-center rounded-2xl border border-blue-400/30 bg-[#0B1B3B]/95 px-3.5 py-1.5 text-center shadow-lg backdrop-blur-md">
                    <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      INC • मुख्यमंत्री
                    </span>
                    <p className="mt-0.5 text-sm font-extrabold text-white leading-tight">
                      सुखविंदर सिंह सुक्खू
                    </p>
                    <p className="text-[10px] font-medium text-blue-200">
                      Sukhvinder Singh Sukhu
                    </p>
                  </div>
                </div>
              </div>

              {/* Center Hero Content (Compact & Perfectly Fitted Above the Fold) */}
              <div className="text-center lg:col-span-6">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-0.5 text-[11px] font-bold text-blue-200">
                  <Sparkles className="h-3 w-3 text-orange-400" />
                  हिमाचल प्रदेश विधानसभा 2027 • स्वतंत्र Public Opinion Platform
                </div>

                <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-[36px] leading-[1.15]">
                  हिमाचल की 68 सीटों पर जनता का क्या है मूड?
                </h1>

                <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-300 sm:text-sm">
                  अपने विधानसभा क्षेत्र के उम्मीदवारों पर अपनी राय दें। जानें जनता की पसंद और देखें बदलते Opinion Trends.
                </p>

                {/* Text-only CM Question Highlight */}
                <div className="mt-3 flex justify-center">
                  <a
                    href="#cm-opinion-poll"
                    className="group inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-gradient-to-r from-amber-500/20 via-orange-500/25 to-amber-500/20 px-4 py-1.5 text-xs font-extrabold text-amber-200 shadow-lg shadow-amber-950/30 transition hover:border-amber-300 hover:bg-amber-500/30 hover:text-white sm:text-sm"
                  >
                    <span>कौन बनेगा अगला मुख्यमंत्री?</span>
                    <ArrowRight className="h-3.5 w-3.5 text-amber-300 transition-transform group-hover:translate-x-0.5" />
                  </a>
                </div>

                {/* Primary CTA Buttons */}
                <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href="/constituencies"
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-blue-900/50 transition hover:bg-blue-500 sm:text-sm"
                  >
                    <MapPin className="h-4 w-4" />
                    अपनी विधानसभा चुनें
                  </Link>
                  <Link
                    href="/constituencies"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/20 sm:text-sm"
                  >
                    <Vote className="h-4 w-4 text-orange-400" />
                    अपनी राय दें
                  </Link>
                </div>

                {/* Mobile/Tablet Face-to-Face Circular Portraits */}
                <div className="mt-4 flex items-center justify-center gap-6 lg:hidden">
                  <div className="flex flex-col items-center">
                    <div className="h-20 w-20 overflow-hidden rounded-full ring-3 ring-blue-500/60 shadow-lg sm:h-24 sm:w-24">
                      <img
                        src="/images/sukhu.jpg"
                        alt="सुखविंदर सिंह सुक्खू"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <span className="-mt-2.5 rounded-full bg-blue-600 px-2 py-0.5 text-[9px] font-bold text-white">
                      INC
                    </span>
                    <p className="mt-1 text-xs font-extrabold text-white">सुखविंदर सिंह सुक्खू</p>
                  </div>
                  <div className="text-xs font-black text-amber-400">VS</div>
                  <div className="flex flex-col items-center">
                    <div className="h-20 w-20 overflow-hidden rounded-full ring-3 ring-orange-500/60 shadow-lg sm:h-24 sm:w-24">
                      <img
                        src="/images/jairam.jpg"
                        alt="जय राम ठाकुर"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                    <span className="-mt-2.5 rounded-full bg-orange-500 px-2 py-0.5 text-[9px] font-bold text-white">
                      BJP
                    </span>
                    <p className="mt-1 text-xs font-extrabold text-white">जय राम ठाकुर</p>
                  </div>
                </div>
              </div>

              {/* Right Leader: Jai Ram Thakur (Desktop - Perfectly Framed Circular Portrait) */}
              <div className="hidden lg:col-span-3 lg:flex lg:flex-col lg:items-center">
                <div className="relative flex flex-col items-center">
                  <div className="pointer-events-none absolute -inset-3 rounded-full bg-orange-500/25 blur-2xl" />
                  <div className="relative h-40 w-40 overflow-hidden rounded-full ring-4 ring-orange-500/50 shadow-2xl shadow-orange-950/80 xl:h-44 xl:w-44">
                    <img
                      src="/images/jairam.jpg"
                      alt="जय राम ठाकुर (Jai Ram Thakur)"
                      className="h-full w-full object-cover object-top scale-105"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07122A]/60 via-transparent to-transparent" />
                  </div>
                  <div className="-mt-4 relative z-10 flex flex-col items-center rounded-2xl border border-orange-400/30 bg-[#0B1B3B]/95 px-3.5 py-1.5 text-center shadow-lg backdrop-blur-md">
                    <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      BJP • नेता प्रतिपक्ष
                    </span>
                    <p className="mt-0.5 text-sm font-extrabold text-white leading-tight">
                      जय राम ठाकुर
                    </p>
                    <p className="text-[10px] font-medium text-orange-200">
                      Jai Ram Thakur
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Live Database Statistics (Compact Above-the-Fold Row) */}
            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm sm:p-4">
                <div className="flex items-center justify-between text-blue-300">
                  <span className="text-xs font-semibold">कुल विधानसभाएं</span>
                  <MapPin className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
                  {stats.totalConstituencies}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">Total Constituencies</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm sm:p-4">
                <div className="flex items-center justify-between text-emerald-300">
                  <span className="text-xs font-semibold">सूचीबद्ध उम्मीदवार</span>
                  <Users className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
                  {stats.totalCandidates.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">Total Candidates</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm sm:p-4">
                <div className="flex items-center justify-between text-orange-300">
                  <span className="text-xs font-semibold">कुल वैध वोट</span>
                  <BarChart3 className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
                  {stats.totalValidVotes.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">Total Valid Votes</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm sm:p-4">
                <div className="flex items-center justify-between text-sky-300">
                  <span className="text-xs font-semibold">उम्मीदवार सुझाव</span>
                  <UserPlus className="h-4 w-4" />
                </div>
                <p className="mt-1.5 text-2xl font-extrabold text-white sm:text-3xl">
                  {stats.totalCandidateSuggestions.toLocaleString("en-IN")}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">Total Candidate Suggestions</p>
              </div>
            </div>
          </div>
        </section>

        {/* CM & 2027 Government Statewide Opinion Polls (Compact Height) */}
        <section id="cm-opinion-poll" className="border-b border-slate-200 bg-slate-50 py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <StateOpinionPolls initialPolls={statePolls} />
          </div>
        </section>

        {/* Real-Time Himachal Pradesh 12-District Interactive Election Map */}
        <section id="hp-live-district-map" className="border-b border-slate-200 bg-white py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <HpLiveDistrictMap initialSummary={liveSummary} />
          </div>
        </section>

        {/* How It Works (3 Steps) */}
        <section className="border-b border-slate-200 bg-slate-50/70 py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
                सरल एवं रजिस्ट्रेशन-मुक्त प्रक्रिया
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold text-[#0B1B3B] sm:text-3xl">
                Vote Meter कैसे काम करता है?
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "अपनी विधानसभा चुनें।",
                  desc: "हिमाचल प्रदेश की सभी 68 विधानसभा सीटों में से अपना क्षेत्र या जिला खोजें।",
                  accent: "from-blue-600 to-indigo-600",
                },
                {
                  step: "02",
                  title: "उम्मीदवार चुनकर अपनी राय दर्ज करें।",
                  desc: "बिना लॉगिन या रजिस्ट्रेशन के एक क्लिक में अपनी पसंद के उम्मीदवार को वोट दें।",
                  accent: "from-orange-500 to-amber-500",
                },
                {
                  step: "03",
                  title: "अपने क्षेत्र का Opinion Trend देखें।",
                  desc: "पारदर्शी लाइव चार्ट और आंकड़ों के साथ अपने क्षेत्र का बदलता मूड जानें।",
                  accent: "from-emerald-600 to-teal-600",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-3xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-sm"
                >
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${item.accent} text-sm font-extrabold text-white shadow-sm`}
                  >
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-base font-extrabold text-[#0B1B3B]">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Popularly Suggested Candidate Names + Latest Poll Activity */}
        <section className="border-t border-slate-200 bg-white py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            {/* Popularly Suggested Candidate Names */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    Public Suggestions • अनौपचारिक सुझाव
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
                    जनता द्वारा सुझाए गए नए नाम
                  </h2>
                </div>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                नोट: ये नाम केवल जनता द्वारा सुझाए गए हैं, आधिकारिक रूप से घोषित उम्मीदवार नहीं।
              </p>

              <div className="mt-5 space-y-3">
                {popularSuggestions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <UserPlus className="mx-auto h-8 w-8 text-slate-400" />
                    <p className="mt-2 text-sm font-semibold text-slate-700">
                      अभी तक कोई नया उम्मीदवार सुझाव दर्ज नहीं हुआ है।
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      किसी भी विधानसभा पेज पर जाकर नए उम्मीदवार का नाम सुझाएं।
                    </p>
                  </div>
                ) : (
                  popularSuggestions.map((s) => {
                    const statusMeta =
                      SUGGESTION_STATUS_LABELS[s.status] ?? SUGGESTION_STATUS_LABELS.PENDING;
                    return (
                      <Link
                        key={s.id}
                        href={`/constituency/${s.constituency.slug}`}
                        className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-300 hover:bg-white"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-slate-900">{s.displayName}</p>
                            <span
                              className={cn(
                                "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                                statusMeta.color
                              )}
                            >
                              {statusMeta.hi}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            #{s.constituency.number} {s.constituency.nameHi} ({s.constituency.district})
                            {s.partyName ? ` • ${s.partyName}` : ""}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-lg font-extrabold text-blue-700">
                            {s.uniqueRequestCount.toLocaleString("en-IN")}
                          </p>
                          <p className="text-[10px] font-semibold text-slate-500">यूनिक सुझाव</p>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>
            </div>

            {/* Latest Poll Activity */}
            <div>
              <div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  Live Activity
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-[#0B1B3B]">
                  ताज़ा पोल गतिविधि (Latest Poll Activity)
                </h2>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">
                हाल ही में अपडेट हुए विधानसभा ओपिनियन पोल और वास्तविक वैध वोट संख्या।
              </p>

              <div className="mt-5 space-y-3">
                {latestActivity.map((poll) => {
                  const pMeta = POLL_STATUS_LABELS[poll.status] ?? POLL_STATUS_LABELS.ACTIVE;
                  return (
                    <Link
                      key={poll.id}
                      href={`/constituency/${poll.constituency.slug}`}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition hover:border-blue-300 hover:bg-white"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                          <Activity className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">
                            #{poll.constituency.number} {poll.constituency.nameHi}
                          </p>
                          <p className="text-xs text-slate-500">
                            जिला {poll.constituency.district} • अपडेट: {formatISTDateTime(poll.updatedAt)}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={cn(
                            "inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold",
                            pMeta.color
                          )}
                        >
                          {pMeta.hi}
                        </span>
                        <p className="mt-1 text-xs font-bold text-slate-800">
                          {poll._count.votes.toLocaleString("en-IN")} वैध वोट
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Trust & Transparency Callout */}
        <section className="py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {[
                  {
                    title: "रजिस्ट्रेशन-मुक्त वोटिंग",
                    desc: "कोई लॉगिन, पासवर्ड या अनिवार्य मोबाइल नंबर नहीं। गोपनीयता का पूरा सम्मान।",
                  },
                  {
                    title: "एक डिवाइस = एक पोल में एक वोट",
                    desc: "सुरक्षित सर्वर-साइड हैशिंग और डेटाबेस ट्रांजैक्शन द्वारा डुप्लीकेट वोट की रोकथाम।",
                  },
                  {
                    title: "100% वास्तविक डेटाबेस आंकड़े",
                    desc: "कोई काल्पनिक या नकली वोट नहीं। हर आंकड़ा वास्तविक वैध ऑनलाइन वोटों से गणना किया जाता है।",
                  },
                ].map((f) => (
                  <div key={f.title} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0B1B3B]">{f.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
