package registry

var state = "base"

func init()            { state += "|shared" }
func Register() string { state += "|registered"; return "ok" }
func Trace() string    { return state }
func CountPlay()       { state += "|play" }
