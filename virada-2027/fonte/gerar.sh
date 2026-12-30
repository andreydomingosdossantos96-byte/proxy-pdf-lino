#!/bin/bash
# Refaz os vídeos da contagem do zero. Precisa de: g++, ffmpeg, node/npm e Python 3
#   pip install numpy scipy pillow fonttools brotli
# uso: bash gerar.sh [pasta-de-trabalho]     (uns 25 min em 4 núcleos; ~4 GB livres)
set -euo pipefail
F="$(cd "$(dirname "$0")" && pwd)"; S="$(realpath -m "${1:-$F/../trabalho}")"
mkdir -p "$S"/{fonts,npm,audio_src,final}
T="-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv"
RAW="-f rawvideo -pix_fmt yuv420p -s 3840x2160 -r 30 -i -"
FIM="-profile:v high -aq-mode 3 -g 60 -bf 2 $T -c:a aac -b:a 320k -ar 48000 -movflags +faststart -t 86"

# fontes livres (SIL OFL), formas dos números e trilha
(cd "$S/npm" && npm init -y >/dev/null && npm i --ignore-scripts @fontsource/plus-jakarta-sans @fontsource-variable/{mona-sans,roboto-flex,archivo,hubot-sans,anybody})
for v in v1 v2 crowd; do ffmpeg -v error -y -i "$F/voz/$v.mp3" -ar 48000 "$S/audio_src/$v.wav"; done
python3 "$F/fonts.py" "$S" "$S/fonts"; python3 "$F/assets.py" "$S"; python3 "$F/audio.py" "$S"

# telão
O="-O3 -march=native -ffast-math -fopenmp -std=c++17"
g++ $O "$F/tela.cpp" -o "$S/tela"
"$S/tela" "$S/assets.bin" 3840 2160 30 0 2580 | ffmpeg -v error -y $RAW -c:v libx264 -preset ultrafast -crf 9 $T "$S/matriz.mkv"
ffmpeg -v error -y -i "$S/matriz.mkv" -i "$S/trilha.wav" -filter_complex "[0:v]split[u][h];[h]scale=1920:1080:flags=lanczos[hd];[1:a]volume=-1dB,asplit[x][y]" \
  -map "[u]" -map "[x]" -c:v libx264 -preset medium -crf 20 -maxrate 34M -bufsize 50M $FIM "$S/final/Contagem-Virada-2027-TELAO-4K.mp4" \
  -map "[hd]" -map "[y]" -c:v libx264 -preset medium -crf 18 -maxrate 14M -bufsize 20M $FIM "$S/final/Contagem-Virada-2027-TELAO-1080p.mp4"
