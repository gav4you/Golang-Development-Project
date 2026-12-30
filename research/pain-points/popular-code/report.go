package main

import (
	"fmt"
	"io"
	"slices"
	"strings"
)

// A row is one line of the report: how many there are in all projects together,
// and which share of something else that is.
type row struct {
	what string
	of   string // "" for no share, "1000" for each 1,000 lines
}

var tables = []struct {
	title string
	rows  []row
}{
	{"Size", []row{{"lines", ""}, {"files", ""}, {"packages", ""}, {"functions", ""}, {"generated files", ""}, {"generated lines", ""}, {"go:generate lines", ""}}},
	{"Errors", []row{
		{"error checks", "1000"}, {"lines that check an error", "lines"},
		{"errors handed on as they are", "error checks"}, {"errors handed on with a note", "error checks"},
		{"functions with an error", "functions"},
		{"errors dropped", "1000"}, {"errors dropped, printing", "errors dropped"}, {"errors dropped, that never come", "errors dropped"},
		{"errors dropped, deferred Close", "errors dropped"}, {"errors dropped, Close", "errors dropped"}, {"errors dropped, others", "errors dropped"},
		{"errors left out with _", "1000"},
	}},
	{"fmt", []row{
		{"files with fmt", "files"}, {"packages with fmt", "packages"}, {"calls of fmt", "1000"}, {"formats", "calls of fmt"},
		{"formats made at run time", "formats"}, {"formats without a verb", "formats"}, {"formats with only plain %s %d %v %q %w", "formats"},
		{"verbs", ""}, {"verbs with a flag, width or index", "verbs"},
	}},
	{"Interfaces", []row{
		{"interfaces", "1000"}, {"interfaces with one method", "interfaces"}, {"interfaces with two or three methods", "interfaces"},
		{"interfaces with four to nine methods", "interfaces"}, {"interfaces with ten or more methods", "interfaces"},
		{"interfaces promised by hand", "1000"},
		{"type assertions", "1000"}, {"type assertions that can panic", "type assertions"},
		{"type switches", "1000"}, {"type switches without default", "type switches"},
		{"pointers returned as an error", ""}, {"wrappers of a ResponseWriter", ""}, {"wrappers of a ResponseWriter that can't flush", "wrappers of a ResponseWriter"},
	}},
	{"Enums and nil", []row{
		{"enums", "1000"}, {"switches over an enum", "1000"}, {"switches over an enum, with default", "switches over an enum"},
		{"switches over an enum, complete", "switches over an enum"}, {"switches over an enum, not complete and without default", "switches over an enum"},
		{"checks for nil", "1000"},
	}},
	{"Language", []row{
		{"generic functions", "functions"}, {"function literals", "1000"}, {"function literals that only return", "function literals"},
		{"goroutines started", "1000"}, {"goroutines started that catch a panic", "goroutines started"}, {"goroutines started with a function from elsewhere", "goroutines started"}, {"calls of panic", ""}, {"calls of recover", ""},
		{"sends", "1000"}, {"sends in a select", "sends"}, {"sends that the list of leaks would miss", "sends"},
		{"conversions that can change a number", "1000"},
		{"exported variables", ""}, {"exported variables that hold an error", "exported variables"}, {"variables of other packages changed", ""},
		{"sets made of maps", "1000"}, {"appends that go to another variable", "1000"}, {"memory pools", ""}, {"garbage collector set by hand", ""}, {"garbage collector started by hand", ""},
		{"functions with a context", "functions"}, {"new contexts", ""}, {"new contexts in a function that has a context", "new contexts"}, {"sleeps", ""}, {"sleeps in a function that has a context", "sleeps"},
	}},
	{"Library", []row{
		{"files with encoding/json", "files"}, {"files with encoding/json/v2", "files"}, {"files with encoding/xml", "files"}, {"files with regexp", "files"}, {"files with reflect", "files"},
		{"files with text/template", "files"}, {"files with html/template", "files"}, {"files with database/sql", "files"}, {"files with os/exec", "files"}, {"files with plugin", "files"}, {"files with net/http/pprof", "files"}, {"files with container/heap", "files"}, {"files with time/tzdata", "files"}, {"files with C", ""},
		{"patterns", ""}, {"patterns made at run time", "patterns"}, {"struct tags", "1000"}, {"struct tags with a mistake", ""}, {"money in a float", ""},
		{"time layouts", ""}, {"time layouts that look wrong", ""}, {"waits of less than a microsecond", ""}, {"days added as 24 hours", ""}, {"time zones loaded by name", ""},
		{"rows read by hand", ""}, {"columns read by hand", ""}, {"checks for a private address", ""},
		{"web requests without a time limit", ""}, {"HTTP clients made", ""}, {"HTTP clients made without a time limit", "HTTP clients made"}, {"HTTP servers made", ""}, {"HTTP servers made without a time limit", "HTTP servers made"}, {"HTTP servers started in the short way", ""},
	}},
	{"Project", []row{
		{"exported names", ""}, {"exported names without a comment", "exported names"},
		{"functions and types with a comment", ""}, {"comments that begin with another name", "functions and types with a comment"},
		{"modules", ""}, {"modules through others", ""}, {"all modules", ""}, {"replaced modules", ""},
		{"folder cmd", ""}, {"folder internal", ""}, {"folder pkg", ""}, {"folder src", ""},
		{"with TypeScript, Vue or Svelte", ""}, {"with Tailwind", ""}, {"with a linter set up", ""}, {"with a tool to build", ""}, {"with make", ""}, {"with Task", ""}, {"with Mage", ""}, {"with just", ""}, {"with air", ""},
		{"with a container", ""}, {"with an empty container", ""}, {"with a container from distroless", ""}, {"with a container from Alpine", ""}, {"that add certificates or time zones to one", ""},
		{"that test with -race", ""}, {"that set a time limit for tests", ""}, {"that switch C off", ""},
	}},
}

