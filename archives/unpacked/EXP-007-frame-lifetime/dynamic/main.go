package main
type View struct{}
func (View) Draw(){println("draw")}
var ready=make(chan struct{},1)
var invoke func(View)
//goscript:sync
func render(v View){invoke(v)}
func main(){
invoke=func(v View){v.Draw()}
render(View{})
}
