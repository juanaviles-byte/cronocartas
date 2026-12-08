#!/bin/bash
# Une los cuadros de todos los tramos en orden (los cortes van tapados por las nubes) y pone la música.
cd /home/claude/t3d/video
rm -rf todo && mkdir todo && i=0
for d in $(ls -d cuadros/*/ | sort); do for f in $(ls $d*.jpg | sort); do ln -s ../$f todo/$(printf %05d $i).jpg; i=$((i+1)); done; done
echo "$i cuadros"
ffmpeg -v error -y -ss 75 -t 84 -i ../audio/ocaso.ogg -af "afade=t=in:st=0:d=0.5,afade=t=out:st=83:d=1" -c:a aac -b:a 192k musica.m4a
ffmpeg -v error -y -framerate 30 -i todo/%05d.jpg -i musica.m4a -map 0:v -map 1:a -vf "format=yuv420p,setsar=1" \
  -c:v libx264 -preset veryfast -crf 20 -c:a copy -t 84 -movflags +faststart trailer-prueba-84s-720p.mp4
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact trailer-prueba-84s-720p.mp4
