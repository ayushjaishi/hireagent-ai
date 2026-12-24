import OpenAI from "openai";

/** An AI problem with a message that is safe and useful to show to the user. */
export class AiError extends Error {}

function client() {
  if (!process.env.OPENAI_API_KEY) throw new AiError("AI is not set up yet. Add OPENAI_API_KEY to your .env file and restart the app.");
  // OPENAI_BASE_URL lets you use any OpenAI-compatible provider (for example Google Gemini).
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY, baseURL: process.env.OPENAI_BASE_URL || undefined });
}

function friendly(error: unknown): AiError {
  if (error instanceof AiError) return error;
  console.error("AI request failed:", error);
  if (error instanceof OpenAI.APIConnectionError) return new AiError("Could not reach the AI service. Check your internet connection and try again.");
  if (error instanceof OpenAI.APIError) {
    if (error.status === 429 && /credit|quota|billing/i.test(`${error.code} ${error.message}`))
      return new AiError("AI features are unavailable: your AI account has no credits or quota left. Check your provider's billing page, then try again.");
    if (error.status === 429) return new AiError("The AI service is busy or your rate limit was reached. Wait a minute and try again.");
    if (error.status === 401 || error.status === 403) return new AiError("The AI service rejected your API key. Check OPENAI_API_KEY in your .env file.");
    if (error.status === 404) return new AiError("The AI model was not found. Check OPENAI_MODEL in your .env file.");
    return new AiError("The AI service returned an error. Please try again shortly.");
  }
  return new AiError("The AI response could not be read. Please try again.");
}

async function complete(system: string, prompt: string, json: boolean): Promise<string> {
  const response = await client().chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: json ? 0.2 : 0.4,
    ...(json ? { response_format: { type: "json_object" as const } } : {}),
    messages: [{ role: "system", content: system }, { role: "user", content: prompt }]
  });
  const content = response.choices[0]?.message?.content;
  if (!content) throw new AiError("The AI service returned an empty response. Please try again.");
  return content;
}

export async function askJson<T>(system: string, prompt: string): Promise<T> {
  try {
    const content = await complete(system, prompt, true);
    return JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/g, "")) as T;
  } catch (error) { throw friendly(error); }
}

export async function askText(system: string, prompt: string): Promise<string> {
  try { return await complete(system, prompt, false); }
  catch (error) { throw friendly(error); }
}
