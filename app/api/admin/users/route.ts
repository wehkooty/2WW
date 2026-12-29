import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { adminAuditLog,users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
export async function POST(request:Request){try{const admin=await requireAdmin(),input=z.object({id:z.number(),action:z.enum(["block","unblock","grant_limit"]),limit:z.number().int().min(0).max(1000).optional()}).parse(await request.json());if(input.id===admin.id)return apiError("Действия над собой запрещены");const [target]=await db.select().from(users).where(eq(users.id,input.id)).limit(1);if(!target)return apiError("Пользователь не найден",404);if(input.action==="grant_limit"){if(admin.role!=="super_admin")return apiError("Только супер-админ",403);await db.update(users).set({personalActiveLimit:input.limit??null}).where(eq(users.id,target.id));}else{const blocked=input.action==="block";await db.update(users).set({isBlocked:blocked,blockedAt:blocked?new Date():null,sessionVersion:target.sessionVersion+1}).where(eq(users.id,target.id));}await db.insert(adminAuditLog).values({adminId:admin.id,action:input.action==="block"?"user_block":input.action==="unblock"?"user_unblock":"limits_update",targetType:"user",targetId:target.id,details:{limit:input.limit}});return apiOk({ok:true});}catch(error){return apiError(error);}}
