const express = require('express');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {protect} = require('../middleware/auth');
const router = express.Router();
const directory = path.resolve(__dirname,'../data/forts');
const cache = new Map();
const files = new Set(fs.readdirSync(directory).filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)));
const timestamp = value => Date.parse(String(value).replace(' IST ', ' GMT+0530 '));
function normalizeAlerts(payload) {
  if (payload?.responseMessage !== 'Success' || !Array.isArray(payload.alerts)) throw Error('Invalid bulletin');
  return payload.alerts.filter(a=>String(a.disseminated)==='true').map(a=>{
    const start=timestamp(a.effective_start_time), end=timestamp(a.effective_end_time);
    if (!Number.isFinite(start) || !(end>start) || !a.warning_message) throw Error('Incomplete bulletin');
    const severe=/red/i.test(a.severity_color)||/^(severe|extreme)$/i.test(a.severity);
    return {id:String(a.identifier),authoritative:true,level:severe?'Official severe alert':'Caution',severity:severe?'severe':'advisory',
      description:String(a.warning_message).slice(0,1500),source:String(a.alert_source || 'NDMA SACHET'),area:a.area_description,
      effectiveAt:new Date(start).toISOString(),expiresAt:new Date(end).toISOString(),kind:a.disaster_type};
  });
}
async function lookup(coords) {
  const url=new URL('https://sachet.ndma.gov.in/cap_public_website/FetchLocationWiseAlerts');
  url.search=new URLSearchParams({lat:coords.lat,long:coords.lng,radius:'20'});
  const response=await fetch(url,{method:'POST',signal:AbortSignal.timeout(7000)});
  if(!response.ok) throw Error('Bulletin unavailable');
  return {checkedAt:new Date().toISOString(),radiusKm:20,alerts:normalizeAlerts(await response.json())};
}
router.get('/conditions/:id',async(req,res)=>{
  const id=req.params.id;
  if(!files.has(id)) return res.sendStatus(404);
  const coords=JSON.parse(fs.readFileSync(path.join(directory,id+'.json'),'utf8')).location?.coordinates;
  if(!Number.isFinite(coords?.lat)||!Number.isFinite(coords?.lng)) return res.status(422).json({message:'Fort coordinates unavailable'});
  let entry=cache.get(id);
  if(!entry || Date.now()>entry.until){entry={until:Date.now()+180000,promise:lookup(coords)};cache.set(id,entry);}
  try{res.set('Cache-Control','no-store').json(await entry.promise);}
  catch{res.status(503).json({message:'Official alerts unavailable'});}
});
const orderFile=()=>process.env.SENTINEL_ORDERS_FILE || require('../runtimeData')('access-orders.json');
const validOrder=r=>files.has(r?.fortId)&&[r.authority,r.title].every(v=>typeof v==='string'&&v.trim()&&v.length<=300)&&
 typeof r.source==='string' && r.source.length<=2048 && /^https:\/\/(?:[a-z0-9-]+\.)+(?:gov|nic)\.in\//i.test(r.source) && Date.parse(r.expiresAt)>Date.parse(r.effectiveAt);
