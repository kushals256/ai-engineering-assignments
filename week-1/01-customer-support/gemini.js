import { createGenAIClient, createChatModel, modelName, provider } from "../shared/llm.js";

// One GoogleGenAI client, created once and reused for every request.
export function createReplyGenerator() {
  if (provider() === "groq") {
    // Fallback used only when no Gemini key is available: same prompts, sent
    // through LangChain ChatGroq instead of the native Gemini SDK.
    const llm = createChatModel({ temperature: 0.3, maxOutputTokens: 600 });
    return async ({ systemInstruction, prompt }) =>
      (await llm.invoke([{ role: "system", content: systemInstruction }, { role: "user", content: prompt }])).text ?? "";
  }
  const ai = createGenAIClient();
  const model = modelName();
  return async function generateReply({ systemInstruction, prompt }) {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { systemInstruction, temperature: 0.3, maxOutputTokens: 600 },
    });
    // response.text is the concatenated text of the first candidate.
    return response.text ?? "";
  };
}
