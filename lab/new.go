package main

import (
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// newCommand makes the folder of a new experiment, with a record to fill in.
func newCommand(args []string) error {
	if len(args) != 2 {
		return errors.New("new needs a short name and a question, like: new start-up-order \"Which package starts first?\"")
	}
	name, question := args[0], args[1]
	all, err := records(os.DirFS(".."))
	if err != nil {
		return err
	}
	number := 50
	for _, r := range all {
		var n int
		fmt.Sscanf(r.id(), "EXP-%d", &n)
		number = max(number, n+1)
	}
	id := fmt.Sprintf("EXP-%03d", number)
	folder := id + "-" + name
	if !folderName.MatchString(folder) {
		return fmt.Errorf("%q: a name has small letters, digits and hyphens", name)
	}
	template, err := os.ReadFile(filepath.Join("experiments", "TEMPLATE.md"))
	if err != nil {
		return err
	}
	text := strings.NewReplacer(
		"EXP-000", id,
		"QUESTION", question,
		"DATE", time.Now().Format("2 January 2006"),
	).Replace(plain(template))
	dir := filepath.Join("experiments", folder)
	if err := os.Mkdir(dir, 0o777); err != nil {
		return err
	}
	if err := os.WriteFile(filepath.Join(dir, "README.md"), []byte(text), 0o666); err != nil {
		return err
	}
	fmt.Printf("lab/experiments/%s/README.md: write the prediction first, and add %s to QUESTIONS.md.\n", folder, id)
	return nil
}
