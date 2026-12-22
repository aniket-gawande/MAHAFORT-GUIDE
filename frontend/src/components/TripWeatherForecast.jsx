import React from 'react';
import { FaCloudSun, FaExclamationTriangle, FaThermometerHalf, FaWind, FaUmbrella, FaCalendarDay, FaCircle } from 'react-icons/fa';

import {weatherUrl,condition} from '../utils/fortWeather';
import {useSource} from '../sentinel/useSource';

const TripWeatherForecast = ({ fortName, district, date }) => {
    const url=date?weatherUrl({name:fortName,location:{district}},{forecast_days:16,hourly:'temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,precipitation_probability,precipitation,visibility'}):null;
    const source=useSource(url,1800000,true);
    const hourly=source?.data?.hourly;
    const day=(hourly?.time || []).flatMap((t,i)=>{
      if(t.slice(0,10)!==date || !Object.keys(hourly).filter(k=>k!=='time').every(k=>Number.isFinite(hourly[k][i])))return [];
      const hour=Number(t.slice(11,13));
      return [{dt:Date.parse(t+':00+05:30'),hour,timeStr:t.slice(11,16)+' IST',temp:hourly.temperature_2m[i],condition:condition(hourly.weather_code[i]),
        description:condition(hourly.weather_code[i]),rainVolume:hourly.precipitation[i],pop:hourly.precipitation_probability[i],speed:hourly.wind_speed_10m[i],
        humidity:hourly.relative_humidity_2m[i],visibility:(hourly.visibility[i]/1000).toFixed(1)}];
    });
    const hourlyForecasts=day.filter(h=>h.hour>=6 && h.hour<=18 && h.hour%3===0);
    const mid=day.find(h=>h.hour===12) || day[0];
    const dailySummary=mid && {...mid,wind:mid.speed,visibility:Number(mid.visibility)*1000,maxTemp:Math.max(...day.map(h=>h.temp)),pop:Math.max(...day.map(h=>h.pop))/100};
    const loading=!!url && navigator.onLine && !source;
    const error=loading || mid?null:!url?'Fort coordinates or date unavailable.':!navigator.onLine?'Offline. Check your saved trek pack.':'No forecast available for this date and fort.';
    const calculateSafetyScore = (f, hourly) => {
        if (!f) return { score: 0, title: "", text: "", styles: "", barColor: "" };
        let score = 100;
        let reasons = [];
        
        const condition = f.condition.toLowerCase();
        
        // 1. Rain Analysis
        if (f.pop > 0.3) {
            score -= Math.min((f.pop * 100) * 0.5, 40); // lose up to 40 pts for 80% rain
            reasons.push(`${Math.round(f.pop*100)}% chance of rain`);
        }
        
        // Check hourly for afternoon heavy rain
        const afternoonRain = hourly && hourly.some(h => {
             const hour = h.hour;
             return hour >= 12 && hour <= 17 && (h.rainVolume > 2 || h.pop > 50);
        });
        if (afternoonRain) {
             score -= 15;
             reasons.push("afternoon rain expected");
        }
        
        // 2. Wind Analysis
        if (f.wind > 20) {
            score -= (f.wind - 20);
            reasons.push("high winds");
        }
        
        // 3. Heat Analysis
        if (f.maxTemp > 34) {
            score -= (f.maxTemp - 34) * 3; // Lose 3 pts per degree over 34
            reasons.push("heat levels rising");
        } else if (f.maxTemp > 30) {
            score -= (f.maxTemp - 30) * 1;
        }

        // Clamp score
        score = Math.max(10, Math.round(score)); // Minimum score is 10

        let verdict;
        if (score >= 80) {
            verdict = {
                score,
                safe: true,
                title: "Lower weather indicators",
                text: `${f.description}, ${f.temp}°C, for the selected date.`,
                styles: "bg-[#eefadf] border-[#b0e27f] text-[#2c531d]",
                barColor: "text-green-500",
                dotColor: "text-green-600"
            };
        } else if (score >= 50) {
            verdict = {
                score,
                safe: true,
                title: "Proceed with caution",
                text: `Moderate risks: ${reasons.join(', ')}.`,
                styles: "bg-[#fff7e5] border-[#fcd58b] text-[#8e5229]",
                barColor: "text-yellow-500",
                dotColor: "text-orange-500"
            };
        } else {
             verdict = {
                score,
                safe: false,
                title: "Not Advised",
                text: `Dangerous conditions: ${reasons.join(', ')}.`,
                styles: "bg-[#fde7e7] border-[#faa7a7] text-[#922b2b]",
                barColor: "text-red-500",
                dotColor: "text-red-600"
            };
        }
        return verdict;
    };

    if (loading) {
        return (
            <div className="bg-[#1A1A1A] border border-white/5 rounded-2xl p-6 h-64 animate-pulse flex items-center justify-center min-w-[320px]">
                <div className="text-gray-400 font-cinematic animate-pulse text-xs tracking-widest text-center">Calibrating weather sensors...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-[#1A1A1A] border border-white/5 rounded-2xl p-6 w-full text-center">
                 <FaCalendarDay className="text-gray-600 text-3xl mb-2 mx-auto" />
                 <p className="text-gray-400 text-xs">{error}</p>
            </div>
        );
    }

    if (!dailySummary) return null;

    const verdict = calculateSafetyScore(dailySummary, hourlyForecasts);

    return (
        <div className="w-full font-body text-left">
            {/* HERO Safety Card */}
            <div className={`w-full rounded-2xl border px-5 py-4 flex items-center justify-between shadow-sm mb-4 transition-all duration-300 ${verdict.styles}`}>
                <div className="flex items-start gap-3">
                    <FaCircle className={`mt-1.5 text-[10px] ${verdict.dotColor}`} />
                    <div>
                        <h3 className="font-bold text-[17px] leading-tight mb-0.5">{verdict.title}</h3>
                        <p className="text-[12px] opacity-80 capitalize">{verdict.text}</p>
                    </div>
                </div>
                <div className="text-right">
                    <div className="text-[34px] font-black leading-none tracking-tight">
                        {verdict.score}<span className="text-[14px] font-bold opacity-60">/100</span>
                    </div>
                </div>
            </div>

            {/* HOURLY WRAPPER */}
            <div className="bg-[#1E1E1E] border border-white/5 rounded-2xl p-5 shadow-lg">
                <div className="flex justify-between items-center mb-5">
                    <h4 className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">Hourly Weather Forecast</h4>
                    <span className="text-gray-600 text-[9px]">Open-Meteo</span>
                </div>

                {/* Grid for hourly columns */}
                <div className="flex gap-2 sm:gap-3 mb-5 overflow-x-auto pb-2 custom-scrollbar">
                    {hourlyForecasts.map((hour, idx) => (
                        <div key={idx} className="bg-[#2A2A2A] rounded-xl p-3 flex-1 flex flex-col items-center min-w-[70px] border border-white/5 relative overflow-hidden group hover:bg-[#333] transition-colors">
                            <span className="text-gray-400 text-[10px] font-bold mb-2 break-keep whitespace-nowrap">{hour.timeStr}</span>
                            <FaCloudSun aria-label={hour.description} />
                            <span className="text-white font-bold text-sm mb-0.5">{hour.temp}°C</span>
                            <span className="text-gray-500 text-[9px] mb-3">{hour.rainVolume > 0 ? `${hour.rainVolume} mm` : `${hour.pop}%`}</span>
                            
                            {/* Rain Bar Container at bottom */}
                            <div className="absolute bottom-2 left-3 right-3 h-[3px] bg-white/10 rounded-full overflow-hidden">
                                {hour.pop > 0 && (
                                     <div 
                                         className={`h-full ${hour.pop > 50 ? 'bg-blue-500' : 'bg-blue-400'}`} 
                                         style={{ width: `${hour.pop}%` }}
                                     ></div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Bottom Stats Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-2 gap-3 mb-4">
                    <div className="bg-[#262626] rounded-xl p-3 flex flex-col border border-white/5">
                        <span className="text-gray-500 text-[10px] uppercase font-bold mb-1">Wind Speed</span>
                        <span className="text-white text-lg font-black">{Math.round(dailySummary.wind)} <span className="text-[10px] font-normal text-gray-400 normal-case">km/h</span></span>
                    </div>
                    <div className="bg-[#262626] rounded-xl p-3 flex flex-col border border-white/5">
                        <span className="text-gray-500 text-[10px] uppercase font-bold mb-1">Humidity</span>
                        <span className="text-white text-lg font-black">{dailySummary.humidity} <span className="text-[10px] font-normal text-gray-400 normal-case">%</span></span>
                    </div>
                </div>

                {/* Afternoon Rain Banner (If Applicable) */}
                {hourlyForecasts.some(h => (h.hour >= 12) && h.pop > 40) && (
                     <div className="w-full bg-[#3d2719] border border-[#a26033] rounded-lg p-3 text-[#fdbd93] text-xs font-bold flex items-center gap-2">
                         <FaUmbrella /> Afternoon rain is forecast. Review the hourly forecast and your return plan.
                     </div>
                )}
            </div>
        </div>
    );
};

export default TripWeatherForecast;
