#!/bin/zsh
# ./one.sh 1 → pictures, then voice and sounds, for one video
cd "${0:A:h}"; node render.mjs video $1 && python3 -I audio.py $1
