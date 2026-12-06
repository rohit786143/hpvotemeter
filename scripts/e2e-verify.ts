import { randomUUID } from "crypto";
import { PrismaClient } from "@prisma/client";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3000";
const prisma = new PrismaClient();

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string) {
  if (condition) {
    console.log(`  ✅ PASS: ${label}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${label}${detail ? ` — ${detail}` : ""}`);
    failed++;
  }
}

async function run() {
  console.log("\n=== VOTE METER – END-TO-END VERIFICATION SUITE ===\n");

  const createdCandidateIds: string[] = [];
  const createdSuggestionIds: string[] = [];
  let closedPollId: string | null = null;

  try {
    // 1. CONSTITUENCY TESTS
    console.log("1. Constituency Tests");
    const constRes = await fetch(`${BASE_URL}/api/constituencies`);
    const constData = await constRes.json();
    assert(constRes.status === 200 && constData.total === 68, "All 68 constituencies exist in DB/API", `got ${constData.total}`);

    const searchRes = await fetch(`${BASE_URL}/api/constituencies?search=karsog`);
    const searchData = await searchRes.json();
    assert(searchData.total === 1 && searchData.constituencies[0].slug === "karsog", "Search filter works for 'karsog'");

    const distRes = await fetch(`${BASE_URL}/api/constituencies?district=Mandi`);
    const distData = await distRes.json();
    assert(distData.total === 10, "District filter works for Mandi (10 seats)", `got ${distData.total}`);

    for (const slug of ["karsog", "mandi", "sundernagar", "nachan", "shimla"]) {
      const pageRes = await fetch(`${BASE_URL}/constituency/${slug}`);
      assert(pageRes.status === 200, `Unique route /constituency/${slug} loads HTTP 200`);
    }

    // 2. ADMIN AUTH & RBAC TESTS
    console.log("\n2. Admin Auth & Security Tests");
    const unauthRes = await fetch(`${BASE_URL}/api/admin/dashboard`);
    assert(unauthRes.status === 401, "Unauthorized access to /api/admin/dashboard is blocked (401)");

    const loginRes = await fetch(`${BASE_URL}/api/admin/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: process.env.ADMIN_SEED_EMAIL || "admin@votemeter.in",
        password: process.env.ADMIN_SEED_PASSWORD || "ChangeMe@VoteMeter2027!",
      }),
    });
    const setCookieHeader = loginRes.headers.get("set-cookie") || "";
    const adminCookie = setCookieHeader.split(";")[0];
    assert(loginRes.status === 200 && adminCookie.startsWith("vm_admin_session="), "Admin login succeeds and sets HTTP-only session cookie");

    // 3. CANDIDATE MANAGEMENT & IMAGE UPLOAD TESTS
    console.log("\n3. Admin Candidate Management & Upload Tests");
    const karsog = await prisma.constituency.findUniqueOrThrow({ where: { slug: "karsog" }, include: { polls: { take: 1 } } });
    const mandi = await prisma.constituency.findUniqueOrThrow({ where: { slug: "mandi" }, include: { polls: { take: 1 } } });
    const sundernagar = await prisma.constituency.findUniqueOrThrow({ where: { slug: "sundernagar" }, include: { polls: { take: 1 } } });
    const nachan = await prisma.constituency.findUniqueOrThrow({ where: { slug: "nachan" }, include: { polls: { take: 1 } } });

    // Upload a valid minimal 1x1 PNG
    const minimalPng = Buffer.from(
      "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
      "hex"
    );
    const fd = new FormData();
    fd.append("file", new Blob([minimalPng], { type: "image/png" }), "test-candidate.png");
    const uploadRes = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: { Cookie: adminCookie },
      body: fd,
    });
    const uploadData = await uploadRes.json();
    assert(uploadRes.status === 201 && Boolean(uploadData.photoUrl), "Admin candidate image upload succeeds", JSON.stringify(uploadData));

    async function createTestCandidate(name: string, constituencyId: string) {
      const res = await fetch(`${BASE_URL}/api/admin/candidates`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: adminCookie },
        body: JSON.stringify({
          fullName: name,
          constituencyId,
          photoUrl: uploadData.photoUrl,
          shortBio: "Temporary E2E test candidate profile",
          status: "VOTE_METER_LISTED",
          isPublished: true,
        }),
      });
      const d = await res.json();
      assert(res.status === 201 && Boolean(d.candidate?.id), `Admin created candidate "${name}"`);
      if (d.candidate?.id) createdCandidateIds.push(d.candidate.id);
      return d.candidate;
    }

    const candKarsog = await createTestCandidate("Test Candidate Karsog", karsog.id);
    const candMandi = await createTestCandidate("Test Candidate Mandi", mandi.id);
    const candSundernagar = await createTestCandidate("Test Candidate Sundernagar", sundernagar.id);
    const candNachan = await createTestCandidate("Test Candidate Nachan", nachan.id);

    // Edit candidate
    const editRes = await fetch(`${BASE_URL}/api/admin/candidates/${candKarsog.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ isVerified: true }),
    });
    assert(editRes.status === 200, "Admin candidate editing works");

    // 4. VOTING TESTS (ALL 8 REQUIRED SCENARIOS)
    console.log("\n4. Voting System Tests (All 8 Scenarios)");
    const deviceA = `vm_device_id=${randomUUID()}`;
    const deviceB = `vm_device_id=${randomUUID()}`;
    const deviceC = `vm_device_id=${randomUUID()}`;

    const vote = (cookie: string, pollId: string, constituencyId: string, candidateId: string) =>
      fetch(`${BASE_URL}/api/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Cookie: cookie },
        body: JSON.stringify({ pollId, constituencyId, candidateId }),
      });

    // 1. Device A votes in Karsog: Accepted
    const v1 = await vote(deviceA, karsog.polls[0].id, karsog.id, candKarsog.id);
    assert(v1.status === 201, "Scenario 1: Device A votes in Karsog -> Accepted (201)");

    // 2. Device A votes again in Karsog: Rejected
    const v2 = await vote(deviceA, karsog.polls[0].id, karsog.id, candKarsog.id);
    const v2Data = await v2.json();
    assert(v2.status === 409 && v2Data.code === "DUPLICATE_VOTE", "Scenario 2: Device A votes again in Karsog -> Rejected (409)");

    // 3. Device A votes in Mandi: Accepted
    const v3 = await vote(deviceA, mandi.polls[0].id, mandi.id, candMandi.id);
    assert(v3.status === 201, "Scenario 3: Device A votes in Mandi -> Accepted (201)");

    // 4. Device A votes in Sundernagar: Accepted
    const v4 = await vote(deviceA, sundernagar.polls[0].id, sundernagar.id, candSundernagar.id);
    assert(v4.status === 201, "Scenario 4: Device A votes in Sundernagar -> Accepted (201)");

    // 5. Device B votes in Karsog: Accepted
    const v5 = await vote(deviceB, karsog.polls[0].id, karsog.id, candKarsog.id);
    assert(v5.status === 201, "Scenario 5: Device B votes in Karsog -> Accepted (201)");

    // 6. Two simultaneous submissions from Device C for Karsog: Only ONE accepted
    const [sim1, sim2] = await Promise.all([
      vote(deviceC, karsog.polls[0].id, karsog.id, candKarsog.id),
      vote(deviceC, karsog.polls[0].id, karsog.id, candKarsog.id),
    ]);
    const simStatuses = [sim1.status, sim2.status].sort();
    assert(
      simStatuses[0] === 201 && simStatuses[1] === 409,
      "Scenario 6: Two simultaneous submissions from same device -> Exactly 1 accepted (201) & 1 rejected (409)",
      `got ${simStatuses.join(", ")}`
    );

    // 7. Voting on a closed poll: Rejected
    closedPollId = nachan.polls[0].id;
    await fetch(`${BASE_URL}/api/admin/polls/${closedPollId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "CLOSED" }),
    });
    const v7 = await vote(deviceA, closedPollId, nachan.id, candNachan.id);
    assert(v7.status === 403, "Scenario 7: Voting on a closed poll -> Rejected (403)");
    // Reopen Nachan poll
    await fetch(`${BASE_URL}/api/admin/polls/${closedPollId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({ status: "ACTIVE" }),
    });
    closedPollId = null;

    // 8. Voting for a candidate belonging to another constituency: Rejected
    const v8 = await vote(deviceB, mandi.polls[0].id, mandi.id, candKarsog.id);
    assert(v8.status === 400, "Scenario 8: Voting for candidate from another constituency -> Rejected (400)");

    // 5. CANDIDATE SUGGESTION TESTS
    console.log("\n5. Candidate Suggestion & Admin Approval Tests");
    const sug1 = await fetch(`${BASE_URL}/api/suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: deviceA },
      body: JSON.stringify({
        constituencyId: karsog.id,
        candidateName: "Shri Vikram Thakur E2E",
        partyName: "Independent",
        reason: "Popular local leader",
        consentGiven: true,
      }),
    });
    const sug1Data = await sug1.json();
    assert(sug1.status === 201 && sug1Data.suggestion.uniqueRequestCount === 1, "New suggestion saved with uniqueRequestCount = 1");
    if (sug1Data.suggestion?.id) createdSuggestionIds.push(sug1Data.suggestion.id);

    // Same device repeats suggestion -> must NOT increment count
    const sugDup = await fetch(`${BASE_URL}/api/suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: deviceA },
      body: JSON.stringify({
        constituencyId: karsog.id,
        candidateName: "Vikram Thakur E2E",
        consentGiven: true,
      }),
    });
    const sugDupData = await sugDup.json();
    assert(sugDupData.duplicate === true && sugDupData.suggestion.uniqueRequestCount === 1, "Repeated request from same device is NOT double-counted");

    // Different device suggests same candidate -> grouped & incremented to 2
    const sug2 = await fetch(`${BASE_URL}/api/suggestions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: deviceB },
      body: JSON.stringify({
        constituencyId: karsog.id,
        candidateName: "Vikram Thakur E2E",
        consentGiven: true,
      }),
    });
    const sug2Data = await sug2.json();
    assert(sug2.status === 201 && sug2Data.suggestion.uniqueRequestCount === 2, "Duplicate suggestion from another user grouped & uniqueRequestCount = 2");

    // Admin approves suggestion -> publishes candidate on Karsog page
    const approveRes = await fetch(`${BASE_URL}/api/admin/suggestions/${sug1Data.suggestion.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        action: "APPROVE",
        constituencyId: karsog.id,
        fullName: "Vikram Thakur E2E",
        isPublished: true,
      }),
    });
    const approveData = await approveRes.json();
    assert(approveRes.status === 200 && Boolean(approveData.candidate?.id), "Admin approval creates and publishes candidate");
    if (approveData.candidate?.id) createdCandidateIds.push(approveData.candidate.id);

    const karsogApi = await fetch(`${BASE_URL}/api/constituencies/karsog`).then((r) => r.json());
    assert(
      karsogApi.candidates.some((c: { id: string }) => c.id === approveData.candidate.id),
      "Approved candidate appears automatically on /constituency/karsog"
    );

    // 6. ADMIN DEVICE RECORDS, ANALYTICS, CSV/PDF EXPORT & AUDIT LOGS
    console.log("\n6. Admin Device Records, Analytics, Exports & Audit Logs Tests");
    const devRecRes = await fetch(`${BASE_URL}/api/admin/device-records`, {
      headers: { Cookie: adminCookie },
    });
    const devRecData = await devRecRes.json();
    assert(devRecRes.status === 200 && devRecData.records.length >= 5, "Device voting records display correctly", `found ${devRecData.records?.length}`);

    const analyticsRes = await fetch(`${BASE_URL}/api/admin/analytics`, {
      headers: { Cookie: adminCookie },
    });
    const analyticsData = await analyticsRes.json();
    assert(
      analyticsRes.status === 200 && analyticsData.summary.validPublicVotes >= 5 && analyticsData.summary.rejectedDuplicateAttempts >= 2,
      "Analytics displays actual DB valid votes & rejected duplicate attempts",
      JSON.stringify(analyticsData.summary)
    );

    const csvRes = await fetch(`${BASE_URL}/api/admin/reports/export?format=csv&type=constituencies`, {
      headers: { Cookie: adminCookie },
    });
    const csvText = await csvRes.text();
    assert(csvRes.status === 200 && csvText.includes("Karsog"), "CSV report export works");

    const pdfRes = await fetch(`${BASE_URL}/api/admin/reports/export?format=pdf&type=constituencies`, {
      headers: { Cookie: adminCookie },
    });
    const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
    assert(pdfRes.status === 200 && pdfBuf.subarray(0, 5).toString("ascii") === "%PDF-", "PDF report export works");

    const logsRes = await fetch(`${BASE_URL}/api/admin/activity-logs`, {
      headers: { Cookie: adminCookie },
    });
    const logsData = await logsRes.json();
    assert(
      logsRes.status === 200 && logsData.logs.some((l: { action: string }) => l.action === "VIEW_DEVICE_VOTING_RECORDS"),
      "Audit logs record sensitive admin actions (including VIEW_DEVICE_VOTING_RECORDS)"
    );
  } finally {
    // Cleanup temporary E2E test records so database stays clean with 0 fabricated votes
    console.log("\nCleaning up E2E test data...");
    if (closedPollId) {
      await prisma.poll.update({ where: { id: closedPollId }, data: { status: "ACTIVE" } }).catch(() => {});
    }
    if (createdCandidateIds.length > 0) {
      await prisma.vote.deleteMany({ where: { candidateId: { in: createdCandidateIds } } });
      await prisma.deviceVotingRecord.deleteMany({ where: { candidateId: { in: createdCandidateIds } } });
      await prisma.candidate.deleteMany({ where: { id: { in: createdCandidateIds } } });
    }
    if (createdSuggestionIds.length > 0) {
      await prisma.candidateSuggestion.deleteMany({ where: { id: { in: createdSuggestionIds } } });
    }
    await prisma.$disconnect();
  }

  console.log(`\n=== SUMMARY: ${passed} PASSED, ${failed} FAILED ===\n`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error("E2E test runner error:", err);
  process.exit(1);
});
