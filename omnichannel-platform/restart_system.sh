#!/bin/bash
# restart_system.sh — Restart the Omnichannel Platform (Backend + Frontend)

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
COMPOSE_FILE="$ROOT_DIR/docker-compose.yml"
FRONTEND_DIR="$ROOT_DIR/frontend"
FRONTEND_LOG="$ROOT_DIR/frontend.log"
FRONTEND_PID_FILE="$ROOT_DIR/.frontend.pid"

# ── helpers ────────────────────────────────────────────────────────────────
kill_frontend() {
  if [ -f "$FRONTEND_PID_FILE" ]; then
    OLD_PID=$(cat "$FRONTEND_PID_FILE")
    if kill -0 "$OLD_PID" 2>/dev/null; then
      echo "  Stopping previous frontend (PID $OLD_PID)..."
      kill "$OLD_PID" 2>/dev/null || true
      sleep 1
    fi
    rm -f "$FRONTEND_PID_FILE"
  fi
  # also kill any stray vite process on port 3000
  VITE_PID=$(lsof -ti tcp:3000 2>/dev/null || true)
  if [ -n "$VITE_PID" ]; then
    echo "  Killing stray process on port 3000 (PID $VITE_PID)..."
    kill "$VITE_PID" 2>/dev/null || true
    sleep 1
  fi
}

# ── 1. Stop everything ──────────────────────────────────────────────────────
echo "=== Omnichannel Platform — Full Restart ==="
echo ""
echo "[1/4] Stopping services..."
kill_frontend
docker compose -f "$COMPOSE_FILE" down

# ── 2. Start Docker services ────────────────────────────────────────────────
echo ""
echo "[2/4] Starting Docker services (postgres, redis, kafka, minio, backend)..."
docker compose -f "$COMPOSE_FILE" up -d

# ── 3. Wait for backend ─────────────────────────────────────────────────────
echo ""
echo "[3/4] Waiting for backend to be healthy..."
RETRIES=36
until curl -sf http://localhost:8081/api/actuator/health > /dev/null 2>&1; do
  if [ "$RETRIES" -eq 0 ]; then
    echo "  WARNING: Backend not healthy after 3 min. Check logs:"
    echo "    docker compose -f \"$COMPOSE_FILE\" logs backend"
    break
  fi
  echo "  Waiting... ($RETRIES attempts left)"
  sleep 5
  RETRIES=$((RETRIES - 1))
done
[ "$RETRIES" -gt 0 ] && echo "  Backend is healthy."

# ── 4. Start frontend ───────────────────────────────────────────────────────
echo ""
echo "[4/4] Starting frontend dev server..."
cd "$FRONTEND_DIR"
nohup npm run dev > "$FRONTEND_LOG" 2>&1 &
FRONTEND_PID=$!
echo "$FRONTEND_PID" > "$FRONTEND_PID_FILE"

# wait briefly for Vite to print its port
sleep 3
VITE_PORT=$(grep -oE 'localhost:[0-9]+' "$FRONTEND_LOG" | head -1 | cut -d: -f2)
VITE_PORT="${VITE_PORT:-3000}"
echo "  Frontend started (PID $FRONTEND_PID) — log: $FRONTEND_LOG"

cd "$ROOT_DIR"

# ── Summary ─────────────────────────────────────────────────────────────────
echo ""
echo "=== Services Status ==="
docker compose -f "$COMPOSE_FILE" ps

echo ""
echo "=== Restart Complete ==="
echo "  Frontend: http://localhost:$VITE_PORT"
echo "  Backend:  http://localhost:8081"
echo "  MinIO:    http://localhost:9001"
echo ""
echo "  Stop frontend : kill \$(cat $FRONTEND_PID_FILE)"
echo "  Frontend logs : tail -f $FRONTEND_LOG"
