package checks

import (
	"context"
	"database/sql"
	"database/sql/driver"
	"errors"
	"io"
	"os/exec"
	"testing"
)

// A database with one table of two people. The connection breaks after the
// first of them if the query asks for that.
type database struct{}

func (database) Connect(context.Context) (driver.Conn, error) { return conn{}, nil }
func (database) Driver() driver.Driver                        { return nil }

type conn struct{}

func (conn) Prepare(string) (driver.Stmt, error) { return nil, errors.New("not needed") }
func (conn) Close() error                        { return nil }
func (conn) Begin() (driver.Tx, error)           { return nil, errors.New("not needed") }
func (conn) QueryContext(_ context.Context, query string, _ []driver.NamedValue) (driver.Rows, error) {
	return &rows{breaks: query == "SELECT first, last, city FROM people -- and the connection breaks"}, nil
}

type rows struct {
	n      int
	breaks bool
}

func (*rows) Columns() []string { return []string{"first", "last", "city"} }
func (*rows) Close() error      { return nil }
func (r *rows) Next(v []driver.Value) error {
	r.n++
	switch {
	case r.n == 1:
		v[0], v[1], v[2] = "Ana", "Lee", "Rome"
	case r.n == 2 && r.breaks:
		return errors.New("the connection is lost")
	case r.n == 2:
		v[0], v[1], v[2] = "Bob", "Ray", nil // no city
	default:
		return io.EOF
	}
	return nil
}

type person struct{ First, Last, City string }

// people is how most programs read a table.
func people(db *sql.DB, query string) (list []person, err error) {
	rows, err := db.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var p person
		var city sql.NullString
		if err := rows.Scan(&p.Last, &p.First, &city); err != nil { // the first two are swapped
			return nil, err
		}
		p.City = city.String
		list = append(list, p)
	}
	return list, nil // and nobody asks rows.Err()
}

func TestReading(t *testing.T) {
	db := sql.OpenDB(database{})
	defer db.Close()

	list, err := people(db, "SELECT first, last, city FROM people")
	t.Logf("two columns swapped: %+v %v", list, err)
	if len(list) != 2 || list[0].First != "Lee" || err != nil {
		t.Error("it's found now")
	}

	list, err = people(db, "SELECT first, last, city FROM people -- and the connection breaks")
	t.Logf("the connection breaks: %+v %v", list, err)
	if len(list) != 1 || err != nil {
		t.Error("it's found now")
	}

	rows, err := db.Query("SELECT first, last, city FROM people")
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	for rows.Next() {
		var p person
		err = errors.Join(err, rows.Scan(&p.First, &p.Last, &p.City))
	}
	t.Logf("somebody without a city: %v", err)
	if err == nil || rows.Err() != nil {
		t.Error("it works now")
	}

	if out, err := exec.Command("go", "vet", ".").CombinedOutput(); err != nil {
		t.Errorf("go vet finds something now: %s", out)
	}
}
