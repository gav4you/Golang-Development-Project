package course

import (
	"example.org/div13/player"
	"example.org/div13/registry"
)

func Open() string { return "Course 1 " + registry.Trace() }
func Play() string { return prepared1() }

var prepared0 = player.Start
var prepared1 = prepared0
// prepared0() and player.Start() in comments do not execute
