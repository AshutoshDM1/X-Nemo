import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline, RawImage } from "@huggingface/transformers";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".tiff", ".bmp", ".gif"]);
const DEFAULT_MODEL_ID = "onnx-community/ormbg-ONNX";
const VALID_MODES = new Set(["ai", "color"]);
const VALID_FORMATS = new Set(["png", "webp"]);
const VALID_DTYPES = new Set(["fp32", "fp16", "q8", "int8", "uint8", "q4"]);

function printHelp() {
  console.log(`
Usage: node scripts/remove-bg.mjs [targets...] [options]

Targets:
  Files or directories to process. When omitted, scans apps/*/public,
  apps/*/assets, apps/*/src/assets, packages/*/public, packages/*/assets,
  packages/*/src/assets, and ./public.

Options:
  -o, --output=<path>       Output file path (single input file only)
      --suffix=<str>        Filename suffix when not in-place (default: "-nobg")
  -i, --in-place            Overwrite/replace input files instead of adding suffix
  -k, --keep-original       Keep original file when --in-place converts format
  -f, --force               Overwrite output files even if they already exist
      --dry-run             Preview files without modifying disk or loading AI model
      --format=<png|webp>   Output format (default: "png")
  -q, --quality=<1-100>     WebP output quality when --format=webp (default: 90)
      --mode=<ai|color>     Removal engine: "ai" (ONNX) or "color" (edge flood-fill) (default: "ai")
      --model=<hf-id>       Hugging Face model for AI mode (default: "${DEFAULT_MODEL_ID}")
      --dtype=<dtype>       Model quantization dtype: fp32, fp16, q8, int8, uint8, q4 (default: "fp32")
      --bg-color=<hex>      Target hex color for color mode, e.g. #ffffff (auto-detected if omitted)
      --tolerance=<0-442>   Color distance tolerance for color mode (default: 32)
      --feather=<0-100>     Edge alpha feathering width for color mode (default: 16)
      --trim                Trim transparent outer padding after background removal
  -h, --help                Show this help message
`);
}

function parseCliArgs(argv) {
  const options = {
    targets: [],
    output: null,
    suffix: "-nobg",
    inPlace: false,
    keepOriginal: false,
    force: false,
    dryRun: false,
    format: "png",
    quality: 90,
    mode: "ai",
    model: DEFAULT_MODEL_ID,
    dtype: "fp32",
    bgColor: null,
    tolerance: 32,
    feather: 16,
    trim: false,
    help: false,
  };

  const valueFlags = new Set([
    "-o",
    "--output",
    "--suffix",
    "--format",
    "-q",
    "--quality",
    "--mode",
    "--model",
    "--dtype",
    "--bg-color",
    "--tolerance",
    "--feather",
  ]);

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (!arg.startsWith("-")) {
      options.targets.push(arg);
      continue;
    }

    if (arg === "-h" || arg === "--help") {
      options.help = true;
      continue;
    }
    if (arg === "-i" || arg === "--in-place") {
      options.inPlace = true;
      continue;
    }
    if (arg === "-k" || arg === "--keep-original") {
      options.keepOriginal = true;
      continue;
    }
    if (arg === "-f" || arg === "--force") {
      options.force = true;
      continue;
    }
    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }
    if (arg === "--trim") {
      options.trim = true;
      continue;
    }

    const eqIndex = arg.indexOf("=");
    const key = eqIndex === -1 ? arg : arg.slice(0, eqIndex);
    let value = eqIndex === -1 ? undefined : arg.slice(eqIndex + 1);

    if (eqIndex === -1 && valueFlags.has(key)) {
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for option: ${key}`);
      }
      value = argv[++i];
    }

    switch (key) {
      case "-o":
      case "--output":
        options.output = value;
        break;
      case "--suffix":
        options.suffix = value ?? "";
        break;
      case "--format":
        options.format = (value ?? "").toLowerCase();
        break;
      case "-q":
      case "--quality":
        options.quality = Number.parseInt(value ?? "", 10);
        break;
      case "--mode":
        options.mode = (value ?? "").toLowerCase();
        break;
      case "--model":
        options.model = value;
        break;
      case "--dtype":
        options.dtype = (value ?? "").toLowerCase();
        break;
      case "--bg-color":
        options.bgColor = value;
        break;
      case "--tolerance":
        options.tolerance = Number.parseFloat(value ?? "");
        break;
      case "--feather":
        options.feather = Number.parseFloat(value ?? "");
        break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  validateOptions(options);
  return options;
}

function validateOptions(options) {
  if (options.help) return;

  if (!VALID_MODES.has(options.mode)) {
    throw new Error(`Invalid --mode "${options.mode}". Expected "ai" or "color".`);
  }
  if (!VALID_FORMATS.has(options.format)) {
    throw new Error(`Invalid --format "${options.format}". Expected "png" or "webp".`);
  }
  if (!VALID_DTYPES.has(options.dtype)) {
    throw new Error(`Invalid --dtype "${options.dtype}".`);
  }
  if (!Number.isInteger(options.quality) || options.quality < 1 || options.quality > 100) {
    throw new Error(`Invalid --quality "${options.quality}". Expected an integer from 1 to 100.`);
  }
  if (!Number.isFinite(options.tolerance) || options.tolerance < 0 || options.tolerance > 442) {
    throw new Error(`Invalid --tolerance "${options.tolerance}". Expected a number from 0 to 442.`);
  }
  if (!Number.isFinite(options.feather) || options.feather < 0 || options.feather > 100) {
    throw new Error(`Invalid --feather "${options.feather}". Expected a number from 0 to 100.`);
  }
  if (!options.inPlace && !options.output && !options.suffix) {
    throw new Error("Either provide a non-empty --suffix, --output, or pass --in-place.");
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / k ** i).toFixed(2)} ${sizes[i]}`;
}

