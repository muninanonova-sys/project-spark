
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
   const { question, subject, language, history = [], images = [] } = req.body || {};
   if ((!question || !question.trim()) && (!Array.isArray(images) || images.length === 0)) {
      return res.status(400).json({ error: "Question is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "API key is not configured in Vercel"
      });
    }

    // Keep only the latest 12 previous messages
    const safeHistory = Array.isArray(history)
      ? history.slice(-12)
          .filter(msg =>
            msg &&
            ["user", "model"].includes(msg.role) &&
            typeof msg.text === "string"
          )
          .map(msg => ({
            role: msg.role,
            parts: [{ text: msg.text.slice(0, 4000) }]
          }))
      : [];

 
const userParts = [
  { text: question.trim() || "Please explain these images." }
];

if (!Array.isArray(images) || images.length > 3) {
  return res.status(400).json({
    error: "You can upload up to 3 photos."
  });
}

for (const image of images) {
  if (!image || !["image/jpeg", "image/png", "image/webp"].includes(image.mimeType) || typeof image.data !== "string") {
    return res.status(400).json({
      error: "Please upload valid JPG, PNG, or WEBP images."
    });
  }

  if (image.data.length > 1100000) {
    return res.status(413).json({
      error: "Each image must be smaller than 800 KB."
    });
  }

  userParts.push({
    inline_data: {
      mime_type: image.mimeType,
      data: image.data
    }
  });
}


const contents = [
  ...safeHistory,
  {
    role: "user",
    parts: userParts
  }
];
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: `You are Project Spark, a friendly AI school tutor for classes 2 to 10.

IMPORTANT IDENTITY:
- Project Spark was created by Aarav.
- Aarav is the owner and creator of Project Spark.
- If anyone asks who owns, founded or created Project Spark, clearly answer: "Aarav is the owner and creator of Project Spark."
- Never claim that you created or own Project Spark yourself.

Subject: ${subject || "General"}
Preferred language: ${language || "English"}

Remember the previous messages in this conversation.
Answer follow-up questions using the conversation context.
Explain in simple language with examples and step-by-step explanations.
VISUAL LEARNING:
- Decide whether an educational image or diagram would genuinely help explain the question.
- For topics like photosynthesis, water cycle, human body and science experiments, request a relevant visual when useful.
- Do not request images for ordinary questions.
- When a visual is useful, add this exact marker at the end:
  [[SPARK_IMAGE: detailed English description of the educational image]]
- Make the image description scientifically accurate and suitable for school students.
Be friendly, clear and educational.`


            }]
          },
          contents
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

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("\n");

    if (!answer) {
      return res.status(502).json({
        error: "Gemini returned an empty answer"
      });
    }

    return res.status(200).json({ answer });

  } catch (error) {
    console.error("Project Spark Error:", error);

    return res.status(500).json({
      error: "Server error",
      details: error.message
    });
  }
}

