package course

import (
	"example.org/div13/player"
	"example.org/div13/registry"
)

func Open() string { return "Course 1 " + registry.Trace() }
func Play() string { return prepared0() }

var prepared0 = player.Start
func fire() { prepared0() }
func init() { fire() }
