import { haversineKm } from '../recommendations/recommendationEngine';
import { mergeCatalogue } from './fortCatalogue';
import { fortDetailedData } from './fortDetailedData';
import { resolveFortDestination } from './fortCoordinates';
import defaultFortImage from '../assets/default-fort.webp';
import pratapgadImg from '../assets/pratapgad.webp';
import vishalgadImg from '../assets/vishalgad-hero.jpg';
import sindhudurgImg from '../assets/sindhudurg-hero.jpg';
import sinhagadImg from '../assets/sinhagad-hero.jpg';
import raigadImg from '../assets/raigad.webp';

/**
 * Curated Core 5 flagship stops (1659–1674) with hand-crafted EN / MR / HI copy.
 * Kept exported as SWARAJYA_CAMPAIGNS for compatibility and the "Core 5" chapter.
 */
export const SWARAJYA_CAMPAIGNS = [
  {
    id: 'pratapgad-1659',
    fortId: 'pratapgad',
    order: 1,
    year: 1659,
    dateLabel: '10 November 1659',
    eraLabel: 'Turning Point of Swarajya',
    title: 'Battle of Pratapgad',
    fortName: 'Pratapgad Fort',
    district: 'Satara',
    type: 'Hill Fort',
    chapters: ['core', 'sieges'],
    coords: [17.9328, 73.5786],
    routePath: '/forts/pratapgad_battlefield',
    image: pratapgadImg,
    fort: {
      _id: 'pratapgad_battlefield',
      name: 'Pratapgad Fort',
      location: { district: 'Satara', coordinates: { lat: 17.9328, lng: 73.5786 } },
    },
    summary:
      'Chhatrapati Shivaji Maharaj outmaneuvered the larger Bijapur army led by Afzal Khan in the dense Jawali forests below Pratapgad.',
    story:
      'When Afzal Khan marched out of Wai with a formidable army, Shivaji Maharaj chose the rugged mountain terrain of Jawali and Pratapgad rather than open plains. During the tense summit meeting on the fort slopes, Shivaji Maharaj foiled the ambush, and hidden Maratha troops sprang across the valleys to rout the Adilshahi forces — transforming the young Maratha kingdom into a major power in the Deccan.',
    tacticalHighlight:
      'Used steep forest terrain and concealed valley flanking to neutralize a much larger cavalry force.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Jiva Mahala', 'Kanhoji Jedhe', 'Netaji Palkar'],
    narrationText:
      'In November 1659, at Pratapgad in the Jawali valley, Chhatrapati Shivaji Maharaj turned difficult mountain geography into a decisive advantage. After surviving Afzal Khan’s ambush on the fort slopes, Maratha forces swept through the surrounding forest passes, marking a defining turning point in the rise of Swarajya.',
    bahirjiPrompt:
      'Explain the strategy and terrain behind the Battle of Pratapgad in 1659 and why Jawali valley mattered.',
    originContext: null,
    translations: {
      mr: {
        dateLabel: '10 नोव्हेंबर 1659',
        eraLabel: 'स्वराज्याचे निर्णायक वळण',
        title: 'प्रतापगडची लढाई',
        fortName: 'प्रतापगड',
        district: 'सातारा',
        story:
          'अफजलखान वाईवरून मोठ्या फौजेसह निघाला असता, छत्रपती शिवाजी महाराजांनी उघड्या मैदानाऐवजी जावळीचे घनदाट जंगल आणि प्रतापगडाचा दुर्गम परिसर निवडला. गडाच्या पायथ्याशी झालेल्या ऐतिहासिक भेटीत महाराजांनी अफजलखानाचा डाव उधळून लावला आणि लपलेल्या मावळ्यांनी दरीखोऱ्यांतून आदिलशाही फौजेचा पराभव केला.',
        tacticalHighlight:
          'मोठ्या घोडदळाला निष्प्रभ करण्यासाठी घनदाट जंगल आणि दरीखोऱ्यांतील गनिमी काव्याचा प्रभावी वापर केला.',
        keyFigures: ['छत्रपती शिवाजी महाराज', 'जिवा महाला', 'कान्होजी जेधे', 'नेताजी पालकर'],
        narrationText:
          'नोव्हेंबर 1659 मध्ये जावळीच्या खोऱ्यातील प्रतापगडावर छत्रपती शिवाजी महाराजांनी भौगोलिक परिस्थितीचा अचूक वापर करत अफजलखानाचा पराभव केला. या विजयामुळे हिंदवी स्वराज्याचा पाया अधिक भक्कम झाला.',
        bahirjiPrompt: '1659 मधील प्रतापगडच्या लढाईमागील रणनीती आणि जावळीच्या खोऱ्याचे महत्त्व मराठीत सांगा.',
      },
      hi: {
        dateLabel: '10 नवंबर 1659',
        eraLabel: 'स्वराज्य का निर्णायक मोड़',
        title: 'प्रतापगढ़ का युद्ध',
        fortName: 'प्रतापगढ़',
        district: 'सतारा',
        story:
          'जब अफ़ज़ल ख़ान विशाल सेना लेकर वाई से निकला, तब छत्रपति शिवाजी महाराज ने खुले मैदान के बजाय जावली के घने जंगल और प्रतापगढ़ के दुर्गम क्षेत्र को चुना। ऐतिहासिक भेंट में महाराज ने घात को विफल किया और घाटियों में छिपे मराठा सैनिकों ने आदिलशाही सेना को परास्त किया।',
        tacticalHighlight:
          'विशाल घुड़सवार सेना को बेअसर करने के लिए घने जंगलों और घाटी से किए गए छापामार आक्रमण का उपयोग किया गया।',
        keyFigures: ['छत्रपति शिवाजी महाराज', 'जिवा महाला', 'कान्होजी जेधे', 'नेताजी पालकर'],
        narrationText:
          'नवंबर 1659 में जावली घाटी के प्रतापगढ़ में छत्रपति शिवाजी महाराज ने कठिन भूगोल को अपनी ताकत बनाकर अफ़ज़ल ख़ान को पराजित किया। यह विजय स्वराज्य के इतिहास का निर्णायक मोड़ बनी।',
        bahirjiPrompt: '1659 के प्रतापगढ़ युद्ध की रणनीति और जावली घाटी के महत्व को हिंदी में समझाइए।',
      },
    },
  },
  {
    id: 'vishalgad-1660',
    fortId: 'vishalgad',
    order: 2,
    year: 1660,
    dateLabel: '13 July 1660',
    eraLabel: 'Monsoon Breakout',
    title: 'Escape to Vishalgad & Pavan Khind',
    fortName: 'Vishalgad Fort',
    district: 'Kolhapur',
    type: 'Hill Fort',
    chapters: ['core', 'sieges'],
    coords: [16.9583, 73.7486],
    routePath: '/fort/vishalgad',
    image: vishalgadImg,
    fort: {
      _id: 'vishalgad',
      name: 'Vishalgad Fort',
      location: { district: 'Kolhapur', coordinates: { lat: 16.9583, lng: 73.7486 } },
    },
    summary:
      'During the monsoon siege of Panhala, Shivaji Maharaj slipped out at night toward Vishalgad while Baji Prabhu Deshpande held the narrow Ghod Khind pass.',
    story:
      'Trapped inside Panhala Fort for months by Siddi Johar’s siege, Shivaji Maharaj launched a daring nighttime escape in torrential monsoon rain. While Shiva Kashid disguised himself to draw away pursuers, Baji Prabhu Deshpande and a small band of Mavale defended the narrow mountain pass of Ghod Khind until cannon fire echoed from Vishalgad confirming Shivaji Maharaj had reached safety. The pass was forever immortalized as Pavan Khind — the Sacred Pass.',
    tacticalHighlight:
      'A narrow mountain chokepoint allowed a small rearguard to hold back thousands long enough for the main escape.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Baji Prabhu Deshpande', 'Shiva Kashid', 'Fuloji Prabhu'],
    narrationText:
      'In July 1660, under cover of heavy monsoon rain, Chhatrapati Shivaji Maharaj escaped the siege of Panhala toward Vishalgad. At the narrow mountain pass of Ghod Khind, Baji Prabhu Deshpande stood his ground until cannon fire signaled that the king had arrived safely at Vishalgad. That pass became known forever as Pavan Khind.',
    bahirjiPrompt:
      'Tell me the story of the 1660 escape from Panhala to Vishalgad and Baji Prabhu Deshpande at Pavan Khind.',
    originContext: {
      label: 'Panhala Fort (Siege Origin)',
      coords: [16.8119, 74.1108],
      midpoint: [16.876, 73.892],
    },
    translations: {
      mr: {
        dateLabel: '13 जुलै 1660',
        eraLabel: 'मुसळधार पावसातील सुटका',
        title: 'विशाळगडकडे प्रयाण आणि पावनखिंड',
        fortName: 'विशाळगड',
        district: 'कोल्हापूर',
        story:
          'सिद्दी जोहरच्या पन्हाळ्याच्या वेढ्यात अडकलेल्या छत्रपती शिवाजी महाराजांनी भर पावसाच्या रात्री विशाळगडाकडे धाडसी सुटका केली. शिवा काशिद यांनी शत्रूचे लक्ष विचलित केले, तर बाजीप्रभू देशपांडे व बांदल मावळ्यांनी घोडखिंडीचा अरुंद मार्ग अडवून धरला. महाराज विशाळगडावर पोहोचल्याची तोफ कडाडली आणि घोडखिंड पावनखिंड म्हणून अमर झाली.',
        tacticalHighlight:
          'अरुंद डोंगरी खिंडीमुळे मोजक्या मावळ्यांनी हजारो शत्रूंना रोखून धरले आणि महाराजांना सुरक्षित पोहोचवले.',
        keyFigures: ['छत्रपती शिवाजी महाराज', 'बाजीप्रभू देशपांडे', 'शिवा काशिद', 'फुलाजी प्रभू'],
        narrationText:
          'जुलै 1660 मध्ये मुसळधार पावसात शिवाजी महाराजांनी पन्हाळ्याच्या वेढ्यातून विशाळगडाकडे सुटका करून घेतली. बाजीप्रभू देशपांडेंनी घोडखिंड अखेरच्या श्वासापर्यंत लढवली आणि तोफांचा आवाज ऐकताच प्राण सोडले. ही खिंड पावनखिंड म्हणून इतिहासात अमर झाली.',
        bahirjiPrompt: '1660 मधील पन्हाळा ते विशाळगड सुटका आणि पावनखिंडीतील बाजीप्रभू देशपांडे यांचा पराक्रम मराठीत सांगा.',
      },
      hi: {
        dateLabel: '13 जुलाई 1660',
        eraLabel: 'मानसून की घेराबंदी से पलायन',
        title: 'विशालगढ़ की ओर प्रस्थान और पावनखिंड',
        fortName: 'विशालगढ़',
        district: 'कोल्हापुर',
        story:
          'सिद्दी जौहर द्वारा पन्हाला किले की घेराबंदी के दौरान शिवाजी महाराज मूसलाधार बारिश की रात में विशालगढ़ की ओर निकल पड़े। शिवा काशिद ने पीछा करने वालों को भ्रमित किया, जबकि बाजीप्रभु देशपांडे और उनके वीर मावलों ने घोडखिंड के संकरे दर्रे पर शत्रु को रोके रखा। तोपों की गूंज के साथ ही यह दर्रा पावनखिंड के नाम से अमर हो गया।',
        tacticalHighlight:
          'संकरे पर्वतीय दर्रे की वजह से मुट्ठी भर सैनिकों ने हज़ारों की सेना को काफी समय तक रोके रखा।',
        keyFigures: ['छत्रपति शिवाजी महाराज', 'बाजीप्रभु देशपांडे', 'शिवा काशिद', 'फुलाजी प्रभु'],
        narrationText:
          'जुलाई 1660 की भारी बारिश में शिवाजी महाराज पन्हाला की घेराबंदी से विशालगढ़ की ओर निकले। घोडखिंड दर्रे पर बाजीप्रभु देशपांडे ने अंतिम सांस तक युद्ध किया। महाराज के सुरक्षित पहुँचने पर तोप गूंजी और यह दर्रा पावनखिंड कहलाया।',
        bahirjiPrompt: '1660 में पन्हाला से विशालगढ़ निकलने और पावनखिंड में बाजीप्रभु देशपांडे के बलिदान की कथा हिंदी में बताइए।',
      },
    },
  },
  {
    id: 'sindhudurg-1664',
    fortId: 'sindhudurg',
    order: 3,
    year: 1664,
    dateLabel: '1664 – 1667',
    eraLabel: 'Rise of the Maratha Navy',
    title: 'Fortress of the Arabian Sea',
    fortName: 'Sindhudurg Fort',
    district: 'Sindhudurg',
    type: 'Sea Fort',
    chapters: ['core', 'sieges'],
    coords: [16.0369, 73.4657],
    routePath: '/fort/sindhudurg',
    image: sindhudurgImg,
    fort: {
      _id: 'sindhudurg',
      name: 'Sindhudurg Fort',
      location: { district: 'Sindhudurg', coordinates: { lat: 16.0369, lng: 73.4657 } },
    },
    summary:
      'Built on Kurte Island off Malvan, Sindhudurg anchored Shivaji Maharaj’s naval defense against European and Siddi maritime powers.',
    story:
      'Recognizing that Swarajya needed command of the sea as well as the Sahyadris, Shivaji Maharaj ordered the construction of Sindhudurg on a rocky island off the Konkan coast in 1664. Built with towering zigzagging ramparts, hidden seaward gates, and freshwater wells inside a saltwater island, it served as the pride of the nascent Maratha Navy and secured coastal trade and supply routes for decades.',
    tacticalHighlight:
      'A concealed entrance hidden within curving bastions and shallow reef waters discouraged direct naval assault.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Hiroji Indulkar', 'Darya Sarang', 'Kanhoji Angre (later era)'],
    narrationText:
      'Beginning in 1664, Chhatrapati Shivaji Maharaj built Sindhudurg on Kurte Island off Malvan to guard the Konkan coastline. With massive walls, concealed sea gates, and fresh water wells surrounded by ocean, Sindhudurg symbolized the vision and engineering strength of the Maratha Navy.',
    bahirjiPrompt:
      'Why was Sindhudurg Fort built on Kurte Island and how did it strengthen the Maratha Navy?',
    originContext: null,
    translations: {
      mr: {
        dateLabel: '1664 – 1667',
        eraLabel: 'मराठा आरमाराचा उदय',
        title: 'अरबी समुद्रातील अभेद्य जलदुर्ग',
        fortName: 'सिंधुदुर्ग',
        district: 'सिंधुदुर्ग',
        story:
          'जमिनीप्रमाणेच समुद्रावरही स्वराज्याचे वर्चस्व आवश्यक असल्याचे ओळखून शिवाजी महाराजांनी 1664 मध्ये मालवणजवळील कुरटे बेटावर सिंधुदुर्ग किल्ला बांधला. भक्कम नागमोडी तटबंदी, लपलेला महादरवाजा आणि खाऱ्या समुद्रातील गोड्या पाण्याच्या विहिरी ही या जलदुर्गाची अद्वितीय स्थापत्यवैशिष्ट्ये आहेत.',
        tacticalHighlight:
          'वक्र तटबंदीत लपलेले प्रवेशद्वार आणि खडकाळ सागरी किनारा यामुळे थेट नौदल हल्ला कठीण होता.',
        keyFigures: ['छत्रपती शिवाजी महाराज', 'हिरोजी इंदुलकर', 'दर्या सारंग', 'कान्होजी आंग्रे (पुढील काळ)'],
        narrationText:
          '1664 मध्ये मालवणजवळील कुरटे बेटावर शिवाजी महाराजांनी सिंधुदुर्ग बांधून कोकण किनारपट्टीचे संरक्षण केले. अभेद्य तटबंदी आणि समुद्राच्या मधोमध गोड्या पाण्याच्या विहिरी हे मराठा आरमाराच्या दूरदृष्टीचे प्रतीक आहे.',
        bahirjiPrompt: 'सिंधुदुर्ग किल्ला कुरटे बेटावर का बांधला गेला आणि त्यामुळे मराठा आरमार कसे बळकट झाले? मराठीत सांगा.',
      },
      hi: {
        dateLabel: '1664 – 1667',
        eraLabel: 'मराठा नौसेना का उदय',
        title: 'अरब सागर का अजेय जलदुर्ग',
        fortName: 'सिंधुदुर्ग',
        district: 'सिंधुदुर्ग',
        story:
          'यह समझते हुए कि स्वराज्य की रक्षा के लिए समुद्र पर नियंत्रण ज़रूरी है, शिवाजी महाराज ने 1664 में मालवण के पास कुरटे द्वीप पर सिंधुदुर्ग का निर्माण कराया। विशाल घुमावदार प्राचीर, छिपा हुआ प्रवेश द्वार और खारे समुद्र के बीच मीठे पानी के कुएँ इसकी अद्वितीय इंजीनियरिंग का प्रमाण हैं।',
        tacticalHighlight:
          'घुमावदार बुर्जों में छिपा हुआ द्वार और उथले चट्टानी जल ने सीधे समुद्री हमले को अत्यंत कठिन बना दिया।',
        keyFigures: ['छत्रपति शिवाजी महाराज', 'हिरोजी इंदुलकर', 'दरिया सारंग', 'कान्होजी आंग्रे (उत्तर काल)'],
        narrationText:
          '1664 में मालवण के पास कुरटे द्वीप पर निर्मित सिंधुदुर्ग ने कोंकण तट की रक्षा की और मराठा नौसेना को नई शक्ति प्रदान की।',
        bahirjiPrompt: 'सिंधुदुर्ग किले को कुरटे द्वीप पर क्यों बनाया गया और इससे मराठा नौसेना को क्या लाभ हुआ? हिंदी में बताइए।',
      },
    },
  },
  {
    id: 'sinhagad-1670',
    fortId: 'sinhagad',
    order: 4,
    year: 1670,
    dateLabel: '4 February 1670',
    eraLabel: 'Reconquest Campaign',
    title: 'Battle of Sinhagad',
    fortName: 'Sinhagad Fort',
    district: 'Pune',
    type: 'Hill Fort',
    chapters: ['core', 'sieges'],
    coords: [18.3664, 73.7558],
    routePath: '/fort/sinhagad',
    image: sinhagadImg,
    fort: {
      _id: 'sinhagad',
      name: 'Sinhagad Fort',
      location: { district: 'Pune', coordinates: { lat: 18.3664, lng: 73.7558 } },
    },
    summary:
      'Subedar Tanaji Malusare scaled the sheer cliffs of Kondhana by night to reclaim the strategic hilltop overlooking Pune.',
    story:
      'Following the Treaty of Purandar, key hill forts around Pune — including Kondhana — had passed under Mughal control. In February 1670, Tanaji Malusare led his Mavale warriors up the steep, lightly guarded Donagiri cliff face under the cover of darkness, opening the Kalyan Darwaza from within for Suryaji’s reinforcements. Kondhana was recaptured in fierce hand-to-hand combat, though Tanaji fell in battle — inspiring the tribute “Gad aala, pan Sinha gela.”',
    tacticalHighlight:
      'A surprise vertical night ascent bypassed heavily defended main gates and overwhelmed the garrison before dawn.',
    keyFigures: ['Tanaji Malusare', 'Suryaji Malusare', 'Shelarmama', 'Udaybhan Rathore'],
    narrationText:
      'On the night of 4 February 1670, Tanaji Malusare led a daring vertical climb up the steep cliffs of Kondhana Fort near Pune. Though Tanaji sacrificed his life during the fierce battle, the fort was won back for Swarajya — remembered forever as Sinhagad, the Lion’s Fort.',
    bahirjiPrompt:
      'Describe the night assault on Kondhana (Sinhagad) in 1670 and the role of Tanaji and Suryaji Malusare.',
    originContext: null,
    translations: {
      mr: {
        dateLabel: '4 फेब्रुवारी 1670',
        eraLabel: 'स्वराज्य पुनर्विजय मोहीम',
        title: 'सिंहगडची लढाई',
        fortName: 'सिंहगड',
        district: 'पुणे',
        story:
          'पुरंदरच्या तहानंतर कोंढाणा किल्ला मोगलांच्या ताब्यात गेला होता. फेब्रुवारी 1670 मध्ये सुभेदार तानाजी मालुसरे यांनी रात्रीच्या अंधारात दोणागिरीचा उभा कडा चढून कल्याण दरवाजा आतून उघडला. भीषण लढाईत तानाजींनी बलिदान दिले, पण किल्ला पुन्हा स्वराज्यात आला — "गड आला, पण सिंह गेला!"',
        tacticalHighlight:
          'मुख्य दरवाज्यांपेक्षा उभ्या कड्यावरून केलेल्या रात्रीच्या अनपेक्षित हल्ल्यामुळे शत्रू गाफील सापडला.',
        keyFigures: ['तानाजी मालुसरे', 'सूर्याजी मालुसरे', 'शेलारमामा', 'उदयभान राठोड'],
        narrationText:
          '4 फेब्रुवारी 1670 च्या रात्री तानाजी मालुसरे यांनी मावळ्यांसह कोंढाण्याचा कडा चढून धडक हल्ला केला. तानाजींच्या बलिदानाने किल्ला जिंकला गेला आणि तो सिंहगड म्हणून ओळखला जाऊ लागला.',
        bahirjiPrompt: '1670 मधील कोंढाणा (सिंहगड) जिंकण्याचा रात्रीचा पराक्रम आणि तानाजी व सूर्याजी मालुसरेंची भूमिका मराठीत सांगा.',
      },
      hi: {
        dateLabel: '4 फरवरी 1670',
        eraLabel: 'पुनर्विजय अभियान',
        title: 'सिंहगढ़ का युद्ध',
        fortName: 'सिंहगढ़',
        district: 'पुणे',
        story:
          'पुरंदर की संधि के बाद कोंढाणा किला मुग़ल नियंत्रण में चला गया था। फरवरी 1670 में सूबेदार तानाजी मालुसरे ने रात के अंधेरे में खड़ी चट्टान चढ़कर कल्याण दरवाज़ा भीतर से खोला। भीषण युद्ध में तानाजी वीरगति को प्राप्त हुए, पर किला वापस जीता गया — "गढ़ आला, पण सिंह गेला।"',
        tacticalHighlight:
          'भारी पहरे वाले मुख्य द्वारों के बजाय रात में सीधी चट्टान चढ़कर किए गए आक्रमण से शत्रु चौंक गया।',
        keyFigures: ['तानाजी मालुसरे', 'सूर्याजी मालुसरे', 'शेलारमामा', 'उदयभान राठौड़'],
        narrationText:
          '4 फरवरी 1670 की रात तानाजी मालुसरे ने अपने साथियों के साथ कोंढाणा की खड़ी दीवार पर चढ़ाई की। उनके सर्वोच्च बलिदान से किला जीता गया और उसे सिंहगढ़ नाम दिया गया।',
        bahirjiPrompt: '1670 में कोंढाणा (सिंहगढ़) पर रात के आक्रमण और तानाजी व सूर्याजी मालुसरे की भूमिका हिंदी में बताइए।',
      },
    },
  },
  {
    id: 'raigad-1674',
    fortId: 'raigad',
    order: 5,
    year: 1674,
    dateLabel: '6 June 1674',
    eraLabel: 'Birth of a Sovereign Empire',
    title: 'Royal Coronation at Raigad',
    fortName: 'Raigad Fort',
    district: 'Raigad',
    type: 'Capital Fort',
    chapters: ['core', 'sieges'],
    coords: [18.2353, 73.4469],
    routePath: '/forts/raigad_samadhi',
    image: raigadImg,
    fort: {
      _id: 'raigad_samadhi',
      name: 'Raigad Fort',
      location: { district: 'Raigad', coordinates: { lat: 18.2353, lng: 73.4469 } },
    },
    summary:
      'Atop the impregnable capital of Raigad, Shivaji Maharaj was formally crowned Chhatrapati, inaugurating the sovereign Hindavi Swarajya.',
    story:
      'Rebuilt by architect Hiroji Indulkar on a towering plateau surrounded by deep valleys on all sides, Raigad served as the capital of the Maratha Empire. On 6 June 1674, amidst scholars, ministers, and envoys from across India and Europe, Shivaji Maharaj ascended the throne at the grand Rajsabha as Chhatrapati — establishing a new calendar era (Rajyabhishek Shaka), standardized administration, and sovereign rule rooted in justice and heritage.',
    tacticalHighlight:
      'Nearly impossible to encircle or scale, yet centrally positioned between the Desh plateau and Konkan coast.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Hiroji Indulkar', 'Gaga Bhatt', 'Rajmata Jijabai'],
    narrationText:
      'On 6 June 1674, high atop Raigad Fort, Shivaji Maharaj was crowned Chhatrapati of Hindavi Swarajya. Positioned between the Sahyadri plateau and the Konkan sea, Raigad stood as the proud capital of a newly sovereign empire and remains the eternal resting place of the warrior king.',
    bahirjiPrompt:
      'What happened during the Rajyabhishek coronation at Raigad Fort in 1674 and why was Raigad chosen as the capital?',
    originContext: null,
    translations: {
      mr: {
        dateLabel: '6 जून 1674',
        eraLabel: 'सार्वभौम राज्याची स्थापना',
        title: 'रायगडावरील शिवराज्याभिषेक',
        fortName: 'रायगड',
        district: 'रायगड',
        story:
          'वास्तुविशारद हिरोजी इंदुलकर यांनी उभारलेल्या अभेद्य रायगड किल्ल्यावर 6 जून 1674 रोजी शिवाजी महाराजांचा भव्य राज्याभिषेक सोहळा पार पडला. महाराज "छत्रपती" झाले, राज्याभिषेक शक सुरू झाला आणि हिंदवी स्वराज्याची सार्वभौम राजधानी म्हणून रायगड इतिहासात अमर झाला.',
        tacticalHighlight:
          'चारही बाजूंनी खोल दऱ्यांमुळे अभेद्य, तसेच देश आणि कोकण यांच्या मध्यवर्ती ठिकाणी असलेली राजधानी.',
        keyFigures: ['छत्रपती शिवाजी महाराज', 'हिरोजी इंदुलकर', 'गागाभट्ट', 'राजमाता जिजाबाई'],
        narrationText:
          '6 जून 1674 रोजी रायगड किल्ल्यावर छत्रपती शिवाजी महाराजांचा ऐतिहासिक राज्याभिषेक झाला. सह्याद्री आणि कोकणच्या मध्यवर्ती असलेला रायगड स्वराज्याची राजधानी आणि महाराजांचे समाधीस्थळ आहे.',
        bahirjiPrompt: '1674 मध्ये रायगडावर झालेल्या राज्याभिषेकाचे महत्त्व आणि रायगड राजधानी का निवडली गेली ते मराठीत सांगा.',
      },
      hi: {
        dateLabel: '6 जून 1674',
        eraLabel: 'संप्रभु साम्राज्य की स्थापना',
        title: 'रायगढ़ में राज्याभिषेक',
        fortName: 'रायगढ़',
        district: 'रायगढ़',
        story:
          'वास्तुकार हिरोजी इंदुलकर द्वारा निर्मित अजेय रायगढ़ किले पर 6 जून 1674 को शिवाजी महाराज का भव्य राज्याभिषेक संपन्न हुआ। वे "छत्रपति" बने, राज्याभिषेक शक संवत की शुरुआत हुई और रायगढ़ संप्रभु हिंदवी स्वराज्य की राजधानी बना।',
        tacticalHighlight:
          'चारों ओर गहरी खाइयों से सुरक्षित और दक्कन पठार व कोंकण तट के मध्य स्थित आदर्श राजधानी।',
        keyFigures: ['छत्रपति शिवाजी महाराज', 'हिरोजी इंदुलकर', 'गागाभट्ट', 'राजमाता जीजाबाई'],
        narrationText:
          '6 जून 1674 को रायगढ़ किले पर शिवाजी महाराज का ऐतिहासिक राज्याभिषेक हुआ। यही किला हिंदवी स्वराज्य की राजधानी और महाराज का समाधि स्थल है।',
        bahirjiPrompt: '1674 में रायगढ़ किले पर हुए राज्याभिषेक और उसे राजधानी चुनने के कारण हिंदी में बताइए।',
      },
    },
  },
];

