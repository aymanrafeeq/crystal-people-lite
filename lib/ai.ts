// Minimal client for a free AI API. Uses Gemini if GEMINI_API_KEY is set, otherwise Groq.
// Always asks for JSON so the UI gets structured data, not free text to parse.

const TIMEOUT_MS = 15000;

export function aiProvider(): "gemini" | "groq" | null {
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.GROQ_API_KEY) return "groq";
  return null;
}

export async function generateJSON<T>(system: string, user: string): Promise<T> {
  const provider = aiProvider();
  if (!provider) throw new Error("No AI key configured");
  let text: string;

  if (provider === "gemini") {
    // Free tier models are sometimes busy (503), rate-limited (429) or retired (404):
    // try the configured model, then other Flash models, each with a timeout.
    const models = [...new Set([process.env.GEMINI_MODEL || "gemini-flash-lite-latest", "gemini-flash-lite-latest", "gemini-3.5-flash-lite", "gemini-flash-latest"])];
    let lastErr = "";
    text = "";
    for (const model of models) {
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: "user", parts: [{ text: user }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
          }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!res.ok) {
          lastErr = `Gemini ${model} ${res.status}`;
          if ([404, 429, 500, 503].includes(res.status)) continue;
          throw new Error(lastErr);
        }
        const data = await res.json();
        text = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("") ?? "";
        if (text) break;
        lastErr = `Gemini ${model} returned no text`;
      } catch (e) {
        lastErr = (e as Error).name === "TimeoutError" ? `Gemini ${model} timed out` : (e as Error).message;
      }
    }
    if (!text) throw new Error(lastErr || "Gemini failed");
  } else {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        temperature: 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Groq ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    text = data?.choices?.[0]?.message?.content ?? "";
  }

  const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  return JSON.parse(cleaned) as T;
}
