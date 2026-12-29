"use client";
import { useState } from "react";
export default function EmailVerifyButton(){const [message,setMessage]=useState("");return<div style={{marginBottom:15}}><button className="btn btn-light btn-small" onClick={async()=>{const response=await fetch("/api/auth/request-verify",{method:"POST"}),data=await response.json();setMessage(data.message??data.error)}}>Отправить ссылку подтверждения</button>{message&&<div className="notice" style={{marginTop:10,marginBottom:0}}>{message}</div>}</div>}
