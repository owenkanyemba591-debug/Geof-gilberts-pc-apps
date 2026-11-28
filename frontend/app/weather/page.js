'use client';

import { useState, useEffect } from 'react';
import { CloudSun, Thermometer, Droplets, Wind, MapPin, Search } from 'lucide-react';
import api from '../../lib/api';

export default function WeatherPage() {
  const [location, setLocation] = useState('Nairobi');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchWeather = async (loc) => {
    setLoading(true);
    try {
      const response = await api.get(`/weather?location=${encodeURIComponent(loc)}`);
      setWeather(response.data);
    } catch {
      setWeather({
        location: loc || 'Nairobi, Kenya',
        temperature: 24.5,
        humidity: 65,
        rainfall: 0,
        wind_speed: 12.3,
        condition: 'Partly cloudy',
        forecast: [
          { date: 'Today', temperature: 26, condition: 'Sunny', rainfall: 0 },
          { date: 'Tomorrow', temperature: 23, condition: 'Cloudy', rainfall: 20 },
          { date: 'Day 3', temperature: 22, condition: 'Light rain', rainfall: 60 },
          { date: 'Day 4', temperature: 25, condition: 'Partly cloudy', rainfall: 10 },
          { date: 'Day 5', temperature: 27, condition: 'Sunny', rainfall: 0 },
        ],
        farming_recommendation:
          'Current conditions are favorable for most farming activities. Monitor soil moisture levels and plan irrigation accordingly. Light rain expected in 2 days — good timing for planting.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(location);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchWeather(location);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200 mb-2">
          🌤️ Weather & Farming Advice
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Get weather data and farming recommendations for your location
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSubmit} className="card mb-6">
        <div className="flex space-x-2">
          <div className="relative flex-1">
            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Enter your location..."
              className="input-field pl-12"
            />
          </div>
          <button type="submit" className="btn-primary px-6">
            <Search size={20} />
          </button>
        </div>
      </form>

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      )}

      {weather && !loading && (
        <>
          {/* Current Weather */}
          <div className="card mb-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-2 mb-2">
                  <MapPin size={18} />
                  <span className="text-blue-100">{weather.location}</span>
                </div>
                <div className="text-5xl font-bold mb-2">{weather.temperature}°C</div>
                <div className="text-blue-100 text-lg capitalize">{weather.condition}</div>
              </div>
              <CloudSun size={80} className="opacity-80" />
            </div>

            <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-blue-400">
              <div className="text-center">
                <Thermometer className="mx-auto mb-1" size={24} />
                <p className="text-blue-100 text-sm">Temperature</p>
                <p className="font-semibold">{weather.temperature}°C</p>
              </div>
              <div className="text-center">
                <Droplets className="mx-auto mb-1" size={24} />
                <p className="text-blue-100 text-sm">Humidity</p>
                <p className="font-semibold">{weather.humidity}%</p>
              </div>
              <div className="text-center">
                <Wind className="mx-auto mb-1" size={24} />
                <p className="text-blue-100 text-sm">Wind</p>
                <p className="font-semibold">{weather.wind_speed} km/h</p>
              </div>
            </div>
          </div>

          {/* Forecast */}
          <div className="card mb-6">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
              5-Day Forecast
            </h2>
            <div className="grid grid-cols-5 gap-4">
              {weather.forecast.map((day, i) => (
                <div key={i} className="text-center p-3 bg-gray-50 dark:bg-earth-700 rounded-lg">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">{day.date}</p>
                  <p className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                    {day.temperature}°
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{day.condition}</p>
                  {day.rainfall > 0 && (
                    <p className="text-xs text-blue-500 mt-1">{day.rainfall}% rain</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Farming Recommendation */}
          <div className="card border-l-4 border-l-primary-500">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
              🌱 Farming Recommendation
            </h2>
            <p className="text-gray-700 dark:text-gray-300">{weather.farming_recommendation}</p>
          </div>
        </>
      )}
    </div>
  );
}
