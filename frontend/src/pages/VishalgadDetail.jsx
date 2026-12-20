import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import DirectionsModal from '../components/DirectionsModal';
import LiveWeather from '../components/LiveWeather';
import TranslationStatusBanner from '../components/TranslationStatusBanner';
import useTranslatedContent from '../hooks/useTranslatedContent';
import { FaClock, FaRupeeSign, FaCalendarAlt, FaMapMarkerAlt, FaHistory, FaMonument, FaMountain, FaShieldAlt, FaUtensils, FaExclamationTriangle, FaStar } from 'react-icons/fa';
import vishalgadImage from '../assets/vishalgad-hero.jpg';

const TAB_KEYS = ['history', 'battle', 'landmarks', 'food'];
const TAB_ICONS = {
    history: '⚔️ ',
    battle: '🛡️ ',
    landmarks: '🏛️ ',
    food: '🍽️ ',
};
const LANDMARK_META = [
    { mustSee: true },
    { mustSee: true },
    { mustSee: true },
    { mustSee: true },
    { mustSee: false },
    { mustSee: false },
];
const DISH_TYPES = ['Veg', 'Non-Veg'];
const RESTAURANT_TYPES = ['Veg', 'Non-Veg'];
const BUDGET_HIGHLIGHTS = [false, false, false, true];
const FACILITY_AVAILABILITY = [true, true, true, true, true, false];

