import { notFound,redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { getCurrentUser } from "@/lib/auth";
export const dynamic="force-dynamic";export default async function AdminPage({searchParams}:{searchParams:Promise<{tab?:string;q?:string}>}){const user=await getCurrentUser();if(!user)notFound();if(user.role==="admin"||user.role==="moderator")redirect("/cabinet/admin");if(user.role!=="super_admin")notFound();if(user.mustChangePassword)redirect("/cabinet/security");return<AdminDashboard admin={user} query={await searchParams}/>}
