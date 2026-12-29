"use client";
import { useEffect } from "react";
export default function ViewTracker({id}:{id:number}){useEffect(()=>{void fetch(`/api/listings/${id}/view`,{method:"POST"}).catch((error)=>console.error("view_count",error));},[id]);return null;}
