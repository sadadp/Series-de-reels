#!/usr/bin/env bash
# Installs system tools (ffmpeg w/ vid.stab, exiftool, rclone) + Python deps.
set -e
if command -v apt-get >/dev/null; then
  sudo -n true 2>/dev/null && S=sudo || S=
  $S apt-get update -qq && $S apt-get install -y -qq ffmpeg libimage-exiftool-perl rclone
elif command -v brew >/dev/null; then
  brew install ffmpeg exiftool rclone
fi
pip install -q -r requirements.txt
ffmpeg -hide_banner -filters | grep -q vidstab || echo "WARN: ffmpeg sin vid.stab -> pon video.stabilize=false"
