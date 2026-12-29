import { and,eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { favorites } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
export async function POST(request:Request){try{const user=await requireUser(),{listingId}=z.object({listingId:z.number()}).parse(await request.json());const [existing]=await db.select().from(favorites).where(and(eq(favorites.userId,user.id),eq(favorites.listingId,listingId))).limit(1);let active=true;if(existing){active=!existing.isActive;await db.update(favorites).set({isActive:active}).where(eq(favorites.id,existing.id));}else await db.insert(favorites).values({userId:user.id,listingId,isActive:true});return apiOk({active});}catch(error){return apiError(error);}}
