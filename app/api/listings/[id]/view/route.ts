import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { listings } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
export async function POST(_:Request,{params}:{params:Promise<{id:string}>}){try{const {id}=await params,store=await cookies(),key=`viewed_${id}`;if(store.get(key))return apiOk({counted:false});const [listing]=await db.select({views:listings.viewsCount}).from(listings).where(eq(listings.id,Number(id))).limit(1);if(!listing)return apiError("Объявление не найдено",404);await db.update(listings).set({viewsCount:listing.views+1}).where(eq(listings.id,Number(id)));store.set(key,"1",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",maxAge:86400,path:"/"});return apiOk({counted:true});}catch(error){return apiError(error);}}
