const { Bot } = require("grammy");
const fs = require("fs");
const path = require("path");
const { addCapture } = require("./store");
const { transcribeAudio } = require("./transcribe");

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const AUTHORIZED_USER = Number(process.env.TELEGRAM_USER_ID);

if (!BOT_TOKEN) {
  console.error("Missing TELEGRAM_BOT_TOKEN");
  process.exit(1);
}
if (!AUTHORIZED_USER) {
  console.error("Missing TELEGRAM_USER_ID");
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

// Auth middleware
bot.use((ctx, next) => {
  if (ctx.from?.id !== AUTHORIZED_USER) {
    return ctx.reply("Unauthorized.");
  }
  return next();
});

// /start command
bot.command("start", (ctx) =>
  ctx.reply(
    "Brain inbox active. Send me text or voice notes and I'll capture them."
  )
);

// Text messages
bot.on("message:text", async (ctx) => {
  const entry = addCapture({ type: "text", content: ctx.message.text });
  await ctx.reply(`Captured. (${entry.id.slice(0, 8)})`);
});

// Voice notes
bot.on("message:voice", async (ctx) => {
  await handleAudio(ctx, ctx.message.voice);
});

// Audio files sent as audio attachments
bot.on("message:audio", async (ctx) => {
  await handleAudio(ctx, ctx.message.audio);
});

async function downloadTelegramFile(file, destPath) {
  const url = `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buffer);
}

async function handleAudio(ctx, audioInfo) {
  await ctx.reply("Transcribing...");

  const file = await ctx.getFile();
  const ext = audioInfo.mime_type?.includes("mp4") ? "m4a" : "ogg";
  const filePath = path.join(__dirname, "..", "data", `${file.file_id}.${ext}`);

  try {
    await downloadTelegramFile(file, filePath);
    const transcript = await transcribeAudio(filePath);
    const entry = addCapture({ type: "voice", content: transcript });
    await ctx.reply(
      `Transcribed & captured:\n\n"${transcript}"\n\n(${entry.id.slice(0, 8)})`
    );
  } catch (err) {
    console.error("Voice processing error:", err);
    await ctx.reply("Failed to process voice note: " + err.message);
  } finally {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
}

bot.catch((err) => {
  console.error("Bot error:", err);
});

bot.start({
  onStart: () => console.log("Brain inbox bot running."),
});

// Graceful shutdown
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    console.log(`Received ${sig}, stopping bot...`);
    bot.stop();
    process.exit(0);
  });
}
