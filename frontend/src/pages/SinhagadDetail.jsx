import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import DirectionsModal from '../components/DirectionsModal';
import CrowdStatusBadge from '../components/CrowdStatusBadge';
import DownloadButton from '../components/DownloadButton';
import LiveWeather from '../components/LiveWeather';
import TranslationStatusBanner from '../components/TranslationStatusBanner';
import useTranslatedContent from '../hooks/useTranslatedContent';
import sinhagad_hero from '../assets/sinhagad-hero.jpg';
import { FaClock, FaRupeeSign, FaCalendarAlt, FaMapMarkerAlt, FaHistory, FaMonument, FaMountain, FaShieldAlt, FaUtensils, FaExclamationTriangle, FaStar, FaHiking, FaBus } from 'react-icons/fa';

const TAB_META = [
    { key: 'history', emoji: '' },
    { key: 'battle', emoji: '' },
    { key: 'landmarks', emoji: '' },
    { key: 'food', emoji: '' },
    { key: 'trek', emoji: '' },
];

const BATTLE_ICONS = ['', '', '', ''];

const LANDMARK_META = [
    { mustSee: true },
    { mustSee: true },
    { mustSee: true },
    { mustSee: true },
    { mustSee: false },
    { mustSee: false },
    { mustSee: false },
    { mustSee: false },
];

const MUST_TRY_TYPES = ['Veg', 'Veg', 'Veg'];
const OTHER_FOOD_TYPES = ['Veg', 'Veg', 'Beverage'];

const BUDGET_META = [
    { highlight: false },
    { highlight: false },
    { highlight: false },
    { highlight: false },
    { highlight: true },
];

const TREK_ICONS = ['', ''];

const FACILITY_META = [
    { available: true },
    { available: true },
    { available: true },
    { available: true },
    { available: false },
    { available: false },
];

