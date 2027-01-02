// Independent native comparator. Feed lines of hex-encoded Go string bytes.
package main

import (
    "bufio"
    "encoding/hex"
    "encoding/json"
    "os"
)

func main() {
    scan := bufio.NewScanner(os.Stdin)
    out := json.NewEncoder(os.Stdout)
    for scan.Scan() {
        raw, err := hex.DecodeString(scan.Text())
        if err != nil { panic(err) }
        pairs := make([][2]int, 0)
        for i, r := range string(raw) {
            pairs = append(pairs, [2]int{i, int(r)})
        }
        if err := out.Encode(pairs); err != nil { panic(err) }
    }
    if err := scan.Err(); err != nil { panic(err) }
}
