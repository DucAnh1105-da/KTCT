import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd();
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "assets"), { recursive: true });

await build({
  entryPoints: [path.join(root, "src/main.tsx")],
  entryNames: "app",
  bundle: true,
  outdir: path.join(dist, "assets"),
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  jsx: "automatic",
  minify: true,
  sourcemap: false,
  define: { "process.env.NODE_ENV": '"production"' },
  loader: { ".tsx": "tsx", ".ts": "ts", ".css": "css", ".json": "json" },
  logLevel: "info",
});

const html = fs.readFileSync(path.join(root, "index.html"), "utf8")
  .replace('<script type="module" src="/src/main.tsx"></script>', '<script type="module" src="./assets/app.js"></script>')
  .replace("</head>", '  <link rel="stylesheet" href="./assets/app.css">\n  </head>');

fs.writeFileSync(path.join(dist, "index.html"), html, "utf8");
console.log("Built dist/ with esbuild.");
