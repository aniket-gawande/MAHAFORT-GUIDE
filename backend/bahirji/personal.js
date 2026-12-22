const mongoose=require('mongoose');
require('../routes/guardian'); // Registers the existing Guardian summary model.
const text=(lang,en,mr,hi)=>lang==='mr'?mr:lang==='hi'?hi:en;

async function personalAnswer({question,user,language,preference,emit,action}){
  const history=/\b(my|last|recent|previous|completed|saved)\b.{0,36}\b(trek history|treks|recordings|completed trek)\b|माझे ट्रेक|मेरे ट्रेक/i.test(question);
  const prefs=/\bmy (?:saved )?preferences?\b|माझी पसंती|मेरी पसंद/i.test(question);
  if(history || prefs){
    if(!user?._id){emit(text(language,'Sign in to read your private account records.','खात्यात प्रवेश करा.','खाते में साइन इन करें।'));action('Sign in','/login');return true;}
    if(prefs){emit(text(language,'Account preference: ','खात्यातील पसंती: ','खाते की पसंद: ')+(preference || '—'));return true;}
    if(!global.mongoConnected){emit('Account trek history is currently unavailable.');return true;}
    const records=await mongoose.model('GuardianTrek').find({owner:String(user._id),deleted:false,simulation:false})
      .select('name started metres moving -_id').sort({started:-1}).limit(5).maxTimeMS(3000).lean();
    emit(text(language,'Source: your synchronized Guardian summaries','स्रोत: तुमच्या जतन केलेल्या ट्रेक नोंदी','स्रोत: आपके सहेजे गए ट्रेक')+'\n'+
      (records.map(r=>r.name+' · '+new Date(r.started).toISOString().slice(0,10)+' · '+(r.metres/1000).toFixed(2)+' km · '+Math.floor(r.moving/60)+' min').join('\n') ||
        text(language,'No completed treks synced.','जतन केलेले ट्रेक नाहीत.','कोई ट्रेक सहेजा नहीं गया।')));
    action('My treks','/profile');return true;
  }
  if(/safe\s*circle|emergency contacts?/i.test(question)){
    emit('SafeCircle connection unavailable. Check the emergency information in your downloaded pack.');action('Offline packs','/offline');return true;
  }
  if(/backtrack|how far (?:have i|am i)|my (?:current (?:trek|location)|coordinates|pace|elevation|saved itinerary)|remaining (?:trail|return|distance)|where am i|मेरी दूरी|परतीचे अंतर/i.test(question)){
    emit(text(language,'Open your trek and enable the on-device Bahirji assistant to read recorded measurements.','नोंदलेली माहिती पाहण्यासाठी ट्रेकमधील स्थानिक सहाय्यक सुरू करा.','दर्ज आँकड़े देखने के लिए ट्रेक का स्थानीय सहायक खोलें।'));
    action('Open trek packs','/offline');return true;
  }
  return false;
}
module.exports={personalAnswer};
