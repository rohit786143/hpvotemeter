import { prisma } from "./prisma";

function resolvePartySymbolUrl(shortCode?: string | null, dbUrl?: string | null): string | null {
  const code = (shortCode || "").toUpperCase().trim();
  if (code === "BJP") return "/api/uploads/parties/bjp.jpg";
  if (code === "INC" || code === "CONGRESS") return "/api/uploads/parties/inc.png";
  if (code === "AAP") return "/api/uploads/parties/aap.jpg";
  return dbUrl ?? null;
}

export async function getPlatformStats() {
  const totalConstituencies = await prisma.constituency.count({ where: { isActive: true } });
  const totalCandidates = await prisma.candidate.count({
    where: {
      isPublished: true,
      isArchived: false,
      NOT: { slug: { startsWith: "nota-" } },
    },
  });
  const totalValidVotes = await prisma.vote.count({ where: { isDemo: false } });
  const totalSuggestionsAgg = await prisma.candidateSuggestion.aggregate({ _sum: { uniqueRequestCount: true } });
  const activePolls = await prisma.poll.count({ where: { status: "ACTIVE", isDemo: false } });

  return {
    totalConstituencies,
    totalCandidates,
    totalValidVotes,
    totalCandidateSuggestions: totalSuggestionsAgg._sum.uniqueRequestCount ?? 0,
    activePolls,
  };
}

export async function getAllConstituenciesWithStats() {
  const constituencies = await prisma.constituency.findMany({
    where: { isActive: true },
    orderBy: { number: "asc" },
    include: {
      polls: {
        where: { isDemo: false },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          status: true,
          startTime: true,
          endTime: true,
          updatedAt: true,
        },
      },
      _count: {
        select: {
          candidates: {
            where: {
              isPublished: true,
              isArchived: false,
              NOT: { slug: { startsWith: "nota-" } },
            },
          },
          votes: { where: { isDemo: false } },
        },
      },
    },
  });

  return constituencies.map((c) => ({
    id: c.id,
    number: c.number,
    name: c.name,
    nameHi: c.nameHi,
    district: c.district,
    districtHi: c.districtHi,
    slug: c.slug,
    category: c.category,
    candidateCount: c._count.candidates,
    voteCount: c._count.votes,
    latestPoll: c.polls[0] ?? null,
  }));
}

export async function getPopularSuggestions(limit = 8) {
  return prisma.candidateSuggestion.findMany({
    where: {
      status: { in: ["PENDING", "VERIFICATION_REQUESTED", "APPROVED", "REJECTED"] },
      uniqueRequestCount: { gt: 0 },
    },
    orderBy: [{ uniqueRequestCount: "desc" }, { latestSuggestedAt: "desc" }],
    take: limit,
    select: {
      id: true,
      displayName: true,
      partyName: true,
      uniqueRequestCount: true,
      status: true,
      latestSuggestedAt: true,
      constituency: {
        select: {
          number: true,
          name: true,
          nameHi: true,
          district: true,
          slug: true,
        },
      },
    },
  });
}

export async function getLatestPollActivity(limit = 8) {
  const activePolls = await prisma.poll.findMany({
    where: { isDemo: false },
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: {
      id: true,
      title: true,
      titleHi: true,
      status: true,
      updatedAt: true,
      constituency: {
        select: {
          number: true,
          name: true,
          nameHi: true,
          district: true,
          slug: true,
        },
      },
      _count: {
        select: {
          votes: { where: { isDemo: false } },
        },
      },
    },
  });

  return activePolls;
}

