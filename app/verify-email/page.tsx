"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect,useState,Suspense } from "react";
function Verify(){const token=useSearchParams().get("token"),[message,setMessage]=useState("Проверяем ссылку…");useEffect(()=>{void fetch("/api/auth/verify-email",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({token})}).then(async(r)=>{const data=await r.json();setMessage(r.ok?"Email подтверждён. Теперь вам доступен чат.":data.error)}).catch(()=>setMessage("Ошибка соединения"))},[token]);return<main className="container" style={{padding:"100px 0",textAlign:"center"}}><h1 className="page-title" style={{fontSize:45}}>{message}</h1><Link href="/cabinet" className="btn btn-dark" style={{marginTop:25}}>В кабинет</Link></main>}export default function Page(){return<Suspense><Verify/></Suspense>}
