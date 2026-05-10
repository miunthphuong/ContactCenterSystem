import { useEffect, useState } from 'react';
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

function generateTrend(days: number) {
  return Array.from({ length: days > 30 ? 12 : days }, (_, i) => {
    const d = new Date();
    if (days > 30) {
      d.setDate(d.getDate() - (days - i * Math.floor(days / 12)));
      return {
        date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
        conversations: Math.floor(Math.random() * 120 + 60),
        tickets: Math.floor(Math.random() * 40 + 15),
        resolved: Math.floor(Math.random() * 100 + 40),
      };
    }
    d.setDate(d.getDate() - (days - 1 - i));
    return {
      date: d.toLocaleDateString('en', { weekday: days <= 7 ? 'short' : undefined, month: 'short', day: 'numeric' }),
      conversations: Math.floor(Math.random() * 100 + 50),
      tickets: Math.floor(Math.random() * 35 + 10),
      resolved: Math.floor(Math.random() * 90 + 30),
    };
  });
}

function generateAgentData() {
  const agents = ['Nguyen Van A', 'Tran Thi B', 'Le Van C', 'Pham Thi D', 'Hoang Van E'];
  return agents.map((name) => ({
    name: name.split(' ').slice(-2).join(' '),
    conversations: Math.floor(Math.random() * 80 + 20),
    avgResponse: (Math.random() * 4 + 1).toFixed(1),
    csat: (Math.random() * 1 + 4).toFixed(1),
    resolved: Math.floor(Math.random() * 60 + 15),
  }));
}

function generateBotAgentTrendData(days: number) {
  return Array.from({ length: days > 30 ? 12 : days }, (_, i) => {
    const d = new Date();
    const baseBot = Math.floor(Math.random() * 80 + 30);
    const baseAgent = Math.floor(Math.random() * 100 + 50);
    
    if (days > 30) {
      d.setDate(d.getDate() - (days - i * Math.floor(days / 12)));
    } else {
      d.setDate(d.getDate() - (days - 1 - i));
    }
    
    return {
      date: d.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
      bot: baseBot,
      agent: baseAgent,
      botResolved: Math.floor(baseBot * 0.92),
      agentResolved: Math.floor(baseAgent * 0.88),
    };
  });
}

function generateBotAgentStats() {
  const totalBot = Math.floor(Math.random() * 500 + 400);
  const totalAgent = Math.floor(Math.random() * 800 + 500);
  const botResolutionRate = (Math.random() * 0.15 + 0.85).toFixed(1);
  const agentResolutionRate = (Math.random() * 0.1 + 0.82).toFixed(1);
  const botAvgTime = (Math.random() * 2 + 0.5).toFixed(1);
  const agentAvgTime = (Math.random() * 8 + 2).toFixed(1);
  
  return {
    totalBot,
    totalAgent,
    botResolutionRate,
    agentResolutionRate,
    botAvgTime,
    agentAvgTime,
    botSatisfaction: (Math.random() * 0.8 + 3.8).toFixed(1),
    agentSatisfaction: (Math.random() * 1 + 4).toFixed(1),
  };
}


