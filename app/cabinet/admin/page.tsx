import { notFound,redirect } from "next/navigation";
import AdminDashboard from "@/components/AdminDashboard";
import { getCurrentUser } from "@/lib/auth";
export const dynamic="force-dynamic";export default async function CabinetAdminPage({searchParams}:{searchParams:Promise<{tab?:string;q?:string}>}){const user=await getCurrentUser();if(!user)redirect("/auth");if(user.role==="super_admin")notFound();if(user.role!=="admin"&&user.role!=="moderator")notFound();if(user.mustChangePassword)redirect("/cabinet/security");return<AdminDashboard admin={user} query={await searchParams} basePath="/cabinet/admin"/>}