export async function getConstituencyPageData(slug: string, deviceIdHash: string | null) {
  const constituency = await prisma.constituency.findUnique({
    where: { slug },
    include: {
      candidates: {
        where: { isPublished: true, isArchived: false },
        orderBy: [{ isVerified: "desc" }, { fullName: "asc" }],
        include: {
          party: true,
        },
      },
      polls: {
        where: { isDemo: false },
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          pollCandidates: {
            select: { candidateId: true },
          },
        },
      },
      candidateSuggestions: {
        where: { status: { in: ["PENDING", "VERIFICATION_REQUESTED", "APPROVED"] } },
        orderBy: [{ uniqueRequestCount: "desc" }, { latestSuggestedAt: "desc" }],
        take: 12,
        select: {
          id: true,
          displayName: true,
          partyName: true,
          uniqueRequestCount: true,
          status: true,
          latestSuggestedAt: true,
        },
      },
      panchayats: {
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          nameHi: true,
        },
      },
    },
  });

  if (!constituency) return null;

  const activePoll = constituency.polls[0] ?? null;

  // If the poll explicitly specifies pollCandidates, filter to those; otherwise all published constituency candidates
  const pollCandidateIds =
    activePoll && activePoll.pollCandidates.length > 0
      ? new Set(activePoll.pollCandidates.map((pc) => pc.candidateId))
      : null;

  const eligibleCandidates = pollCandidateIds
    ? constituency.candidates.filter((c) => pollCandidateIds.has(c.id))
    : constituency.candidates;

  // Server-side vote aggregation for the active poll
  const voteCounts = activePoll
    ? await prisma.vote.groupBy({
        by: ["candidateId"],
        where: { pollId: activePoll.id, isDemo: false },
        _count: { id: true },
      })
    : [];

  const countMap = new Map<string, number>();
  let totalValidVotes = 0;
  for (const row of voteCounts) {
    countMap.set(row.candidateId, row._count.id);
    totalValidVotes += row._count.id;
  }

  let hasVoted = false;
  let votedCandidateId: string | null = null;
  if (deviceIdHash) {
    const existingVote = await prisma.vote.findFirst({
      where: {
        deviceIdHash,
        isDemo: false,
      },
      select: { candidateId: true, constituencyId: true },
    });
    if (existingVote) {
      hasVoted = true;
      votedCandidateId =
        existingVote.constituencyId === constituency.id ? existingVote.candidateId : null;
    }
  }

  const lastVote = activePoll
    ? await prisma.vote.findFirst({
        where: { pollId: activePoll.id, isDemo: false },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      })
    : null;

  const candidatesWithStats = eligibleCandidates.map((c) => {
    const votes = countMap.get(c.id) ?? 0;
    const percentage = totalValidVotes > 0 ? Number(((votes / totalValidVotes) * 100).toFixed(1)) : 0;
    return {
      id: c.id,
      slug: c.slug,
      fullName: c.fullName,
      fullNameHi: c.fullNameHi,
      partyName: c.party?.name ?? c.customPartyName ?? "Independent",
      partyNameHi: c.party?.nameHi ?? c.customPartyName ?? "निर्दलीय",
      partyShortCode: c.party?.shortCode ?? "IND",
      partyColor: c.party?.colorHex ?? "#64748B",
      partySymbolUrl: resolvePartySymbolUrl(c.party?.shortCode, c.party?.symbolUrl),
      photoUrl: c.photoUrl,
      thumbnailUrl: c.thumbnailUrl,
      shortBio: c.shortBio,
      detailedBio: c.detailedBio,
      education: c.education,
      profession: c.profession,
      previousPositions: c.previousPositions,
      facebookUrl: c.facebookUrl,
      instagramUrl: c.instagramUrl,
      twitterUrl: c.twitterUrl,
      isPremium: c.isPremium,
      status: c.status,
      isVerified: c.isVerified,
      votes,
      percentage,
    };
  });

  // Always place NOTA at the end of the candidate cards list
  candidatesWithStats.sort((a, b) => {
    const aIsNota = a.partyShortCode === "NOTA" ? 1 : 0;
    const bIsNota = b.partyShortCode === "NOTA" ? 1 : 0;
    if (aIsNota !== bIsNota) return aIsNota - bIsNota;
    return 0;
  });

  const rankedResults = [...candidatesWithStats].sort((a, b) => b.votes - a.votes || a.fullName.localeCompare(b.fullName));

  return {
    constituency: {
      id: constituency.id,
      number: constituency.number,
      name: constituency.name,
      nameHi: constituency.nameHi,
      district: constituency.district,
      districtHi: constituency.districtHi,
      slug: constituency.slug,
      category: constituency.category,
      description: constituency.description,
      descriptionHi: constituency.descriptionHi,
    },
    poll: activePoll
      ? {
          id: activePoll.id,
          title: activePoll.title,
          titleHi: activePoll.titleHi,
          status: activePoll.status,
          startTime: activePoll.startTime.toISOString(),
          endTime: activePoll.endTime.toISOString(),
          updatedAt: (lastVote?.createdAt ?? activePoll.updatedAt).toISOString(),
        }
      : null,
    totalValidVotes,
    hasVoted,
    votedCandidateId,
    candidates: candidatesWithStats,
    rankedResults,
    suggestions: constituency.candidateSuggestions.map((s) => ({
      ...s,
      latestSuggestedAt: s.latestSuggestedAt.toISOString(),
    })),
    panchayats: constituency.panchayats,
  };
}

