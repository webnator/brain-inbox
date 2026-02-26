#!/usr/bin/env node

const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

// Load SERVER from .env if present
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const match = line.match(/^(SERVER|REMOTE_DIR|CONTAINER)=(.+)/);
    if (match) process.env[match[1]] = process.env[match[1]] || match[2];
  }
}

const SERVER = process.env.SERVER;
const CONTAINER = process.env.CONTAINER || "brain-inbox-brain-inbox-1";
const DATA_PATH = "/app/data/captures.json";

if (!SERVER) {
  console.error("Set SERVER in .env (e.g. user@your-server-ip)");
  process.exit(1);
}

// Output path: pass as CLI arg, or default to ./telegram-inbox.md
const outPath = path.resolve(process.argv[2] || "./telegram-inbox.md");

function ssh(cmd) {
  return execSync(`ssh ${SERVER} '${cmd}'`, { encoding: "utf-8" }).trim();
}

// 1. Pull captures from server
let raw;
try {
  raw = ssh(`sudo docker exec ${CONTAINER} cat ${DATA_PATH}`);
} catch {
  console.log("No captures found.");
  process.exit(0);
}

const captures = JSON.parse(raw);
const unprocessed = captures.filter((c) => !c.processed);

if (unprocessed.length === 0) {
  console.log("No new captures.");
  process.exit(0);
}

// 2. Format as markdown
const lines = unprocessed.map((c) => {
  const d = new Date(c.timestamp);
  const date = d.toLocaleDateString("en-CA"); // YYYY-MM-DD
  const time = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  return `## ${date} ${time} (${c.type})\n${c.content}\n`;
});

const md = lines.join("\n");

// 3. Write/append to local file
if (fs.existsSync(outPath)) {
  fs.appendFileSync(outPath, "\n" + md);
} else {
  fs.writeFileSync(outPath, md);
}

console.log(`Pulled ${unprocessed.length} capture(s) → ${outPath}`);

// 4. Mark as processed on server
const ids = unprocessed.map((c) => c.id);
const updated = captures.map((c) =>
  ids.includes(c.id) ? { ...c, processed: true } : c
);

const b64 = Buffer.from(JSON.stringify(updated, null, 2)).toString("base64");
ssh(
  `echo ${b64} | base64 -d | sudo docker exec -i ${CONTAINER} sh -c "cat > ${DATA_PATH}"`
);

console.log(`Marked ${ids.length} capture(s) as processed.`);
