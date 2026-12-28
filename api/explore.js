
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { lat, lon, category } = req.body || {};

    if (
      !Number.isFinite(Number(lat)) ||
      !Number.isFinite(Number(lon))
    ) {
      return res.status(400).json({
        error: "Valid location coordinates are required."
      });
    }

    const filters = {
      library: `
        node["amenity"="library"](around:5000,${lat},${lon});
        way["amenity"="library"](around:5000,${lat},${lon});
      `,
      cafe: `
        node["amenity"="cafe"](around:5000,${lat},${lon});
        way["amenity"="cafe"](around:5000,${lat},${lon});
      `,
      gaming: `
        node["amenity"="internet_cafe"](around:5000,${lat},${lon});
        way["amenity"="internet_cafe"](around:5000,${lat},${lon});
      `,
      study: `
        node["amenity"="library"](around:5000,${lat},${lon});
        way["amenity"="library"](around:5000,${lat},${lon});
      `
    };

    const selectedFilter = filters[category];

    if (!selectedFilter) {
      return res.status(400).json({
        error: "Invalid place category."
      });
    }

    const query = `[out:json][timeout:15];(${selectedFilter});out center tags;`;

    console.log("Explore POST started:", { lat, lon, category });
  const response = await fetch(
  "https://overpass.kumi.systems/api/interpreter",
  {
        method: "POST",
        headers: {
  "Content-Type": "application/x-www-form-urlencoded",
  "Accept": "application/json",
  "User-Agent": "ProjectSpark/1.0"
},
        body: "data=" + encodeURIComponent(query)
      }
    );

   if (!response.ok) {
  const errorDetails = await response.text();

  console.error("Overpass Status:", response.status);
  console.error("Overpass Error:", errorDetails);

 throw new Error(
  `Places provider error: ${response.status} - ${errorDetails.slice(0, 300)}`
);
}

    const data = await response.json();

    return res.status(200).json({
      places: data.elements || []
    });

 } catch (error) {
  console.error("Explore API Error:", error);

  return res.status(500).json({
    error: "Could not fetch nearby places.",
    details: error.message
  });
}
}
