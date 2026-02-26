#!/bin/bash
set -e

# Load config from .env if present
if [ -f .env ]; then
  export $(grep -E '^(SERVER|REMOTE_DIR)=' .env | xargs)
fi

SERVER="${SERVER:?Set SERVER in .env (e.g. user@your-server-ip)}"
REMOTE_DIR="${REMOTE_DIR:-/opt/brain-inbox}"

echo "Deploying brain-inbox to $SERVER:$REMOTE_DIR..."

# Create remote directory
ssh $SERVER "sudo mkdir -p $REMOTE_DIR"

# Sync files
rsync -avz \
  --exclude node_modules \
  --exclude 'data/captures.json' \
  --exclude 'data/*.ogg' \
  --exclude 'data/*.m4a' \
  --exclude .env \
  --exclude .git \
  --rsync-path="sudo rsync" \
  ./ $SERVER:$REMOTE_DIR/

# Build and start
ssh $SERVER "cd $REMOTE_DIR && sudo docker compose up -d --build"

echo ""
echo "Deployed! Check with:"
echo "  ssh $SERVER 'sudo docker compose -f $REMOTE_DIR/docker-compose.yml logs -f'"
