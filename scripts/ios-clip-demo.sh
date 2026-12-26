#!/usr/bin/env bash
# Records the App Clip flow in a simulator: a guest opens the invite link, says Going for 2,
# names the friend they're bringing, sends, and taps Add to calendar. Drives the Clip with the
# ClipUITests target (see scripts/add-clip-ui-tests.rb) against a dev server on the fake backend.
#
#   bash scripts/ios-clip-demo.sh <simulator udid> [invite url]   # writes recordings/ios-clip.mov
#
# Without an invite url it starts `E2E_FAKE=1 vite` on :5181 and seeds a demo event itself.
set -euo pipefail
UDID=${1:?simulator udid}
URL=${2:-}
PORT=5181
OUT=recordings; mkdir -p "$OUT"
cd "$(dirname "$0")/.."

if [ -z "$URL" ]; then
  pgrep -f "vite --port $PORT" >/dev/null || { E2E_FAKE=1 npx vite --port $PORT --strictPort >/tmp/yall-clip-vite.log 2>&1 & }
  for _ in $(seq 1 40); do curl -s -o /dev/null "localhost:$PORT/" && break; sleep 1; done
  START=$(date -u -v+6d +%Y-%m-%dT01:00:00.000Z); END=$(date -u -v+6d +%Y-%m-%dT06:00:00.000Z)
  curl -s -X POST "localhost:$PORT/fake" -H 'content-type: application/json' -d "{\"op\":\"create\",\"owner\":\"demo@example.com\",\"event\":{\"id\":\"clipdemo12345\",\"title\":\"New Year’s Eve\",\"hostName\":\"John\",\"description\":\"Bring a dish and a drink. Countdown at midnight. Playlist requests: https://cadence.jpc.io\",\"locationName\":\"Our place\",\"address\":\"418 Fountain St, Ann Arbor\",\"callLink\":\"https://meet.jpc.io/nye\",\"startsAt\":\"$START\",\"endsAt\":\"$END\",\"timeZone\":\"America/Detroit\",\"theme\":\"confetti\",\"showGuestList\":true,\"canceled\":false,\"rsvps\":[]}}" >/dev/null
  URL="http://localhost:$PORT/e/clipdemo12345"
fi

xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b
xcrun simctl terminate "$UDID" com.johncorser.yall.Clip 2>/dev/null || true
cd ios/App
xcodebuild build-for-testing -project App.xcodeproj -scheme ClipUITests \
  -destination "platform=iOS Simulator,id=$UDID" -derivedDataPath /tmp/yall-clip-dd CODE_SIGNING_ALLOWED=NO \
  >/tmp/yall-clip-build.log 2>&1 || { grep -E "error:" /tmp/yall-clip-build.log | head; exit 1; }
cd ../..
xcrun simctl io "$UDID" recordVideo --codec h264 --force "$OUT/ios-clip.mov" >/dev/null 2>&1 &
REC=$!
sleep 2
( cd ios/App && TEST_RUNNER_CLIP_URL="$URL" xcodebuild test-without-building -project App.xcodeproj -scheme ClipUITests \
  -destination "platform=iOS Simulator,id=$UDID" -derivedDataPath /tmp/yall-clip-dd >/tmp/yall-clip-test.log 2>&1 ) && STATUS=0 || STATUS=$?
sleep 1
kill -INT "$REC"; wait "$REC" || true
grep -E "Test Case.*(passed|failed)" /tmp/yall-clip-test.log || true
echo "wrote $OUT/ios-clip.mov"
exit $STATUS
