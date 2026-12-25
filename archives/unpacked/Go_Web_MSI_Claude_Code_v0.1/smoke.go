// Run from the unpacked kit root. This copies only the fixed D13 test inputs.
package main

import (
	"bytes"
	"compress/gzip"
	"crypto/sha256"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
)

func must(err error) {
	if err != nil {
		panic(err)
	}
}
func check(ok bool, msg string) {
	if !ok {
		panic(msg)
	}
}
func read(name string) []byte { b, e := os.ReadFile(name); must(e); return b }
func copyFile(from, to string) {
	must(os.MkdirAll(filepath.Dir(to), 0700))
	must(os.WriteFile(to, read(from), 0600))
}
func run(dir, bin string, args ...string) ([]byte, error) {
	cmd := exec.Command(bin, args...)
	cmd.Dir = dir
	return cmd.CombinedOutput()
}
func success(dir, bin string, args ...string) []byte {
	b, e := run(dir, bin, args...)
	if e != nil {
		panic(fmt.Sprintf("%s %v: %v %s", bin, args, e, b))
	}
	return b
}

type report struct {
	Split  bool
	Assets map[string]struct {
		SHA256  string
		Gzip    int
		Decoded int
	}
}

func load(path string) report { var r report; must(json.Unmarshal(read(path), &r)); return r }

func main() {
	for k, v := range map[string]string{"GOPROXY": "off", "GOWORK": "off", "GOTOOLCHAIN": "local", "GOFLAGS": "-buildvcs=false", "CGO_ENABLED": "0"} {
		must(os.Setenv(k, v))
	}
	root, e := os.Getwd()
	must(e)
	fmt.Printf("Go %s %s/%s | logical CPUs %d\n", runtime.Version(), runtime.GOOS, runtime.GOARCH, runtime.NumCPU())
	tmp, e := os.MkdirTemp("", "d13-check-*")
	must(e)
	defer os.RemoveAll(tmp)
	exe := filepath.Join(tmp, "builder")
	if runtime.GOOS == "windows" {
		exe += ".exe"
	}
	success(root, "go", "build", "-trimpath", "-o", exe, "baseline/build.go")
	for _, name := range []string{"cues", "cuesinit", "unsupported"} {
		src := filepath.Join(tmp, name)
		for _, f := range []string{"go.mod", "course/course.go", "player/player.go", "registry/r.go", "native.go", "hook/h.go"} {
			copyFile(filepath.Join("baseline/fixture", f), filepath.Join(src, f))
		}
		if name != "cues" {
			f := "indirect.src"
			if name == "unsupported" {
				f = "unsupported.src"
			}
			copyFile(filepath.Join("baseline/fixture", f), filepath.Join(src, "player/extra.go"))
		}
		out := filepath.Join(src, "site")
		if name == "unsupported" {
			b, err := run(src, exe, "auto", out)
			_, stat := os.Stat(out)
			check(err != nil && bytes.Contains(b, []byte("unsupported *ast.GoStmt")) && os.IsNotExist(stat), "missing expected rejection")
			fmt.Println("PASS unsupported go statement rejected before export")
			continue
		}
		want := filepath.Join("baseline", name)
		got := success(src, "go", "run", ".")
		check(bytes.Equal(got, read(filepath.Join(want, "native.txt"))), name+" native output mismatch")
		success(src, exe, "auto", out)
		a, b := load(filepath.Join(out, "report.json")), load(filepath.Join(want, "report.json"))
		check(a.Split == b.Split && a.Split == (name == "cues") && len(a.Assets) == len(b.Assets), name+" split or asset count mismatch")
		opening, tap := 0, 0
		for path, expected := range b.Assets {
			f := filepath.Join(out, path)
			plain, gz := read(f), read(f+".gz")
			r, err := gzip.NewReader(bytes.NewReader(gz))
			must(err)
			unpacked, err := io.ReadAll(r)
			must(err)
			must(r.Close())
			x := a.Assets[path]
			check(bytes.Equal(plain, unpacked) && fmt.Sprintf("%x", sha256.Sum256(plain)) == expected.SHA256 && x.SHA256 == expected.SHA256 && x.Gzip == len(gz) && x.Decoded == len(plain), name+" content mismatch "+path)
			if strings.HasSuffix(path, "action.js") {
				tap += len(gz)
			} else {
				opening += len(gz)
			}
		}
		fmt.Printf("PASS %s native + emitted hashes + gzip | split=%t opening=%d first action=%d bytes\n", name, a.Split, opening, tap)
	}
	fmt.Println("PASS local build only. Browser, real media, deployment and MSI hardware still require separate checks.")
}
