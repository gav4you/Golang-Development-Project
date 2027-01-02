#!/bin/sh
# Native comparison precedes export. Build only these reviewed local fixtures.
set -eu
export GOPROXY=off GOFLAGS=-buildvcs=false GOWORK=off GOTOOLCHAIN=local CGO_ENABLED=0
case "$(go version)" in "go version go1.26.12 "*) ;; *) echo 'Exact comparison requires Go 1.26.12';exit 1;; esac
mkdir "$1"; dest=$(cd "$1" && pwd)
go version > "$dest/version.txt"
go build -trimpath -o "$dest/builder" build.go guard.go
go build -trimpath -o "$dest/export" ./cmd/export
printf 'fixture\tnative_vs_path\tnative_vs_task\tguard\n' > "$dest/matrix.tsv"
for c in order empty retained hyphen dot suffix order-fixed empty-fixed hyphen-fixed dot-fixed; do
 d=$dest/$c
 mkdir "$d"
 (cd "variants/$c"; go build -trimpath -o "$d/native" .)
 GODEBUG=inittrace=1 "$d/native" > "$d/actual.txt" 2>"$d/inittrace.txt"
 go tool nm "$d/native" > "$d/symbols.txt"
 case "$c" in empty|empty-fixed|retained) spec=m.expected;; *) spec=native.txt;; esac
 case "$c" in empty) task=native.txt;; hyphen|dot) task=m.expected;; *) task=$spec;; esac
 s=diff;t=diff
 if cmp -s "$d/actual.txt" "$spec"; then s=match; fi
 if cmp -s "$d/actual.txt" "$task"; then t=match; fi
 guard=accepted
 if ! (cd "variants/$c"; "$dest/builder" leaf "$d/generated") >"$d/log" 2>&1; then
  grep -q 'startup order risk before emission' "$d/log" || { cat "$d/log";exit 1; }
  test ! -e "$d/generated"
  guard=blocked
 fi
 printf '%s\t%s\t%s\t%s\n' "$c" "$s" "$t" "$guard" >> "$dest/matrix.tsv"
 case "$c" in empty|hyphen|dot) test "$guard" = blocked;; *) test "$guard" = accepted;; esac
done
cat "$dest/matrix.tsv"
# Any unblocked native discrepancy stops the candidate. Predictions on blocked
# cases are diagnostic, including when the target compiler has resolved the risk.
awk -F '\t' 'NR>1 && $4=="accepted" && $2!="match" {exit 1}' "$dest/matrix.tsv"
"$dest/export" "$dest/order-fixed/generated" token "$dest/candidate"
diff -r public "$dest/candidate/public"
