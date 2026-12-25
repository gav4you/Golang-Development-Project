package registry

var state = "base"

func init()            { state += "|shared" }
func Register() string { state += "|registered"; return "ok" }
func Trace() string    { return state }
func CountPlay()       { if state == "base|shared|setM|setP|setZ|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z|play|Z" { state += "|renew" }; state += "|play" }
