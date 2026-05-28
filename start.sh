#!/bin/bash
# TaskFlow — start server + open Cloudflare tunnel
PORT=3000
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "======================================"
echo "  ⚡  TaskFlow Startup"
echo "======================================"

# Auto-install dependencies if node_modules is missing
if [ ! -d "$DIR/node_modules" ]; then
  echo "📦  node_modules not found — running npm install first…"
  cd "$DIR" && npm install
  echo "✅  Dependencies installed"
  echo ""
fi

cd "$DIR"

# Verify server starts cleanly before launching tunnel
echo "🔧  Checking server…"
node -e "require('./server.js')" &>/dev/null &
TEST_PID=$!
sleep 1
if ! kill -0 $TEST_PID 2>/dev/null; then
  echo "❌  Server failed to start. Check the error above."
  exit 1
fi
kill $TEST_PID 2>/dev/null || true

# Start the actual server
node "$DIR/server.js" &
NODE_PID=$!
echo "✅  Server running (PID $NODE_PID) → http://localhost:$PORT"
sleep 1

# Confirm it's actually listening
if ! curl -s http://localhost:$PORT/api/members > /dev/null 2>&1; then
  echo "❌  Server not responding on port $PORT"
  kill $NODE_PID 2>/dev/null
  exit 1
fi
echo "✅  Server responding correctly"
echo ""

# Trap Ctrl+C to cleanly kill server
trap "echo ''; echo '🛑  Shutting down…'; kill $NODE_PID 2>/dev/null; exit 0" INT TERM

# Launch tunnel
echo "🌐  Opening Cloudflare tunnel…"
echo "    (watch for your public URL below)"
echo ""

if command -v cloudflared &>/dev/null; then
  cloudflared tunnel --url http://localhost:$PORT
else
  npx --yes cloudflared tunnel --url http://localhost:$PORT
fi

kill $NODE_PID 2>/dev/null || true
