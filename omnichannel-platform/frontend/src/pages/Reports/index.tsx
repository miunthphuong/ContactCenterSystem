import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell,
  AreaChart, Area,
} from 'recharts';
import {
  TrendingUp, MessageSquare, Ticket, Users, Star, Clock, Bot, Zap, Brain, ListOrdered,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { analyticsApi } from '../../services/api';
import StatsCard from '../../components/common/StatsCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatNumber } from '../../utils/format';
import { cn } from '../../utils/cn';
import { generateAnalysis, computeDataHash } from '../../utils/aiAnalysisEngine';
import { saveAnalysis, loadAllAnalyses, findDuplicateAnalysis } from '../../utils/aiAnalysisStore';

const TABS = ['Overview', 'Conversations', 'Tickets', 'Agents', 'CSAT'] as const;
type Tab = typeof TABS[number];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const DATE_RANGES = [
  { label: 'Today', value: '1' },
  { label: '7 days', value: '7' },
  { label: '30 days', value: '30' },
  { label: '90 days', value: '90' },
];

function getDateRange(days: string) {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - (parseInt(days) - 1));
  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
  };
}

/** Format a raw channel type enum (e.g. FACEBOOK_MESSENGER) into a display label */
function formatChannelName(raw: string): string {
  const map: Record<string, string> = {
    FACEBOOK_MESSENGER: 'Facebook',
    FACEBOOK_COMMENT: 'FB Comment',
    ZALO_OA: 'Zalo',
    ZALO_CALL: 'Zalo Call',
    INSTAGRAM: 'Instagram',
    WHATSAPP: 'WhatsApp',
    TELEGRAM: 'Telegram',
    EMAIL: 'Email',
    PHONE: 'Phone',
    WEBCHAT: 'Website',
    LIVE_CHAT: 'Live Chat',
    SMS: 'SMS',
    MS_TEAMS: 'MS Teams',
    LINE: 'Line',
  };
  return map[raw] || raw.replace(/_/g, ' ');
}

