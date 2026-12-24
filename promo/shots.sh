#!/bin/sh
# Takes every app picture for the videos, on a throwaway server with a throwaway database.
cd "$(dirname "$0")/.." || exit 1
T=$(mktemp -d); PORT=4633 DB_PATH="$T/cap.db" node server.mjs > "$T/log" 2>&1 & P=$!
trap 'kill $P' EXIT; sleep 1.5; PORT=4633 node promo/capture.mjs
