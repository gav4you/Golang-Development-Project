package main
type View struct{}
func (View) Draw(){println("draw")}
var ready=make(chan struct{},1)
func helper(v View){v.Draw()}
//goscript:sync
func render(v View){helper(v)}
func main(){
render(View{})
}
