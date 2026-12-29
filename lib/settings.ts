import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";

import { SERVICES,type Service } from "./services";
export { SERVICES,type Service } from "./services";

const base: Record<string,string> = {
  email_enabled:"false",verify_call_price:"12",verify_call_hours:"Пн–Пт, 10:00–18:00",banner_slots:"hero,sidebar,in_list",seo_min_searches:"100",complaints_hourly_limit:"3",ads_daily_limit:"10",register_hourly_limit:"3",login_captcha_after:"4",login_block_after:"8",login_block_minutes:"30",max_photos:"10",listing_ttl_days:"60",saved_searches_limit:"5",package_ttl_days:"90",call_retry_min_interval_hours:"24",monetization_auto_threshold:"0",boost_window_days:"7",filter_notify_price_7d:"5",filter_notify_price_30d:"15",filter_notify_daily_limit:"3",filter_notify_reminder_hours:"1,2",pending_payment_ttl_days:"5",package_step_ttl_days:"30",trusted_listings_count:"3",free_active_limit_default:"10",free_active_limit_group1:"2",free_active_limit_group2:"5",free_active_limit_group3:"10",admin_activity_minutes:"15",admin_login_attempts_limit:"8",admin_login_block_minutes:"30",last_cron_tick:"",last_run_seo_aggregates:"",legal_rules_text:"",legal_privacy_text:"",legal_terms_text:"",support_contact:"support@2ww.by",
};
for (const service of SERVICES) {
  base[`service_enabled_${service}`] = "true";
  base[`service_price_${service}`] = service === "filter_notify_7d" || service === "package_2" ? "5" : service === "filter_notify_30d" ? "15" : service === "package_5" ? "10" : service === "package_10" ? "20" : "12";
}
export const SETTINGS_DEFAULTS = base;
export type SettingsMap = Record<string,string>;
export async function getSettings(): Promise<SettingsMap> {
  try {
    const rows = await db.select().from(settings);
    return { ...base, ...Object.fromEntries(rows.map((row) => [row.key,row.value])) };
  } catch (error) { console.error("settings_read", error); return base; }
}
export async function getNumberSetting(key: string): Promise<number> {
  const values = await getSettings();
  return Number(values[key] ?? 0);
}
export async function setSetting(key: string,value: string) {
  if (!(key in base)) throw new Error("Неизвестный ключ настроек");
  await db.insert(settings).values({key,value,updatedAt:new Date()}).onConflictDoUpdate({target:settings.key,set:{value,updatedAt:new Date()}});
}
export async function seedSettings() {
  for (const [key,value] of Object.entries(base)) await db.insert(settings).values({key,value}).onConflictDoNothing();
}
export function priceFor(values: SettingsMap, service: Service) { return Number(values[`service_price_${service}`] ?? 12); }
export function activeLimit(values: SettingsMap, personal: number|null|undefined, category: number|null|undefined, group: number|null|undefined) {
  if (personal != null) return personal;
  if (category != null) return category;
  return Number(values[`free_active_limit_group${group ?? 3}`] ?? values.free_active_limit_default);
}
