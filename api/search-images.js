
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const { query } = req.body || {};

    if (!query || typeof query !== "string") {
      return res.status(400).json({
        error: "Please enter a search query."
      });
    }

    const searchUrl =
      "https://commons.wikimedia.org/w/api.php?" +
      new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query + " educational diagram",
        gsrnamespace: "6",
        gsrlimit: "5",
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "700",
        format: "json",
        origin: "*"
      });

    const response = await fetch(searchUrl, {
      headers: {
        "User-Agent": "ProjectSpark/1.0 (educational app)"
      }
    });

    if (!response.ok) {
      throw new Error("Wikimedia search failed.");
    }

    const data = await response.json();

    const pages = Object.values(data.query?.pages || {});

    const images = pages
      .filter(page => page.imageinfo?.[0]?.thumburl)
      .map(page => {
        const info = page.imageinfo[0];

        return {
          title: page.title,
          image: info.thumburl,
          original: info.url,
          pageUrl: info.descriptionurl,
          license:
            info.extmetadata?.LicenseShortName?.value || "See source",
          artist:
            info.extmetadata?.Artist?.value || "See source"
        };
      });

    return res.status(200).json({ images });

  } catch (error) {
    console.error("Spark Wikimedia Error:", error);

    return res.status(500).json({
      error: error.message
    });
  }
}
