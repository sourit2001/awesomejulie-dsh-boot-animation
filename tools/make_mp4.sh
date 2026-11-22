#!/usr/bin/env bash
# frames (tools/render_frames.py) + mixed audio (tools/mix_audio.py) -> social-ready MP4
set -euo pipefail
FRAMES=${1:-render/vf}; AUDIO=${2:-render/mix.wav}; OUT=${3:-AwesomeJulie_boot.mp4}
N=$(ls "$FRAMES" | wc -l); DUR=$(python3 -c "print($N/30)"); FO=$(python3 -c "print(max(0,$N/30-0.8))"); AO=$(python3 -c "print(max(0,$N/30-1.4))")
ffmpeg -loglevel error -y -framerate 30 -i "$FRAMES/f%05d.jpg" -i "$AUDIO" -filter_complex "[0:v]fade=t=out:st=$FO:d=0.8,format=yuv420p[v];[1:a]loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=out:st=$AO:d=1.4,aresample=48000[a]" -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 19 -profile:v high -level 4.1 -c:a aac -b:a 192k -shortest -movflags +faststart "$OUT"
echo "wrote $OUT ($DUR s)"