const BASE_CONTENT = {
    heroAlt: "Sinhagad Fort - The Lion's Fort of Pune",
    heroBadge: 'Battle of Sinhagad • 1670 AD',
    heroTitle: 'SINHAGAD FORT',
    heroSubtitleQuote: '"The Fort was won, but the Lion was lost" — The immortal words of Chhatrapati Shivaji Maharaj upon hearing of Tanaji Malusare\'s supreme sacrifice',
    quickStats: [
        { label: 'Altitude', value: '1,312 m (4,304 ft)' },
        { label: 'Rating', value: '4.8 / 5 (25K+)' },
        { label: 'Trek', value: '2.7 km • 60-90 min' },
        { label: 'District', value: 'Pune, Maharashtra' },
    ],
    intro: 'Sinhagad, meaning "The Lion\'s Fort," stands as a sentinel guarding the city of Pune from a height of 1,312 meters in the Sahyadri range. Previously known as Kondhana, this ancient hill fort\'s history was forever transformed by the legendary Battle of Sinhagad in 1670 AD, where Tanaji Malusare, a trusted Subhedar of Chhatrapati Shivaji Maharaj, made the ultimate sacrifice to recapture this strategic stronghold from the Mughals. Today, it stands not only as a monument to Maratha valor but as one of Pune\'s most beloved trekking destinations, offering breathtaking panoramic views of the Sahyadri mountains and the famous Pithla Bhakri cuisine at the top.',
    tabs: {
        history: 'History',
        battle: 'The Battle',
        landmarks: 'Landmarks',
        food: 'Food & Culture',
        trek: 'Trek Guide',
    },
    historyTitle: 'A Fort Through the Ages',
    historyParagraphs: [
        'Originally named Kondhana, this ancient hill fort has witnessed centuries of war, conquest, and resilience. Perched strategically above the Bhor Ghat trade route, it was a prize coveted by every power that ruled the Deccan — from the Koli chiefs who first fortified it, to the Bahmani Sultanate, the Adil Shahi dynasty, the Marathas, and the Mughals.',
        'Under Chhatrapati Shivaji Maharaj, the fort became a crucial part of the Maratha defense network. Shivaji captured Kondhana in 1647 AD as one of his earliest conquests, and it changed hands multiple times during the Maratha-Mughal conflicts.',
    ],
    timeline: [
        {
            year: '~1340',
            title: 'Early Fortification',
            desc: 'Koli chieftain Nag Naik built the first fortifications on Kondhana, establishing it as a strategic hilltop outpost in the Sahyadri mountains.',
        },
        {
            year: '1647',
            title: "Shivaji's Conquest",
            desc: 'A young Shivaji Maharaj captured Kondhana from the Adil Shahi dynasty — one of his earliest military victories that shaped the future of the Maratha Empire.',
        },
        {
            year: '1649',
            title: 'Lost to Mughals',
            desc: 'Under the Treaty of Purandar, Kondhana was surrendered to the Mughals along with other strategic forts.',
        },
        {
            year: '1670',
            title: 'Battle of Sinhagad',
            desc: "The legendary night assault by Tanaji Malusare recaptured the fort. Shivaji renamed it 'Sinhagad' — The Lion's Fort — in Tanaji's honour.",
        },
        {
            year: '1818',
            title: 'British Era',
            desc: 'The fort fell to the British East India Company during the Third Anglo-Maratha War, ending centuries of Maratha control.',
        },
    ],
    historyQuote: '"Sinhagad is not merely a hill fort — it is the very embodiment of Maratha courage, sacrifice, and undying determination. Every stone on this fort whispers the story of Tanaji Malusare, the Lion who gave his life so that Swarajya could live."',
    battleTitle: 'The Battle of Sinhagad — 1670 AD',
    battleIntro: "By 1670, Kondhana fort was under the command of Mughal garrison leader Udaybhan Rathod, a fierce Rajput warrior loyal to the Mughals. The fort's strategic position overlooking the Bhor Ghat pass made its recapture essential for Maratha sovereignty.",
    battleCards: [
        {
            title: 'The Ghorpad Strategy',
            desc: "Tanaji used a monitor lizard (ghorpad) named Yashwanti to scale the steep cliff face at night. The lizard gripped the rock, and ropes were tied to it — enabling the Maratha soldiers to climb the 'unclimbable' wall.",
        },
        {
            title: 'Night Assault',
            desc: 'Under the cover of a moonless night, Tanaji led 300 Mawla soldiers up the sheer cliff from the western side — a route deemed impossible, which is exactly why no Mughal guards were posted there.',
        },
        {
            title: 'The Final Duel',
            desc: 'Tanaji confronted Udaybhan in fierce hand-to-hand combat. When his shield broke, Tanaji wrapped his turban around his arm and fought on — ultimately sacrificing his life to buy time for victory.',
        },
        {
            title: "Suryaji's Victory",
            desc: "After Tanaji's fall, his brother Suryaji rallied the troops, defeated the Mughal garrison, and captured the fort. He immediately lit the victory torch signal for Shivaji Maharaj.",
        },
    ],
    battleQuoteLead: 'When Shivaji Maharaj received the news',
    battleQuoteTranslation: '"The Fort was won, but the Lion was lost"',
    battleQuoteAttribution: '— Chhatrapati Shivaji Maharaj',
    battleQuoteNote: 'Overwhelmed with grief, Shivaji Maharaj renamed the fort from Kondhana to Sinhagad — "The Lion\'s Fort" — immortalizing Tanaji\'s sacrifice forever.',
    tanajiTitle: 'Tanaji Malusare — The Lion of Sinhagad',
    tanajiP1: "A childhood friend and loyal Subhedar of Shivaji Maharaj, Tanaji volunteered for the mission to recapture Kondhana even though his own son Rayba's wedding was just days away.",
    tanajiP2Lead: 'When reminded of the wedding, Tanaji is said to have declared:',
    tanajiP2Trans: '"First the wedding of Kondhana, then Rayba\'s"',
    tanajiP3: 'His ultimate sacrifice remains one of the greatest acts of valor in Maratha history.',
    landmarksTitle: 'Key Landmarks',
    mustSeeBadge: 'Must See',
    landmarks: [
        {
            title: 'Pune Darwaza (Main Gate)',
            desc: 'The imposing main entrance facing Pune city. Climb up for panoramic views of the city skyline, Khadakwasla Dam, and Sahyadri mountains stretching to the horizon.',
        },
        {
            title: 'Kalyan Darwaza',
            desc: "The south-facing gate towards Kalyan village — the very route used by Tanaji Malusare's forces during the legendary night assault of 1670.",
        },
        {
            title: 'Tanaji Malusare Memorial',
            desc: 'A solemn samadhi and memorial dedicated to the brave warrior Lion of Sinhagad. A place of deep reverence for every visitor.',
        },
        {
            title: 'Kade Lot Point',
            desc: 'A dramatic steep cliff offering breathtaking, vertigo-inducing views of the valley below. Historically used for executing prisoners — now a popular viewpoint.',
        },
        {
            title: 'Tilak Bungalow',
            desc: 'The historic bungalow where freedom fighter Lokmanya Bal Gangadhar Tilak stayed during summer retreats. A place of national significance.',
        },
        {
            title: 'Dev Tak Cisterns',
            desc: 'Ancient rock-cut water cisterns with naturally cool water, even in peak summer. A marvel of Maratha-era water engineering.',
        },
        {
            title: 'Amruteshwar Temple',
            desc: 'An ancient Shiva temple atop the fort, believed to be from the pre-Maratha era. A peaceful spot for spiritual reflection.',
        },
        {
            title: 'Kondhaneshwar Temple',
            desc: "Named after the fort's original name 'Kondhana', this ancient temple sits in a natural cave near the cliff edge with stunning views.",
        },
    ],
    foodTitle: 'Sinhagad Food & Culture',
    mustTryHeading: 'Must-Try Dishes at the Top',
    otherDelightsHeading: 'Other Local Delights',
    foodTypeLabels: {
        Veg: 'Veg',
        Beverage: 'Beverage',
    },
    mustTryDishes: [
        {
            name: 'Pithla Bhakri',
            price: '₹60-100',
            desc: 'The iconic Sinhagad dish — spiced besan curry with thick jowar/bajri bhakri. No visit is complete without this.',
        },
        {
            name: 'Kanda Bhaji',
            price: '₹40-60',
            desc: 'Crispy onion fritters served piping hot with chutney. The mountain air makes them taste even better!',
        },
        {
            name: 'Matka Dahi',
            price: '₹30-50',
            desc: 'Thick, creamy curd set in an earthen pot (matka). The perfect cooling treat after the trek.',
        },
    ],
    otherDelights: [
        {
            name: 'Zunka Bhakri',
            price: '₹50-80',
            desc: 'Dry besan preparation with garlic and green chillies, served with bhakri — a staple Maratha warrior meal.',
        },
        {
            name: 'Corn (Bhutta)',
            price: '₹20-30',
            desc: 'Roasted over charcoal with lemon and spices. A monsoon-trek must-have.',
        },
        {
            name: 'Chai',
            price: '₹10-20',
            desc: 'Hot ginger-cardamom chai at the top — nothing beats this after a steep climb.',
        },
    ],
    budgetHeading: 'Budget Estimate (Per Person)',
    budgetItems: [
        { label: 'Transport', value: '₹100-300' },
        { label: 'Parking', value: '₹20-50' },
        { label: 'Entry', value: 'Free' },
        { label: 'Food', value: '₹100-200' },
        { label: 'Total', value: '₹250-600' },
    ],
    trekTitle: 'Trek & Travel Guide',
    trekRoutesHeading: 'Trek Routes',
    trekRoutes: [
        {
            title: 'Via Sinhagad Paytha (Main)',
            difficulty: 'Easy-Medium',
            distance: '2.7 km',
            time: '60-90 min',
            desc: 'The most popular route starting from Donaje/Atkarwadi village. Well-paved path with steps cut into rock. Suitable for beginners.',
        },
        {
            title: 'Via Kalyan Darwaza',
            difficulty: 'Hard',
            distance: '3.5 km',
            time: '90-120 min',
            desc: "The historic route from the south side — the very path Tanaji's forces climbed. Steeper, more challenging, but deeply rewarding.",
        },
    ],
    howToReachHeading: 'How to Reach',
    howToReach: [
        {
            title: 'By Bus (PMPML)',
            desc: 'Regular buses from Swargate and Shaniwar Wada to Sinhagad Paytha (Donaje). Frequency: every 30-60 min. Cost: ₹30-50.',
        },
        {
            title: 'By Car / Bike',
            desc: 'Drive via Sinhagad Ghat Road from Pune (~35 km). Steep ghat section with hairpin turns. Note: Private vehicles may be restricted on weekends/holidays.',
        },
        {
            title: 'By Auto / Shared Jeep',
            desc: 'Shared jeeps available from Sinhagad Paytha to the top parking area on weekends. Cost: ₹50-100 per person.',
        },
    ],
    essentialsHeading: 'Trek Essentials',
    essentials: [
        'Comfortable trekking shoes with good grip',
        'Carry 1-2 litres of water',
        'Light raincoat during monsoon (June-Sept)',
        'Sunscreen and cap for summer treks',
        'Cash — limited network for UPI at top',
        'Start early morning to avoid afternoon heat',
        'Torch/headlamp if trekking for sunrise',
        'Carry a small first-aid kit',
    ],
    safetyHeading: 'Safety Alerts',
    seasonLabel: 'Season:',
    safetyAlerts: [
        { msg: 'Avoid Kade Lot cliff edge — no railings, extremely dangerous', season: 'All year' },
        { msg: 'Ghat road can be slippery in monsoon — drive carefully', season: 'June-Sept' },
        { msg: 'Private vehicles may be restricted on weekends', season: 'Weekends/Holidays' },
        { msg: 'Carry water — limited availability during hot summer', season: 'March-May' },
    ],
    emergencyContacts: [
        { label: 'Police:', value: 'Haveli PS — 020-26932100' },
        { label: 'Medical:', value: 'Pune Ambulance — 108' },
        { label: 'Emergency:', value: '112' },
    ],
    reviewsHeading: 'What Visitors Say',
    reviewsQuote: '"Sinhagad is where history comes alive — every step on this fort makes you feel the courage of Tanaji Malusare."',
    topPositivesHeading: 'Top Positives',
    topPositives: [
        'Iconic Pithla Bhakri at the top',
        'Stunning panoramic views of Pune',
        'Rich Maratha history at every turn',
        'Easy trek suitable for families',
        'Best monsoon trekking destination',
    ],
    proTipsHeading: 'Pro Tips',
    proTips: [
        'Visit on weekdays to avoid crowd',
        'Start early for sunrise views',
        'Carry cash — poor network at top',
        'Try the Matka Dahi after your trek',
        'Hire a local guide for full history',
    ],
    reviewsCount: '(25,000+ reviews)',
    timingsValue: 'Open 24 hours. Best to visit 6 AM – 6 PM.',
    entryFeeValue: 'Free. Parking: ₹20-50.',
    bestTimeValue: 'Monsoon (Jun-Sep) for greenery. Winter (Oct-Feb) for clear views.',
    trekSidebarLabel: 'Trek',
    trekSidebarValue: '2.7 km from base. 60-90 min. Medium difficulty.',
    quickFactsHeading: 'Quick Facts',
    quickFacts: [
        { label: 'Original Name', value: 'Kondhana' },
        { label: 'Renamed', value: 'Sinhagad (1670)' },
        { label: 'District', value: 'Pune' },
        { label: 'Altitude', value: '1,312 m (4,304 ft)' },
        { label: 'Fort Type', value: 'Hill Fort' },
        { label: 'Trek Distance', value: '2.7 km' },
        { label: 'Trek Time', value: '60-90 minutes' },
        { label: 'Difficulty', value: 'Easy-Medium' },
        { label: 'Famous For', value: 'Battle of Sinhagad' },
        { label: 'Kids Appropriate', value: 'Yes (ages 6+)' },
    ],
    facilitiesHeading: 'Facilities',
    facilities: [
        { label: 'Parking', detail: '₹20-50 at top' },
        { label: 'Food Stalls', detail: 'Multiple at top' },
        { label: 'Drinking Water', detail: 'Dev Tak cisterns' },
        { label: 'Toilets', detail: 'Basic facilities' },
        { label: 'Mobile Network', detail: 'Poor / No signal' },
        { label: 'First Aid', detail: 'Carry your own' },
    ],
};

