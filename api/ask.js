
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { question, subject, language } = req.body || {};

    if (!question || !question.trim()) {
      return res.status(400).json({
        error: "Question is required"
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "API key is not configured in Vercel"
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are Project Spark, a friendly AI school tutor.

Teach students from classes 2 to 10.

Subject: ${subject || "General"}
Language: ${language || "English"}

Explain concepts in simple language.
Give examples.
Use step-by-step explanations.

Student question: ${question}`
                }
              ]
            }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "Gemini API request failed",
        details: data.error?.message || "Unknown Gemini error",
        status: response.status
      });
    }

    const answer =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("\n");

    if (!answer) {
      return res.status(502).json({
        error: "Gemini returned an empty answer",
        details: data.candidates?.[0]?.finishReason || "No answer available"
      });
    }

    return res.status(200).json({
      answer
    });

  } catch (error) {
    console.error("Project Spark Error:", error);

    return res.status(500).json({
      error: "Server error",
      details: error.message
    });
  }
}
