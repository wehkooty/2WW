"use client";
import { useEffect } from "react";
export default function RegisterSW(){useEffect(()=>{if(process.env.NODE_ENV==="production"&&"serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch((error)=>console.error("sw_register",error));},[]);return null;}
