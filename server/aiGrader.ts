import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface GradeResult {
  score: number;
  review: string;
  passed: boolean;
}

export async function gradeSubmission(
  challengeTitle: string,
  challengeDescription: string,
  submittedCode: string
): Promise<GradeResult> {
  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    messages: [
      {
        role: "system",
        content: `You are an expert code reviewer for a competitive programming platform called Crucible.
Grade the submitted code solution based on:
1. Correctness (40%): Does it solve the problem?
2. Code Quality (30%): Is it clean, readable, well-structured?
3. Efficiency (20%): Is the algorithm optimal?
4. Edge Cases (10%): Does it handle edge cases?

Respond in JSON format:
{
  "score": <0-100>,
  "passed": <true if score >= 70>,
  "review": "<Detailed feedback in 2-3 sentences. Be encouraging but honest. Point out specific improvements.>"
}`
      },
      {
        role: "user",
        content: `Challenge: ${challengeTitle}

Description: ${challengeDescription}

Submitted Code:
\`\`\`
${submittedCode}
\`\`\`

Grade this submission.`
      }
    ],
    response_format: { type: "json_object" },
    max_completion_tokens: 500
  });

  try {
    const result = JSON.parse(response.choices[0]?.message?.content || "{}");
    return {
      score: Math.min(100, Math.max(0, result.score || 0)),
      review: result.review || "Unable to grade submission.",
      passed: result.passed || false
    };
  } catch {
    return {
      score: 0,
      review: "Error processing submission. Please try again.",
      passed: false
    };
  }
}
