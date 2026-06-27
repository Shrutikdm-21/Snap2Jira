import Groq from "groq-sdk";

const MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

/**
 * Analyzes a screenshot using Groq's Llama 4 Scout vision model.
 * Returns a structured bug report in JSON format.
 */
export async function analyzeScreenshot(
  apiKey: string,
  base64Image: string,
  mimeType: string,
  additionalNotes: string
): Promise<{
  title: string;
  stepsToReproduce: string;
  expectedBehavior: string;
  actualBehavior: string;
  severity: string;
  additionalDetails: string;
}> {
  const groq = new Groq({ apiKey });

  const userPrompt = `You are an expert QA engineer with 15 years of experience. Analyze this screenshot of a software bug and provide a detailed, professional bug report.

${additionalNotes ? `Additional context from the tester: "${additionalNotes}"` : ""}

Respond ONLY with valid JSON in this exact format (no markdown, no code fences):
{
  "title": "A concise, descriptive bug title",
  "stepsToReproduce": "Numbered steps to reproduce the bug based on what you can infer from the screenshot",
  "expectedBehavior": "What the expected correct behavior should be",
  "actualBehavior": "What is actually happening (the bug)",
  "severity": "Critical | Major | Minor | Trivial",
  "additionalDetails": "Any other observations about the bug from the screenshot"
}`;

  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: userPrompt },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType};base64,${base64Image}`,
            },
          },
        ],
      },
    ],
    temperature: 0.3,
    max_completion_tokens: 1024,
  });

  const responseText = completion.choices[0]?.message?.content ?? "{}";

  // Extract JSON from the response (handle potential markdown fences)
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Failed to parse AI analysis response as JSON");
  }

  return JSON.parse(jsonMatch[0]);
}

/**
 * Tests the Groq connection by making a simple text completion request.
 */
export async function testGroqConnection(apiKey: string): Promise<boolean> {
  const groq = new Groq({ apiKey });

  const completion = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: "user", content: "Reply with: OK" }],
    max_completion_tokens: 10,
  });

  return !!completion.choices[0]?.message?.content;
}
