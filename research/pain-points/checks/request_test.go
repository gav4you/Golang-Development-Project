package checks

import (
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/http/httptrace"
	"strings"
	"sync/atomic"
	"testing"
	"time"

	"github.com/hashicorp/go-retryablehttp"
)

// After a timeout, the error does not say whether the request had been sent.
// That decides whether a payment, an e-mail or a post may be tried again.
func TestTimeoutDoesNotSayWhetherItWasSent(t *testing.T) {
	arrived := make(chan struct{}, 1)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		io.Copy(io.Discard, r.Body)
		arrived <- struct{}{}
		<-r.Context().Done()
	}))
	defer srv.Close()

	post := func(tr *http.Transport) (err error, connected bool) {
		trace := &httptrace.ClientTrace{GotConn: func(httptrace.GotConnInfo) { connected = true }}
		ctx := httptrace.WithClientTrace(context.Background(), trace)
		req, _ := http.NewRequestWithContext(ctx, "POST", srv.URL, strings.NewReader("pay"))
		_, err = (&http.Client{Transport: tr, Timeout: 300 * time.Millisecond}).Do(req)
		return err, connected
	}

	noHost := func(ctx context.Context, network, addr string) (net.Conn, error) {
		<-ctx.Done()
		return nil, ctx.Err()
	}
	neverSent, connected1 := post(&http.Transport{DialContext: noHost})
	received, connected2 := post(&http.Transport{})
	<-arrived

	t.Logf("never sent: %v", neverSent)
	t.Logf("received:   %v", received)
	if neverSent.Error() != received.Error() {
		t.Error("the messages differ now")
	}
	var op *net.OpError
	if errors.As(neverSent, &op) || errors.As(received, &op) {
		t.Error("one of them holds a *net.OpError now")
	}
	t.Logf("net/http/httptrace, connected: never sent %v, received %v", connected1, connected2)
	if connected1 || !connected2 {
		t.Error("httptrace no longer tells them apart")
	}
}

// A widely used retry library sends a POST again after the server has taken it.
// These are its default rules; only the waits are shorter.
func TestRetryLibraryPaysAgain(t *testing.T) {
	var payments atomic.Int64
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		io.Copy(io.Discard, r.Body)
		payments.Add(1)
		panic(http.ErrAbortHandler) // the connection breaks before the answer
	}))
	defer srv.Close()

	c := retryablehttp.NewClient()
	c.Logger, c.RetryWaitMin, c.RetryWaitMax = nil, time.Millisecond, time.Millisecond
	_, err := c.Post(srv.URL, "text/plain", strings.NewReader("pay"))

	t.Logf("one call to Post, %d payments taken; %v", payments.Load(), err)
	if payments.Load() < 2 {
		t.Error("paid once")
	}
}

// Do can return while the client still reads and closes the request's body.
// Go's documentation says so; a caller that reuses the body has a data race.
func TestBodyIsUsedAfterDoReturns(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusForbidden) // answers before it has read the body
	}))
	defer srv.Close()

	b := &slowBody{left: 1 << 20, closed: make(chan struct{})}
	req, _ := http.NewRequest("POST", srv.URL, b)
	req.ContentLength = int64(b.left)
	resp, err := srv.Client().Do(req)
	b.returned.Store(true)
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	<-b.closed

	t.Logf("status %d; reads and closes of the body after Do returned: %d", resp.StatusCode, b.late.Load())
	if b.late.Load() == 0 {
		t.Error("none")
	}
}

type slowBody struct {
	left     int
	closed   chan struct{}
	returned atomic.Bool
	late     atomic.Int64
}

func (b *slowBody) Read(p []byte) (int, error) {
	if b.returned.Load() {
		b.late.Add(1)
	}
	if b.left == 0 {
		return 0, io.EOF
	}
	time.Sleep(5 * time.Millisecond)
	n := min(len(p), 1024, b.left)
	b.left -= n
	return n, nil
}

func (b *slowBody) Close() error {
	if b.returned.Load() {
		b.late.Add(1)
	}
	close(b.closed)
	return nil
}