function parseHexColor(hex) {
  const normalized = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    throw new Error(`Invalid hex color "${hex}". Expected format like #ffffff.`);
  }
  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

function detectBorderBackgroundColor(rgba, width, height) {
  const samplesR = [];
  const samplesG = [];
  const samplesB = [];

  const pushIfOpaque = (x, y) => {
    const idx = (y * width + x) * 4;
    if (rgba[idx + 3] < 128) return;
    samplesR.push(rgba[idx]);
    samplesG.push(rgba[idx + 1]);
    samplesB.push(rgba[idx + 2]);
  };

  for (let x = 0; x < width; x++) {
    pushIfOpaque(x, 0);
    if (height > 1) pushIfOpaque(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    pushIfOpaque(0, y);
    if (width > 1) pushIfOpaque(width - 1, y);
  }

  if (samplesR.length === 0) {
    return { r: 255, g: 255, b: 255 };
  }

  const median = (arr) => {
    arr.sort((a, b) => a - b);
    return arr[Math.floor(arr.length / 2)];
  };

  return {
    r: median(samplesR),
    g: median(samplesG),
    b: median(samplesB),
  };
}

async function findDefaultDirs() {
  const dirs = [];
  const searchRoots = ["apps", "packages"];
  const subDirs = ["public", "assets", path.join("src", "assets")];

  for (const root of searchRoots) {
    const rootPath = path.join(ROOT_DIR, root);
    try {
      const entries = await fs.readdir(rootPath, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        for (const subDir of subDirs) {
          const candidatePath = path.join(rootPath, entry.name, subDir);
          try {
            const stat = await fs.stat(candidatePath);
            if (stat.isDirectory()) dirs.push(candidatePath);
          } catch {
            // directory does not exist for this workspace package
          }
        }
      }
    } catch {
      // root directory might not exist
    }
  }

  const rootPublic = path.join(ROOT_DIR, "public");
  try {
    const stat = await fs.stat(rootPublic);
    if (stat.isDirectory()) dirs.push(rootPublic);
  } catch {
    // root public not present
  }

  return dirs;
}

async function resolveTargets(targetArgs) {
  if (targetArgs.length === 0) {
    const dirs = await findDefaultDirs();
    return dirs.map((dir) => ({ type: "dir", path: dir }));
  }

  const targets = [];
  for (const rawTarget of targetArgs) {
    const resolved = path.resolve(process.cwd(), rawTarget);
    const stat = await fs.stat(resolved);
    if (stat.isDirectory()) {
      targets.push({ type: "dir", path: resolved });
    } else if (stat.isFile()) {
      targets.push({ type: "file", path: resolved });
    }
  }
  return targets;
}

async function scanImages(dir) {
  const imageFiles = [];

  async function walk(currentDir) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (IMAGE_EXTENSIONS.has(ext)) {
          imageFiles.push(fullPath);
        }
      }
    }
  }

  await walk(dir);
  return imageFiles;
}

function resolveOutputPath(imagePath, options) {
  if (options.output) {
    return path.resolve(process.cwd(), options.output);
  }

  const dir = path.dirname(imagePath);
  const ext = path.extname(imagePath);
  const stem = path.basename(imagePath, ext);
  const outName = options.inPlace
    ? `${stem}.${options.format}`
    : `${stem}${options.suffix}.${options.format}`;

  return path.join(dir, outName);
}

