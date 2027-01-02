set -eu
sha256sum --quiet -c SHA256SUMS
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
python3 emit.py "$tmp/site"
diff -r site "$tmp/site"
node esm.mjs "$tmp/site" > "$tmp/esm.json"
cmp esm.json "$tmp/esm.json"
node --experimental-vm-modules run.mjs "$tmp/site" "${1:-30000}" > "$tmp/run.json"
python3 verify.py "$tmp/run.json"
