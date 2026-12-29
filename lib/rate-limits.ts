import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";

export const RATE_RULES = { register:{window:3600,limit:3},login:{window:900,limit:4},login_block:{window:1800,limit:8},ads_per_day:{window:86400,limit:10},complaint:{window:3600,limit:3},filter_notify:{window:86400,limit:3},admin_login_attempt:{window:900,limit:8} } as const;
export type RateAction = keyof typeof RATE_RULES;
export async function hitRateLimit(principal:string,action:RateAction,customWindowStart?:Date) {
  const rule=RATE_RULES[action], now=Date.now();
  const windowStart=customWindowStart ?? new Date(Math.floor(now/(rule.window*1000))*rule.window*1000);
  const result=await db.execute(sql`INSERT INTO rate_limits (principal, action, window_start, count) VALUES (${principal}, ${action}, ${windowStart}, 1) ON CONFLICT (principal, action, window_start) DO UPDATE SET count = rate_limits.count + 1 RETURNING count`);
  return {count:Number(result.rows[0]?.count ?? 1),allowed:Number(result.rows[0]?.count ?? 1)<=rule.limit,windowStart,limit:rule.limit};
}
export async function hasActiveBlock(ip:string,action:"login_block"|"admin_login_attempt"="login_block") {
  const since=new Date(Date.now()-RATE_RULES.login_block.window*1000);
  const rows=await db.select({id:rateLimits.id}).from(rateLimits).where(and(eq(rateLimits.principal,`ip:${ip}`),eq(rateLimits.action,action),gt(rateLimits.windowStart,since))).limit(1);
  return rows.length>0;
}
export function requestIp(request:Request) { return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "127.0.0.1"; }
export function minskDayStart() { const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Minsk",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()); return new Date(`${parts}T00:00:00+03:00`); }
