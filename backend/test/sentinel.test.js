const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const express=require('express');
const {router,normalizeAlerts}=require('../routes/sentinel');
const {generateToken}=require('../middleware/auth');
test('CAP portal records preserve source, severity, and IST validity',()=>{
 const record={identifier:123,disseminated:'true',severity_color:'red',warning_message:'Test warning',effective_start_time:'Tue Dec 15 17:30:00 IST 2026',effective_end_time:'Wed Dec 16 17:30:00 IST 2026'};
 const alerts=normalizeAlerts({responseMessage:'Success',alerts:[record,{...record,disseminated:'false'}]});
 assert.equal(alerts.length,1);assert.equal(alerts[0].severity,'severe');assert.equal(alerts[0].effectiveAt,'2026-12-15T12:00:00.000Z');
 assert.throws(()=>normalizeAlerts({responseMessage:'Failure',alerts:[]}));
});
test('authenticated historical snapshots stay with their owner',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sentinel-test-'));process.env.SENTINEL_HISTORY_DIR=dir;
 t.mock.method(require('../models/FileUser'),'findById',id=>({select:async()=>({_id:id})}));
 const app=express();app.use(express.json());app.use(router);const server=app.listen(0);
 const request=(id,method='GET',suffix='',body)=>fetch('http://localhost:'+server.address().port+'/history'+suffix,{method,headers:{'Content-Type':'application/json',...(id?{Authorization:'Bearer '+generateToken(id)}:{})},body:body?JSON.stringify(body):undefined});
 try{
 assert.equal((await request(null)).status,401);
 const r=await request('A','POST','',{name:'Test fort',plan:{fort:'test',gear:[]},result:{at:1,status:'Unknown risk',factors:[],gaps:[],advisories:[]}});
 assert.equal(r.status,201);const row=await r.json();
 assert.equal((await (await request('A')).json()).length,1);
 assert.deepEqual(await (await request('B')).json(),[]);
 assert.equal((await request('B','DELETE','/'+row.id)).status,404);
 assert.equal((await request('A','DELETE','/'+row.id)).status,204);
 }finally{await new Promise(resolve=>server.close(resolve));delete process.env.SENTINEL_HISTORY_DIR;fs.rmSync(dir,{recursive:true});}
});


test('source-linked closure can be published and withdrawn by a moderator',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'sentinel-orders-'));
 const file=path.join(dir,'orders.json');fs.writeFileSync(file,'[]');
 process.env.SENTINEL_ORDERS_FILE=file;process.env.ADMIN_PASSWORD='integration-only';
 const app=express();app.use(express.json());app.use('/safety',require('../routes/safetyRoutes'));app.use(router);
 const server=app.listen(0),base='http://localhost:'+server.address().port;
 const post=(url,data,token)=>fetch(base+url,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+(token||'')},body:JSON.stringify(data)});
 try{
 const row={fortId:'sinhagad',title:'Test fixture only',authority:'Test authority',source:'https://pune.gov.in/test-fixture',effectiveAt:'2026-12-01T00:00:00Z',expiresAt:'2026-12-02T00:00:00Z'};
 assert.equal((await post('/orders',row)).status,401);
 const {token}=await (await post('/safety/admin/login',{password:'integration-only'})).json();
 assert.equal((await post('/orders',{...row,source:'https://example.com/'},token)).status,400);
 const r=await post('/orders',row,token);assert.equal(r.status,201);
 const {id}=await r.json();assert.equal((await (await fetch(base+'/orders')).json())[0].id,id);
 assert.equal((await fetch(base+'/orders/'+id,{method:'DELETE',headers:{Authorization:'Bearer '+token}})).status,204);
 assert.deepEqual(await (await fetch(base+'/orders')).json(),[]);
 }finally{await new Promise(done=>server.close(done));delete process.env.SENTINEL_ORDERS_FILE;fs.unlinkSync(file);fs.rmdirSync(dir);}
});
