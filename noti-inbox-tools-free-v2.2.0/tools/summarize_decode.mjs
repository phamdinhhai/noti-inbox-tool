/**
 * Thống kê decoded_all_strings.json: số cặp, tỷ lệ <error>, ghi tools/decode_stats.json
 * Chạy: node tools/summarize_decode.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const decodedPath = path.join(root, "tools", "decoded_all_strings.json");

const raw = fs.readFileSync(decodedPath, "utf8");
const manifest = JSON.parse(raw);
const stats = {};

for (const [name, bundle] of Object.entries(manifest)) {
  const strings = bundle.strings || {};
  const keys = Object.keys(strings);
  const errors = keys.filter((k) => strings[k] === "<error>").length;
  stats[name] = {
    rotationIndex: bundle.rotationIndex,
    pairCount: bundle.pairCount ?? keys.length,
    decodedKeys: keys.length,
    errorCount: errors,
    errorRate: keys.length ? Math.round((errors / keys.length) * 10000) / 100 : 0,
    hasBusinessUrls: Boolean(bundle.BUSINESS_API_URL),
  };
}

const outPath = path.join(root, "tools", "decode_stats.json");
fs.writeFileSync(outPath, JSON.stringify(stats, null, 2), "utf8");
console.log(JSON.stringify(stats, null, 2));
console.log("Wrote", outPath);
