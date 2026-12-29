"use client";
import L from "leaflet";
import { useEffect } from "react";
import { MapContainer,Marker,TileLayer,useMap,useMapEvents } from "react-leaflet";
const icon=L.divIcon({className:"",html:'<span style="display:block;width:25px;height:25px;border:7px solid white;border-radius:50%;background:#13201d;box-shadow:0 3px 12px #0005"></span>',iconSize:[25,25],iconAnchor:[12,12]});
function Events({onSelect}:{onSelect:(lat:number,lng:number)=>void}){useMapEvents({click(event){onSelect(event.latlng.lat,event.latlng.lng)}});return null}
function Center({lat,lng}:{lat:number;lng:number}){const map=useMap();useEffect(()=>{map.flyTo([lat,lng],Math.max(map.getZoom(),10),{duration:.5})},[lat,lng,map]);return null}
export default function MapPickerInner({lat,lng,onSelect}:{lat:number;lng:number;onSelect:(lat:number,lng:number)=>void}){return<div style={{height:330,borderRadius:12,overflow:"hidden"}}><MapContainer center={[lat,lng]} zoom={10} style={{height:"100%",width:"100%"}}><TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/><Center lat={lat} lng={lng}/><Events onSelect={onSelect}/><Marker position={[lat,lng]} icon={icon}/></MapContainer></div>}
