// A small app in development, as the docs of package gotwdev have it. It keeps
// its data in a file next to its code when it runs with -data.
package main

import (
	"context"
	"encoding/json"
	"flag"
	"html/template"
	"log"
	"net/http"
	"os"
	"strconv"
	"sync"

	"github.com/gav4you/go4wind/gotw"
	"github.com/gav4you/go4wind/gotwhttp/gotwdev"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "")
	data := flag.String("data", "", "file for the orders")
	visits := flag.String("visits", "", "file for the number of visits")
	flag.Parse()
	styles := gotwdev.New(context.Background(), "/styles/", gotw.Options{Input: "input.css"})
	http.Handle("GET /styles/", styles)

	var mu sync.Mutex
	orders := []string{}
	page := func(w http.ResponseWriter, name, message string) {
		t, err := template.ParseFiles("templates/" + name + ".html")
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		mu.Lock()
		defer mu.Unlock()
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		t.Execute(w, map[string]any{"Styles": styles.Tags(), "Message": message, "Orders": len(orders)})
	}
	count := 0
	http.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		log.Print("GET /")
		if *visits != "" {
			mu.Lock()
			count++
			os.WriteFile(*visits, []byte(strconv.Itoa(count)), 0o644)
			mu.Unlock()
		}
		page(w, "home", "")
	})
	http.HandleFunc("GET /order", func(w http.ResponseWriter, r *http.Request) { page(w, "order", "") })
	http.HandleFunc("POST /order", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		orders = append(orders, r.FormValue("name"))
		log.Print("ORDER ", len(orders))
		if *data != "" {
			text, _ := json.Marshal(orders)
			os.WriteFile(*data, text, 0o644)
		}
		mu.Unlock()
		page(w, "order", "Thank you, "+r.FormValue("name"))
	})
	log.Fatal(http.ListenAndServe(*addr, nil))
}
