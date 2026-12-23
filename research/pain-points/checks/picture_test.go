package checks

import (
	"os"
	"testing"

	"golang.org/x/image/webp"
)

// golang.org/x/image/webp reads lossy WebP pictures with washed-out
// colours: https://go.dev/issue/40173. libwebp reads the same files right.
func TestWebPColours(t *testing.T) {
	type rgb [3]uint32
	for _, c := range []struct {
		file      string
		want, got rgb
	}{
		{"white", rgb{255, 255, 255}, rgb{235, 235, 235}},
		{"red", rgb{200, 30, 60}, rgb{190, 40, 67}},
		{"dark", rgb{16, 16, 16}, rgb{30, 30, 30}},
	} {
		f, err := os.Open("testdata/" + c.file + ".webp")
		if err != nil {
			t.Fatal(err)
		}
		defer f.Close()
		picture, err := webp.Decode(f)
		if err != nil {
			t.Fatal(err)
		}
		r, g, b, _ := picture.At(32, 32).RGBA()
		got := rgb{r >> 8, g >> 8, b >> 8}
		t.Logf("%-5s was saved as %v, Go reads %v", c.file, c.want, got)
		if got != c.got {
			t.Errorf("not %v", c.got)
		}
	}
}
