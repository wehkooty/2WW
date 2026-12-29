import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { verifyToken } from "@/lib/auth";
export async function POST(request:Request){try{const input=z.object({token:z.string(),password:z.string().min(8,"Минимум 8 символов")}).parse(await request.json()),userId=verifyToken(input.token,"reset_password");if(!userId)return apiError("Ссылка недействительна или истекла");const [user]=await db.select().from(users).where(eq(users.id,userId)).limit(1);if(!user)return apiError("Пользователь не найден",404);await db.update(users).set({passwordHash:await hash(input.password,10),sessionVersion:user.sessionVersion+1,mustChangePassword:false}).where(eq(users.id,userId));return apiOk({ok:true});}catch(error){return apiError(error);}}
