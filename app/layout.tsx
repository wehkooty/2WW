import type { Metadata,Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import Header from "@/components/Header";
import RegisterSW from "@/components/RegisterSW";
import { getCurrentUser } from "@/lib/auth";
import { and,eq,ne,or } from "drizzle-orm";
import { db } from "@/db";
import { dialogs,messages } from "@/db/schema";
export const dynamic="force-dynamic";
export const metadata:Metadata={metadataBase:new URL(process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000"),title:{default:"2WW.BY — всё нужное, всё рядом",template:"%s · 2WW.BY"},description:"Объявления Брестской области и Беларуси: недвижимость, шины и диски, запчасти, спецтехника и работа. Честные отзывы после реальных сделок.",openGraph:{title:"2WW.BY — белорусский классифайд",description:"Покупайте и продавайте рядом с домом",type:"website",locale:"ru_BY"}};
export const viewport:Viewport={themeColor:"#13201d",width:"device-width",initialScale:1};
export default async function RootLayout({children}:{children:ReactNode}){const user=await getCurrentUser();let unread=0;if(user){const rows=await db.select({id:messages.id}).from(messages).innerJoin(dialogs,eq(messages.dialogId,dialogs.id)).where(and(or(eq(dialogs.userAId,user.id),eq(dialogs.userBId,user.id)),eq(messages.isRead,false),ne(messages.fromUserId,user.id)));unread=rows.length;}return<html lang="ru"><body><Header user={user?{name:user.name,role:user.role}:null} unread={unread}/>{children}<RegisterSW/></body></html>}
