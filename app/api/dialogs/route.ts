import { and,eq,or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { dialogs,listings,messages } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
export async function POST(request:Request){try{const user=await requireUser();if(!user.emailVerified)return apiError("Подтвердите email, чтобы писать продавцам");const input=z.object({listingId:z.number(),text:z.string().min(1).max(3000)}).parse(await request.json());const [listing]=await db.select().from(listings).where(eq(listings.id,input.listingId)).limit(1);if(!listing)return apiError("Объявление не найдено",404);if(listing.userId===user.id)return apiError("Нельзя начать диалог со своим объявлением");const userAId=Math.min(user.id,listing.userId),userBId=Math.max(user.id,listing.userId);let [dialog]=await db.select().from(dialogs).where(and(eq(dialogs.listingId,listing.id),eq(dialogs.userAId,userAId),eq(dialogs.userBId,userBId))).limit(1);if(!dialog)[dialog]=await db.insert(dialogs).values({listingId:listing.id,userAId,userBId,lastMessageAt:new Date()}).returning();await db.insert(messages).values({dialogId:dialog.id,fromUserId:user.id,text:input.text});await db.update(dialogs).set({lastMessageAt:new Date()}).where(eq(dialogs.id,dialog.id));await sendPushToUser(listing.userId,"Новое сообщение на 2WW",input.text.slice(0,120),`/cabinet/messages/${dialog.id}`);return apiOk({dialogId:dialog.id},201);}catch(error){return apiError(error);}}
