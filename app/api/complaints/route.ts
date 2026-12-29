import { z } from "zod";
import { db } from "@/db";
import { complaints } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { hitRateLimit } from "@/lib/rate-limits";
export async function POST(request:Request){try{const user=await requireUser(),input=z.object({targetType:z.enum(["listing","rating"]),targetId:z.number(),reason:z.string().min(10,"Опишите проблему подробнее").max(1000)}).parse(await request.json());const rate=await hitRateLimit(`u:${user.id}`,"complaint");if(!rate.allowed)return apiError("Не более 3 жалоб в час",429);await db.insert(complaints).values({userId:user.id,targetType:input.targetType,targetId:input.targetId,reason:input.reason});return apiOk({ok:true},201);}catch(error){return apiError(error);}}
