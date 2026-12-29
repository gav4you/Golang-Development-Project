// Every line that prints here is wrong, and all of it compiles. The comment
// says whether go vet finds the mistake.
package main

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
)

type logger interface {
	Logf(format string, args ...any)
}

type console struct{}

func (console) Logf(format string, args ...any) { fmt.Printf(format, args...) }

type login struct{ User, Password string }

type celsius float64

func (c *celsius) String() string { return fmt.Sprintf("%.1f °C", float64(*c)) }

func main() {
	fmt.Printf("%d items\n", "three") // vet
	fmt.Printf("%s and %s\n", "one")  // vet
	fmt.Printf("%s\n", "one", "two")  // vet
	fmt.Println("%d items", 3)        // vet

	var count any = "three"
	fmt.Printf("%d items\n", count) // the type is known only at run time

	items := map[string]string{"en": "%d items\n", "de": "%s Teile\n"}
	fmt.Printf(items["de"], 3) // so is the format

	print := fmt.Printf
	print("%d items\n", "three") // a function in a variable

	var log logger = console{}
	log.Logf("%d items\n", "three") // vet

	n := 3
	fmt.Printf("%d items\n", &n) // the address of n, as a number

	fmt.Printf("signing in as %v\n", login{"ana", "hunter2"}) // the password

	fmt.Println("it is", celsius(21)) // not "21.0 °C", which takes a pointer

	_, err := os.Open("missing")
	err = fmt.Errorf("read settings: %v", err) // %v where %w was meant
	fmt.Println("missing:", errors.Is(err, fs.ErrNotExist))
}
