import { NextResponse } from "next/server";
export function apiError(error:unknown,status=400) { const message=error instanceof Error?error.message:"Неизвестная ошибка"; if(status>=500)console.error("api_error",error); return NextResponse.json({error:message},{status}); }
export function apiOk<T extends Record<string,unknown>>(data:T,status=200) { return NextResponse.json(data,{status}); }
