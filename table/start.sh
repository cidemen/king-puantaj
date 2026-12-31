#!/bin/sh
# starts the King table (once) and opens the big screen. It ends by itself 45 minutes after the last screen is closed
cd "$(dirname "$0")"; N=$HOME/.local/node/bin/node; [ -x "$N" ] || N=$(command -v node)
if ! curl -s -m 1 http://localhost:5464/ping | grep -q king; then nohup /usr/bin/caffeinate -i "$N" server.mjs > server.log 2>&1 & for i in 1 2 3 4 5 6 7 8 9 10 11 12; do sleep .25; curl -s -m 1 http://localhost:5464/ping | grep -q king && break; done; fi
[ "${1:-}" = quiet ] || open http://localhost:5464/board
