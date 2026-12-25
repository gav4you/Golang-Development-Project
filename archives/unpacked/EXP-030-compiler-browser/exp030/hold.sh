set -eu
python hold.py
HOLD=1 python matrix.py "$1" native wasm goesm goscript gopherjs
python browser.py "$1" "$2"
python hold.py "$2"
