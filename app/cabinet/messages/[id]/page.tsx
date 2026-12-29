import Link from "next/link";
import { notFound,redirect } from "next/navigation";
import { and,eq,ne,or } from "drizzle-orm";
import { db } from "@/db";
import { dialogs,listings,messages } from "@/db/schema";
import ChatThread from "@/components/ChatThread";
import RatingForm from "@/components/RatingForm";
import { getCurrentUser } from "@/lib/auth";
export const dynamic="force-dynamic";export default async function DialogPage({params}:{params:Promise<{id:string}>}){const user=await getCurrentUser();if(!user)redirect("/auth");const {id}=await params,[row]=await db.select({dialog:dialogs,listing:listings}).from(dialogs).innerJoin(listings,eq(dialogs.listingId,listings.id)).where(eq(dialogs.id,Number(id))).limit(1);if(!row||![row.dialog.userAId,row.dialog.userBId].includes(user.id))notFound();const history=await db.select().from(messages).where(eq(messages.dialogId,row.dialog.id)).orderBy(messages.createdAt);await db.update(messages).set({isRead:true,isReadAt:new Date()}).where(and(eq(messages.dialogId,row.dialog.id),eq(messages.isRead,false),ne(messages.fromUserId,user.id)));return<main className="container form-shell" style={{paddingTop:45}}><Link href="/cabinet?tab=messages" className="section-link">← Все сообщения</Link><h1 className="page-title" style={{fontSize:38,margin:"20px 0"}}>{row.listing.title}</h1><ChatThread dialogId={row.dialog.id} userId={user.id} initial={history.map((m)=>({id:m.id,fromUserId:m.fromUserId,text:m.text,createdAt:m.createdAt.toISOString()}))}/>{row.listing.status==="sold"&&<div style={{marginTop:25}}><RatingForm listingId={row.listing.id}/></div>}</main>}
