import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { AI_SYSTEM } from "./ai-tools";

export const aiReady = () => !!process.env.ANTHROPIC_API_KEY;
export const aiModel = () => process.env.ANTHROPIC_MODEL || "claude-opus-5-6";

export async function generate(prompt: string): Promise<{ text: string } | { error: string }> {
  if (!aiReady()) return { error: "AI isn't connected yet. Add ANTHROPIC_API_KEY in your hosting settings, or use Copy prompt." };
  const model = aiModel();
  try {
    const client = new Anthropic({ timeout: 90_000, maxRetries: 1 });
    const res = await client.beta.messages.create({
      model,
      max_tokens: 8000,
      output_config: { effort: "low" },
      system: AI_SYSTEM,
      messages: [{ role: "user", content: prompt }],
      // If a safety filter declines a request by mistake, Anthropic retries it on another model.
      ...(/opus|sonnet/.test(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    });
    if (res.stop_reason === "refusal") return { error: "The AI declined this request. Try rewording your notes." };
    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
    if (!text) return { error: "The AI returned nothing. Please try again." };
    return { text: res.stop_reason === "max_tokens" ? text + "\n\n[This draft was cut off. Try a shorter request.]" : text };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { error: "The ANTHROPIC_API_KEY was rejected. Check it in your hosting settings." };
    if (e instanceof Anthropic.RateLimitError) return { error: "The AI service is busy or you've hit your limit. Wait a minute and try again." };
    if (e instanceof Anthropic.APIConnectionError) return { error: "Couldn't reach the AI service. Please try again." };
    if (e instanceof Anthropic.APIError) return { error: `The AI service returned an error (${e.status ?? "unknown"}). Check your Anthropic credit balance and model name.` };
    throw e;
  }
}
