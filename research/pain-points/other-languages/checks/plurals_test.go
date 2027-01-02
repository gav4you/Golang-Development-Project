package checks

import (
	"testing"

	"golang.org/x/text/feature/plural"
	"golang.org/x/text/language"
)

// "1,000,000 days" takes a form of its own in these languages. x/text's tables
// are from September 2017 and don't have it: https://go.dev/issue/80753.
func TestPluralsAreFrom2017(t *testing.T) {
	t.Log("x/text has the tables of CLDR", plural.CLDRVersion)
	for _, lang := range []string{"es", "fr", "it", "pt"} {
		form := plural.Cardinal.MatchPlural(language.MustParse(lang), 1_000_000, 0, 0, 0, 0)
		t.Logf("%s: many=%v other=%v", lang, form == plural.Many, form == plural.Other)
		if form == plural.Many {
			t.Errorf("%s is right now", lang)
		}
	}
}
