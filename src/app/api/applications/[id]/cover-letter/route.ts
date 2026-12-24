import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { askText } from "@/lib/ai";
import { errorResponse } from "@/lib/http";
export async function POST(_req:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
  const {id}=await params;const app=await prisma.application.findFirst({where:{id,userId:user.id},include:{job:true}});
  const profile=await prisma.profile.findUnique({where:{userId:user.id}});
  if(!app||!profile)return NextResponse.json({error:"Application or resume profile not found."},{status:404});
  const letter=await askText("Write a concise, professional cover letter. Use only facts in the resume. Never invent employers, dates, metrics, skills or achievements. If a requirement is not evidenced, do not claim it. Return only the letter.",
   `CANDIDATE RESUME:\n${profile.resumeText.slice(0,16000)}\n\nJOB TITLE: ${app.job.title}\nCOMPANY: ${app.job.company}\nJOB DESCRIPTION:\n${app.job.description.slice(0,12000)}\n\nWrite a tailored cover letter.`);
  await prisma.application.update({where:{id},data:{coverLetter:letter}});
  return NextResponse.json({coverLetter:letter});
 }catch(e){return errorResponse(e);}
}
