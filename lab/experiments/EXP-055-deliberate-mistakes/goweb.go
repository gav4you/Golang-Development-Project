package main

import (
	"archive/tar"
	"bytes"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
)

// The version of the Go Web Platform that result.txt is about.
const commit = "52701c2fe1d40ba197a53cab411b4b92b2a30902"

// get writes the platform's code at the recorded commit into dir, without touching the files here.
func get(dir string) (string, error) {
	if exec.Command("git", "cat-file", "-e", commit).Run() != nil {
		args := []string{"fetch", "--no-tags", "origin", commit}
		if shallow, err := exec.Command("git", "rev-parse", "--is-shallow-repository").Output(); err != nil {
			return "", fmt.Errorf("this needs the repository, not only its files: %w", err)
		} else if strings.TrimSpace(string(shallow)) == "true" {
			args = append(args, "--depth=1")
		}
		if out, err := exec.Command("git", args...).CombinedOutput(); err != nil {
			return "", fmt.Errorf("git %s: %w\n%s", strings.Join(args, " "), err, out)
		}
	}
	// The paths of git archive start in the current directory, so it runs at the top.
	top, err := exec.Command("git", "rev-parse", "--show-toplevel").Output()
	if err != nil {
		return "", err
	}
	cmd := exec.Command("git", "archive", commit, "go-web-platform/platform")
	cmd.Dir = strings.TrimSpace(string(top))
	files, err := cmd.Output()
	if err != nil {
		return "", fmt.Errorf("git archive: %w", err)
	}
	for r := tar.NewReader(bytes.NewReader(files)); ; {
		h, err := r.Next()
		if err == io.EOF {
			return filepath.Join(dir, "go-web-platform", "platform"), nil
		}
		if err != nil {
			return "", err
		}
		if h.Typeflag != tar.TypeReg {
			continue
		}
		name, err := filepath.Localize(h.Name)
		if err != nil {
			return "", err
		}
		text, err := io.ReadAll(r)
		if err != nil {
			return "", err
		}
		if err := write(filepath.Join(dir, name), string(text)); err != nil {
			return "", err
		}
	}
}

func command(dir, name string, args ...string) ([]byte, error) {
	cmd := exec.Command(name, args...)
	cmd.Dir = dir
	out, err := cmd.Output()
	if failed, ok := errors.AsType[*exec.ExitError](err); ok {
		err = fmt.Errorf("%s: %w\n%s", name, err, failed.Stderr)
	}
	return out, err
}

func write(file, text string) error {
	if err := os.MkdirAll(filepath.Dir(file), 0o755); err != nil {
		return err
	}
	return os.WriteFile(file, []byte(text), 0o644)
}
