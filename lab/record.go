package main

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"regexp"
	"slices"
	"strings"
	"time"
)

// A record is the README of an experiment. The table at its top is for people and for this program.
type record struct {
	folder string            // EXP-051-start-up-order
	text   string            // the whole file
	rows   map[string]string // the table, such as "Question": "Which package starts first?"
}

var (
	folderName = regexp.MustCompile(`^EXP-\d{3}-[a-z0-9]+(-[a-z0-9]+)*$`)
	tableRow   = regexp.MustCompile(`(?m)^\| \*\*(.+?)\*\* \| (.*) \|$`)
	level      = regexp.MustCompile(`^Level [0-5]: `)
	code       = regexp.MustCompile("`([^`]+)`")
	link       = regexp.MustCompile(`\]\(([^)\s]+)\)`)
	boardRow   = regexp.MustCompile(`(?m)^\| (Q-\d{2}) \|`)
	questionID = regexp.MustCompile(`Q-\d{2}`)
	newID      = regexp.MustCompile(`EXP-0[5-9]\d`) // the experiments up to EXP-049 are in archives
)

// id is the experiment's number, such as EXP-051.
func (r record) id() string { return r.folder[:len("EXP-000")] }

// row is what a row of the table says, or nothing if that is still the template's text.
func (r record) row(name string) string {
	if text := r.rows[name]; !strings.HasPrefix(text, "…") {
		return text
	}
	return ""
}

// open says that nobody has run the experiment yet.
func (r record) open() bool { return r.row("Answer") == "Open" }

// command is what repeats the experiment, in its folder.
func (r record) command() []string {
	found := code.FindStringSubmatch(r.row("Repeat it"))
	if found == nil {
		return nil
	}
	return strings.Fields(found[1])
}

// systems are the kinds of computer that the experiment is for.
func (r record) systems() []string {
	return slices.DeleteFunc([]string{"Linux", "Windows", "Mac"}, func(name string) bool {
		return !strings.Contains(r.row("Repeat it"), name)
	})
}

// weekly says that GitHub repeats the experiment every week.
func (r record) weekly() bool { return !r.open() && strings.Contains(r.row("Repeat it"), "every week") }

// records reads all experiments. The root of repo is the root of the repository.
func records(repo fs.FS) ([]record, error) {
	files, err := fs.Glob(repo, "lab/experiments/EXP-*/README.md")
	if err != nil {
		return nil, err
	}
	if len(files) == 0 {
		return nil, errors.New("there are no experiments here. Run this in the folder lab")
	}
	var all []record
	for _, file := range files {
		text, err := fs.ReadFile(repo, file)
		if err != nil {
			return nil, err
		}
		r := record{folder: path.Base(path.Dir(file)), text: plain(text), rows: map[string]string{}}
		if !folderName.MatchString(r.folder) {
			return nil, fmt.Errorf("%s: a folder's name is like EXP-051-start-up-order", r.folder)
		}
		for _, row := range tableRow.FindAllStringSubmatch(r.text, -1) {
			r.rows[row[1]] = strings.TrimSpace(row[2])
		}
		all = append(all, r)
	}
	return all, nil
}

// plain takes out the carriage returns that Git can add on Windows.
func plain(text []byte) string { return strings.ReplaceAll(string(text), "\r\n", "\n") }

// find returns the experiment with this number or folder.
func find(all []record, name string) (record, error) {
	for _, r := range all {
		if name == r.id() || name == r.folder {
			return r, nil
		}
	}
	return record{}, fmt.Errorf("there is no experiment %q", name)
}

func checkCommand([]string) error {
	repo := os.DirFS("..")
	problems, err := check(repo)
	if err != nil {
		return err
	}
	if len(problems) > 0 {
		return errors.New(strings.Join(problems, "\n"))
	}
	all, err := records(repo)
	fmt.Printf("%d experiments: their records are complete, and all links in the lab work.\n", len(all))
	return err
}

