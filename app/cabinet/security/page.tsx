import { redirect } from "next/navigation";
import SecurityForm from "@/components/SecurityForm";
import { getCurrentUser } from "@/lib/auth";
export const dynamic="force-dynamic";export default async function SecurityPage(){const user=await getCurrentUser();if(!user)redirect("/auth");return<main><div className="container form-shell" style={{paddingTop:60}}><span className="eyebrow muted">Безопасность аккаунта</span><h1 className="page-title" style={{fontSize:48,margin:"12px 0 25px"}}>{user.mustChangePassword?"Смените временный пароль":"Смена пароля"}</h1>{user.mustChangePassword&&<div className="notice">Это обязательный первый шаг для администратора. Разделы управления станут доступны после смены пароля.</div>}<div className="form-card"><SecurityForm/></div></div></main>}
