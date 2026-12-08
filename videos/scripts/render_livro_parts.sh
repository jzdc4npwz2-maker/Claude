#!/bin/bash
# renders LivroEp1 in 300-frame blocks (video only), skipping blocks already done, then joins them and adds the mix
cd /home/user/Claude/videos
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
for a in $(seq 0 300 1853); do
  b=$((a+299)); [ $b -gt 1853 ] && b=1853
  o=out/livro3d/parts/p$(printf %04d $a).mp4
  [ -s $o ] && continue
  npx remotion render src/index.ts LivroEp1 $o.tmp.mp4 --frames=$a-$b --codec h264 --crf 17 --muted --gl=swangle --browser-executable=$B --concurrency=4 --timeout=300000 --log=error && mv $o.tmp.mp4 $o || exit 1
done
ls out/livro3d/parts/p*.mp4 | sed "s|^|file '$PWD/|;s|$|'|" > out/livro3d/parts/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/livro3d/parts/list.txt -i public/livro_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest out/livro3d/livro_3d_v3.mp4
