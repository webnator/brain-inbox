const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DATA_FILE = path.join(__dirname, "..", "data", "captures.json");

function readCaptures() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const raw = fs.readFileSync(DATA_FILE, "utf-8");
  return JSON.parse(raw);
}

function writeCaptures(captures) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(captures, null, 2));
}

function addCapture({ type, content }) {
  const captures = readCaptures();
  const entry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    type,
    content,
    processed: false,
  };
  captures.push(entry);
  writeCaptures(captures);
  return entry;
}

module.exports = { addCapture, readCaptures };
