#!/bin/sh
# Rebuild the SAARTHI film from source.
# Usage: LIB=/c/Users/13725/lemo-opuscar sh build.sh
# Output defaults to ../docs/demo/saarthi-demo.mp4 (override with OUT_DIR=...).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-/c/Users/13725/lemo-opuscar}
OUT_DIR=${OUT_DIR:-"$HERE/../docs/demo"}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "Set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/Scripts/python.exe"
[ -x "$PY" ] || PY="$LIB/.venv/bin/python"
mkdir -p "$OUT_DIR" "$HERE/out"
cd "$HERE"

# 0) narration WAVs are not committed; regenerate from lines.json when missing
if [ ! -f "voices/01_hook_1.wav" ] || [ ! -f "voices/22_close.wav" ]; then
  echo "Regenerating narration WAVs with Kokoro..."
  "$PY" "$LIB/core/tts/tts.py" lines.json voices
fi

# 1) timeline from the real voice durations, and the sound-event list
node scripts/make_timing.mjs
node "$LIB/core/render/events.mjs" "$HERE"

# 2) picture (parallel workers; 1920x1080 at 24 fps)
node "$LIB/core/render/video.mjs" "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"

# 3) original score and the voice + foley + music mix
"$PY" music/score.py
"$PY" mix.py

# 4) subtitles and final master (-14 LUFS, no grain for the vector paper look)
"$PY" "$LIB/core/render/srt.py" cues.json subtitles_en.srt
( cd "$LIB" && sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$OUT_DIR/saarthi-demo.mp4" 24 0 )
cp -f subtitles_en.srt "$OUT_DIR/subtitles_en.srt"

echo "Built $OUT_DIR/saarthi-demo.mp4"
