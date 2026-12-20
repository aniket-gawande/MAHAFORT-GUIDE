import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import DirectionsModal from '../components/DirectionsModal';
import LiveWeather from '../components/LiveWeather';
import TranslationStatusBanner from '../components/TranslationStatusBanner';
import useTranslatedContent from '../hooks/useTranslatedContent';
import { FaClock, FaRupeeSign, FaCalendarAlt, FaMapMarkerAlt, FaHistory, FaMonument, FaMountain, FaShieldAlt, FaUtensils, FaExclamationTriangle, FaStar } from 'react-icons/fa';
import lohagadImage from '../assets/lohagad-hero.jpg';

const TAB_IDS = ['history', 'trek', 'landmarks', 'food'];
const TAB_ICONS = {
    history: '⚔️ ',
    trek: '🥾 ',
    landmarks: '🏛️ ',
    food: '🍽️ ',
};
const TRAIL_STAT_CLASSES = ['text-white', 'text-white', 'text-green-400', 'text-white'];
const BEST_TIME_ICONS = ['🌧️ ', '❄️ '];
const LANDMARK_MUST_SEE = [true, true, true, true, false, false];
const DISH_TYPES = ['Veg', 'Veg', 'Veg', 'Veg'];
const BUDGET_HIGHLIGHT = [false, false, false, true];
const FACILITY_AVAILABLE = [true, true, true, true, true, false];
const REACH_ICONS = ['🚂', '🚗', '✈️'];

