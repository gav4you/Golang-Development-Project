package main
type View struct{}
func (View) Draw(){println("draw")}
var ready=make(chan struct{},1)
var saved func()
//goscript:sync
func render(v View){saved=v.Draw}
func main(){
render(View{})
saved()
}