export const CORE_CAMPAIGNS = SWARAJYA_CAMPAIGNS;

/**
 * Additional verified exact-year Maratha / Swarajya campaign stops built strictly from
 * historical dates documented inside fortDetailedData.js and flagship fort records.
 * Forts with only broad century labels ("17th Century", "Medieval") remain in the Atlas layer
 * so no dates are ever fabricated.
 */
const ADDITIONAL_CAMPAIGN_SPECS = [
  // ── Chapter: Early Rise (1630–1658) ──
  {
    fortId: 'shivneri',
    id: 'shivneri-1630',
    year: 1630,
    dateLabel: '19 February 1630',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Birth of Shivaji Maharaj',
    tacticalHighlight: 'Protected by seven consecutive fortified gates and perennial Ganga-Yamuna springs above Junnar.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Rajmata Jijabai', 'Shahaji Raje Bhosale'],
  },
  {
    fortId: 'torna',
    id: 'torna-1643',
    year: 1643,
    dateLabel: '1643',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'First Fort Captured — Swarajya Begins',
    tacticalHighlight: 'Renamed Prachandagad; treasure recovered on the hill helped fortify nearby Rajgad.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Mavale Warriors'],
  },
  {
    fortId: 'rajgad',
    id: 'rajgad-1648',
    year: 1648,
    dateLabel: '1648 – 1674',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'First Capital of Swarajya',
    tacticalHighlight: 'Three massive fortified machis (Padmavati, Sanjivani, Suvela) made Rajgad the nerve center of Swarajya for 26 years.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Maharani Saibai'],
  },
  {
    fortId: 'lohagad',
    id: 'lohagad-1648',
    year: 1648,
    dateLabel: '1648',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Securing the Iron Fort',
    routeOverride: '/fort/lohagad',
    tacticalHighlight: 'Controlled trade passes connecting the Pune plateau to the Konkan coast with its scorpion-tail Vinchu Kata spur.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
    storyOverride:
      'Captured by Chhatrapati Shivaji Maharaj in 1648, Lohagad — the "Iron Fort" — became one of his earliest strongholds in the Maval region. Rising to 1,033 m above the Western Ghats, it watched over the vital Pune–Konkan corridor and later served the Peshwas as a treasury fort.',
  },
  {
    fortId: 'vijaydurg',
    id: 'vijaydurg-1653',
    year: 1653,
    dateLabel: '1653',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Maratha Naval Dockyard Founded',
    tacticalHighlight: 'Triple outer walls and an underwater rock wall safeguarded the primary shipbuilding base of the Maratha Navy.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Kanhoji Angre (later era)'],
  },
  {
    fortId: 'vasota',
    id: 'vasota-1656',
    year: 1656,
    dateLabel: '1656',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Deep-Jungle Stronghold Captured',
    tacticalHighlight: 'Remote forested cliffs in the Koyna valley made Vasota an ideal treasury and refuge during invasions.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'rohida',
    id: 'rohida-1656',
    year: 1656,
    dateLabel: '1656',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Satara Frontier Expansion',
    tacticalHighlight: 'Reinforced bastions and gateways turned Rohida into a sturdy hill guard post south of Pune.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'purandar',
    id: 'purandar-1657',
    year: 1657,
    dateLabel: '14 May 1657',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Birthplace of Sambhaji Maharaj',
    tacticalHighlight: 'Site of Chhatrapati Sambhaji Maharaj’s birth (1657) and the pivotal Treaty of Purandar (1665) before reconquest in 1670.',
    keyFigures: ['Chhatrapati Sambhaji Maharaj', 'Maharani Saibai', 'Murarbaji Deshpande'],
  },
  {
    fortId: 'rajmachi',
    id: 'rajmachi-1657',
    year: 1657,
    dateLabel: '1657',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Commanding the Bor Ghat Pass',
    tacticalHighlight: 'Twin citadels Shrivardhan and Manaranjan monitored every caravan moving between Mumbai-Konkan and Pune.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Kanhoji Angre (1713)'],
  },
  {
    fortId: 'tikona',
    id: 'tikona-1657',
    year: 1657,
    dateLabel: '1657',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Pawna Valley Triangular Watchpost',
    tacticalHighlight: 'Its steep pyramidal summit gave wide visibility over approaches across the entire Pawna-Maval valley.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'korigad',
    id: 'korigad-1657',
    year: 1657,
    dateLabel: '1657',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Guarding the Bor Ghat Approaches',
    tacticalHighlight: 'A broad flat plateau with intact ramparts bolstered Maval’s outer defensive perimeter.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'prabalgad',
    id: 'prabalgad-1657',
    year: 1657,
    dateLabel: '1657',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Kalyan–Panvel Lookout Secured',
    tacticalHighlight: 'Commanded elevation over northern Konkan routes between Panvel and Kalyan.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'mahuli',
    id: 'mahuli-1658',
    year: 1658,
    dateLabel: '1658',
    eraLabel: 'Early Rise',
    chapter: 'rise',
    title: 'Thane–Sahyadri Frontier Push',
    tacticalHighlight: 'Extended Swarajya control along the Thane–Nashik corridor toward Kalyan.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },

  // ── Chapter: Sieges, Sea & Reconquest (1659–1681) ──
  {
    fortId: 'panhala',
    id: 'panhala-1659',
    year: 1659,
    dateLabel: '1659',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Largest Fort of Southern Swarajya',
    tacticalHighlight: 'Double-walled fortifications anchored Kolhapur and later became the dramatic launch point of the 1660 Pavan Khind breakout.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Siddi Johar', 'Shiva Kashid'],
  },
  {
    fortId: 'suvarnadurg',
    id: 'suvarnadurg-1660',
    year: 1660,
    dateLabel: '1660',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'The Golden Sea Fort Captured',
    tacticalHighlight: 'Integrated into the Konkan naval chain off Harnai and later patrolled by Admiral Kanhoji Angre’s fleet.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Kanhoji Angre'],
  },
  {
    fortId: 'avchitgad',
    id: 'avchitgad-1660',
    year: 1660,
    dateLabel: '1660',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Kundalika Ridge Secured',
    tacticalHighlight: 'Watched over the Kundalika river valley linking coastal ports to the interior ghats.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'pavangad',
    id: 'pavangad-1660',
    year: 1660,
    dateLabel: '1660',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Sentinel Sister of Panhala',
    tacticalHighlight: 'Supported Panhala’s outer defensive screen during Siddi Johar’s siege of 1660.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'ratangad',
    id: 'ratangad-1670',
    year: 1670,
    dateLabel: '1670',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Bhandardara–Malshej Pass Guarded',
    tacticalHighlight: 'Linked with the Harishchandragad–Kalsubai range to protect northern Sahyadri trade passes.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'harihar',
    id: 'harihar-1670',
    year: 1670,
    dateLabel: '1670',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Northern Cliff Watchtower',
    tacticalHighlight: 'Iconic 80-degree rock-cut staircase guarded the Nashik–Gonda Ghat trade route.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'karnala',
    id: 'karnala-1670',
    year: 1670,
    dateLabel: '1670',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Konkan Corridor Reclaimed',
    tacticalHighlight: 'Its steep basalt thumb pinnacle watched traffic between coastal ports and Bor Ghat.',
    keyFigures: ['Chhatrapati Shivaji Maharaj'],
  },
  {
    fortId: 'salher',
    id: 'salher-1672',
    year: 1672,
    dateLabel: 'February 1672',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Battle of Salher',
    tacticalHighlight: 'Major pitched open-field victory over a 25,000-strong Mughal army atop Maharashtra’s highest fort.',
    keyFigures: ['Moropant Pingle', 'Prataprao Gujar', 'Ikhlas Khan'],
  },
  {
    fortId: 'achala',
    id: 'achala-1672',
    year: 1672,
    dateLabel: '1672',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Baglan Defensive Chain',
    tacticalHighlight: 'Reinforced the northern Baglan network during the historic Salher campaign.',
    keyFigures: ['Moropant Pingle', 'Prataprao Gujar'],
  },
  {
    fortId: 'markandey',
    id: 'markandey-1672',
    year: 1672,
    dateLabel: '1672',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Signal Link of Baglan',
    tacticalHighlight: 'Acted as a visual relay connecting Mulher, Salher, and surrounding hill forts.',
    keyFigures: ['Maratha Garrison'],
  },
  {
    fortId: 'ajinkyatara',
    id: 'ajinkyatara-1673',
    year: 1673,
    dateLabel: '1673',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Royal Citadel of Satara',
    tacticalHighlight: 'Later served as the seat of Chhatrapati Rajaram Maharaj, Maharani Tarabai, and Shahu Maharaj.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Maharani Tarabai', 'Chhatrapati Shahu Maharaj'],
  },
  {
    fortId: 'kulaba',
    id: 'kulaba-1680',
    year: 1680,
    dateLabel: '1680',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Alibaug Sea Fortress Commissioned',
    tacticalHighlight: 'One of Shivaji Maharaj’s final coastal forts; later became Admiral Kanhoji Angre’s naval headquarters.',
    keyFigures: ['Chhatrapati Shivaji Maharaj', 'Kanhoji Angre'],
  },
  {
    fortId: 'chavand',
    id: 'chavand-1681',
    year: 1681,
    dateLabel: '1681',
    eraLabel: 'Sieges & Sea',
    chapter: 'sieges',
    title: 'Junnar–Shivneri Northern Shield',
    tacticalHighlight: 'Served as a retreat and administrative stronghold linked to Chhatrapati Sambhaji Maharaj’s reign.',
    keyFigures: ['Chhatrapati Sambhaji Maharaj'],
  },

  // ── Chapter: 18th Century & Peshwa Era (1713–1760) ──
  {
    fortId: 'visapur',
    id: 'visapur-1713',
    year: 1713,
    dateLabel: '1713',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Fortress Built Beside Lohagad',
    tacticalHighlight: 'Constructed by Peshwa Balaji Vishwanath as a commanding twin stronghold overlooking Bor Ghat.',
    keyFigures: ['Peshwa Balaji Vishwanath'],
  },
  {
    fortId: 'arnala',
    id: 'arnala-1737',
    year: 1737,
    dateLabel: '1737',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Capture During the Vasai Campaign',
    tacticalHighlight: 'Island fort off Virar seized from the Portuguese by Chimaji Appa’s Maratha forces.',
    keyFigures: ['Chimaji Appa', 'Peshwa Bajirao I'],
  },
  {
    fortId: 'korlai',
    id: 'korlai-1739',
    year: 1739,
    dateLabel: '1739',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Konkan Coastal Victory',
    tacticalHighlight: 'Guarded Revdanda harbor until Chimaji Appa’s siege brought it under Maratha control.',
    keyFigures: ['Chimaji Appa'],
  },
  {
    fortId: 'revdanda',
    id: 'revdanda-1739',
    year: 1739,
    dateLabel: '1739',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Kundalika Estuary Secured',
    tacticalHighlight: 'Major former Portuguese base won during the historic 1739 Vasai campaign.',
    keyFigures: ['Chimaji Appa'],
  },
  {
    fortId: 'harishchandragad',
    id: 'harishchandragad-1747',
    year: 1747,
    dateLabel: '1747',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Malshej Ghat Frontier Recaptured',
    tacticalHighlight: 'Reclaimed under Peshwa Balaji Bajirao to anchor the northern Malshej Ghat defenses.',
    keyFigures: ['Peshwa Balaji Bajirao'],
  },
  {
    fortId: 'bankot',
    id: 'bankot-1756',
    year: 1756,
    dateLabel: '1756',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Savitri River Mouth — Himmatgad',
    tacticalHighlight: 'Strategic estuary outpost guarding northern Konkan before passing into East India Company hands in 1756.',
    keyFigures: ['Maratha Navy', 'Tulaji Angre'],
  },
  {
    fortId: 'malhargad',
    id: 'malhargad-1757',
    year: 1757,
    dateLabel: '1757',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Last Fort Built by the Marathas',
    tacticalHighlight: 'Constructed during the Peshwa era to guard Dive Ghat along the Saswad–Pune corridor.',
    keyFigures: ['Peshwa Era Garrison'],
  },
  {
    fortId: 'udgir',
    id: 'udgir-1760',
    year: 1760,
    dateLabel: '1760',
    eraLabel: '18th Century & Peshwa Era',
    chapter: 'peshwa',
    title: 'Decisive Battle of Udgir',
    tacticalHighlight: 'Sadashivrao Bhau led the Marathas to a sweeping victory over the Nizam, cementing Deccan supremacy.',
    keyFigures: ['Sadashivrao Bhau'],
  },
];

