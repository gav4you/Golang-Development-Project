package checks

import (
	"encoding/pem"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"testing"
)

// The same program in a folder that has nothing else, as in a container that
// begins with FROM scratch, and in one that has what an ordinary system has.
func TestContainers(t *testing.T) {
	if runtime.GOOS != "linux" || os.Getuid() != 0 {
		t.Skip("only root on Linux can lock a program into a folder")
	}
	web := httptest.NewTLSServer(http.HandlerFunc(func(http.ResponseWriter, *http.Request) {}))
	defer web.Close()
	ordinary := map[string][]byte{
		"etc/ssl/certs/ca-certificates.crt": pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: web.Certificate().Raw}),
		"usr/share/zoneinfo/Europe/Berlin":  read(t, "/usr/share/zoneinfo/Europe/Berlin"),
		"etc/passwd":                        []byte("root:x:0:0:root:/root:/bin/sh\n"),
		"etc/mime.types":                    []byte("text/csv csv\napplication/epub+zip epub\n"),
		"tmp/.keep":                         nil,
	}

	run := func(what string, files map[string][]byte, c string, build ...string) string {
		dir, lock := t.TempDir(), &syscall.SysProcAttr{}
		if what != "this computer, and Go's usual options" {
			lock.Chroot = dir
		}
		cmd := exec.Command("go", append(append([]string{"build", "-o", filepath.Join(dir, "server")}, build...), "./server")...)
		cmd.Env = append(os.Environ(), "CGO_ENABLED="+c)
		if out, err := cmd.CombinedOutput(); err != nil {
			t.Fatalf("%v: %s", err, out)
		}
		for name, text := range files {
			if err := os.MkdirAll(filepath.Join(dir, filepath.Dir(name)), 0o755); err != nil {
				t.Fatal(err)
			}
			if err := os.WriteFile(filepath.Join(dir, name), text, 0o644); err != nil {
				t.Fatal(err)
			}
		}
		cmd = exec.Command(filepath.Join(dir, "server"), web.URL)
		if lock.Chroot != "" {
			cmd = exec.Command("/server", web.URL)
		}
		cmd.Dir, cmd.Env, cmd.SysProcAttr = "/", []string{}, lock
		out, err := cmd.CombinedOutput()
		text := strings.ReplaceAll(strings.TrimSpace(string(out)), web.URL, "https://the-server")
		if err != nil {
			text += err.Error()
		}
		t.Logf("%s:\n%s", what, text)
		return text
	}

	full := run("an ordinary system", ordinary, "0")
	if strings.Contains(full, "error") {
		t.Error("the control fails")
	}
	empty := run("nothing else", nil, "0")
	if strings.Count(empty, "error") < 3 {
		t.Error("it has more now")
	}
	if _, err := exec.LookPath("gcc"); err != nil {
		t.Log("no C compiler here, so Go builds without C anyway")
	} else {
		if usual := run("this computer, and Go's usual options", nil, "1"); !strings.Contains(usual, "Berlin: 12:00") {
			t.Error("the control fails")
		}
		if usual := run("nothing else, and Go's usual options", nil, "1"); !strings.Contains(usual, "no such file or directory") || strings.Contains(usual, "Berlin") {
			t.Error("it starts now")
		}
	}
	if zones := run("nothing else, and -tags timetzdata", nil, "0", "-tags", "timetzdata"); !strings.Contains(zones, "Berlin: 12:00") {
		t.Error("the zones are still missing")
	}
}

func read(t *testing.T, file string) []byte {
	t.Helper()
	text, err := os.ReadFile(file)
	if err != nil {
		t.Skip(err)
	}
	return text
}
