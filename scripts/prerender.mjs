// Writes plain HTML copies of key pages after `vite build`, so search engines and
// AI assistants that do not run JavaScript can read them. Visitors still get the
// normal React app: it replaces this content as soon as it loads.
//
// Pages: home, contact, all blogs, each blog post, and every guide in content/guides/.
// Also writes sitemap.xml and llms.txt. About and FAQs are left out until their text
// is replaced with accurate Super Merch copy.
//
// Never fails the build: if anything goes wrong it logs and leaves the normal app in place.
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");
const SITE = "https://supermerch.com.au";
const facts = JSON.parse(fs.readFileSync(path.join(ROOT, "content/business-facts.json"), "utf8"));
const contactEmail = process.env.CONTACT_EMAIL || "";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const jsonld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;
// Blog bodies come from our own admin. Strip anything executable before reuse.
const cleanHtml = (h) => String(h || "")
  .replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, "")
  .replace(/<(script|iframe|object|embed)[^>]*\/?>/gi, "")
  .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
  .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, "");
const plain = (h, n = 160) => cleanHtml(h).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

const organisation = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: facts.name,
  legalName: facts.legalName,
  url: facts.url,
  logo: `${SITE}/logo-teal.png`,
  telephone: facts.telephone,
  ...(contactEmail ? { email: contactEmail } : {}),
  address: { "@type": "PostalAddress", addressLocality: facts.city, addressRegion: facts.region, addressCountry: facts.country },
  areaServed: facts.areaServed,
  description: facts.summary,
};

const factsBlock = () => `<section aria-label="About Super Merch" style="margin:24px 0">
  <h2>About ${esc(facts.name)}</h2>
  <p>${esc(facts.summary)}</p>
  <ul>${facts.facts.map((f) => `<li>${esc(f.text)}</li>`).join("")}</ul>
  <p>Products: ${esc(facts.products.join(", "))}.</p>
  <p>Contact: phone ${esc(facts.telephone)}${contactEmail ? `, email ${esc(contactEmail)}` : ""}, or the <a href="/contact">contact page</a>.</p>
</section>`;

const shell = (inner) => `<div style="max-width:880px;margin:0 auto;padding:24px 16px;font:16px/1.6 system-ui,sans-serif;color:#1f2937">
  <nav aria-label="Main"><a href="/">Super Merch</a> · <a href="/shop">Shop</a> · <a href="/guides">Guides</a> · <a href="/all-blogs">Blog</a> · <a href="/contact">Contact</a></nav>
  ${inner}
  ${factsBlock()}
</div>`;

function render(tpl, { route, title, description, body, extra = [] }) {
  const url = SITE + (route === "/" ? "/" : route);
  let h = tpl;
  h = h.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(title)}</title>`);
  h = h.replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${esc(description)}$2`);
  h = h.replace(/(<meta\s+name="title"\s+content=")[^"]*(")/i, `$1${esc(title)}$2`);
  h = h.replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${esc(title)}$2`);
  h = h.replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${esc(description)}$2`);
  h = h.replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${esc(url)}$2`);
  h = h.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${esc(url)}$2`);
  h = h.replace("</head>", [jsonld(organisation), ...extra.map(jsonld)].join("\n") + "\n</head>");
  h = h.replace('<div id="root"></div>', `<div id="root">${shell(body)}</div>`);
  return h;
}

