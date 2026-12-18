import PropTypes from "prop-types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// NVIDIA's replies come back as markdown (tables for price breakdowns, bold
// for emphasis, bullet lists) — rendering it as plain text left literal
// "| Product | Price |" table syntax on screen instead of an actual table.
// ReactMarkdown adds a syntax-tree node that must not reach DOM elements.
function domProps(properties) {
  const attributes = { ...properties };
  delete attributes.node;
  return attributes;
}

const components = {
  p: (props) => <p className="mb-2 last:mb-0" {...domProps(props)} />,
  strong: (props) => <strong className="font-semibold text-gray-900" {...domProps(props)} />,
  ul: (props) => <ul className="my-2 ml-4 list-disc space-y-1" {...domProps(props)} />,
  ol: (props) => <ol className="my-2 ml-4 list-decimal space-y-1" {...domProps(props)} />,
  li: (props) => <li {...domProps(props)} />,
  a: (props) => (
    <a className="text-primary underline underline-offset-2" target="_blank" rel="noreferrer" {...domProps(props)} />
  ),
  table: (props) => (
    <div className="my-2 overflow-x-auto rounded-lg border border-gray-200">
      <table className="min-w-full text-xs" {...domProps(props)} />
    </div>
  ),
  thead: (props) => <thead className="bg-gray-50" {...domProps(props)} />,
  th: (props) => (
    <th className="border-b border-gray-200 px-2 py-1.5 text-left font-semibold text-gray-700" {...domProps(props)} />
  ),
  td: (props) => <td className="border-b border-gray-100 px-2 py-1.5" {...domProps(props)} />,
  code: (props) => (
    <code className="rounded bg-gray-100 px-1 py-0.5 text-[0.85em]" {...domProps(props)} />
  ),
  h1: (props) => <p className="mt-2 mb-1 text-base font-semibold" {...domProps(props)} />,
  h2: (props) => <p className="mt-2 mb-1 text-base font-semibold" {...domProps(props)} />,
  h3: (props) => <p className="mt-2 mb-1 text-sm font-semibold" {...domProps(props)} />,
};

export default function MarkdownMessage({ text, className = "" }) {
  if (!text) return null;
  return (
    <div className={`text-sm leading-relaxed ${className}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
}

MarkdownMessage.propTypes = {
  text: PropTypes.string,
  className: PropTypes.string,
};
