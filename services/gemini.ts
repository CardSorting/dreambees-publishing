import { GoogleGenAI, Type, Schema } from "@google/genai";
import { GEMINI_MODEL_TEXT, GEMINI_MODEL_IMAGE } from "../constants";
import { EducationSection } from "../types";

// Define the response schema for Gemini
const activitySchema: Schema = {
  type: Type.OBJECT,
  properties: {
    activity_type: { type: Type.STRING, enum: ['quiz', 'discussion', 'experiment', 'coding_challenge', 'essay_prompt'] },
    instruction: { type: Type.STRING },
    solution_key: { type: Type.STRING },
  },
  required: ['activity_type', 'instruction']
};

const contentBlockSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    block_type: { type: Type.STRING, enum: ['theory', 'example', 'diagram_desc', 'historical_context', 'code_snippet', 'formula', 'critical_thinking'] },
    content: { type: Type.STRING },
  },
  required: ['block_type', 'content']
};

const sectionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    learning_goal: { type: Type.STRING },
    content_blocks: { type: Type.ARRAY, items: contentBlockSchema },
    activities: { type: Type.ARRAY, items: activitySchema },
    visual_prompt: { type: Type.STRING },
    figure_caption: { type: Type.STRING },
    layout_notes: { type: Type.STRING },
  },
  required: ['title', 'learning_goal', 'content_blocks', 'visual_prompt', 'figure_caption']
};

export const generateSectionContent = async (
  title: string,
  summary: string,
  systemInstruction: string,
  metadata: {
    courseTitle: string;
    subject: string;
    targetAudience: string;
    difficultyLevel: string;
  },
  contextImages: string[] = [] // Base64 strings
): Promise<EducationSection> => {
  const apiKey = process.env.API_KEY || '';
  if (!apiKey) throw new Error("API Key missing");

  const ai = new GoogleGenAI({ apiKey });

  // Prepare contents with rich context
  const contextPrompt = `
    Context:
    - Course: "${metadata.courseTitle}"
    - Subject: "${metadata.subject}"
    - Target Audience: "${metadata.targetAudience}"
    - Difficulty: "${metadata.difficultyLevel}"
    
    Task: Generate a single educational section titled "${title}".
    Specific Topic/Summary provided by user: ${summary}
  `;

  const parts: any[] = [{ text: contextPrompt }];
  
  // Add context images if available
  contextImages.forEach(img => {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: img.split(',')[1] || img // handle data URI prefix
      }
    });
  });

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_TEXT,
    contents: { parts },
    config: {
      systemInstruction: systemInstruction + "\n" + `Ensure the output is a valid JSON object matching the provided schema. The content must fit on one A4 page. Adjust the complexity and tone to match the target audience and difficulty level provided.`,
      responseMimeType: "application/json",
      responseSchema: sectionSchema
    }
  });

  if (!response.text) throw new Error("No response from AI");
  
  return JSON.parse(response.text) as EducationSection;
};

export const generateSectionImage = async (prompt: string): Promise<string> => {
  const apiKey = process.env.API_KEY || '';
  if (!apiKey) throw new Error("API Key missing");
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL_IMAGE,
    contents: {
        parts: [
            { text: prompt + " . Create a high quality academic diagram or illustration. White background, clean lines, professional style." }
        ]
    },
    config: {
        imageConfig: {
            aspectRatio: "16:9",
            imageSize: "1K"
        }
    }
  });

  // Extract image from response
  // The SDK might return it in parts inlineData
  const candidates = response.candidates;
  if (!candidates || candidates.length === 0) throw new Error("No image generated");

  // Iterate parts to find the image part
  const parts = candidates[0].content.parts;
  const imagePart = parts.find((p: any) => p.inlineData);

  if (imagePart && imagePart.inlineData) {
      return `data:${imagePart.inlineData.mimeType};base64,${imagePart.inlineData.data}`;
  }
  
  throw new Error("Model did not return an image");
};