const BASE_CONTENT = {
    heroAlt: 'Lohagad Fort - The Iron Fort of the Sahyadris',
    heroTitle: 'LOHAGAD FORT',
    heroSubtitle: 'The Iron Fort of the Sahyadri Range',
    intro: 'Lohagad Fort, meaning "Iron Fort", is one of the most popular and well-preserved hill forts in the Sahyadri range near Malavli in the Maval region of Pune district, Maharashtra. Rising majestically to 1,033 meters above sea level, Lohagad is famous for its easy trek, massive fortifications, and the unique fortified spur called Vinchu Kata — a scorpion-tail-shaped defensive extension. Captured by Chhatrapati Shivaji Maharaj in 1648, the fort served as a strategic and administrative stronghold during the Maratha period and was later used by the Peshwas as a treasury fort. Its twin fort, Visapur, stands proudly alongside, making this one of the most rewarding fort treks in Maharashtra.',
    tabs: {
        history: 'history',
        trek: 'trek',
        landmarks: 'landmarks',
        food: 'food',
    },
    historyTitle: 'The Saga of Lohagad',
    historyParagraphs: [
        'Lohagad Fort, literally translating to "Iron Fort", is one of the most significant and historically rich forts in the Maval region of Maharashtra. Perched atop the Western Ghats, the fort commanded strategic control over the trade routes connecting the Konkan coast to the Deccan plateau.',
        "The fort was captured by Chhatrapati Shivaji Maharaj in 1648, making it one of his earliest conquests and an important stepping stone in the expansion of Maratha power. Lohagad's natural defenses — steep cliffs, thick forests, and a series of fortified gates — made it nearly impregnable.",
    ],
    timeline: [
        {
            year: '1648',
            title: 'Captured by Shivaji Maharaj',
            desc: 'Chhatrapati Shivaji Maharaj captured Lohagad Fort, establishing it as one of his key strongholds in the Maval region for controlling the Pune-Konkan corridor.',
        },
        {
            year: '1670',
            title: 'Mughal Occupation',
            desc: 'The fort came under Mughal control during the period of Maratha setbacks. However, it was eventually recaptured by the Marathas.',
        },
        {
            year: 'Peshwa Era',
            title: 'Treasury & Administrative Fort',
            desc: 'During the Peshwa period, Lohagad was used for keeping treasury and administrative material, highlighting its importance in Maratha governance.',
        },
        {
            year: '1818',
            title: 'British Takeover',
            desc: 'Like most Maratha forts, Lohagad was taken over by the British East India Company after the fall of the Peshwa dynasty.',
        },
    ],
    historySignificanceLabel: 'Historical Significance:',
    historySignificanceBody: "Lohagad's location atop the Sahyadri range gave the Marathas control over vital trade routes between the coast and the plateau. Its layered gate defense system and the iconic Vinchu Kata — a scorpion-tail-shaped fortified spur — demonstrate the advanced military architecture of the era.",
    historyClosing: 'The fort represents the early expansion of Maratha power and remains a beloved destination for history enthusiasts and trekkers alike, offering a window into the glorious past of Swarajya.',
    trekTitle: 'Trek to Lohagad',
    trekIntro: 'The trek to Lohagad Fort is one of the most popular and beginner-friendly treks in Maharashtra. Starting from Malavli village near the Malavli railway station, the trail is wide, well-marked, and passes through scenic countryside before ascending to the fort gates.',
    trailTitle: 'Trail from Malavli Village',
    trailStats: [
        { label: 'Distance:', value: '≈4 km one way' },
        { label: 'Duration:', value: '1.5–2 hours ascent' },
        { label: 'Difficulty:', value: 'Easy' },
        { label: 'Elevation:', value: '1,033 m ASL' },
    ],
    trailDesc: 'The most commonly used route starts from Malavli village near Malavli railway station. The trail is wide and well-marked, passing through Lohagadwadi and reaching the main entrance gates. The route is suitable for beginners and family groups.',
    bestTimeTitle: 'Best Time to Trek',
    bestTimes: [
        {
            title: 'Monsoon (June–September)',
            desc: 'Green surroundings, misty views, and waterfalls. The fort looks magical but trails can be slippery.',
        },
        {
            title: 'Post-Monsoon & Winter (Oct–Feb)',
            desc: 'Clear weather, safer trails, and excellent visibility. Ideal for photography and comfortable trekking.',
        },
    ],
    essentialsTitle: 'Trek Essentials',
    essentials: [
        'Good trekking shoes',
        'Water (2L minimum)',
        'Light snacks & energy bars',
        'Rain gear (monsoon)',
        'Sunscreen & hat (summer)',
        'First aid kit',
        'Torch/flashlight',
        'Camera for Vinchu Kata views',
    ],
    landmarksTitle: 'Key Landmarks',
    mustSeeBadge: 'Must See',
    landmarks: [
        {
            title: "Vinchu Kata (Scorpion's Tail)",
            desc: "A long and narrow fortified extension of the fort resembling a scorpion's tail — one of the most iconic landmarks in Maharashtra's fort architecture. Offers breathtaking views of the surrounding valleys.",
        },
        {
            title: 'Narayan Darwaja',
            desc: 'One of the main and well-preserved entrance gates of Lohagad Fort. An important access point used during Maratha administration and military movement.',
        },
        {
            title: 'Ganesh Darwaja',
            desc: 'A prominent fortified gate located on the main approach to the fort. Part of the layered gate defense system typical of Maratha forts.',
        },
        {
            title: 'Lohagadwadi',
            desc: 'Small village located on the fort plateau with basic facilities for trekkers. Supported the fort population and served as a base settlement during Maratha times.',
        },
        {
            title: 'Hanuman Darwaja',
            desc: 'Another fortified entrance gate that forms part of the multi-layered defense system. Features traditional Maratha architectural elements.',
        },
        {
            title: 'Water Cisterns & Caves',
            desc: "Ancient water storage systems and rock-cut caves that sustained the fort's garrison. Evidence of the Marathas' planning for self-sufficiency during siege conditions.",
        },
    ],
    foodTitle: 'Food & Local Flavors',
    mustTryTitle: 'Must-Try Dishes',
    dishes: [
        {
            name: 'Kanda Bhaji & Chai',
            typeLabel: 'Veg',
            price: '₹50-100',
            desc: "Hot onion fritters served with steaming chai at Lohagadwadi — the perfect trekker's snack after the climb.",
        },
        {
            name: 'Pithla Bhakri',
            typeLabel: 'Veg',
            price: '₹100-180',
            desc: 'Traditional Maharashtrian meal — spiced gram flour curry served with jowar bhakri. Simple, wholesome, and delicious.',
        },
        {
            name: 'Zunka Bhakar',
            typeLabel: 'Veg',
            price: '₹80-150',
            desc: 'Classic rural Maharashtrian preparation of besan and spices served with bajra bhakri — a true Sahyadri comfort food.',
        },
        {
            name: 'Maggi & Corn',
            typeLabel: 'Veg',
            price: '₹40-80',
            desc: 'Popular trekker favorites available at stalls along the trail and at Lohagadwadi. Hot and filling after the trek.',
        },
    ],
    restaurantsTitle: 'Food Options',
    specialityLabel: 'Speciality:',
    restaurants: [
        {
            name: 'Lohagadwadi Stalls',
            location: 'Fort Plateau',
            type: 'Veg',
            price: '₹50-150/person',
            speciality: 'Kanda bhaji, Maggi, Chai, Thepla',
        },
        {
            name: 'Malavli Village Eateries',
            location: 'Base Village',
            type: 'Veg & Non-Veg',
            price: '₹100-250/person',
            speciality: 'Simple Maharashtrian meals',
        },
        {
            name: 'Lonavala Restaurants',
            location: 'Lonavala (11 km)',
            type: 'Multi-cuisine',
            price: '₹200-500/person',
            speciality: 'Chikki, Fudge, Vada Pav, Multi-cuisine',
        },
    ],
    budgetTitle: 'Budget Estimate (Per Person)',
    budget: [
        { label: 'Transport', value: '₹100-400' },
        { label: 'Entry', value: 'Free' },
        { label: 'Food', value: '₹100-250' },
        { label: 'Total', value: '₹300-750' },
    ],
    safetyTitle: 'Safety Alerts',
    safetyAlerts: [
        {
            title: 'Slippery trails during monsoon',
            desc: 'Season: Monsoon (July-September) — wear proper grip shoes',
        },
        {
            title: 'Strong winds at Vinchu Kata',
            desc: 'Be cautious near edges — no railings at many points',
        },
        {
            title: 'Heavy crowd on weekends',
            desc: 'Visit on weekdays for a peaceful experience',
        },
        {
            title: 'No medical facilities on fort',
            desc: 'Carry a basic first aid kit',
        },
    ],
    policeLabel: 'Police:',
    policeValue: 'Malavli PS — 112',
    medicalLabel: 'Medical:',
    medicalValue: 'Lonavala Hospital — 108',
    reviewsTitle: 'What Visitors Say',
    reviewsQuote: '"Lohagad is the perfect blend of history, adventure, and breathtaking natural beauty."',
    positivesTitle: 'Top Positives',
    positives: [
        'Easy and beginner-friendly trek',
        'Iconic Vinchu Kata viewpoint',
        'Stunning monsoon scenery',
        'Well-connected by train (Malavli station)',
    ],
    proTipsTitle: 'Pro Tips',
    proTips: [
        'Visit Visapur Fort (twin fort) on same trip',
        'Start early to avoid crowds',
        'Monsoon is magical but carry rain gear',
        'Try local snacks at Lohagadwadi',
    ],
    ratingCount: '(23,000+ reviews)',
    timingsValue: 'Open throughout the day. Best to trek between 6:00 AM and 6:00 PM.',
    entryFeeValue: 'No entry fee. Free for all visitors.',
    bestTimeValue: 'Monsoon (Jun-Sep) for greenery. Winter (Oct-Feb) for pleasant climate.',
    trekInfoLabel: 'Trek Info',
    trekInfoValue: 'Easy trek from Malavli, ≈4 km, 1.5-2 hours. Suitable for beginners and families.',
    quickFactsTitle: 'Quick Facts',
    quickFacts: [
        { label: 'Also Known As', value: 'Iron Fort (लोहगड)' },
        { label: 'District', value: 'Pune' },
        { label: 'Taluka', value: 'Maval' },
        { label: 'Base Village', value: 'Malavli' },
        { label: 'Nearest City', value: 'Lonavala (≈11 km)' },
        { label: 'Elevation', value: '1,033m above sea level' },
        { label: 'Time Required', value: '2–3 hours' },
        { label: 'Captured By', value: 'Shivaji Maharaj (1648)' },
        { label: 'Twin Fort', value: 'Visapur Fort' },
        { label: 'Crowd Level', value: 'High (especially weekends)' },
        { label: 'Elderly Friendly', value: 'Moderate' },
        { label: 'Kids Appropriate', value: 'Yes' },
    ],
    facilitiesTitle: 'Facilities',
    facilities: [
        { label: 'Parking', detail: 'At base village' },
        { label: 'Washrooms', detail: 'Basic at Lohagadwadi' },
        { label: 'Drinking Water', detail: 'At Lohagadwadi' },
        { label: 'Food Stalls', detail: 'At Lohagadwadi' },
        { label: 'Mobile Network', detail: 'Jio, Airtel' },
        { label: 'First Aid', detail: 'Carry your own' },
    ],
    howToReachTitle: 'How to Reach',
    reachOptions: [
        { title: 'By Train', desc: 'Malavli Station on Mumbai-Pune line. 2 km walk to base.' },
        { title: 'By Road', desc: 'Via Mumbai-Pune Expressway. Take Malavli exit.' },
        { title: 'Nearest Airport', desc: 'Pune Airport (≈65 km)' },
    ],
};

