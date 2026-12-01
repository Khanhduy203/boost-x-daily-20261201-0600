const { existsSync, mkdirSync, readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

function fail(message: string): never {
  process.stderr.write(`error: ${message}\n`);
  process.exit(1);
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR;
if (!outputDir) {
  fail("MAKEFUN_OUTPUT_DIR is not set");
}

const botDir = process.env.MAKEFUN_BOT_DIR;
let sourcePath: string | null = null;

if (botDir) {
  const candidate = join(botDir, "POSTS.json");
  if (existsSync(candidate)) {
    sourcePath = candidate;
  }
}
if (sourcePath === null) {
  const fallback = join(__dirname, "POSTS.json");
  if (existsSync(fallback)) {
    sourcePath = fallback;
  }
}
if (sourcePath === null) {
  fail("POSTS.json not found");
}

let raw: string;
try {
  raw = readFileSync(sourcePath, "utf8");
} catch {
  fail("cannot read POSTS.json");
}

let data: unknown;
try {
  data = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}

if (typeof data !== "object" || data === null || Array.isArray(data)) {
  fail('POSTS.json must be an object with a "posts" array');
}

const posts = (data as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json must have a "posts" array');
}
if (posts.length > 4) {
  fail("POSTS.json lists more than 4 posts");
}

const postUrl =
  /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/([A-Za-z0-9_]+\/status\/[0-9]+|i\/web\/status\/[0-9]+)([/?#].*)?$/;

const seen = new Set<string>();
for (const item of posts) {
  if (typeof item !== "string" || !postUrl.test(item)) {
    fail(`invalid post URL: ${String(item)}`);
  }
  const canonical = item.split(/[?#]/, 1)[0];
  if (seen.has(canonical)) {
    fail(`duplicate post URL: ${item}`);
  }
  seen.add(canonical);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "POSTS.json"), raw);
