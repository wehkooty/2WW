import ResetPasswordForm from "@/components/ResetPasswordForm";
export const metadata={title:"Новый пароль",robots:{index:false}};export default async function ResetPage({searchParams}:{searchParams:Promise<{token?:string}>}){const {token=""}=await searchParams;return<main className="auth-form-wrap" style={{minHeight:"70svh"}}><ResetPasswordForm token={token}/></main>}