// tools are modules that help with a pain point.
var tools = []struct{ point, modules string }{
	{"checks in tests", "github.com/stretchr/testify github.com/google/go-cmp github.com/onsi/gomega gotest.tools/v3"},
	{"leaks in tests", "go.uber.org/goleak"},
	{"containers for tests", "github.com/testcontainers/testcontainers-go github.com/ory/dockertest/v3"},
	{"errors with a trace", "github.com/pkg/errors github.com/cockroachdb/errors github.com/samber/oops github.com/go-errors/errors github.com/hashicorp/go-multierror"},
	{"trying again", "github.com/cenkalti/backoff github.com/cenkalti/backoff/v4 github.com/cenkalti/backoff/v5 github.com/hashicorp/go-retryablehttp github.com/avast/retry-go github.com/avast/retry-go/v4 github.com/sethvargo/go-retry"},
	{"JSON", "github.com/json-iterator/go github.com/goccy/go-json github.com/bytedance/sonic github.com/tidwall/gjson github.com/tidwall/sjson github.com/mailru/easyjson github.com/go-json-experiment/json"},
	{"XML", "github.com/beevik/etree github.com/antchfx/xmlquery github.com/clbanning/mxj/v2"},
	{"decimals", "github.com/shopspring/decimal github.com/cockroachdb/apd/v3 github.com/ericlagergren/decimal"},
	{"patterns", "github.com/dlclark/regexp2 github.com/dlclark/regexp2/v2 github.com/wasilibs/go-re2 github.com/coregx/coregex"},
	{"databases", "github.com/jmoiron/sqlx github.com/jackc/pgx/v5 gorm.io/gorm xorm.io/xorm entgo.io/ent github.com/Masterminds/squirrel github.com/uptrace/bun github.com/pocketbase/dbx"},
	{"SQLite", "modernc.org/sqlite github.com/mattn/go-sqlite3 github.com/ncruces/go-sqlite3 github.com/glebarez/sqlite"},
	{"checking input", "github.com/go-playground/validator/v10 github.com/go-ozzo/ozzo-validation/v4 github.com/asaskevich/govalidator"},
	{"settings", "github.com/spf13/viper github.com/knadh/koanf/v2 github.com/mitchellh/mapstructure github.com/go-viper/mapstructure/v2"},
	{"command line", "github.com/spf13/cobra github.com/urfave/cli/v2 github.com/urfave/cli/v3 github.com/spf13/pflag github.com/alecthomas/kong"},
	{"logs", "go.uber.org/zap github.com/sirupsen/logrus github.com/rs/zerolog k8s.io/klog/v2 github.com/hashicorp/go-hclog"},
	{"looking inside", "go.opentelemetry.io/otel github.com/prometheus/client_golang"},
	{"compression", "github.com/klauspost/compress github.com/andybalholm/brotli github.com/DataDog/zstd"},
	{"HTTP/3", "github.com/quic-go/quic-go"},
	{"WebSockets", "github.com/gorilla/websocket github.com/coder/websocket nhooyr.io/websocket github.com/gobwas/ws"},
	{"collections", "github.com/samber/lo github.com/deckarep/golang-set github.com/deckarep/golang-set/v2 github.com/wk8/go-ordered-map/v2 github.com/emirpasic/gods github.com/emirpasic/gods/v2 github.com/google/btree github.com/tidwall/btree github.com/hashicorp/golang-lru/v2 github.com/hashicorp/golang-lru"},
	{"limits of a container", "go.uber.org/automaxprocs github.com/KimMachineGun/automemlimit"},
	{"other languages", "golang.org/x/text github.com/nicksnyder/go-i18n/v2 github.com/leonelquinteros/gotext"},
	{"dates", "github.com/araddon/dateparse github.com/golang-module/carbon/v2 github.com/dromara/carbon/v2 github.com/sosodev/duration github.com/jinzhu/now cloud.google.com/go"},
	{"plugins", "github.com/hashicorp/go-plugin github.com/tetratelabs/wazero github.com/traefik/yaegi github.com/dop251/goja github.com/yuin/gopher-lua"},
	{"C without a C compiler", "github.com/ebitengine/purego"},
	{"pictures", "golang.org/x/image github.com/disintegration/imaging github.com/HugoSmits86/nativewebp github.com/gen2brain/avif github.com/gen2brain/webp github.com/chai2010/webp"},
	{"pages", "github.com/a-h/templ github.com/yuin/goldmark github.com/microcosm-cc/bluemonday"},
}

