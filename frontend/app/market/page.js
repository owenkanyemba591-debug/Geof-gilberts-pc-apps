'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, Search } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../lib/api';

export default function MarketPage() {
  const [prices, setPrices] = useState([]);
  const [crop, setCrop] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPrices();
  }, []);

  const fetchPrices = async () => {
    try {
      const response = await api.get('/market');
      setPrices(response.data);
    } catch {
      setPrices([
        { crop_name: 'Maize', market_name: 'Nairobi CBD', price_per_unit: 35, unit: 'kg', currency: 'KES', trend: 'stable' },
        { crop_name: 'Maize', market_name: 'Mombasa', price_per_unit: 38, unit: 'kg', currency: 'KES', trend: 'up' },
        { crop_name: 'Tomatoes', market_name: 'Nairobi CBD', price_per_unit: 45, unit: 'kg', currency: 'KES', trend: 'up' },
        { crop_name: 'Tomatoes', market_name: 'Nakuru', price_per_unit: 40, unit: 'kg', currency: 'KES', trend: 'stable' },
        { crop_name: 'Wheat', market_name: 'Eldoret', price_per_unit: 30, unit: 'kg', currency: 'KES', trend: 'stable' },
        { crop_name: 'Rice', market_name: 'Nairobi CBD', price_per_unit: 120, unit: 'kg', currency: 'KES', trend: 'up' },
        { crop_name: 'Beans', market_name: 'Nairobi CBD', price_per_unit: 250, unit: 'kg', currency: 'KES', trend: 'stable' },
        { crop_name: 'Potatoes', market_name: 'Nakuru', price_per_unit: 25, unit: 'kg', currency: 'KES', trend: 'down' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const filteredPrices = crop
    ? prices.filter((p) => p.crop_name.toLowerCase().includes(crop.toLowerCase()))
    : prices;

  const chartData = filteredPrices.map((p) => ({
    name: `${p.crop_name} (${p.market_name})`,
    price: p.price_per_unit,
  }));

  const getTrendIcon = (trend) => {
    if (trend === 'up') return <TrendingUp className="text-green-600" size={18} />;
    if (trend === 'down') return <TrendingDown className="text-red-600" size={18} />;
    return <Minus className="text-gray-400" size={18} />;
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200 mb-2">
          📊 Market Prices Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Track crop prices across different markets
        </p>
      </div>

      {/* Search */}
      <div className="card mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
            placeholder="Search by crop name..."
            className="input-field pl-12"
          />
        </div>
      </div>

      {/* Price Chart */}
      {chartData.length > 0 && (
        <div className="card mb-6">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
            Price Overview
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="price" stroke="#16a34a" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Price Table */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
          Current Prices
        </h2>
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-earth-600">
                  <th className="text-left py-3 px-4 text-gray-600 dark:text-gray-400">Crop</th>
                  <th className="text-left py-3 px-4 text-gray-600 dark:text-gray-400">Market</th>
                  <th className="text-right py-3 px-4 text-gray-600 dark:text-gray-400">Price</th>
                  <th className="text-center py-3 px-4 text-gray-600 dark:text-gray-400">Trend</th>
                </tr>
              </thead>
              <tbody>
                {filteredPrices.map((price, i) => (
                  <tr key={i} className="border-b border-gray-100 dark:border-earth-700 hover:bg-gray-50 dark:hover:bg-earth-700/50">
                    <td className="py-3 px-4 font-medium text-gray-800 dark:text-gray-200">
                      {price.crop_name}
                    </td>
                    <td className="py-3 px-4 text-gray-600 dark:text-gray-400">
                      {price.market_name}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-gray-800 dark:text-gray-200">
                      {price.price_per_unit} {price.currency}/{price.unit}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {getTrendIcon(price.trend)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
