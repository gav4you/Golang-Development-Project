package course

import (
	"example.org/div13/player"
	"example.org/div13/registry"
)

func Open() string { return "Course 1 " + registry.Trace() }
func Play() string { return prepared1() }

var prepared0 = player.Start
var prepared1 = prepared0
func fire() { prepared1() }
func init() { fire() }
