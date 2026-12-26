#!/usr/bin/env bash
# Opens the live demo invite the way a guest would, every few minutes from the Mac mini, and texts
# John when it has failed twice in a row (and once more when it is back). yall's own AWS account
# can't reach the LAN, so this is the alarm that reaches a phone; the CloudWatch alarm in
# amplify/backend.ts covers the AWS side by email.
#
#   bash scripts/synthetic.sh               # one check; install the LaunchAgent for every 5 minutes
#   DRY_RUN=1 SLUG=nope bash scripts/synthetic.sh   # exercise the failure path without texting
set -uo pipefail
BASE=${BASE:-https://yall.jpc.io}
SLUG=${SLUG:-e4p672xd95mv}
STATE=${STATE:-$HOME/.yall-synthetic}
LOG=${LOG:-$HOME/Library/Logs/yall-synthetic.log}
PHONE=${PHONE:-+19895987705}
mkdir -p "$(dirname "$LOG")"

check() {
  local page api
  page=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$BASE/e/$SLUG") || page=000
  api=$(curl -s --max-time 15 "$BASE/api/invites/$SLUG" | jq -r '.invite.slug // empty' 2>/dev/null)
  [ "$page" = 200 ] && [ "$api" = "$SLUG" ] && return 0
  echo "page=$page api=${api:-none}"
  return 1
}

text() {
  [ -n "${DRY_RUN:-}" ] && { echo "would text: $1"; return; }
  local pw; pw=$(cat "$HOME/.bluebubbles-password")
  curl -s "http://127.0.0.1:1234/api/v1/message/text?password=$pw" -H 'Content-Type: application/json' \
    -d "{\"chatGuid\":\"iMessage;-;$PHONE\",\"tempGuid\":\"$(uuidgen)\",\"message\":$(jq -Rn --arg m "$1" '$m'),\"method\":\"apple-script\"}" >/dev/null
  # The self-thread shows no banner, so a plain SMS makes the phone buzz (TextBelt refuses links).
  [ -f "$HOME/.textbelt-key" ] && curl -s https://textbelt.com/text --data-urlencode "phone=$PHONE" \
    --data-urlencode "message=$(echo "$1" | sed 's#https\?://[^ ]*#(link)#g')" --data-urlencode "key=$(cat "$HOME/.textbelt-key")" >/dev/null
}

failures=$(cat "$STATE" 2>/dev/null || echo 0)
if detail=$(check); then
  if [ "$failures" -ge 2 ]; then text "yall is back: $BASE/e/$SLUG answers again."; fi
  echo 0 > "$STATE"
  echo "$(date -u +%FT%TZ) ok" >> "$LOG"
else
  failures=$((failures + 1)); echo "$failures" > "$STATE"
  echo "$(date -u +%FT%TZ) FAIL $failures $detail" >> "$LOG"
  [ "$failures" -eq 2 ] && text "yall is down: $BASE/e/$SLUG failed twice in a row ($detail). Check Amplify Hosting."
fi
