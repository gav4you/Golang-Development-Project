// Offline witness for encoding/json v1. No module downloads.
// Run with GOTOOLCHAIN=local GOPROXY=off go test manifest_test.go
package manifest

import (
    "bytes"
    "encoding/json"
    "testing"
)

// firstBranch is restricted to flat objects containing only import and
// default. Both conditions are active in these controls. It also accepts null.
func firstBranch(t *testing.T, raw []byte) string {
    t.Helper()
    d := json.NewDecoder(bytes.NewReader(raw))
    tok, err := d.Token()
    if err != nil || tok != json.Delim('{') { t.Fatal("expected object") }
    key, err := d.Token()
    if err != nil || (key != "default" && key != "import") { t.Fatal("unexpected key") }
    var target *string
    if err := d.Decode(&target); err != nil { t.Fatal(err) }
    if target == nil { return "ERR_PACKAGE_PATH_NOT_EXPORTED" }
    return *target
}

func TestMapReencoding(t *testing.T) {
    cases := []struct{ input, before, after string }{
        {`{"import":"./client.js","default":"./fallback.js"}`, "./client.js", "./fallback.js"},
        {`{"default":"./fallback.js","import":"./client.js"}`, "./fallback.js", "./fallback.js"},
        {`{"import":null,"default":"./general.js"}`, "ERR_PACKAGE_PATH_NOT_EXPORTED", "./general.js"},
    }
    var previous []byte
    for i, c := range cases {
        raw := json.RawMessage(c.input)
        kept, err := json.Marshal(raw)
        if err != nil { t.Fatal(err) }
        var m map[string]json.RawMessage
        if err := json.Unmarshal(raw, &m); err != nil { t.Fatal(err) }
        sorted, err := json.Marshal(m)
        if err != nil { t.Fatal(err) }
        if firstBranch(t, kept) != c.before || firstBranch(t, sorted) != c.after {
            t.Fatalf("case %d raw %s map %s", i, kept, sorted)
        }
        if i == 1 && !bytes.Equal(previous, sorted) { t.Fatal("expected identical sorted forms") }
        previous = sorted
    }
}
