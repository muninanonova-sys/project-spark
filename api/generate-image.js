export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { prompt } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: "Please enter an image description." });
    }

    if (!process.env.HF_TOKEN) {
  return res.status(500).json({
    error: "HF_TOKEN is missing in Vercel environment variables."
  });
}
    const response = await fetch(
      "https://router.huggingface.co/v1/images/generations",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.HF_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "black-forest-labs/FLUX.1-schnell",
          prompt: prompt,
          width: 1024,
          height: 1024
        })
      }
    );

    if (!response.ok) {
      const error = await response.text();
      return res.status(500).json({ error });
    }

    const image = await response.arrayBuffer();

    res.setHeader(
  "Content-Type",
  response.headers.get("content-type") || "image/png"
);
    return res.status(200).send(Buffer.from(image));

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
