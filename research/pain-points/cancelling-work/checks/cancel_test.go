package checks

import (
	"context"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"sync"
	"testing"
	"time"
)

// answer does something that takes half a second, unless its context ends.
func answer(ctx context.Context) error {
	select {
	case <-time.After(500 * time.Millisecond):
		return nil
	case <-ctx.Done():
		return ctx.Err()
	}
}

// Functions that get a context, as they should. Their caller gives up after 50
// milliseconds, and what they wait for comes after 500.
func TestGivingUp(t *testing.T) {
	var lock sync.Mutex
	lock.Lock()
	time.AfterFunc(500*time.Millisecond, lock.Unlock)
	r, w, err := os.Pipe()
	if err != nil {
		t.Fatal(err)
	}
	defer r.Close()
	time.AfterFunc(500*time.Millisecond, func() { w.Close() })

	var all sync.WaitGroup
	for _, f := range []struct {
		what  string
		stops bool
		do    func(context.Context)
	}{
		{"hands the context on", true, func(ctx context.Context) { answer(ctx) }},
		{"begins a new context", false, func(ctx context.Context) { answer(context.Background()) }},
		{"sleeps", false, func(ctx context.Context) { time.Sleep(500 * time.Millisecond) }},
		{"waits for a lock", false, func(ctx context.Context) { lock.Lock(); lock.Unlock() }},
		{"reads from a pipe", false, func(ctx context.Context) { io.ReadAll(r) }},
		{"runs another program", false, func(ctx context.Context) { exec.Command("sleep", "0.5").Run() }},
	} {
		all.Go(func() {
			ctx, cancel := context.WithTimeout(t.Context(), 50*time.Millisecond)
			defer cancel()
			start := time.Now()
			f.do(ctx)
			took := time.Since(start)
			t.Logf("%s: back after %d ms", f.what, took.Milliseconds())
			if stops := took < 300*time.Millisecond; stops != f.stops {
				t.Errorf("%s: it's different now", f.what)
			}
		})
	}
	all.Wait()
}

// A visitor closes the page, and the server goes on for nobody.
func TestVisitorLeaves(t *testing.T) {
	for _, handsOn := range []bool{true, false} {
		done := make(chan error, 1)
		web := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			ctx := r.Context()
			if !handsOn {
				ctx = context.Background()
			}
			done <- answer(ctx)
		}))
		ctx, cancel := context.WithTimeout(t.Context(), 50*time.Millisecond)
		req, err := http.NewRequestWithContext(ctx, "GET", web.URL, nil)
		if err != nil {
			t.Fatal(err)
		}
		_, err = http.DefaultClient.Do(req)
		cancel()
		if err == nil {
			t.Error("the visitor stayed")
		}
		worked := <-done
		t.Logf("the server hands the context on: %v. Its work ended with: %v", handsOn, worked)
		if (worked != nil) != handsOn {
			t.Error("it's different now")
		}
		web.Close()
	}
}

func TestVet(t *testing.T) {
	if out, err := exec.Command("go", "vet", ".").CombinedOutput(); err != nil {
		t.Errorf("go vet finds something now: %s", out)
	}
}
