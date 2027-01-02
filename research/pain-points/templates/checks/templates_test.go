package checks

import (
	"html/template"
	"net/http"
	"net/http/httptest"
	"os/exec"
	"strings"
	"testing"
)

type article struct{ Title, Author string }

// All of these start without a complaint, and go vet has none either.
func TestMistakes(t *testing.T) {
	for _, c := range []struct{ what, page, sent string }{
		{"no mistake", `<h1>{{.Title}}</h1><p>{{.Author}}</p>`, "<h1>Hello</h1><p>Ana</p>"},
		{"a misspelled name", `<h1>{{.Title}}</h1><p>{{.Autor}}</p>`, "<h1>Hello</h1><p>"},
		{"a text where a list was meant", `<h1>{{.Title}}</h1>{{range .Author}}{{.}}{{end}}`, "<h1>Hello</h1>"},
		{"a function with too many values", `<h1>{{.Title}}</h1>{{len .Author .Title}}`, "<h1>Hello</h1>"},
	} {
		page := template.Must(template.New("page").Parse(c.page))
		w := httptest.NewRecorder()
		err := page.Execute(w, article{"Hello", "Ana"})
		t.Logf("%s: status %d, sent %q, then %v", c.what, w.Code, w.Body, err)
		if w.Code != http.StatusOK || w.Body.String() != c.sent || (err != nil) != (c.what != "no mistake") {
			t.Error("it does something else now")
		}
	}
	if out, err := exec.Command("go", "vet", ".").CombinedOutput(); err != nil {
		t.Errorf("go vet finds something now: %s", out)
	}
}

// What html/template is good at: a text from a visitor can't become code.
func TestSafe(t *testing.T) {
	page := template.Must(template.New("page").Parse(`<a href="{{.Author}}" onclick="say({{.Title}})">{{.Title}}</a>`))
	var b strings.Builder
	if err := page.Execute(&b, article{`<script>x</script>`, `javascript:steal()`}); err != nil {
		t.Fatal(err)
	}
	t.Log(b.String())
	if strings.Contains(b.String(), "<script>") || strings.Contains(b.String(), "javascript:") {
		t.Error("it isn't safe")
	}
}
