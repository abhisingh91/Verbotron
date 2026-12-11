import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { prompt, task = "check" } = await request.json();

    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 12000) {
      return NextResponse.json({ error: "A prompt is required." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is not configured on the server." }, { status: 500 });
    }

    const recommendedModel = "gemini-3.5-flash-lite";
    const maxOutputTokens = task === "generate" ? 512 : 8;
    const configuredModel = process.env.GEMINI_MODEL;
    const modelsToTry = [...new Set([recommendedModel, configuredModel].filter(Boolean))];
    let response;
    let data;

    for (const model of modelsToTry) {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0, maxOutputTokens }
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(25000)
        }
      );
      data = await response.json();

      if (response.ok) break;

      const modelUnavailable = /model|not found|no longer available|not supported/i.test(data?.error?.message || "");
      const hasNextModel = modelsToTry.indexOf(model) < modelsToTry.length - 1;
      if (!modelUnavailable || !hasNextModel) break;

      console.warn(`Configured Gemini model "${model}" unavailable; retrying with ${recommendedModel}.`);
    }

    if (!response?.ok) {
      console.error("Gemini API error:", data);
      return NextResponse.json(
        { error: data?.error?.message || "Gemini request failed." },
        { status: response?.status || 502 }
      );
    }

    const text = (data.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || "")
      .join("")
      .trim();

    if (!text) {
      return NextResponse.json({ error: "Gemini returned an empty response." }, { status: 502 });
    }

    return NextResponse.json({ text });
  } catch (error) {
    console.error("AI route error:", error);
    return NextResponse.json({ error: "Unable to process the AI request." }, { status: 500 });
  }
}
