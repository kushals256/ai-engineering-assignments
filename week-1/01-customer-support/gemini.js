import { createGenAIClient, modelName } from "../shared/llm.js";

// One GoogleGenAI client, created once and reused for every request.
export function createReplyGenerator() {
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
