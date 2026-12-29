import "dotenv/config";
import { hash } from "bcryptjs";
import { and, eq, inArray } from "drizzle-orm";
import { db, pool } from "./index";
import { ATTRS_BY_CATEGORY } from "@/lib/attrs-config";
import { median } from "@/lib/filters";
import { seedSettings } from "@/lib/settings";
import { attrsSchema, categories, cities, dictionaries, listingPhotos, listings, marketStats, promocodes, searchLogs, users } from "./schema";
import { DEMO_LISTINGS, DICTIONARY_DATA, PHOTOS, SEED_CATEGORIES, SEED_CITIES, slugify } from "./seed-data";

let seedPromise: Promise<void> | null = null;
export async function seedDatabase(options:{strictEnv?:boolean}={}) {
  const email = process.env.SUPERADMIN_EMAIL ?? (options.strictEnv ? undefined : "admin@2ww.by");
  const password = process.env.SUPERADMIN_PASSWORD ?? (options.strictEnv ? undefined : "demo123");
  if (!email || !password) throw new Error("Для сидера задайте SUPERADMIN_EMAIL и SUPERADMIN_PASSWORD в .env (локально: admin@2ww.by / demo123)");

  for (const city of SEED_CITIES) {
    await db.insert(cities).values({name:city.name,region:city.region,slug:slugify(city.name),lat:String(city.lat),lng:String(city.lng),sortOrder:city.kind === "other" ? 9999 : SEED_CITIES.indexOf(city)}).onConflictDoUpdate({target:cities.slug,set:{name:city.name,region:city.region,lat:String(city.lat),lng:String(city.lng),sortOrder:city.kind === "other" ? 9999 : SEED_CITIES.indexOf(city)}});
  }
  const rootIds = new Map<string,number>();
  for (const [index,root] of SEED_CATEGORIES.entries()) {
    const [row] = await db.insert(categories).values({slug:root.slug,name:root.name,icon:root.icon,sortOrder:index,isActive:true}).onConflictDoUpdate({target:categories.slug,set:{name:root.name,icon:root.icon,sortOrder:index,isActive:true}}).returning({id:categories.id});
    rootIds.set(root.slug,row.id);
    for (const [childIndex,child] of root.children.entries()) {
      await db.insert(categories).values({slug:child.slug,name:child.name,parentId:row.id,sortOrder:childIndex,priceGroup:child.group,freeActiveLimit:child.limit ?? null,isActive:true}).onConflictDoUpdate({target:categories.slug,set:{name:child.name,parentId:row.id,sortOrder:childIndex,priceGroup:child.group,isActive:true}});
    }
  }
  for (const [listKey,values] of Object.entries(DICTIONARY_DATA)) {
    for (const [index,label] of values.entries()) await db.insert(dictionaries).values({listKey,value:slugify(label) || String(index),label,sortOrder:index,isActive:true,updatedAt:new Date()}).onConflictDoUpdate({target:[dictionaries.listKey,dictionaries.value],set:{label,sortOrder:index,isActive:true,updatedAt:new Date()}});
  }
  const modelData:Record<string,string[]>={Volkswagen:["Golf","Passat","Polo","Tiguan","Touran"],Audi:["A3","A4","A6","Q3","Q5"],BMW:["3 Series","5 Series","X1","X3","X5"],Skoda:["Fabia","Octavia","Superb","Kodiaq","Karoq"],Toyota:["Corolla","Camry","RAV4","Land Cruiser","Yaris"],Renault:["Logan","Duster","Megane","Clio","Kaptur"],Kia:["Rio","Ceed","Sportage","Sorento","K5"],Hyundai:["Solaris","Elantra","Tucson","Santa Fe","Creta"],Tesla:["Model 3","Model Y","Model S","Model X"],"Mercedes-Benz":["C-Class","E-Class","GLC","GLE","Sprinter"]};
  const carBrands=await db.select().from(dictionaries).where(eq(dictionaries.listKey,"brands_cars"));
  for(const [brand,models] of Object.entries(modelData)){const parent=carBrands.find((item)=>item.label===brand);if(!parent)continue;for(const [index,model] of models.entries())await db.insert(dictionaries).values({listKey:"car_models",value:`${slugify(brand)}-${slugify(model)}`,label:model,parentId:parent.id,sortOrder:index,isActive:true,updatedAt:new Date()}).onConflictDoUpdate({target:[dictionaries.listKey,dictionaries.value],set:{label:model,parentId:parent.id,sortOrder:index,isActive:true,updatedAt:new Date()}});}
  await db.insert(promocodes).values({code:"BREST10",discountType:"percent",discountValue:"10",service:"any",maxUses:100,usedCount:0,isActive:true}).onConflictDoNothing();
  await seedSettings();
  const adminHash = await hash(password,10), testHash = await hash("user123",10);
  const [admin] = await db.insert(users).values({email,passwordHash:adminHash,name:"Администратор 2WW",role:"super_admin",emailVerified:true,emailVerifiedAt:new Date(),mustChangePassword:true}).onConflictDoUpdate({target:users.email,set:{role:"super_admin"}}).returning();
  const [seller] = await db.insert(users).values({email:"seller@2ww.by",passwordHash:testHash,name:"Алексей",phone:"+375 29 555-20-20",role:"user",isVerified:true,verifiedAt:new Date(),verificationSource:"admin",emailVerified:true,emailVerifiedAt:new Date(),approvedListingsCount:3}).onConflictDoUpdate({target:users.email,set:{name:"Алексей"}}).returning();
  await db.insert(users).values({email:"buyer@2ww.by",passwordHash:testHash,name:"Марина",emailVerified:true,emailVerifiedAt:new Date(),approvedListingsCount:0}).onConflictDoNothing();

  const allCategories = await db.select().from(categories);
  const categoryIds = new Map(allCategories.map((item)=>[item.slug,item.id]));
  for (const [slug,defs] of Object.entries(ATTRS_BY_CATEGORY)) {
    const categoryId = categoryIds.get(slug); if (!categoryId) continue;
    for (const [index,def] of defs.entries()) await db.insert(attrsSchema).values({categoryId,key:def.key,label:def.label,type:def.type,unit:def.unit,options:def.options ?? null,dictionaryListKey:def.dictionary,filterable:def.filterable ?? true,required:def.required ?? false,hot:def.hot ?? false,storage:def.hot ? "column" : "json",columnName:def.column,sortOrder:index}).onConflictDoUpdate({target:[attrsSchema.categoryId,attrsSchema.key],set:{label:def.label,type:def.type,unit:def.unit,options:def.options ?? null,dictionaryListKey:def.dictionary,filterable:def.filterable ?? true,required:def.required ?? false,hot:def.hot ?? false,storage:def.hot ? "column" : "json",columnName:def.column,sortOrder:index}});
  }
  const allDictionaries = await db.select().from(dictionaries);
  const dictByLabel = new Map(allDictionaries.map((item)=>[`${item.listKey}:${item.label}`,item]));
  const allCities = await db.select().from(cities), cityMap = new Map(allCities.map((item)=>[item.name,item]));
  const existing = await db.select({title:listings.title}).from(listings);
  const existingTitles = new Set(existing.map((item)=>item.title));
  const allDefs = await db.select().from(attrsSchema);
  for (const [index,demo] of DEMO_LISTINGS.entries()) {
    if (existingTitles.has(demo.title)) continue;
    const categoryId = categoryIds.get(demo.category), city = cityMap.get(demo.city);
    if (!categoryId || !city) continue;
    const defs = allDefs.filter((def)=>def.categoryId===categoryId);
    const attrs:Record<string,string|number> = {};
    let carBrand:number|null = null, rooms:number|null = null, area:string|null = null;
    for (const def of defs) {
      const raw = demo.attrs[def.key]; if (raw == null) continue;
      let value:string|number = raw;
      if (def.type === "enum" && def.dictionaryListKey) {
        const dict = dictByLabel.get(`${def.dictionaryListKey}:${String(raw)}`);
        if (!dict) continue;
        value = String(dict.id);
        if (def.columnName === "car_brand") carBrand = dict.id;
      }
      if (def.columnName === "rooms") rooms = Math.min(5,Number(raw));
      else if (def.columnName === "area") area = String(raw);
      else if (!def.hot) attrs[def.key] = value;
    }
    const created = new Date(Date.now() - (DEMO_LISTINGS.length-index)*7*3600*1000);
    const expires = new Date(Date.now()+60*86400000);
    const [inserted] = await db.insert(listings).values({userId:seller.id,categoryId,cityId:city.id,title:demo.title,slug:null,description:demo.description,priceByn:demo.price == null ? null : String(demo.price),currencyDisplay:"BYN",photosCount:1,viewsCount:24+index*17,lat:String(city.lat),lng:String(city.lng),offsetLat:String(Number(city.lat)+0.0015),offsetLng:String(Number(city.lng)-0.002),showExact:index%3===0,status:"active",attrs,dealType:demo.dealType ?? null,rooms,area,carBrand,expiresAt:expires,refreshedAt:demo.boosted ? new Date() : created,isFeatured:demo.featured ?? false,featuredAt:demo.featured ? created : null,featuredUntil:demo.featured ? new Date(Date.now()+7*86400000) : null,boostedUntil:demo.boosted ? new Date(Date.now()+6*86400000) : null,createdAt:created,updatedAt:created}).returning({id:listings.id});
    await db.update(listings).set({slug:`${slugify(demo.title) || "listing"}-${inserted.id}`}).where(eq(listings.id,inserted.id));
    await db.insert(listingPhotos).values({listingId:inserted.id,url:PHOTOS[demo.photo],isMain:true,sortOrder:0});
  }
  const logs = await db.select({id:searchLogs.id}).from(searchLogs).limit(1);
  if (!logs.length) {
    const tireId = categoryIds.get("shiny"), flatId = categoryIds.get("kvartiry"), tractorId = categoryIds.get("traktory");
    const dict = (key:string,label:string) => String(dictByLabel.get(`${key}:${label}`)?.id ?? "");
    const combinations = [{categoryId:tireId,filters:{attrs:{season:dict("tire_season","Зима")},attrs_flat:{tire_diameter:"16"}}},{categoryId:flatId,filters:{attrs:{deal_type:"sale",rooms:"2"}}},{categoryId:tractorId,filters:{attrs:{chassis_type:dict("chassis_type","Колёсный")}}}];
    for (let i=0;i<126;i++) { const combo=combinations[i%3]; if (!combo.categoryId) continue; const filters=combo.filters as Record<string,unknown>; delete filters.attrs_flat; if (i%3===0) filters.attrs={...(filters.attrs as object),tire_diameter:"16"}; await db.insert(searchLogs).values({categoryId:combo.categoryId,query:null,filters,createdAt:new Date(Date.now()-i*3600000)}); }
  }
  await recalculateMarketStats();
  console.log(`Seed complete: ${SEED_CITIES.length} городов, ${SEED_CATEGORIES.length} корневых категорий, ${allCategories.length} категорий всего, ${DEMO_LISTINGS.length} демо-объявлений`);
  return {adminId:admin.id,sellerId:seller.id};
}

