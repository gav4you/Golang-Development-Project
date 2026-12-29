// Every function here meets an error and loses it.
package main

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"strconv"
)

func dropped() {
	os.Remove("missing") // nobody looks at the error
}

func overwritten() (int, error) {
	a, err := strconv.Atoi("three")
	b, err := strconv.Atoi("4") // the first error is gone
	return a + b, err
}

func hidden() error {
	var err error
	if true {
		_, err := os.Open("missing") // a second err, for these lines only
		_ = err
	}
	return err
}

func turnedAround() error {
	if _, err := os.Open("missing"); err == nil { // == where != was meant
		return err
	}
	return nil
}

func goesOn() string {
	f, err := os.Open("missing")
	if err != nil {
		fmt.Println("can't open it") // and no return
	}
	return f.Name()
}

func wrapsNothing() error {
	var err error
	return fmt.Errorf("save: %w", err) // an error, though nothing went wrong
}

func madeAndForgotten() {
	errors.New("the disk is full") // vet
}

func wrongTarget(err error) bool {
	var target fs.PathError
	return errors.As(err, target) // vet
}

func main() {
	dropped()
	fmt.Println(overwritten())
	fmt.Println(hidden())
	fmt.Println(turnedAround())
	func() {
		defer func() { fmt.Println("panic:", recover()) }()
		fmt.Println(goesOn())
	}()
	fmt.Println(wrapsNothing())
	madeAndForgotten()
	func() {
		defer func() { fmt.Println("panic:", recover()) }()
		_, err := os.Open("missing")
		fmt.Println(wrongTarget(err))
	}()
	_, err := os.Open("missing")
	fmt.Println(err) // and no word about the line that it comes from
}