const BASE_CONTENT = {
    heroAlt: 'Vishalgad Fort - The Grand Fort of Maratha Valor',
    heroTitle: 'VISHALGAD FORT',
    heroSubtitle: "Where Baji Prabhu's Valor Echoes Forever",
    intro: "Vishalgad Fort, historically known as Khelna Fort, is one of the most emotionally stirring fortresses in Maratha history. Perched majestically in the Sahyadri ranges of Kolhapur district, Maharashtra, this grand fort is forever immortalized by the legendary Battle of Pavan Khind — where the fearless Baji Prabhu Deshpande made the ultimate sacrifice to ensure Chhatrapati Shivaji Maharaj's safe passage to this very fortress. Standing at 900 meters above sea level amidst lush Western Ghats, Vishalgad is not just stone and mortar — it is a living monument to Maratha valor, loyalty, and the undying spirit of Swarajya.",
    tabs: {
        history: 'History',
        battle: 'Battle',
        landmarks: 'Landmarks',
        food: 'Food',
    },
    historyTitle: 'The Saga of Vishalgad',
    historyParagraphs: [
        'Vishalgad Fort, historically known as Khelna Fort, occupies a special and emotional place in the history of the Maratha Empire. Situated deep within the Sahyadri mountain ranges, the fort was valued for its strong natural defenses, dense forest cover, and difficult approach routes.',
        'Long before its association with the famous events of 1660, Vishalgad served as a strategically important military outpost that helped the Marathas control the southern regions of their kingdom. The fort was chosen as a safe refuge due to its defensive strength and loyal Maratha garrison.',
    ],
    timeline: [
        {
            year: 'Pre-1660',
            title: 'Strategic Outpost',
            desc: 'Vishalgad served as a key military outpost controlling southern Maratha territories, valued for its impregnable natural defenses.',
        },
        {
            year: '1660',
            title: 'The Great Escape from Panhala',
            desc: 'Shivaji Maharaj executed a daring midnight escape from the siege of Panhala Fort by Adil Shahi forces, heading towards Vishalgad.',
        },
        {
            year: '1660',
            title: 'Battle of Pavan Khind',
            desc: "Baji Prabhu Deshpande's legendary last stand at Ghodkhind to protect Shivaji Maharaj's escape route. The pass was renamed Pavan Khind (Sacred Pass).",
        },
        {
            year: 'Post-1660',
            title: 'Fortification & Legacy',
            desc: 'The fort was strengthened with additional bastions, water storage, and living quarters. It functioned as a refuge, supply base, and strategic defense post.',
        },
    ],
    historySignificanceLabel: 'Historical Significance:',
    historySignificanceText: "Vishalgad's location amidst rugged terrain and thick forests made it extremely difficult for large enemy armies to approach or lay siege. The fort demonstrates the Marathas' mastery of terrain-based warfare, where geography itself became a powerful weapon.",
    historyClosing: 'Culturally and emotionally, Vishalgad is regarded as a sacred site of sacrifice and patriotism. It stands as a living memorial to the ideals of duty, courage, and devotion to the motherland.',
    battleTitle: 'The Battle of Pavan Khind (1660)',
    battleParagraphs: [
        "The fort achieved immortal fame during one of the most dramatic episodes in Indian history — Chhatrapati Shivaji Maharaj's daring escape from the siege of Panhala Fort by the Adil Shahi forces of Bijapur.",
        'After being surrounded for several months, Shivaji Maharaj executed a carefully planned night escape towards Vishalgad, which had been chosen as the safe destination due to its defensive strength and loyal Maratha garrison. The journey was extremely dangerous, as the Bijapuri army pursued Shivaji Maharaj relentlessly.',
    ],
    battleQuote: '"At a narrow mountain pass known as Ghodkhind, a small contingent of Maratha warriors led by Baji Prabhu Deshpande made a legendary last stand to block the enemy\'s advance. Despite being vastly outnumbered and exhausted, Baji Prabhu and his men fought with unmatched courage and determination, holding the pass until Shivaji Maharaj safely reached Vishalgad."',
    battleSacrificeTitle: 'The Sacred Sacrifice',
    battleSacrificeParagraphs: [
        "Upon hearing the cannon fire from Vishalgad signaling Shivaji Maharaj's safe arrival, Baji Prabhu — mortally wounded and fighting with swords in both hands — continued battling until his last breath. His sacrifice ensured the survival of Swarajya.",
        'This act of unparalleled bravery led to Ghodkhind being renamed Pavan Khind — meaning "Sacred Pass" — honoring the valor of Baji Prabhu Deshpande and his 300 warriors who laid down their lives.',
    ],
    battlePassLabel: '— The Sacred Pass',
    battlePassSub: 'Where 300 warriors held an army of 10,000 — for the dream of Swarajya',
    landmarksTitle: 'Key Landmarks',
    mustSeeBadge: 'Must See',
    landmarks: [
        {
            title: 'Teen Darwaza (Main Gate)',
            desc: 'The majestic primary entrance gate of Vishalgad Fort — the historic access point used during Maratha rule with impressive stone architecture.',
        },
        {
            title: 'Amruteshwar Temple',
            desc: 'Ancient Shiva temple located inside the fort. An important religious center for fort inhabitants and visitors seeking spiritual solace.',
        },
        {
            title: 'Viewpoint over Pavan Khind',
            desc: "Breathtaking scenic viewpoint overlooking the historic Pavan Khind pass — associated with Baji Prabhu Deshpande's immortal sacrifice.",
        },
        {
            title: 'Ruins of Fortifications',
            desc: 'Massive stone walls and bastions that once protected the fort from enemy attacks. These ruins speak volumes of Maratha engineering prowess.',
        },
        {
            title: "Sati's Vrindavan",
            desc: 'Stone memorials commemorating historical events and individuals, reflecting the social practices of the medieval era.',
        },
        {
            title: 'Water Cisterns',
            desc: "Ancient water storage systems built to sustain the fort's garrison during long sieges — a testament to Maratha foresight and planning.",
        },
    ],
    foodTitle: 'Food & Local Flavors',
    mustTryTitle: 'Must-Try Dishes',
    dietLabels: {
        veg: 'Veg',
        nonVeg: 'Non-Veg',
    },
    dishes: [
        {
            name: 'Pithla Bhakri',
            price: '₹120-200',
            desc: 'Traditional Maharashtrian meal — spiced gram flour curry served with jowar bhakri. A rustic Sahyadri delicacy.',
        },
        {
            name: 'Kolhapuri Mutton',
            price: '₹300-450',
            desc: 'Fiery Kolhapuri-style mutton curry — famous for its bold spice mix and rich flavors. An absolute must-try!',
        },
    ],
    nearbyRestaurantsTitle: 'Nearby Restaurants',
    specialityLabel: 'Speciality',
    restaurants: [
        {
            name: 'Hotel Annapurna',
            location: 'Gajapur Village',
            price: '₹120-250/person',
            speciality: 'Simple Maharashtrian meals',
        },
        {
            name: 'Kolhapuri Khanaval',
            location: 'Kolhapur City',
            price: '₹250-450/person',
            speciality: 'Kolhapuri thali & mutton curry',
        },
    ],
    budgetTitle: 'Budget Estimate (Per Person)',
    budgetItems: [
        { label: 'Transport', value: '₹300-600' },
        { label: 'Entry', value: 'Free' },
        { label: 'Food', value: '₹150-300' },
        { label: 'Total', value: '₹600-1000' },
    ],
    safetyTitle: 'Safety Alerts',
    safetyAlerts: [
        {
            title: 'Strong winds & fog during monsoon',
            detail: 'Season: Monsoon (July-September)',
        },
        {
            title: 'Slippery paths during rains',
            detail: 'Season: Monsoon — wear proper footwear',
        },
    ],
    policeLabel: 'Police:',
    policeValue: 'Shahuwadi PS — 112',
    medicalLabel: 'Medical:',
    medicalValue: 'PHC Gajapur — 108',
    reviewsTitle: 'What Visitors Say',
    reviewsQuote: '"Vishalgad stands as a silent witness to Maratha valor and sacrifice."',
    positivesTitle: 'Top Positives',
    positives: [
        'Historic link to Battle of Pavan Khind',
        'Easy accessibility',
        'Beautiful monsoon scenery',
        'Spiritual atmosphere',
    ],
    tipsTitle: 'Pro Tips',
    tips: [
        'Visit Pavan Khind nearby',
        'Carry rain protection in monsoon',
        'Respect memorial sites',
        'Start early for better views',
    ],
    reviewsCountLabel: '(9,500+ reviews)',
    timingsValue: '6:00 AM to 6:00 PM daily. Best visited during morning or evening.',
    entryFeeValue: 'No entry fee. Free for all visitors.',
    bestTimeValue: 'Monsoon (Jul-Sep) for lush greenery. Winter (Oct-Feb) for pleasant climate.',
    accessLabel: 'Access & Trek',
    accessValue: 'Motorable road from Gajapur village. Easy 10-15 min walk after parking.',
    quickFactsTitle: 'Quick Facts',
    quickFacts: [
        { label: 'Also Known As', value: 'Khelna Fort' },
        { label: 'District', value: 'Kolhapur' },
        { label: 'Nearest City', value: 'Kolhapur (76 km)' },
        { label: 'Elevation', value: '900m above sea level' },
        { label: 'Time Required', value: '2-3 hours' },
        { label: 'Famous Battle', value: 'Pavan Khind (1660)' },
        { label: 'Crowd Level', value: 'Low (weekday) / Moderate (weekend)' },
        { label: 'Elderly Friendly', value: 'Yes' },
        { label: 'Kids Appropriate', value: 'Yes' },
    ],
    facilitiesTitle: 'Facilities',
    facilities: [
        { label: 'Parking', detail: '₹20-30' },
        { label: 'Washrooms', detail: 'Basic' },
        { label: 'Drinking Water', detail: 'Temple area' },
        { label: 'Guides', detail: '₹150-300' },
        { label: 'Mobile Network', detail: 'Jio, Airtel' },
        { label: 'First Aid', detail: 'PHC Gajapur' },
    ],
};