export async function getStateOpinionPolls(deviceIdHash: string | null) {
  const polls = await prisma.statePoll.findMany({
    where: { status: { in: ["ACTIVE", "PAUSED", "CLOSED"] } },
    orderBy: { displayOrder: "asc" },
    include: {
      options: {
        where: { isActive: true },
        orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
      },
    },
  });

  const results = [];
  for (const poll of polls) {
    const grouped = await prisma.statePollVote.groupBy({
      by: ["optionId"],
      where: { statePollId: poll.id },
      _count: { id: true },
    });
    const countMap = new Map<string, number>();
    let totalVotes = 0;
    for (const row of grouped) {
      countMap.set(row.optionId, row._count.id);
      totalVotes += row._count.id;
    }

    let hasVoted = false;
    let votedOptionId: string | null = null;
    if (deviceIdHash) {
      const existing = await prisma.statePollVote.findUnique({
        where: {
          statePollId_deviceIdHash: {
            statePollId: poll.id,
            deviceIdHash,
          },
        },
        select: { optionId: true },
      });
      if (existing) {
        hasVoted = true;
        votedOptionId = existing.optionId;
      }
    }

    results.push({
      id: poll.id,
      slug: poll.slug,
      title: poll.title,
      titleHi: poll.titleHi,
      descriptionHi: poll.descriptionHi,
      status: poll.status,
      totalVotes,
      hasVoted,
      votedOptionId,
      options: poll.options.map((o) => {
        const votes = countMap.get(o.id) ?? 0;
        const percentage = totalVotes > 0 ? Number(((votes / totalVotes) * 100).toFixed(1)) : 0;
        return {
          id: o.id,
          label: o.label,
          labelHi: o.labelHi,
          partyTag: o.partyTag,
          photoUrl: resolvePartySymbolUrl(o.partyTag, o.photoUrl),
          colorHex: o.colorHex,
          votes,
          percentage,
        };
      }),
    });
  }

  return results;
}

export async function getWebsiteSettings() {
  const settings = await prisma.websiteSettings.findUnique({ where: { id: "default" } });
  return (
    settings ?? {
      id: "default",
      siteName: "VOTE METER",
      tagline: "जनता का मूड, जनता की आवाज़!",
      contactEmail: "contact@votemeter.in",
      contactPhone: null,
      contactAddress: "Shimla, Himachal Pradesh, India",
      disclaimerHi:
        "Vote Meter पर दिखाए गए आंकड़े वेबसाइट पर प्राप्त वैध ऑनलाइन प्रतिक्रियाओं पर आधारित हैं। ये निर्वाचन आयोग के आधिकारिक आंकड़े नहीं हैं और इन्हें चुनाव परिणाम की भविष्यवाणी या सभी मतदाताओं की राय का प्रतिनिधि नहीं माना जाना चाहिए।",
      disclaimerEn:
        "Statistics shown on Vote Meter are based on valid online responses received on this website. These are not official Election Commission figures and should not be considered an election prediction or representative survey of all voters.",
      announcementBanner: null,
      maintenanceMode: false,
    }
  );
}

export interface PartyBucketStat {
  key: "BJP" | "INC" | "AAP" | "OTH";
  name: string;
  nameHi: string;
  shortHi: string;
  colorHex: string;
  logoUrl: string | null;
  votes: number;
  votePercentage: number;
  leadingSeats: number;
}

