package checks

import (
	"bufio"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"testing"
	"time"
)

const visitors = 1000

const (
	halfHead = "GET / HTTP/1.1\r\nHost: example.com\r\n"
	halfBody = "POST / HTTP/1.1\r\nHost: example.com\r\nContent-Length: 20\r\n\r\n0123456789"
)

// 1,000 visitors send half a request, and then nothing.
func TestSlowVisitors(t *testing.T) {
	server := filepath.Join(t.TempDir(), "server")
	if out, err := exec.Command("go", "build", "-o", server, "./testdata/server").CombinedOutput(); err != nil {
		t.Fatalf("%s", out)
	}
	t.Run("all", func(t *testing.T) {
		for _, c := range []struct {
			send, name string
			limits     []string
			held       bool
		}{
			{halfHead, "half a head, no time limit", nil, true},
			{halfHead, "half a head, time limit for the head", []string{"-head=1s"}, false},
			{halfHead, "half a head, time limit for the whole request", []string{"-whole=1s"}, false},
			{halfBody, "half a body, no time limit", nil, true},
			{halfBody, "half a body, time limit for the head", []string{"-head=1s"}, true},
			{halfBody, "half a body, time limit for the whole request", []string{"-whole=1s"}, false},
		} {
			t.Run(c.name, func(t *testing.T) {
				t.Parallel()
				address := start(t, exec.Command(server, c.limits...))
				_, before := numbers(t, address)
				visit(t, address, c.send)
				time.Sleep(5 * time.Second)
				held, after := numbers(t, address)
				held-- // the one who asks
				t.Logf("after five seconds, the server holds %d of %d", held, visitors)
				if held > 0 {
					t.Logf("%.1f KB of memory for each", float64(after-before)/float64(held)/1000)
				}
				if want := map[bool]int{true: visitors}[c.held]; held != want {
					t.Errorf("it's different now: %d, want %d", held, want)
				}
			})
		}
	})
}

// Node ends such visitors by itself. The first test looks at its settings, and
// with NODE=1 the second one waits until it does.
func TestNode(t *testing.T) {
	if _, err := exec.LookPath("node"); err != nil {
		t.Skip("needs Node")
	}
	out, err := exec.Command("node", "-p", `s = require("http").createServer(); "head: " + s.headersTimeout / 1000 + " s, whole request: " + s.requestTimeout / 1000 + " s"`).Output()
	t.Logf("Node's own time limits: %s", strings.TrimSpace(string(out)))
	if err != nil || !strings.Contains(string(out), "head: 60 s") {
		t.Error("it's different now", err)
	}
	if os.Getenv("NODE") == "" {
		return
	}
	address := start(t, exec.Command("node", "-e", `
		s = require("http").createServer((q, a) => s.getConnections((_, n) => a.end(n + " 0")))
		s.listen(0, "127.0.0.1", () => console.log("127.0.0.1:" + s.address().port))`))
	begin := time.Now()
	visit(t, address, halfHead)
	held, _ := numbers(t, address)
	t.Logf("at first, Node's server holds %d of %d", held-1, visitors)
	for held > 1 && time.Since(begin) < 2*time.Minute {
		time.Sleep(time.Second)
		held, _ = numbers(t, address)
	}
	t.Logf("after %.0f seconds, it holds %d", time.Since(begin).Seconds(), held-1)
}

// start runs a server that prints its address first.
func start(t *testing.T, cmd *exec.Cmd) string {
	t.Helper()
	out, err := cmd.StdoutPipe()
	if err != nil {
		t.Fatal(err)
	}
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { cmd.Process.Kill(); cmd.Wait() })
	address, err := bufio.NewReader(out).ReadString('\n')
	if err != nil {
		t.Fatal(err)
	}
	return strings.TrimSpace(address)
}

func visit(t *testing.T, address, send string) {
	t.Helper()
	var all sync.WaitGroup
	for range visitors {
		all.Go(func() {
			c, err := net.Dial("tcp", address)
			if err != nil {
				t.Error(err)
				return
			}
			t.Cleanup(func() { c.Close() })
			if _, err := io.WriteString(c, send); err != nil {
				t.Error(err)
			}
		})
	}
	all.Wait()
}

func numbers(t *testing.T, address string) (held, memory int) {
	t.Helper()
	client := &http.Client{Timeout: 10 * time.Second, Transport: &http.Transport{DisableKeepAlives: true}}
	res, err := client.Get("http://" + address + "/numbers")
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if _, err := fmt.Fscan(res.Body, &held, &memory); err != nil {
		t.Fatal(err)
	}
	return held, memory
}

// Neither the short way to start a server nor one that is built without a
// limit is worth a word to go vet.
func TestVet(t *testing.T) {
	for _, start := range []string{
		`http.ListenAndServe("localhost:0", nil)`,
		`(&http.Server{Addr: "localhost:0"}).ListenAndServe()`,
	} {
		file := filepath.Join(t.TempDir(), "main.go")
		text := "package main\n\nimport \"net/http\"\n\nfunc main() { panic(" + start + ") }\n"
		if err := os.WriteFile(file, []byte(text), 0o644); err != nil {
			t.Fatal(err)
		}
		if out, err := exec.Command("go", "vet", file).CombinedOutput(); err != nil {
			t.Errorf("%s: go vet finds something now: %s", start, out)
		}
	}
}
