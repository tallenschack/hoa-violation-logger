import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const { image, mimeType, userId } = await request.json();

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const base64Data = image.split(',')[1] || image;

    const response = await model.generateContent([
      {
        inlineData: {
          data: base64Data,
          mimeType: mimeType,
        },
      },
      {
        text: `You are an HOA violation inspector. Analyze this image and identify any potential HOA violations. 

For each violation found, respond in this exact JSON format (no markdown, just raw JSON):
{
  "violations": [
    {
      "category": "Category name (e.g., Landscaping, Exterior, Parking, etc.)",
      "severity": "High/Medium/Low",
      "description": "Brief description of the violation",
      "recommendation": "What should be done to fix this"
    }
  ],
  "overallSeverity": "High/Medium/Low",
  "summary": "Overall assessment of the property"
}

If no violations found, respond with:
{"violations": [], "overallSeverity": "None", "summary": "No violations detected"}`,
      },
    ]);

    let analysisData;
    try {
      const text = response.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      analysisData = JSON.parse(jsonMatch ? jsonMatch[0] : text);
    } catch {
      analysisData = {
        violations: [],
        overallSeverity: 'None',
        summary: response.response.text(),
      };
    }

    const { data: violation, error } = await supabase
      .from('violations')
      .insert({
        user_id: userId,
        image_data: image,
        mime_type: mimeType,
        analysis: analysisData,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    return Response.json({
      success: true,
      violation: {
        id: violation.id,
        ...analysisData,
        createdAt: violation.created_at,
        image_data: image,
        mime_type: mimeType,
      },
    });
  } catch (error) {
    console.error('Analysis error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}