/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI } from "@google/genai";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async enhanceImage(base64Image: string, prompt?: string): Promise<{ enhancedImageBase64: string; description: string }> {
    try {
      // We use gemini-2.5-flash-image for image editing/enhancement
      const model = "gemini-2.5-flash-image";
      
      const defaultPrompt = "Enhance this photo for a professional, clean, sharp, and natural look. Improve brightness, contrast, and color balance. Reduce noise and smooth skin naturally. Return the enhanced image.";
      
      const response = await this.ai.models.generateContent({
        model,
        contents: {
          parts: [
            {
              inlineData: {
                data: base64Image.split(',')[1] || base64Image,
                mimeType: "image/jpeg",
              },
            },
            {
              text: prompt || defaultPrompt,
            },
          ],
        },
      });

      let enhancedImageBase64 = "";
      let description = "";

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          enhancedImageBase64 = `data:image/png;base64,${part.inlineData.data}`;
        } else if (part.text) {
          description += part.text;
        }
      }

      if (!enhancedImageBase64) {
        // Fallback: if model didn't return an image, we might need to ask it to generate one or just return the original with a message
        throw new Error("Model did not return an enhanced image.");
      }

      return { enhancedImageBase64, description };
    } catch (error) {
      console.error("Gemini Enhancement Error:", error);
      throw error;
    }
  }
}
