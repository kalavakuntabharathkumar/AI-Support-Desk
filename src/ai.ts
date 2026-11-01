import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type TriageResult = {
  category: string;
  reply: string;
};

export async function triageTicket(subject: string, description: string): Promise<TriageResult> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const completion = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: "Classify the support ticket and draft a short, polite first reply. Do not claim an issue is fixed."
      },
      {
        role: "user",
        content: `Subject: ${subject}\nDescription: ${description}`
      }
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "ticket_triage",
        strict: true,
        schema: {
          type: "object",
          properties: {
            category: { type: "string", enum: ["billing", "technical", "account", "general"] },
            reply: { type: "string" }
          },
          required: ["category", "reply"],
          additionalProperties: false
        }
      }
    }
  });

  const content = completion.choices[0]?.message.content;
  if (!content) throw new Error("The model returned an empty response");
  const parsed = JSON.parse(content) as TriageResult;
  return parsed;
}
