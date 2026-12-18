import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

// Supported input image formats to convert
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".tiff", ".bmp", ".gif"]);

// Parse command line arguments
const args = process.argv.slice(2);
const keepOriginal = args.includes("--keep-original") || args.includes("-k");
const deleteOriginal = !keepOriginal;
const force = args.includes("--force") || args.includes("-f");
const dryRun = args.includes("--dry-run");

const qualityArg = args.find((a) => a.startsWith("--quality=") || a.startsWith("-q="));
const quality = qualityArg ? parseInt(qualityArg.split("=")[1], 10) : 80;

const effortArg = args.find((a) => a.startsWith("--effort="));
const effort = effortArg ? parseInt(effortArg.split("=")[1], 10) : 4;

const targetArgs = args.filter((a) => !a.startsWith("-"));

function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

async function findDefaultDirs() {
  const dirs = [];
  const searchRoots = ["apps", "packages"];

  for (const root of searchRoots) {
    const rootPath = path.join(ROOT_DIR, root);
    try {
      const entries = await fs.readdir(rootPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          for (const subDir of ["public", path.join("src", "assets")]) {
            const candidatePath = path.join(rootPath, entry.name, subDir);
            try {
              const stat = await fs.stat(candidatePath);
              if (stat.isDirectory()) {
                dirs.push(candidatePath);
              }
            } catch {
              // directory does not exist for this workspace package
            }
          }
        }
      }
    } catch {
      // directory might not exist
    }
  }

  // Also check root public folder if present
  const rootPublic = path.join(ROOT_DIR, "public");
  try {
    const stat = await fs.stat(rootPublic);
    if (stat.isDirectory()) dirs.push(rootPublic);
  } catch {
    // root public not present
  }

  return dirs;
}

async function resolveTargets() {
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

async function convertImage(imagePath) {
  const ext = path.extname(imagePath);
  const webpPath = imagePath.slice(0, -ext.length) + ".webp";

  if (!force) {
    try {
      await fs.access(webpPath);
      return { skipped: true, reason: "WebP version already exists", imagePath, webpPath };
    } catch {
      // webp does not exist, continue
    }
  }

  const originalStat = await fs.stat(imagePath);
  const originalSize = originalStat.size;

  if (dryRun) {
    return {
      dryRun: true,
      imagePath,
      webpPath,
      originalSize,
      savedBytes: 0,
    };
  }

  const imageBuffer = await fs.readFile(imagePath);

  // Convert to WebP with optimized compression
  const webpBuffer = await sharp(imageBuffer)
    .webp({
      quality,
      effort,
      smartSubsample: true,
      nearLossless: false,
    })
    .toBuffer();

  await fs.writeFile(webpPath, webpBuffer);
  const newSize = webpBuffer.length;
  const savedBytes = originalSize - newSize;

  if (deleteOriginal && imagePath !== webpPath) {
    await fs.unlink(imagePath);
  }

  return {
    imagePath,
    webpPath,
    originalSize,
    newSize,
    savedBytes,
    deleted: deleteOriginal,
  };
}

async function main() {
  console.log("\n🚀 [OpnixLabs] Image Optimization & WebP Conversion Script");
  console.log(
    `⚙️  Settings: quality=${quality}, effort=${effort}, deleteOriginal=${deleteOriginal}, dryRun=${dryRun}\n`,
  );

  const targets = await resolveTargets();

  if (targets.length === 0) {
    console.log("❌ No target directories or files found to optimize");
    return;
  }

  let totalImagesFound = 0;
  let totalConverted = 0;
  let totalSkipped = 0;
  let totalOriginalBytes = 0;
  let totalWebPBytes = 0;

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

    totalImagesFound += images.length;

    if (images.length === 0) {
      console.log("   (No unconverted images found)\n");
      continue;
    }

    for (const image of images) {
      const relImagePath = path.relative(ROOT_DIR, image);
      try {
        const result = await convertImage(image);

        if (result.skipped) {
          totalSkipped++;
          console.log(`   ⏭️  Skipped: ${relImagePath} (${result.reason})`);
          continue;
        }

        if (result.dryRun) {
          console.log(
            `   🔍 [Dry Run] Would convert: ${relImagePath} (${formatBytes(result.originalSize)})`,
          );
          continue;
        }

        totalConverted++;
        totalOriginalBytes += result.originalSize;
        totalWebPBytes += result.newSize;

        const percent = ((result.savedBytes / result.originalSize) * 100).toFixed(1);
        const diffText =
          result.savedBytes >= 0
            ? `-${percent}% (Saved ${formatBytes(result.savedBytes)})`
            : `+${Math.abs(percent)}% (Grew by ${formatBytes(Math.abs(result.savedBytes))})`;

        console.log(
          `   ✨ Converted: ${relImagePath} -> .webp | ${formatBytes(result.originalSize)} -> ${formatBytes(result.newSize)} [${diffText}]${result.deleted ? " (Original deleted)" : ""}`,
        );
      } catch (err) {
        console.error(`   ❌ Failed to convert ${relImagePath}:`, err.message);
      }
    }
    console.log("");
  }

  console.log("======================================================");
  console.log("📊 Summary:");
  console.log(`   Total Images Found:     ${totalImagesFound}`);
  console.log(`   Converted to WebP:      ${totalConverted}`);
  console.log(`   Skipped:                ${totalSkipped}`);

  if (totalConverted > 0) {
    const totalSaved = totalOriginalBytes - totalWebPBytes;
    const totalPercent = ((totalSaved / totalOriginalBytes) * 100).toFixed(1);
    console.log(`   Original Total Size:    ${formatBytes(totalOriginalBytes)}`);
    console.log(`   Optimized WebP Size:    ${formatBytes(totalWebPBytes)}`);
    console.log(
      `   Total Space Saved:      ${formatBytes(totalSaved)} (${totalPercent}% reduction)`,
    );
  }
  console.log("======================================================\n");
}

main().catch((err) => {
  console.error("Fatal error running image optimization:", err);
  process.exit(1);
});
