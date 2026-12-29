"use client";
import dynamic from "next/dynamic";
import type { MapItem } from "./ListMap";
const ListMap=dynamic(()=>import("./ListMap"),{ssr:false,loading:()=> <div className="map-empty">Загружаем карту…</div>});
export default function DetailMap({items}:{items:MapItem[]}){return<ListMap items={items}/>;}
