# Brain Inbox

A Telegram bot that acts as a quick-capture inbox for your second brain. Send text messages or voice notes from your phone — text is saved as-is, voice notes are transcribed automatically.

A companion CLI script pulls unprocessed captures into a local markdown file, so you can integrate it into your daily review workflow.

## How it works

```
Phone → Telegram bot (on your server) → captures.json
                                              ↓
              pull-inbox.js (local) → telegram-inbox.md
```

- **Text messages** are saved verbatim
- **Voice notes** are transcribed using Groq's Whisper API (free tier)
- Each capture is stored with `id`, `timestamp`, `type`, `content`, `processed`
- The pull script fetches unprocessed captures, writes markdown, and marks them as processed

## Setup

### 1. Create a Telegram bot

1. Message [@BotFather](https://t.me/BotFather) on Telegram
2. Send `/newbot`, pick a name and username
3. Copy the bot token

### 2. Get your Telegram user ID

Message [@userinfobot](https://t.me/userinfobot) — it replies with your user ID.

### 3. Get a Groq API key

Sign up at [console.groq.com](https://console.groq.com) and create an API key (free).

### 4. Configure

```bash
cp .env.example .env
```

Fill in your `.env`:

```
TELEGRAM_BOT_TOKEN=your-bot-token
TELEGRAM_USER_ID=your-user-id
GROQ_API_KEY=your-groq-key
SERVER=user@your-server-ip
REMOTE_DIR=/opt/brain-inbox
```

### 5. Deploy to your server

Your server needs Docker and Docker Compose installed.

```bash
./deploy.sh
```

This rsyncs the project and runs `docker compose up -d --build`.

### 6. Pull captures locally

```bash
node pull-inbox.js                        # writes to ./telegram-inbox.md
node pull-inbox.js ~/notes/inbox.md       # or specify a path
```

Each run pulls only new (unprocessed) captures and marks them as done.

## Requirements

- **Server**: Any Linux server with Docker (tested on Hetzner)
- **Local**: Node.js 18+, SSH access to the server
- **APIs**: Telegram bot token, Groq API key (free)

## Project structure

```
src/index.js        # Telegram bot — message handlers
src/store.js        # JSON file storage (read/write captures)
src/transcribe.js   # Voice transcription via Groq Whisper API
pull-inbox.js       # Local CLI — pull captures into markdown
deploy.sh           # Deploy to server via rsync + docker compose
Dockerfile          # Node 22 slim image
docker-compose.yml  # Production config with persistent volume
```
