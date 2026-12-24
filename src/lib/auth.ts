import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value && process.env.NODE_ENV === "production") throw new Error("JWT_SECRET must be set in production.");
  return new TextEncoder().encode(value || "development-secret-change-this-before-deploying-123");
}

export async function createSession(userId: string) {
  const token = await new SignJWT({ userId }).setProtectedHeader({ alg: "HS256" })
    .setIssuedAt().setExpirationTime("7d").sign(secret());
  (await cookies()).set("hireagent_session", token, {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 7
  });
}

export async function destroySession() {
  (await cookies()).delete("hireagent_session");
}

export async function getCurrentUser() {
  const token = (await cookies()).get("hireagent_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.userId !== "string") return null;
    return await prisma.user.findUnique({ where: { id: payload.userId }, select: { id: true, name: true, email: true } });
  } catch { return null; }
}
