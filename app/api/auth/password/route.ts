import { compare,hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { adminAuditLog,users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { getSession,requireUser } from "@/lib/auth";
export async function POST(request:Request){try{const user=await requireUser(),input=z.object({currentPassword:z.string(),newPassword:z.string().min(8,"Новый пароль — минимум 8 символов")}).parse(await request.json());if(!await compare(input.currentPassword,user.passwordHash))return apiError("Текущий пароль неверен",401);const version=user.sessionVersion+1;await db.update(users).set({passwordHash:await hash(input.newPassword,10),mustChangePassword:false,sessionVersion:version}).where(eq(users.id,user.id));const session=await getSession();session.sessionVersion=version;await session.save();if(user.role!=="user")await db.insert(adminAuditLog).values({adminId:user.id,action:"password_change",targetType:"user",targetId:user.id});return apiOk({ok:true});}catch(error){return apiError(error);}}
