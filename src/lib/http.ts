import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiError } from "@/lib/ai";

export function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}

export function errorResponse(error: unknown) {
  if (error instanceof AiError) return fail(error.message, 503);
  if (error instanceof ZodError) return fail(error.issues[0]?.message || "Please check the form.");
  if (error instanceof SyntaxError) return fail("Invalid request.");
  console.error(error);
  return fail("Something went wrong on the server. Check that the database is running, then try again.", 500);
}
