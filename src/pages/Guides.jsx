import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

// Buyer guides. Content lives in content/guides/*.json and is copied to
// /guides-data/ at build time by scripts/prerender.mjs, which also writes a
// plain HTML copy of each guide for search engines and AI assistants.
function useGuideData(file) {
  const [state, setState] = useState({ loading: true, data: null });
  useEffect(() => {
    let live = true;
    fetch(`/guides-data/${file}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => live && setState({ loading: false, data }))
      .catch(() => live && setState({ loading: false, data: null }));
    return () => { live = false; };
  }, [file]);
  return state;
}

const Wrap = ({ children }) => (
  <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
    <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-lg p-6 md:p-8 text-gray-800 leading-relaxed">{children}</div>
  </div>
);

export function GuidesIndex() {
  const { loading, data } = useGuideData("index");
  return (
    <Wrap>
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">Buyer guides</h1>
      <p className="text-gray-600 mb-6">Practical guides for Australian businesses, schools and clubs buying uniforms, branded apparel and promotional products.</p>
      {loading ? <p>Loading…</p> : !data?.length ? <p>Guides are on the way.</p> : (
        <ul className="space-y-4">
          {data.map((g) => (
            <li key={g.slug}>
              <Link to={`/guides/${g.slug}`} className="text-lg font-semibold text-blue-700 hover:underline">{g.title}</Link>
              <p className="text-gray-600">{g.description}</p>
            </li>
          ))}
        </ul>
      )}
    </Wrap>
  );
}

export function GuidePage() {
  const { slug } = useParams();
  const clean = (slug || "").replace(/\.html$/, "");
  const safe = /^[a-z0-9-]+$/.test(clean) ? clean : "missing";
  const { loading, data: g } = useGuideData(safe);
  useEffect(() => { if (g?.title) document.title = `${g.title} | Super Merch`; }, [g]);
  if (loading) return <Wrap><p>Loading…</p></Wrap>;
  if (!g) return <Wrap><h1 className="text-2xl font-bold mb-2">Guide not found</h1><Link to="/guides" className="text-blue-700 hover:underline">See all guides</Link></Wrap>;
  return (
    <Wrap>
      <p className="mb-4"><Link to="/guides" className="text-blue-700 hover:underline">Buyer guides</Link></p>
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{g.title}</h1>
      {g.updated && <p className="text-sm text-gray-500 mb-4">Updated {g.updated}</p>}
      {g.intro && <p className="mb-6">{g.intro}</p>}
      {(g.sections || []).map((s, i) => (
        <section key={i} className="mb-8">
          <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-3">{s.heading}</h2>
          {(s.paragraphs || []).map((p, j) => <p key={j} className="mb-3">{p}</p>)}
          {s.bullets?.length > 0 && <ul className="list-disc pl-6 space-y-1 mb-3">{s.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
          {s.table && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm border border-gray-200">
                <thead className="bg-gray-100"><tr>{s.table.head.map((c, j) => <th key={j} className="text-left p-2 border-b">{c}</th>)}</tr></thead>
                <tbody>{s.table.rows.map((r, j) => <tr key={j} className="border-b">{r.map((c, k) => <td key={k} className="p-2 align-top">{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      ))}
      {g.faq?.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl md:text-2xl font-semibold text-gray-900 mb-3">Common questions</h2>
          {g.faq.map((q, i) => (
            <div key={i} className="mb-4"><h3 className="font-semibold">{q.q}</h3><p>{q.a}</p></div>
          ))}
        </section>
      )}
      <div className="mt-8 p-4 rounded-lg bg-blue-50">
        <p className="font-semibold">Need a quote?</p>
        <p>Tell us what you need and we will come back with options. <Link to="/contact" className="text-blue-700 hover:underline">Contact Super Merch</Link></p>
      </div>
    </Wrap>
  );
}
