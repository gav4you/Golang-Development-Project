package main

import (
	"go/ast"
	"go/token"
	"go/types"
	"strings"
)

const missed = "sends that the list of leaks would miss"

// send counts a value that is sent to a channel. If nobody ever receives it,
// Go's list of leaks misses the goroutine when the value is kept in the same
// place as the channel, or in one that leads to it (../goroutine-leaks). Such
// a place is an object, as in x.channel <- x.value, or what a goroutine took
// over from the function around it.
func (c *count) send(n *ast.SendStmt, stack []ast.Node) {
	c.n["sends"]++
	if s, ok := stack[len(stack)-1].(*ast.CommClause); ok && s.Comm == n {
		c.n["sends in a select"]++ // which copies the value first
		return
	}
	channel, value := c.info.TypeOf(n.Chan), c.info.TypeOf(n.Value)
	if channel == nil || value == nil {
		return
	}
	if t, ok := channel.Underlying().(*types.Chan); ok && !types.Identical(t.Elem(), value) {
		return // the value becomes an interface first, which is a copy too
	}
	object, ok := c.object(n.Value)
	if !ok {
		return
	}
	if object != "" {
		if strings.HasPrefix(types.ExprString(n.Chan), object+".") {
			c.place(n.Pos(), missed)
		}
		return
	}

	// The innermost function has to be one that starts as a goroutine.
	i := len(stack) - 1
	for ; i >= 3; i-- {
		if _, ok := stack[i].(*ast.FuncLit); ok {
			break
		}
	}
	if i < 3 || !startsGoroutine(stack[i-1], stack[i-2]) {
		return
	}
	v, w := c.variable(n.Value), c.variable(n.Chan)
	if v != nil && w != nil && !within(v, stack[i]) && !within(w, stack[i]) && c.takenByValue(v, stack[1]) {
		c.place(n.Pos(), missed)
	}
}

func within(v *types.Var, n ast.Node) bool { return n.Pos() <= v.Pos() && v.Pos() < n.End() }

// object gives the pointer that leads to the place where e is kept, and "" if
// e is a variable or a part of one.
func (c *count) object(e ast.Expr) (pointer string, ok bool) {
	switch e := ast.Unparen(e).(type) {
	case *ast.Ident:
		return "", true
	case *ast.SelectorExpr:
		sel := c.info.Selections[e]
		if sel == nil || sel.Kind() != types.FieldVal {
			return "", false
		}
		if _, ok := sel.Recv().Underlying().(*types.Pointer); ok {
			return types.ExprString(e.X), len(sel.Index()) == 1
		}
		if sel.Indirect() { // a field of an embedded pointer
			return "", false
		}
		return c.object(e.X)
	}
	return "", false
}

// variable gives the variable that e begins with, unless it belongs to the
// whole package.
func (c *count) variable(e ast.Expr) *types.Var {
	switch e := ast.Unparen(e).(type) {
	case *ast.Ident:
		if v, ok := c.info.Uses[e].(*types.Var); ok && v.Parent() != nil && v.Pkg() != nil && v.Parent() != v.Pkg().Scope() {
			return v
		}
	case *ast.SelectorExpr:
		return c.variable(e.X)
	}
	return nil
}

// startsGoroutine says whether a function is started by go f(), or handed to
// the method Go of a group.
func startsGoroutine(call, outer ast.Node) bool {
	f, ok := call.(*ast.CallExpr)
	if !ok {
		return false
	}
	if g, ok := outer.(*ast.GoStmt); ok {
		return g.Call == f
	}
	sel, ok := f.Fun.(*ast.SelectorExpr)
	return ok && sel.Sel.Name == "Go"
}

// takenByValue says whether the functions inside of another one get the value
// of its variable v. Otherwise they get its address, and v is kept in a place
// of its own. Go decides that in cmd/compile/internal/escape: v has to be
// small, nothing takes its address, and nothing changes it after the first
// function took it over.
func (c *count) takenByValue(v *types.Var, function ast.Node) bool {
	if types.SizesFor("gc", "amd64").Sizeof(v.Type()) > 128 {
		return false
	}
	var first ast.Node
	loop := false // is the first function in a loop, and v is not?
	ast.PreorderStack(function, nil, func(n ast.Node, stack []ast.Node) bool {
		if id, ok := n.(*ast.Ident); !ok || first != nil || c.info.Uses[id] != v {
			return first == nil
		}
		again := false
		for _, s := range stack {
			switch s.(type) {
			case *ast.ForStmt, *ast.RangeStmt:
				again = again || !within(v, s)
			case *ast.FuncLit:
				if first == nil && !within(v, s) {
					first, loop = s, again
				}
			}
		}
		return first == nil
	})
	if first == nil {
		return false
	}
	is := func(e ast.Expr) bool {
		if e == nil {
			return false
		}
		pointer, ok := c.object(e)
		return ok && pointer == "" && c.variable(e) == v
	}
	changed := false
	ast.Inspect(function, func(n ast.Node) bool {
		switch n := n.(type) {
		case *ast.AssignStmt:
			for _, left := range n.Lhs {
				changed = changed || is(left) && (loop || n.Pos() > first.Pos())
			}
		case *ast.RangeStmt:
			changed = changed || n.Tok == token.ASSIGN && (is(n.Key) || is(n.Value)) && (loop || n.Pos() > first.Pos())
		case *ast.IncDecStmt:
			changed = changed || is(n.X) && (loop || n.Pos() > first.Pos())
		case *ast.UnaryExpr:
			changed = changed || n.Op == token.AND && is(n.X)
		}
		return !changed
	})
	return !changed
}
