import { z } from "zod";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
export async function POST(request:Request){try{const user=await requireUser(),input=z.object({endpoint:z.string().url(),keys:z.object({p256dh:z.string(),auth:z.string()})}).parse(await request.json());await db.insert(pushSubscriptions).values({userId:user.id,endpoint:input.endpoint,p256dh:input.keys.p256dh,auth:input.keys.auth}).onConflictDoUpdate({target:pushSubscriptions.endpoint,set:{userId:user.id,p256dh:input.keys.p256dh,auth:input.keys.auth}});return apiOk({ok:true});}catch(error){return apiError(error);}}
