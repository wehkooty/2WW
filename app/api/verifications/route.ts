import { z } from "zod";
import { db } from "@/db";
import { verifications } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
export async function POST(request:Request){try{const user=await requireUser(),input=z.object({channel:z.enum(["telegram","whatsapp","call"]),contact:z.string().min(3).max(120)}).parse(await request.json());if(input.channel==="call"&&!/^\+375\s?\d{2}/.test(input.contact))return apiError("Для звонка укажите телефон в формате +375 29 000-00-00");if(input.channel==="telegram"&&!/^@?[a-zA-Z0-9_+0-9 -]{3,}$/.test(input.contact))return apiError("Укажите ник или номер Telegram");const [created]=await db.insert(verifications).values({userId:user.id,channel:input.channel,contact:input.contact,status:"pending"}).returning();return apiOk({id:created.id,status:created.status,paymentRequired:input.channel==="call"},201);}catch(error){return apiError(error);}}
