import { useEffect, useState } from 'react';
import {
  Users, MessageSquare, Ticket, Megaphone,
  Clock, Star, TrendingUp, Activity,
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell,
} from 'recharts';
import StatsCard from '../../components/common/StatsCard';
import { analyticsApi, conversationApi } from '../../services/api';
import { formatNumber, formatRelativeTime, truncate } from '../../utils/format';
import StatusBadge from '../../components/common/StatusBadge';
import Avatar from '../../components/common/Avatar';
import ChannelIcon from '../../components/common/ChannelIcon';
import { Conversation, ChannelType } from '../../types';

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function Dashboard() {
  const [stats, setStats] = useState<Record<string, number>>({});
  const [trend, setTrend] = useState<{ date: string; conversations: number; tickets: number }[]>([]);
  const [recentConversations, setRecentConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [dashRes, convRes] = await Promise.all([
          analyticsApi.getDashboard().catch(() => ({ data: { data: {} } })),
          conversationApi.getAll(0, 5).catch(() => ({ data: { data: { content: [] } } })),
        ]);
        setStats(dashRes.data.data || {});
        setRecentConversations(convRes.data.data?.content || []);

        // Mock trend data for demo
        const days = Array.from({ length: 7 }, (_, i) => {
          const d = new Date();
          d.setDate(d.getDate() - (6 - i));
          return {
            date: d.toLocaleDateString('en', { weekday: 'short' }),
            conversations: Math.floor(Math.random() * 80 + 40),
            tickets: Math.floor(Math.random() * 30 + 10),
          };
        });
        setTrend(days);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const statusData = [
    { name: 'Open', value: stats.openConversations ?? 0 },
    { name: 'In Progress', value: stats.inProgressConversations ?? 0 },
    { name: 'Escalated', value: stats.escalatedTickets ?? 0 },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Welcome back — here's what's happening today
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard
          title="Total Customers"
          value={formatNumber(stats.totalCustomers ?? 0)}
          icon={<Users className="w-6 h-6 text-blue-600" />}
          iconBg="bg-blue-100"
          trend={undefined}
          subtitle="vs last month"
          loading={loading}
        />
        <StatsCard
          title="Open Conversations"
          value={formatNumber(stats.openConversations ?? 0)}
          icon={<MessageSquare className="w-6 h-6 text-green-600" />}
          iconBg="bg-green-100"
          trend={undefined}
          subtitle="vs yesterday"
          loading={loading}
        />
        <StatsCard
          title="Open Tickets"
          value={formatNumber(stats.openTickets ?? 0)}
          icon={<Ticket className="w-6 h-6 text-orange-600" />}
          iconBg="bg-orange-100"
          trend={undefined}
          subtitle="vs yesterday"
          loading={loading}
        />
        <StatsCard
          title="Active Campaigns"
          value={formatNumber(stats.activeCampaigns ?? 0)}
          icon={<Megaphone className="w-6 h-6 text-purple-600" />}
          iconBg="bg-purple-100"
          loading={loading}
        />
        <StatsCard
          title="Avg Response"
          value={stats.avgResponseTime ? `${stats.avgResponseTime}m` : '--'}
          icon={<Clock className="w-6 h-6 text-cyan-600" />}
          iconBg="bg-cyan-100"
          trend={undefined}
          subtitle="faster"
          loading={loading}
        />
        <StatsCard
          title="CSAT Score"
          value={`${stats.avgSatisfactionRating ?? 0}/5`}
          icon={<Star className="w-6 h-6 text-yellow-600" />}
          iconBg="bg-yellow-100"
          trend={undefined}
          subtitle="vs last week"
          loading={loading}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Conversation Trends</h2>
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" /> Last 7 days
            </span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="conversations"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey="tickets"
                stroke="#f59e0b"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Status Distribution */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Conversation Status</h2>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie
                data={statusData}
                cx="50%"
                cy="50%"
                innerRadius={40}
                outerRadius={70}
                paddingAngle={3}
                dataKey="value"
              >
                {statusData.map((_, index) => (
                  <Cell key={index} fill={CHART_COLORS[index]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {statusData.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-gray-600">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: CHART_COLORS[i] }}
                  />
                  {item.name}
                </span>
                <span className="text-sm font-medium text-gray-900">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Conversations */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Recent Conversations</h2>
          <a href="/conversations" className="text-sm text-blue-600 hover:underline">
            View all
          </a>
        </div>
        <div className="space-y-3">
          {recentConversations.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">No conversations yet</p>
          ) : (
            recentConversations.map((conv) => (
              <div
                key={conv.id}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <Avatar name={conv.customer?.fullName} size="md" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900 truncate">
                      {conv.customer?.fullName}
                    </span>
                    <ChannelIcon type={conv.channel?.type as ChannelType} size="sm" />
                  </div>
                  <p className="text-xs text-gray-400 truncate mt-0.5">
                    {truncate(conv.lastMessageContent || 'No messages', 60)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={conv.status} />
                  <span className="text-xs text-gray-400">
                    {formatRelativeTime(conv.lastMessageAt || conv.createdAt)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
