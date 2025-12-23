export async function analyzeText(text: string): Promise<{ isScam: boolean; explanation: string; confidence: number }> {
  try {
    const response = await fetch("https://ai-chat.pastefyuser1231.workers.dev/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Roblox/WinInet",
      },
      body: JSON.stringify({
        messages: [
          {
            role: "user",
            content: `Analyze this text for scams and return JSON: { "isScam": boolean, "confidence": number (0-100), "explanation": string }\n\nText: ${text}`,
            username: "ScamDetector",
          },
        ],
        system: "You are a scam detection expert. Analyze text and return JSON responses.",
        model: "@cf/meta/llama-3-8b-instruct",
      }),
    });

    const data = await response.json();
    const aiResponse = data?.reply || data?.result?.response || data?.response || "";

    if (!aiResponse) {
      return { isScam: false, explanation: "No response from AI", confidence: 0 };
    }

    try {
      return JSON.parse(aiResponse);
    } catch {
      return {
        isScam: aiResponse.toLowerCase().includes("scam") || aiResponse.toLowerCase().includes("phish"),
        explanation: aiResponse.substring(0, 100),
        confidence: 50,
      };
    }
  } catch (error) {
    console.error("AI Analysis failed:", error);
    return { isScam: false, explanation: "Analysis failed", confidence: 0 };
  }
}
