package course

import (
	"example.org/div13/player"
	"example.org/div13/registry"
)

func Open() string { return "Course 1 " + registry.Trace() }
func Play() string { return prepared7() }

var prepared0 = player.Start
var prepared1 = prepared0
var prepared2 = prepared1
var prepared3 = prepared2
var prepared4 = prepared3
var prepared5 = prepared4
var prepared6 = prepared5
var prepared7 = prepared6
// prepared0() and player.Start() in comments do not execute
