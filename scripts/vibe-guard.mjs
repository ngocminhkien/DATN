import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(SCRIPT_DIR, "..");
const GUARDRAILS_PATH = path.join(ROOT_DIR, ".agents", "guardrails.json");

function loadJsonFile(filePath) {
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function walkFiles(dirPath, ignoreDirs, results = []) {
  if (!fs.existsSync(dirPath)) {
    return results;
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (ignoreDirs.includes(entry.name)) {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, ignoreDirs, results);
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function getGitTouchedFiles() {
  try {
    const output = execSync("git status --porcelain", {
      cwd: ROOT_DIR,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const touched = [];
    const lines = output.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      const status = line.slice(0, 2);
      if (status.includes("D")) {
        continue;
      }
      let relPath = line.slice(3).trim();
      if (relPath.includes(" -> ")) {
        relPath = relPath.split(" -> ").pop().trim();
      }
      relPath = relPath.replace(/^"+|"+$/g, "");
      const absPath = path.resolve(ROOT_DIR, relPath);
      if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
        touched.push(absPath);
      }
    }
    return touched;
  } catch {
    return [];
  }
}

function detectCommentsInContent(content, ext, allowFirstLineShebang) {
  const violations = [];
  const lines = content.split(/\r?\n/);

  if (ext === ".py") {
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      if (idx === 0 && allowFirstLineShebang && line.startsWith("#!")) {
        continue;
      }
      let inSingle = false;
      let inDouble = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        const prev = i > 0 ? line[i - 1] : "";
        if (ch === "'" && !inDouble && prev !== "\\") {
          inSingle = !inSingle;
        } else if (ch === '"' && !inSingle && prev !== "\\") {
          inDouble = !inDouble;
        } else if (ch === "#" && !inSingle && !inDouble) {
          violations.push({
            line: idx + 1,
            snippet: line.slice(i).trim().slice(0, 80),
          });
          break;
        }
      }
    }
    return violations;
  }

  if (ext === ".html") {
    for (let idx = 0; idx < lines.length; idx++) {
      if (lines[idx].includes("<!--")) {
        violations.push({
          line: idx + 1,
          snippet: lines[idx].trim().slice(0, 80),
        });
      }
    }
    return violations;
  }

  const supportsLineComments = ext !== ".css";
  let state = "CODE";
  let lineNum = 1;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = i + 1 < content.length ? content[i + 1] : "";
    const prev = i > 0 ? content[i - 1] : "";

    if (ch === "\n") {
      lineNum++;
      continue;
    }

    if (i === 0 && allowFirstLineShebang && ch === "#" && next === "!") {
      while (i < content.length && content[i] !== "\n") {
        i++;
      }
      lineNum++;
      continue;
    }

    if (state === "CODE") {
      if (ch === "'" && prev !== "\\") {
        state = "SINGLE_QUOTE";
      } else if (ch === '"' && prev !== "\\") {
        state = "DOUBLE_QUOTE";
      } else if (ch === "`" && prev !== "\\") {
        state = "TEMPLATE_QUOTE";
      } else if (
        supportsLineComments &&
        ch === "/" &&
        next === "/" &&
        prev !== ":" &&
        prev !== "\\"
      ) {
        const lineText = lines[lineNum - 1] || "";
        violations.push({
          line: lineNum,
          snippet: lineText.trim().slice(0, 80),
        });
        while (i < content.length && content[i] !== "\n") {
          i++;
        }
        lineNum++;
      } else if (ch === "/" && next === "*" && prev !== "\\") {
        const lineText = lines[lineNum - 1] || "";
        violations.push({
          line: lineNum,
          snippet: lineText.trim().slice(0, 80),
        });
        i += 2;
        while (
          i < content.length &&
          !(content[i] === "*" && content[i + 1] === "/")
        ) {
          if (content[i] === "\n") {
            lineNum++;
          }
          i++;
        }
        i++;
      }
    } else if (state === "SINGLE_QUOTE") {
      if (ch === "'" && prev !== "\\") {
        state = "CODE";
      }
    } else if (state === "DOUBLE_QUOTE") {
      if (ch === '"' && prev !== "\\") {
        state = "CODE";
      }
    } else if (state === "TEMPLATE_QUOTE") {
      if (ch === "`" && prev !== "\\") {
        state = "CODE";
      }
    }
  }

  return violations;
}