export default function Reports() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [dateRange, setDateRange] = useState('7');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [analysisCount, setAnalysisCount] = useState(0);
  const [trendData, setTrendData] = useState<{ date: string; conversations: number; tickets: number; resolved: number }[]>([]);
  const [channelData, setChannelData] = useState<{ name: string; value: number }[]>([]);
  const [convStats, setConvStats] = useState<Record<string, number>>({});
  const [ticketStats, setTicketStats] = useState<Record<string, number>>({});
  const [agentStats, setAgentStats] = useState<Record<string, number>>({});
  const [csatStats, setCsatStats] = useState<{ avgScore: number; totalResponses: number; fiveStarRate: number; responseRate: number; csatTrend: { date: string; score: number }[] }>({
    avgScore: 0, totalResponses: 0, fiveStarRate: 0, responseRate: 0, csatTrend: [],
  });
  const [ticketStatusData, setTicketStatusData] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    setAnalysisCount(loadAllAnalyses().length);
  }, []);

  // Load dashboard stats once on mount
  useEffect(() => {
    setLoading(true);
    analyticsApi.getDashboard().then((res) => {
      const data: Record<string, number> = res.data.data || {};
      setStats(data);
      // Build channel data from dashboard byChannel
      const byChannel: { channel: string; count: number }[] = (res.data.data?.byChannel as { channel: string; count: number }[]) || [];
      if (byChannel.length > 0) {
        const total = byChannel.reduce((s, c) => s + c.count, 0) || 1;
        setChannelData(byChannel.slice(0, 6).map((c) => ({
          name: formatChannelName(c.channel),
          value: Math.round((c.count / total) * 100),
        })));
      } else {
        setChannelData([]);
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const loadTabData = useCallback(() => {
    const { from, to } = getDateRange(dateRange);
    setTabLoading(true);

    const trendPromise = analyticsApi.getDailyTrend(from, to)
      .then((res) => {
        const data: { date: string; conversations: number; tickets: number; resolved: number }[] = res.data.data || [];
        setTrendData(data.map((d) => ({
          date: new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
          conversations: d.conversations ?? 0,
          tickets: d.tickets ?? 0,
          resolved: d.resolved ?? 0,
        })));
      })
      .catch(() => setTrendData([]));

    const convPromise = analyticsApi.getConversationStats(from, to)
      .then((res) => {
        const data = res.data.data || {};
        const byStatus: Record<string, number> = data.byStatus || {};
        setConvStats({
          total: data.total ?? 0,
          OPEN: byStatus.OPEN ?? 0,
          IN_PROGRESS: byStatus.IN_PROGRESS ?? 0,
          ASSIGNED: byStatus.ASSIGNED ?? 0,
          RESOLVED: byStatus.RESOLVED ?? 0,
          CLOSED: byStatus.CLOSED ?? 0,
        });
        // Channel distribution from conversation stats
        const byChannel: { channel: string; count: number }[] = data.byChannel || [];
        if (byChannel.length > 0) {
          const total2 = byChannel.reduce((s, c) => s + c.count, 0) || 1;
          setChannelData(byChannel.slice(0, 6).map((c) => ({
            name: formatChannelName(c.channel),
            value: Math.round((c.count / total2) * 100),
          })));
        }
      })
      .catch(() => setConvStats({}));

    const ticketPromise = analyticsApi.getTicketStats(from, to)
      .then((res) => {
        const data = res.data.data || {};
        const byStatus: Record<string, number> = data.byStatus || {};
        const statsMap = {
          total: data.total ?? 0,
          OPEN: byStatus.OPEN ?? 0,
          IN_PROGRESS: byStatus.IN_PROGRESS ?? 0,
          PENDING: byStatus.PENDING ?? 0,
          ESCALATED: byStatus.ESCALATED ?? 0,
          RESOLVED: byStatus.RESOLVED ?? 0,
          CLOSED: byStatus.CLOSED ?? 0,
        };
        setTicketStats(statsMap);
        setTicketStatusData([
          { name: 'Open', value: statsMap.OPEN },
          { name: 'In Progress', value: statsMap.IN_PROGRESS },
          { name: 'Resolved', value: statsMap.RESOLVED },
          { name: 'Closed', value: statsMap.CLOSED },
        ]);
      })
      .catch(() => { setTicketStats({}); setTicketStatusData([]); });

    const agentPromise = analyticsApi.getAgentStats(from, to)
      .then((res) => {
        const data = res.data.data || {};
        setAgentStats({
          avgSatisfactionRating: data.avgSatisfactionRating ?? 0,
          totalAssignedConversations: data.totalAssignedConversations ?? 0,
          resolvedConversations: data.resolvedConversations ?? 0,
        });
        // CSAT stats from agent endpoint
        const avg = data.avgSatisfactionRating ?? 0;
        setCsatStats((prev) => ({ ...prev, avgScore: avg }));
      })
      .catch(() => setAgentStats({}));

    Promise.all([trendPromise, convPromise, ticketPromise, agentPromise])
      .finally(() => setTabLoading(false));
  }, [dateRange]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const handleAIAnalysis = async () => {
    setAnalysing(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1800));
      const analysis = generateAnalysis(activeTab as Parameters<typeof generateAnalysis>[0], {
        stats,
        trendData,
        channelData,
        botAgentTrendData: trendData,
        botAgentStats: {},
        agentData: [],
        csatData: csatStats.csatTrend,
        dateRange,
      });

      if (analysis.dataHash) {
        const existing = findDuplicateAnalysis(activeTab, dateRange, analysis.dataHash);
        if (existing) {
          toast.success('Phân tích tương tự đã tồn tại hôm nay — đang mở kết quả...', { duration: 2500 });
          setTimeout(() => navigate(`/reports/analyses/${existing.id}`), 600);
          return;
        }
      }

      saveAnalysis(analysis);
      setAnalysisCount((c) => c + 1);
      toast.success('Phân tích AI hoàn tất! Đang mở kết quả...', { duration: 2000 });
      setTimeout(() => navigate(`/reports/analyses/${analysis.id}`), 600);
    } catch {
      toast.error('Có lỗi khi phân tích. Vui lòng thử lại.');
    } finally {
      setAnalysing(false);
    }
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-sm text-gray-500 mt-0.5">Track performance across all support channels</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Date Range Picker */}
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {DATE_RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setDateRange(r.value)}
                className={cn(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  dateRange === r.value ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => navigate('/reports/analyses')}
            className="btn-secondary flex items-center gap-2 relative"
            title="Xem lịch sử phân tích AI"
          >
            <ListOrdered className="w-4 h-4" />
            Danh sách
            {analysisCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-purple-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {analysisCount > 99 ? '99+' : analysisCount}
              </span>
            )}
          </button>
          <button
            onClick={handleAIAnalysis}
            disabled={analysing}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              analysing
                ? 'bg-purple-100 text-purple-400 cursor-not-allowed'
                : 'bg-purple-600 hover:bg-purple-700 text-white shadow-sm'
            )}
          >
            {analysing ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Đang phân tích...
              </>
            ) : (
              <>
                <Brain className="w-4 h-4" />
                Phân tích AI
              </>
            )}
          </button>
        </div>
      </div>

      {/* Tab Nav */}
      <div className="flex gap-0 border-b border-gray-200">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
              activeTab === tab
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>
      ) : (
        <div className="relative">
          {tabLoading && (
            <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center rounded-lg">
              <LoadingSpinner size="md" />
            </div>
          )}
          {activeTab === 'Overview' && (
            <OverviewTab stats={stats} trendData={trendData} channelData={channelData} />
          )}
          {activeTab === 'Conversations' && (
            <ConversationsTab
              trendData={trendData}
              channelData={channelData}
              convStats={convStats}
            />
          )}
          {activeTab === 'Tickets' && (
            <TicketsTab trendData={trendData} statusData={ticketStatusData} ticketStats={ticketStats} />
          )}
          {activeTab === 'Agents' && (
            <AgentsTab agentStats={agentStats} trendData={trendData} />
          )}
          {activeTab === 'CSAT' && (
            <CSATTab csatStats={csatStats} />
          )}
        </div>
      )}
    </div>
  );
}