const SinhagadDetail = () => {
    const { t, i18n } = useTranslation();
    const [showMap, setShowMap] = useState(false);
    const [activeTab, setActiveTab] = useState('history');
    const tr = useTranslatedContent(
        'flagship:sinhagad',
        BASE_CONTENT,
        i18n.resolvedLanguage || i18n.language
    );
    const c = tr.data || BASE_CONTENT;

    return (
        <div className="min-h-screen bg-royal-black text-gray-300 font-body">
            <Navbar />

            {/* --- CINEMATIC HERO SECTION --- */}
            <div className="relative h-[60vh] lg:h-[75vh] w-full overflow-hidden">
                <img
                    src={sinhagad_hero}
                    alt={c.heroAlt}
                    className="w-full h-full object-cover scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-royal-black via-royal-black/60 to-black/30"></div>
                <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-transparent"></div>
                <div className="absolute inset-0 bg-orange-900/10 mix-blend-overlay"></div>

                <div className="absolute inset-0 flex flex-col justify-center items-center text-center px-4">
                    <div className="flex items-center gap-3 mb-6">
                        <FaMountain className="text-saffron text-2xl animate-pulse" />
                        <span className="text-saffron/80 font-bold tracking-[0.3em] text-xs uppercase border-b border-saffron/40 pb-1">
                            {c.heroBadge}
                        </span>
                        <FaMountain className="text-saffron text-2xl animate-pulse" />
                    </div>
                    <h1 className="text-5xl md:text-7xl lg:text-8xl font-cinematic font-black text-white drop-shadow-2xl mb-4 tracking-wide">
                        {c.heroTitle}
                    </h1>
                    <div className="h-1 w-32 bg-gradient-to-r from-transparent via-saffron to-transparent rounded-full mb-6"></div>
                    <p className="text-2xl md:text-3xl text-saffron font-bold tracking-wider font-cinematic drop-shadow-lg">
                        गड आला पण सिंह गेला
                    </p>
                    <p className="text-sm text-gray-400 mt-3 max-w-lg">
                        {c.heroSubtitleQuote}
                    </p>
                </div>

                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
                    <div className="w-6 h-10 rounded-full border-2 border-white/30 flex justify-center pt-2">
                        <div className="w-1.5 h-3 bg-saffron rounded-full animate-pulse"></div>
                    </div>
                </div>
            </div>

            {/* --- QUICK STATS BAR --- */}
            <div className="bg-royal-gray/80 backdrop-blur-xl border-y border-white/5">
                <div className="container mx-auto px-6 py-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {c.quickStats.map((stat, i) => (
                            <QuickStat key={i} icon="" label={stat.label} value={stat.value} />
                        ))}
                    </div>
                </div>
            </div>

            {/* --- MAIN CONTENT CONTAINER --- */}
            <div className="container mx-auto px-6 py-16">
                <div className="flex flex-col lg:flex-row gap-12">

                    {/* LEFT COLUMN: Content */}
                    <div className="lg:w-2/3 space-y-12">
                        <TranslationStatusBanner
                            lang={tr.lang}
                            loading={tr.loading}
                            isTranslated={tr.isTranslated}
                            fallback={tr.fallback}
                            showOriginal={tr.showOriginal}
                            onToggleOriginal={() => tr.setShowOriginal((prev) => !prev)}
                            onRetry={tr.retry}
                        />

                        {/* Introduction */}
                        <section>
                            <p className="text-lg leading-relaxed text-gray-300 first-letter:text-5xl first-letter:font-cinematic first-letter:text-saffron first-letter:mr-2 first-letter:float-left">
                                {c.intro}
                            </p>
                        </section>

                        {/* Content Tabs */}
                        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-white/10 scrollbar-hide">
                            {TAB_META.map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`px-5 py-2.5 rounded-t-xl text-sm font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-300 ${
                                        activeTab === tab.key
                                            ? 'bg-saffron text-royal-black shadow-lg shadow-saffron/20'
                                            : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    {tab.emoji} {c.tabs[tab.key]}
                                </button>
                            ))}
                        </div>

                        {/* HISTORY TAB */}
                        {activeTab === 'history' && (
                            <section className="relative border-l-2 border-saffron/30 pl-6 animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                    <FaHistory className="text-saffron" />
                                    {c.historyTitle}
                                </h2>
                                <div className="space-y-4 leading-relaxed">
                                    {c.historyParagraphs.map((para, i) => (
                                        <p key={i}>{para}</p>
                                    ))}

                                    {/* Timeline */}
                                    <div className="mt-8 space-y-6">
                                        {c.timeline.map((item, i) => (
                                            <TimelineItem key={i} year={item.year} title={item.title} desc={item.desc} />
                                        ))}
                                    </div>

                                    <p className="bg-white/5 p-6 rounded-xl border border-white/10 italic text-gray-200 mt-6">
                                        {c.historyQuote}
                                    </p>
                                </div>
                            </section>
                        )}

                        {/* BATTLE TAB */}
                        {activeTab === 'battle' && (
                            <section className="relative border-l-2 border-red-500/30 pl-6 animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                    <FaShieldAlt className="text-saffron" />
                                    {c.battleTitle}
                                </h2>
                                <div className="space-y-4 leading-relaxed">
                                    <p>{c.battleIntro}</p>

                                    {/* Battle Strategy Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                                        {c.battleCards.map((card, i) => (
                                            <BattleCard
                                                key={i}
                                                icon={BATTLE_ICONS[i]}
                                                title={card.title}
                                                desc={card.desc}
                                            />
                                        ))}
                                    </div>

                                    {/* The Famous Quote */}
                                    <div className="bg-gradient-to-r from-saffron/10 to-transparent p-8 rounded-xl border-l-4 border-saffron mt-6 text-center">
                                        <p className="text-xs text-gray-500 uppercase tracking-widest mb-4">{c.battleQuoteLead}</p>
                                        <span className="block text-4xl font-cinematic font-bold text-saffron">
                                            "गड आला पण सिंह गेला"
                                        </span>
                                        <span className="block text-lg text-white mt-3 font-medium">{c.battleQuoteTranslation}</span>
                                        <span className="block text-sm opacity-50 mt-2">{c.battleQuoteAttribution}</span>
                                        <p className="mt-4 text-gray-300 text-sm italic max-w-lg mx-auto">
                                            {c.battleQuoteNote}
                                        </p>
                                    </div>

                                    {/* Tanaji Profile */}
                                    <div className="bg-white/5 border border-white/10 rounded-xl p-6 mt-6">
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-3"> {c.tanajiTitle}</h3>
                                        <div className="space-y-2 text-gray-300">
                                            <p>{c.tanajiP1}</p>
                                            <p>
                                                {c.tanajiP2Lead}
                                                <span className="italic text-saffron"> "आधी लगीन कोंढाण्याचं, मग रायबाचं"</span>
                                                {' — '}
                                                <span className="italic text-white">{c.tanajiP2Trans}</span>.
                                            </p>
                                            <p>{c.tanajiP3}</p>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* LANDMARKS TAB */}
                        {activeTab === 'landmarks' && (
                            <section className="animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-8 pb-2 border-b border-white/10">
                                    <FaMonument className="text-saffron" />
                                    {c.landmarksTitle}
                                </h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {c.landmarks.map((item, i) => (
                                        <AttractionCard
                                            key={i}
                                            title={item.title}
                                            desc={item.desc}
                                            mustSee={LANDMARK_META[i]?.mustSee}
                                            mustSeeLabel={c.mustSeeBadge}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* FOOD TAB */}
                        {activeTab === 'food' && (
                            <section className="animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-8 pb-2 border-b border-white/10">
                                    <FaUtensils className="text-saffron" />
                                    {c.foodTitle}
                                </h2>
                                <div className="space-y-8">
                                    <div>
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.mustTryHeading}</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {c.mustTryDishes.map((dish, i) => {
                                                const type = MUST_TRY_TYPES[i] || 'Veg';
                                                return (
                                                    <FoodCard
                                                        key={i}
                                                        name={dish.name}
                                                        type={type}
                                                        typeLabel={c.foodTypeLabels[type] || type}
                                                        price={dish.price}
                                                        desc={dish.desc}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div>
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.otherDelightsHeading}</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            {c.otherDelights.map((dish, i) => {
                                                const type = OTHER_FOOD_TYPES[i] || 'Veg';
                                                return (
                                                    <FoodCard
                                                        key={i}
                                                        name={dish.name}
                                                        type={type}
                                                        typeLabel={c.foodTypeLabels[type] || type}
                                                        price={dish.price}
                                                        desc={dish.desc}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                                        <h3 className="text-xl font-cinematic font-bold text-white mb-4"> {c.budgetHeading}</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                            {c.budgetItems.map((item, i) => (
                                                <BudgetItem
                                                    key={i}
                                                    label={item.label}
                                                    value={item.value}
                                                    highlight={BUDGET_META[i]?.highlight}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* TREK GUIDE TAB */}
                        {activeTab === 'trek' && (
                            <section className="animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-8 pb-2 border-b border-white/10">
                                    <FaHiking className="text-saffron" />
                                    {c.trekTitle}
                                </h2>
                                <div className="space-y-8">
                                    <div>
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.trekRoutesHeading}</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {c.trekRoutes.map((route, i) => (
                                                <TrekCard
                                                    key={i}
                                                    icon={TREK_ICONS[i]}
                                                    title={route.title}
                                                    difficulty={route.difficulty}
                                                    distance={route.distance}
                                                    time={route.time}
                                                    desc={route.desc}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    <div className="relative border-l-2 border-saffron/30 pl-6">
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.howToReachHeading}</h3>
                                        <div className="space-y-6">
                                            {c.howToReach.map((option, i) => (
                                                <div key={i} className="flex gap-4">
                                                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0">
                                                        {i === 0 ? (
                                                            <FaBus className="text-saffron" />
                                                        ) : (
                                                            <span className="text-saffron text-xl"></span>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-bold text-white">{option.title}</h4>
                                                        <p className="text-gray-400 text-sm mt-1">{option.desc}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4"> {c.essentialsHeading}</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-300">
                                            {c.essentials.map((tip, i) => (
                                                <div key={i} className="flex items-center gap-2">
                                                    <span className="text-saffron"></span> {tip}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* Safety Alerts — always visible */}
                        <section className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">
                            <h3 className="flex items-center gap-3 text-xl font-cinematic font-bold text-red-400 mb-4">
                                <FaExclamationTriangle /> {c.safetyHeading}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {c.safetyAlerts.map((alert, i) => (
                                    <div key={i} className="flex items-start gap-3">
                                        <span className="text-red-400 mt-1"></span>
                                        <div>
                                            <p className="text-white font-medium">{alert.msg}</p>
                                            <p className="text-sm text-gray-400">{c.seasonLabel} {alert.season}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-4 pt-4 border-t border-red-500/20 flex flex-wrap gap-6 text-sm">
                                {c.emergencyContacts.map((contact, i) => (
                                    <span key={i} className="text-gray-300">
                                        <strong className="text-white">{contact.label}</strong> {contact.value}
                                    </span>
                                ))}
                            </div>
                        </section>

                        {/* Visitor Reviews */}
                        <section>
                            <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                <FaStar className="text-saffron" /> {c.reviewsHeading}
                            </h2>
                            <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                                <p className="italic text-xl text-gray-200 text-center mb-6">
                                    {c.reviewsQuote}
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="text-saffron font-bold text-sm uppercase tracking-wider mb-3">{c.topPositivesHeading}</h4>
                                        <ul className="space-y-2">
                                            {c.topPositives.map((item, i) => (
                                                <li key={i} className="flex items-center gap-2 text-gray-300">
                                                    <span className="text-green-400"></span> {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <h4 className="text-saffron font-bold text-sm uppercase tracking-wider mb-3">{c.proTipsHeading}</h4>
                                        <ul className="space-y-2">
                                            {c.proTips.map((item, i) => (
                                                <li key={i} className="flex items-center gap-2 text-gray-300">
                                                    <span className="text-saffron"></span> {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-center gap-2">
                                    <span className="text-saffron text-lg"></span>
                                    <span className="text-white font-bold">4.8</span>
                                    <span className="text-gray-400 text-sm">{c.reviewsCount}</span>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* RIGHT COLUMN: Sticky Sidebar */}
                    <div className="lg:w-1/3">
                        <div className="sticky top-28 space-y-6">

                            {/* Visiting Information Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 shadow-[0_0_30px_rgba(255,153,51,0.15)] rounded-2xl p-8 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-saffron to-transparent opacity-70"></div>
                                <h3 className="text-2xl font-cinematic font-bold text-white mb-6 flex items-center gap-2">
                                    <FaMapMarkerAlt className="text-saffron" /> {t('fortDetails.visitingInfo')}
                                </h3>
                                <ul className="space-y-6">
                                    <InfoItem icon={FaClock} label={t('fortDetails.timings')} value={c.timingsValue} />
                                    <InfoItem icon={FaRupeeSign} label={t('fortDetails.entryFee')} value={c.entryFeeValue} />
                                    <InfoItem icon={FaCalendarAlt} label={t('fortDetails.bestTime')} value={c.bestTimeValue} />
                                    <InfoItem icon={FaMountain} label={c.trekSidebarLabel} value={c.trekSidebarValue} />
                                </ul>
                                <div className="mt-6 flex flex-wrap gap-3">
                                    <DownloadButton fortName="Sinhagad" />
                                </div>
                                <div className="mt-4">
                                    <CrowdStatusBadge fortId="sinhagad" />
                                </div>
                                <button
                                    onClick={() => setShowMap(true)}
                                    className="w-full mt-6 py-4 bg-saffron text-royal-black font-bold rounded-xl hover:bg-white transition-all duration-300 shadow-lg shadow-saffron/20"
                                >
                                    {t('fortDetails.getDirections')}
                                </button>
                            </div>
                            <a className="block py-3 text-saffron underline" href={`/sentinel?fort=${encodeURIComponent("sinhagad")}`}>
                                {t('fortDetails.assessRisk')}
                            </a>
                            <a className="block rounded-xl border border-saffron/40 p-3 text-center font-bold text-saffron" href="/forts/sinhagad#trek-pack">Offline map and complete trek pack</a>
                            <a className="block p-3 text-saffron" href="/guardian/sinhagad">Start Trek</a>
                            <LiveWeather fortName="Sinhagad" district="Pune" />
                            {/* Quick Facts */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-orange-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4 flex items-center gap-2">
                                    <FaMountain className="text-orange-400" /> {c.quickFactsHeading}
                                </h4>
                                <div className="space-y-3 text-sm">
                                    {c.quickFacts.map((fact, i) => (
                                        <FactItem key={i} label={fact.label} value={fact.value} />
                                    ))}
                                </div>
                            </div>

                            {/* Facilities */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4">{c.facilitiesHeading}</h4>
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    {c.facilities.map((facility, i) => (
                                        <FacilityBadge
                                            key={i}
                                            label={facility.label}
                                            available={FACILITY_META[i]?.available}
                                            detail={facility.detail}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Interactive Directions Modal */}
                <DirectionsModal
                    isOpen={showMap}
                    onClose={() => setShowMap(false)}
                    fort={{
                        _id: 'sinhagad',
                        name: 'Sinhagad Fort',
                        location: { district: 'Pune', coordinates: { lat: 18.3664, lng: 73.7558 } },
                    }}
                />
            </div>
        </div>
    );
};

//  MINI COMPONENTS

const QuickStat = ({ icon, label, value }) => (
    <div className="flex items-center gap-3 px-4 py-2">
        <span className="text-2xl">{icon}</span>
        <div>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">{label}</p>
            <p className="text-white font-bold text-sm">{value}</p>
        </div>
    </div>
);

const TimelineItem = ({ year, title, desc }) => (
    <div className="relative pl-8 pb-2">
        <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-saffron/20 border-2 border-saffron"></div>
        <div className="absolute left-[7px] top-5 w-0.5 h-full bg-saffron/10"></div>
        <span className="text-saffron font-bold text-sm uppercase tracking-wider">{year}</span>
        <h4 className="text-lg font-bold text-white mt-1">{title}</h4>
        <p className="text-gray-400 mt-1">{desc}</p>
    </div>
);

const BattleCard = ({ icon, title, desc }) => (
    <div className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/10 hover:border-red-500/50 transition-all duration-300 group">
        <div className="text-3xl mb-3">{icon}</div>
        <h4 className="text-lg font-bold text-white mb-2 group-hover:text-saffron transition-colors">{title}</h4>
        <p className="text-sm text-gray-400">{desc}</p>
    </div>
);

const AttractionCard = ({ title, desc, mustSee, mustSeeLabel }) => (
    <div className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/10 hover:border-saffron/50 transition-all duration-300 group relative">
        {mustSee && (
            <span className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider bg-saffron/20 text-saffron px-2 py-0.5 rounded-full border border-saffron/30">
                {mustSeeLabel}
            </span>
        )}
        <h4 className="text-lg font-bold text-white mb-2 group-hover:text-saffron transition-colors">{title}</h4>
        <p className="text-sm text-gray-400">{desc}</p>
    </div>
);

const FoodCard = ({ name, type, typeLabel, price, desc }) => (
    <div className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/10 transition-all duration-300">
        <div className="flex items-center justify-between mb-2">
            <h4 className="text-lg font-bold text-white">{name}</h4>
            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                type === 'Veg' ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                : type === 'Beverage' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                : 'bg-red-500/20 text-red-400 border border-red-500/30'
            }`}>{typeLabel}</span>
        </div>
        <p className="text-sm text-gray-400 mb-2">{desc}</p>
        <p className="text-saffron font-bold text-sm">{price}</p>
    </div>
);

