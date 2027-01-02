// Only these exact reviewed installers have the same simple state transition.
const steps=document.querySelector('meta[data-course]').dataset.steps;
if(steps!=='MZ'&&steps!=='MPZ')throw Error('unreviewed startup');
for(const label of steps){
 state=state+'|set'+label;
 handler=()=>{state=state+'|'+label;return state};
}
