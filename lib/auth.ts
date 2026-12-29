import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { getIronSession, type SessionOptions } from "iron-session";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type User } from "@/db/schema";

export type SessionData = { userId?:number; sessionVersion?:number; role?:User["role"] };
const secret = process.env.SESSION_PASSWORD ?? "2ww-local-development-session-password-32";
export const sessionOptions:SessionOptions = { password:secret,cookieName:"2ww_session",cookieOptions:{httpOnly:true,secure:process.env.NODE_ENV === "production",sameSite:"lax",maxAge:60*60*24*30} };
export async function getSession() { return getIronSession<SessionData>(await cookies(),sessionOptions); }
export async function getCurrentUser():Promise<User|null> {
  try {
    const session = await getSession(); if (!session.userId) return null;
    const [user] = await db.select().from(users).where(eq(users.id,session.userId)).limit(1);
    if (!user || user.sessionVersion !== session.sessionVersion || user.isBlocked || user.isAdminSuspended) { session.destroy(); await session.save(); return null; }
    return user;
  } catch (error) { console.error("auth_current_user",error); return null; }
}
export async function requireUser() { const user=await getCurrentUser(); if (!user) throw new Error("Требуется вход в аккаунт"); return user; }
export async function requireAdmin(superOnly=false) { const user=await requireUser(); if (!(["moderator","admin","super_admin"] as const).includes(user.role as "moderator"|"admin"|"super_admin") || (superOnly && user.role!=="super_admin")) throw new Error("Недостаточно прав"); if (user.mustChangePassword) throw new Error("Сначала смените временный пароль"); return user; }
export function signToken(userId:number,purpose:"verify_email"|"reset_password",hours=24) {
  const payload = Buffer.from(JSON.stringify({user_id:userId,purpose,exp:Date.now()+hours*3600000})).toString("base64url");
  const signature=createHmac("sha256",secret).update(payload).digest("base64url"); return `${payload}.${signature}`;
}
export function verifyToken(token:string,purpose:"verify_email"|"reset_password") {
  const [payload,signature]=token.split("."); if (!payload||!signature) return null;
  const expected=createHmac("sha256",secret).update(payload).digest("base64url");
  if (signature.length!==expected.length || !timingSafeEqual(Buffer.from(signature),Buffer.from(expected))) return null;
  try { const data=JSON.parse(Buffer.from(payload,"base64url").toString()) as {user_id:number;purpose:string;exp:number}; return data.purpose===purpose&&data.exp>Date.now()?data.user_id:null; } catch { return null; }
}
export async function markEmailVerified(userId:number) { await db.update(users).set({emailVerified:true,emailVerifiedAt:new Date(),sessionVersion:users.sessionVersion}).where(and(eq(users.id,userId),eq(users.emailVerified,false))); }