// check returns what is wrong with the records, the board of questions and the links.
func check(repo fs.FS) ([]string, error) {
	var problems []string
	wrong := func(where, format string, args ...any) {
		problems = append(problems, where+": "+fmt.Sprintf(format, args...))
	}

	text, err := fs.ReadFile(repo, "lab/QUESTIONS.md")
	if err != nil {
		return nil, err
	}
	board := plain(text)
	var questions []string
	for _, row := range boardRow.FindAllStringSubmatch(board, -1) {
		if slices.Contains(questions, row[1]) {
			wrong("QUESTIONS.md", "%s is there twice", row[1])
		}
		questions = append(questions, row[1])
	}

	all, err := records(repo)
	if err != nil {
		return nil, err
	}
	numbers := map[string]string{}
	for _, r := range all {
		if other := numbers[r.id()]; other != "" {
			wrong(r.folder, "%s has the same number", other)
		}
		numbers[r.id()] = r.folder
		for _, problem := range r.problems(questions) {
			wrong(r.folder, "%s", problem)
		}
		if !strings.Contains(board, r.id()) {
			wrong(r.folder, "QUESTIONS.md doesn't mention it")
		}
	}
	for _, id := range newID.FindAllString(board, -1) {
		if numbers[id] == "" {
			wrong("QUESTIONS.md", "there is no experiment %s", id)
			numbers[id] = "said"
		}
	}

	err = fs.WalkDir(repo, "lab", func(file string, _ fs.DirEntry, err error) error {
		if err != nil || path.Ext(file) != ".md" {
			return err
		}
		text, err := fs.ReadFile(repo, file)
		for _, found := range link.FindAllStringSubmatch(string(text), -1) {
			target, _, _ := strings.Cut(found[1], "#")
			if target == "" || strings.Contains(target, ":") {
				continue // the same page, or another website
			}
			if _, err := fs.Stat(repo, path.Join(path.Dir(file), target)); err != nil {
				wrong(file, "the link to %s leads nowhere", target)
			}
		}
		return err
	})
	return problems, err
}

// problems returns what is missing in a record. The questions are the numbers on the board.
func (r record) problems(questions []string) []string {
	var problems []string
	wrong := func(format string, args ...any) { problems = append(problems, fmt.Sprintf(format, args...)) }

	if !strings.HasPrefix(r.text, "# "+r.id()+" ") {
		wrong("the first line has to start with %q", "# "+r.id()+" ")
	}
	rows := []string{"Question", "Answer", "Repeat it", "Date", "Evidence", "Decision", "Next"}
	sections := []string{"Prediction", "Test", "Result", "What this doesn't show"}
	if r.open() { // a prediction is written down before the first run
		rows, sections = rows[:4], sections[:2]
	}
	for _, name := range rows {
		if r.row(name) == "" {
			wrong("the table needs a row %q", name)
		}
	}
	for _, name := range sections {
		_, rest, _ := strings.Cut(r.text, "\n## "+name+"\n")
		section, _, _ := strings.Cut(rest, "\n## ")
		if section = strings.TrimSpace(section); section == "" || strings.HasPrefix(section, "…") {
			wrong("it needs a section %q", name)
		}
	}

	if text := r.row("Evidence"); text != "" && !level.MatchString(text) {
		wrong("the evidence has to start with a level, such as \"Level 3: \"")
	}
	if r.row("Repeat it") != "" && (r.command() == nil || len(r.systems()) == 0) {
		wrong("the row \"Repeat it\" needs a command in backquotes, and Linux, Windows or Mac")
	}
	if text := r.row("Date"); text != "" {
		if _, err := time.Parse("2 January 2006", text); err != nil {
			wrong("the date has to look like 25 December 2026")
		}
	}
	for _, id := range questionID.FindAllString(r.row("Next"), -1) {
		if !slices.Contains(questions, id) {
			wrong("QUESTIONS.md has no question %s", id)
		}
	}
	return problems
}
