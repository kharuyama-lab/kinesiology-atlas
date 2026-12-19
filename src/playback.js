// Reflect at both endpoints, preserving overshoot even across multiple cycles.
export function advancePlayback(value,direction,seconds,min,max,speed){
 const span=max-min;if(!(span>0))return {value:min,direction:1};
 const v=Math.max(min,Math.min(max,value));const phase=(direction<0?2*span-(v-min):v-min)+Math.max(0,seconds)*Math.max(0,speed);
 const wrapped=phase%(2*span);return {value:min+(wrapped<=span?wrapped:2*span-wrapped),direction:wrapped<span?1:-1};
}
export const playbackSpeed=Object.freeze({flex:70,rot:28,stress:3});

// Follow the same angle path, but ease the time phase into/out of each reversal.
// The centre remains linear; only the outer 12% of the phase ramps its speed.
const turnBand=.12, phaseArea=1-turnBand, turnArea=turnBand/2;
function easedPhase(t){
 if(t<turnBand)return t*t/(2*turnBand*phaseArea);
 if(t>1-turnBand){const tail=1-t;return 1-tail*tail/(2*turnBand*phaseArea);}
 return (t-turnArea)/phaseArea;
}
function inverseEasedPhase(p){
 const a=p*phaseArea;
 if(a<turnArea)return Math.sqrt(2*turnBand*a);
 if(a>phaseArea-turnArea)return 1-Math.sqrt(Math.max(0,2*turnBand*(phaseArea-a)));
 return a+turnArea;
}
export function advanceShoulderElevation(value,direction,seconds,min,max,speed){
 const span=max-min;if(!(span>0))return {value:min,direction:1};
 const p=Math.max(0,Math.min(1,(value-min)/span));
 if(!(seconds>0&&speed>0))return {value:min+p*span,direction};
 const next=advancePlayback(inverseEasedPhase(p),direction,seconds,0,1,speed/span);
 return {value:min+span*easedPhase(next.value),direction:next.direction};
}
