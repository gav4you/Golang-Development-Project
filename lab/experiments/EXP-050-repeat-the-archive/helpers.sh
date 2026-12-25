# What some steps need besides their kit's own scripts.

# unpack KIT DIR: another kit that this one builds on.
unpack() { python3 -I -m zipfile -e "/kits/$1.zip" "$2"; }

# columns FILE...: tables of rendered frames without their sixth column, the time.
columns() { cut -d, -f1-5,7- "$@"; }

# inorder FILE: a result of EXP-015 with the pauses of its workers in the order of their names. Two of
# them stop at once, and its check expects A before B, but on a busy computer B can be first.
inorder() {
	node -e 'const fs = require("fs"), file = process.argv[1], result = JSON.parse(fs.readFileSync(file));
		for (const trial of result.trials) trial.pauses.sort();
		fs.writeFileSync(file, JSON.stringify(result))' "$1"
}

# Five kits check the folder app against a digest. When private links were taken out of the published
# archive, two files in that folder changed and one was added, so these kits stop at once. With the two
# original hashes from archives/EDITS.csv the digest comes out exactly: nothing else is different.
# repin puts in the digest of the published folder and updates the lists of checksums above it.
repin() {
	was=fd230113a5bb5d53f3088bd61f936f56805eaaf784b78a6463d3724c49b70520
	is=1f686bd08e7c9c174ae791b69b65d93d81ddd550655c4f4d00aa232e89402a8b
	find . -path '*/app/SHA256SUMS.original' -delete
	find . -name freeze.sh -exec sed -i "s/$was/$is/" {} +
	find . -name SHA256SUMS -printf '%d %h\n' | sort -rn | cut -d' ' -f2- | while read -r dir; do (
		cd "$dir"
		grep -oE '[^ *]*(freeze\.sh|SHA256SUMS)$' SHA256SUMS | while read -r file; do
			sum=$(sha256sum "$file" | cut -c1-64)
			awk -v file="$file" -v sum="$sum" '$2 == file || $2 == "*" file { $0 = sum substr($0, 65) } 1' SHA256SUMS > /tmp/sums
			cp /tmp/sums SHA256SUMS
		done
	) done
}

# chromium installs the browser that two kits name, and sets CHROME. In a container it runs as root,
# where its sandbox doesn't work.
chromium() {
	unpack Go_JS_Compatibility_v0.1 /tmp/browser
	(cd /tmp/browser/jbc/browser && npm ci --ignore-scripts --no-audit --no-fund \
		&& node -p 'require("@sparticuz/chromium").executablePath().then((x) => require("fs").writeFileSync("/tmp/path", x)), ""')
	echo "52bfc7e573cc3d0f1647ef4c10e646c47ae7bf5f9a7e8c0f7832abd961fb5c0c  $(cat /tmp/path)" | sha256sum -c
	printf '#!/bin/sh\nexec %s --no-sandbox "$@"\n' "$(cat /tmp/path)" > /usr/local/bin/chromium-in-container
	chmod +x /usr/local/bin/chromium-in-container
	export CHROME=/usr/local/bin/chromium-in-container
}
