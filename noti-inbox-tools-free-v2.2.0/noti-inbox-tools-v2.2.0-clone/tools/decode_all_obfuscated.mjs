/**
 * Decode string table for each js_deob/*.deob.js bundle: strip anti-debug, brute-force
 * array rotation (checksum in IIFE often mismatches), then map every decoder(idx, "key") call.
 *
 * Chạy: node tools/decode_all_obfuscated.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync } from "child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const JS_DEOB = path.join(root, "js_deob");

/** startLine: 1-based first line. endLine: exclusive (same as Array.slice end): last included line L → pass L + 1. */
function sliceLines(lines, startLine1, endLineExclusive1) {
  return lines.slice(startLine1 - 1, endLineExclusive1).join("\n");
}

const BUNDLES = [
  {
    name: "background.deob.js",
    decoder: "_0xb723",
    cacheProp: "Kvmrxs",
    antiDebugReplace: {
      pattern:
        /if \(_0xb723\.pdxDfM === undefined\) \{[\s\S]*?new _0x1d7a00\(_0xb723\)\.YCoujq\(\);\s*_0xb723\.pdxDfM = true;\s*\}/,
      replacement: "if (_0xb723.pdxDfM === undefined) {\n      _0xb723.pdxDfM = true;\n    }",
    },
    parts: [
      { start: 113, end: 208 },
      { start: 997, end: 1003 },
    ],
    validate: "urls",
  },
  {
    name: "utils.deob.js",
    decoder: "_0x1344",
    cacheProp: "PjwwrQ",
    antiDebugReplace: {
      pattern:
        /if \(_0x1344\.pbKdUI === undefined\) \{[\s\S]*?new _0x30b46f\(_0x1344\)\.pRDXnA\(\);\s*_0x1344\.pbKdUI = true;\s*\}/,
      replacement: "if (_0x1344.pbKdUI === undefined) {\n      _0x1344.pbKdUI = true;\n    }",
    },
    parts: [
      { start: 1, end: 96 },
      { start: 112, end: 118 },
    ],
    validate: "score",
  },
  {
    name: "message-sender.deob.js",
    decoder: "_0x51ec",
    cacheProp: "vCZMqa",
    antiDebugReplace: {
      pattern:
        /if \(_0x51ec\.aLizOW === undefined\) \{[\s\S]*?new _0x65edd3\(_0x51ec\)\.XyRxWp\(\);\s*_0x51ec\.aLizOW = true;\s*\}/,
      replacement: "if (_0x51ec.aLizOW === undefined) {\n      _0x51ec.aLizOW = true;\n    }",
    },
    parts: [
      { start: 16, end: 22 },
      { start: 166, end: 261 },
    ],
    validate: "score",
  },
  {
    name: "fb-api.deob.js",
    decoder: "_0x2763",
    cacheProp: "hOzIeh",
    antiDebugReplace: {
      pattern:
        /if \(_0x2763\.vhGkzs === undefined\) \{[\s\S]*?new _0x531c8f\(_0x2763\)\.rdoLmY\(\);\s*_0x2763\.vhGkzs = true;\s*\}/,
      replacement: "if (_0x2763.vhGkzs === undefined) {\n      _0x2763.vhGkzs = true;\n    }",
    },
    parts: [
      { start: 16, end: 22 },
      { start: 1752, end: 1847 },
    ],
    validate: "score",
  },
  {
    name: "sidepanel.deob.js",
    decoder: "_0x1570",
    cacheProp: "mwHdVC",
    antiDebugReplace: {
      pattern:
        /if \(_0x1570\.PRrSFl === undefined\) \{[\s\S]*?new _0x2536ae\(_0x1570\)\.nVoULU\(\);\s*_0x1570\.PRrSFl = true;\s*\}/,
      replacement: "if (_0x1570.PRrSFl === undefined) {\n      _0x1570.PRrSFl = true;\n    }",
    },
    parts: [
      { start: 1, end: 7 },
      { start: 8, end: 103 },
    ],
    validate: "score",
  },
];

