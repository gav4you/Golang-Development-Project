// Local browser follow-up. Run from this directory with go run server.go.
package main

import (
 "bytes"
 "compress/gzip"
 "crypto/sha256"
 "encoding/json"
 "fmt"
 "log"
 "net/http"
 "strconv"
 "time"
)

func member(s string) []byte {
 var b bytes.Buffer
 z := gzip.NewWriter(&b)
 if _, err := z.Write([]byte(s)); err != nil { panic(err) }
 if err := z.Close(); err != nil { panic(err) }
 return b.Bytes()
}

func reply(w http.ResponseWriter, r *http.Request) {
 var buf bytes.Buffer
 if err := json.NewEncoder(&buf).Encode(123456); err != nil {
  http.Error(w, "encode failed", 500)
  return
 }
 raw := buf.Bytes()
 // Freeze checks before compression. Faults are confined to this fixture.
 wire := member(string(raw))
 switch r.URL.Path {
 case "/valid":
 case "/cut":
  n, err := strconv.Atoi(r.URL.Query().Get("n"))
  if err != nil || n<1 || n>=len(wire) { http.Error(w,"range",400); return }
  wire=wire[:n]
 case "/ordered":
  wire=bytes.Join([][]byte{member("12"),member("34"),member("56\n")},nil)
 case "/swapped":
  wire=bytes.Join([][]byte{member("34"),member("12"),member("56\n")},nil)
 case "/lost":
  wire=bytes.Join([][]byte{member("12"),member("56\n")},nil)
 default: http.NotFound(w,r);return
 }
 h:=w.Header()
 h.Set("Cache-Control","no-store")
 h.Set("Content-Type","application/json")
 h.Set("Content-Encoding","gzip")
 h.Set("Content-Length",strconv.Itoa(len(wire)))
 h.Set("X-ForX-JSON-Bytes",strconv.Itoa(len(raw)))
 h.Set("X-ForX-JSON-SHA256",fmt.Sprintf("%x",sha256.Sum256(raw)))
 if _,err:=w.Write(wire);err!=nil {log.Print(err)}
}

func main(){
 mux:=http.NewServeMux()
 mux.HandleFunc("/",func(w http.ResponseWriter,r *http.Request){
  switch r.URL.Path {
  case "/": http.ServeFile(w,r,"browser.html")
  case "/api.mjs","/arena.mjs","/candidate/api.mjs","/candidate/arena.mjs":
   w.Header().Set("Content-Type","text/javascript")
   http.ServeFile(w,r,"."+r.URL.Path)
  default: reply(w,r)
  }
 })
 s:=&http.Server{Addr:"127.0.0.1:8035",Handler:mux,ReadHeaderTimeout:5*time.Second}
 log.Fatal(s.ListenAndServe())
}
