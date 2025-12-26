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
            content: `Analyze this text for MONEY/FINANCIAL scams only (e.g., fake payment requests, cryptocurrency schemes, investment fraud, money theft). Ignore other types of scams. Return ONLY valid JSON (no markdown, no explanation): { "isScam": boolean, "confidence": number (0-100), "explanation": string (max 100 chars) }\n\nText: ${text}`,
            username: "MoneyScamDetector",
          },
        ],
        system: "You are a financial scam detection expert. Only identify money-related scams (payment theft, crypto fraud, investment schemes, etc). Return only valid JSON, no markdown or extra text.",
        model: "@cf/meta/llama-3-8b-instruct",
      }),
    });

    const data = await response.json();
    console.log("[AI] Raw response data:", JSON.stringify(data));
    let aiResponse = data?.reply || data?.result?.response || data?.response || "";
    if (typeof aiResponse === "object") {
      aiResponse = JSON.stringify(aiResponse);
    }

    if (!aiResponse) {
      return { isScam: false, explanation: "No response from AI", confidence: 0 };
    }

    // Extract JSON from response (may be wrapped in markdown)
    let jsonStr = aiResponse;
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    }

    try {
      const result = JSON.parse(jsonStr);
      return {
        isScam: result.isScam ?? false,
        explanation: (result.explanation || "").substring(0, 200),
        confidence: Math.min(100, Math.max(0, result.confidence ?? 50)),
      };
    } catch {
      const lowerResponse = aiResponse.toLowerCase();
      const isLikelyScam = (lowerResponse.includes('"isscam": true') || lowerResponse.includes("'isscam': true") || lowerResponse.includes("isscam: true"));
      
      try {
        const parsed = JSON.parse(aiResponse);
        return {
          isScam: parsed.isScam ?? isLikelyScam,
          explanation: (parsed.explanation || aiResponse).substring(0, 200),
          confidence: Math.min(100, Math.max(0, parsed.confidence ?? (isLikelyScam ? 75 : 0))),
        };
      } catch {
        return {
          isScam: isLikelyScam,
          explanation: aiResponse.substring(0, 200),
          confidence: isLikelyScam ? 75 : 0,
        };
      }
    }
  } catch (error) {
    console.error("AI Analysis failed:", error);
    return { isScam: false, explanation: "Analysis failed", confidence: 0 };
  }
}
