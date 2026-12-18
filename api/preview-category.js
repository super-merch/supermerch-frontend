import { isValidCategoryId } from "../src/utils/categoryValidity.js";

const fields = new Set([
  "product_type_ids", "page", "limit", "sort", "filter", "searchTerm",
  "min_price", "max_price", "send_attributes", "express_window", "moq",
  "attribute_name", "attribute_value", "colors[]",
]);

// Preview hosts cannot read the public catalogue directly via browser CORS.
// Never forward cookies, authorization headers, arbitrary paths or redirects.
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (process.env.VERCEL_ENV !== "preview") return res.status(404).end();
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const params = new URL(req.url, "https://preview.invalid").searchParams;
  const id = params.get("product_type_ids");
  const metadata = params.get("view") === "seo";
  if (req.url.length > 4096 || !isValidCategoryId(id) ||
      params.getAll("product_type_ids").length !== 1) return res.status(400).end();

  const url = new URL("https://api.supermerch.com.au/api/params-products");
  if (metadata) {
    url.pathname = "/api/seo-meta/by-entity/category/" + encodeURIComponent(id);
  } else {
    for (const [key, value] of params) {
      if (!fields.has(key)) return res.status(400).end();
      if (key === "limit" || key === "page") {
        if (params.getAll(key).length !== 1 || !/^[1-9]\d{0,4}$/.test(value) ||
            (key === "limit" && Number(value) > 200)) return res.status(400).end();
      }
      url.searchParams.append(key, value);
    }
  }
  try {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return res.status(502).end();
    return res.status(200).json(await response.json());
  } catch {
    return res.status(502).end();
  }
}