function collectCallPairs(source, decoderName) {
  const re = new RegExp(
    "\\b" + decoderName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\((\\d+),\\s*\"([^\"]*)\"\\)",
    "g"
  );
  const pairs = [];
  const seen = new Set();
  let m;
  while ((m = re.exec(source)) !== null) {
    const key = m[1] + "|" + m[2];
    if (!seen.has(key)) {
      seen.add(key);
      pairs.push([Number(m[1]), m[2]]);
    }
  }
  return pairs;
}

function buildRunner(bundle, programCore, pairsJson, decoderName, cacheProp, validate) {
  const tail =
    validate === "urls"
      ? `
const pairs = ${pairsJson};
const urlOk = (s) => typeof s === "string" && /^https?:\\/\\//.test(s);
const dec = ${decoderName};
const cacheProp = ${JSON.stringify(cacheProp)};
let best = { rotationIndex: -1, score: -1 };
const live = _0x3b5d();
const snapshot = live.slice();
const n = snapshot.length;
for (let r = 0; r < n; r++) {
  for (let i = 0; i < n; i++) live[i] = snapshot[(i + r) % n];
  dec[cacheProp] = {};
  try {
    const BUSINESS =
      dec(2286, "r]A[") + dec(267, "x33M") + dec(1130, "tlKy") + dec(840, "6OYd") +
      dec(450, "2D77") + dec(1907, "kqd6");
    const ORIGIN =
      dec(1730, "@EeE") + dec(316, "P1dH") + dec(1911, "LWwy") + dec(435, "*siR") +
      dec(1440, "(iBK");
    if (urlOk(BUSINESS) && urlOk(ORIGIN)) {
      best = { rotationIndex: r, BUSINESS_API_URL: BUSINESS, ORIGIN_API_URL: ORIGIN };
      break;
    }
  } catch (_) {}
}
if (best.rotationIndex < 0) throw new Error("background: no valid URL rotation");
for (let i = 0; i < n; i++) live[i] = snapshot[(i + best.rotationIndex) % n];
dec[cacheProp] = {};
const out = { rotationIndex: best.rotationIndex, BUSINESS_API_URL: best.BUSINESS_API_URL, ORIGIN_API_URL: best.ORIGIN_API_URL, strings: {} };
for (const [a, b] of pairs) {
  try { out.strings[a + "|" + b] = dec(a, b); } catch (e) { out.strings[a + "|" + b] = "<error>"; }
}
console.log(JSON.stringify(out));
`
      : `
const pairs = ${pairsJson};
const sample = pairs.length > 400 ? pairs.slice(0, 400) : pairs;
const dec = ${decoderName};
const cacheProp = ${JSON.stringify(cacheProp)};
const arrFn = ${decoderName === "_0x51ec" ? "_0x540a" : decoderName === "_0x2763" ? "_0x3469" : decoderName === "_0x1344" ? "_0x2af9" : decoderName === "_0x1570" ? "_0x16df" : "_0x3b5d"};
const live = arrFn();
const snapshot = live.slice();
const n = snapshot.length;
function scoreRotation(r) {
  for (let i = 0; i < n; i++) live[i] = snapshot[(i + r) % n];
  dec[cacheProp] = {};
  let https = 0, fb = 0, graph = 0, chrome = 0;
  for (const [a, b] of sample) {
    try {
      const s = dec(a, b);
      if (typeof s !== "string") continue;
      if (/^https?:\\/\\//.test(s)) https++;
      if (s.includes("facebook") || s.includes("fbcdn")) fb++;
      if (s.includes("graph")) graph++;
      if (s.includes("chrome")) chrome++;
    } catch (_) {}
  }
  return https * 10000 + fb * 100 + graph * 50 + chrome * 10;
}
let bestR = 0, bestS = -1;
for (let r = 0; r < n; r++) {
  const s = scoreRotation(r);
  if (s > bestS) { bestS = s; bestR = r; }
}
for (let i = 0; i < n; i++) live[i] = snapshot[(i + bestR) % n];
dec[cacheProp] = {};
const out = { rotationIndex: bestR, score: bestS, strings: {} };
for (const [a, b] of pairs) {
  try { out.strings[a + "|" + b] = dec(a, b); } catch (e) { out.strings[a + "|" + b] = "<error>"; }
}
console.log(JSON.stringify(out));
`;

  // background runner references _0x3b5d explicitly in tail — programCore must define it
  if (validate === "urls" && !programCore.includes("function _0x3b5d")) {
    throw new Error("background: expected _0x3b5d in program");
  }
  if (validate === "score") {
    const arrName =
      decoderName === "_0x51ec"
        ? "_0x540a"
        : decoderName === "_0x2763"
          ? "_0x3469"
          : decoderName === "_0x1344"
            ? "_0x2af9"
            : decoderName === "_0x1570"
              ? "_0x16df"
              : "_0x3b5d";
    if (!programCore.includes("function " + arrName)) {
      throw new Error(bundle.name + ": expected " + arrName + " in program");
    }
  }

  return programCore + "\n" + tail;
}

function main() {
  const manifest = {};
  const outPath = path.join(root, "tools", "decoded_all_strings.json");

  for (const bundle of BUNDLES) {
    const filePath = path.join(JS_DEOB, bundle.name);
    const raw = fs.readFileSync(filePath, "utf8");
    const lines = raw.split(/\r?\n/);

    let core = bundle.parts.map((p) => sliceLines(lines, p.start, p.end)).join("\n\n");
    core = core.replace(bundle.antiDebugReplace.pattern, bundle.antiDebugReplace.replacement);

    const pairs = collectCallPairs(raw, bundle.decoder);
    const pairsJson = JSON.stringify(pairs);

    const program = buildRunner(
      bundle,
      core,
      pairsJson,
      bundle.decoder,
      bundle.cacheProp,
      bundle.validate
    );

    const tmp = path.join(root, "tools", "_decode_runner_all.cjs");
    fs.writeFileSync(tmp, program, "utf8");

    let jsonStr;
    try {
      jsonStr = execSync(`node "${tmp}"`, {
        encoding: "utf8",
        maxBuffer: 50 * 1024 * 1024,
        timeout: 600000,
      });
    } catch (e) {
      console.error(bundle.name, e.stderr || e.message);
      throw e;
    }

    const parsed = JSON.parse(jsonStr.trim());
    manifest[bundle.name] = {
      rotationIndex: parsed.rotationIndex,
      pairCount: pairs.length,
      ...(parsed.score !== undefined ? { score: parsed.score } : {}),
      ...(parsed.BUSINESS_API_URL ? { BUSINESS_API_URL: parsed.BUSINESS_API_URL, ORIGIN_API_URL: parsed.ORIGIN_API_URL } : {}),
      strings: parsed.strings,
    };
    console.log(bundle.name, "rotation", parsed.rotationIndex, "pairs", pairs.length);
  }

  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2), "utf8");
  console.log("Wrote", outPath);
}

main();
