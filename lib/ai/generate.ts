import Anthropic from "@anthropic-ai/sdk";
import { generatedContentSchema, type GeneratedContent } from "./schema";

const MODEL = process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-5";
const PRICE_INPUT = Number(process.env.ANTHROPIC_PRICE_INPUT_PER_MTOK ?? "3");
const PRICE_OUTPUT = Number(process.env.ANTHROPIC_PRICE_OUTPUT_PER_MTOK ?? "15");
const MAX_TOKENS = 4000;
const TEMPERATURE = 0.4;

export interface GenerationResult {
  content: GeneratedContent;
  usage: {
    inputTokens: number;
    outputTokens: number;
    costUsd: number;
  };
  rawText: string;
  attempts: number;
}

function getClient() {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    throw new Error("ANTHROPIC_API_KEY is not set");
  }
  return new Anthropic({ apiKey: key });
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  // Strip ```json fences if present
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenceMatch ? fenceMatch[1] : trimmed;
  return JSON.parse(candidate);
}

function computeCost(inputTokens: number, outputTokens: number): number {
  const inputCost = (inputTokens / 1_000_000) * PRICE_INPUT;
  const outputCost = (outputTokens / 1_000_000) * PRICE_OUTPUT;
  return Number((inputCost + outputCost).toFixed(4));
}

export async function generateProposalContent(args: {
  system: string;
  user: string;
}): Promise<GenerationResult> {
  const client = getClient();
  const { system, user } = args;

  const stricter =
    "STRICT: Respond with ONLY a single valid JSON object. No prose, no markdown fences, no commentary.";

  for (let attempt = 1; attempt <= 2; attempt++) {
    const sys = attempt === 1 ? system : `${system}\n\n${stricter}`;
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      temperature: TEMPERATURE,
      system: sys,
      messages: [{ role: "user", content: user }],
    });

    const text = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    const inputTokens = resp.usage?.input_tokens ?? 0;
    const outputTokens = resp.usage?.output_tokens ?? 0;

    try {
      const parsed = extractJson(text);
      const validated = generatedContentSchema.parse(parsed);
      return {
        content: validated,
        usage: {
          inputTokens,
          outputTokens,
          costUsd: computeCost(inputTokens, outputTokens),
        },
        rawText: text,
        attempts: attempt,
      };
    } catch (err) {
      if (attempt === 2) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new Error(`Model returned invalid JSON after retry: ${msg}`);
      }
      // else: retry with stricter system prompt
    }
  }

  throw new Error("Generation failed");
}
