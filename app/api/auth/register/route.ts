import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { hitRateLimit,requestIp } from "@/lib/rate-limits";
const schema=z.object({email:z.string().email("Введите корректный email"),password:z.string().min(6,"Пароль — минимум 6 символов"),name:z.string().max(80).optional(),captchaA:z.number().optional(),captchaB:z.number().optional(),captchaAnswer:z.number().optional()});
export async function POST(request:Request){try{const input=schema.parse(await request.json());const rate=await hitRateLimit(`ip:${requestIp(request)}`,"register");if(rate.count>3&&(input.captchaA==null||input.captchaB==null||input.captchaAnswer!==input.captchaA+input.captchaB))return apiError("Подтвердите, что вы не робот: решите пример");const [exists]=await db.select({id:users.id}).from(users).where(eq(users.email,input.email.toLowerCase())).limit(1);if(exists)return apiError("Пользователь с таким email уже зарегистрирован");const [user]=await db.insert(users).values({email:input.email.toLowerCase(),passwordHash:await hash(input.password,10),name:input.name||null}).returning();const session=await getSession();Object.assign(session,{userId:user.id,sessionVersion:user.sessionVersion,role:user.role});await session.save();return apiOk({user:{id:user.id,email:user.email,name:user.name}},201);}catch(error){return apiError(error);}}