const VishalgadDetail = () => {
    const { t, i18n } = useTranslation();
    const [showMap, setShowMap] = useState(false);
    const [activeTab, setActiveTab] = useState('history');
    const tr = useTranslatedContent(
        'flagship:vishalgad',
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
                    src={vishalgadImage}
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
                            {TAB_KEYS.map((tab) => (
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
                                        {c.historySignificanceText}
                                    </p>
                                    <p>{c.historyClosing}</p>
                                </div>
                            </section>
                        )}

                        {/* Battle of Pavan Khind Section */}
                        {activeTab === 'battle' && (
                            <section className="relative border-l-2 border-saffron/30 pl-6 animate-fade-in">
                                <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                    <FaShieldAlt className="text-saffron" />
                                    {c.battleTitle}
                                </h2>
                                <div className="space-y-4 leading-relaxed">
                                    {c.battleParagraphs.map((para, i) => (
                                        <p key={i}>{para}</p>
                                    ))}

                                    <p className="bg-white/5 p-6 rounded-xl border border-white/10 italic text-gray-200">
                                        {c.battleQuote}
                                    </p>

                                    <div className="bg-gradient-to-r from-saffron/10 to-transparent p-6 rounded-xl border-l-4 border-saffron mt-6">
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-3">{c.battleSacrificeTitle}</h3>
                                        {c.battleSacrificeParagraphs.map((para, i) => (
                                            <p key={i} className={i > 0 ? 'mt-3' : undefined}>
                                                {para}
                                            </p>
                                        ))}
                                    </div>

                                    <p className="text-center mt-8">
                                        <span className="text-2xl font-cinematic font-bold text-saffron">
                                            "पवन खिंड" {c.battlePassLabel}
                                        </span>
                                        <span className="block text-sm opacity-70 mt-1">
                                            {c.battlePassSub}
                                        </span>
                                    </p>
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
                                            mustSee={LANDMARK_META[i]?.mustSee}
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
                                            {c.dishes.map((dish, i) => {
                                                const dietType = DISH_TYPES[i];
                                                return (
                                                    <FoodCard
                                                        key={i}
                                                        name={dish.name}
                                                        type={dietType}
                                                        typeLabel={dietType === 'Veg' ? c.dietLabels.veg : c.dietLabels.nonVeg}
                                                        price={dish.price}
                                                        desc={dish.desc}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Nearby Restaurants */}
                                    <div>
                                        <h3 className="text-xl font-cinematic font-bold text-saffron mb-4">{c.nearbyRestaurantsTitle}</h3>
                                        <div className="space-y-3">
                                            {c.restaurants.map((rest, i) => {
                                                const dietType = RESTAURANT_TYPES[i];
                                                return (
                                                    <RestaurantCard
                                                        key={i}
                                                        name={rest.name}
                                                        location={rest.location}
                                                        typeLabel={dietType === 'Veg' ? c.dietLabels.veg : c.dietLabels.nonVeg}
                                                        price={rest.price}
                                                        speciality={rest.speciality}
                                                        specialityLabel={c.specialityLabel}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Budget Estimate */}
                                    <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                                        <h3 className="text-xl font-cinematic font-bold text-white mb-4">💰 {c.budgetTitle}</h3>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                            {c.budgetItems.map((item, i) => (
                                                <BudgetItem
                                                    key={i}
                                                    label={item.label}
                                                    value={item.value}
                                                    highlight={BUDGET_HIGHLIGHTS[i]}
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
                                            <p className="text-sm text-gray-400">{alert.detail}</p>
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
                                        <h4 className="text-saffron font-bold text-sm uppercase tracking-wider mb-3">{c.tipsTitle}</h4>
                                        <ul className="space-y-2">
                                            {c.tips.map((item, i) => (
                                                <li key={i} className="flex items-center gap-2 text-gray-300">
                                                    <span className="text-saffron">→</span> {item}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                                <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-center gap-2">
                                    <span className="text-saffron text-lg">★★★★☆</span>
                                    <span className="text-white font-bold">4.5</span>
                                    <span className="text-gray-400 text-sm">{c.reviewsCountLabel}</span>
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
                                        label={c.accessLabel}
                                        value={c.accessValue}
                                    />
                                </ul>

                                <button
                                    onClick={() => setShowMap(true)}
                                    className="w-full mt-8 py-4 bg-saffron text-royal-black font-bold rounded-xl hover:bg-white transition-all duration-300 shadow-lg shadow-saffron/20"
                                >
                                    {t('fortDetails.getDirections')}
                                </button>
                            </div>
                            <a className="block py-3 text-saffron underline" href={`/sentinel?fort=${encodeURIComponent('vishalgad')}`}>
                                {t('fortDetails.assessRisk')}
                            </a>
                            <LiveWeather fortName="Vishalgad" district="Kolhapur" />
                            {/* Quick Facts Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4">{c.quickFactsTitle}</h4>
                                <div className="space-y-3 text-sm">
                                    {c.quickFacts.map((fact, i) => (
                                        <FactItem key={i} label={fact.label} value={fact.value} />
                                    ))}
                                </div>
                            </div>

                            {/* Facilities Card */}
                            <div className="bg-royal-gray/60 backdrop-blur-xl border border-white/10 rounded-2xl p-6 relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-50"></div>
                                <h4 className="text-lg font-cinematic font-bold text-white mb-4">{c.facilitiesTitle}</h4>
                                <div className="grid grid-cols-2 gap-3 text-sm">
                                    {c.facilities.map((facility, i) => (
                                        <FacilityBadge
                                            key={i}
                                            label={facility.label}
                                            available={FACILITY_AVAILABILITY[i]}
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
                        _id: 'vishalgad',
                        name: 'Vishalgad Fort',
                        location: { district: 'Kolhapur', coordinates: { lat: 16.9583, lng: 73.7486 } },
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
const RestaurantCard = ({ name, location, typeLabel, price, speciality, specialityLabel }) => (
    <div className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-center gap-4 hover:bg-white/10 transition-all">
        <div className="bg-saffron/10 p-3 rounded-lg text-saffron shrink-0">
            <FaUtensils size={18} />
        </div>
        <div className="flex-1">
            <h4 className="font-bold text-white">{name}</h4>
            <p className="text-xs text-gray-400">{location} • {typeLabel} • {price}</p>
            <p className="text-xs text-saffron mt-1">{specialityLabel}: {speciality}</p>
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

export default VishalgadDetail;
