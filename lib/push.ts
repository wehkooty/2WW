import * as webpush from "web-push";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
const publicKey=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,privateKey=process.env.VAPID_PRIVATE_KEY;
if(publicKey&&privateKey)webpush.setVapidDetails(process.env.VAPID_SUBJECT??"mailto:support@2ww.by",publicKey,privateKey);
export async function sendPushToUser(userId:number,title:string,body:string,url="/cabinet"){if(!publicKey||!privateKey)return{sent:0,configured:false};const subscriptions=await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId,userId));let sent=0;for(const subscription of subscriptions)try{await webpush.sendNotification({endpoint:subscription.endpoint,keys:{p256dh:subscription.p256dh,auth:subscription.auth}},JSON.stringify({title,body,url}));sent++;}catch(error){console.error("push_delivery",{userId,error});}return{sent,configured:true};}
