const foci=new Set(['body','scapularGirdle','shoulder','elbow','wristHand','spinal','hip','knee','ankle']);

// A bookmarked focus by itself must not change the ordinary launch view.
// A deliberate deep link supplies its mode. Internal QA/bake links remain
// compatible, as those are explicitly instrumented rather than student entry.
export function readStartupView(query){
 const mode=query.get('mode'),focus=query.get('focus');
 if((mode==='1'||mode==='2')&&foci.has(focus))
  return {mode:mode==='2'?'kinesiology':'anatomy',focus};
 if((query.has('qa')||query.has('ankle-solve'))&&foci.has(focus)&&focus!=='body')
  return {mode:'kinesiology',focus};
 if(mode==='2')return {mode:'kinesiology',focus:'body'};
 return {mode:'anatomy',focus:'body'};
}
