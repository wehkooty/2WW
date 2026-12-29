import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { signToken } from "@/lib/auth";
import { sendMail } from "@/lib/mailer";
export async function POST(request:Request){try{const {email}=z.object({email:z.string().email()}).parse(await request.json());const [user]=await db.select().from(users).where(eq(users.email,email.toLowerCase())).limit(1);if(user){const token=signToken(user.id,"reset_password"),url=`${process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000"}/reset-password?token=${token}`;await sendMail(user.email,"Восстановление пароля 2WW",`Перейдите по ссылке в течение 24 часов: ${url}`);}return apiOk({message:"Если аккаунт существует и почта настроена, ссылка для восстановления отправлена."});}catch(error){return apiError(error);}}
