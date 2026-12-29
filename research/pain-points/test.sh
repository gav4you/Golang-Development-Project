#!/bin/sh
# Runs the checks of all pain points, or of those that are named:
#
#   ./test.sh
#   ./test.sh fmt interfaces
#
# A check passes while Go behaves as its page says. With RECORD=2026-12-29,
# the output is kept in checks/results-2026-12-29.txt of each folder. With
# COUNT=5, each check runs five times.
#
# It needs Go 1.27, and for some folders Node, Python or a C compiler. What
# isn't there is skipped, and the output says so. The pages in a browser have
# a check of their own: interactive-web-pages/checks/README.md.

cd "$(dirname "$0")" || exit 1
here=$(pwd)
if [ $# -eq 0 ]; then
	for mod in */checks/go.mod; do
		name=${mod%%/*}
		[ "$name" = interactive-web-pages ] || set -- "$@" "$name"
	done
fi

failed=
for name; do
	echo "== $name"
	out=$(mktemp)
	(cd "$name/checks" && go vet ./*.go && go test -count="${COUNT:-1}" -v .) >"$out" 2>&1 || failed="$failed $name"
	if [ -n "$RECORD" ]; then
		{
			echo "$RECORD, $(go version | cut -d' ' -f3-)"
			for program in "node --version" "python3 --version"; do
				command -v "${program%% *}" >/dev/null && $program | sed 's/^v/Node /'
			done
			echo
			echo "$ go test -count=${COUNT:-1} -v ."
			# Folders and addresses of the computer aren't part of a result.
			sed -E -e "s#$here/##g" -e "s#$(go env GOROOT)#GOROOT#g" -e 's#/tmp/[A-Za-z0-9_./-]*#FOLDER#g' "$out"
			if grep -q '^func Benchmark' "$name"/checks/*_test.go; then
				echo
				echo "$ go test -run '^\$' -bench . -benchmem -count 3 ."
				(cd "$name/checks" && go test -run '^$' -bench . -benchmem -count 3 .)
			fi
		} >"$name/checks/results-$RECORD.txt"
	fi
	cat "$out"
	rm -f "$out"
done

if [ -n "$failed" ]; then
	echo "failed:$failed"
	exit 1
fi
echo "all passed"