function write(file, html) {
  const out = path.join(DIST, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

async function blogs() {
  const base = process.env.VITE_BACKEND_URL;
  if (!base) return [];
  try {
    const r = await fetch(`${base}/api/blogs/get-blogs`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error("status " + r.status);
    const data = await r.json();
    return (data.blogs || []).filter((b) => b && b._id && b.title);
  } catch (e) {
    console.warn("[prerender] blogs skipped:", e.message);
    return [];
  }
}

function guides() {
  const dir = path.join(ROOT, "content/guides");
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => {
    const g = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    g.slug = g.slug || f.replace(/\.json$/, "");
    return g;
  }).filter((g) => g.title && g.status !== "draft");
}

function guideHtml(g) {
  const sections = (g.sections || []).map((s) => `<section><h2>${esc(s.heading)}</h2>
    ${(s.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join("")}
    ${s.bullets?.length ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>` : ""}
    ${s.table ? `<table><thead><tr>${s.table.head.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${s.table.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""}
  </section>`).join("");
  const faq = g.faq?.length ? `<section><h2>Common questions</h2>${g.faq.map((q) => `<h3>${esc(q.q)}</h3><p>${esc(q.a)}</p>`).join("")}</section>` : "";
  return `<article><h1>${esc(g.title)}</h1>${g.updated ? `<p>Updated ${esc(g.updated)}</p>` : ""}<p>${esc(g.intro || g.description || "")}</p>${sections}${faq}</article>`;
}

async function main() {
  const indexPath = path.join(DIST, "index.html");
  const tpl = fs.readFileSync(indexPath, "utf8");
  if (!tpl.includes('<div id="root"></div>')) throw new Error("root div not found in dist/index.html");
  // Untouched app shell for every route that has no plain page (see vercel.json).
  write("app-shell.html", tpl);
  const urls = [];
  const page = (file, route, opts) => { write(file, render(tpl, { route, ...opts })); urls.push({ loc: SITE + (route === "/" ? "/" : route), lastmod: opts.lastmod }); };

  page("index.html", "/", {
    title: "Super Merch | Promotional products, custom merchandise and uniforms in Australia",
    description: facts.summary,
    body: `<h1>Promotional products, custom merchandise and uniforms</h1>
      <p>${esc(facts.summary)}</p>
      <p>Browse the <a href="/shop">product range</a>, read our <a href="/guides">buyer guides</a>, or <a href="/contact">ask for a quote</a>.</p>`,
  });
  page("contact.html", "/contact", {
    title: "Contact Super Merch",
    description: `Contact Super Merch in ${facts.city} for quotes on promotional products, custom merchandise and uniforms.`,
    body: `<h1>Contact Super Merch</h1><p>Call ${esc(facts.telephone)}${contactEmail ? ` or email ${esc(contactEmail)}` : ""} for a quote. We deliver across Australia.</p>`,
  });

  const gs = guides();
  for (const g of gs) {
    const faqLd = g.faq?.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: g.faq.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) }] : [];
    const article = { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, dateModified: g.updated, author: { "@type": "Organization", name: facts.name }, publisher: { "@type": "Organization", name: facts.name } };
    page(`guides/${g.slug}.html`, `/guides/${g.slug}`, { title: `${g.title} | Super Merch`, description: g.description || g.title, body: guideHtml(g), extra: [article, ...faqLd], lastmod: g.updated });
  }
  // Data for the React guide pages (src/pages/Guides.jsx).
  for (const g of gs) write(`guides-data/${g.slug}.json`, JSON.stringify(g));
  write("guides-data/index.json", JSON.stringify(gs.map((g) => ({ slug: g.slug, title: g.title, description: g.description || "" }))));
  page("guides.html", "/guides", {
    title: "Buyer guides | Super Merch",
    description: "Practical guides for Australian businesses, schools and clubs buying uniforms, branded apparel and promotional products.",
    body: `<h1>Buyer guides</h1>${gs.length ? `<ul>${gs.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a>: ${esc(g.description || "")}</li>`).join("")}</ul>` : "<p>Guides are on the way.</p>"}`,
  });

  const bs = await blogs();
  for (const b of bs) {
    page(`blogs/${b._id}.html`, `/blogs/${b._id}`, {
      title: `${b.title} | Super Merch`,
      description: plain(b.content) || b.title,
      body: `<article><h1>${esc(b.title)}</h1>${b.createdAt ? `<p>${esc(new Date(b.createdAt).toISOString().slice(0, 10))}</p>` : ""}${cleanHtml(b.content)}</article>`,
      extra: [{ "@context": "https://schema.org", "@type": "BlogPosting", headline: b.title, datePublished: b.createdAt, author: { "@type": "Organization", name: facts.name } }],
      lastmod: b.updatedAt || b.createdAt,
    });
  }
  page("all-blogs.html", "/all-blogs", {
    title: "Blog | Super Merch",
    description: "Articles from Super Merch on promotional products, branded merchandise and uniforms.",
    body: `<h1>Blog</h1>${bs.length ? `<ul>${bs.map((b) => `<li><a href="/blogs/${esc(b._id)}">${esc(b.title)}</a></li>`).join("")}</ul>` : "<p>No posts yet.</p>"}`,
  });

  for (const r of ["/shop", "/clearance", "/privacy", "/terms", "/refund-policy", "/artwork-policy"]) urls.push({ loc: SITE + r });
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(String(u.lastmod).slice(0, 10))}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`);

  const llms = [
    `# ${facts.name}`, "", `> ${facts.summary}`, "",
    "## Key facts", ...facts.facts.map((f) => `- ${f.text}`), "",
    "## Products", ...facts.products.map((p) => `- ${p}`), "",
    "## Contact", `- Phone: ${facts.telephone}`, ...(contactEmail ? [`- Email: ${contactEmail}`] : []), `- Website: ${SITE}/contact`, "",
    "## Buyer guides", ...(gs.length ? gs.map((g) => `- [${g.title}](${SITE}/guides/${g.slug}): ${g.description || ""}`) : ["- Coming soon"]), "",
    "## Blog", ...bs.slice(0, 50).map((b) => `- [${b.title}](${SITE}/blogs/${b._id})`), "",
  ].join("\n");
  fs.writeFileSync(path.join(DIST, "llms.txt"), llms);
  console.log(`[prerender] wrote ${urls.length - 6} plain pages, sitemap.xml and llms.txt (${gs.length} guides, ${bs.length} blog posts)`);
}

main().catch((e) => {
  // Fall back to the plain single-page app rather than breaking the release.
  console.warn("[prerender] skipped:", e.message);
  try { const shellFile = path.join(DIST, "app-shell.html"); if (!fs.existsSync(shellFile)) fs.copyFileSync(path.join(DIST, "index.html"), shellFile); } catch {}
});