function checkZeroComments(config, targetFiles) {
  const errors = [];
  if (!config.zeroCommentPolicy?.enabled) {
    return errors;
  }
  const allowedExts = new Set(config.zeroCommentPolicy.extensions || []);
  const allowShebang = Boolean(config.zeroCommentPolicy.allowFirstLineShebang);

  for (const filePath of targetFiles) {
    const ext = path.extname(filePath).toLowerCase();
    if (!allowedExts.has(ext)) {
      continue;
    }
    const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, "/");
    const content = fs.readFileSync(filePath, "utf8");
    const found = detectCommentsInContent(content, ext, allowShebang);
    for (const item of found) {
      errors.push(
        `[ZERO-COMMENT] ${relPath}:${item.line} -> Cấm viết comment trong code: "${item.snippet}"`
      );
    }
  }
  return errors;
}

function checkBlindNaming(config) {
  const errors = [];
  if (!config.blindContextNaming?.enabled) {
    return errors;
  }
  const forbidden = (config.blindContextNaming.forbiddenTokens || []).map((t) =>
    t.toLowerCase()
  );
  const ignoreDirs = config.zeroCommentPolicy?.ignoreDirectories || [];
  const scanRoots = config.blindContextNaming.scanRoots || ["src"];

  for (const rootName of scanRoots) {
    const rootPath = path.join(ROOT_DIR, rootName);
    const files = walkFiles(rootPath, ignoreDirs);
    for (const filePath of files) {
      const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, "/");
      const segments = relPath
        .toLowerCase()
        .split(/[\/\\._-]+/)
        .filter(Boolean);
      for (const token of forbidden) {
        const cleanToken = token.replace(/^_+|_+$/g, "");
        if (segments.includes(cleanToken)) {
          errors.push(
            `[BLIND-NAMING] ${relPath} -> Tên file/thư mục chứa từ khóa cấm làm lộ ngữ cảnh ("${token}"). Hãy đặt tên miền tự nhiên.`
          );
          break;
        }
      }
    }
  }
  return errors;
}

