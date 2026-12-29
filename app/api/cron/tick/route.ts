import { and,eq,gt,inArray,lt } from "drizzle-orm";
import { db } from "@/db";
import { recalculateMarketStats } from "@/db/seed";
import { dialogs,listings,messages,rateLimits,savedSearches,seoPages,users } from "@/db/schema";
import { apiError,apiOk } from "@/lib/api";
import { matchesFilters,median,type CatalogFilters } from "@/lib/filters";
import { sendMail } from "@/lib/mailer";
import { sendPushToUser } from "@/lib/push";
import { hitRateLimit,minskDayStart } from "@/lib/rate-limits";
import { getSettings,setSetting } from "@/lib/settings";

type NotifyEvent={first:string;second?:string;third?:string};
type SearchFilters=Record<string,unknown>&{__notifyEvents?:Record<string,NotifyEvent>};
async function runTick(){
  const config=await getSettings(),now=new Date(),result:Record<string,unknown>={emailsDelivered:0};
  const unread=await db.select({message:messages,dialog:dialogs}).from(messages).innerJoin(dialogs,eq(messages.dialogId,dialogs.id)).where(and(eq(messages.isRead,false),eq(messages.notifSent,false),lt(messages.createdAt,new Date(now.getTime()-15*60000))));
  const groups=new Map<string,{recipientId:number;rows:typeof unread}>();
  for(const row of unread){const recipientId=row.message.fromUserId===row.dialog.userAId?row.dialog.userBId:row.dialog.userAId,key=`${row.dialog.id}:${recipientId}`,group=groups.get(key);if(group)group.rows.push(row);else groups.set(key,{recipientId,rows:[row]});}
  for(const {recipientId,rows} of groups.values()){
    const [recipient]=await db.select().from(users).where(eq(users.id,recipientId)).limit(1);
    if(recipient?.emailVerified){const mail=await sendMail(recipient.email,`Новые сообщения в диалоге № ${rows[0].dialog.id}`,rows.map((row)=>`${row.message.createdAt.toISOString()}\n${row.message.text}`).join("\n\n"));if(mail.delivered)result.emailsDelivered=Number(result.emailsDelivered)+1;}
    await db.update(messages).set({notifSent:true,notifSentAt:now}).where(and(inArray(messages.id,rows.map((row)=>row.message.id)),eq(messages.notifSent,false)));
  }
  result.dialogNotifications=groups.size;

  const searches=await db.select().from(savedSearches).where(eq(savedSearches.isActive,true));
  let matches=0;
  for(const search of searches){
    const originalFilters=search.filters as SearchFilters,events:Record<string,NotifyEvent>={...(originalFilters.__notifyEvents??{})};let eventsChanged=false;
    const fresh=await db.select().from(listings).where(and(eq(listings.status,"active"),eq(listings.categoryId,search.categoryId),gt(listings.createdAt,search.lastNotifiedAt)));
    const matched=fresh.filter((listing)=>matchesFilters(listing,originalFilters as CatalogFilters));matches+=matched.length;
    const [owner]=await db.select().from(users).where(eq(users.id,search.userId)).limit(1);
    const paid=Boolean(search.paidUntil&&search.paidUntil>now),to=search.notifyEmailOverride??(owner?.emailVerified?owner.email:null);
    const deliver=async(listingId:number,subject:string,slug?:string|null)=>{if(!to)return false;const rate=await hitRateLimit(`u:${search.userId}`,"filter_notify",minskDayStart());if(!rate.allowed)return false;const mail=await sendMail(to,subject,`Объявление: ${process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000"}/listing/${slug??listingId}`);if(mail.delivered)result.emailsDelivered=Number(result.emailsDelivered)+1;return mail.delivered;};
    if(matched.length){
      const updated=await db.update(savedSearches).set({unreadCount:search.unreadCount+matched.length,lastNotifiedAt:now}).where(and(eq(savedSearches.id,search.id),eq(savedSearches.lastNotifiedAt,search.lastNotifiedAt))).returning({id:savedSearches.id});
      if(updated.length&&search.notifyPush)await sendPushToUser(search.userId,"Новые совпадения по фильтру",matched.map((item)=>item.title).join(", ").slice(0,180),"/cabinet?tab=alerts");
      if(updated.length&&search.notifyEmail&&paid)for(const listing of matched){if(!events[listing.id]&&await deliver(listing.id,`Новое объявление: ${listing.title}`,listing.slug)){events[listing.id]={first:now.toISOString()};eventsChanged=true;}}
    }else await db.update(savedSearches).set({lastNotifiedAt:now}).where(and(eq(savedSearches.id,search.id),eq(savedSearches.lastNotifiedAt,search.lastNotifiedAt)));
    if(search.notifyEmail&&paid){
      const [firstReminder,secondReminder]=String(config.filter_notify_reminder_hours).split(",").map(Number);
      for(const [id,event] of Object.entries(events)){
        const [listing]=await db.select({id:listings.id,title:listings.title,status:listings.status,slug:listings.slug}).from(listings).where(eq(listings.id,Number(id))).limit(1);
        if(!listing||listing.status!=="active")continue;
        if(!event.second&&now.getTime()-new Date(event.first).getTime()>=firstReminder*3600000){if(await deliver(listing.id,`Напоминание: ${listing.title}`,listing.slug)){event.second=now.toISOString();eventsChanged=true;}}
        else if(event.second&&!event.third&&now.getTime()-new Date(event.second).getTime()>=secondReminder*3600000){if(await deliver(listing.id,`Последнее напоминание: ${listing.title}`,listing.slug)){event.third=now.toISOString();eventsChanged=true;}}
      }
    }
    if(eventsChanged){const nextFilters={...originalFilters,__notifyEvents:events};await db.update(savedSearches).set({filters:nextFilters}).where(eq(savedSearches.id,search.id));}
  }
  result.savedSearchMatches=matches;

  const expired=await db.update(listings).set({status:"expired",expiredAt:now}).where(and(eq(listings.status,"active"),lt(listings.expiresAt,now))).returning({id:listings.id});
  await db.update(listings).set({isFeatured:false}).where(and(eq(listings.isFeatured,true),eq(listings.status,"active"),lt(listings.featuredUntil,now)));
  await db.update(rateLimits).set({count:0}).where(lt(rateLimits.windowStart,new Date(now.getTime()-172800000)));
  const unpaidBefore=new Date(now.getTime()-Number(config.pending_payment_ttl_days)*86400000);
  const removed=await db.update(listings).set({status:"removed",removedReason:"Не оплачено в срок",removedAt:now}).where(and(eq(listings.status,"pending_payment"),lt(listings.pendingPaymentFrom,unpaidBefore))).returning({id:listings.id,userId:listings.userId,title:listings.title});
  for(const item of removed.slice(0,50)){const [owner]=await db.select().from(users).where(eq(users.id,item.userId)).limit(1);if(owner)void sendMail(owner.email,"Объявление снято: не оплачено в срок",item.title);}
  result.expired=expired.length;result.unpaidRemoved=removed.length;

  const lastAggregates=config.last_run_seo_aggregates?new Date(config.last_run_seo_aggregates):new Date(0);
  if(now.getTime()-lastAggregates.getTime()>=86400000){
    await recalculateMarketStats();
    const pages=await db.select().from(seoPages).where(lt(seoPages.updatedAt,new Date(now.getTime()-86400000)));
    const counts:number[]=[];
    for(const page of pages){const candidates=await db.select().from(listings).where(and(eq(listings.status,"active"),eq(listings.categoryId,page.categoryId))),matching=candidates.filter((item)=>matchesFilters(item,page.filters as CatalogFilters)),prices=matching.map((item)=>Number(item.priceByn)).filter(Number.isFinite);counts.push(matching.length);await db.update(seoPages).set({count:matching.length,avgPrice:prices.length?String(prices.reduce((a,b)=>a+b,0)/prices.length):null,medianPrice:median(prices)?.toString()??null,updatedAt:now}).where(eq(seoPages.id,page.id));}
    const max=Math.max(...counts,1);for(const page of pages){const current=await db.select({count:seoPages.count}).from(seoPages).where(eq(seoPages.id,page.id));await db.update(seoPages).set({priority:String((current[0]?.count??0)/max)}).where(eq(seoPages.id,page.id));}
    await setSetting("last_run_seo_aggregates",now.toISOString());result.aggregates=true;
  }
  await setSetting("last_cron_tick",now.toISOString());return result;
}
export async function GET(request:Request){return POST(request);}
export async function POST(request:Request){const token=process.env.CRON_TOKEN;if(!token||request.headers.get("x-cron-token")!==token)return apiError("Неверный cron-токен",401);try{return apiOk({ok:true,...await runTick()});}catch(error){return apiError(error,500);}}
