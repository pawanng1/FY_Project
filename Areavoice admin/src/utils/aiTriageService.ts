/**
 * AreaVoice AI Triage & Fraud Detection Service
 * Powered by Google DeepMind's Gemma 4 (gemma-4-26b-a4b-it)
 * Falls back to gemini-2.5-flash if needed.
 */

export interface AiTriageResult {
  isValidCivicIssue: boolean;
  detectedDefect: string;
  detectedCategory: string;
  categoryMatch: boolean;
  fraudScore: 'Low' | 'Medium' | 'High';
  fraudReason: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  severityScore: number; // 1 to 5
  suggestedDepartment: string;
  confidence: number;
  summary: string;
  modelUsed: string;
}

const GEMINI_API_KEY =
  (import.meta as any).env?.VITE_GEMINI_API_KEY || '';

export async function analyzeComplaintWithGemma(params: {
  category: string;
  description?: string;
  photoUrl?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<AiTriageResult> {
  const { category, description, photoUrl, imageBase64, imageMimeType = 'image/jpeg' } = params;

  const prompt = `You are the AreaVoice Civic AI Inspector.
A citizen has reported a civic infrastructure issue:
- Citizen Selected Category: "${category}"
- Citizen Description: "${description || 'No description provided'}"

Analyze this complaint thoroughly:
1. Is this a genuine civic/public infrastructure defect (pothole, garbage overflow, broken streetlight, water pipe leak, damaged road, illegal dumping, drainage issue)? Or is it a personal selfie, meme, indoor clutter, animal photo, blank screen, or non-civic scene?
2. What specific defect is present?
3. What is the true defect category? Must be one of: "pothole", "garbage", "broken_streetlight", "water_leakage", "damaged_road", "illegal_dumping", "other".
4. Does the citizen's category match the detected defect?
5. Assess Fraud Risk: "Low" (genuine public issue), "Medium" (category mismatch or suspicious context), "High" (clearly fake/spam/personal/meme/non-civic).
6. Assess Severity: "Low", "Medium", "High", "Critical" (e.g., live electrical wire, massive road sinkhole, burst main water pipeline = Critical).
7. Rate severity on a scale of 1 to 5.
8. Suggest the responsible municipal department (e.g. "Roads & Infrastructure", "Sanitation & Waste Management", "Water Supply & Sewerage", "Electricity & Lighting", "Public Works").
9. Confidence score between 0.0 and 1.0.
10. A concise 1-sentence analytical summary.

Respond strictly in valid JSON format matching this schema:
{
  "isValidCivicIssue": true,
  "detectedDefect": "string",
  "detectedCategory": "string",
  "categoryMatch": true,
  "fraudScore": "Low",
  "fraudReason": "string",
  "severity": "Medium",
  "severityScore": 3,
  "suggestedDepartment": "string",
  "confidence": 0.95,
  "summary": "string"
}`;

  // Build request parts
  const parts: any[] = [{ text: prompt }];

  // If base64 image data is provided
  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: imageMimeType,
        data: imageBase64,
      },
    });
  } else if (photoUrl && photoUrl.startsWith('http')) {
    try {
      // Fetch image and convert to base64 for direct vision analysis
      const imgRes = await fetch(photoUrl);
      if (imgRes.ok) {
        const blob = await imgRes.blob();
        const buffer = await blob.arrayBuffer();
        const base64 = btoa(
          new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
        );
        parts.push({
          inlineData: {
            mimeType: blob.type || 'image/jpeg',
            data: base64,
          },
        });
      }
    } catch (e) {
      console.warn('Could not download image for vision triage, falling back to text-based triage:', e);
    }
  }

  // Model cascade: try Gemma 4 26B first, fallback to Gemini 2.5 Flash
  if (GEMINI_API_KEY) {
    const models = ['models/gemma-4-26b-a4b-it', 'models/gemini-2.5-flash'];

    for (const model of models) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${GEMINI_API_KEY}`;
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              responseMimeType: 'application/json',
            },
          }),
        });

        if (!response.ok) {
          console.warn(`Model ${model} returned HTTP ${response.status}, trying fallback...`);
          continue;
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.find((p: any) => !p.thought)?.text;

        if (rawText) {
          const parsed = JSON.parse(rawText);
          return {
            isValidCivicIssue: parsed.isValidCivicIssue ?? true,
            detectedDefect: parsed.detectedDefect || 'General civic report',
            detectedCategory: parsed.detectedCategory || category,
            categoryMatch: parsed.categoryMatch ?? true,
            fraudScore: parsed.fraudScore || 'Low',
            fraudReason: parsed.fraudReason || 'Verified via AI inspection',
            severity: parsed.severity || 'Medium',
            severityScore: parsed.severityScore || 3,
            suggestedDepartment: parsed.suggestedDepartment || 'Public Works',
            confidence: parsed.confidence || 0.9,
            summary: parsed.summary || 'Civic issue inspected by Gemma 4.',
            modelUsed: model.replace('models/', ''),
          };
        }
      } catch (err) {
        console.warn(`Error invoking ${model}:`, err);
      }
    }
  }

  // Graceful fallback if offline or API unavailable
  return {
    isValidCivicIssue: true,
    detectedDefect: `${category.replace(/_/g, ' ')} report`,
    detectedCategory: category,
    categoryMatch: true,
    fraudScore: 'Low',
    fraudReason: 'Standard civic report submission',
    severity: 'Medium',
    severityScore: 3,
    suggestedDepartment: 'Public Works',
    confidence: 0.85,
    summary: `Report registered in category ${category}.`,
    modelUsed: 'rule-based-fallback',
  };
}
