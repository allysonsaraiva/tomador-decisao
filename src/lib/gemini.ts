import { GoogleGenAI, Type } from "@google/genai";

// Ensure we fail fast if the API key is missing.
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("GEMINI_API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: apiKey || "dummy-key" });

export interface AnalysisResult {
  optionsAnalyzed: string[];
  score: number;
  prosAndCons: {
    optionName: string;
    pros: string[];
    cons: string[];
  }[];
  comparisonFeatures: {
    featureName: string;
    values: string[];
  }[];
  swot: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
  };
  conclusion: string;
}

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export async function analyzeDecision(
  decision: string,
  feedback: string = "",
  files: { inlineData: { data: string; mimeType: string } }[] = []
): Promise<AnalysisResult> {
  if (!apiKey) {
    throw new Error("Chave da API Gemini ausente. Configure-a em seus segredos.");
  }

  let promptStr = `You are an expert decision-making consultant. 
    Analyze this decision or dilemma: "${decision}".`;
    
  if (feedback) {
    promptStr += `\n\nThe user has provided further context/feedback: "${feedback}". Please fully re-evaluate and update the decision analysis considering this new context.`;
  }

  promptStr += `\n\nBreak it down comprehensively, identifying the main options, contrasting them, evaluating strengths and weaknesses, and providing a neutral summary.
    
    IMPORTANT MUST FOLLOW RULES: 
    1. All generated content (pros, cons, feature names, descriptions, conclusion, etc) MUST be written in Brazilian Portuguese (pt-BR).
    2. PROS & CONS: Provide highly synthesized, short text. You MUST generate an entry for EVERY option in optionsAnalyzed. You MUST write at least 1 pro and 1 con for EACH option (max 6 each). Do not leave cons empty.
    3. COMPARISON TABLE: Generate up to 8 key dimensions/features for the comparison logic. The 'values' array MUST contain exactly one evaluation string for each option in 'optionsAnalyzed', in the EXACT same order.
    4. SWOT: You MUST provide at least 2 items for EVERY category (Strengths, Weaknesses, Opportunities, Threats). Do not leave any category empty.
    5. SCORE: Provide a confidence/clarity score (e.g. 8.4, 9.0) representing how clear-cut the recommended decision is based on the data.`;

  const contents: any[] = [promptStr, ...files];

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview", // Use Pro for deep reasoning
    contents,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          optionsAnalyzed: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "The main options, choices, or paths identified in the decision. Be concise."
          },
          score: {
            type: Type.NUMBER,
            description: "A confidence or clarity score for the final recommendation, on a scale from 1.0 to 10.0 (e.g., 8.4)."
          },
          prosAndCons: {
            type: Type.ARRAY,
            description: "Must contain exactly one object for every option listed in optionsAnalyzed.",
            items: {
              type: Type.OBJECT,
              properties: {
                optionName: { type: Type.STRING },
                pros: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of pros. Must not be empty." },
                cons: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of cons. Must not be empty." }
              },
              required: ["optionName", "pros", "cons"]
            }
          },
          comparisonFeatures: {
            type: Type.ARRAY,
            description: "Key dimensions or features to compare the options across (e.g., Custo, Tempo, Esforço). Maximum 8 items.",
            items: {
              type: Type.OBJECT,
              properties: {
                featureName: { type: Type.STRING },
                values: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "An array of strings containing the evaluation value for each option. This array MUST have the exact same length and order as optionsAnalyzed."
                }
              },
              required: ["featureName", "values"]
            }
          },
          swot: {
            type: Type.OBJECT,
            description: "A generalized SWOT analysis covering the whole situation or the most likely path.",
            properties: {
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
              opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
              threats: { type: Type.ARRAY, items: { type: Type.STRING } }
            }
          },
          conclusion: { 
            type: Type.STRING, 
            description: "Final objective thoughts, advice, or guiding questions to help the user break the tie." 
          }
        },
        required: ["optionsAnalyzed", "prosAndCons", "comparisonFeatures", "swot", "conclusion"]
      }
    }
  });

  const text = response.text;
  if (!text) {
    throw new Error("Falha ao gerar análise.");
  }
  
  try {
    return JSON.parse(text) as AnalysisResult;
  } catch (err) {
    throw new Error("Falha ao processar e formatar a saída da IA.");
  }
}

export async function generateMoreSwotPoints(
  decision: string,
  categoryLabel: string,
  existingPoints: string[]
): Promise<string[]> {
  if (!apiKey) {
    throw new Error("Chave da API Gemini ausente. Configure-a em seus segredos.");
  }

  const promptStr = `You are an expert decision-making consultant. 
  The user is analyzing this decision: "${decision}".
  You previously created a SWOT analysis. The user wants MORE points for the following category: ${categoryLabel}.
  
  Here are the current points we already have (DO NOT repeat them):
  ${existingPoints.map(p => `- ${p}`).join('\n')}
  
  Provide exactly 3 NEW synthetic, short bullet points for this category in Brazilian Portuguese (pt-BR).`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: promptStr,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          newPoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Array of 3 new, short text points in Portuguese."
          }
        },
        required: ["newPoints"]
      }
    }
  });

  try {
    const textStr = response.text || "{}";
    const data = JSON.parse(textStr);
    return data.newPoints || [];
  } catch (err) {
    console.error("Error parsing new Swot points:", err);
    return [];
  }
}
