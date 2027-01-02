package checks

import (
	"encoding/json"
	jsonv2 "encoding/json/v2"
	"strings"
	"testing"
	"time"
)

type account struct {
	Name    string
	IsAdmin bool
	Limit   int
	Tags    []string
	Closed  time.Time `json:",omitempty"`
}

// The same questions for the package that nearly every program uses and for the
// one that came with Go 1.27.
func TestBothPackages(t *testing.T) {
	read := func(text string, v any) (string, string) {
		say := func(err error, v any) string {
			if err != nil {
				return "error: " + strings.ReplaceAll(err.Error(), "\n", " ")
			}
			b, _ := json.Marshal(v)
			return string(b)
		}
		var a, b account
		if v != nil {
			var x, y any
			return say(json.Unmarshal([]byte(text), &x), &x), say(jsonv2.Unmarshal([]byte(text), &y), &y)
		}
		one, two := say(json.Unmarshal([]byte(text), &a), a.IsAdmin), say(jsonv2.Unmarshal([]byte(text), &b), b.IsAdmin)
		return one, two
	}
	write := func(v any) (string, string) {
		a, err := json.Marshal(v)
		if err != nil {
			t.Fatal(err)
		}
		b, err := jsonv2.Marshal(v)
		if err != nil {
			t.Fatal(err)
		}
		return string(a), string(b)
	}
	type closing struct {
		Closed time.Time `json:"closed,omitempty"`
	}
	for _, c := range []struct {
		what     string
		old, new string // what we saw on 29 December 2026
		ask      func() (string, string)
	}{
		{`{"IsAdmin":true}, the control`, "true", "true",
			func() (string, string) { return read(`{"IsAdmin":true}`, nil) }},
		{`{"ISADMIN":true}, is it an admin?`, "true", "false",
			func() (string, string) { return read(`{"ISADMIN":true}`, nil) }},
		{`{"IsAdmin":false,"isadmin":true}`, "true", "false",
			func() (string, string) { return read(`{"IsAdmin":false,"isadmin":true}`, nil) }},
		{`{"IsAdmin":false,"IsAdmin":true}`, "true", "error: ",
			func() (string, string) { return read(`{"IsAdmin":false,"IsAdmin":true}`, nil) }},
		{`{"IsAdmn":true}, a misspelled name`, "false", "false",
			func() (string, string) { return read(`{"IsAdmn":true}`, nil) }},
		{`{"IsAdmin":null}`, "false", "false",
			func() (string, string) { return read(`{"IsAdmin":null}`, nil) }},
		{`9007199254740993, into any`, "9007199254740992", "9007199254740992",
			func() (string, string) { return read(`9007199254740993`, true) }},
		{`a list that is nil`, "null", "[]",
			func() (string, string) { return write([]string(nil)) }},
		{`a time that isn't set, with omitempty`, `{"closed":"0001-01-01T00:00:00Z"}`, `{"closed":"0001-01-01T00:00:00Z"}`,
			func() (string, string) { return write(closing{}) }},
		{`<b>`, `"\u003cb\u003e"`, `"<b>"`,
			func() (string, string) { return write("<b>") }},
	} {
		a, b := c.ask()
		t.Logf("%-40s %-38s %s", c.what, a, b)
		if a != c.old || !strings.HasPrefix(b, c.new) {
			t.Errorf("not %s and %s", c.old, c.new)
		}
	}
}

// Which key was missing? A program that doesn't use pointers can't know.
func TestMissing(t *testing.T) {
	var missing, zero account
	if json.Unmarshal([]byte(`{}`), &missing) != nil || json.Unmarshal([]byte(`{"Limit":0}`), &zero) != nil {
		t.Fatal("it can't read them")
	}
	t.Logf("no limit given: %d, a limit of nothing: %d", missing.Limit, zero.Limit)
	if missing.Limit != zero.Limit {
		t.Error("they differ now")
	}
}

// Where is the mistake?
func TestErrors(t *testing.T) {
	text := "{\n  \"Name\": \"ana\",\n  \"Limit\": \"ten\"\n}"
	var a account
	one, two := json.Unmarshal([]byte(text), &a), jsonv2.Unmarshal([]byte(text), &a)
	t.Logf("encoding/json:    %v", one)
	t.Logf("encoding/json/v2: %v", two)
	for _, err := range []error{one, two} {
		if err == nil || strings.Contains(err.Error(), "line 3") {
			t.Errorf("it says the line now, or nothing at all: %v", err)
		}
	}
}

var list = func() []byte {
	accounts := make([]account, 2000)
	for i := range accounts {
		accounts[i] = account{Name: strings.Repeat("ana ", 5), Limit: i, Tags: []string{"new", "paying", "north"}}
	}
	b, err := json.Marshal(accounts)
	if err != nil {
		panic(err)
	}
	return b
}()

func BenchmarkReadOld(b *testing.B) {
	b.SetBytes(int64(len(list)))
	for b.Loop() {
		var a []account
		if err := json.Unmarshal(list, &a); err != nil {
			b.Fatal(err)
		}
	}
}

func BenchmarkReadNew(b *testing.B) {
	b.SetBytes(int64(len(list)))
	for b.Loop() {
		var a []account
		if err := jsonv2.Unmarshal(list, &a); err != nil {
			b.Fatal(err)
		}
	}
}
