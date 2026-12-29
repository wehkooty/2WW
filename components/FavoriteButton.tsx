"use client";
import { Heart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
export default function FavoriteButton({listingId,initial=false}:{listingId:number;initial?:boolean}){const [active,setActive]=useState(initial),[busy,setBusy]=useState(false),router=useRouter();return<button className={`favorite-btn ${active?"active":""}`} aria-label={active?"Убрать из избранного":"В избранное"} disabled={busy} onClick={async(e)=>{e.preventDefault();setBusy(true);const response=await fetch("/api/favorites",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({listingId})});if(response.status===400){const data=await response.json();if(data.error?.includes("вход")){router.push("/auth");return;}}if(response.ok){const data=await response.json();setActive(data.active);}setBusy(false);}}><Heart size={17}/></button>}
