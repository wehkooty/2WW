import { apiError,apiOk } from "@/lib/api";
import { verifyToken,markEmailVerified } from "@/lib/auth";
export async function POST(request:Request){try{const {token}=await request.json() as {token:string};const userId=verifyToken(token,"verify_email");if(!userId)return apiError("Ссылка недействительна или истекла");await markEmailVerified(userId);return apiOk({ok:true});}catch(error){return apiError(error);}}
