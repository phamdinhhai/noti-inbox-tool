/**
 * Trích _0x3b5d + _0xb723 từ js_deob/background.deob.js, thử mọi góc xoay mảng
 * (checksum 596636 trong IIFE có thể không khớp bản deob) và chọn rotation
 * cho ra URL https hợp lệ.
 *
 * Chạy: node tools/decode_strings.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const BG = path.join(root, "js_deob", "background.deob.js");

function sliceLines(lines, start1, end1Inclusive) {
  return lines.slice(start1 - 1, end1Inclusive).join("\n");
}

function main() {
  const raw = fs.readFileSync(BG, "utf8");
  const lines = raw.split(/\r?\n/);

  const B723_START = 113;
  const B723_END = 208;
  const ARR_START = 997;
  const ARR_END = 1003;

  const block3b5d = sliceLines(lines, ARR_START, ARR_END);
  let blockB723 = sliceLines(lines, B723_START, B723_END);
  blockB723 = blockB723.replace(
    /if \(_0xb723\.pdxDfM === undefined\) \{[\s\S]*?new _0x1d7a00\(_0xb723\)\.YCoujq\(\);\s*_0xb723\.pdxDfM = true;\s*\}/,
    "if (_0xb723.pdxDfM === undefined) {\n      _0xb723.pdxDfM = true;\n    }"
  );

  const tail = `
const live = _0x3b5d();
const snapshot = live.slice();
const n = snapshot.length;
const urlOk = (s) => typeof s === "string" && /^https?:\\/\\//.test(s);

for (let r = 0; r < n; r++) {
  for (let i = 0; i < n; i++) {
    live[i] = snapshot[(i + r) % n];
  }
  _0xb723.Kvmrxs = {};
  try {
    const BUSINESS_API_URL =
      _0xb723(2286, "r]A[") +
      _0xb723(267, "x33M") +
      _0xb723(1130, "tlKy") +
      _0xb723(840, "6OYd") +
      _0xb723(450, "2D77") +
      _0xb723(1907, "kqd6");
    const ORIGIN_API_URL =
      _0xb723(1730, "@EeE") +
      _0xb723(316, "P1dH") +
      _0xb723(1911, "LWwy") +
      _0xb723(435, "*siR") +
      _0xb723(1440, "(iBK");
    if (urlOk(BUSINESS_API_URL) && urlOk(ORIGIN_API_URL)) {
      const out = {
        rotationIndex: r,
        BUSINESS_API_URL,
        ORIGIN_API_URL,
        sample: {
          graphPrefix: _0xb723(1793, "irf5") + _0xb723(1747, "EOat"),
        },
      };
      console.log(JSON.stringify(out, null, 2));
      process.exit(0);
    }
  } catch (_) {
    /* rotation khác */
  }
}
throw new Error("decode_strings: no rotation produced valid URL constants");
`;

  const program = `${block3b5d}

${blockB723}

${tail}`;

  const outFile = path.join(root, "tools", "decoded_background_constants.json");
  const jsCheck = path.join(root, "tools", "_generated_decode_runner.cjs");
  fs.writeFileSync(jsCheck, program, "utf8");

  let json;
  try {
    json = execSync(`node "${jsCheck}"`, {
      encoding: "utf8",
      maxBuffer: 10 * 1024 * 1024,
      timeout: 300000,
    });
  } catch (e) {
    console.error(e.stderr || e.message);
    process.exit(1);
  }

  fs.writeFileSync(outFile, json, "utf8");
  console.log("Wrote:", outFile);
  console.log(json);
}

main();