export default function Reports() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<Tab>('Overview');
  const [dateRange, setDateRange] = useState('7');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [analysing, setAnalysing] = useState(false);
  const [analysisCount, setAnalysisCount] = useState(0);
  const [trendData, setTrendData] = useState<ReturnType<typeof generateTrend>>([]);
  const [agentData] = useState(generateAgentData);
  const [botAgentTrendData, setBotAgentTrendData] = useState<ReturnType<typeof generateBotAgentTrendData>>([]);
  const [botAgentStats] = useState(generateBotAgentStats);

  useEffect(() => {
    setAnalysisCount(loadAllAnalyses().length);
  }, []);

  useEffect(() => {
    setLoading(true);
    analyticsApi.getDashboard().then((res) => {
      setStats(res.data.data || {});
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setTrendData(generateTrend(parseInt(dateRange)));
    setBotAgentTrendData(generateBotAgentTrendData(parseInt(dateRange)));
  }, [dateRange]);

  const channelData = [
    { name: 'Facebook', value: 35 },
    { name: 'Zalo', value: 28 },
    { name: 'Website', value: 20 },
    { name: 'Email', value: 12 },
    { name: 'Phone', value: 5 },
  ];

  const ticketStatusData = [
    { name: 'Open', value: stats.openTickets ?? 32 },
    { name: 'In Progress', value: 28 },
    { name: 'Resolved', value: stats.resolvedToday ?? 58 },
    { name: 'Closed', value: 15 },
  ];

  const csatData = Array.from({ length: parseInt(dateRange) > 30 ? 12 : Math.min(parseInt(dateRange), 7) }, (_, i) => ({
    date: `Day ${i + 1}`,
    score: (Math.random() * 1 + 4).toFixed(2),
    responses: Math.floor(Math.random() * 50 + 10),
  }));

  const handleAIAnalysis = async () => {
    setAnalysing(true);
    try {
      // Simulate AI processing delay
      await new Promise((resolve) => setTimeout(resolve, 1800));
      const analysis = generateAnalysis(activeTab as Parameters<typeof generateAnalysis>[0], {
        stats,
        trendData,
        channelData,
        botAgentTrendData,
        botAgentStats,
        agentData,
        csatData,
        dateRange,
      });

      // Deduplication check: if identical analysis exists today, navigate to it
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
        <>
          {activeTab === 'Overview' && (
            <OverviewTab stats={stats} trendData={trendData} channelData={channelData} />
          )}
          {activeTab === 'Conversations' && (
            <ConversationsTab trendData={trendData} channelData={channelData} botAgentTrendData={botAgentTrendData} botAgentStats={botAgentStats} />
          )}
          {activeTab === 'Tickets' && (
            <TicketsTab trendData={trendData} statusData={ticketStatusData} />
          )}
          {activeTab === 'Agents' && (
            <AgentsTab agentData={agentData} />
          )}
          {activeTab === 'CSAT' && (
            <CSATTab csatData={csatData} />
          )}
        </>
      )}
    </div>
  );
}

function OverviewTab({ stats, trendData, channelData }: {
  stats: Record<string, number>;
  trendData: ReturnType<typeof generateTrend>;
  channelData: { name: string; value: number }[];
}) {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatsCard title="Total Customers" value={formatNumber(stats.totalCustomers ?? 12480)} icon={<Users className="w-6 h-6 text-blue-600" />} iconBg="bg-blue-100" trend={8} subtitle="vs last period" />
        <StatsCard title="Conversations" value={formatNumber(stats.openConversations ?? 247)} icon={<MessageSquare className="w-6 h-6 text-green-600" />} iconBg="bg-green-100" trend={12} subtitle="vs last period" />
        <StatsCard title="Open Tickets" value={formatNumber(stats.openTickets ?? 89)} icon={<Ticket className="w-6 h-6 text-orange-600" />} iconBg="bg-orange-100" trend={-5} subtitle="vs last period" />
        <StatsCard title="Resolved" value={formatNumber(stats.resolvedToday ?? 156)} icon={<TrendingUp className="w-6 h-6 text-purple-600" />} iconBg="bg-purple-100" trend={18} subtitle="vs last period" />
        <StatsCard title="Avg Response" value={`${stats.avgResponseTime ?? 2.4}m`} icon={<Clock className="w-6 h-6 text-cyan-600" />} iconBg="bg-cyan-100" trend={-15} subtitle="faster" />
        <StatsCard title="CSAT" value={`${stats.satisfactionRate ?? 4.7}/5`} icon={<Star className="w-6 h-6 text-yellow-600" />} iconBg="bg-yellow-100" trend={2} subtitle="vs last period" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card lg:col-span-2">
          <h2 className="font-semibold text-gray-900 mb-4">Activity Trend</h2>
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
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">By Channel</h2>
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
        </div>
      </div>
    </div>
  );
}

