package hang

import (
	"os"
	"testing"
)

func TestBefore(t *testing.T) {}

func TestHangs(t *testing.T) {
	if os.Getenv("RUN_THE_EXAMPLES") == "" {
		t.Skip("slow_test.go runs this")
	}
	<-make(chan int)
}

func TestAfter(t *testing.T) {}