function readOrders(){
 const file=orderFile();
 if(!fs.existsSync(file) && process.env.RAILWAY_VOLUME_MOUNT_PATH && !process.env.SENTINEL_ORDERS_FILE) return [];
 const rows=JSON.parse(fs.readFileSync(file,'utf8'));
 if(!Array.isArray(rows)||!rows.every(validOrder)) throw Error('Invalid order register');
 return rows;
}
function writeOrders(rows){const file=orderFile();fs.writeFileSync(file+'.tmp',JSON.stringify(rows,null,2));fs.renameSync(file+'.tmp',file);}
const {requireSafetyAdmin}=require('./safetyRoutes');
router.get('/orders',(_req,res)=>{
 try{res.set('Cache-Control','no-store').json(readOrders());}catch{res.status(503).json({message:'Access order register unavailable'});}
});
router.post('/orders',requireSafetyAdmin,(req,res)=>{
 if(!validOrder(req.body))return res.status(400).json({message:'Supply a registered fort, authority, government order URL and valid dates.'});
 const {fortId,authority,title,source,effectiveAt,expiresAt}=req.body;
 const row={id:crypto.randomUUID(),fortId,authority,title,source,effectiveAt,expiresAt};
 writeOrders([...readOrders(),row]);res.status(201).json(row);
});
router.delete('/orders/:id',requireSafetyAdmin,(req,res)=>{
 const rows=readOrders(),remaining=rows.filter(r=>r.id!==req.params.id);
 if(rows.length===remaining.length)return res.sendStatus(404);
 writeOrders(remaining);res.sendStatus(204);
});
// Only an allowed topic leaves the model. The client renders the measured facts.
const topics=['Weather','Terrain','Experience','Daylight','Preparation','Confidence','Restrictions','Summary'];
let quota={start:0,count:0};
router.post('/topic',async(req,res)=>{
  const q=req.body?.question;
  if(typeof q!=='string' || !q.trim() || q.length>500)return res.sendStatus(400);
  if(!process.env.GEMINI_API_KEY)return res.sendStatus(503);
  if(Date.now()-quota.start>60000)quota={start:Date.now(),count:0};
  if(++quota.count>20)return res.sendStatus(429);
  try{
    const {GoogleGenerativeAI}=require('@google/generative-ai');
    const model=new GoogleGenerativeAI(process.env.GEMINI_API_KEY).getGenerativeModel({model:'gemini-2.5-flash',generationConfig:{temperature:0,maxOutputTokens:128}});
    const answer=await model.generateContent('Select exactly one topic for this trekking question. Allowed topics: '+topics.join(', ')+'. Question: '+JSON.stringify(q),{timeout:6000});
    const topic=answer.response.text().trim();
    res.json({topic:topics.includes(topic)?topic:'Summary'});
  }catch{res.sendStatus(503);}
});
const historyDir=()=>process.env.SENTINEL_HISTORY_DIR || require('../runtimeData')('private-history');
function ownFile(user){return path.join(historyDir(),crypto.createHash('sha256').update(String(user._id)).digest('hex')+'.json');}
function read(user){const f=ownFile(user);return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):[];}
function write(user,rows){fs.mkdirSync(historyDir(),{recursive:true});const f=ownFile(user);fs.writeFileSync(f+'.tmp',JSON.stringify(rows),{mode:0o600});fs.renameSync(f+'.tmp',f);}
router.use('/history',protect,(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
router.get('/history',(req,res)=>res.json(read(req.user)));
router.post('/history',(req,res)=>{
  const item=req.body;
  if(typeof item?.name!=='string'||item.name.length>150||typeof item?.result?.status!=='string'||!Number.isFinite(item.result.at)||
    typeof item.plan?.fort!=='string'||!Array.isArray(item.plan?.gear)||!Array.isArray(item.result.factors)||
    !Array.isArray(item.result.gaps)||!Array.isArray(item.result.advisories)) return res.sendStatus(400);
  const row={id:crypto.randomUUID(),name:item.name,plan:item.plan,result:item.result,simulated:item.simulated===true,routeName:item.routeName,advisoryAt:item.advisoryAt};
  write(req.user,[row,...read(req.user)].slice(0,30));res.status(201).json(row);
});
router.delete('/history/:id',(req,res)=>{const rows=read(req.user),next=rows.filter(r=>r.id!==req.params.id);if(next.length===rows.length)return res.sendStatus(404);write(req.user,next);res.sendStatus(204);});
module.exports={router,normalizeAlerts};

module.exports.readOwnAssessments = read;

module.exports.readAccessOrders=readOrders;

module.exports.lookupNearbyAlerts=lookup;
