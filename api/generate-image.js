
import { InferenceClient } from "@huggingface/inference";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { prompt } = req.body || {};

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Please enter an image description."
      });
    }

    if (!process.env.HF_TOKEN) {
      return res.status(500).json({
        error: "HF_TOKEN is missing in Vercel."
      });
    }

    const client = new InferenceClient(process.env.HF_TOKEN);

    const image = await client.textToImage({
      provider: "fal-ai",
      model: "black-forest-labs/FLUX.1-schnell",
      inputs: prompt.trim()
    });

    const buffer = Buffer.from(await image.arrayBuffer());

    res.setHeader(
      "Content-Type",
      image.type || "image/png"
    );

    return res.status(200).send(buffer);

  } catch (error) {
    console.error("Spark Image Error:", error);

    return res.status(500).json({
      error: error.message || "Image generation failed."
    });
  }
}