function checkFeatureIsolation(config) {
  const errors = [];
  if (!config.featureIsolation?.enabled) {
    return errors;
  }
  const featureRootRel = config.featureIsolation.featureRoot || "src/features";
  const featureRootAbs = path.join(ROOT_DIR, featureRootRel);
  if (!fs.existsSync(featureRootAbs)) {
    return errors;
  }

  const ignoreDirs = config.zeroCommentPolicy?.ignoreDirectories || [];
  const allSrcFiles = walkFiles(path.join(ROOT_DIR, "src"), ignoreDirs);
  const importRegex =
    /(?:import\s+[\s\S]*?\s+from\s+|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g;

  for (const filePath of allSrcFiles) {
    const ext = path.extname(filePath).toLowerCase();
    if (![".ts", ".tsx", ".js", ".jsx", ".mjs"].includes(ext)) {
      continue;
    }
    const relFile = path.relative(ROOT_DIR, filePath).replace(/\\/g, "/");
    const currentFeatureMatch = relFile.match(/^src\/features\/([^/]+)\//);
    const currentFeature = currentFeatureMatch ? currentFeatureMatch[1] : null;

    const content = fs.readFileSync(filePath, "utf8");
    let match;
    while ((match = importRegex.exec(content)) !== null) {
      const spec = match[1];
      const featureImportMatch = spec.match(
        /(?:^@\/features\/|^src\/features\/|\/features\/)([^/]+)\/(.+)$/
      );
      if (featureImportMatch) {
        const targetFeature = featureImportMatch[1];
        const internalSubpath = featureImportMatch[2];
        const isPublicIndex = /^index(\.(ts|tsx|js|jsx))?$/.test(
          internalSubpath
        );
        if (targetFeature !== currentFeature && !isPublicIndex) {
          errors.push(
            `[FEATURE-ISOLATION] ${relFile} -> Import xuyên thủng nội bộ tính năng "${targetFeature}/${internalSubpath}". Chỉ được import qua index public contract.`
          );
        }
      }
    }
  }
  return errors;
}

function checkFeatureMap(config) {
  const errors = [];
  if (!config.featureMapContract?.enabled) {
    return errors;
  }
  const mapPath = path.join(
    ROOT_DIR,
    config.featureMapContract.mapFile || "feature-map.json"
  );
  const mdPath = path.join(
    ROOT_DIR,
    config.featureMapContract.markdownFile || "FEATURE_MAP.md"
  );

  if (!fs.existsSync(mapPath)) {
    errors.push(`[FEATURE-MAP] Thiếu file cấu trúc ${config.featureMapContract.mapFile}`);
    return errors;
  }
  if (!fs.existsSync(mdPath)) {
    errors.push(`[FEATURE-MAP] Thiếu file tài liệu ${config.featureMapContract.markdownFile}`);
  }

  const mapData = loadJsonFile(mapPath);
  if (!mapData || !Array.isArray(mapData.screens) || mapData.screens.length === 0) {
    errors.push(`[FEATURE-MAP] Danh sách "screens" trong feature-map.json trống hoặc không hợp lệ.`);
    return errors;
  }

  for (const screen of mapData.screens) {
    const label = screen.id || screen.route || "unknown-screen";
    if (!screen.route || !screen.featureDir || !screen.entryFile) {
      errors.push(
        `[FEATURE-MAP] Màn hình "${label}" thiếu route, featureDir hoặc entryFile.`
      );
      continue;
    }
    if (config.featureMapContract.requireEntryFileExists) {
      const entryAbs = path.join(ROOT_DIR, screen.entryFile);
      if (!fs.existsSync(entryAbs)) {
        errors.push(
          `[FEATURE-MAP] Màn hình "${label}" trỏ tới entryFile không tồn tại: ${screen.entryFile}`
        );
      }
    }
    if (
      config.featureMapContract.requireShortcuts &&
      (!Array.isArray(screen.shortcuts) || screen.shortcuts.length === 0)
    ) {
      errors.push(
        `[FEATURE-MAP] Màn hình "${label}" chưa khai báo phím tắt (shortcuts).`
      );
    }
    if (
      config.featureMapContract.requireDomContract &&
      (!screen.domContract?.rootSelector ||
        !Array.isArray(screen.domContract?.elements) ||
        screen.domContract.elements.length === 0)
    ) {
      errors.push(
        `[FEATURE-MAP] Màn hình "${label}" chưa khai báo đầy đủ domContract (rootSelector & elements).`
      );
    }
  }

  return errors;
}

function checkGoldenRules(config, targetFiles) {
  const errors = [];
  const rules = config.goldenRuleCustomChecks || [];
  for (const rule of rules) {
    const allowedExts = new Set(rule.fileExtensions || []);
    const regex = new RegExp(rule.forbiddenPattern, "g");
    for (const filePath of targetFiles) {
      const ext = path.extname(filePath).toLowerCase();
      if (allowedExts.size > 0 && !allowedExts.has(ext)) {
        continue;
      }
      const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, "/");
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        if (regex.test(lines[i])) {
          errors.push(
            `[GOLDEN-RULE:${rule.id}] ${relPath}:${i + 1} -> ${rule.errorMessage}`
          );
        }
        regex.lastIndex = 0;
      }
    }
  }
  return errors;
}

function installGitPreCommitHook() {
  const gitHooksDir = path.join(ROOT_DIR, ".git", "hooks");
  if (!fs.existsSync(gitHooksDir)) {
    console.error("Không tìm thấy thư mục .git/hooks.");
    process.exit(1);
  }
  const preCommitPath = path.join(gitHooksDir, "pre-commit");
  const scriptContent = [
    "#!/bin/sh",
    "node scripts/vibe-guard.mjs",
    "",
  ].join("\n");
  fs.writeFileSync(preCommitPath, scriptContent, { encoding: "utf8", mode: 0o755 });
  console.log("Đã cài đặt Rào chắn cứng vào .git/hooks/pre-commit thành công.");
}

