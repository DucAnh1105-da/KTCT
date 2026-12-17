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
  // The app is bundled with esbuild (not Vite's build pipeline), so define
  // Vite's import.meta.env flag explicitly for the production bundle.
  define: {
    "process.env.NODE_ENV": '"production"',
    "import.meta.env.PROD": "true",
  },
  loader: { ".tsx": "tsx", ".ts": "ts", ".css": "css", ".json": "json" },
  logLevel: "info",
});

// Publish static files (PWA manifest, service worker, icons) alongside the app.
const publicDir = path.join(root, "public");
if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, dist, { recursive: true });
}

const html = fs.readFileSync(path.join(root, "index.html"), "utf8")
  .replace('<script type="module" src="/src/main.tsx"></script>', '<script type="module" src="./assets/app.js"></script>')
  .replace("</head>", '  <link rel="stylesheet" href="./assets/app.css">\n  </head>');

fs.writeFileSync(path.join(dist, "index.html"), html, "utf8");

// Fail the build if Vite-only environment references survive the esbuild bundle.
const bundle = fs.readFileSync(path.join(dist, "assets", "app.js"), "utf8");
if (bundle.includes("import.meta.env.PROD")) {
  throw new Error("Production bundle still contains unresolved import.meta.env.PROD.");
}
if (!fs.existsSync(path.join(dist, "manifest.webmanifest")) || !fs.existsSync(path.join(dist, "sw.js"))) {
  throw new Error("PWA static files are missing from dist/.");
}

console.log("Built dist/ with esbuild; production env and PWA assets verified.");
