set -eu
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
python3 build.py "$work/site" "${1:-../Go_Web_Lab_Kit_v0.2.zip}" >"$work/sizes"
python3 pack.py "$work/site" >>"$work/sizes"
cat "$work/sizes"
cmp sizes.txt "$work/sizes"
for trial in 1 2 3; do
 node --experimental-vm-modules run.mjs "$work/site" >"$work/$trial.json"
 cmp trace.json "$work/$trial.json"
 echo "Trial $trial matched"
done