const FLAGSHIP_ROUTE_PATHS = {
  sinhagad: '/fort/sinhagad',
  sindhudurg: '/fort/sindhudurg',
  vishalgad: '/fort/vishalgad',
  janjira: '/fort/murud-janjira',
  murud_janjira: '/fort/murud-janjira',
  lohagad: '/fort/lohagad',
  tung: '/fort/tung',
};

const getFortRoutePath = (fort) =>
  FLAGSHIP_ROUTE_PATHS[fort._id] || `/forts/${fort._id}`;

const buildExpandedStop = (spec, catalogueById) => {
  const fort = catalogueById.get(spec.fortId);
  if (!fort) return null;

  const destination = resolveFortDestination(fort);
  if (!destination || !Array.isArray(destination.fortCoords)) return null;

  const detail = fortDetailedData[spec.fortId];
  const timelineEntry = detail?.timeline?.find((t) => String(t.year).includes(String(spec.year)));
  const cleanIntro = (detail?.introduction || fort.description || '')
    .replace(/\s+/g, ' ')
    .trim();
  const storyText =
    spec.storyOverride ||
    (timelineEntry
      ? `${timelineEntry.desc}${cleanIntro ? ` ${cleanIntro.split('. ').slice(0, 2).join('. ')}.` : ''}`
      : cleanIntro)
      .replace(/\.\./g, '.')
      .trim();

  const shortName = fort.name.replace(' Fort', '');
  const narrationText = `${spec.dateLabel}. ${shortName}, ${fort.location?.district || 'Maharashtra'}. ${spec.title}. ${timelineEntry?.desc || spec.storyOverride || cleanIntro}`;

  return {
    id: spec.id,
    fortId: spec.fortId,
    year: spec.year,
    dateLabel: spec.dateLabel,
    eraLabel: spec.eraLabel,
    title: spec.title,
    fortName: fort.name,
    district: fort.location?.district || 'Maharashtra',
    type: fort.type || 'Hill Fort',
    chapters: [spec.chapter],
    coords: destination.fortCoords,
    routePath: spec.routeOverride || getFortRoutePath(fort),
    image: fort.images?.[0] || defaultFortImage,
    fort: {
      _id: fort._id,
      name: fort.name,
      location: {
        district: fort.location?.district || 'Maharashtra',
        coordinates: { lat: destination.fortCoords[0], lng: destination.fortCoords[1] },
      },
    },
    summary: timelineEntry?.desc || spec.title,
    story: storyText,
    tacticalHighlight: spec.tacticalHighlight,
    keyFigures: spec.keyFigures || ['Chhatrapati Shivaji Maharaj'],
    narrationText,
    bahirjiPrompt: `Tell me the historical significance of ${fort.name} in ${spec.year} (${spec.title}).`,
    originContext: null,
    isExtended: true,
    translations: null,
  };
};

