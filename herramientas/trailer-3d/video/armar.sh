#!/bin/bash
# Une los tramos con fundidos de 0,4 s (en los cortes de linea-de-tiempo.json) y pone la música.
cd /home/claude/t3d/video
T=(1-grecia 2-egipto 3-japon 4-vuelo 5-escandinavia 6-teotihuacan 7-china 8-cierre)
CORTES=(8.2 16.4 25.8 30.2 38.5 46.8 55.0)
ins=""; for t in "${T[@]}"; do ins="$ins -framerate 30 -i $t/%04d.jpg"; done
f=""; prev="[0:v]"
for i in 0 1 2 3 4 5 6; do
  out="[x$i]"; [ $i -eq 6 ] && out="[vfin]"
  f="$f${prev}[$((i+1)):v]xfade=transition=fade:duration=0.4:offset=${CORTES[$i]}$out;"; prev="[x$i]"
done
f="${f%;}"
ffmpeg -v error -y $ins -i musica.m4a -filter_complex "$f;[vfin]format=yuv420p,setsar=1[v]" -map "[v]" -map 8:a \
  -c:v libx264 -preset veryfast -crf 20 -r 30 -c:a copy -t 64 -movflags +faststart trailer-prueba-720p.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact trailer-prueba-720p.mp4
