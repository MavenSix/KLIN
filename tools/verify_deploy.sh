U=https://kiln-fc1-blender.vercel.app
curl -s -o /dev/null -w 'root %{http_code} %{size_download}B %{content_type}\n' $U/
echo "index sha1 (live, unauthenticated):"; curl -s $U/ | shasum
echo "frames status counts:"
for i in $(seq 0 208); do f=$(printf %04d $i); curl -s -o /dev/null -w '%{http_code}\n' $U/frames/f$f.webp; done | sort | uniq -c
curl -s -o /dev/null -w 'frames.json %{http_code} %{size_download}B\n' $U/frames.json
cd /Users/mavensix/kiln-blender/kiln-fc1-blender/fonts && for f in *.woff2; do echo $f $(curl -s -o /dev/null -w '%{http_code}' $U/fonts/$f); done
echo "frame f0100 live vs local sha1:"; curl -s $U/frames/f0100.webp | shasum; shasum ../frames/f0100.webp
