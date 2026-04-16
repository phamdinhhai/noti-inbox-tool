import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const sourceRoot = root;
const cloneName = "noti-inbox-tools-free-v2.2.0-clone-deob-all";
const targetRoot = path.join(root, cloneName);

const mapPath = path.join(root, "tools", "decoded_all_strings.json");
const deobDir = path.join(root, "js_deob");

const BUNDLES = [
  { deob: "background.deob.js", target: "background.js", decoder: "_0xb723" },
  { deob: "sidepanel.deob.js", target: "sidepanel.js", decoder: "_0x1570" },
  { deob: "message-sender.deob.js", target: "message-sender.js", decoder: "_0x51ec" },
  { deob: "fb-api.deob.js", target: "fb-api.js", decoder: "_0x2763" },
  { deob: "utils.deob.js", target: "utils.js", decoder: "_0x1344" },
];

function rmrf(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function copyDirFiltered(src, dst) {
  ensureDir(dst);
  const entries = fs.readdirSync(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === cloneName || entry.name === "noti-inbox-tools-free-v2.2.0-clone") {
        continue;
      }
      copyDirFiltered(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function stripInlineComments(jsonText) {
  return jsonText
    .split(/\r?\n/)
    .filter((line) => !line.trimStart().startsWith("//"))
    .join("\n");
}

function loadDecodedManifest() {
  const raw = fs.readFileSync(mapPath, "utf8");
  return JSON.parse(stripInlineComments(raw));
}

function toSafeLiteral(s) {
  return JSON.stringify(String(s));
}

function replaceDecoderCalls(code, decoderName, stringMap) {
  const callRegex = new RegExp(
    `\\b${decoderName.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\((\\d+),\\s*([\"'])([\\s\\S]*?)\\2\\)`,
    "g"
  );

  let replaced = 0;
  const output = code.replace(callRegex, (full, idx, _q, keyRaw) => {
    const dictKey = `${idx}|${keyRaw}`;
    if (!Object.prototype.hasOwnProperty.call(stringMap, dictKey)) {
      return full;
    }
    replaced += 1;
    return toSafeLiteral(stringMap[dictKey]);
  });

  return { output, replaced };
}

function neutralizeAntiDebug(code) {
  return code
    .replace(/\bdebugger\s*;?/g, "")
    .replace(/console\s*\[\s*["'](log|warn|error|info|trace)["']\s*\]\s*\(/g, "console.$1(");
}

function cleanupDeobArtifacts(code, decoderName) {
  let out = code;

  // Remove initial rotation IIFE if present; strings are already inlined.
  out = out.replace(
    /\(function\s*\(\s*stringArrayFunction\s*,[\s\S]*?\}\)\(\s*_[A-Za-z0-9$]+\s*,\s*\d+\s*\);?/,
    ""
  );

  // Try removing decoder + array function blocks when fully inlined.
  const decoderFn = new RegExp(`function\\s+${decoderName.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\s*\\([\\s\\S]*?\\n\\}`, "g");
  out = out.replace(decoderFn, "");

  out = out
    .replace(/function\s+_0x[0-9a-f]+\s*\([\s\S]*?\{[\s\S]*?return\s+_0x[0-9a-f]+\([\s\S]*?\}\n/g, "")
    .replace(/\n{3,}/g, "\n\n");

  return out;
}

function buildPlainFiles(manifest) {
  const jsTargetDir = path.join(targetRoot, "js");
  ensureDir(jsTargetDir);

  const summary = {};

  for (const item of BUNDLES) {
    const srcPath = path.join(deobDir, item.deob);
    let code = fs.readFileSync(srcPath, "utf8");

    const bundleObj = manifest[item.deob];
    if (!bundleObj || !bundleObj.strings) {
      throw new Error(`Missing decoded strings for ${item.deob}`);
    }

    const beforeLen = code.length;
    const { output, replaced } = replaceDecoderCalls(code, item.decoder, bundleObj.strings);
    code = output;
    code = neutralizeAntiDebug(code);
    code = cleanupDeobArtifacts(code, item.decoder);

    const unresolvedRegex = new RegExp(`\\b${item.decoder.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\((\\d+),\\s*([\"'])`, "g");
    const unresolved = (code.match(unresolvedRegex) || []).length;

    const banner = [
      "/*",
      ` * Plain-deob build for ${item.target}`,
      ` * Source: js_deob/${item.deob}`,
      ` * Decoder calls replaced: ${replaced}`,
      ` * Remaining decoder calls: ${unresolved}`,
      " */",
      "",
    ].join("\n");

    const finalCode = banner + code.trim() + "\n";
    fs.writeFileSync(path.join(jsTargetDir, item.target), finalCode, "utf8");

    summary[item.target] = {
      source: item.deob,
      replacedCalls: replaced,
      remainingDecoderCalls: unresolved,
      inputBytes: beforeLen,
      outputBytes: finalCode.length,
    };
  }

  return summary;
}

function main() {
  const manifest = loadDecodedManifest();

  rmrf(targetRoot);
  copyDirFiltered(sourceRoot, targetRoot);

  const summary = buildPlainFiles(manifest);

  const reportPath = path.join(targetRoot, "tools", "deob_plain_report.json");
  ensureDir(path.dirname(reportPath));
  fs.writeFileSync(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        cloneFolder: cloneName,
        summary,
      },
      null,
      2
    ),
    "utf8"
  );

  console.log(`Created: ${targetRoot}`);
  console.log(`Report:  ${reportPath}`);
  console.log(JSON.stringify(summary, null, 2));
}

main();
