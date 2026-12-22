const express=require('express');
const mongoose=require('mongoose');
const {protect}=require('../middleware/auth');
const router=express.Router();
const schema=new mongoose.Schema({
  owner:{type:String,required:true}, sessionId:{type:String,required:true}, fort:String,name:String,route:String,
  started:Number,finished:Number,metres:Number,moving:Number,gain:Number,simulation:Boolean,
  schemaVersion:{type:Number,default:1},deleted:{type:Boolean,default:false}
},{timestamps:true});
schema.index({owner:1,sessionId:1},{unique:true});
schema.index({owner:1,deleted:1,started:-1});
const Trek=mongoose.model('GuardianTrek',schema);
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function valid(b){
  const number=v=>Number.isFinite(v)&&v>=0;
  return b && typeof b.sessionId==='string' && uuid.test(b.sessionId) && typeof b.fort==='string' && /^[\w-]{1,100}$/.test(b.fort) &&
    typeof b.name==='string' && b.name.length>0 && b.name.length<=180 && typeof b.route==='string' && b.route.length<=200 &&
    Number.isSafeInteger(b.started) && b.started>0 && Number.isSafeInteger(b.finished) && b.finished>=b.started && b.finished<=Date.now()+60000 &&
    number(b.metres) && number(b.moving) && b.moving<=(b.finished-b.started)/1000+2 && (b.gain===null || number(b.gain)) && typeof b.simulation==='boolean';
}
router.use((req,res,next)=>{res.set('Cache-Control','private, no-store');next();});
router.use(protect,(req,res,next)=>global.mongoConnected?next():res.status(503).json({message:'Cloud history unavailable.'}));
const key=req=>({owner:String(req.user._id || req.user.id),sessionId:req.params.id || req.body.sessionId});
router.post('/sync',async(req,res)=>{
  const b=req.body;
  if(!valid(b))return res.status(400).json({message:'Invalid trek summary.'});
  const {fort,name,route,started,finished,metres,moving,gain,simulation}=b;
  const filter=key(req);
  let row;
  try{row=await Trek.findOneAndUpdate(filter,{$setOnInsert:{...filter,fort,name,route,started,finished,metres,moving,gain,simulation}},{upsert:true,new:true});}
  catch(e){if(e.code!==11000)throw e;row=await Trek.findOne(filter);}
  if(row?.deleted)return res.status(410).json({message:'Cloud record deleted.'});
  res.json({sessionId:b.sessionId});
});
router.get('/',async(req,res)=>{
  const page=Number(req.query.page || 1);
  if(!Number.isInteger(page)||page<1||page>10000)return res.sendStatus(400);
  res.json(await Trek.find({owner:String(req.user._id || req.user.id),deleted:false}).select('-owner -_id -__v').sort({started:-1,sessionId:1}).skip((page-1)*25).limit(25).lean());
});
router.get('/:id',async(req,res)=>{
  const row=await Trek.findOne({...key(req),deleted:false}).select('-owner -_id -__v').lean();
  if(!row)return res.sendStatus(404);res.json(row);
});
router.delete('/:id',async(req,res)=>{
  if(!uuid.test(req.params.id))return res.sendStatus(400);
  await Trek.updateOne(key(req),{$set:{deleted:true},$unset:{fort:1,name:1,route:1,started:1,finished:1,metres:1,moving:1,gain:1,simulation:1}},{upsert:true});
  res.sendStatus(204);
});
router.use((error,req,res,next)=>res.status(503).json({message:'Trek storage unavailable.'}));
module.exports={router,valid};
