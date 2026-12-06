import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "crypto";
import { HP_CONSTITUENCIES } from "./data/constituencies";
import { HP_PRESENT_MLAS } from "./data/mlas";
import { INITIAL_PANCHAYATS } from "./data/panchayats";

const prisma = new PrismaClient();

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

const DEFAULT_ROLES = [
  {
    code: "SUPER_ADMIN",
    name: "Super Admin",
    description: "Full access to all constituencies, candidates, polls, device records, settings, and admin users.",
    permissions: [
      "constituencies:manage",
      "candidates:manage",
      "suggestions:manage",
      "polls:manage",
      "analytics:view",
      "device_records:view",
      "reports:export",
      "settings:manage",
      "users:manage",
      "logs:view",
    ],
  },
  {
    code: "POLL_MANAGER",
    name: "Poll Manager",
    description: "Create, start, pause, close, and configure constituency polls and view analytics.",
    permissions: ["polls:manage", "analytics:view", "reports:export"],
  },
  {
    code: "CANDIDATE_MANAGER",
    name: "Candidate Manager",
    description: "Manage candidate profiles and review/approve public candidate suggestions.",
    permissions: ["candidates:manage", "suggestions:manage", "analytics:view"],
  },
  {
    code: "REPORTS_VIEWER",
    name: "Reports Viewer",
    description: "Read-only access to analytics dashboards and CSV/PDF report exports.",
    permissions: ["analytics:view", "reports:export"],
  },
];

const POLITICAL_PARTIES = [
  { name: "Bharatiya Janata Party", nameHi: "भारतीय जनता पार्टी", shortCode: "BJP", colorHex: "#F97316", symbolUrl: "/api/uploads/parties/bjp.jpg" },
  { name: "Indian National Congress", nameHi: "भारतीय राष्ट्रीय कांग्रेस", shortCode: "INC", colorHex: "#2563EB", symbolUrl: "/api/uploads/parties/inc.png" },
  { name: "Aam Aadmi Party", nameHi: "आम आदमी पार्टी", shortCode: "AAP", colorHex: "#0EA5E9", symbolUrl: "/api/uploads/parties/aap.jpg" },
  { name: "Communist Party of India (Marxist)", nameHi: "भारत की कम्युनिस्ट पार्टी (मार्क्सवादी)", shortCode: "CPIM", colorHex: "#DC2626" },
  { name: "Bahujan Samaj Party", nameHi: "बहुजन समाज पार्टी", shortCode: "BSP", colorHex: "#1D4ED8" },
  { name: "Independent", nameHi: "निर्दलीय", shortCode: "IND", colorHex: "#64748B" },
  { name: "Other / Local Front", nameHi: "अन्य / क्षेत्रीय दल", shortCode: "OTH", colorHex: "#7C3AED" },
  { name: "None of the Above", nameHi: "उपरोक्त में से कोई नहीं (NOTA)", shortCode: "NOTA", colorHex: "#475569" },
];

