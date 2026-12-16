import {forTrip} from './official';
import {sensitivity} from './sensitivity';
import {weights} from './model';
test('only overlapping alerts and exact-fort orders apply',()=>{
 const plan={date:'2026-12-15',time:'08:00',hours:2};
 const order={fortId:'sinhagad',effectiveAt:'2026-12-15T09:00:00+05:30',expiresAt:'2026-12-15T10:00:00+05:30'};
 expect(forTrip(plan,{alerts:[order]},[order],'sinhagad').closed).toBe(order);
 expect(forTrip({...plan,time:'10:00'},{alerts:[order]},[order],'sinhagad').alerts).toHaveLength(0);
 expect(forTrip(plan,null,[order],'other').closed).toBeUndefined();
});
test('sensitivity preserves identical factors and cannot rescore a restriction',()=>{
 expect(sensitivity({score:null})).toBeNull();
 expect(sensitivity({score:40,factors:Object.keys(weights).map(name=>({name,value:40}))})).toEqual({low:40,high:40,stable:true});
});

