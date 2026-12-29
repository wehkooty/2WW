import { and,eq,isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ratings } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){try{const user=await requireUser(),{id}=await params,{text}=z.object({text:z.string().min(3).max(1000)}).parse(await request.json());const [rating]=await db.select().from(ratings).where(and(eq(ratings.id,Number(id)),eq(ratings.targetUserId,user.id),isNull(ratings.sellerReply))).limit(1);if(!rating)return apiError("Отзыв не найден или ответ уже опубликован");await db.update(ratings).set({sellerReply:text,sellerRepliedAt:new Date()}).where(eq(ratings.id,rating.id));return apiOk({ok:true});}catch(error){return apiError(error);}}
