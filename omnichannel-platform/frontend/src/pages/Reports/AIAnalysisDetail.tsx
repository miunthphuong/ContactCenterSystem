import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Brain, ArrowLeft, Trash2, CheckCircle, AlertTriangle, Info,
  TrendingUp, TrendingDown, Minus, BarChart3, MessageSquare, Ticket, Users, Star,
} from 'lucide-react';
import { AIAnalysis, AIAnalysisTab, AIInsightSeverity } from '../../types';
import { loadAnalysisById, deleteAnalysis } from '../../utils/aiAnalysisStore';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

const TAB_ICONS: Record<AIAnalysisTab, React.ReactNode> = {
  Overview: <BarChart3 className="w-4 h-4" />,
  Conversations: <MessageSquare className="w-4 h-4" />,
  Tickets: <Ticket className="w-4 h-4" />,
  Agents: <Users className="w-4 h-4" />,
  CSAT: <Star className="w-4 h-4" />,
};

const SEVERITY_STYLE: Record<AIInsightSeverity, { icon: React.ReactNode; border: string; bg: string; badge: string }> = {
  positive: {
    icon: <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />,
    border: 'border-l-green-400',
    bg: 'bg-green-50',
    badge: 'bg-green-100 text-green-700',
  },
  neutral: {
    icon: <Info className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />,
    border: 'border-l-blue-400',
    bg: 'bg-blue-50',
    badge: 'bg-blue-100 text-blue-700',
  },
  warning: {
    icon: <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />,
    border: 'border-l-amber-400',
    bg: 'bg-amber-50',
    badge: 'bg-amber-100 text-amber-700',
  },
};

const SCORE_COLOR = (score: number) =>
  score >= 85 ? '#16a34a' : score >= 70 ? '#2563eb' : score >= 55 ? '#ca8a04' : '#dc2626';

const SCORE_LABEL_STYLE: Record<string, string> = {
  Excellent: 'bg-green-100 text-green-700 border-green-200',
  Good: 'bg-blue-100 text-blue-700 border-blue-200',
  Average: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  'Needs Attention': 'bg-red-100 text-red-700 border-red-200',
};

function ScoreGauge({ score, label }: { score: number; label: string }) {
  const r = 60;
  const circ = 2 * Math.PI * r;
  const half = circ / 2;
  const offset = half * (1 - score / 100);
  const color = SCORE_COLOR(score);

  return (
    <div className="flex flex-col items-center">
      <div className="relative">
        <svg width={160} height={90} viewBox="0 0 160 90">
          <path
            d={`M 16 80 A 64 64 0 0 1 144 80`}
            fill="none" stroke="#e5e7eb" strokeWidth={12} strokeLinecap="round"
          />
          <path
            d={`M 16 80 A 64 64 0 0 1 144 80`}
            fill="none" stroke={color} strokeWidth={12} strokeLinecap="round"
            strokeDasharray={half}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease' }}
          />
        </svg>
        <div className="absolute bottom-0 left-0 right-0 flex flex-col items-center pb-2">
          <span className="text-4xl font-extrabold" style={{ color }}>{score}</span>
          <span className="text-xs text-gray-500">/ 100</span>
        </div>
      </div>
      <span className={cn('mt-1 px-3 py-1 rounded-full text-sm font-semibold border', SCORE_LABEL_STYLE[label])}>
        {label}
      </span>
    </div>
  );
}

function KpiCard({ label, value, trend, status }: { label: string; value: string | number; trend: string; status: 'good' | 'warning' | 'bad' }) {
  const trendValue = parseFloat(trend);
  return (
    <div className={cn(
      'p-4 rounded-xl border',
      status === 'good' ? 'bg-green-50 border-green-200' :
      status === 'warning' ? 'bg-yellow-50 border-yellow-200' : 'bg-red-50 border-red-200'
    )}>
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
      {trend && (
        <div className={cn(
          'flex items-center gap-1 mt-1 text-xs font-medium',
          trendValue > 0 ? 'text-green-600' : trendValue < 0 ? 'text-red-500' : 'text-gray-400'
        )}>
          {trendValue > 0 ? <TrendingUp className="w-3 h-3" /> : trendValue < 0 ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
          {trend}
        </div>
      )}
    </div>
  );
}

export default function AIAnalysisDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      const data = loadAnalysisById(id);
      setAnalysis(data);
    }
    setLoading(false);
  }, [id]);

  const handleDelete = () => {
    if (!analysis) return;
    deleteAnalysis(analysis.id);
    toast.success('Đã xóa phân tích');
    navigate('/reports/analyses');
  };

  if (loading) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" /></div>;
  if (!analysis) return (
    <div className="p-6">
      <div className="text-center py-20 text-gray-500">
        <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="text-lg font-semibold">Không tìm thấy phân tích này</p>
        <button onClick={() => navigate('/reports/analyses')} className="mt-4 btn-primary">
          Quay lại danh sách
        </button>
      </div>
    </div>
  );

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header nav */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/reports/analyses')}
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                'bg-purple-100 text-purple-700'
              )}>
                {TAB_ICONS[analysis.tab]}
                {analysis.tab}
              </span>
              <span className="text-xs text-gray-400">{analysis.dateRangeLabel}</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900">{analysis.title}</h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Được tạo lúc {new Date(analysis.createdAt).toLocaleString('vi-VN', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit',
              })}
            </p>
          </div>
        </div>
        <button
          onClick={handleDelete}
          className="flex items-center gap-1.5 px-3 py-2 text-sm text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors border border-red-200"
        >
          <Trash2 className="w-4 h-4" /> Xóa
        </button>
      </div>

      {/* Score + Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card flex flex-col items-center justify-center">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Điểm hiệu suất tổng thể</p>
          <ScoreGauge score={analysis.overallScore} label={analysis.scoreLabel} />
        </div>

        <div className="card md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-5 h-5 text-purple-600" />
            <h2 className="font-semibold text-gray-900">Tóm tắt phân tích</h2>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed">{analysis.summary}</p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Chỉ số hiệu suất chính (KPIs)</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {analysis.kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>
      </div>

      {/* Insights */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Phân tích chi tiết</h2>
        <div className="space-y-3">
          {analysis.insights.map((insight, i) => {
            const style = SEVERITY_STYLE[insight.severity];
            return (
              <div
                key={i}
                className={cn(
                  'flex gap-3 p-4 rounded-xl border-l-4',
                  style.bg, style.border
                )}
              >
                {style.icon}
                <div>
                  <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full', style.badge)}>
                    {insight.category}
                  </span>
                  <p className="text-sm text-gray-700 mt-1.5 leading-relaxed">{insight.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommendations */}
      <div className="card">
        <h2 className="font-semibold text-gray-900 mb-4">Đề xuất hành động</h2>
        <ol className="space-y-3">
          {analysis.recommendations.map((rec, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <p className="text-sm text-gray-700 leading-relaxed pt-0.5">{rec}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => navigate('/reports/analyses')}
          className="btn-secondary flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Danh sách phân tích
        </button>
        <button
          onClick={() => navigate('/reports')}
          className="btn-primary flex items-center gap-2"
        >
          <Brain className="w-4 h-4" />
          Tạo phân tích mới
        </button>
      </div>
    </div>
  );
}