func report(w io.Writer, counts []*count) {
	fmt.Fprintf(w, "%-52s %12s %9s %9s\n", "PROJECT", "lines", "modules", "all")
	for _, c := range counts {
		fmt.Fprintf(w, "%-52s %12d %9d %9d\n", c.name, c.n["lines"], c.n["modules"], c.n["all modules"])
	}
	fmt.Fprintf(w, "\nThe share is of all projects together, the middle that of the middle project.\n")
	total := map[string]int{}
	for _, c := range counts {
		for name, n := range c.n {
			total[name] += n
		}
	}
	for _, t := range tables {
		fmt.Fprintf(w, "\n%-56s %10s %9s %9s %9s\n", strings.ToUpper(t.title), "total", "share", "middle", "projects")
		for _, r := range t.rows {
			share, middle, with := "", "", 0
			var each []float64
			for _, c := range counts {
				n := c.n[r.what]
				if n > 0 {
					with++
				}
				switch base := c.n[r.of]; {
				case r.of == "":
					each = append(each, float64(n))
				case r.of == "1000":
					each = append(each, 1000*float64(n)/float64(c.n["lines"]))
				case base > 0:
					each = append(each, 100*float64(n)/float64(base))
				}
			}
			switch {
			case r.of == "":
				middle = fmt.Sprintf("%.0f", median(each))
			case r.of == "1000":
				share = fmt.Sprintf("%.2f/1000", 1000*float64(total[r.what])/float64(total["lines"]))
				middle = fmt.Sprintf("%.2f", median(each))
			case total[r.of] > 0:
				share = fmt.Sprintf("%.1f%%", 100*float64(total[r.what])/float64(total[r.of]))
				middle = fmt.Sprintf("%.1f%%", median(each))
			}
			fmt.Fprintf(w, "%-56s %10d %9s %9s %9d\n", r.what, total[r.what], share, middle, with)
		}
	}

	fmt.Fprintf(w, "\nVERBS OF FMT AND ITS FUNCTIONS\n")
	verbs, functions := map[string]int{}, map[string]int{}
	for name, n := range total {
		if strings.HasPrefix(name, "%") {
			verbs[name] = n
		} else if strings.HasPrefix(name, "fmt.") {
			functions[name] = n
		}
	}
	for _, m := range []map[string]int{verbs, functions} {
		all := 0
		for _, n := range m {
			all += n
		}
		for _, name := range sorted(m) {
			fmt.Fprintf(w, "%-16s %10d %6.1f%%\n", name, m[name], 100*float64(m[name])/float64(all))
		}
		fmt.Fprintln(w)
	}

	fmt.Fprintf(w, "MODULES THAT HELP, AND HOW MANY PROJECTS REQUIRE THEM\n")
	for _, t := range tools {
		any, parts := 0, map[string]int{}
		for _, c := range counts {
			found := false
			for m := range strings.FieldsSeq(t.modules) {
				if c.uses[m] {
					parts[m]++
					found = true
				}
			}
			if found {
				any++
			}
		}
		fmt.Fprintf(w, "%-24s %3d", t.point, any)
		for _, m := range sorted(parts) {
			fmt.Fprintf(w, "  %s %d", m, parts[m])
		}
		fmt.Fprintln(w)
	}

	fmt.Fprintf(w, "\nTO LOOK AT BY HAND\n")
	for _, c := range counts {
		for _, note := range c.notes {
			fmt.Fprintf(w, "%s: %s\n", c.name, note)
		}
	}
}

func median(v []float64) float64 {
	if len(v) == 0 {
		return 0
	}
	slices.Sort(v)
	if n := len(v); n%2 == 0 {
		return (v[n/2-1] + v[n/2]) / 2
	}
	return v[len(v)/2]
}