async function main() {
  console.log("Seeding VOTE METER – Himachal Pradesh 2027 database...");

  // 1. Seed Admin Roles
  for (const role of DEFAULT_ROLES) {
    await prisma.adminRole.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        description: role.description,
        permissions: role.permissions,
      },
      create: role,
    });
  }

  // 2. Seed initial Super Admin from environment variables
  const superAdminRole = await prisma.adminRole.findUniqueOrThrow({
    where: { code: "SUPER_ADMIN" },
  });

  const adminEmail = (process.env.ADMIN_SEED_EMAIL || "admin@votemeter.in").toLowerCase().trim();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || "ChangeMe@VoteMeter2027!";
  const adminName = process.env.ADMIN_SEED_NAME || "Vote Meter Super Admin";

  const existingAdmin = await prisma.adminUser.findUnique({ where: { email: adminEmail } });
  const superAdmin = existingAdmin
    ? existingAdmin
    : await prisma.adminUser.create({
        data: {
          email: adminEmail,
          name: adminName,
          passwordHash: hashPassword(adminPassword),
          roleId: superAdminRole.id,
          isActive: true,
        },
      });

  // 3. Seed Political Parties
  for (const party of POLITICAL_PARTIES) {
    await prisma.politicalParty.upsert({
      where: { shortCode: party.shortCode },
      update: {
        name: party.name,
        nameHi: party.nameHi,
        colorHex: party.colorHex,
        ...("symbolUrl" in party && party.symbolUrl ? { symbolUrl: party.symbolUrl } : {}),
      },
      create: party,
    });
  }

  // 4. Seed All 68 Official Himachal Pradesh Assembly Constituencies + Initial Active 2027 Poll
  const pollStart = new Date();
  const pollEnd = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year active opinion poll window

  for (const c of HP_CONSTITUENCIES) {
    const constituency = await prisma.constituency.upsert({
      where: { number: c.number },
      update: {
        name: c.name,
        nameHi: c.nameHi,
        district: c.district,
        districtHi: c.districtHi,
        slug: c.slug,
        category: c.category,
      },
      create: {
        number: c.number,
        name: c.name,
        nameHi: c.nameHi,
        district: c.district,
        districtHi: c.districtHi,
        slug: c.slug,
        category: c.category,
        descriptionHi: `${c.nameHi} विधानसभा क्षेत्र (सीट संख्या ${c.number}, जिला ${c.districtHi}) के लिए जनता का स्वतंत्र Opinion Poll 2027।`,
        description: `Independent public opinion poll for ${c.name} Assembly Constituency (No. ${c.number}, District ${c.district}) for Himachal Pradesh 2027.`,
      },
    });

    // Ensure at least one active 2027 poll exists per constituency (0 fabricated votes!)
    const existingPoll = await prisma.poll.findFirst({
      where: { constituencyId: constituency.id, isDemo: false },
    });

    if (!existingPoll) {
      await prisma.poll.create({
        data: {
          constituencyId: constituency.id,
          title: `${c.name} Assembly Opinion Poll 2027`,
          titleHi: `${c.nameHi} विधानसभा – जनता का Opinion Poll 2027`,
          description: `Public opinion poll for ${c.name} (${c.district}) constituency.`,
          startTime: pollStart,
          endTime: pollEnd,
          status: "ACTIVE",
          isDemo: false,
          votingRules: {
            oneDeviceOneVotePerPoll: true,
            registrationRequired: false,
          },
          createdById: superAdmin.id,
        },
      });
    }
  }

  // 4b. Seed Present MLA & Default NOTA option in ALL 68 Constituencies
  const partyRows = await prisma.politicalParty.findMany();
  const partyByCode = new Map(partyRows.map((p) => [p.shortCode, p.id]));
  const notaPartyId = partyByCode.get("NOTA") ?? null;

  const allConstituencies = await prisma.constituency.findMany({ orderBy: { number: "asc" } });
  const mlaBySeat = new Map(HP_PRESENT_MLAS.map((m) => [m.constituencyNumber, m]));

  let mlasAdded = 0;
  let mlasUpdated = 0;
  let notaAdded = 0;

  for (const c of allConstituencies) {
    // Seed Present MLA (preserving any existing candidate with same name & uploaded photo)
    const mla = mlaBySeat.get(c.number);
    if (mla) {
      const mlaPartyId = partyByCode.get(mla.partyShortCode) ?? null;
      const existingMla = await prisma.candidate.findFirst({
        where: {
          constituencyId: c.id,
          fullName: { equals: mla.fullName, mode: "insensitive" },
        },
      });

      const shortBioHi = mla.roleNote
        ? `${c.nameHi} विधानसभा से वर्तमान विधायक (${mla.roleNote})।`
        : `${c.nameHi} विधानसभा क्षेत्र से वर्तमान विधायक (Present MLA)।`;
      const prevPos = mla.roleNote ? `Present MLA (${c.name}) • ${mla.roleNote}` : `Present MLA (${c.name})`;

      if (existingMla) {
        await prisma.candidate.update({
          where: { id: existingMla.id },
          data: {
            fullName: mla.fullName,
            fullNameHi: existingMla.fullNameHi || mla.fullNameHi,
            partyId: existingMla.partyId || mlaPartyId,
            shortBio: existingMla.shortBio || shortBioHi,
            previousPositions: existingMla.previousPositions || prevPos,
            isVerified: true,
            isPublished: true,
          },
        });
        mlasUpdated++;
      } else {
        const baseSlug = slugify(`${mla.fullName}-${c.slug}`);
        let slug = baseSlug;
        let idx = 1;
        while (await prisma.candidate.findUnique({ where: { slug }, select: { id: true } })) {
          slug = `${baseSlug}-${idx++}`;
        }
        await prisma.candidate.create({
          data: {
            slug,
            fullName: mla.fullName,
            fullNameHi: mla.fullNameHi,
            constituencyId: c.id,
            partyId: mlaPartyId,
            shortBio: shortBioHi,
            previousPositions: prevPos,
            status: "VOTE_METER_LISTED",
            isVerified: true,
            isPublished: true,
          },
        });
        mlasAdded++;
      }
    }

    // Seed Default NOTA option for every constituency
    const notaSlug = `nota-${c.slug}`;
    const existingNota = await prisma.candidate.findUnique({ where: { slug: notaSlug } });
    if (!existingNota) {
      await prisma.candidate.create({
        data: {
          slug: notaSlug,
          fullName: "NOTA (None of the Above)",
          fullNameHi: "नोटा (उपरोक्त में से कोई नहीं)",
          constituencyId: c.id,
          partyId: notaPartyId,
          photoUrl: "/api/uploads/candidates/nota.jpg",
          thumbnailUrl: "/api/uploads/candidates/nota.jpg",
          shortBio: "यदि आप सूचीबद्ध किसी भी उम्मीदवार से सहमत नहीं हैं, तो NOTA विकल्प चुन सकते हैं।",
          status: "VOTE_METER_LISTED",
          isVerified: true,
          isPublished: true,
        },
      });
      notaAdded++;
    }
  }

  console.log(`MLAs synced: ${mlasAdded} created, ${mlasUpdated} preserved/updated. NOTA added to ${notaAdded} constituencies.`);

  // 4c. Seed Panchayats / Urban Wards across ALL 68 Constituencies (from official SEC Himachal PDF)
  let panchayatsSeeded = 0;
  for (const group of INITIAL_PANCHAYATS) {
    const c = await prisma.constituency.findUnique({ where: { slug: group.constituencySlug } });
    if (!c) continue;
    const res = await prisma.panchayat.createMany({
      data: group.panchayats.map((p) => ({
        constituencyId: c.id,
        name: p.name,
        nameHi: p.nameHi ?? null,
        isActive: true,
      })),
      skipDuplicates: true,
    });
    panchayatsSeeded += res.count;
  }
  const totalPanchayatsInDb = await prisma.panchayat.count({ where: { isActive: true } });
  console.log(`Panchayats/Wards synced across all 68 constituencies: +${panchayatsSeeded} new (Total in DB: ${totalPanchayatsInDb}).`);

  // 5. Seed Default PollSettings & WebsiteSettings
  await prisma.pollSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      defaultPollDurationDays: 180,
      maxVotesPerIpPerHour: 60,
      maxSuggestionsPerDay: 10,
      enableCaptcha: false,
      requireConsent: true,
      displayTimezone: "Asia/Kolkata",
    },
  });

  await prisma.websiteSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      siteName: "VOTE METER",
      tagline: "जनता का मूड, जनता की आवाज़!",
      contactEmail: "contact@votemeter.in",
      contactAddress: "Shimla, Himachal Pradesh, India",
    },
  });

  // 6. Seed Statewide Opinion Polls shown on all 68 Vidhan Sabha pages
  const cmPoll = await prisma.statePoll.upsert({
    where: { slug: "cm-choice-2027" },
    update: {},
    create: {
      slug: "cm-choice-2027",
      title: "Who should be the next Chief Minister of Himachal Pradesh?",
      titleHi: "हिमाचल का अगला मुख्यमंत्री कौन बनेगा? (CM 2027)",
      descriptionHi: "2027 में हिमाचल प्रदेश के मुख्यमंत्री के रूप में आपकी पहली पसंद कौन है? (एडमिन नए विकल्प जोड़ सकते हैं)",
      status: "ACTIVE",
      displayOrder: 1,
    },
  });

  const existingCmOptions = await prisma.statePollOption.count({ where: { statePollId: cmPoll.id } });
  if (existingCmOptions === 0) {
    await prisma.statePollOption.createMany({
      data: [
        { statePollId: cmPoll.id, label: "Sukhvinder Singh Sukhu", labelHi: "सुखविंदर सिंह सुक्खू", partyTag: "INC", colorHex: "#2563EB", displayOrder: 1 },
        { statePollId: cmPoll.id, label: "Jai Ram Thakur", labelHi: "जय राम ठाकुर", partyTag: "BJP", colorHex: "#F97316", displayOrder: 2 },
        { statePollId: cmPoll.id, label: "Mukesh Agnihotri", labelHi: "मुकेश अग्निहोत्री", partyTag: "INC", colorHex: "#1D4ED8", displayOrder: 3 },
        { statePollId: cmPoll.id, label: "Vikramaditya Singh", labelHi: "विक्रमादित्य सिंह", partyTag: "INC", colorHex: "#0EA5E9", displayOrder: 4 },
        { statePollId: cmPoll.id, label: "Anurag Thakur", labelHi: "अनुराग ठाकुर", partyTag: "BJP", colorHex: "#EA580C", displayOrder: 5 },
        { statePollId: cmPoll.id, label: "Other / New Face", labelHi: "अन्य / नया चेहरा", partyTag: "OTH", colorHex: "#64748B", displayOrder: 6 },
      ],
    });
  }

  const govtPoll = await prisma.statePoll.upsert({
    where: { slug: "govt-2027" },
    update: {},
    create: {
      slug: "govt-2027",
      title: "Which party will form the government in Himachal Pradesh in 2027?",
      titleHi: "2027 में हिमाचल में किसकी सरकार बनेगी?",
      descriptionHi: "अपनी राय दें — 2027 विधानसभा चुनाव में हिमाचल में किस पार्टी की सरकार बनने की संभावना है?",
      status: "ACTIVE",
      displayOrder: 2,
    },
  });

  const existingGovtOptions = await prisma.statePollOption.count({ where: { statePollId: govtPoll.id } });
  if (existingGovtOptions === 0) {
    await prisma.statePollOption.createMany({
      data: [
        { statePollId: govtPoll.id, label: "BJP", labelHi: "भारतीय जनता पार्टी (BJP)", partyTag: "BJP", colorHex: "#F97316", displayOrder: 1 },
        { statePollId: govtPoll.id, label: "Congress", labelHi: "कांग्रेस (Congress)", partyTag: "INC", colorHex: "#2563EB", displayOrder: 2 },
        { statePollId: govtPoll.id, label: "AAP", labelHi: "आम आदमी पार्टी (AAP)", partyTag: "AAP", colorHex: "#0EA5E9", displayOrder: 3 },
        { statePollId: govtPoll.id, label: "Devbhoomi Party", labelHi: "देवभूमि पार्टी (Devbhoomi Party)", partyTag: "DP", colorHex: "#10B981", displayOrder: 4 },
        { statePollId: govtPoll.id, label: "Other", labelHi: "अन्य (Other)", partyTag: "OTH", colorHex: "#64748B", displayOrder: 5 },
      ],
    });
  }

  console.log("Seed complete: 68 official constituencies, 68 active polls (0 fabricated votes), 2 state polls (CM & Govt 2027), 8 political parties, 4 admin roles, 1 Super Admin.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
