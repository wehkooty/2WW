import { and,eq,ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { dialogs,messages } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{const user=await requireUser(),{id}=await params;const [dialog]=await db.select().from(dialogs).where(eq(dialogs.id,Number(id))).limit(1);if(!dialog||![dialog.userAId,dialog.userBId].includes(user.id))return apiError("Диалог не найден",404);const rows=await db.select().from(messages).where(eq(messages.dialogId,dialog.id)).orderBy(messages.createdAt);await db.update(messages).set({isRead:true,isReadAt:new Date()}).where(and(eq(messages.dialogId,dialog.id),eq(messages.isRead,false),ne(messages.fromUserId,user.id)));return apiOk({messages:rows});}catch(error){return apiError(error);}}
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){try{const user=await requireUser(),{id}=await params,{text}=z.object({text:z.string().min(1).max(3000)}).parse(await request.json());const [dialog]=await db.select().from(dialogs).where(eq(dialogs.id,Number(id))).limit(1);if(!dialog||![dialog.userAId,dialog.userBId].includes(user.id))return apiError("Вы не участник диалога",403);await db.insert(messages).values({dialogId:dialog.id,fromUserId:user.id,text});await db.update(dialogs).set({lastMessageAt:new Date()}).where(eq(dialogs.id,dialog.id));const recipient=dialog.userAId===user.id?dialog.userBId:dialog.userAId;await sendPushToUser(recipient,"Новое сообщение на 2WW",text.slice(0,120),`/cabinet/messages/${dialog.id}`);return apiOk({ok:true},201);}catch(error){return apiError(error);}}
