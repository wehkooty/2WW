import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { attrsSchema, categories, cities, dictionaries, listingPhotos, listings, ratings, users, type AttrSchema, type Category, type City, type Dictionary, type Listing, type User } from "@/db/schema";
import { SEED_CATEGORIES, SEED_CITIES } from "@/db/seed-data";
import type { CatalogFilters } from "./filters";
import { matchesFilters } from "./filters";

export type ListingView = Listing & { city:City; category:Category; seller:Pick<User,"id"|"name"|"isVerified"|"email"|"createdAt">; photo:string|null };
export type Taxonomy = { categories:Category[];cities:City[];dictionaries:Dictionary[];fallback:boolean };
const imageJoin = and(eq(listingPhotos.listingId,listings.id),eq(listingPhotos.isDeleted,false),eq(listingPhotos.isMain,true));
const listingSelection = { listing:listings,city:cities,category:categories,seller:{id:users.id,name:users.name,isVerified:users.isVerified,email:users.email,createdAt:users.createdAt},photo:listingPhotos.url };

function fallbackTaxonomy():Taxonomy {
  let id=1; const cats:Category[]=[];
  for (const [ri,root] of SEED_CATEGORIES.entries()) { const parentId=id++; cats.push({id:parentId,parentId:null,slug:root.slug,name:root.name,icon:root.icon,sortOrder:ri,isActive:true,priceGroup:null,freeActiveLimit:null}); for (const [ci,ch] of root.children.entries()) cats.push({id:id++,parentId,slug:ch.slug,name:ch.name,icon:null,sortOrder:ci,isActive:true,priceGroup:ch.group,freeActiveLimit:ch.limit??null}); }
  return {categories:cats,cities:SEED_CITIES.map((city,id)=>({id:id+1,name:city.name,region:city.region,slug:city.name.toLowerCase().replace(/\s/g,"-"),lat:String(city.lat),lng:String(city.lng),sortOrder:id})),dictionaries:[],fallback:true};
}
export async function getTaxonomy():Promise<Taxonomy> {
  try { const [cats,towns,dicts]=await Promise.all([db.select().from(categories).where(eq(categories.isActive,true)),db.select().from(cities),db.select().from(dictionaries).where(eq(dictionaries.isActive,true))]); if (!cats.length||!towns.length) return fallbackTaxonomy(); return {categories:cats,cities:towns,dictionaries:dicts,fallback:false}; } catch (error) { console.error("taxonomy_fallback",error); return fallbackTaxonomy(); }
}
function mapListing(row:{listing:Listing;city:City;category:Category;seller:ListingView["seller"];photo:string|null}):ListingView { return {...row.listing,city:row.city,category:row.category,seller:row.seller,photo:row.photo}; }
export function sortListings(items:ListingView[],sort?:string) {
  const now=Date.now();
  return items.sort((a,b)=>{
    const ab=a.boostedUntil&&a.boostedUntil.getTime()>=now?1:0, bb=b.boostedUntil&&b.boostedUntil.getTime()>=now?1:0;
    if (ab!==bb) return bb-ab;
    if (ab&&bb&&a.boostedUntil&&b.boostedUntil) { const boost=b.boostedUntil.getTime()-a.boostedUntil.getTime(); if (boost) return boost; }
    if (sort==="price_asc"||sort==="price_desc") { const ap=a.priceByn==null?null:Number(a.priceByn),bp=b.priceByn==null?null:Number(b.priceByn); if(ap==null&&bp!=null)return 1;if(ap!=null&&bp==null)return -1;if(ap!=null&&bp!=null&&ap!==bp)return sort==="price_asc"?ap-bp:bp-ap; }
    if (sort==="new") return b.refreshedAt.getTime()-a.refreshedAt.getTime();
    return b.createdAt.getTime()-a.createdAt.getTime();
  });
}
export async function getListings(options:{categoryIds?:number[];userId?:number;status?:Listing["status"];filters?:CatalogFilters;limit?:number}={}) {
  const conditions=[]; if(options.status)conditions.push(eq(listings.status,options.status)); if(options.userId)conditions.push(eq(listings.userId,options.userId));
  const base=db.select(listingSelection).from(listings).leftJoin(cities,eq(listings.cityId,cities.id)).leftJoin(categories,eq(listings.categoryId,categories.id)).leftJoin(users,eq(listings.userId,users.id)).leftJoin(listingPhotos,imageJoin);
  const rows=conditions.length?await base.where(and(...conditions)).orderBy(desc(listings.createdAt)):await base.where(eq(listings.status,"active")).orderBy(desc(listings.createdAt));
  let items=rows.filter((row)=>row.city&&row.category&&row.seller).map((row)=>mapListing(row as {listing:Listing;city:City;category:Category;seller:ListingView["seller"];photo:string|null}));
  if(options.categoryIds)items=items.filter((item)=>options.categoryIds?.includes(item.categoryId));
  const filters = options.filters;
  if(filters) items=items.filter((item)=>matchesFilters(item,filters));
  return sortListings(items,filters?.sort).slice(0,options.limit??100);
}
export async function getListingBySlug(slug:string) {
  const rows=await db.select(listingSelection).from(listings).leftJoin(cities,eq(listings.cityId,cities.id)).leftJoin(categories,eq(listings.categoryId,categories.id)).leftJoin(users,eq(listings.userId,users.id)).leftJoin(listingPhotos,imageJoin).where(eq(listings.slug,slug)).limit(1);
  return rows[0]?mapListing(rows[0] as {listing:Listing;city:City;category:Category;seller:ListingView["seller"];photo:string|null}):null;
}
export async function getCategorySchema(categoryId:number):Promise<AttrSchema[]> { return db.select().from(attrsSchema).where(eq(attrsSchema.categoryId,categoryId)).orderBy(attrsSchema.sortOrder); }
export async function getSellerRating(userId:number) { const rows=await db.select({value:ratings.rating,createdAt:ratings.createdAt}).from(ratings).where(and(eq(ratings.targetUserId,userId),eq(ratings.isDeleted,false))); return {count:rows.length,average:rows.length?rows.reduce((sum,row)=>sum+row.value,0)/rows.length:0}; }
export async function getSimilar(listing:ListingView) { const candidates=await getListings({categoryIds:[listing.categoryId],limit:50}); return candidates.filter((item)=>item.id!==listing.id).map((item)=>{let score=0;for(const [key,value] of Object.entries(listing.attrs)){const other=item.attrs[key];if(typeof value==="number"&&typeof other==="number"&&other>=value*.8&&other<=value*1.2)score++;else if(value===other)score+=2;}if(item.cityId===listing.cityId)score+=2;return{item,score};}).sort((a,b)=>b.score-a.score).slice(0,3).map(({item})=>item); }
export async function getAllPhotos(listingId:number) { return db.select().from(listingPhotos).where(and(eq(listingPhotos.listingId,listingId),eq(listingPhotos.isDeleted,false))).orderBy(listingPhotos.sortOrder); }
export async function getActiveCategoriesWithListings() { return db.select().from(categories).where(and(eq(categories.isActive,true),isNotNull(categories.parentId))); }
