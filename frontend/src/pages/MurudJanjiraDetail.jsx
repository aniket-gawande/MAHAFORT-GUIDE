import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import DirectionsModal from '../components/DirectionsModal';
import LiveWeather from '../components/LiveWeather';
import TranslationStatusBanner from '../components/TranslationStatusBanner';
import useTranslatedContent from '../hooks/useTranslatedContent';
import { FaClock, FaRupeeSign, FaCalendarAlt, FaMapMarkerAlt, FaHistory, FaMonument, FaShip } from 'react-icons/fa';
import janjiraImage from '../assets/janjira.jpg';

const BASE_CONTENT = {
    heroTitle: 'MURUD JANJIRA FORT',
    heroSubtitle: 'The Unconquered Sea Fortress',
    intro: 'Murud Janjira is a magnificent sea fortress located on an island off the Arabian Sea coast near Murud, Maharashtra. Built by the Siddis in 1567 AD, this fort holds the unique distinction of being unconquered for over 330 years, resisting attacks from the Marathas, Mughals, Portuguese, Dutch, and British. Rising majestically from the sea, accessible only by boat, it stands as a testament to invincibility and strategic brilliance.',
    historyTitle: 'The Unconquered Legend',
    historyParagraphs: [
        'Initially a wooden structure built by local fishermen in the 15th century to ward off pirates, Malik Ambar, an Abyssinian regent, transformed it into an impregnable stone fortress in 1567 AD.',
        'The fort came under the control of the Siddi Dynasty and became their naval stronghold. Despite numerous attempts by powerful forces, the fort remained unconquered.',
    ],
    historyQuote: '"Even Chhatrapati Shivaji Maharaj, the legendary Maratha warrior king, could not capture Janjira despite multiple attempts. The Marathas, Mughals, Portuguese, Dutch, and British all tried and failed. The fort\'s strategic location, massive walls, 572 cannons, and brilliant defense made it invincible."',
    etymologyLead: 'The name "Janjira" is derived from the Arabic word "Jazeera", meaning island. The Siddis called it:',
    etymologySub: '(The Island Fortress)',
    historyClosing: 'This sea fort stands as a symbol of unconquerable spirit and remains one of the few forts in India that was never captured by enemy forces.',
    attractionsTitle: 'Key Attractions',
    attractions: [
        {
            title: 'Kalalbangdi Cannon',
            desc: 'Third largest cannon in India, weighing over 22 tons. One of three legendary giant cannons.',
        },
        {
            title: '26 Artillery Bastions',
            desc: 'Rounded bastions strategically positioned, once holding 572 cannons of native and European origin.',
        },
        {
            title: 'Sher Darwaza (Tiger Gate)',
            desc: 'Main entrance with tiger sculpture. Ingeniously concealed, visible only within 40 feet.',
        },
        {
            title: 'Freshwater Lakes',
            desc: 'Two remarkable freshwater lakes inside the fort, despite being surrounded by the Arabian Sea.',
        },
        {
            title: 'Siddi Nawab\'s Palace',
            desc: 'Remnants of the royal palace showcasing intricate Siddi architecture.',
        },
        {
            title: 'Ancient Mosque',
            desc: 'Historic mosque reflecting the Islamic heritage of the Siddi dynasty.',
        },
    ],
    accessLabel: 'Access',
    timingsValue: '7:00 AM to 6:30 PM (Boat: 7:00 AM - 4:30 PM)',
    entryFeeValue: 'No entry fee. Boat charges: ₹20-50 per person (return)',
    bestTimeValue: 'Winter (Oct-Feb) for pleasant weather and calm seas. Avoid heavy monsoon.',
    accessValue: 'Only by boat from Rajapuri Jetty. 15-20 min ride.',
};

const MurudJanjiraDetail = () => {
    const { t, i18n } = useTranslation();
    const [showMap, setShowMap] = useState(false);
    const tr = useTranslatedContent(
        'flagship:murud_janjira',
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
                    src={janjiraImage}
                    alt="Murud Janjira Fort - Unconquered Sea Fortress"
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

                        {/* History Section */}
                        <section className="relative border-l-2 border-saffron/30 pl-6">
                            <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-6">
                                <FaHistory className="text-saffron" />
                                {c.historyTitle}
                            </h2>
                            <div className="space-y-4 leading-relaxed">
                                {c.historyParagraphs.map((para, i) => (
                                    <p key={i}>{para}</p>
                                ))}
                                <p className="bg-white/5 p-6 rounded-xl border border-white/10 italic text-gray-200">
                                    {c.historyQuote}
                                </p>
                                <p>
                                    {c.etymologyLead}
                                    <span className="block mt-4 text-2xl font-cinematic font-bold text-saffron text-center">
                                        "जझीरा महरूब जझीरा"
                                    </span>
                                    <span className="block text-center text-sm opacity-70">{c.etymologySub}</span>
                                </p>
                                <p>{c.historyClosing}</p>
                            </div>
                        </section>

                        {/* Key Attractions Grid */}
                        <section>
                            <h2 className="flex items-center gap-3 text-3xl font-cinematic font-bold text-white mb-8 pb-2 border-b border-white/10">
                                <FaMonument className="text-saffron" />
                                {c.attractionsTitle}
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {c.attractions.map((item, i) => (
                                    <AttractionCard key={i} title={item.title} desc={item.desc} />
                                ))}
                            </div>
                        </section>
                    </div>

                    {/* RIGHT COLUMN: Sticky Sidebar (Glassmorphism) */}
                    <div className="lg:w-1/3">
                        <div className="sticky top-28">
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
                                        icon={FaShip}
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

                                <div className="mt-6">
                                    <a className="block py-3 text-saffron underline" href={`/sentinel?fort=${encodeURIComponent('murud-janjira')}`}>
                                        {t('fortDetails.assessRisk')}
                                    </a>
                                    <LiveWeather fortName="Murud Janjira" district="Raigad" />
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
                        _id: 'murud_janjira',
                        name: 'Murud Janjira Fort',
                        location: { district: 'Raigad', coordinates: { lat: 18.2900, lng: 72.9627 } },
                    }}
                />
            </div>
        </div>
    );
};

// --- Mini Components for this page ---

// Glass Card for Attractions
const AttractionCard = ({ title, desc }) => (
    <div className="bg-white/5 border border-white/10 p-5 rounded-xl hover:bg-white/10 hover:border-saffron/50 transition-all duration-300 group">
        <h4 className="text-lg font-bold text-white mb-2 group-hover:text-saffron transition-colors">{title}</h4>
        <p className="text-sm text-gray-400">{desc}</p>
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

export default MurudJanjiraDetail;
