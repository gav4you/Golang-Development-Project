// Asks for a time zone on a computer that has no list of them, as in a small
// container or on Windows.
package main

import (
	"fmt"
	"os"
	"os/exec"
	"syscall"
	"time"
)

func main() {
	if len(os.Args) > 1 {
		berlin, err := time.LoadLocation("Europe/Berlin")
		if err != nil {
			fmt.Println("the zone:", err)
			berlin = time.UTC // what many programs do then
		}
		noon := time.Date(2026, 7, 1, 10, 0, 0, 0, time.UTC)
		fmt.Println("with UTC:", noon.In(berlin).Format("15:04"), "and in Berlin it's 12:00")
		return
	}
	self, err := os.Executable()
	if err != nil {
		panic(err)
	}
	cmd := exec.Command(self, "again")
	dir, err := os.MkdirTemp("", "empty")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(dir)
	code, err := os.ReadFile(self)
	if err != nil {
		panic(err)
	}
	if err := os.WriteFile(dir+"/program", code, 0o755); err != nil {
		panic(err)
	}
	cmd.Path, cmd.Dir = "/program", "/"
	cmd.SysProcAttr = &syscall.SysProcAttr{Chroot: dir}
	cmd.Env = []string{}
	out, err := cmd.CombinedOutput()
	fmt.Printf("%s", out)
	if err != nil {
		fmt.Println("this needs root:", err, "with UTC: not tried")
	}
}
