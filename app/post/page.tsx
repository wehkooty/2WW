import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { attrsSchema } from "@/db/schema";
import Footer from "@/components/Footer";
import PostForm from "@/components/PostForm";
import { getCurrentUser } from "@/lib/auth";
import { getTaxonomy } from "@/lib/data";
export const dynamic="force-dynamic";export const metadata:Metadata={title:"Подать объявление",robots:{index:false}};
export default async function PostPage(){const user=await getCurrentUser();if(!user)redirect("/auth?next=/post");const [{categories,cities,dictionaries},schemas]=await Promise.all([getTaxonomy(),db.select().from(attrsSchema)]);const defaultCity=cities.find((c)=>c.name==="Брест")??cities[0];return<main><div className="container page-head"><span className="eyebrow muted">Новое объявление</span><h1 className="page-title">Расскажите,<br/>что предлагаете</h1><p className="section-subtitle">Четыре понятных шага. Черновые данные остаются в форме до отправки, а списки всегда берутся из актуальных справочников.</p></div><div className="container form-shell"><PostForm categories={categories} cities={cities} dictionaries={dictionaries} schemas={schemas} defaultCityId={defaultCity.id}/></div><Footer/></main>}
