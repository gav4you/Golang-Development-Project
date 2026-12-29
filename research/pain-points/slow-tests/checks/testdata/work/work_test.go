package work

import (
	"os"
	"sort"
	"strings"
	"testing"
)

// Counts words and sorts them, as many programs do.
func TestWork(t *testing.T) {
	if os.Getenv("RUN_THE_EXAMPLES") == "" {
		t.Skip("slow_test.go runs this")
	}
	text := strings.Repeat("the quick brown fox jumps over the lazy dog and runs away ", 20_000)
	for range 20 {
		count := map[string]int{}
		for _, word := range strings.Fields(text) {
			count[word]++
		}
		words := make([]string, 0, len(count))
		for word := range count {
			words = append(words, word)
		}
		sort.Strings(words)
		if len(words) != 11 {
			t.Fatal(words)
		}
	}
}