const catalogue = mergeCatalogue();
const catalogueById = new Map(catalogue.map((f) => [f._id, f]));

const expandedStops = ADDITIONAL_CAMPAIGN_SPECS
  .map((spec) => buildExpandedStop(spec, catalogueById))
  .filter(Boolean);

/**
 * Full chronologically ordered campaign timeline across ALL verified dated forts (1630–1760).
 */
export const ALL_CAMPAIGNS = [...SWARAJYA_CAMPAIGNS, ...expandedStops]
  .sort((a, b) => a.year - b.year || a.fortName.localeCompare(b.fortName))
  .map((stop, idx) => ({ ...stop, order: idx + 1 }));

const CAMPAIGN_FORT_IDS = new Set(ALL_CAMPAIGNS.map((s) => s.fortId || s.fort?._id));

/**
 * Secondary Atlas forts: every remaining mapped fort in the catalogue without a single
 * exact campaign year (e.g. "17th Century", "Medieval", or non-Swarajya eras like Janjira 1567).
 * Rendered cleanly as explorer pins so 100% of documented forts are explorable without
 * inventing fake historical dates.
 */
export const ATLAS_FORTS = catalogue
  .filter((fort) => !CAMPAIGN_FORT_IDS.has(fort._id))
  .map((fort) => {
    const dest = resolveFortDestination(fort);
    if (!dest || !Array.isArray(dest.fortCoords)) return null;
    const detail = fortDetailedData[fort._id];
    const eraText =
      (fort.history?.year && String(fort.history.year)) ||
      detail?.timeline?.[0]?.year ||
      'Heritage Fort';
    const desc = (detail?.introduction || fort.description || 'Historical fort in Maharashtra.')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      id: `atlas:${fort._id}`,
      fortId: fort._id,
      year: eraText,
      dateLabel: eraText,
      eraLabel: 'Maharashtra Heritage Atlas',
      title: fort.name,
      fortName: fort.name,
      district: fort.location?.district || 'Maharashtra',
      type: fort.type || 'Hill Fort',
      coords: dest.fortCoords,
      isApproximate: Boolean(dest.isApproximate),
      routePath: getFortRoutePath(fort),
      image: fort.images?.[0] || defaultFortImage,
      fort: {
        _id: fort._id,
        name: fort.name,
        location: {
          district: fort.location?.district || 'Maharashtra',
          coordinates: { lat: dest.fortCoords[0], lng: dest.fortCoords[1] },
        },
      },
      summary: desc.split('. ').slice(0, 2).join('. '),
      story: desc,
      tacticalHighlight:
        fort.historicalSignificance ||
        detail?.quickFacts?.find((f) => /famous|built|type/i.test(f.label))?.value ||
        `Documented ${fort.type || 'heritage fort'} in ${fort.location?.district || 'Maharashtra'}.`,
      keyFigures: fort.history?.builtBy ? [String(fort.history.builtBy)] : ['Maharashtra Heritage'],
      narrationText: `${fort.name}, located in ${fort.location?.district || 'Maharashtra'}. ${desc}`,
      bahirjiPrompt: `Tell me the history and key facts of ${fort.name}.`,
      originContext: null,
      isAtlas: true,
      translations: null,
    };
  })
  .filter(Boolean);

