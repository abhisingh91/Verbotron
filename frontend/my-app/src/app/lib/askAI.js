export async function askAI(prompt) {
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "AI request failed.");
  }
  return data.text || "";
}

// Keeps the existing game components' chat interface while sending requests
// through the server, where the Gemini API key remains private.
export function createAIChat(systemPrompt = "") {
  return {
    sendMessage: async (message) => ({
      response: {
        text: async () => askAI([systemPrompt, message].filter(Boolean).join("\n\n")),
      },
    }),
  };
}