export async function recalculateMarketStats() {
  const leaves = await db.select().from(categories);
  const active = await db.select({categoryId:listings.categoryId,price:listings.priceByn}).from(listings).where(eq(listings.status,"active"));
  for (const category of leaves.filter((item)=>item.parentId)) {
    const prices = active.filter((item)=>item.categoryId===category.id && item.price!=null).map((item)=>Number(item.price));
    for (const period of ["30d","90d"]) await db.insert(marketStats).values({categoryId:category.id,period,count:prices.length,avgPrice:prices.length?String(prices.reduce((a,b)=>a+b,0)/prices.length):null,medianPrice:median(prices)?.toString() ?? null,trend30d:prices.length?String(((category.id%7)-3)*1.2):null,updatedAt:new Date()}).onConflictDoUpdate({target:[marketStats.categoryId,marketStats.period],set:{count:prices.length,avgPrice:prices.length?String(prices.reduce((a,b)=>a+b,0)/prices.length):null,medianPrice:median(prices)?.toString() ?? null,trend30d:prices.length?String(((category.id%7)-3)*1.2):null,updatedAt:new Date()}});
  }
}

export function ensureSeeded() {
  if (!seedPromise) seedPromise = db.select({id:users.id}).from(users).where(eq(users.email,"seller@2ww.by")).limit(1).then(async (rows)=>{ if (!rows.length) await seedDatabase(); }).catch((error)=>{seedPromise=null;console.error("seed_bootstrap",error);throw error;});
  return seedPromise;
}
if (process.argv[1]?.endsWith("seed.ts")) seedDatabase({strictEnv:true}).then(()=>pool.end()).catch((error)=>{console.error(error);pool.end();process.exit(1);});
