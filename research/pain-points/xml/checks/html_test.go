package checks

import (
	"strings"
	"testing"

	"golang.org/x/net/html"
)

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
