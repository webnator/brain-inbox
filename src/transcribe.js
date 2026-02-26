const fs = require("fs");
const path = require("path");

const GROQ_API_KEY = process.env.GROQ_API_KEY;

async function transcribeAudio(filePath) {
  if (!GROQ_API_KEY) throw new Error("Missing GROQ_API_KEY");

  const fileBuffer = fs.readFileSync(filePath);
  const fileName = path.basename(filePath);

  // Build multipart form data manually
  const boundary = "----FormBoundary" + Date.now().toString(16);
  const parts = [];

  // file field
  parts.push(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="file"; filename="${fileName}"\r\n` +
      `Content-Type: audio/ogg\r\n\r\n`
  );
  parts.push(fileBuffer);
  parts.push("\r\n");

  // model field
  parts.push(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="model"\r\n\r\n` +
      `whisper-large-v3\r\n`
  );

  parts.push(`--${boundary}--\r\n`);

  const body = Buffer.concat(
    parts.map((p) => (typeof p === "string" ? Buffer.from(p) : p))
  );

  const res = await fetch(
    "https://api.groq.com/openai/v1/audio/transcriptions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        "Content-Type": `multipart/form-data; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Groq transcription failed (${res.status}): ${text}`);
  }

  const data = await res.json();
  return data.text;
}

module.exports = { transcribeAudio };
