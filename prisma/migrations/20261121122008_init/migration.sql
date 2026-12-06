-- CreateEnum
CREATE TYPE "ReservationCategory" AS ENUM ('GEN', 'SC', 'ST');

-- CreateEnum
CREATE TYPE "CandidateStatus" AS ENUM ('PUBLICLY_SUGGESTED', 'ADMIN_APPROVED', 'VOTE_METER_LISTED', 'OFFICIALLY_ANNOUNCED');

-- CreateEnum
CREATE TYPE "PollStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'CLOSED');

-- CreateEnum
CREATE TYPE "VoteRecordStatus" AS ENUM ('VALID', 'DUPLICATE_REJECTED', 'SUSPICIOUS');

-- CreateEnum
CREATE TYPE "SuggestionStatus" AS ENUM ('PENDING', 'VERIFICATION_REQUESTED', 'APPROVED', 'REJECTED', 'MERGED', 'ALREADY_LISTED');

-- CreateTable
CREATE TABLE "AdminRole" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "permissions" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false,
    "twoFactorSecret" TEXT,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Constituency" (
    "id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "nameHi" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "districtHi" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" "ReservationCategory" NOT NULL DEFAULT 'GEN',
    "description" TEXT,
    "descriptionHi" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Constituency_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PoliticalParty" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameHi" TEXT NOT NULL,
    "shortCode" TEXT NOT NULL,
    "colorHex" TEXT NOT NULL DEFAULT '#1E40AF',
    "symbolUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PoliticalParty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Candidate" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "fullNameHi" TEXT,
    "constituencyId" TEXT NOT NULL,
    "partyId" TEXT,
    "customPartyName" TEXT,
    "photoUrl" TEXT,
    "thumbnailUrl" TEXT,
    "shortBio" TEXT,
    "detailedBio" TEXT,
    "education" TEXT,
    "profession" TEXT,
    "previousPositions" TEXT,
    "status" "CandidateStatus" NOT NULL DEFAULT 'VOTE_METER_LISTED',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Candidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Poll" (
    "id" TEXT NOT NULL,
    "constituencyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "titleHi" TEXT NOT NULL,
    "description" TEXT,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "status" "PollStatus" NOT NULL DEFAULT 'ACTIVE',
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "votingRules" JSONB NOT NULL DEFAULT '{}',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Poll_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PollCandidate" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PollCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vote" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "constituencyId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "deviceIdHash" TEXT NOT NULL,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Vote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceVotingRecord" (
    "id" TEXT NOT NULL,
    "maskedDeviceId" TEXT NOT NULL,
    "deviceIdHash" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "constituencyId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "status" "VoteRecordStatus" NOT NULL DEFAULT 'VALID',
    "duplicateAttempts" INTEGER NOT NULL DEFAULT 0,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "votedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeviceVotingRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateSuggestion" (
    "id" TEXT NOT NULL,
    "constituencyId" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "partyName" TEXT,
    "uniqueRequestCount" INTEGER NOT NULL DEFAULT 0,
    "status" "SuggestionStatus" NOT NULL DEFAULT 'PENDING',
    "adminNotes" TEXT,
    "mergedIntoId" TEXT,
    "approvedCandidateId" TEXT,
    "firstSuggestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "latestSuggestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateSuggestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SuggestionRequest" (
    "id" TEXT NOT NULL,
    "suggestionId" TEXT NOT NULL,
    "requesterDeviceHash" TEXT NOT NULL,
    "requesterMobileHash" TEXT,
    "requesterName" TEXT,
    "partyName" TEXT,
    "reason" TEXT,
    "consentGiven" BOOLEAN NOT NULL DEFAULT false,
    "isValidUnique" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SuggestionRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PollSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "defaultPollDurationDays" INTEGER NOT NULL DEFAULT 180,
    "maxVotesPerIpPerHour" INTEGER NOT NULL DEFAULT 60,
    "maxSuggestionsPerDay" INTEGER NOT NULL DEFAULT 10,
    "enableCaptcha" BOOLEAN NOT NULL DEFAULT false,
    "requireConsent" BOOLEAN NOT NULL DEFAULT true,
    "displayTimezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PollSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WebsiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "siteName" TEXT NOT NULL DEFAULT 'VOTE METER',
    "tagline" TEXT NOT NULL DEFAULT 'जनता का मूड, जनता की आवाज़!',
    "contactEmail" TEXT NOT NULL DEFAULT 'contact@votemeter.in',
    "contactPhone" TEXT,
    "contactAddress" TEXT NOT NULL DEFAULT 'Shimla, Himachal Pradesh, India',
    "disclaimerHi" TEXT NOT NULL DEFAULT 'Vote Meter पर दिखाए गए आंकड़े वेबसाइट पर प्राप्त वैध ऑनलाइन प्रतिक्रियाओं पर आधारित हैं। ये निर्वाचन आयोग के आधिकारिक आंकड़े नहीं हैं और इन्हें चुनाव परिणाम की भविष्यवाणी या सभी मतदाताओं की राय का प्रतिनिधि नहीं माना जाना चाहिए।',
    "disclaimerEn" TEXT NOT NULL DEFAULT 'Statistics shown on Vote Meter are based on valid online responses received on this website. These are not official Election Commission figures and should not be considered an election prediction or representative survey of all voters.',
    "announcementBanner" TEXT,
    "maintenanceMode" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminActivityLog" (
    "id" TEXT NOT NULL,
    "adminUserId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminRole_code_key" ON "AdminRole"("code");

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE INDEX "AdminUser_roleId_idx" ON "AdminUser"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "Constituency_number_key" ON "Constituency"("number");

-- CreateIndex
CREATE UNIQUE INDEX "Constituency_slug_key" ON "Constituency"("slug");

-- CreateIndex
CREATE INDEX "Constituency_district_idx" ON "Constituency"("district");

-- CreateIndex
CREATE INDEX "Constituency_number_idx" ON "Constituency"("number");

-- CreateIndex
CREATE UNIQUE INDEX "PoliticalParty_name_key" ON "PoliticalParty"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PoliticalParty_shortCode_key" ON "PoliticalParty"("shortCode");

-- CreateIndex
CREATE UNIQUE INDEX "Candidate_slug_key" ON "Candidate"("slug");

-- CreateIndex
CREATE INDEX "Candidate_constituencyId_idx" ON "Candidate"("constituencyId");

-- CreateIndex
CREATE INDEX "Candidate_partyId_idx" ON "Candidate"("partyId");

-- CreateIndex
CREATE INDEX "Candidate_isPublished_isArchived_idx" ON "Candidate"("isPublished", "isArchived");

-- CreateIndex
CREATE INDEX "Poll_constituencyId_status_idx" ON "Poll"("constituencyId", "status");

-- CreateIndex
CREATE INDEX "Poll_status_isDemo_idx" ON "Poll"("status", "isDemo");

-- CreateIndex
CREATE INDEX "PollCandidate_pollId_idx" ON "PollCandidate"("pollId");

-- CreateIndex
CREATE UNIQUE INDEX "PollCandidate_pollId_candidateId_key" ON "PollCandidate"("pollId", "candidateId");

-- CreateIndex
CREATE INDEX "Vote_pollId_candidateId_idx" ON "Vote"("pollId", "candidateId");

-- CreateIndex
CREATE INDEX "Vote_constituencyId_isDemo_idx" ON "Vote"("constituencyId", "isDemo");

-- CreateIndex
CREATE INDEX "Vote_deviceIdHash_idx" ON "Vote"("deviceIdHash");

-- CreateIndex
CREATE INDEX "Vote_createdAt_idx" ON "Vote"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Vote_pollId_deviceIdHash_key" ON "Vote"("pollId", "deviceIdHash");

-- CreateIndex
CREATE INDEX "DeviceVotingRecord_deviceIdHash_idx" ON "DeviceVotingRecord"("deviceIdHash");

-- CreateIndex
CREATE INDEX "DeviceVotingRecord_constituencyId_idx" ON "DeviceVotingRecord"("constituencyId");

-- CreateIndex
CREATE INDEX "DeviceVotingRecord_candidateId_idx" ON "DeviceVotingRecord"("candidateId");

-- CreateIndex
CREATE INDEX "DeviceVotingRecord_status_idx" ON "DeviceVotingRecord"("status");

-- CreateIndex
CREATE INDEX "DeviceVotingRecord_votedAt_idx" ON "DeviceVotingRecord"("votedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceVotingRecord_pollId_deviceIdHash_key" ON "DeviceVotingRecord"("pollId", "deviceIdHash");

-- CreateIndex
CREATE INDEX "CandidateSuggestion_constituencyId_status_idx" ON "CandidateSuggestion"("constituencyId", "status");

-- CreateIndex
CREATE INDEX "CandidateSuggestion_uniqueRequestCount_idx" ON "CandidateSuggestion"("uniqueRequestCount");

-- CreateIndex
CREATE INDEX "CandidateSuggestion_status_idx" ON "CandidateSuggestion"("status");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateSuggestion_constituencyId_normalizedName_key" ON "CandidateSuggestion"("constituencyId", "normalizedName");

-- CreateIndex
CREATE INDEX "SuggestionRequest_suggestionId_idx" ON "SuggestionRequest"("suggestionId");

-- CreateIndex
CREATE INDEX "SuggestionRequest_requesterMobileHash_idx" ON "SuggestionRequest"("requesterMobileHash");

-- CreateIndex
CREATE INDEX "SuggestionRequest_createdAt_idx" ON "SuggestionRequest"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "SuggestionRequest_suggestionId_requesterDeviceHash_key" ON "SuggestionRequest"("suggestionId", "requesterDeviceHash");

-- CreateIndex
CREATE INDEX "AdminActivityLog_adminUserId_idx" ON "AdminActivityLog"("adminUserId");

-- CreateIndex
CREATE INDEX "AdminActivityLog_entityType_entityId_idx" ON "AdminActivityLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AdminActivityLog_createdAt_idx" ON "AdminActivityLog"("createdAt");

-- AddForeignKey
ALTER TABLE "AdminUser" ADD CONSTRAINT "AdminUser_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "AdminRole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_constituencyId_fkey" FOREIGN KEY ("constituencyId") REFERENCES "Constituency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Candidate" ADD CONSTRAINT "Candidate_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "PoliticalParty"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Poll" ADD CONSTRAINT "Poll_constituencyId_fkey" FOREIGN KEY ("constituencyId") REFERENCES "Constituency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Poll" ADD CONSTRAINT "Poll_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollCandidate" ADD CONSTRAINT "PollCandidate_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "Poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PollCandidate" ADD CONSTRAINT "PollCandidate_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "Poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_constituencyId_fkey" FOREIGN KEY ("constituencyId") REFERENCES "Constituency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vote" ADD CONSTRAINT "Vote_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceVotingRecord" ADD CONSTRAINT "DeviceVotingRecord_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "Poll"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceVotingRecord" ADD CONSTRAINT "DeviceVotingRecord_constituencyId_fkey" FOREIGN KEY ("constituencyId") REFERENCES "Constituency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceVotingRecord" ADD CONSTRAINT "DeviceVotingRecord_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "Candidate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateSuggestion" ADD CONSTRAINT "CandidateSuggestion_constituencyId_fkey" FOREIGN KEY ("constituencyId") REFERENCES "Constituency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateSuggestion" ADD CONSTRAINT "CandidateSuggestion_approvedCandidateId_fkey" FOREIGN KEY ("approvedCandidateId") REFERENCES "Candidate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SuggestionRequest" ADD CONSTRAINT "SuggestionRequest_suggestionId_fkey" FOREIGN KEY ("suggestionId") REFERENCES "CandidateSuggestion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminActivityLog" ADD CONSTRAINT "AdminActivityLog_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
