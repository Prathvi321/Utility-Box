import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CloudSun, Search, Loader2, AlertCircle, Wind, Droplets, Thermometer, MapPin } from 'lucide-react';

const WEATHER_LABELS = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
    61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 71: 'Light snow', 73: 'Snow',
    80: 'Rain showers', 95: 'Thunderstorm'
};

export default function WeatherForecast() {
    const [searchParams] = useSearchParams();
    const initialQuery = searchParams.get('city') || 'New Delhi';
    const [city, setCity] = useState(initialQuery);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [place, setPlace] = useState(null);
    const [postalInfo, setPostalInfo] = useState(null);
    const [weather, setWeather] = useState(null);

    const fetchWeather = async (e, overrideQuery) => {
        if (e) e.preventDefault();
        const q = (overrideQuery !== undefined ? overrideQuery : city).trim();
        if (!q) return;

        setLoading(true);
        setError('');
        setPostalInfo(null);
        try {
            let searchCity = q;
            let pinMeta = null;

            // If 6-digit Indian PIN code, resolve District & State via Postal PIN Code API first
            if (/^\d{6}$/.test(q)) {
                const pinRes = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(q)}`);
                if (pinRes.ok) {
                    const pinJson = await pinRes.json();
                    const entry = Array.isArray(pinJson) ? pinJson[0] : pinJson;
                    if (entry?.Status === 'Success' && Array.isArray(entry.PostOffice) && entry.PostOffice.length > 0) {
                        const po = entry.PostOffice[0];
                        pinMeta = {
                            pincode: q,
                            postOfficeCount: entry.PostOffice.length,
                            name: po.Name,
                            district: po.District,
                            state: po.State,
                            region: po.Region,
                            division: po.Division
                        };
                        searchCity = po.District || po.Name;
                    } else {
                        throw new Error(`PIN code "${q}" not found.`);
                    }
                }
            }

            const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchCity)}&count=1&language=en&format=json`);
            if (!geoRes.ok) throw new Error('Geocoding request failed.');
            const geoJson = await geoRes.json();
            const loc = geoJson?.results?.[0];
            if (!loc) throw new Error(`Location "${searchCity}" not found.`);

            const wxRes = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`
            );
            if (!wxRes.ok) throw new Error('Weather forecast request failed.');
            const wxJson = await wxRes.json();

            setPostalInfo(pinMeta);
            setPlace(loc);
            setWeather(wxJson);
        } catch (err) {
            setError(err?.message || 'Failed to fetch weather.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (searchParams.get('city')) {
            fetchWeather(null, searchParams.get('city'));
        }
    }, []);

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <div className="compact-service-header">
                <div className="header-icon bg-sage-100 text-sage-600 border border-sage-200">
                    <CloudSun size={22} />
                </div>
                <div className="min-w-0">
                    <h1>Weather &amp; Geocoding</h1>
                    <p>Live weather, coordinates, and 7-day forecast for any city or 6-digit Indian PIN code</p>
                </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto services-scrollbar space-y-4 pr-1">
                <form onSubmit={fetchWeather} className="bg-white/80 border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-2.5 shadow-sm">
                    <div className="relative flex-1">
                        <Search size={15} className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="Enter city name (e.g. London, Mumbai) or 6-digit PIN code (e.g. 110001)..."
                            className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-stone-200 text-sm font-medium focus:outline-none focus:border-sage-500"
                        />
                    </div>
                    <button type="submit" disabled={loading} className="px-5 py-2 bg-sage-900 hover:bg-sage-800 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50">
                        {loading && <Loader2 size={15} className="animate-spin" />}
                        <span>Get Forecast</span>
                    </button>
                </form>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} /> <span>{error}</span>
                    </div>
                )}

                {postalInfo && (
                    <div className="bg-sage-50 border border-sage-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2.5">
                            <MapPin size={16} className="text-sage-700 shrink-0" />
                            <div>
                                <span className="font-bold text-sage-900">PIN {postalInfo.pincode}: {postalInfo.name}</span>
                                <span className="text-stone-600 ml-2">({postalInfo.district}, {postalInfo.state} • {postalInfo.postOfficeCount} Post Office{postalInfo.postOfficeCount !== 1 ? 's' : ''})</span>
                            </div>
                        </div>
                        <span className="font-mono text-sage-700 font-bold">Region: {postalInfo.region}</span>
                    </div>
                )}

                {place && weather?.current && (
                    <div className="space-y-4">
                        <div className="bg-white border border-stone-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold text-stone-900">{place.name}, {place.country}</h2>
                                <p className="text-xs text-stone-500 mt-0.5 font-mono">
                                    Lat {place.latitude.toFixed(2)}, Lon {place.longitude.toFixed(2)} • {weather.timezone}
                                </p>
                                <p className="text-sm font-bold text-sage-700 mt-2">
                                    {WEATHER_LABELS[weather.current.weather_code] || 'Weather Code ' + weather.current.weather_code}
                                </p>
                            </div>
                            <div className="text-4xl font-black text-sage-900 font-mono">
                                {weather.current.temperature_2m}°C
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div className="bg-white border border-stone-200 rounded-2xl p-4">
                                <div className="text-xs text-stone-400 font-bold flex items-center gap-1"><Thermometer size={13} /> Feels Like</div>
                                <div className="text-lg font-bold text-stone-900 mt-1">{weather.current.apparent_temperature}°C</div>
                            </div>
                            <div className="bg-white border border-stone-200 rounded-2xl p-4">
                                <div className="text-xs text-stone-400 font-bold flex items-center gap-1"><Droplets size={13} /> Humidity</div>
                                <div className="text-lg font-bold text-stone-900 mt-1">{weather.current.relative_humidity_2m}%</div>
                            </div>
                            <div className="bg-white border border-stone-200 rounded-2xl p-4">
                                <div className="text-xs text-stone-400 font-bold flex items-center gap-1"><Wind size={13} /> Wind</div>
                                <div className="text-lg font-bold text-stone-900 mt-1">{weather.current.wind_speed_10m} km/h</div>
                            </div>
                        </div>

                        {weather.daily?.time && (
                            <div className="bg-white border border-stone-200 rounded-2xl p-4">
                                <h3 className="text-xs uppercase tracking-widest font-bold text-stone-400 mb-3">7-Day Forecast</h3>
                                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                                    {weather.daily.time.map((day, idx) => (
                                        <div key={day} className="p-2.5 bg-stone-50 border border-stone-200/70 rounded-xl text-center text-xs">
                                            <div className="font-bold text-stone-700">{new Date(day).toLocaleDateString(undefined, { weekday: 'short' })}</div>
                                            <div className="text-[10px] text-stone-400 mt-0.5 truncate">{WEATHER_LABELS[weather.daily.weather_code[idx]] || '—'}</div>
                                            <div className="font-mono font-bold text-sage-800 mt-1.5">
                                                {Math.round(weather.daily.temperature_2m_max[idx])}° / {Math.round(weather.daily.temperature_2m_min[idx])}°
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
