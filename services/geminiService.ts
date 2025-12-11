import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult, HazardSeverity } from "../types";
import { PROMPTS } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const hazardSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: "Concise scene summary (e.g. 'Clear path', 'Cluttered hallway').",
    },
    hazards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Short name (e.g., 'Open Drawer')" },
          description: { type: Type.STRING, description: "Why it is dangerous" },
          severity: { 
            type: Type.STRING, 
            enum: [HazardSeverity.HIGH, HazardSeverity.MEDIUM, HazardSeverity.LOW, HazardSeverity.SAFE],
            description: "Severity level"
          },
          suggestion: { type: Type.STRING, description: "Action (e.g., 'Duck', 'Stop', 'Step Right')" },
          location: { type: Type.STRING, description: "Relative position (e.g., 'Head height', 'Floor')" },
          box_2d: {
            type: Type.ARRAY,
            description: "Bounding box [ymin, xmin, ymax, xmax] (0-1000 scale)",
            items: { type: Type.NUMBER }
          }
        },
        required: ["name", "description", "severity", "suggestion", "location"]
      }
    }
  },
  required: ["summary", "hazards"]
};

export const analyzeScene = async (base64Image: string): Promise<AnalysisResult> => {
  try {
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: "Scan for hazards. Provide bounding boxes."
          }
        ]
      },
      config: {
        systemInstruction: PROMPTS.SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: hazardSchema,
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text) as AnalysisResult;
    return result;

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      summary: "Analysis failed.",
      hazards: []
    };
  }
};