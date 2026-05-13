#!/usr/bin/env node
/**
 * generate-win-icon.js
 * Converts src/assets/logo.png → win-icon.ico
 *
 * Run once:  node scripts/generate-win-icon.js
 * Requires:  npm install -D png-to-ico
 */

import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

async function main() {
  try {
    const pngToIco = (await import("png-to-ico")).default;
    const pngPath  = path.join(root, "src", "assets", "logo.png");
    const icoPath  = path.join(root, "win-icon.ico");

    const buf = await pngToIco(pngPath);
    writeFileSync(icoPath, buf);
    console.log("✅  win-icon.ico created at project root");
  } catch (e) {
    console.error("❌  Failed:", e.message);
    console.log("\nManual option:");
    console.log("  1. Go to https://icoconvert.com");
    console.log("  2. Upload src/assets/logo.png");
    console.log("  3. Download as win-icon.ico → place in project root");
  }
}

main();
