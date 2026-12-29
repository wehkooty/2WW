import { apiOk } from "@/lib/api";
import { getSession } from "@/lib/auth";
export async function POST(){const session=await getSession();session.destroy();await session.save();return apiOk({ok:true});}
