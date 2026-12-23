package checks

import (
	"html/template"
	"strings"
	"testing"

	"golang.org/x/net/html"
)

// html/template finds a misspelled field when the page is drawn, not when the
// program is built, and by then part of the page has been sent.
func TestTemplateFailsHalfway(t *testing.T) {
	page := template.Must(template.New("page").Parse(`<h1>{{.Title}}</h1><p>{{.Autor}}</p>`))
	var sent strings.Builder
	err := page.Execute(&sent, struct{ Title, Author string }{"Hello", "Ana"})
	t.Logf("sent %q, then: %v", sent.String(), err)
	if err == nil || sent.String() != "<h1>Hello</h1><p>" {
		t.Error("it does something else now")
	}
}

// golang.org/x/net/html puts the attributes of some elements in another order.
func TestParserReordersAttributes(t *testing.T) {
	const in = `<a href="/" class="b">x</a>`
	doc, err := html.Parse(strings.NewReader(in))
	if err != nil {
		t.Fatal(err)
	}
	var out strings.Builder
	html.Render(&out, doc)
	t.Logf("read %s, wrote %s", in, out.String())
	if strings.Contains(out.String(), in) {
		t.Error("the order is kept now")
	}
}