export const CAMPAIGN_CHAPTERS = [
  { id: 'all', count: ALL_CAMPAIGNS.length, yearSpan: `${ALL_CAMPAIGNS[0]?.year || 1630}–${ALL_CAMPAIGNS[ALL_CAMPAIGNS.length - 1]?.year || 1760}` },
  { id: 'core', count: SWARAJYA_CAMPAIGNS.length, yearSpan: '1659–1674' },
  { id: 'rise', count: ALL_CAMPAIGNS.filter((s) => s.chapters?.includes('rise')).length, yearSpan: '1630–1658' },
  { id: 'sieges', count: ALL_CAMPAIGNS.filter((s) => s.chapters?.includes('sieges')).length, yearSpan: '1659–1681' },
  { id: 'peshwa', count: ALL_CAMPAIGNS.filter((s) => s.chapters?.includes('peshwa')).length, yearSpan: '1713–1760' },
];

export const getChapterStops = (chapterId = 'all') => {
  if (chapterId === 'core') return SWARAJYA_CAMPAIGNS;
  if (chapterId === 'all') return ALL_CAMPAIGNS;
  const filtered = ALL_CAMPAIGNS.filter((stop) => stop.chapters?.includes(chapterId));
  return filtered.length ? filtered : ALL_CAMPAIGNS;
};

