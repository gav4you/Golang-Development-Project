package checks

import (
	"encoding/json"
	"os/exec"
	"strings"
	"testing"
	"time"
	_ "time/tzdata"
)

func in(t *testing.T, zone string) *time.Location {
	loc, err := time.LoadLocation(zone)
	if err != nil {
		t.Fatal(err)
	}
	return loc
}

const minute = "2006-01-02 15:04"

// What Go answers, and what people mean. The first line is one where both agree.
func TestCalendar(t *testing.T) {
	berlin := in(t, "Europe/Berlin")
	noon := time.Date(2026, 3, 28, 12, 0, 0, 0, berlin) // the clocks change that night
	for _, c := range []struct{ what, people, is string }{
		{"15 January plus a month", "2026-02-15",
			time.Date(2026, 1, 15, 0, 0, 0, 0, time.UTC).AddDate(0, 1, 0).Format(time.DateOnly)},
		{"31 January plus a month", "2026-02-28",
			time.Date(2026, 1, 31, 0, 0, 0, 0, time.UTC).AddDate(0, 1, 0).Format(time.DateOnly)},
		{"29 February plus a year", "2029-02-28",
			time.Date(2028, 2, 29, 0, 0, 0, 0, time.UTC).AddDate(1, 0, 0).Format(time.DateOnly)},
		{"tomorrow at noon, as 24 hours", "2026-03-29 12:00", noon.Add(24 * time.Hour).Format(minute)},
		{"tomorrow at noon, with AddDate", "2026-03-29 12:00", noon.AddDate(0, 0, 1).Format(minute)},
		{"half past two in a night without it", "an error", time.Date(2026, 3, 29, 2, 30, 0, 0, berlin).Format(minute)},
		{"30 February", "an error", time.Date(2026, 2, 30, 0, 0, 0, 0, time.UTC).Format(time.DateOnly)},
		{"a birthday, seen in New York", "2000-05-17",
			time.Date(2000, 5, 17, 0, 0, 0, 0, time.UTC).In(in(t, "America/New_York")).Format(time.DateOnly)},
		{"a date written with YYYY-MM-DD", "2026-12-29",
			time.Date(2026, 12, 29, 0, 0, 0, 0, time.UTC).Format("YYYY-MM-DD")},
	} {
		same := "the same"
		if c.people != c.is {
			same = "people mean " + c.people
		}
		t.Logf("%-38s %s, %s", c.what, c.is, same)
	}
	for what, wrong := range map[string]bool{
		"31 January": time.Date(2026, 1, 31, 0, 0, 0, 0, time.UTC).AddDate(0, 1, 0).Format(time.DateOnly) != "2026-03-03",
		"24 hours":   noon.Add(24*time.Hour).Hour() != 13,
		"AddDate":    noon.AddDate(0, 0, 1).Hour() != 12,
	} {
		if wrong {
			t.Errorf("%s: Go answers something else now", what)
		}
	}
}

// What Go can't read.
func TestReading(t *testing.T) {
	for text, can := range map[string]bool{"36h": true, "1d": false, "P1D": false, "PT36H": false, "1 day": false} {
		d, err := time.ParseDuration(text)
		t.Logf("duration %-6s %v %v", text, d, err)
		if can != (err == nil) {
			t.Errorf("%s: %v", text, err)
		}
	}
	for text, can := range map[string]bool{
		`"2026-12-29T10:00:00Z"`: true, `"2026-12-29"`: false, `"2026-12-29T10:00"`: false, `"2026-12-29 10:00:00"`: false,
	} {
		var at time.Time
		err := json.Unmarshal([]byte(text), &at)
		t.Logf("in JSON %-24s %v", text, err)
		if can != (err == nil) {
			t.Errorf("%s: %v", text, err)
		}
	}
}

// Go and Node each bring a copy of the world's time zones. This compares the
// clocks of all zones at noon on every day from 2024 to 2030.
func TestCopiesOfTheZones(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("Node isn't installed")
	}
	out, err := exec.Command(node, "testdata/zones.js").Output()
	if err != nil {
		t.Fatal(err)
	}
	var theirs struct {
		Node, Copy string
		Zones      map[string][]int // minutes ahead of UTC, for each day
	}
	if err := json.Unmarshal(out, &theirs); err != nil {
		t.Fatal(err)
	}
	different := 0
	for zone, days := range theirs.Zones {
		loc, err := time.LoadLocation(zone)
		if err != nil {
			t.Logf("Go doesn't know %s", zone)
			continue
		}
		n, first := 0, time.Time{}
		for i, day := 0, time.Date(2024, 1, 1, 12, 0, 0, 0, time.UTC); i < len(days); i, day = i+1, day.AddDate(0, 0, 1) {
			_, seconds := day.In(loc).Zone()
			if seconds != 60*days[i] {
				if n++; n == 1 {
					first = day
				}
			}
		}
		if n > 0 {
			different++
			t.Logf("%-28s %4d days, first on %s", zone, n, first.Format(time.DateOnly))
		}
	}
	t.Logf("%d of %d zones differ between Go's copy and that of Node %s (%s)", different, len(theirs.Zones), theirs.Node, theirs.Copy)
	if len(theirs.Zones) < 300 {
		t.Error("that's too few zones for a comparison")
	}
}

// Without a copy of the zones in the program or on the computer, there are none.
func TestWithoutZones(t *testing.T) {
	cmd := exec.Command("go", "run", "-trimpath", "./testdata/nozones")
	out, err := cmd.CombinedOutput()
	t.Logf("%s", out)
	if err != nil || !strings.Contains(string(out), "with UTC: ") {
		t.Fatal(err)
	}
}
