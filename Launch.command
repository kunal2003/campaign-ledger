#!/bin/zsh
cd "${0:A:h}" || exit 1
port=${PROTOTYPE_PORT:-8765}
if ! /usr/bin/curl -fsS "http://127.0.0.1:$port/history.json" >/dev/null 2>&1; then
  python3 server.py &
  server_pid=$!
  trap 'kill $server_pid 2>/dev/null' EXIT
  for i in {1..40}; do
    /usr/bin/curl -fsS "http://127.0.0.1:$port/history.json" >/dev/null 2>&1 && break
    sleep 0.15
  done
  /usr/bin/open "http://127.0.0.1:$port"
  wait "$server_pid"
else
  /usr/bin/open "http://127.0.0.1:$port"
fi
