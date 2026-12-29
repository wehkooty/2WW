import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
export async function PATCH(request:Request){try{const user=await requireUser(),input=z.object({name:z.string().max(80).nullable(),phone:z.string().max(20).nullable()}).parse(await request.json());await db.update(users).set({name:input.name||null,phone:input.phone||null}).where(eq(users.id,user.id));return apiOk({ok:true});}catch(error){return apiError(error);}}