const TrekCard = ({ icon, title, difficulty, distance, time, desc }) => (
    <div className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/10 hover:border-saffron/50 transition-all duration-300 group">
        <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">{icon}</span>
            <h4 className="text-lg font-bold text-white group-hover:text-saffron transition-colors">{title}</h4>
        </div>
        <div className="flex gap-3 mb-3 text-xs">
            <span className="bg-saffron/10 text-saffron px-2 py-1 rounded">{difficulty}</span>
            <span className="bg-white/10 text-gray-300 px-2 py-1 rounded">{distance}</span>
            <span className="bg-white/10 text-gray-300 px-2 py-1 rounded">{time}</span>
        </div>
        <p className="text-sm text-gray-400">{desc}</p>
    </div>
);

const BudgetItem = ({ label, value, highlight }) => (
    <div className={`text-center p-3 rounded-lg ${highlight ? 'bg-saffron/20 border border-saffron/30' : 'bg-white/5'}`}>
        <p className="text-xs text-gray-400 uppercase tracking-wider">{label}</p>
        <p className={`font-bold mt-1 ${highlight ? 'text-saffron text-lg' : 'text-white'}`}>{value}</p>
    </div>
);

const InfoItem = ({ icon: Icon, label, value }) => (
    <li className="flex items-start gap-4">
        <div className="bg-saffron/10 p-3 rounded-lg text-saffron shrink-0"><Icon size={20} /></div>
        <div>
            <span className="block text-sm text-saffron font-bold uppercase tracking-wider mb-1">{label}</span>
            <span className="text-white font-medium leading-snug block">{value}</span>
        </div>
    </li>
);

const FactItem = ({ label, value }) => (
    <div className="flex justify-between items-center py-1 border-b border-white/5">
        <span className="text-gray-400">{label}</span>
        <span className="text-white font-medium text-right">{value}</span>
    </div>
);

const FacilityBadge = ({ label, available, detail }) => (
    <div className={`p-2 rounded-lg text-center ${available ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
        <span className={`text-xs font-bold ${available ? 'text-green-400' : 'text-red-400'}`}>
            {available ? '' : ''} {label}
        </span>
        <p className="text-[10px] text-gray-400 mt-0.5">{detail}</p>
    </div>
);

export default SinhagadDetail;