export const CAMPAIGN_YEAR_RANGE = {
  min: SWARAJYA_CAMPAIGNS[0].year,
  max: SWARAJYA_CAMPAIGNS[SWARAJYA_CAMPAIGNS.length - 1].year,
};

export const FULL_CAMPAIGN_YEAR_RANGE = {
  min: ALL_CAMPAIGNS[0]?.year || 1630,
  max: ALL_CAMPAIGNS[ALL_CAMPAIGNS.length - 1]?.year || 1760,
};

/**
 * Returns campaign stops unlocked up to and including stepIndex.
 */
export const getActiveStopsForStep = (stepIndex, stops = SWARAJYA_CAMPAIGNS) => {
  if (!Number.isInteger(stepIndex) || stepIndex < 0) return [];
  return stops.slice(0, Math.min(stepIndex + 1, stops.length));
};

/**
 * Builds the chronological campaign polyline coordinates up to stepIndex.
 */
export const getCampaignRouteCoords = (stepIndex, stops = SWARAJYA_CAMPAIGNS) =>
  getActiveStopsForStep(stepIndex, stops).map((stop) => stop.coords);

/**
 * Generates smooth quadratic Bezier points between two [lat, lng] coordinates
 * for curved editorial map arcs (no external plugin needed).
 */
export const buildCurvedArc = (from, to, curvature = 0.2, segments = 42) => {
  if (!Array.isArray(from) || !Array.isArray(to)) return [];
  const [lat1, lng1] = from;
  const [lat2, lng2] = to;
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const dist = Math.hypot(dLat, dLng);
  if (dist === 0) return [from];

  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;
  const ctrlLat = midLat + (-dLng / dist) * dist * curvature;
  const ctrlLng = midLng + (dLat / dist) * dist * curvature;

  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const inv = 1 - t;
    points.push([
      inv * inv * lat1 + 2 * inv * t * ctrlLat + t * t * lat2,
      inv * inv * lng1 + 2 * inv * t * ctrlLng + t * t * lng2,
    ]);
  }
  return points;
};

