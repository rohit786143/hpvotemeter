import { NextRequest, NextResponse } from "next/server";
import { getAllConstituenciesWithStats } from "@/lib/queries";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim().toLowerCase();
  const district = (searchParams.get("district") || "").trim().toLowerCase();
  const sort = searchParams.get("sort") || "number";

  let list = await getAllConstituenciesWithStats();

  if (search) {
    list = list.filter(
      (c) =>
        c.name.toLowerCase().includes(search) ||
        c.nameHi.toLowerCase().includes(search) ||
        c.district.toLowerCase().includes(search) ||
        c.districtHi.toLowerCase().includes(search) ||
        String(c.number) === search
    );
  }

  if (district && district !== "all") {
    list = list.filter((c) => c.district.toLowerCase() === district);
  }

  if (sort === "alpha") {
    list.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sort === "votes") {
    list.sort((a, b) => b.voteCount - a.voteCount || a.number - b.number);
  } else {
    list.sort((a, b) => a.number - b.number);
  }

  return NextResponse.json({ total: list.length, constituencies: list });
}
