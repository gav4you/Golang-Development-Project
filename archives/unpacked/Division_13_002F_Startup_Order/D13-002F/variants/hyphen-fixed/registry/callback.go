package registry

var handler = fallback

func fallback() string { state += "|F"; return state }
func Dispatch() string { return handler() }
func InstallM()        { state += "|setM"; handler = middle }
func InstallZ()        { state += "|setZ"; handler = zeta }
func InstallP()        { state += "|setP"; handler = player }
func middle() string   { state += "|M"; return state }
func zeta() string     { state += "|Z"; return state }
func player() string   { state += "|P"; return state }
