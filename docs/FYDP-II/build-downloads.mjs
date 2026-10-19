import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(dir, "downloads");
fs.mkdirSync(outDir, { recursive: true });

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inline(s) {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

function mdToHtml(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  let inCode = false;
  let code = [];
  let inUl = false;
  let inOl = false;
  let inTable = false;
  let tableRows = [];

  function closeLists() {
    if (inUl) {
      out.push("</ul>");
      inUl = false;
    }
    if (inOl) {
      out.push("</ol>");
      inOl = false;
    }
  }

  function flushTable() {
    if (!inTable || !tableRows.length) return;
    const rows = tableRows.filter((r) => !/^\s*\|?\s*-+/.test(r));
    out.push("<table>");
    rows.forEach((row, idx) => {
      const cells = row
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split("|")
        .map((c) => c.trim());
      const tag = idx === 0 ? "th" : "td";
      out.push("<tr>" + cells.map((c) => `<${tag}>${inline(c)}</${tag}>`).join("") + "</tr>");
    });
    out.push("</table>");
    tableRows = [];
    inTable = false;
  }

  while (i < lines.length) {
    const line = lines[i];
    if (line.startsWith("```")) {
      closeLists();
      flushTable();
      if (!inCode) {
        inCode = true;
        code = [];
      } else {
        out.push("<pre><code>" + escapeHtml(code.join("\n")) + "</code></pre>");
        inCode = false;
      }
      i++;
      continue;
    }
    if (inCode) {
      code.push(line);
      i++;
      continue;
    }
    if (line.trim().startsWith("|")) {
      closeLists();
      inTable = true;
      tableRows.push(line);
      i++;
      continue;
    }
    if (inTable) flushTable();

    if (/^\s*---\s*$/.test(line)) {
      closeLists();
      out.push("<hr />");
      i++;
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closeLists();
      const n = h[1].length;
      out.push(`<h${n}>${inline(h[2])}</h${n}>`);
      i++;
      continue;
    }
    const ul = line.match(/^\s*[-*]\s+(.*)$/);
    if (ul) {
      if (inOl) {
        out.push("</ol>");
        inOl = false;
      }
      if (!inUl) {
        out.push("<ul>");
        inUl = true;
      }
      out.push("<li>" + inline(ul[1]) + "</li>");
      i++;
      continue;
    }
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ol) {
      if (inUl) {
        out.push("</ul>");
        inUl = false;
      }
      if (!inOl) {
        out.push("<ol>");
        inOl = true;
      }
      out.push("<li>" + inline(ol[1]) + "</li>");
      i++;
      continue;
    }
    closeLists();
    if (!line.trim()) {
      i++;
      continue;
    }
    out.push("<p>" + inline(line) + "</p>");
    i++;
  }
  closeLists();
  flushTable();
  return out.join("\n");
}

const css = `
  :root { --ink:#201E1F; --muted:#5c5856; --line:#e6ddd4; --paper:#fffdf8; --accent:#FF4000; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Calibri, Arial, sans-serif; color: var(--ink); background: var(--paper); margin: 0; }
  .wrap { max-width: 860px; margin: 0 auto; padding: 36px 28px 64px; }
  .toolbar { position: sticky; top: 0; background: #fff; border-bottom: 1px solid var(--line); padding: 12px 28px; display: flex; gap: 12px; align-items: center; }
  .toolbar a, .toolbar button { background: var(--accent); color: #fff; border: 0; padding: 8px 14px; border-radius: 8px; text-decoration: none; font-weight: 600; cursor: pointer; }
  h1 { font-size: 1.8rem; margin: 0 0 8px; }
  h2 { margin-top: 1.6em; border-bottom: 1px solid var(--line); padding-bottom: 4px; }
  h3 { margin-top: 1.2em; }
  p, li { line-height: 1.55; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0 20px; font-size: 0.95rem; }
  th, td { border: 1px solid var(--line); padding: 6px 8px; text-align: left; vertical-align: top; }
  th { background: #f7efe6; }
  pre { background: #201E1F; color: #FEEFDD; padding: 12px 14px; overflow: auto; border-radius: 8px; font-size: 0.85rem; }
  code { font-family: Consolas, "Courier New", monospace; }
  p code { background: #f3eee6; padding: 1px 5px; border-radius: 4px; }
  hr { border: 0; border-top: 1px solid var(--line); margin: 28px 0; }
  .meta { color: var(--muted); margin-bottom: 24px; }
  @media print {
    .toolbar { display: none; }
    body { background: #fff; }
    .wrap { padding: 0; max-width: none; }
    a { color: inherit; text-decoration: none; }
  }
`;

function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>${css}</style>
</head>
<body>
  <div class="toolbar">
    <button onclick="window.print()">Print / Save as PDF</button>
    <a href="./index.html">All downloads</a>
  </div>
  <div class="wrap">
    <p class="meta">AMPNS · University of Southern Punjab · FYDP-II · October 2026</p>
    ${body}
  </div>
</body>
</html>`;
}

const docs = [
  { src: "FYDP-II_Final_Report.md", title: "FYDP-II Final Report", slug: "FYDP-II_Final_Report" },
  { src: "README.md", title: "USB README", slug: "USB_README" },
  { src: "USB_ASSEMBLY_GUIDE.md", title: "USB Assembly Guide", slug: "USB_ASSEMBLY_GUIDE" },
  { src: "DATABASE_NOTES.md", title: "Database / Dataset Notes", slug: "DATABASE_NOTES" },
  { src: "NOTIFICATION_FYDP-II.md", title: "FYDP-II Submission Notification", slug: "NOTIFICATION_FYDP-II" },
];

const indexItems = [];

for (const doc of docs) {
  const md = fs.readFileSync(path.join(dir, doc.src), "utf8");
  const html = page(doc.title, mdToHtml(md));
  const htmlName = `${doc.slug}.html`;
  fs.writeFileSync(path.join(outDir, htmlName), html);
  fs.copyFileSync(path.join(dir, doc.src), path.join(outDir, doc.src));
  indexItems.push({ title: doc.title, html: htmlName, md: doc.src });
}

fs.copyFileSync(path.join(dir, "ampns-schema.sql"), path.join(outDir, "ampns-schema.sql"));
indexItems.push({ title: "Database schema (SQL)", sql: "ampns-schema.sql" });

const index = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>AMPNS FYDP-II downloads</title>
  <style>${css}</style>
</head>
<body>
  <div class="wrap">
    <h1>AMPNS FYDP-II — downloadable files</h1>
    <p>Open an HTML file and use <strong>Print / Save as PDF</strong> for a print-ready copy. Markdown and SQL are the raw files.</p>
    <table>
      <tr><th>Document</th><th>Download / open</th></tr>
      ${indexItems
        .map((item) => {
          const links = [];
          if (item.html) links.push(`<a href="./${item.html}">HTML (print to PDF)</a>`);
          if (item.md) links.push(`<a href="./${item.md}" download>Markdown</a>`);
          if (item.sql) links.push(`<a href="./${item.sql}" download>SQL</a>`);
          return `<tr><td>${escapeHtml(item.title)}</td><td>${links.join(" · ")}</td></tr>`;
        })
        .join("\n")}
    </table>
    <p>Folder on disk: <code>D:\\USP\\docs\\FYDP-II\\downloads</code></p>
  </div>
</body>
</html>`;

fs.writeFileSync(path.join(outDir, "index.html"), index);
console.log("Wrote", outDir);