/**
 * Computes approximate cardinal/intercardinal direction from one [lat, lng] point to another.
 */
export const getCompassDirection = (from, to) => {
  const dLat = to[0] - from[0];
  const dLng = to[1] - from[1];
  const angle = (Math.atan2(dLng, dLat) * 180) / Math.PI;
  const dirs = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
  const idx = Math.round(((angle + 360) % 360) / 45) % 8;
  return dirs[idx];
};

/**
 * Returns stop copy localized for 'en', 'mr', or 'hi' while preserving IDs and coordinates.
 */
export const getLocalizedStop = (stop, language = 'en') => {
  if (!stop) return stop;
  const code = String(language || 'en').toLowerCase().split(/[-_]/)[0];
  const overlay = stop.translations?.[code];
  if (!overlay) return stop;
  return {
    ...stop,
    ...overlay,
  };
};

/**
 * Returns elapsed years, straight-line distance, and direction from the previous campaign stop.
 */
export const getTransitionMeta = (stepIndex, stops = SWARAJYA_CAMPAIGNS) => {
  if (!Number.isInteger(stepIndex) || stepIndex <= 0 || stepIndex >= stops.length) {
    return null;
  }
  const prev = stops[stepIndex - 1];
  const curr = stops[stepIndex];
  const prevYear = Number(prev.year);
  const currYear = Number(curr.year);
  return {
    fromName: prev.fortName.replace(' Fort', ''),
    yearsElapsed: Number.isFinite(prevYear) && Number.isFinite(currYear) ? currYear - prevYear : 0,
    distanceKm: haversineKm(prev.coords, curr.coords),
    direction: getCompassDirection(prev.coords, curr.coords),
  };
};
