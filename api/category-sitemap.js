import { VALID_CATEGORY_IDS } from "../src/utils/categoryValidity.js";

const urls = [...VALID_CATEGORY_IDS]
  .sort()
  .map(
    (id) =>
      `  <url><loc>https://www.supermerch.com.au/shop?category=${encodeURIComponent(id)}</loc></url>`,
  )
  .join("\n");

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

export default function handler(_req, res) {
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(sitemap);
}
