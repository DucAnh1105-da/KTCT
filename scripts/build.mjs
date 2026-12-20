import fs from "node:fs";
import path from "node:path";
import { build } from "esbuild";

const root = process.cwd();
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, "assets"), { recursive: true });

const result = await build({
  entryPoints: [path.join(root, "src/main.tsx")],
  entryNames: "app-[hash]",
  bundle: true,
  outdir: path.join(dist, "assets"),
  format: "esm",
  platform: "browser",
  target: ["es2020"],
  jsx: "automatic",
  minify: true,
  sourcemap: false,
  metafile: true,
  define: {
    "process.env.NODE_ENV": '"production"',
    "import.meta.env.PROD": "true",
  },
  loader: { ".tsx": "tsx", ".ts": "ts", ".css": "css", ".json": "json" },
  logLevel: "info",
});

const jsEntry = Object.entries(result.metafile.outputs)
  .find(([file, meta]) => file.endsWith(".js") && meta.entryPoint?.endsWith("src/main.tsx"));
if (!jsEntry) throw new Error("Could not locate the hashed application JavaScript bundle.");

const jsPath = path.relative(dist, path.resolve(root, jsEntry[0])).split(path.sep).join("/");
const cssBundle = jsEntry[1].cssBundle;
if (!cssBundle) throw new Error("Could not locate the extracted application CSS bundle.");
const cssPath = path.relative(dist, path.resolve(root, cssBundle)).split(path.sep).join("/");

// Publish static files (PWA manifest, service worker, icons) alongside the app.
const publicDir = path.join(root, "public");
if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, dist, { recursive: true });
}

let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
html = html.replace(
  /<script type="module" src="[^"]+"><\/script>/,
  `<script type="module" src="./${jsPath}"></script>`,
);
html = html.replace("</head>", `  <link rel="stylesheet" href="./${cssPath}">\n  </head>`);
fs.writeFileSync(path.join(dist, "index.html"), html, "utf8");

// Fail the build if the production bundle or PWA assets are incomplete.
const bundle = fs.readFileSync(path.join(dist, jsPath), "utf8");
if (bundle.includes("import.meta.env.PROD")) {
  throw new Error("Production bundle still contains unresolved import.meta.env.PROD.");
}
if (!fs.existsSync(path.join(dist, cssPath))) {
  throw new Error("Extracted application CSS bundle is missing.");
}
if (!fs.existsSync(path.join(dist, "manifest.webmanifest")) || !fs.existsSync(path.join(dist, "sw.js"))) {
  throw new Error("PWA static files are missing from dist/.");
}

console.log(`Built dist/ with content-hashed assets: ${jsPath}, ${cssPath}`);
