#!/usr/bin/env bash
# Gives SNS the key it needs to send yall's notifications through Apple. Run once, or again to
# change the key. The key goes to SNS only; nothing is stored in the repo.
#
#   AWS_PROFILE=personal bash scripts/setup-push.sh path/to/AuthKey_<KEYID>.p8
set -euo pipefail
KEY=${1:?path to AuthKey_<KEYID>.p8}
KEY_ID=$(basename "$KEY" .p8 | sed 's/^AuthKey_//')
ATTRIBUTES=$(mktemp)
trap 'rm -f "$ATTRIBUTES"' EXIT
jq -n --rawfile key "$KEY" --arg id "$KEY_ID" '{
  PlatformCredential: $key, PlatformPrincipal: $id,
  ApplePlatformTeamID: "JW5SC3NYUV", ApplePlatformBundleID: "com.johncorser.yall"
}' >"$ATTRIBUTES"
ARN="arn:aws:sns:us-west-2:$(aws sts get-caller-identity --query Account --output text):app/APNS/yall"
if aws sns get-platform-application-attributes --region us-west-2 --platform-application-arn "$ARN" >/dev/null 2>&1; then
  aws sns set-platform-application-attributes --region us-west-2 --platform-application-arn "$ARN" \
    --attributes "file://$ATTRIBUTES"
else
  aws sns create-platform-application --region us-west-2 --name yall --platform APNS \
    --attributes "file://$ATTRIBUTES"
fi
