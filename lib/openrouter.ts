import { z } from "zod";

const defaultModel = "z-ai/glm-5.3:free";

export class ModelError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
    this.name = "ModelError";
  }
}

export async function askOpenRouter<Schema extends z.ZodObject>(
  schema: Schema,
  name: string,
  system: string,
  input: unknown,
): Promise<z.infer<Schema>> {
  const token = process.env.OPENROUTER_API_KEY?.trim();
  if (!token) throw new ModelError("OpenRouter is not configured. Set OPENROUTER_API_KEY on the server.", 503);
  const model = process.env.OPENROUTER_MODEL?.trim() || defaultModel;

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        ...(model === defaultModel ? { reasoning: { effort: "low" } } : {}),
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(input) },
        ],
        provider: { require_parameters: true, data_collection: "deny" },
        response_format: {
          type: "json_schema",
          json_schema: { name, strict: true, schema: z.toJSONSchema(schema) },
        },
        stream: false,
      }),
      signal: AbortSignal.timeout(45_000),
      cache: "no-store",
    });
  } catch {
    throw new ModelError("OpenRouter did not respond in time. Try again.");
  }

  if (response.status === 429) throw new ModelError("OpenRouter rate limit reached. Wait and retry or use a model with more capacity.", 429);
  if (response.status === 401 || response.status === 403) throw new ModelError("OpenRouter rejected the server API key or privacy settings.", 503);
  if (response.status === 402) throw new ModelError("OpenRouter credits are required for the selected model.", 503);
  if (response.status === 404) throw new ModelError("No OpenRouter endpoint is available for this model with structured output and data collection disabled.", 503);
  if (!response.ok) throw new ModelError("OpenRouter could not complete the review. Try again.");

  try {
    const data = await response.json();
    const answer = data.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) throw new Error("Missing completion");
    return schema.parse(JSON.parse(answer));
  } catch {
    throw new ModelError("OpenRouter returned incomplete structured evidence. Try again.");
  }
}
