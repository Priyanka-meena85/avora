import { prisma } from "@/lib/prisma";

export const SETTING_KEYS = ["banner_text", "banner_link", "banner_active", "company_address", "company_gstin"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const out = Object.fromEntries(SETTING_KEYS.map((k) => [k, ""])) as Record<SettingKey, string>;
  try {
    const rows = await prisma.siteSetting.findMany({ where: { key: { in: [...SETTING_KEYS] } } });
    for (const r of rows) out[r.key as SettingKey] = r.value;
  } catch (error) {
    console.error("[settings] load failed:", error);
  }
  return out;
}
