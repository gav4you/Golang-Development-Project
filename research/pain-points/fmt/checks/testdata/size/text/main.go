package main

import (
	"os"
	"strconv"
)

func main() { os.Stdout.WriteString(strconv.Itoa(len(os.Args)) + " items\n") }
