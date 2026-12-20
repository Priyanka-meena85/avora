import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";

/** Public, cacheable: only the announcement text and link are exposed. */
export async function GET() {
  const s = await getSettings();
  const active = s.banner_active === "true" && s.banner_text.trim() !== "";
  return NextResponse.json(
    { active, text: active ? s.banner_text : "", link: active ? s.banner_link : "" },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
