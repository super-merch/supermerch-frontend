// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import categorySitemap from "../../api/category-sitemap.js";
import sitemapIndex from "../../api/sitemap-index.js";
import catalogue from "../../scripts/category-finder/authoritative-category-ids.json";
import config from "../../vercel.json";

const site = "https://www.supermerch.com.au";

async function locations(handler, root) {
  const res = {
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    send: vi.fn(),
  };
  await handler({}, res);
  expect(res.status).toHaveBeenCalledWith(200);
  expect(res.setHeader).toHaveBeenCalledWith("Content-Type", "application/xml; charset=utf-8");
  const xml = new DOMParser().parseFromString(res.send.mock.calls[0][0], "application/xml");
  expect(xml.documentElement.localName).toBe(root);
  expect(xml.documentElement.namespaceURI).toBe("http://www.sitemaps.org/schemas/sitemap/0.9");
  return Array.from(xml.querySelectorAll("loc"), (node) => node.textContent);
}

afterEach(() => vi.unstubAllGlobals());

it("lists exactly one canonical shop URL per parent and leaf, without filters", async () => {
  const urls = await locations(categorySitemap, "urlset");
  const expected = [...catalogue.parents, ...catalogue.leaves].map(
    ({ id }) => `${site}/shop?category=${encodeURIComponent(id)}`,
  );
  expect(urls).toHaveLength(324);
  expect(new Set(urls).size).toBe(urls.length);
  expect(urls.sort()).toEqual(expected.sort());
});

it("routes the category sitemap and preserves static and product entries in the index", async () => {
  expect(config.rewrites.find(({ source }) => source === "/sitemap-categories.xml")?.destination)
    .toBe("/api/category-sitemap");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, pagination: { totalPages: 2 } }),
  }));
  expect(await locations(sitemapIndex, "sitemapindex")).toEqual([
    `${site}/sitemap-static.xml`,
    `${site}/sitemap-categories.xml`,
    `${site}/sitemaps/products-1.xml`,
    `${site}/sitemaps/products-2.xml`,
  ]);
});
