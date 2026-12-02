import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const shotDir = path.join(dir, "screenshots");

function dataUri(filePath) {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const mime = ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/png";
  return `data:${mime};base64,${buf.toString("base64")}`;
}

const css = fs.readFileSync(path.join(dir, "_report_head.css"), "utf8");
let body = ["_front.html", "_ch1-4.html", "_ch5-11.html"]
  .map((name) => fs.readFileSync(path.join(dir, name), "utf8"))
  .join("\n");

const replacements = {
  "{{LOGO}}": dataUri(path.join(dir, "usp-logo-square.png")),
  "{{FIG4}}": dataUri(path.join(shotDir, "fig-05-home-login.png")),
  "{{FIG5}}": dataUri(path.join(shotDir, "fig-14-register.png")),
  "{{FIG6}}": dataUri(path.join(shotDir, "fig-06-admin-dashboard.png")),
  "{{FIG7}}": dataUri(path.join(shotDir, "fig-07-verify-users.png")),
  "{{FIG8}}": dataUri(path.join(shotDir, "fig-08-alumni-directory.png")),
  "{{FIG9}}": dataUri(path.join(shotDir, "fig-13-profile.png")),
  "{{FIG10}}": dataUri(path.join(shotDir, "fig-09-jobs.png")),
  "{{FIG11}}": dataUri(path.join(shotDir, "fig-10-events.png")),
  "{{FIG12}}": dataUri(path.join(shotDir, "fig-11-mentorship.png")),
  "{{FIG13}}": dataUri(path.join(shotDir, "fig-12-reports.png")),
};

for (const [token, uri] of Object.entries(replacements)) {
  if (!body.includes(token)) {
    console.error("Missing placeholder", token);
    process.exit(1);
  }
  body = body.split(token).join(uri);
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Alumni Management and Networking System — FYDP Report</title>
  <style>
${css}
  </style>
</head>
<body>
${body}
</body>
</html>
`;

const out = path.join(dir, "FYDP-II_Final_Report.html");
fs.writeFileSync(out, html);
console.log("Wrote", out, "bytes", html.length);
for (const token of Object.keys(replacements)) {
  if (html.includes(token)) {
    console.error("Unreplaced", token);
    process.exit(1);
  }
}
