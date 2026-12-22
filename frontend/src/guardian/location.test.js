import {groundElevation,usableFix} from './location';
import grids from './terrain.json';
test.each(Object.keys(grids))('offline terrain is available inside %s and bounded to coverage',id=>{
 const [w,s,e,n]=grids[id].bounds;
 expect(Number.isFinite(groundElevation(id,{lat:(s+n)/2,lng:(w+e)/2,accuracy:10}))).toBe(true);
 expect(groundElevation(id,{lat:n+1,lng:w,accuracy:10})).toBeNull();
 expect(groundElevation(id,{lat:n,lng:w,accuracy:500})).toBeNull();
});
test('approximate locations can be displayed while invalid coordinates are rejected',()=>{
 const fix={lat:18,lng:73,time:1000,accuracy:600};
 expect(usableFix(fix)).toBe(true);expect(usableFix({...fix,lng:NaN})).toBe(false);
});
