// Explicit fixture contract. Only the trace holds visit-local state.
package registry

func NewVisitFactory() func() {
	initial := state
	return func() { state = initial }
}
