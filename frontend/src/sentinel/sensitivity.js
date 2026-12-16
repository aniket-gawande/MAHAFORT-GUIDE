import { classify, weights } from './model';
// Extremes of a weighted mean over a box occur at its corners.
export function sensitivity(result) {
 if(result.score===null || result.factors.some(f=>!Number.isFinite(f.value)))return null;
 const totals=[];
 for(let mask=0;mask<2**result.factors.length;mask++){
   let sum=0,weightSum=0;
   result.factors.forEach((f,i)=>{
     const w=weights[f.name]*((mask & (1<<i)) ? 1.2 : 0.8);
     sum+=w*f.value;weightSum+=w;
   });
   totals.push(Math.round(sum/weightSum));
 }
 const low=Math.min(...totals),high=Math.max(...totals);
 return {low,high,stable:classify(low)===classify(high)};
}

