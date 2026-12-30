"""Counts a few things again in another way: it searches the text with patterns,
where main.go reads the code with Go's own parser. If main.go left something
out, or counted something twice, the two would be far apart.

    python3 -I second.py FOLDER results-2026-12-29.txt

FOLDER is where main.go keeps its downloads (its option -cache), and the other
file is what it found.
"""

import pathlib
import re
import sys
import zipfile

WANTED = {
    "error checks": rb"\bif (?:[^\n{]*; )?err != nil\b",
    "goroutines started": rb"(?m)^\s*go (?:func|[a-zA-Z_])",
    "fmt.Errorf": rb"\bfmt\.Errorf\(",
    "fmt.Sprintf": rb"\bfmt\.Sprintf\(",
    "new contexts": rb"\bcontext\.(?:Background|TODO)\(\)",
    "sleeps": rb"\btime\.Sleep\(",
    "go:generate lines": rb"(?m)^//go:generate ",
}
GENERATED = re.compile(rb"(?m)^// Code generated .* DO NOT EDIT\.\r?$")
FMT = re.compile(rb'(?m)^\s*(?:import )?"fmt"')
COMMENT = re.compile(rb"(?m)^\s*//.*$")
OTHER_SYSTEMS = set(
    "windows darwin freebsd netbsd openbsd js wasm android ios arm64 arm 386 plan9 solaris illumos aix"
    " dragonfly wasip1 s390x ppc64le riscv64 loong64 mips64x mipsx".split()
)
NOT_OURS = {"vendor", "testdata", "third_party", "node_modules"}


def counted(path):
    """Whether a file is one that main.go reads too."""
    *folders, name = path.split("/")
    if not name.endswith(".go") or name.endswith("_test.go"):
        return False
    if any(f in NOT_OURS or f.startswith((".", "_")) for f in folders):
        return False
    return not OTHER_SYSTEMS & set(name[:-3].split("_")[1:][-2:])


def main():
    here = pathlib.Path(__file__).parent
    projects = [l.split("#")[0].strip() for l in open(here / "projects.txt")]
    found = dict.fromkeys(["files", "generated files", "files with fmt", *WANTED], 0)
    for project in filter(None, projects):
        z = zipfile.ZipFile(pathlib.Path(sys.argv[1]) / (project.replace("/", "_") + ".zip"))
        for name in z.namelist():
            if not counted(name[len(project) + 1 :]):
                continue
            text = z.read(name)
            if GENERATED.search(text):
                found["generated files"] += 1
                continue
            text = COMMENT.sub(lambda m: m[0] if b"//go:generate " in m[0] else b"", text)
            found["files"] += 1
            found["files with fmt"] += bool(FMT.search(text))
            for what, pattern in WANTED.items():
                found[what] += len(re.findall(pattern, text))

    first = {}
    for line in open(here / sys.argv[2]):
        m = re.match(r"(\S+(?: \S+)*)  +(\d+) ", line)
        if m:
            first.setdefault(m[1], int(m[2]))
    print(f"{'':22}{'main.go':>9}{'here':>9}")
    for what, n in found.items():
        print(f"{what:22}{first[what]:9}{n:9}  {100 * (n / first[what] - 1):+.1f}%")


main()