function ConversationsTab({ trendData, channelData, botAgentTrendData, botAgentStats }: {
  trendData: ReturnType<typeof generateTrend>;
  channelData: { name: string; value: number }[];
  botAgentTrendData: ReturnType<typeof generateBotAgentTrendData>;
  botAgentStats: ReturnType<typeof generateBotAgentStats>;
}) {
  const botAgentDistribution = [
    { name: 'Bot', value: botAgentStats.totalBot, color: '#8b5cf6' },
    { name: 'Agent', value: botAgentStats.totalAgent, color: '#3b82f6' },
  ];
  const botAgentPercentages = {
    bot: Math.round((botAgentStats.totalBot / (botAgentStats.totalBot + botAgentStats.totalAgent)) * 100),
    agent: Math.round((botAgentStats.totalAgent / (botAgentStats.totalBot + botAgentStats.totalAgent)) * 100),
  };

  return (
    <div className="space-y-6">
      {/* Overall Conversation KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Conversations', value: formatNumber(botAgentStats.totalBot + botAgentStats.totalAgent), delta: '+12%' },
          { label: 'Avg Handle Time', value: '8.3m', delta: '-5%' },
          { label: 'First Response', value: '2.4m', delta: '-18%' },
          { label: 'Resolution Rate', value: '94.2%', delta: '+3%' },
        ].map((kpi) => (
          <div key={kpi.label} className="card text-center">
            <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{kpi.label}</p>
            <p className="text-xs text-green-600 font-medium mt-1">{kpi.delta}</p>
          </div>
        ))}
      </div>

      {/* Bot vs Agent Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bot & Agent Breakdown */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Bot className="w-5 h-5 text-purple-600" />
            Bot vs Agent
          </h2>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie data={botAgentDistribution} cx="50%" cy="50%" outerRadius={70} dataKey="value" paddingAngle={2}>
                {botAgentDistribution.map((item, i) => <Cell key={i} fill={item.color} />)}
              </Pie>
              <Tooltip formatter={(val) => `${val} conversations`} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-purple-600" />
                <span className="text-sm text-gray-600">Bot</span>
              </div>
              <span className="font-semibold text-gray-900">{botAgentPercentages.bot}%</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-gray-600">Agent</span>
              </div>
              <span className="font-semibold text-gray-900">{botAgentPercentages.agent}%</span>
            </div>
          </div>
        </div>

        {/* Bot Performance */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Bot className="w-5 h-5 text-purple-600" />
            Bot Performance
          </h2>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Total Conversations</span>
                <span className="font-semibold text-gray-900">{formatNumber(botAgentStats.totalBot)}</span>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Resolution Rate</span>
                <span className={cn('font-semibold', parseFloat(botAgentStats.botResolutionRate) >= 0.9 ? 'text-green-600' : 'text-yellow-600')}>
                  {(parseFloat(botAgentStats.botResolutionRate) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Avg Handle Time</span>
                <span className="font-semibold text-gray-900">{botAgentStats.botAvgTime}m</span>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Customer Satisfaction</span>
                <span className={cn('font-semibold', parseFloat(botAgentStats.botSatisfaction) >= 4 ? 'text-green-600' : 'text-yellow-600')}>
                  {botAgentStats.botSatisfaction}/5
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Agent Performance */}
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-600" />
            Agent Performance
          </h2>
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Total Conversations</span>
                <span className="font-semibold text-gray-900">{formatNumber(botAgentStats.totalAgent)}</span>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Resolution Rate</span>
                <span className={cn('font-semibold', parseFloat(botAgentStats.agentResolutionRate) >= 0.88 ? 'text-green-600' : 'text-yellow-600')}>
                  {(parseFloat(botAgentStats.agentResolutionRate) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Avg Handle Time</span>
                <span className="font-semibold text-gray-900">{botAgentStats.agentAvgTime}m</span>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Customer Satisfaction</span>
                <span className={cn('font-semibold', parseFloat(botAgentStats.agentSatisfaction) >= 4.5 ? 'text-green-600' : 'text-yellow-600')}>
                  {botAgentStats.agentSatisfaction}/5
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bot vs Agent Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-600" />
            Bot vs Agent Volume Trend
          </h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={botAgentTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="bot" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 3 }} name="Bot Conversations" />
              <Line type="monotone" dataKey="agent" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} name="Agent Conversations" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Resolution Comparison</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={botAgentTrendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="botResolved" fill="#8b5cf6" radius={[3, 3, 0, 0]} name="Bot Resolved" />
              <Bar dataKey="agentResolved" fill="#10b981" radius={[3, 3, 0, 0]} name="Agent Resolved" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Original Volume and Channel Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Volume Over Time</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="conversations" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="resolved" fill="#10b981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Channel Distribution</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={channelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={70} />
              <Tooltip formatter={(val) => [`${val}%`]} />
              <Bar dataKey="value" radius={[0, 3, 3, 0]}>
                {channelData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function TicketsTab({ trendData, statusData }: {
  trendData: ReturnType<typeof generateTrend>;
  statusData: { name: string; value: number }[];
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Tickets', value: formatNumber(1243), color: 'text-gray-900' },
          { label: 'Open', value: '32', color: 'text-orange-600' },
          { label: 'Avg Resolution', value: '4.2h', color: 'text-blue-600' },
          { label: 'SLA Compliance', value: '96.8%', color: 'text-green-600' },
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
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="tickets" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="resolved" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Status Distribution</h2>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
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
        </div>
      </div>
    </div>
  );
}

function AgentsTab({ agentData }: { agentData: ReturnType<typeof generateAgentData> }) {
  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Agent Performance</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider py-2 px-3">Agent</th>
                <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider py-2 px-3">Conversations</th>
                <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider py-2 px-3">Resolved</th>
                <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider py-2 px-3">Avg Response</th>
                <th className="text-right text-xs font-semibold text-gray-500 uppercase tracking-wider py-2 px-3">CSAT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {agentData.map((agent) => (
                <tr key={agent.name} className="hover:bg-gray-50">
                  <td className="py-3 px-3 text-sm font-medium text-gray-900">{agent.name}</td>
                  <td className="py-3 px-3 text-sm text-gray-600 text-right">{agent.conversations}</td>
                  <td className="py-3 px-3 text-sm text-gray-600 text-right">{agent.resolved}</td>
                  <td className="py-3 px-3 text-sm text-gray-600 text-right">{agent.avgResponse}m</td>
                  <td className="py-3 px-3 text-right">
                    <span className={cn(
                      'text-sm font-medium',
                      parseFloat(agent.csat) >= 4.5 ? 'text-green-600' : parseFloat(agent.csat) >= 4 ? 'text-yellow-600' : 'text-red-600'
                    )}>
                      {agent.csat}/5
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Conversations per Agent</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={agentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="conversations" fill="#3b82f6" radius={[3, 3, 0, 0]} />
              <Bar dataKey="resolved" fill="#10b981" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">CSAT Score per Agent</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={agentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="csat" radius={[3, 3, 0, 0]}>
                {agentData.map((entry, i) => (
                  <Cell key={i} fill={parseFloat(entry.csat) >= 4.5 ? '#10b981' : parseFloat(entry.csat) >= 4 ? '#f59e0b' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function CSATTab({ csatData }: { csatData: { date: string; score: string; responses: number }[] }) {
  const avgScore = (csatData.reduce((acc, d) => acc + parseFloat(d.score), 0) / csatData.length).toFixed(2);
  const totalResponses = csatData.reduce((acc, d) => acc + d.responses, 0);

  const distribution = [
    { label: '5 Stars', value: 58, color: '#10b981' },
    { label: '4 Stars', value: 24, color: '#3b82f6' },
    { label: '3 Stars', value: 10, color: '#f59e0b' },
    { label: '2 Stars', value: 5, color: '#f97316' },
    { label: '1 Star', value: 3, color: '#ef4444' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center col-span-2 md:col-span-1">
          <div className="text-4xl font-bold text-yellow-500">{avgScore}</div>
          <p className="text-sm text-gray-500 mt-1">Average CSAT</p>
          <div className="flex justify-center mt-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className={cn('w-4 h-4', parseFloat(avgScore) >= s ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200')} />
            ))}
          </div>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-blue-600">{formatNumber(totalResponses)}</p>
          <p className="text-xs text-gray-500 mt-0.5">Total Responses</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-green-600">82%</p>
          <p className="text-xs text-gray-500 mt-0.5">5-Star Rate</p>
        </div>
        <div className="card text-center">
          <p className="text-2xl font-bold text-purple-600">68%</p>
          <p className="text-xs text-gray-500 mt-0.5">Response Rate</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">CSAT Score Trend</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={csatData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis domain={[3, 5]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4, fill: '#f59e0b' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-4">Rating Distribution</h2>
          <div className="space-y-3">
            {distribution.map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <span className="text-sm text-gray-600 w-14 flex-shrink-0">{item.label}</span>
                <div className="flex-1 bg-gray-100 rounded-full h-2.5">
                  <div
                    className="h-2.5 rounded-full"
                    style={{ width: `${item.value}%`, backgroundColor: item.color }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-700 w-8 text-right">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
