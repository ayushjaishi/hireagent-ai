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
  const tailored=await askText("You are a resume editor. Tailor the resume to the job while preserving truth. Do not add skills, employers, dates, projects, certifications, numbers or achievements not explicitly present in the source resume. Reorder and clarify existing information only. Return clean plain-text resume content.",
   `SOURCE RESUME:\n${profile.resumeText.slice(0,18000)}\n\nTARGET ROLE: ${app.job.title} at ${app.job.company}\nJOB DESCRIPTION:\n${app.job.description.slice(0,10000)}\n\nCreate a tailored version using only source facts.`);
  await prisma.application.update({where:{id},data:{tailoredResume:tailored}});
  return NextResponse.json({tailoredResume:tailored});
 }catch(e){return errorResponse(e);}
}