function runAllChecks(scanAllFiles = false) {
  const config = loadJsonFile(GUARDRAILS_PATH);
  if (!config) {
    return [`Không tìm thấy cấu hình Rào chắn cứng tại ${GUARDRAILS_PATH}`];
  }

  const ignoreDirs = config.zeroCommentPolicy?.ignoreDirectories || [];
  let filesToInspect = [];

  if (scanAllFiles) {
    filesToInspect = [
      ...walkFiles(path.join(ROOT_DIR, "src"), ignoreDirs),
      ...walkFiles(path.join(ROOT_DIR, "scripts"), ignoreDirs),
    ];
  } else {
    const touched = getGitTouchedFiles();
    const featureFiles = walkFiles(
      path.join(ROOT_DIR, config.featureIsolation?.featureRoot || "src/features"),
      ignoreDirs
    );
    const guardScript = path.join(ROOT_DIR, "scripts", "vibe-guard.mjs");
    filesToInspect = Array.from(
      new Set([...touched, ...featureFiles, guardScript])
    );
  }

  return [
    ...checkFeatureMap(config),
    ...checkBlindNaming(config),
    ...checkFeatureIsolation(config),
    ...checkZeroComments(config, filesToInspect),
    ...checkGoldenRules(config, filesToInspect),
  ];
}

function handleAntigravityStopHook() {
  let rawInput = "";
  try {
    rawInput = fs.readFileSync(0, "utf8");
  } catch {
    rawInput = "{}";
  }

  let payload = {};
  try {
    payload = JSON.parse(rawInput || "{}");
  } catch {
    payload = {};
  }

  const executionNum = Number(payload.executionNum || 1);
  const terminationReason = payload.terminationReason || "NO_TOOL_CALL";

  if (terminationReason !== "NO_TOOL_CALL" || executionNum >= 6) {
    process.stdout.write(JSON.stringify({ decision: "allow" }));
    return;
  }

  const errors = runAllChecks(false);
  if (errors.length > 0) {
    const summary = errors.slice(0, 5).join(" | ");
    process.stdout.write(
      JSON.stringify({
        decision: "continue",
        reason: `[RÀO CHẮN CỨNG CHẶN Ở CỬA CUỐI] Phát hiện ${errors.length} vi phạm: ${summary}. Bắt buộc sửa triệt để trước khi kết thúc lượt!`,
      })
    );
    return;
  }

  const scorePath = path.join(ROOT_DIR, ".agents", "vibe-score.json");
  const scoreData = loadJsonFile(scorePath);
  if (
    scoreData &&
    scoreData.loopActive === true &&
    Number(scoreData.totalScore || 0) < Number(scoreData.targetScore || 10)
  ) {
    process.stdout.write(
      JSON.stringify({
        decision: "continue",
        reason: `[VÒNG LẶP 10/10 ĐANG BẬT] Điểm hiện tại là ${scoreData.totalScore}/${scoreData.targetScore}. Bắt buộc tiếp tục sửa lỗi, kiểm chứng qua Chrome DevTools Protocol và chấm điểm lại cho đến khi đạt 10/10!`,
      })
    );
    return;
  }

  process.stdout.write(JSON.stringify({ decision: "allow" }));
}

const args = process.argv.slice(2);

if (args.includes("--install-git-hook")) {
  installGitPreCommitHook();
  process.exit(0);
}

if (args.includes("--hook-stop")) {
  handleAntigravityStopHook();
  process.exit(0);
}

const scanAll = args.includes("--all");
const violations = runAllChecks(scanAll);

if (violations.length > 0) {
  console.error("================================================================");
  console.error(`❌ RÀO CHẮN CỨNG (VIBE GUARD): PHÁT HIỆN ${violations.length} VI PHẠM`);
  console.error("================================================================");
  for (const v of violations) {
    console.error(`  • ${v}`);
  }
  console.error("================================================================");
  process.exit(1);
} else {
  console.log("✅ RÀO CHẮN CỨNG (VIBE GUARD): PASS 100% (0 comment, đúng cô lập, khớp Feature Map)");
  process.exit(0);
}
