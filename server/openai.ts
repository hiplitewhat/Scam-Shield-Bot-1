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
            content: `Analyze this text for scams. Return ONLY valid JSON (no markdown, no explanation): { "isScam": boolean, "confidence": number (0-100), "explanation": string (max 100 chars) }\n\nText: ${text}`,
            username: "ScamDetector",
          },
        ],
        system: "You are a scam detection expert. Return only valid JSON, no markdown or extra text.",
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
      const isMoney = (result.explanation || "").toLowerCase().includes("money") || 
                     (result.explanation || "").toLowerCase().includes("payment") ||
                     (result.explanation || "").toLowerCase().includes("financial") ||
                     (result.explanation || "").toLowerCase().includes("crypto") ||
                     (result.explanation || "").toLowerCase().includes("bank") ||
                     (result.explanation || "").toLowerCase().includes("steal");
      
      return {
        isScam: (result.isScam ?? false) && isMoney,
        explanation: (result.explanation || "").substring(0, 200),
        confidence: Math.min(100, Math.max(0, result.confidence ?? 50)),
      };
    } catch {
      const lowerResponse = aiResponse.toLowerCase();
      const isLikelyScam = (lowerResponse.includes('"isscam": true') || lowerResponse.includes("'isscam': true") || lowerResponse.includes("isscam: true"));
      
      try {
        const parsed = JSON.parse(aiResponse);
        const isMoney = (parsed.explanation || "").toLowerCase().includes("money") || 
                       (parsed.explanation || "").toLowerCase().includes("payment") ||
                       (parsed.explanation || "").toLowerCase().includes("financial") ||
                       (parsed.explanation || "").toLowerCase().includes("crypto") ||
                       (parsed.explanation || "").toLowerCase().includes("bank") ||
                       (parsed.explanation || "").toLowerCase().includes("steal");
        return {
          isScam: (parsed.isScam ?? isLikelyScam) && isMoney,
          explanation: (parsed.explanation || aiResponse).substring(0, 200),
          confidence: Math.min(100, Math.max(0, parsed.confidence ?? (isLikelyScam ? 75 : 0))),
        };
      } catch {
        const isMoney = aiResponse.toLowerCase().includes("money") || 
                       aiResponse.toLowerCase().includes("payment") ||
                       aiResponse.toLowerCase().includes("financial") ||
                       aiResponse.toLowerCase().includes("crypto") ||
                       aiResponse.toLowerCase().includes("bank") ||
                       aiResponse.toLowerCase().includes("steal");
        return {
          isScam: isLikelyScam && isMoney,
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
