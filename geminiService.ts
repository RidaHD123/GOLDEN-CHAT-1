
import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  /**
   * Generates a response from the GoldenChat Assistant using the Gemini API.
   * Following guidelines: always use named parameter for apiKey, and use ai.models.generateContent.
   */
  async generateResponse(prompt: string, history: { text: string; isMe: boolean }[]) {
    try {
      // Create a new GoogleGenAI instance right before making an API call to ensure it always uses the most up-to-date API key.
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      // Use ai.models.generateContent with model name and prompt/contents.
      // Move system instructions to config.systemInstruction as recommended.
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          ...history.map(h => ({
            role: h.isMe ? 'user' : 'model',
            parts: [{ text: h.text }]
          })),
          { role: 'user', parts: [{ text: prompt }] }
        ],
        config: {
          systemInstruction: "You are GoldenChat Assistant. You are polite, helpful, and premium. Respond in the same language as the user.",
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
        }
      });

      // Access the .text property directly (not a method call).
      return response.text || "Sorry, I am busy right now.";
    } catch (error) {
      console.error("Gemini Error:", error);
      return "An error occurred. Please check your connection.";
    }
  }
}

export const geminiService = new GeminiService();
