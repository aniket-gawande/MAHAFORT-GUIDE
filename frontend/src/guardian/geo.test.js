import {distance,measure} from './geo';
const a={lat:18,lng:74,time:1000,segment:1,accuracy:3,altitude:800,altitudeAccuracy:2};
const b={...a,lat:18.0001,time:5000,altitude:812};
test('great circle distance is in metres',()=>expect(distance(a,b)).toBeCloseTo(11.119,2));
test.each([{lat:91},{lng:181},{accuracy:100},{time:0},{lat:18},{lat:18.00001},{lat:19},{time:NaN}])('rejects unreliable fix %p',override=>expect(measure(a,{...b,...override},5000,1)).toBeNull());
test('reliable moving sample records filtered ascent',()=>expect(measure(a,b,5000,1)).toMatchObject({moving:4,gain:12,start:false}));
test('new segment cannot bridge a pause',()=>expect(measure(a,b,5000,2)).toMatchObject({metres:0,moving:0,start:true}));
test('missing vertical accuracy leaves gain unknown',()=>expect(measure(a,{...b,altitudeAccuracy:null},5000,1).gain).toBeNull());
test('stale fixes discarded while long interruptions start new segment',()=>{
 expect(measure(a,b,45000,1)).toBeNull();
 expect(measure(a,{...b,time:200000},200000,1).start).toBe(true);
});
