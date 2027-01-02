package checks

import (
	"encoding/json"
	jsonv2 "encoding/json/v2"
	"fmt"
	"math"
	"os/exec"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"testing"
	"time"
)

// A rule that lives on both sides, such as a text limit or a price, is written
// once in JavaScript and once in Go. These are the obvious ways to write it.
func TestJavaScriptAndGoDisagree(t *testing.T) {
	node, _ := exec.LookPath("node")
	for _, c := range []struct {
		question string
		js, says string // an expression and its value
		goSays   string
	}{
		{"length of a thumbs-up", `"👍".length`, "2", fmt.Sprint(len("👍"))},
		{"-2.5 rounded", `Math.round(-2.5)`, "-2", fmt.Sprint(math.Round(-2.5))},
		{"0.125 with two decimals", `(0.125).toFixed(2)`, "0.13", fmt.Sprintf("%.2f", 0.125)},
		{"123456789 in JSON, as text", `String(JSON.parse("123456789"))`, "123456789", fromJSON("123456789")},
		{"an empty text as a number", `Number("")`, "0", parseFloat("")},
		{"30 February 2026", `new Date("2026-02-30").toISOString().slice(0, 10)`, "2026-03-02", parseDate("2026-02-30")},
		{"straße in capitals", `"straße".toUpperCase()`, "STRASSE", strings.ToUpper("straße")},
		{"～ and 👍 sorted", `["～", "👍"].sort().join(" ")`, "👍 ～", sorted("～", "👍")},
		{"a byte-order mark trimmed", `"\uFEFFx".trim() === "x"`, "true", fmt.Sprint(strings.TrimSpace("\uFEFFx") == "x")},
		{"a word after an @", `/(?<=@)\w+/.exec("@go")[0]`, "go", find(`(?<=@)\w+`, "@go")},
		{"JSON read and written again", `JSON.stringify(JSON.parse('{"zeta":1,"alpha":2}'))`, `{"zeta":1,"alpha":2}`, again(`{"zeta":1,"alpha":2}`)},
		{"half an emoji in JSON", `JSON.stringify(JSON.parse('"\\ud83d"'))`, `"\ud83d"`, again(`"\ud83d"`)},
	} {
		if node != "" {
			out, err := exec.Command(node, "-p", c.js).Output()
			if got := strings.TrimSpace(string(out)); err != nil || got != c.says {
				t.Errorf("%s: Node says %q (%v), not %q", c.question, got, err, c.says)
			}
		}
		t.Logf("%-28s JavaScript %-22s Go %s", c.question, c.says, c.goSays)
		if c.goSays == c.says {
			t.Errorf("%s: Go agrees now", c.question)
		}
	}
}

func parseFloat(s string) string {
	f, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return err.Error()
	}
	return fmt.Sprint(f)
}

func parseDate(s string) string {
	d, err := time.Parse(time.DateOnly, s)
	if err != nil {
		return err.Error()
	}
	return d.Format(time.DateOnly)
}

func sorted(s ...string) string {
	slices.Sort(s)
	return strings.Join(s, " ")
}

func find(expr, s string) string {
	re, err := regexp.Compile(expr)
	if err != nil {
		return err.Error()
	}
	return re.FindString(s)
}

func fromJSON(s string) string {
	var v any
	if err := json.Unmarshal([]byte(s), &v); err != nil {
		return err.Error()
	}
	return fmt.Sprint(v)
}

func again(s string) string {
	var v any
	if err := json.Unmarshal([]byte(s), &v); err != nil {
		return err.Error()
	}
	b, _ := json.Marshal(v)
	return string(b)
}

// Go 1.27's new package reports half an emoji instead of replacing it.
func TestNewJSONRefusesHalfAnEmoji(t *testing.T) {
	var s string
	err := jsonv2.Unmarshal([]byte(`"\ud83d"`), &s)
	t.Log(err)
	if err == nil {
		t.Errorf("read %q", s)
	}
}