function shouldSkipGeneratedArtifact(imagePath, options) {
  if (options.output || options.inPlace || !options.suffix) {
    return false;
  }
  const stem = path.basename(imagePath, path.extname(imagePath));
  return stem.endsWith(options.suffix);
}

function normalizeAiAlpha(value) {
  if (value <= 8) return 0;
  if (value >= 245) return 255;
  return Math.round(((value - 8) / (245 - 8)) * 255);
}

async function removeBgWithAi(inputBuffer, getPipeline) {
  const { data: origRgba, info } = await sharp(inputBuffer)
    .rotate()
    .toColorspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data: rgbData } = await sharp(inputBuffer)
    .rotate()
    .toColorspace("srgb")
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rawImage = new RawImage(new Uint8ClampedArray(rgbData), info.width, info.height, 3);
  const remover = await getPipeline();
  const segmented = await remover(rawImage);

  const totalPixels = info.width * info.height;
  const outputRgba = Buffer.from(origRgba);

  for (let i = 0; i < totalPixels; i++) {
    const alphaIdx = i * 4 + 3;
    const predictedAlpha = normalizeAiAlpha(segmented.data[alphaIdx]);
    outputRgba[alphaIdx] = Math.min(origRgba[alphaIdx], predictedAlpha);
  }

  return { data: outputRgba, width: info.width, height: info.height };
}

