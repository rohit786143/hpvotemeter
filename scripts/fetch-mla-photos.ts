import { PrismaClient } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const prisma = new PrismaClient();
const USER_AGENT = "VoteMeterHP/1.0 (https://votemeter.in; contact@votemeter.in)";

// Known exact Wikipedia page titles for prominent HP MLAs & CM candidates to avoid ambiguity
const EXACT_WIKI_TITLES: Record<string, string> = {
  "Sukhvinder Singh Sukhu": "Sukhvinder Singh Sukhu",
  "Jai Ram Thakur": "Jai Ram Thakur",
  "Mukesh Agnihotri": "Mukesh Agnihotri",
  "Vikramaditya Singh": "Vikramaditya Singh (Himachal Pradesh politician)",
  "Anurag Thakur": "Anurag Thakur",
  "Kuldeep Singh Pathania": "Kuldeep Singh Pathania",
  "Chander Kumar": "Chander Kumar",
  "Vipin Singh Parmar": "Vipin Singh Parmar",
  "Sudhir Sharma": "Sudhir Sharma",
  "Anil Sharma": "Anil Sharma (politician)",
  "Satpal Singh Satti": "Satpal Singh Satti",
  "Harshwardhan Chauhan": "Harshwardhan Chauhan",
  "Rohit Thakur": "Rohit Thakur",
  "Jagat Singh Negi": "Jagat Singh Negi",
  "Anirudh Singh": "Anirudh Singh (politician)",
  "Dr. (Col.) Dhani Ram Shandil": "Dhani Ram Shandil",
  "Rajesh Dharmani": "Rajesh Dharmani",
  "Yadvinder Goma": "Yadvinder Goma",
  "Kamlesh Thakur": "Kamlesh Thakur",
  "Anuradha Rana": "Anuradha Rana",
  "Hans Raj": "Hans Raj (politician)",
  "Bikram Singh": "Bikram Singh (Himachal Pradesh politician)",
  "Pawan Kumar Kajal": "Pawan Kumar Kajal",
  "Raghubir Singh Bali": "Raghubir Singh Bali",
  "Ashish Butail": "Ashish Butail",
  "Kishori Lal": "Kishori Lal (Himachal Pradesh politician)",
  "Rakesh Jamwal": "Rakesh Jamwal",
  "Vinod Kumar": "Vinod Kumar (Himachal Pradesh politician)",
  "Prakash Rana": "Prakash Rana",
  "Inder Singh Gandhi": "Inder Singh Gandhi",
  "Inder Dutt Lakhanpal": "Inder Dutt Lakhanpal",
  "Ashish Sharma": "Ashish Sharma (politician)",
  "Rakesh Kalia": "Rakesh Kalia",
  "Randhir Sharma": "Randhir Sharma",
  "Trilok Jamwal": "Trilok Jamwal",
  "Jeet Ram Katwal": "Jeet Ram Katwal",
  "Sanjay Awasthy": "Sanjay Awasthy",
  "Hardeep Singh Bawa": "Hardeep Singh Bawa",
  "Vinod Sultanpuri": "Vinod Sultanpuri",
  "Reena Kashyap": "Reena Kashyap",
  "Vinay Kumar": "Vinay Kumar (politician)",
  "Sukh Ram Chaudhary": "Sukh Ram Chaudhary",
  "Balbir Singh Verma": "Balbir Singh Verma",
  "Kuldeep Singh Rathore": "Kuldeep Singh Rathore",
  "Harish Janartha": "Harish Janartha",
  "Nand Lal": "Nand Lal (politician)",
  "Mohan Lal Brakta": "Mohan Lal Brakta",
  "Sundar Singh Thakur": "Sundar Singh Thakur",
  "Surender Shourie": "Surender Shourie",
  "Bhawani Singh Pathania": "Bhawani Singh Pathania",
  "Sanjay Rattan": "Sanjay Rattan",
  "Kewal Singh Pathania": "Kewal Singh Pathania",
  "Neeraj Nayar": "Neeraj Nayar",
  "Bhuvneshwar Gaur": "Bhuvneshwar Gaur",
  "Chander Shekhar": "Chander Shekhar (Himachal Pradesh politician)",
  "Suresh Kumar": "Suresh Kumar (Himachal Pradesh politician)",
  "Sudarshan Singh Babloo": "Sudarshan Singh Babloo",
  "Ram Kumar Chaudhary": "Ram Kumar Chaudhary",
  "Ajay Solanki": "Ajay Solanki",
};

