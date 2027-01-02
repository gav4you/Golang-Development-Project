package checks

import (
	"bufio"
	"io"
	"net/http"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

// 100 visitors wait for a page that takes a second. Meanwhile, somebody else
// opens a page that panics.
func TestServer(t *testing.T) {
	server := build(t, "server")
	for _, c := range []struct {
		page     string
		answered int64
	}{
		{"/itself", 100},
		{"/goroutine", 0},
	} {
		cmd := exec.Command(server)
		out, err := cmd.StdoutPipe()
		if err != nil {
			t.Fatal(err)
		}
		var says strings.Builder
		cmd.Stderr = &says
		if err := cmd.Start(); err != nil {
			t.Fatal(err)
		}
		address, err := bufio.NewReader(out).ReadString('\n')
		if err != nil {
			t.Fatal(err)
		}
		address = "http://" + strings.TrimSpace(address)

		var answered atomic.Int64
		var all sync.WaitGroup
		for range 100 {
			all.Go(func() {
				if ask(address+"/slow") == "done" {
					answered.Add(1)
				}
			})
		}
		time.Sleep(300 * time.Millisecond)
		t.Logf("%s: the visitor who opened it gets %q", c.page, strings.ReplaceAll(ask(address+c.page), address, ""))
		all.Wait()
		t.Logf("%s: %d of the 100 others get their answer", c.page, answered.Load())
		if answered.Load() != c.answered {
			t.Error("it's different now")
		}
		later := ask(address + "/slow")
		t.Logf("%s: after that, the server runs: %v", c.page, later == "done")
		if (later == "done") != (c.answered == 100) {
			t.Error("it's different now")
		}
		cmd.Process.Kill()
		cmd.Wait()
		first, _, _ := strings.Cut(regexp.MustCompile(`127\.0\.0\.1:\d+`).ReplaceAllString(says.String(), "VISITOR"), "\n")
		t.Logf("%s: the server's log begins with %q", c.page, first)
	}
}

func ask(address string) string {
	client := &http.Client{Timeout: 5 * time.Second}
	res, err := client.Get(address)
	if err != nil {
		return err.Error()
	}
	defer res.Body.Close()
	text, err := io.ReadAll(res.Body)
	if err != nil {
		return err.Error()
	}
	return string(text)
}

func TestFive(t *testing.T) {
	five := build(t, "five")
	for n := 1; n <= 5; n++ {
		out, err := exec.Command(five, strconv.Itoa(n)).CombinedOutput()
		first, _, _ := strings.Cut(string(out), "\n")
		t.Logf("%d: %s", n, first)
		if err == nil || !strings.HasPrefix(first, "panic: ") {
			t.Error("it doesn't end the program")
		}
	}
	if out, err := exec.Command("go", "vet", "./testdata/five").CombinedOutput(); err != nil {
		t.Errorf("go vet finds something now: %s", out)
	}
}

func build(t *testing.T, name string) string {
	t.Helper()
	file := filepath.Join(t.TempDir(), name)
	if out, err := exec.Command("go", "build", "-o", file, "./testdata/"+name).CombinedOutput(); err != nil {
		t.Fatalf("%s", out)
	}
	return file
}