async function removeBgWithColor(inputBuffer, options) {
  const { data: origRgba, info } = await sharp(inputBuffer)
    .rotate()
    .toColorspace("srgb")
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { width, height } = info;
  const totalPixels = width * height;
  const outputRgba = Buffer.from(origRgba);
  const target = options.bgColor
    ? parseHexColor(options.bgColor)
    : detectBorderBackgroundColor(outputRgba, width, height);

  const maxDist = options.tolerance + options.feather;
  const visited = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const colorDistance = (pixelIndex) => {
    const i = pixelIndex * 4;
    const dr = outputRgba[i] - target.r;
    const dg = outputRgba[i + 1] - target.g;
    const db = outputRgba[i + 2] - target.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  const enqueueIfBackground = (x, y) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (outputRgba[idx * 4 + 3] === 0 || colorDistance(idx) <= maxDist) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    enqueueIfBackground(x, 0);
    if (height > 1) enqueueIfBackground(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfBackground(0, y);
    if (width > 1) enqueueIfBackground(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const dist = colorDistance(idx);
    const alphaIdx = idx * 4 + 3;

    if (dist <= options.tolerance) {
      outputRgba[alphaIdx] = 0;
    } else if (options.feather > 0) {
      const factor = (dist - options.tolerance) / options.feather;
      outputRgba[alphaIdx] = Math.round(outputRgba[alphaIdx] * Math.min(1, Math.max(0, factor)));
    }

    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueueIfBackground(x - 1, y);
    if (x + 1 < width) enqueueIfBackground(x + 1, y);
    if (y > 0) enqueueIfBackground(x, y - 1);
    if (y + 1 < height) enqueueIfBackground(x, y + 1);
  }

  return { data: outputRgba, width, height };
}

async function encodeOutput({ data, width, height }, options) {
  let instance = sharp(data, {
    raw: {
      width,
      height,
      channels: 4,
    },
  });

  if (options.trim) {
    try {
      const trimmed = await instance.trim().toBuffer({ resolveWithObject: true });
      instance = sharp(trimmed.data, {
        raw: {
          width: trimmed.info.width,
          height: trimmed.info.height,
          channels: trimmed.info.channels,
        },
      });
    } catch {
      // Skip trim if the resulting image has uniform/empty bounds
      instance = sharp(data, { raw: { width, height, channels: 4 } });
    }
  }

  if (options.format === "webp") {
    return instance
      .webp({
        quality: options.quality,
        effort: 4,
        alphaQuality: 100,
      })
      .toBuffer();
  }

  return instance.png({ compressionLevel: 9 }).toBuffer();
}

async function processImage(imagePath, options, getPipeline) {
  if (shouldSkipGeneratedArtifact(imagePath, options)) {
    return {
      skipped: true,
      reason: `Already matches suffix "${options.suffix}"`,
      imagePath,
    };
  }

  const outputPath = resolveOutputPath(imagePath, options);
  const isSameFile = path.resolve(imagePath) === path.resolve(outputPath);

  if (!options.force && !(options.inPlace && isSameFile)) {
    try {
      await fs.access(outputPath);
      return { skipped: true, reason: "Output already exists", imagePath, outputPath };
    } catch {
      // Output does not exist, continue
    }
  }

  const originalStat = await fs.stat(imagePath);
  const originalSize = originalStat.size;

  if (options.dryRun) {
    return {
      dryRun: true,
      imagePath,
      outputPath,
      originalSize,
    };
  }

  const inputBuffer = await fs.readFile(imagePath);
  const startMs = Date.now();
  const rawResult =
    options.mode === "ai"
      ? await removeBgWithAi(inputBuffer, getPipeline)
      : await removeBgWithColor(inputBuffer, options);

  const outBuffer = await encodeOutput(rawResult, options);

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, outBuffer);

  const deleteOriginal = options.inPlace && !options.keepOriginal && !isSameFile;
  if (deleteOriginal) {
    await fs.unlink(imagePath);
  }

  return {
    imagePath,
    outputPath,
    originalSize,
    newSize: outBuffer.length,
    durationMs: Date.now() - startMs,
    deleted: deleteOriginal,
    overwritten: isSameFile,
  };
}

function createPipelineLoader(options) {
  let cachedPromise = null;

  return () => {
    if (!cachedPromise) {
      console.log(
        `🧠 Loading background-removal model "${options.model}" (dtype=${options.dtype})...`,
      );
      cachedPromise = pipeline("background-removal", options.model, {
        dtype: options.dtype,
      });
    }
    return cachedPromise;
  };
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  console.log("\n✂️  [Nemo] Image Background Removal Script");
  console.log(
    `⚙️  Settings: mode=${options.mode}, format=${options.format}, inPlace=${options.inPlace}, suffix="${options.suffix}", trim=${options.trim}, dryRun=${options.dryRun}\n`,
  );

  const targets = await resolveTargets(options.targets);
  if (targets.length === 0) {
    console.log("❌ No target directories or files found");
    return;
  }

  const getPipeline = createPipelineLoader(options);
  let totalFound = 0;
  let totalProcessed = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  let totalInputBytes = 0;
  let totalOutputBytes = 0;

  if (options.output) {
    if (targets.length !== 1 || targets[0].type !== "file") {
      throw new Error("--output (-o) can only be used with a single input file.");
    }
  }

  for (const target of targets) {
    const relTarget = path.relative(ROOT_DIR, target.path) || target.path;
    console.log(`📁 Scanning: ${relTarget}`);

    let images = [];
    if (target.type === "file") {
      const ext = path.extname(target.path).toLowerCase();
      if (IMAGE_EXTENSIONS.has(ext)) {
        images = [target.path];
      }
    } else {
      images = await scanImages(target.path);
    }

    totalFound += images.length;

    if (images.length === 0) {
      console.log("   (No supported images found)\n");
      continue;
    }

    for (const image of images) {
      const relImagePath = path.relative(ROOT_DIR, image) || image;
      try {
        const result = await processImage(image, options, getPipeline);

        if (result.skipped) {
          totalSkipped++;
          console.log(`   ⏭️  Skipped: ${relImagePath} (${result.reason})`);
          continue;
        }

        const relOutPath = path.relative(ROOT_DIR, result.outputPath) || result.outputPath;
        if (result.dryRun) {
          console.log(
            `   🔍 [Dry Run] Would process: ${relImagePath} -> ${relOutPath} (${formatBytes(result.originalSize)})`,
          );
          continue;
        }

        totalProcessed++;
        totalInputBytes += result.originalSize;
        totalOutputBytes += result.newSize;

        const tags = [
          result.overwritten ? "In-place" : null,
          result.deleted ? "Original deleted" : null,
        ]
          .filter(Boolean)
          .join(", ");

        console.log(
          `   ✨ Removed BG: ${relImagePath} -> ${relOutPath} | ${formatBytes(result.originalSize)} -> ${formatBytes(result.newSize)} (${result.durationMs}ms)${tags ? ` [${tags}]` : ""}`,
        );
      } catch (err) {
        totalFailed++;
        console.error(`   ❌ Failed to process ${relImagePath}:`, err.message);
      }
    }
    console.log("");
  }

  console.log("======================================================");
  console.log("📊 Summary:");
  console.log(`   Total Images Found:     ${totalFound}`);
  console.log(`   Processed:              ${totalProcessed}`);
  console.log(`   Skipped:                ${totalSkipped}`);
  console.log(`   Failed:                 ${totalFailed}`);

  if (totalProcessed > 0) {
    console.log(`   Input Total Size:       ${formatBytes(totalInputBytes)}`);
    console.log(`   Output Total Size:      ${formatBytes(totalOutputBytes)}`);
  }
  console.log("======================================================\n");
}

main().catch((err) => {
  console.error("Fatal error running background removal:", err.message);
  process.exit(1);
});
