import { NextRequest,NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/http";
export async function GET(){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
 const applications=await prisma.application.findMany({where:{userId:user.id},include:{job:true},orderBy:{updatedAt:"desc"}});
 return NextResponse.json({applications});
}
export async function POST(req:NextRequest){
 try{
  const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});
  const {jobId}=await req.json();
  const job=await prisma.job.findFirst({where:{id:jobId,userId:user.id}});
  if(!job)return NextResponse.json({error:"Job not found."},{status:404});
  const application=await prisma.application.upsert({where:{userId_jobId:{userId:user.id,jobId}},create:{userId:user.id,jobId},update:{},include:{job:true}});
  return NextResponse.json({application});
 }catch(e){return errorResponse(e);}
}
