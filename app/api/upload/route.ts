import { mkdir,writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { apiError,apiOk } from "@/lib/api";
import { requireUser } from "@/lib/auth";
const types:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
export async function POST(request:Request){try{await requireUser();const form=await request.formData(),file=form.get("file");if(!(file instanceof File))return apiError("Файл не передан");if(!types[file.type])return apiError("Поддерживаются JPEG, PNG и WebP");if(file.size>5*1024*1024)return apiError("Максимальный размер файла — 5 МБ");const buffer=Buffer.from(await file.arrayBuffer()),dir=path.join(process.cwd(),"public","uploads");await mkdir(dir,{recursive:true});const name=`${randomUUID()}.${types[file.type]}`;await writeFile(path.join(dir,name),buffer);return apiOk({url:`/uploads/${name}`},201);}catch(error){return apiError(error);}}
