import type { Listing } from "@/db/schema";

export type CatalogFilters = { q?:string; city_id?:string; price_from?:string; price_to?:string; has_photo?:string; deal_type?:string; sort?:string; attrs?:Record<string,string>; rooms?:string; area?:string; car_brand?:string };
export function parseFilters(search: Record<string,string|string[]|undefined>): CatalogFilters {
  const attrs:Record<string,string> = {};
  for (const [key,value] of Object.entries(search)) if (key.startsWith("attr_") && typeof value === "string" && value) attrs[key.slice(5)] = value;
  const get = (key:string) => typeof search[key] === "string" ? search[key] as string : undefined;
  return { q:get("q"),city_id:get("city_id"),price_from:get("price_from"),price_to:get("price_to"),has_photo:get("has_photo"),deal_type:get("deal_type"),sort:get("sort"),rooms:get("rooms"),area:get("area"),car_brand:get("car_brand"),attrs };
}
export function matchesFilters(listing: Pick<Listing,"categoryId"|"cityId"|"priceByn"|"photosCount"|"attrs"|"dealType"|"rooms"|"area"|"carBrand"|"title"|"description">, filters: CatalogFilters & {categoryId?:number}) {
  if (filters.categoryId && listing.categoryId !== filters.categoryId) return false;
  if (filters.city_id && listing.cityId !== Number(filters.city_id)) return false;
  const price = listing.priceByn == null ? null : Number(listing.priceByn);
  if (filters.price_from && (price == null || price < Number(filters.price_from))) return false;
  if (filters.price_to && (price == null || price > Number(filters.price_to))) return false;
  if (filters.has_photo === "1" && listing.photosCount < 1) return false;
  if (filters.deal_type && listing.dealType !== filters.deal_type) return false;
  if (filters.q) { const query = filters.q.toLocaleLowerCase("ru"); if (!`${listing.title} ${listing.description}`.toLocaleLowerCase("ru").includes(query)) return false; }
  for (const [key,raw] of Object.entries(filters.attrs ?? {})) {
    if (!raw) continue;
    const columnValue = key === "deal_type" ? listing.dealType : key === "rooms" ? listing.rooms : key === "area" ? listing.area : key === "car_brand" ? listing.carBrand : undefined;
    const value = columnValue ?? listing.attrs[key];
    if (key.endsWith("_from")) { if (value == null || Number(value) < Number(raw)) return false; }
    else if (key === "salary_to") { if (value == null || Number(value) < Number(raw)) return false; }
    else if (String(value) !== raw) return false;
  }
  return true;
}
export function median(values:number[]) { if (!values.length) return null; const sorted=[...values].sort((a,b)=>a-b); const middle=Math.floor(sorted.length/2); return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2; }
export function formatPrice(value:string|number|null|undefined,currency="BYN") { if (value == null) return "Договорная"; const formatted=new Intl.NumberFormat("ru-BY",{maximumFractionDigits:0}).format(Number(value)); return currency === "BYN" ? `${formatted} р.` : `${formatted} ${currency}`; }
export function filterSlug(filters:Record<string,unknown>,dictionaryLabels:Record<string,string>={}) {
  const values:{key:string;value:string}[]=[];
  for(const key of Object.keys(filters).sort()){
    if(key==="q"||key==="sort")continue;
    const raw=filters[key];
    if(raw&&typeof raw==="object"&&!Array.isArray(raw)){
      for(const nested of Object.keys(raw as object).sort()){const value=(raw as Record<string,unknown>)[nested];if(value!=null&&value!=="")values.push({key:nested,value:String(value)});}
    }else if(raw!=null&&raw!=="")values.push({key,value:String(raw)});
  }
  return values.map(({key,value})=>dictionaryLabels[`${key}:${value}`]??value).join("-").toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[а-я]/g,(ch)=>({а:"a",б:"b",в:"v",г:"g",д:"d",е:"e",ж:"zh",з:"z",и:"i",й:"y",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"h",ц:"c",ч:"ch",ш:"sh",щ:"sch",ъ:"",ы:"y",ь:"",э:"e",ю:"yu",я:"ya"} as Record<string,string>)[ch]??ch).replace(/[^a-z0-9.]+/g,"-").replace(/^-|-$/g,"");
}
