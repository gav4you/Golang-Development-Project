package checks

import (
	"os"
	"os/exec"
	"path/filepath"
	"testing"
)

// What a program for Linux weighs in KiB, without the tables for debuggers.
// Every program is one line longer than the one before.
func TestSize(t *testing.T) {
	dir := t.TempDir()
	size := func(name string, flags ...string) float64 {
		file := filepath.Join(dir, name)
		cmd := exec.Command("go", append(append([]string{"build", "-trimpath"}, flags...), "-o", file, "./testdata/"+name)...)
		cmd.Env = append(os.Environ(), "GOOS=linux", "GOARCH=amd64", "CGO_ENABLED=0")
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("%v\n%s", err, out)
		}
		info, err := os.Stat(file)
		if err != nil {
			t.Fatal(err)
		}
		return float64(info.Size()) / 1024
	}
	const small = "-ldflags=-s -w"
	hello := size("hello", small)
	t.Logf("%-52s %6.0f KiB", "prints one line with println", hello)
	server := size("server", small)
	t.Logf("%-52s %6.0f KiB", "answers web requests", server)
	page := size("page", small)
	t.Logf("%-52s %6.0f KiB", "answers them with a page from html/template", page)
	method := size("method", small)
	t.Logf("%-52s %6.0f KiB", "answers them, and calls a method by a name it reads", method)
	t.Logf("%-52s %6.0f KiB", "the same as the second, as go build makes it", size("server"))
	if hello < 1000 || page < 1.3*server || method < 1.2*server {
		t.Error("Go's programs are smaller now")
	}
}