export interface DistrictLiveSummary {
  district: string;
  districtHi: string;
  totalSeats: number;
  totalVotes: number;
  leadingParty: "BJP" | "INC" | "AAP" | "OTH" | null;
  parties: Record<"BJP" | "INC" | "AAP" | "OTH", { votes: number; leadingSeats: number }>;
  constituencies: Array<{
    id: string;
    number: number;
    name: string;
    nameHi: string;
    slug: string;
    totalVotes: number;
    leadingParty: "BJP" | "INC" | "AAP" | "OTH" | null;
    leadingCandidateNameHi: string | null;
    leadingVotes: number;
  }>;
}

export interface LiveElectionSummary {
  totalSeats: number;
  majorityMark: number;
  totalValidVotes: number;
  activeLeadingSeats: number;
  parties: PartyBucketStat[];
  districts: DistrictLiveSummary[];
  updatedAt: string;
}

function normalizePartyBucket(shortCode?: string | null): "BJP" | "INC" | "AAP" | "OTH" {
  const code = (shortCode || "").toUpperCase().trim();
  if (code === "BJP") return "BJP";
  if (code === "INC" || code === "CONGRESS") return "INC";
  if (code === "AAP") return "AAP";
  return "OTH";
}

export async function getLiveElectionSummary(): Promise<LiveElectionSummary> {
  // Ensure AAP party & state poll option have the official AAP logo in DB
  await prisma.politicalParty
    .updateMany({
      where: { shortCode: "AAP", symbolUrl: null },
      data: { symbolUrl: "/api/uploads/parties/aap.jpg" },
    })
    .catch(() => {});
  await prisma.statePollOption
    .updateMany({
      where: { partyTag: "AAP", photoUrl: null },
      data: { photoUrl: "/api/uploads/parties/aap.jpg" },
    })
    .catch(() => {});

  const constituencies = await prisma.constituency.findMany({
    where: { isActive: true },
    orderBy: { number: "asc" },
    select: {
      id: true,
      number: true,
      name: true,
      nameHi: true,
      district: true,
      districtHi: true,
      slug: true,
      candidates: {
        where: { isPublished: true, isArchived: false },
        select: {
          id: true,
          slug: true,
          fullName: true,
          fullNameHi: true,
          party: { select: { shortCode: true } },
        },
      },
    },
  });

  const voteGroups = await prisma.vote.groupBy({
    by: ["constituencyId", "candidateId"],
    where: { isDemo: false },
    _count: { id: true },
  });

  const voteMap = new Map<string, number>();
  for (const row of voteGroups) {
    voteMap.set(`${row.constituencyId}:${row.candidateId}`, row._count.id);
  }

  const partyTotals: Record<"BJP" | "INC" | "AAP" | "OTH", { votes: number; leadingSeats: number }> = {
    BJP: { votes: 0, leadingSeats: 0 },
    INC: { votes: 0, leadingSeats: 0 },
    AAP: { votes: 0, leadingSeats: 0 },
    OTH: { votes: 0, leadingSeats: 0 },
  };

  let totalValidVotes = 0;
  let activeLeadingSeats = 0;
  const districtMap = new Map<string, DistrictLiveSummary>();

  for (const c of constituencies) {
    if (!districtMap.has(c.district)) {
      districtMap.set(c.district, {
        district: c.district,
        districtHi: c.districtHi,
        totalSeats: 0,
        totalVotes: 0,
        leadingParty: null,
        parties: {
          BJP: { votes: 0, leadingSeats: 0 },
          INC: { votes: 0, leadingSeats: 0 },
          AAP: { votes: 0, leadingSeats: 0 },
          OTH: { votes: 0, leadingSeats: 0 },
        },
        constituencies: [],
      });
    }
    const dist = districtMap.get(c.district)!;
    dist.totalSeats += 1;

    let seatTotalVotes = 0;
    let bestVotes = 0;
    let leadingParty: "BJP" | "INC" | "AAP" | "OTH" | null = null;
    let leadingCandidateNameHi: string | null = null;

    for (const cand of c.candidates) {
      const v = voteMap.get(`${c.id}:${cand.id}`) ?? 0;
      if (v <= 0) continue;
      seatTotalVotes += v;
      totalValidVotes += v;

      const isNota = cand.slug.startsWith("nota-") || cand.party?.shortCode === "NOTA";
      const bucket = isNota ? "OTH" : normalizePartyBucket(cand.party?.shortCode);
      partyTotals[bucket].votes += v;
      dist.parties[bucket].votes += v;

      if (!isNota && v > bestVotes) {
        bestVotes = v;
        leadingParty = bucket;
        leadingCandidateNameHi = cand.fullNameHi || cand.fullName;
      }
    }

    dist.totalVotes += seatTotalVotes;
    if (leadingParty) {
      partyTotals[leadingParty].leadingSeats += 1;
      dist.parties[leadingParty].leadingSeats += 1;
      activeLeadingSeats += 1;
    }

    dist.constituencies.push({
      id: c.id,
      number: c.number,
      name: c.name,
      nameHi: c.nameHi,
      slug: c.slug,
      totalVotes: seatTotalVotes,
      leadingParty,
      leadingCandidateNameHi,
      leadingVotes: bestVotes,
    });
  }

  for (const dist of districtMap.values()) {
    let bestSeatOrVoteParty: "BJP" | "INC" | "AAP" | "OTH" | null = null;
    let bestScore = 0;
    for (const key of ["BJP", "INC", "AAP", "OTH"] as const) {
      const p = dist.parties[key];
      const score = p.leadingSeats * 100000 + p.votes;
      if (score > bestScore) {
        bestScore = score;
        bestSeatOrVoteParty = key;
      }
    }
    dist.leadingParty = bestSeatOrVoteParty;
  }

  const parties: PartyBucketStat[] = [
    {
      key: "BJP",
      name: "BJP",
      nameHi: "भाजपा (BJP)",
      shortHi: "भाजपा",
      colorHex: "#F97316",
      logoUrl: "/api/uploads/parties/bjp.jpg",
      votes: partyTotals.BJP.votes,
      votePercentage: totalValidVotes > 0 ? Number(((partyTotals.BJP.votes / totalValidVotes) * 100).toFixed(1)) : 0,
      leadingSeats: partyTotals.BJP.leadingSeats,
    },
    {
      key: "INC",
      name: "Congress",
      nameHi: "कांग्रेस (INC)",
      shortHi: "कांग्रेस",
      colorHex: "#2563EB",
      logoUrl: "/api/uploads/parties/inc.png",
      votes: partyTotals.INC.votes,
      votePercentage: totalValidVotes > 0 ? Number(((partyTotals.INC.votes / totalValidVotes) * 100).toFixed(1)) : 0,
      leadingSeats: partyTotals.INC.leadingSeats,
    },
    {
      key: "AAP",
      name: "AAP",
      nameHi: "आप (AAP)",
      shortHi: "आप",
      colorHex: "#0EA5E9",
      logoUrl: "/api/uploads/parties/aap.jpg",
      votes: partyTotals.AAP.votes,
      votePercentage: totalValidVotes > 0 ? Number(((partyTotals.AAP.votes / totalValidVotes) * 100).toFixed(1)) : 0,
      leadingSeats: partyTotals.AAP.leadingSeats,
    },
    {
      key: "OTH",
      name: "Others",
      nameHi: "अन्य (OTH)",
      shortHi: "अन्य",
      colorHex: "#7C3AED",
      logoUrl: null,
      votes: partyTotals.OTH.votes,
      votePercentage: totalValidVotes > 0 ? Number(((partyTotals.OTH.votes / totalValidVotes) * 100).toFixed(1)) : 0,
      leadingSeats: partyTotals.OTH.leadingSeats,
    },
  ];

  return {
    totalSeats: 68,
    majorityMark: 35,
    totalValidVotes,
    activeLeadingSeats,
    parties,
    districts: Array.from(districtMap.values()),
    updatedAt: new Date().toISOString(),
  };
}
