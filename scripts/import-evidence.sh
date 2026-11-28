#!/bin/sh
# Copy the generated evidence art into the app as web-sized JPGs.
# Run: pnpm evidence:img   (macOS: uses sips; overwrites existing files)
set -e
SRC=output/imagegen/demo-day
OUT=public/img/evidence
mkdir -p "$OUT"
for pair in \
  evidence-kaya-toast:kaya-toast \
  evidence-satay-receipt:satay-receipt \
  evidence-jason-voice-note:jason-voice-note \
  evidence-access-log:access-log \
  evidence-email-lawyer:email-lawyer
do
  from="$SRC/${pair%%:*}.png"
  to="$OUT/${pair##*:}.jpg"
  sips -s format jpeg -s formatOptions 80 -Z 1200 "$from" --out "$to" >/dev/null
  echo "wrote $to"
done