async function fetchWikiImageByTitle(title: string): Promise<string | null> {
  const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
    title
  )}&prop=pageimages|extracts&exintro=1&explaintext=1&pithumbsize=500&redirects=1&format=json`;
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        { title?: string; missing?: string; extract?: string; thumbnail?: { source?: string } }
      >;
    };
  };
  const pages = data.query?.pages ? Object.values(data.query.pages) : [];
  const page = pages[0];
  if (!page || page.missing !== undefined || !page.thumbnail?.source) return null;

  // Verify the article actually mentions Himachal Pradesh or Legislative Assembly
  const extract = (page.extract || "").toLowerCase();
  if (
    !extract.includes("himachal") &&
    !extract.includes("mla") &&
    !extract.includes("politician") &&
    !extract.includes("minister")
  ) {
    return null;
  }
  return page.thumbnail.source;
}

async function searchWikiImageForMla(fullName: string): Promise<string | null> {
  // 1. Try exact known title first
  const exact = EXACT_WIKI_TITLES[fullName];
  if (exact) {
    const img = await fetchWikiImageByTitle(exact);
    if (img) return img;
  }

  // 2. Fallback: search Wikipedia for "<name> Himachal Pradesh MLA"
  const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    `${fullName} Himachal Pradesh`
  )}&srlimit=3&format=json`;
  const res = await fetch(searchUrl, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) return null;
  const data = (await res.json()) as { query?: { search?: Array<{ title: string }> } };
  const hits = data.query?.search || [];

  const cleanNameParts = fullName
    .toLowerCase()
    .replace(/dr\.|col\.|\(|\)/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2);

  for (const hit of hits) {
    const titleLower = hit.title.toLowerCase();
    const matchedParts = cleanNameParts.filter((p) => titleLower.includes(p));
    if (matchedParts.length >= Math.min(2, cleanNameParts.length)) {
      const img = await fetchWikiImageByTitle(hit.title);
      if (img) return img;
    }
  }
  return null;
}

async function downloadImage(url: string, destFile: string): Promise<boolean> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) return false;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.startsWith("image/")) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1500) return false;
    await writeFile(destFile, buf);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const outDir = path.join(process.cwd(), "public", "uploads", "candidates", "mlas");
  await mkdir(outDir, { recursive: true });

  const candidates = await prisma.candidate.findMany({
    where: {
      isArchived: false,
      NOT: { party: { shortCode: "NOTA" } },
    },
    include: { constituency: { select: { name: true } } },
    orderBy: { constituency: { number: "asc" } },
  });

  let updated = 0;
  let skippedExisting = 0;
  let notFound: string[] = [];

  for (const cand of candidates) {
    if (cand.photoUrl) {
      skippedExisting++;
      continue;
    }

    const imgUrl = await searchWikiImageForMla(cand.fullName);
    if (!imgUrl) {
      notFound.push(`${cand.fullName} (${cand.constituency.name})`);
      continue;
    }

    const ext = imgUrl.toLowerCase().includes(".png") ? "png" : "jpg";
    const fileName = `${cand.slug}.${ext}`;
    const destPath = path.join(outDir, fileName);
    const ok = await downloadImage(imgUrl, destPath);
    if (ok) {
      const localUrl = `/api/uploads/candidates/mlas/${fileName}`;
      await prisma.candidate.update({
        where: { id: cand.id },
        data: { photoUrl: localUrl, thumbnailUrl: localUrl },
      });
      updated++;
      console.log(`  ✓ ${cand.fullName} (${cand.constituency.name}) -> ${localUrl}`);
    } else {
      notFound.push(`${cand.fullName} (${cand.constituency.name})`);
    }
  }

  // Also populate photos on CM Choice StatePollOptions where available
  const cmOptions = await prisma.statePollOption.findMany({
    where: { statePoll: { slug: "cm-choice-2027" }, photoUrl: null },
  });
  let cmUpdated = 0;
  for (const opt of cmOptions) {
    if (opt.label.toLowerCase().includes("other")) continue;
    // Check if candidate already has photo
    const matchingCand = await prisma.candidate.findFirst({
      where: { fullName: { equals: opt.label, mode: "insensitive" }, photoUrl: { not: null } },
      select: { photoUrl: true },
    });
    if (matchingCand?.photoUrl) {
      await prisma.statePollOption.update({
        where: { id: opt.id },
        data: { photoUrl: matchingCand.photoUrl },
      });
      cmUpdated++;
      continue;
    }
    const imgUrl = await searchWikiImageForMla(opt.label);
    if (imgUrl) {
      const fileName = `cm-${opt.id}.jpg`;
      const ok = await downloadImage(imgUrl, path.join(outDir, fileName));
      if (ok) {
        await prisma.statePollOption.update({
          where: { id: opt.id },
          data: { photoUrl: `/api/uploads/candidates/mlas/${fileName}` },
        });
        cmUpdated++;
      }
    }
  }

  console.log(`\nSummary:`);
  console.log(`- Already had photo: ${skippedExisting}`);
  console.log(`- Newly fetched & saved from Wikipedia/Wikimedia: ${updated}`);
  console.log(`- CM Poll options updated with photo: ${cmUpdated}`);
  console.log(`- No public Wikipedia photo available (${notFound.length}): ${notFound.slice(0, 15).join(", ")}${notFound.length > 15 ? "..." : ""}`);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
