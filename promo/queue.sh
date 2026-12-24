#!/bin/zsh
# ./queue.sh 2 3 4 …  → renders and mixes the given videos, three at a time
cd "${0:A:h}"; print -l "$@" | xargs -P 3 -I{} sh -c 'node render.mjs video {} && python3 -I audio.py {}'
