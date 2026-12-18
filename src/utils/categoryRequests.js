import { isValidCategoryId } from "./categoryValidity";

export function categoryProductsUrl(base, params) {
  const path = import.meta.env.CATEGORY_DEPLOYMENT === "preview" && isValidCategoryId(params.get("product_type_ids"))
    ? "/api/preview-category"
    : base + "/api/params-products";
  return path + "?" + params.toString();
}

export function categoryMetaUrl(base, type, id) {
  if (import.meta.env.CATEGORY_DEPLOYMENT === "preview" && type === "category" && isValidCategoryId(id)) {
    return "/api/preview-category?view=seo&product_type_ids=" + encodeURIComponent(id);
  }
  return base + "/api/seo-meta/by-entity/" + type + "/" + encodeURIComponent(id);
}

export async function readProducts(response) {
  if (!response.ok) throw new Error("Catalogue request failed");
  const result = await response.json();
  if (result?.success === false || !Array.isArray(result?.data)) {
    throw new Error("Invalid catalogue response");
  }
  return result;
}
