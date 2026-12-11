#!/bin/bash
# usage: bash run.sh <script.py> [file.blend] [script args...]   starts Blender in the background, log goes to <script>.log
cd "$HOME/kiln-blender" || exit 1
S="$1"; shift
BL=/Applications/Blender.app/Contents/MacOS/Blender
if [[ "$1" == *.blend ]]; then
  B="$1"; shift
  nohup "$BL" -b "$B" -P "$S" -- "$@" > "${S%.py}.log" 2>&1 &
else
  nohup "$BL" -b --factory-startup -P "$S" -- "$@" > "${S%.py}.log" 2>&1 &
fi
echo "started pid $!"
