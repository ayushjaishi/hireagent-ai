import { NextRequest,NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
export async function POST(req:NextRequest){
  try{
    const {email,password}=await req.json();
    if(typeof email!=="string"||typeof password!=="string") return NextResponse.json({error:"Email and password are required."},{status:400});
    const user=await prisma.user.findUnique({where:{email:email.trim().toLowerCase()}});
    if(!user||!(await bcrypt.compare(password,user.passwordHash))) return NextResponse.json({error:"Invalid email or password."},{status:401});
    await createSession(user.id);
    return NextResponse.json({user:{id:user.id,name:user.name,email:user.email}});
  }catch(e){return errorResponse(e);}
}
