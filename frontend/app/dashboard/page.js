'use client';

import { Search, Camera, MessageCircle, BarChart3, CloudSun, BookOpen, TrendingUp, Users } from 'lucide-react';
import { motion } from 'framer-motion';

export default function DashboardPage() {
  const stats = [
    { icon: Search, label: 'Searches Today', value: '1,234', change: '+12%', color: 'bg-blue-500' },
    { icon: Camera, label: 'Images Analyzed', value: '567', change: '+8%', color: 'bg-green-500' },
    { icon: MessageCircle, label: 'Chat Sessions', value: '89', change: '+15%', color: 'bg-purple-500' },
    { icon: Users, label: 'Active Users', value: '2,345', change: '+22%', color: 'bg-orange-500' },
  ];

  const quickActions = [
    { icon: Search, title: 'AI Search', desc: 'Ask any farming question', href: '/search' },
    { icon: Camera, title: 'Upload Image', desc: 'Analyze crop photos', href: '/upload' },
    { icon: MessageCircle, title: 'Farmer Assistant', desc: 'Chat with AI', href: '/chat' },
    { icon: BarChart3, title: 'Market Prices', desc: 'Track crop prices', href: '/market' },
    { icon: CloudSun, title: 'Weather', desc: 'Get weather advice', href: '/weather' },
    { icon: BookOpen, title: 'Knowledge Base', desc: 'Browse articles', href: '/knowledge' },
  ];

  const recentActivity = [
    { action: 'Searched for "maize leaf yellowing"', time: '2 hours ago' },
    { action: 'Uploaded and analyzed crop image', time: '5 hours ago' },
    { action: 'Started chat session about tomatoes', time: '1 day ago' },
    { action: 'Viewed market prices for beans', time: '2 days ago' },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-200 mb-2">
          📊 Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Welcome back! Here&apos;s your farming overview.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="card"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} p-3 rounded-lg text-white`}>
                  <Icon size={24} />
                </div>
                <span className="text-green-600 text-sm font-medium flex items-center">
                  <TrendingUp size={14} className="mr-1" />
                  {stat.change}
                </span>
              </div>
              <div className="text-2xl font-bold text-gray-800 dark:text-gray-200">{stat.value}</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">{stat.label}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="card mb-8">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action, i) => {
            const Icon = action.icon;
            return (
              <a
                key={i}
                href={action.href}
                className="flex items-center space-x-3 p-4 rounded-lg border border-gray-200 dark:border-earth-600 hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/50 transition-colors"
              >
                <div className="p-2 bg-primary-100 dark:bg-primary-900 rounded-lg">
                  <Icon className="text-primary-600 dark:text-primary-400" size={20} />
                </div>
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-200">{action.title}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{action.desc}</p>
                </div>
              </a>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
          Recent Activity
        </h2>
        <div className="space-y-3">
          {recentActivity.map((activity, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-earth-700 last:border-0">
              <span className="text-gray-700 dark:text-gray-300">{activity.action}</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">{activity.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
