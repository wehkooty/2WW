import { apiError,apiOk } from "@/lib/api";
import { requireUser,signToken } from "@/lib/auth";
import { sendMail } from "@/lib/mailer";
export async function POST(){try{const user=await requireUser();if(user.emailVerified)return apiOk({message:"Email уже подтверждён"});const token=signToken(user.id,"verify_email"),url=`${process.env.NEXT_PUBLIC_SITE_URL??"http://localhost:3000"}/verify-email?token=${token}`;const result=await sendMail(user.email,"Подтвердите email на 2WW",`Перейдите по ссылке: ${url}`);return apiOk({message:result.delivered?"Ссылка отправлена на почту":"Почтовая доставка не настроена. Администратор может подключить MAIL_WEBHOOK_URL.",delivered:result.delivered});}catch(error){return apiError(error);}}
