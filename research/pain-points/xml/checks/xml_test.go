package checks

import (
	"encoding/xml"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strconv"
	"strings"
	"testing"
	"time"
)

// again reads a document piece by piece and writes the same pieces.
func again(text string) (string, error) {
	var out strings.Builder
	d, e := xml.NewDecoder(strings.NewReader(text)), xml.NewEncoder(&out)
	for {
		piece, err := d.Token()
		if err == io.EOF {
			err = e.Flush()
			return out.String(), err
		}
		if err != nil {
			return "", err
		}
		if err := e.EncodeToken(piece); err != nil {
			return "", err
		}
	}
}

// Documents that Go reads and writes again, without any change in between.
func TestReadAndWrite(t *testing.T) {
	for _, c := range []struct {
		what, text string
		same       bool
	}{
		{"nothing special", `<note><to>Ana</to></note>`, true},
		{"an empty element", `<p>one<br/>two</p>`, false},
		{"a prefix, as in SOAP and in Word files", `<s:Body xmlns:s="urn:x"><s:Fault>no</s:Fault></s:Body>`, false},
		{"a prefix on an attribute", `<a xmlns:l="urn:l" l:href="b"></a>`, false},
		{"text that isn't to be read as XML", `<p><![CDATA[1 < 2]]></p>`, false},
		{"single quotes", `<p class='x'></p>`, false},
	} {
		got, err := again(c.text)
		t.Logf("%s\n  in   %s\n  out  %s %v", c.what, c.text, got, errText(err))
		if (got == c.text) != c.same {
			t.Errorf("the same: %v", !c.same)
		}
	}
}

func errText(err error) string {
	if err == nil {
		return ""
	}
	return "error: " + err.Error()
}

// Old documents say that they aren't in UTF-8. The package has no answer to
// that, and points to a function that the program has to bring.
func TestOldEncoding(t *testing.T) {
	var p struct {
		Text string `xml:",chardata"`
	}
	err := xml.Unmarshal([]byte("<?xml version=\"1.0\" encoding=\"ISO-8859-1\"?><p>caf\xe9</p>"), &p)
	t.Log(err)
	if err == nil {
		t.Error("Go reads it now: ", p.Text)
	}
}

// The same document, read by Go and by Python.
func TestSpeed(t *testing.T) {
	python, err := exec.LookPath("python3")
	if err != nil {
		t.Skip("Python isn't installed")
	}
	var b strings.Builder
	b.WriteString("<books>")
	for i := range 100_000 {
		b.WriteString(`<book id="` + strconv.Itoa(i) + `"><title>The book number ` + strconv.Itoa(i) + `</title><price>12.50</price></book>`)
	}
	b.WriteString("</books>")
	file := filepath.Join(t.TempDir(), "books.xml")
	if err := os.WriteFile(file, []byte(b.String()), 0o600); err != nil {
		t.Fatal(err)
	}
	best := func(f func() time.Duration) time.Duration {
		d := f()
		for range 4 {
			d = min(d, f())
		}
		return d
	}
	var books struct {
		Book []struct {
			ID    int     `xml:"id,attr"`
			Title string  `xml:"title"`
			Price float64 `xml:"price"`
		} `xml:"book"`
	}
	filled := best(func() time.Duration {
		books.Book = nil
		start := time.Now()
		if err := xml.Unmarshal([]byte(b.String()), &books); err != nil {
			t.Fatal(err)
		}
		return time.Since(start)
	})
	if len(books.Book) != 100_000 {
		t.Fatalf("%d books", len(books.Book))
	}
	pieces := best(func() time.Duration {
		start := time.Now()
		d := xml.NewDecoder(strings.NewReader(b.String()))
		for {
			if _, err := d.RawToken(); err == io.EOF {
				return time.Since(start)
			} else if err != nil {
				t.Fatal(err)
			}
		}
	})
	theirs := best(func() time.Duration {
		out, err := exec.Command(python, "-I", "testdata/read.py", file).Output()
		if err != nil {
			t.Fatal(err)
		}
		ms, err := strconv.ParseFloat(strings.TrimSpace(string(out)), 64)
		if err != nil {
			t.Fatal(err)
		}
		return time.Duration(ms * float64(time.Millisecond))
	})
	t.Logf("%.1f MB with 100,000 books. Go, into structs: %d ms. Go, only the pieces: %d ms. Python, into a tree: %d ms",
		float64(b.Len())/1e6, filled.Milliseconds(), pieces.Milliseconds(), theirs.Milliseconds())
	if filled < theirs {
		t.Error("Go is faster now")
	}
}