const LohagadDetail = () => {
    const { t, i18n } = useTranslation();
    const [showMap, setShowMap] = useState(false);
    const [activeTab, setActiveTab] = useState('history');
    const tr = useTranslatedContent(
        'flagship:lohagad',
        BASE_CONTENT,
        i18n.resolvedLanguage || i18n.language
    );
    const c = tr.data || BASE_CONTENT;

    return (
        <div className="min-h-screen bg-royal-black text-gray-300 font-body">
            <Navbar />

            {/* --- CINEMATIC HERO SECTION --- */}
            <div className="relative h-[60vh] lg:h-[70vh] w-full">
                {/* Background Image */}
                <img
                    src={lohagadImage}
                    alt={c.heroAlt}
                    className="w-full h-full object-cover"
                />
                {/* Dark Gradient Overlays for Readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-royal-black via-royal-black/50 to-black/40"></div>
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-transparent"></div>

                {/* Hero Text */}
                <div className="absolute inset-0 flex flex-col justify-center items-center text-center px-4">
                    <h1 className="text-5xl md:text-7xl font-cinematic font-black text-white drop-shadow-2xl mb-4">
                        {c.heroTitle}
                    </h1>
                    <div className="h-1 w-24 bg-saffron rounded-full mb-6"></div>
                    <p className="text-xl md:text-2xl text-saffron font-bold tracking-wider uppercase drop-shadow-lg">
                        {c.heroSubtitle}
                    </p>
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
                        <div className="flex gap-2 overflow-x-auto pb-2 border-b border-white/10">
                            {TAB_IDS.map((tab) => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveTab(tab)}
                                    className={`px-5 py-2.5 rounded-t-xl text-sm font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-300 ${
                                        activeTab === tab
                                            ? 'bg-saffron text-royal-black'
                                            : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    {TAB_ICONS[tab]}
                                    {c.tabs[tab]}
                                </button>
                            ))}
                        </div>

                        {/* History Section */}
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
                                            <TimelineItem
                                                key={i}
                                                year={item.year}
                                                title={item.title}
                                                desc={item.desc}
                                            />
                                        ))}
                                    </div>

                                    <p className="mt-6">
                                        <strong className="text-white">{c.historySignificanceLabel}</strong>{' '}
                                        {c.historySignificanceBody}
                                    </p>
                                    <p>{c.historyClosing}</p>
                                </div>
                            </section>
                        )}

                        {/* Trek Section */}
                        {activeTab === 'trek' && (
                            <section className="relative border-l-2 border-saffron/30 pl-6 animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                    <FaMountain className="text-saffron" />
                                    {c.trekTitle}
                                </h2>
                                <div className="space-y-4 leading-relaxed">
                                    <p>{c.trekIntro}</p>

                                    <div className="bg-gradient-to-r from-saffron/10 to-transparent p-6 rounded-xl border-l-4 border-saffron mt-6">
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-3">{c.trailTitle}</h3>
                                        <div className="grid grid-cols-2 gap-4 text-sm">
                                            {c.trailStats.map((stat, i) => (
                                                <div key={i}>
                                                    <span className="text-gray-400">{stat.label}</span>
                                                    <span className={`${TRAIL_STAT_CLASSES[i]} font-bold ml-2`}>{stat.value}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <p className="mt-4 text-gray-300">
                                            {c.trailDesc}
                                        </p>
                                    </div>

                                    <div className="mt-6">
                                        <h3 className="text-xl font-cinematic font-bold text-white mb-4">{c.bestTimeTitle}</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {c.bestTimes.map((item, i) => (
                                                <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-xl">
                                                    <h4 className="text-saffron font-bold mb-2">{BEST_TIME_ICONS[i]}{item.title}</h4>
                                                    <p className="text-sm text-gray-400">{item.desc}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="mt-6 bg-white/5 border border-white/10 p-6 rounded-xl">
                                        <h3 className="text-xl font-cinematic font-bold text-white mb-4">🎒 {c.essentialsTitle}</h3>
                                        <div className="grid grid-cols-2 gap-3 text-sm">
                                            {c.essentials.map((item, i) => (
                                                <div key={i} className="flex items-center gap-2 text-gray-300">
                                                    <span className="text-saffron">✓</span> {item}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* Key Landmarks Section */}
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
                                            mustSee={LANDMARK_MUST_SEE[i]}
                                            mustSeeLabel={c.mustSeeBadge}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Food & Culture Section */}
                        {activeTab === 'food' && (
                            <section className="animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-8 pb-2 border-b border-white/10">
                                    <FaUtensils className="text-saffron" />
                                    {c.foodTitle}
                                </h2>
                                <div className="space-y-8">
                                    {/* Must-Try Section */}
                                    <div>
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.mustTryTitle}</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {c.dishes.map((item, i) => (
                                                <FoodCard
                                                    key={i}
                                                    name={item.name}
                                                    type={DISH_TYPES[i]}
                                                    typeLabel={item.typeLabel}
                                                    price={item.price}
                                                    desc={item.desc}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Nearby Restaurants */}
                                    <div>
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.restaurantsTitle}</h3>
                                        <div className="space-y-3">
                                            {c.restaurants.map((item, i) => (
                                                <RestaurantCard
                                                    key={i}
                                                    name={item.name}
                                                    location={item.location}
                                                    type={item.type}
                                                    price={item.price}
                                                    specialityLabel={c.specialityLabel}
                                                    speciality={item.speciality}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    {/* Budget Estimate */}
                                    <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                                        <h3 className="text-xl font-cinematic font-bold text-white mb-4">💰 {c.budgetTitle}</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            {c.budget.map((item, i) => (
                                                <BudgetItem
                                                    key={i}
                                                    label={item.label}
                                                    value={item.value}
                                                    highlight={BUDGET_HIGHLIGHT[i]}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}

                        {/* Safety Alerts */}
                        <section className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6">
                            <h3 className="flex items-center gap-3 text-xl font-cinematic font-bold text-red-400 mb-4">
                                <FaExclamationTriangle />
                                {c.safetyTitle}
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {c.safetyAlerts.map((alert, i) => (
                                    <div key={i} className="flex items-start gap-3">
                                        <span className="text-red-400 mt-1">⚠️</span>
                                        <div>
                                            <p className="text-white font-medium">{alert.title}</p>
                                            <p className="text-sm text-gray-400">{alert.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-4 pt-4 border-t border-red-500/20 flex flex-wrap gap-4 text-sm">
                                <span className="text-gray-300"><strong className="text-white">{c.policeLabel}</strong> {c.policeValue}</span>
                                <span className="text-gray-300"><strong className="text-white">{c.medicalLabel}</strong> {c.medicalValue}</span>
                            </div>
                        </section>

                        {/* Visitor Reviews */}
                        <section>
                            <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                <FaStar className="text-saffron" />
                                {c.reviewsTitle}
                            </h2>
                            <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                                <p className="italic text-xl text-gray-200 text-center mb-6">
                                    {c.reviewsQuote}
                                </p>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h4 className="text-saffron font-bold text-sm uppercase tracking-wider mb-3">{c.positivesTitle}</h4>
                                        <ul className="space-y-2">
                                            {c.positives.map((item, i) => (
                                                <li key={i} className="flex items-center gap-2 text-gray-300">
                                                    <span className="text-green-400">✓</span> {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <h4 className="text-saffron font-bold text-sm uppercase tracking-wider mb-3">{c.proTipsTitle}</h4>
                                        <ul className="space-y-2">
                                            {c.proTips.map((item, i) => (
                                                <li key={i} className="flex items-center gap-2 text-gray-300">
                                                    <span className="text-saffron">→</span> {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-center gap-2">
                                    <span className="text-saffron text-lg">★★★★☆</span>
                                    <span className="text-white font-bold">4.6</span>
                                    <span className="text-gray-400 text-sm">{c.ratingCount}</span>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* RIGHT COLUMN: Sticky Sidebar (Glassmorphism) */}
                    <div className="lg:w-1/3">
                        <div className="sticky top-28 space-y-6">
                            {/* Visiting Information Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 shadow-[0_0_30px_rgba(255,153,51,0.15)] rounded-2xl p-8 relative overflow-hidden">
                                {/* Saffron Glow Effect */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-saffron to-transparent opacity-70"></div>

                                <h3 className="text-2xl font-cinematic font-bold text-white mb-6 flex items-center gap-2">
                                    <FaMapMarkerAlt className="text-saffron" />
                                    {t('fortDetails.visitingInfo')}
                                </h3>

                                <ul className="space-y-6">
                                    <InfoItem
                                        icon={FaClock}
                                        label={t('fortDetails.timings')}
                                        value={c.timingsValue}
                                    />
                                    <InfoItem
                                        icon={FaRupeeSign}
                                        label={t('fortDetails.entryFee')}
                                        value={c.entryFeeValue}
                                    />
                                    <InfoItem
                                        icon={FaCalendarAlt}
                                        label={t('fortDetails.bestTime')}
                                        value={c.bestTimeValue}
                                    />
                                    <InfoItem
                                        icon={FaMountain}
                                        label={c.trekInfoLabel}
                                        value={c.trekInfoValue}
                                    />
                                </ul>

                                <button
                                    onClick={() => setShowMap(true)}
                                    className="w-full mt-8 py-4 bg-saffron text-royal-black font-bold rounded-xl hover:bg-white transition-all duration-300 shadow-lg shadow-saffron/20"
                                >
                                    {t('fortDetails.getDirections')}
                                </button>
                            </div>
                              <a className="block py-3 text-saffron underline" href={`/sentinel?fort=${encodeURIComponent("lohagad")}`}>{t('fortDetails.assessRisk')}</a>
                            <LiveWeather fortName="Lohagad" district="Pune" />
                            {/* Quick Facts Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4">{c.quickFactsTitle}</h4>
                                <div className="space-y-3 text-sm">
                                    {c.quickFacts.map((item, i) => (
                                        <FactItem key={i} label={item.label} value={item.value} />
                                    ))}
                                </div>
                            </div>

                            {/* Facilities Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4">{c.facilitiesTitle}</h4>
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    {c.facilities.map((item, i) => (
                                        <FacilityBadge
                                            key={i}
                                            label={item.label}
                                            available={FACILITY_AVAILABLE[i]}
                                            detail={item.detail}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* How to Reach Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-purple-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4">{c.howToReachTitle}</h4>
                                <div className="space-y-4 text-sm">
                                    {c.reachOptions.map((item, i) => (
                                        <div key={i} className="flex items-start gap-3">
                                            <span className="text-saffron text-lg">{REACH_ICONS[i]}</span>
                                            <div>
                                                <p className="text-white font-bold">{item.title}</p>
                                                <p className="text-gray-400">{item.desc}</p>
                                            </div>
                                        </div>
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
                        _id: 'lohagad',
                        name: 'Lohagad Fort',
                        location: { district: 'Pune', coordinates: { lat: 18.7100, lng: 73.4880 } },
                    }}
                />
            </div>
        </div>
    );
};

// --- Mini Components for this page ---

// Timeline Item
const TimelineItem = ({ year, title, desc }) => (
    <div className="relative pl-8 pb-2">
        <div className="absolute left-0 top-1 w-4 h-4 rounded-full bg-saffron/20 border-2 border-saffron"></div>
        <div className="absolute left-[7px] top-5 w-0.5 h-full bg-saffron/10"></div>
        <span className="text-saffron font-bold text-sm uppercase tracking-wider">{year}</span>
        <h4 className="text-lg font-bold text-white mt-1">{title}</h4>
        <p className="text-gray-400 mt-1">{desc}</p>
    </div>
);

// Glass Card for Attractions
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

// Food Card
const FoodCard = ({ name, type, typeLabel, price, desc }) => (
    <div className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/10 transition-all duration-300">
        <div className="flex items-center justify-between mb-2">
            <h4 className="text-lg font-bold text-white">{name}</h4>
            <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                type === 'Veg' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
            }`}>{typeLabel}</span>
        </div>
        <p className="text-sm text-gray-400 mb-2">{desc}</p>
        <p className="text-saffron font-bold text-sm">{price}</p>
    </div>
);

// Restaurant Card
const RestaurantCard = ({ name, location, type, price, specialityLabel, speciality }) => (
    <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-4 hover:bg-white/10 transition-all">
        <div className="bg-saffron/10 p-3 rounded-lg text-saffron shrink-0">
            <FaUtensils size={18} />
        </div>
        <div className="flex-1">
            <h4 className="font-bold text-white">{name}</h4>
            <p className="text-xs text-gray-400">{location} • {type} • {price}</p>
            <p className="text-xs text-saffron mt-1">{specialityLabel} {speciality}</p>
        </div>
    </div>
);

// Budget Item
const BudgetItem = ({ label, value, highlight }) => (
    <div className={`text-center p-3 rounded-lg ${highlight ? 'bg-saffron/20 border border-saffron/30' : 'bg-white/5'}`}>
        <p className="text-xs text-gray-400 uppercase tracking-wider">{label}</p>
        <p className={`font-bold mt-1 ${highlight ? 'text-saffron text-lg' : 'text-white'}`}>{value}</p>
    </div>
);

// Sidebar Info Item
const InfoItem = ({ icon: Icon, label, value }) => (
    <li className="flex items-start gap-4">
        <div className="bg-saffron/10 p-3 rounded-lg text-saffron shrink-0">
            <Icon size={20} />
        </div>
        <div>
            <span className="block text-sm text-saffron font-bold uppercase tracking-wider mb-1">{label}</span>
            <span className="text-white font-medium leading-snug block">{value}</span>
        </div>
    </li>
);

// Quick Fact Item
const FactItem = ({ label, value }) => (
    <div className="flex justify-between items-center py-1 border-b border-white/5">
        <span className="text-gray-400">{label}</span>
        <span className="text-white font-medium text-right">{value}</span>
    </div>
);

// Facility Badge
const FacilityBadge = ({ label, available, detail }) => (
    <div className={`p-2 rounded-lg text-center ${available ? 'bg-green-500/10 border border-green-500/20' : 'bg-red-500/10 border border-red-500/20'}`}>
        <span className={`text-xs font-bold ${available ? 'text-green-400' : 'text-red-400'}`}>
            {available ? '✓' : '✗'} {label}
        </span>
        <p className="text-[10px] text-gray-400 mt-0.5">{detail}</p>
    </div>
);

export default LohagadDetail;
