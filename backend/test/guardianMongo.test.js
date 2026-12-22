const test=require('node:test');
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const mongoose=require('mongoose');
const express=require('express');
const {generateToken}=require('../middleware/auth');
const {router}=require('../routes/guardian');
const User=require('../models/User');

// This fixture only connects to a dedicated loopback test service.
test('private trek summaries survive retries and stay deleted', {skip:process.env.GUARDIAN_TEST_MONGO!=='1'}, async t=>{
  const database='guardian_test_'+randomUUID().replaceAll('-','');
  await mongoose.connect('mongodb://127.0.0.1:'+Number(process.env.GUARDIAN_TEST_PORT || 27017)+'/'+database,{serverSelectionTimeoutMS:5000});
  global.mongoConnected=true;
  t.after(async()=>{global.mongoConnected=false;await mongoose.connection.dropDatabase();await mongoose.disconnect();});
  await mongoose.model('GuardianTrek').init();
  const [a,b]=await User.create([{username:'tester-one',email:'one@example.test'},{username:'tester-two',email:'two@example.test'}]);
  const app=express();app.use(express.json());app.use('/api/treks',router);
  const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const request=(user,path,method='GET',body)=>fetch('http://127.0.0.1:'+server.address().port+'/api/treks'+path,{
    method,headers:{'Content-Type':'application/json',...(user?{Authorization:'Bearer '+generateToken(user._id.toString())}:{})},body:body?JSON.stringify(body):undefined
  });
  const sessionId=randomUUID();
  const record={sessionId,fort:'sudhagad',name:'Sudhagad Fort',route:'',started:10000,finished:20000,metres:12,moving:8,gain:null,simulation:true};
  assert.equal((await request(null,'')).status,401);
  const writes=await Promise.all([request(a,'/sync','POST',record),request(a,'/sync','POST',record)]);
  assert.deepEqual(writes.map(r=>r.status),[200,200]);
  assert.equal((await (await request(a,'')).json()).length,1);
  assert.equal((await request(b,'/'+sessionId)).status,404);
  assert.equal((await request(b,'/'+sessionId,'DELETE')).status,204);
  assert.equal((await request(a,'/'+sessionId)).status,200);
  assert.equal((await request(a,'/'+sessionId,'DELETE')).status,204);
  assert.equal((await request(a,'/sync','POST',record)).status,410);
  assert.deepEqual(await (await request(a,'')).json(),[]);
});
