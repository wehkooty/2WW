import { apiOk } from "@/lib/api";
export async function GET(){return apiOk({publicKey:process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY??null,configured:Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY&&process.env.VAPID_PRIVATE_KEY)});}
