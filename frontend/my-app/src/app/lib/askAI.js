export async function askAI(prompt, task = "check") {
  const response = await fetch("/api/ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, task }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "AI request failed.");
  }
  return data.text || "";
}

// Preserve the existing game-component interface while keeping requests task-sized.
export function createAIChat(systemPrompt = "") {
  return {
    sendMessage: async (message) => {
      const task = /generate sentences/i.test(message) ? "generate" : "check";
      const text = await askAI([systemPrompt, message].filter(Boolean).join("\n\n"), task);
      return { response: { text: async () => text } };
    },
  };
}

export function isAIAnswerPositive(value) {
  const normalized = String(value || "").trim().toLowerCase();
  return /^(1|yes|valid|correct)(?:\\b|[.!,:;])/i.test(normalized);
}
