#!/usr/bin/env bash
# Prepare assets/ from raw material. Edit the input paths / times for your clip.
#   FACE_SRC : vertical screen recording of the character (camera tilts to the face)
#   CROP_TOP : pixels to cut from the top (phone UI)   FACE_LEN : seconds to keep
#   LOOP_FROM: start of the calmest stretch (loop = second half, half speed, ping-pong)
set -euo pipefail
cd "$(dirname "$0")/../assets"
FACE_SRC=${FACE_SRC:-raw_face.mp4}; CROP_TOP=${CROP_TOP:-260}; FACE_LEN=${FACE_LEN:-7.8}; LOOP_FROM=${LOOP_FROM:-6.0}
VOICE_SRC=${VOICE_SRC:-raw_voice.mp3}
# 1) face animation, H.264 (iPhone HEVC does not play in Chrome)
ffmpeg -loglevel error -y -i "$FACE_SRC" -t "$FACE_LEN" -vf "crop=iw:ih-$CROP_TOP:0:$CROP_TOP,format=yuv420p" -an -c:v libx264 -preset slow -crf 24 -movflags +faststart face.mp4
# 2) gentle loop: calm second half, interpolated to half speed, reverse+forward so it joins seamlessly
ffmpeg -loglevel error -y -i face.mp4 -filter_complex "[0:v]trim=$LOOP_FROM:$FACE_LEN,setpts=PTS-STARTPTS,minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1,setpts=2*PTS,fps=30,split[a][b];[a]reverse[r];[r][b]concat=n=2:v=1,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -preset slow -crf 23 -movflags +faststart faceloop.mp4
# 3) 720p versions for the plugin (keeps it ~2.6 MB)
for f in face faceloop; do ffmpeg -loglevel error -y -i $f.mp4 -vf scale=720:-2 -an -c:v libx264 -preset slow -crf 26 -movflags +faststart ${f}_s.mp4; done
# 4) voice: normalise, short fade
ffmpeg -loglevel error -y -i "$VOICE_SRC" -af "loudnorm=I=-16:TP=-1.5:LRA=11,areverse,afade=t=in:d=0.2,areverse" -ac 1 -ar 44100 -c:a libmp3lame -b:a 128k voice.mp3
echo "done. Also provide id.jpg (portrait, 4:5) and logo_silver.png / logo_blue.png (see tools/extract_logo.py)"
