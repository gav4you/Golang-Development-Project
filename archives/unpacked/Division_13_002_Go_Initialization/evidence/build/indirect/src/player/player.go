package player

import "example.org/div13/registry"

func Start() string { registry.CountPlay(); return "Ready " + registry.Trace() }
