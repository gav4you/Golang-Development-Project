// Only the trace string belongs to the visit in this pinned fixture.
const initialTrace=Trace();
let leave;
export function unmount(){leave?.()}
export function mount(){
 unmount();
 state=initialTrace;
 let disposed=false;
