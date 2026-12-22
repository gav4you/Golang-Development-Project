set -eu
sha256sum -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
timeout 15 node kit/api.test.mjs > "$tmp/kit"
cmp kit/result.json "$tmp/kit"
for i in 1 2 3; do
 timeout 15 node test.mjs > "$tmp/$i"
 cmp "trial$i.json" "$tmp/$i"
done
echo 'Matched kit and three trials'
