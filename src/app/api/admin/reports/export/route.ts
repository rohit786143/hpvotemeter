import { NextRequest, NextResponse } from "next/server";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminApi } from "@/lib/auth";
import { escapeCsvCell, formatISTDateTime } from "@/lib/utils";
import { getClientIp } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const auth = await requireAdminApi("reports:export");
  if (auth.error) return auth.error;

  const { searchParams } = new URL(request.url);
  const format = (searchParams.get("format") || "csv").toLowerCase();
  const type = (searchParams.get("type") || "constituencies").toLowerCase();
  const constituencyId = searchParams.get("constituencyId") || undefined;

  let headers: string[] = [];
  let rows: (string | number)[][] = [];
  let title = "Vote Meter – Himachal Pradesh 2027 Report";
  let filename = `votemeter-${type}-report`;

  if (type === "suggestions") {
    title = "Vote Meter – Candidate Suggestions Report";
    const suggestions = await prisma.candidateSuggestion.findMany({
      where: constituencyId ? { constituencyId } : {},
      orderBy: [{ uniqueRequestCount: "desc" }, { latestSuggestedAt: "desc" }],
      include: { constituency: { select: { number: true, name: true, district: true } } },
    });
    headers = ["Constituency #", "Constituency", "District", "Suggested Name", "Party", "Unique Requests", "Status", "Latest Suggested (IST)"];
    rows = suggestions.map((s) => [
      s.constituency.number,
      s.constituency.name,
      s.constituency.district,
      s.displayName,
      s.partyName ?? "—",
      s.uniqueRequestCount,
      s.status,
      formatISTDateTime(s.latestSuggestedAt),
    ]);
  } else if (type === "candidates") {
    title = "Vote Meter – Candidate Poll Results Report";
    const candidates = await prisma.candidate.findMany({
      where: { isArchived: false, ...(constituencyId ? { constituencyId } : {}) },
      orderBy: [{ constituency: { number: "asc" } }, { fullName: "asc" }],
      include: {
        constituency: { select: { number: true, name: true, district: true } },
        party: { select: { shortCode: true, name: true } },
        _count: { select: { votes: { where: { isDemo: false } } } },
      },
    });
    headers = ["Constituency #", "Constituency", "District", "Candidate", "Party", "Status", "Published", "Valid Votes"];
    rows = candidates.map((c) => [
      c.constituency.number,
      c.constituency.name,
      c.constituency.district,
      c.fullName,
      c.party?.shortCode ?? c.customPartyName ?? "IND",
      c.status,
      c.isPublished ? "Yes" : "No",
      c._count.votes,
    ]);
  } else {
    title = "Vote Meter – 68 Constituencies Participation Report";
    const constituencies = await prisma.constituency.findMany({
      where: constituencyId ? { id: constituencyId } : {},
      orderBy: { number: "asc" },
      include: {
        polls: { where: { isDemo: false }, orderBy: { createdAt: "desc" }, take: 1, select: { status: true } },
        _count: {
          select: {
            candidates: { where: { isPublished: true, isArchived: false } },
            votes: { where: { isDemo: false } },
            candidateSuggestions: true,
          },
        },
      },
    });
    headers = ["AC #", "Constituency", "District", "Poll Status", "Listed Candidates", "Valid Public Votes", "Suggestion Groups"];
    rows = constituencies.map((c) => [
      c.number,
      c.name,
      c.district,
      c.polls[0]?.status ?? "NONE",
      c._count.candidates,
      c._count.votes,
      c._count.candidateSuggestions,
    ]);
  }

  await logAdminActivity({
    adminUserId: auth.session.userId,
    action: "EXPORT_REPORT",
    entityType: "REPORT",
    details: { format, type, rowCount: rows.length, constituencyId: constituencyId ?? null },
    ipAddress: getClientIp(request),
  });

  if (format === "pdf") {
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    doc.text(title, 40, 42);
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Generated: ${formatISTDateTime(new Date())} | Unofficial Public Opinion Poll Data (Excludes Demo & Rejected Duplicates)`,
      40,
      58
    );

    autoTable(doc, {
      startY: 72,
      head: [headers],
      body: rows.map((r) => r.map(String)),
      styles: { fontSize: 8, cellPadding: 4 },
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    const pdfArrayBuffer = doc.output("arraybuffer");
    return new NextResponse(Buffer.from(pdfArrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      },
    });
  }

  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  const csvContent = "\uFEFF" + csvLines.join("\r\n");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}