function OverviewTab({ stats, trendData, channelData }: {
  stats: Record<string, number>;
  trendData: { date: string; conversations: number; tickets: number; resolved: number }[];
  channelData: { name: string; value: number }[];
}) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard title="Total Customers" value={formatNumber(stats.totalCustomers ?? 0)} icon={<Users className="w-6 h-6 text-blue-600" />} iconBg="bg-blue-100" subtitle="registered" />
        <StatsCard title="Conversations" value={formatNumber(stats.totalConversations ?? 0)} icon={<MessageSquare className="w-6 h-6 text-green-600" />} iconBg="bg-green-100" subtitle="total active" />
        <StatsCard title="Open Tickets" value={formatNumber(stats.openTickets ?? 0)} icon={<Ticket className="w-6 h-6 text-orange-600" />} iconBg="bg-orange-100" subtitle="pending" />
        <StatsCard title="Resolved" value={formatNumber(stats.resolvedConversations ?? 0)} icon={<TrendingUp className="w-6 h-6 text-purple-600" />} iconBg="bg-purple-100" subtitle="conversations" />
        <StatsCard title="Avg Response" value="N/A" icon={<Clock className="w-6 h-6 text-cyan-600" />} iconBg="bg-cyan-100" subtitle="response time" />
        <StatsCard title="CSAT" value={stats.avgSatisfactionRating ? `${stats.avgSatisfactionRating}/5` : 'N/A'} icon={<Star className="w-6 h-6 text-yellow-600" />} iconBg="bg-yellow-100" subtitle="satisfaction" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-gray-900 mb-4">Activity Trend</h2>
          {trendData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có dữ liệu trong khoảng thời gian này</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="convGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="tickGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area type="monotone" dataKey="conversations" stroke="#3b82f6" fill="url(#convGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="tickets" stroke="#f59e0b" fill="url(#tickGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">By Channel</h2>
          {channelData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có dữ liệu kênh</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={channelData} cx="50%" cy="50%" outerRadius={70} dataKey="value" paddingAngle={2}>
                    {channelData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(val) => [`${val}%`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {channelData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs text-gray-600">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                      {item.name}
                    </span>
                    <span className="text-xs font-medium text-gray-900">{item.value}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function ConversationsTab({ trendData, channelData, convStats }: {
  trendData: { date: string; conversations: number; tickets: number; resolved: number }[];
  channelData: { name: string; value: number }[];
  convStats: Record<string, number>;
}) {
  const total = convStats.total ?? 0;
  const resolved = convStats.RESOLVED ?? 0;
  const resolutionRate = total > 0 ? ((resolved / total) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Overall Conversation KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Conversations', value: formatNumber(total) },
          { label: 'Open', value: formatNumber(convStats.OPEN ?? 0) },
          { label: 'In Progress', value: formatNumber(convStats.IN_PROGRESS ?? 0) },
          { label: 'Resolution Rate', value: `${resolutionRate}%` },
        ].map((kpi) => (
          <div key={kpi.label} className="card text-center">
            <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Volume and Channel Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Volume Over Time</h2>
          {trendData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có dữ liệu trong khoảng thời gian này</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="conversations" fill="#3b82f6" radius={[3, 3, 0, 0]} name="Conversations" />
                <Bar dataKey="resolved" fill="#10b981" radius={[3, 3, 0, 0]} name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Channel Distribution</h2>
          {channelData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có dữ liệu kênh</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={channelData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={80} />
                <Tooltip formatter={(val) => [`${val}%`]} />
                <Bar dataKey="value" radius={[0, 3, 3, 0]}>
                  {channelData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function TicketsTab({ trendData, statusData, ticketStats }: {
  trendData: { date: string; conversations: number; tickets: number; resolved: number }[];
  statusData: { name: string; value: number }[];
  ticketStats: Record<string, number>;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tickets', value: formatNumber(ticketStats.total ?? 0), color: 'text-gray-900' },
          { label: 'Open', value: formatNumber(ticketStats.OPEN ?? 0), color: 'text-orange-600' },
          { label: 'In Progress', value: formatNumber(ticketStats.IN_PROGRESS ?? 0), color: 'text-blue-600' },
          { label: 'Resolved', value: formatNumber(ticketStats.RESOLVED ?? 0), color: 'text-green-600' },
        ].map((kpi) => (
          <div key={kpi.label} className="card text-center">
            <p className={cn('text-2xl font-bold', kpi.color)}>{kpi.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Ticket Volume Trend</h2>
          {trendData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có dữ liệu trong khoảng thời gian này</div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="tickets" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} name="Created" />
                <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Resolved" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Status Distribution</h2>
          {statusData.every((d) => d.value === 0) ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có ticket nào</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={statusData.filter((d) => d.value > 0)} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                    {statusData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {statusData.map((item, i) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-xs text-gray-600">{item.name}: <strong>{item.value}</strong></span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function AgentsTab({ agentStats, trendData }: {
  agentStats: Record<string, number>;
  trendData: { date: string; conversations: number; tickets: number; resolved: number }[];
}) {
  const avgCsat = agentStats.avgSatisfactionRating ?? 0;
  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Conversations', value: formatNumber(agentStats.totalAssignedConversations ?? 0), color: 'text-blue-600' },
          { label: 'Resolved', value: formatNumber(agentStats.resolvedConversations ?? 0), color: 'text-green-600' },
          { label: 'Avg CSAT', value: avgCsat > 0 ? `${avgCsat}/5` : 'N/A', color: avgCsat >= 4 ? 'text-green-600' : avgCsat > 0 ? 'text-yellow-600' : 'text-gray-400' },
          { label: 'Open Tickets', value: formatNumber(agentStats.openTickets ?? 0), color: 'text-orange-600' },
        ].map((kpi) => (
          <div key={kpi.label} className="card text-center">
            <p className={cn('text-2xl font-bold', kpi.color)}>{kpi.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{kpi.label}</p>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-amber-500" />
          Conversation Resolution Trend
        </h2>
        {trendData.length === 0 ? (
          <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Không có dữ liệu trong khoảng thời gian này</div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="conversations" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="New" />
              <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} name="Resolved" />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card">
        <div className="flex items-center gap-2 text-gray-500 py-8 justify-center text-sm">
          <Bot className="w-5 h-5" />
          Per-agent breakdown coming soon (requires agent analytics endpoint)
        </div>
      </div>
    </div>
  );
}

function CSATTab({ csatStats }: {
  csatStats: { avgScore: number; totalResponses: number; fiveStarRate: number; responseRate: number; csatTrend: { date: string; score: number }[] };
}) {
  const { avgScore, totalResponses } = csatStats;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center col-span-2 md:col-span-1">
          <div className="text-4xl font-bold text-yellow-500">{avgScore > 0 ? avgScore.toFixed(2) : 'N/A'}</div>
          <p className="text-sm text-gray-500 mt-1">Average CSAT</p>
          {avgScore > 0 && (
            <div className="flex justify-center mt-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className={cn('w-4 h-4', avgScore >= s ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200')} />
              ))}
            </div>
          )}
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-blue-600">{formatNumber(totalResponses)}</p>
          <p className="text-xs text-gray-500 mt-0.5">Total Responses</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-green-600">
            {totalResponses > 0 ? `${csatStats.fiveStarRate}%` : 'N/A'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">5-Star Rate</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-purple-600">
            {totalResponses > 0 ? `${csatStats.responseRate}%` : 'N/A'}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">Response Rate</p>
        </div>
      </div>

      {totalResponses === 0 && (
        <div className="card flex items-center justify-center h-48 text-gray-400 text-sm">
          Chưa có dữ liệu CSAT trong khoảng thời gian này
        </div>
      )}
    </div>
  );
}
