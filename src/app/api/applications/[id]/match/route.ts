import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { askJson } from "@/lib/ai";
import { errorResponse } from "@/lib/http";
export async function POST(_req:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
  const {id}=await params;
  const app=await prisma.application.findFirst({where:{id,userId:user.id},include:{job:true}});
  const profile=await prisma.profile.findUnique({where:{userId:user.id}});
  if(!app)return NextResponse.json({error:"Application not found."},{status:404});
  if(!profile)return NextResponse.json({error:"Upload your CV before running a match analysis."},{status:400});
  const result=await askJson<{score:number;reasons:string[];skillGaps:string[];recommendation:string}>(
   "You are a careful job-fit evaluator. Score only evidence in the resume against requirements in the job description. Do not reward skills not shown. Return JSON: score integer 0-100, reasons array, skillGaps array, recommendation string. This is an estimate, not a hiring prediction.",
   `RESUME:\n${profile.resumeText.slice(0,18000)}\n\nJOB:\n${app.job.description.slice(0,18000)}`
  );
  const score=Math.max(0,Math.min(100,Math.round(result.score)));
  const updated=await prisma.application.update({where:{id},data:{matchScore:score,matchReasons:result.reasons||[],skillGaps:result.skillGaps||[]}});
  return NextResponse.json({application:updated,analysis:{...result,score}});
 }catch(e){return errorResponse(e);}
}
