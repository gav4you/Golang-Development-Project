package course

import (
	"example.org/div13/player"
	"example.org/div13/registry"
)

func Open() string { prepared0(); return "Course 1 " + registry.Trace() }
func Play() string { return prepared0() }

var prepared0 = player.Start
