import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const targetDir = path.join(root, "noti-inbox-tools-free-v2.2.0-clone-deob-all", "js");

function concatStringLiterals(code) {
  let prev;
  let out = code;
  const dbl = /"([^"\\]*(?:\\.[^"\\]*)*)"\s*\+\s*"([^"\\]*(?:\\.[^"\\]*)*)"/g;
  const sgl = /'([^'\\]*(?:\\.[^'\\]*)*)'\s*\+\s*'([^'\\]*(?:\\.[^'\\]*)*)'/g;
  do {
    prev = out;
    out = out.replace(dbl, (_m, a, b) => JSON.stringify(a + b));
    out = out.replace(sgl, (_m, a, b) => JSON.stringify(a + b));
  } while (out !== prev);
  return out;
}

function renameObfuscatedIdentifiers(code) {
  const matches = code.match(/\b_0x[0-9a-f]+\b/g) || [];
  const unique = Array.from(new Set(matches));
  const map = new Map();
  let i = 1;
  for (const name of unique) {
    map.set(name, `__obf${i++}`);
  }
  let out = code;
  for (const [from, to] of map.entries()) {
    const re = new RegExp(`\\b${from}\\b`, "g");
    out = out.replace(re, to);
  }
  return out;
}

function processFile(filePath) {
  let code = fs.readFileSync(filePath, "utf8");
  code = concatStringLiterals(code);
  code = renameObfuscatedIdentifiers(code);
  return code;
}

function main() {
  const files = fs.readdirSync(targetDir).filter((f) => f.endsWith(".js"));
  for (const file of files) {
    const fullPath = path.join(targetDir, file);
    const updated = processFile(fullPath);
    fs.writeFileSync(fullPath, updated, "utf8");
  }
  console.log(`Post-processed ${files.length} files in ${targetDir}`);
}

main();
