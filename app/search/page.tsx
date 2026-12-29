import type { Metadata } from "next";
import { Search } from "lucide-react";
import { db } from "@/db";
import { searchLogs } from "@/db/schema";
import CatalogFilters from "@/components/CatalogFilters";
import CatalogView from "@/components/CatalogView";
import Footer from "@/components/Footer";
import { getListings,getTaxonomy } from "@/lib/data";
import { parseFilters } from "@/lib/filters";
export const dynamic="force-dynamic";export const metadata:Metadata={title:"Поиск объявлений",robots:{index:false,follow:true}};
export default async function SearchPage({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){const search=await searchParams,filters=parseFilters(search),{cities,dictionaries}=await getTaxonomy(),items=await getListings({filters,limit:80});if(filters.q)void db.insert(searchLogs).values({query:filters.q,filters:filters as unknown as Record<string,unknown>,categoryId:null}).catch((error)=>console.error("search_log",error));const values=Object.fromEntries(Object.entries(search).filter((entry):entry is [string,string]=>typeof entry[1]==="string"));return<main><div className="container page-head"><span className="eyebrow muted">Поиск по всей Беларуси</span><h1 className="page-title">{filters.q?`«${filters.q}»`:"Все объявления"}<small>{items.length} результатов</small></h1><form action="/search" style={{display:"flex",gap:8,maxWidth:700,marginTop:25}}><div className="search-field" style={{background:"white",border:"1px solid var(--line)",borderRadius:10,flex:1}}><Search size={17}/><input name="q" defaultValue={filters.q} placeholder="Название, марка или описание"/></div><button className="btn btn-dark">Найти</button></form></div><div className="container catalog-layout"><aside><CatalogFilters schema={[]} dictionaries={dictionaries} cities={cities} values={values} action="/search"/></aside><section><CatalogView items={items} filters={filters as unknown as Record<string,unknown>}/></section></div><Footer/></main>}
