import { afterEach, beforeEach, expect, it, vi } from "vitest";
import handler from "../../api/preview-category.js";
import { categoryHeading } from "../utils/categorySeo";
import { readProducts, categoryProductsUrl, categoryMetaUrl } from "../utils/categoryRequests";

const query = "product_type_ids=PE-02";
async function run(params = query, method = "GET") {
  const res = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    end() {},
    json(data) { this.data = data; },
  };
  await handler({ method, url: "/api/preview-category?" + params }, res);
  return res;
}

beforeEach(() => {
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubGlobal("fetch", vi.fn());
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("keeps production on the configured API and disables the preview handler", async () => {
  vi.stubEnv("VERCEL_ENV", "production");
  expect((await run()).code).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
  expect(categoryProductsUrl("https://api.test", new URLSearchParams(query)))
    .toBe("https://api.test/api/params-products?" + query);
  expect(categoryMetaUrl("https://api.test", "category", "PE-02"))
    .toBe("https://api.test/api/seo-meta/by-entity/category/PE-02");
});

it.each([
  [query, "POST", 405], ["product_type_ids=unknown", "GET", 400],
  [query + "&limit=0", "GET", 400], [query + "&limit=201", "GET", 400],
  [query + "&" + query, "GET", 400], [query + "&url=other", "GET", 400],
])("denies %s %s without upstream access", async (params, method, status) => {
  expect((await run(params, method)).code).toBe(status);
  expect(fetch).not.toHaveBeenCalled();
});

it("retains pagination and repeated filters on the fixed catalogue endpoint", async () => {
  const result = { success: true, data: [] };
  fetch.mockResolvedValue(Response.json(result));
  const params = query + "&page=2&limit=20&colors%5B%5D=red&colors%5B%5D=blue";
  expect((await run(params)).data).toEqual(result);
  const [url, options] = fetch.mock.calls[0];
  expect(String(url)).toBe("https://api.supermerch.com.au/api/params-products?" + params);
  expect(options.redirect).toBe("error");
  expect(options.headers).toBeUndefined();
});

it("restricts overrides to the selected category", async () => {
  fetch.mockResolvedValue(Response.json({ success: false }));
  await run(query + "&view=seo");
  expect(String(fetch.mock.calls[0][0])).toBe("https://api.supermerch.com.au/api/seo-meta/by-entity/category/PE-02");
  expect(categoryHeading("Bottles", "Custom &amp; Printed | Super Merch Australia")).toBe("Custom & Printed");
  expect(categoryHeading("Bottles", "  ")).toBe("Bottles");
});

it("propagates upstream failures without exposing upstream text", async () => {
  fetch.mockRejectedValueOnce(new Error("unavailable")).mockResolvedValueOnce(new Response("", { status: 503 }));
  expect((await run()).code).toBe(502);
  expect((await run()).code).toBe(502);
});

it("distinguishes an empty catalogue from HTTP, application and payload errors", async () => {
  await expect(readProducts(Response.json({ data: [] }))).resolves.toEqual({ data: [] });
  await expect(readProducts(Response.json({ data: [] }, { status: 503 }))).rejects.toThrow();
  await expect(readProducts(Response.json({ success: false, data: [] }))).rejects.toThrow();
  await expect(readProducts(Response.json({}))).rejects.toThrow();
});
