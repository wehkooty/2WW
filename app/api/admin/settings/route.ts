import { z } from "zod";
import { db } from "@/db";
import { adminAuditLog } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { setSetting,SETTINGS_DEFAULTS } from "@/lib/settings";
export async function POST(request:Request){try{const admin=await requireAdmin(),input=z.object({values:z.record(z.string(),z.string())}).parse(await request.json());for(const [key,value] of Object.entries(input.values)){if(!(key in SETTINGS_DEFAULTS))return apiError(`Неизвестный ключ: ${key}`);await setSetting(key,value);}await db.insert(adminAuditLog).values({adminId:admin.id,action:"settings_update",targetType:"settings",details:input.values});return apiOk({ok:true});}catch(error){return apiError(error);}}
