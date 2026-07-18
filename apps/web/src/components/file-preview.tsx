"use client";

/**
 * Tiny type-aware preview: Markdown gets a minimal rich render (headings,
 * paragraphs, bullets, bold), CSV becomes a table, anything else is
 * monospace text. Deliberately dependency-free for the prototype.
 */
import type { SessionFile } from "@/lib/domain";

export function FilePreview({ file }: { file: SessionFile }) {
  if (file.path.endsWith(".md")) return <Markdown text={file.content} />;
  if (file.path.endsWith(".csv")) return <Csv text={file.content} />;
  return <pre className="whitespace-pre-wrap font-mono text-[12.5px]">{file.content}</pre>;
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.trim().split(/\n{2,}/);
  return (
    <div className="max-w-[66ch] font-serif text-[14.5px] leading-[1.65]">
      {blocks.map((b, i) => {
        if (b.startsWith("### ")) return <h5 key={i} className="mb-1 mt-3 text-[14px] font-semibold">{inline(b.slice(4))}</h5>;
        if (b.startsWith("## ")) return <h4 key={i} className="mb-1.5 mt-3.5 text-[14.5px] font-semibold">{inline(b.slice(3))}</h4>;
        if (b.startsWith("# ")) return <h3 key={i} className="mb-1.5 mt-4 text-[15.5px] font-semibold first:mt-0">{inline(b.slice(2))}</h3>;
        if (/^[-*] /m.test(b))
          return (
            <ul key={i} className="mb-3 list-disc pl-5">
              {b.split("\n").filter((l) => /^[-*] /.test(l)).map((l, j) => (
                <li key={j}>{inline(l.slice(2))}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="mb-3">
            {inline(b.replace(/\n/g, " "))}
          </p>
        );
      })}
    </div>
  );
}

function inline(s: string): React.ReactNode {
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <span key={i}>{p}</span>
  );
}

function Csv({ text }: { text: string }) {
  const rows = text.trim().split("\n").map((line) => {
    const out: string[] = [];
    let cur = "";
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === "," && !q) {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  });
  const [head, ...body] = rows;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i} className="border-b px-2 py-1.5 text-left font-semibold uppercase tracking-wide text-[10.5px] text-muted-foreground">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className="border-b px-2 py-1.5 align-top">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
