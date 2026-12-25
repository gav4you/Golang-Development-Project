#!/bin/bash
# Repeats the archived experiments, each in a fresh copy of its kit and in a container of its own.
#
#	bash run.sh              all of them, in about twelve minutes with four processors
#	bash run.sh EXP-04       only the kits whose name contains this
#
# JOBS is how many run at the same time, and LAB_OUT is where the output of each step goes. Behind a
# proxy, BUILD_FLAGS and RUN_FLAGS add what docker build and docker run need.
set -euo pipefail
cd "$(dirname "$0")"
export kits="$PWD/../../../archives/kits" out="${LAB_OUT:-$(mktemp -d)}"
docker build --tag lab-archive ${BUILD_FLAGS:-} . > "$out/build.log" 2>&1 || { tail -n 40 "$out/build.log"; exit 1; }

step() {
	IFS=$'\t' read -r kit folder kind command <<< "$1"
	network=(--network none)
	if [ "$kind" = net ]; then network=(${RUN_FLAGS:-}); fi
	log="$out/$kit.$kind.log"
	result=same
	if [ "$kind" = load ]; then result=ran; fi
	start=$SECONDS
	timeout 900 docker run --rm "${network[@]}" --volume "$kits:/kits:ro" --volume "$PWD:/lab:ro" lab-archive \
		bash /lab/step.sh "$kit" "$folder" "$kind" "$command" > "$log" 2>&1 < /dev/null || result=OTHER
	printf '%-5s  %4s s  %s, %s\n' "$result" $((SECONDS - start)) "$kit" "$kind"
	case $result in
	OTHER) tail -n 15 "$log" | sed 's/^/       | /' ;;
	ran) tail -n 1 "$log" | sed 's/^/       | /' ;;
	esac
}
export -f step

steps() { tail -n +2 steps.tsv | grep -E "^[^	]*${filter}[^	]*	[^	]*	($1)	" | tr '\n' '\0' || true; }
filter=${1:-}
{
	steps 'again|saved|go|net' | xargs -0 -r -n 1 -P "${JOBS:-4}" bash -c 'step "$1"' _
	# Speed is only worth something on a computer that does nothing else, so these run alone.
	steps 'load' | xargs -0 -r -n 1 bash -c 'step "$1"' _
} | tee "$out/results.txt"

count() { grep -cE "^($1) " "$out/results.txt" || true; }
echo
echo "$(count 'same|ran|OTHER') steps: $(count same) gave the recorded result, $(count ran) measured speed, and $(count OTHER) gave another result. The output of each is in $out."
[ "$(count OTHER)" = 0 ]
