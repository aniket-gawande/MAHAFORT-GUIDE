const test=require('node:test');
const assert=require('node:assert/strict');
const {valid}=require('../routes/guardian');
const summary={sessionId:'9c56c8ab-ee8e-4001-9999-b70efa677a70',fort:'rajgad',name:'Rajgad Fort',route:'',started:5000,finished:9000,metres:4,moving:3,gain:null,simulation:false};
test('accepts bounded completed session summary',()=>assert.equal(valid(summary),true));
for(const change of [{metres:-1},{sessionId:'x'},{moving:100},{gain:Infinity},{fort:'x/y'},{finished:4000},{route:[]},{simulation:'false'}]){
 test('rejects invalid summary field '+Object.keys(change)[0],()=>assert.equal(valid({...summary,...change}),false));
}
