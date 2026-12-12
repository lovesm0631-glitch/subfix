#!/bin/bash
# Local server + full E2E suite.
set -u
export PATH=/workspace/work/node/node-v22.14.0-linux-x64/bin:$PATH
# /tmp is a 128MB tmpfs here; Chromium profiles and downloads need room.
export TMPDIR=/workspace/tmp/sf-e2e
mkdir -p "$TMPDIR"
cd "$(dirname "$0")/.." || exit 1
node tests/dev-server.mjs > /workspace/tmp/sf-dev.log 2>&1 &
SRV=$!
sleep 2
LD_LIBRARY_PATH=/workspace/work/debs/libs/usr/lib/x86_64-linux-gnu python3 tests/e2e.py
CODE=$?
kill $SRV 2>/dev/null
exit $CODE
