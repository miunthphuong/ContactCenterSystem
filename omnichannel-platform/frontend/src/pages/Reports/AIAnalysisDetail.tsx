import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Brain, ArrowLeft, Trash2, CheckCircle, AlertTriangle, Info,
  TrendingUp, TrendingDown, Minus, BarChart3, MessageSquare, Ticket, Users, Star,
  Megaphone, Target, Radio,
  Activity, Globe, Microscope, GitCompareArrows, ListChecks, DollarSign, Clock, UserCheck,
} from 'lucide-react';
import { AIAnalysis, AIAnalysisTab, AIInsightSeverity, AICampaignSuggestion, AIActionPlan } from '../../types';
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

const PRIORITY_STYLE: Record<AICampaignSuggestion['priority'], { label: string; bg: string; text: string; dot: string }> = {
  high:   { label: 'Ưu tiên cao',   bg: 'bg-red-50',    text: 'text-red-600',    dot: 'bg-red-500' },
  medium: { label: 'Ưu tiên vừa',   bg: 'bg-amber-50',  text: 'text-amber-600',  dot: 'bg-amber-500' },
  low:    { label: 'Ưu tiên thấp',  bg: 'bg-blue-50',   text: 'text-blue-600',   dot: 'bg-blue-400' },
};

const CAMPAIGN_DRAFT_STORAGE_KEY = 'campaignSuggestionDraft';

function CampaignCard({ campaign, onCreateCampaign }: { campaign: AICampaignSuggestion; onCreateCampaign: (campaign: AICampaignSuggestion) => void }) {
  const style = PRIORITY_STYLE[campaign.priority];
  return (
    <div className={cn('rounded-xl border p-4 flex flex-col gap-3', style.bg, 'border-gray-200')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <Megaphone className={cn('w-4 h-4 flex-shrink-0', style.text)} />
          <p className="font-semibold text-gray-900 text-sm leading-snug">{campaign.name}</p>
        </div>
        <span className={cn('flex-shrink-0 flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full', style.text, 'bg-white border border-gray-200')}>
          <span className={cn('w-1.5 h-1.5 rounded-full', style.dot)} />
          {style.label}
        </span>
      </div>
      <p className="text-sm text-gray-700 leading-relaxed">{campaign.objective}</p>
      <div className="flex flex-wrap gap-3">
        <span className="flex items-center gap-1 text-xs text-gray-500">
          <Radio className="w-3 h-3" />
          <span className="font-medium">Kênh:</span> {campaign.channel}
        </span>
        <span className="flex items-center gap-1 text-xs text-gray-500">
          <Target className="w-3 h-3" />
          <span className="font-medium">Đối tượng:</span> {campaign.target}
        </span>
      </div>

      {/* Cost / Manpower / Timeline */}
      {(campaign.estimatedBudget || campaign.manpower || campaign.timeline) && (
        <div className="bg-white/70 rounded-lg p-3 grid grid-cols-1 gap-2 border border-gray-100">
          {campaign.estimatedBudget && (
            <div className="flex items-start gap-2 text-xs">
              <DollarSign className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />
              <span className="text-gray-500 font-medium w-20 flex-shrink-0">Ngân sách:</span>
              <span className="text-gray-800 font-semibold">{campaign.estimatedBudget}</span>
            </div>
          )}
          {campaign.manpower && (
            <div className="flex items-start gap-2 text-xs">
              <UserCheck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0 mt-0.5" />
              <span className="text-gray-500 font-medium w-20 flex-shrink-0">Nhân lực:</span>
              <span className="text-gray-800">{campaign.manpower}</span>
            </div>
          )}
          {campaign.timeline && (
            <div className="flex items-start gap-2 text-xs">
              <Clock className="w-3.5 h-3.5 text-purple-600 flex-shrink-0 mt-0.5" />
              <span className="text-gray-500 font-medium w-20 flex-shrink-0">Timeline:</span>
              <span className="text-gray-800">{campaign.timeline}</span>
            </div>
          )}
        </div>
      )}

      {/* Detailed Steps */}
      {campaign.detailedSteps && campaign.detailedSteps.length > 0 && (
        <div className="border-t border-gray-200 pt-2">
          <div className="flex items-center gap-1 mb-2">
            <ListChecks className="w-3.5 h-3.5 text-indigo-500" />
            <span className="text-xs font-semibold text-indigo-700">Kế hoạch triển khai chi tiết</span>
          </div>
          <ol className="space-y-1.5">
            {campaign.detailedSteps.map((step, idx) => (
              <li key={idx} className="flex gap-2 text-xs text-gray-700 leading-relaxed">
                <span className="flex-shrink-0 w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 text-[9px] font-bold flex items-center justify-center mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {campaign.expectedImpact && campaign.expectedImpact.length > 0 && (
        <div className="border-t border-gray-200 pt-2">
          <div className="flex items-center gap-1 mb-2">
            <Activity className="w-3 h-3 text-indigo-500" />
            <span className="text-xs font-semibold text-indigo-600">Dự đoán hiệu quả</span>
          </div>
          <div className="flex flex-col gap-1.5">
            {campaign.expectedImpact.map((impact, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs">
                <span className="text-gray-500">{impact.metric}</span>
                <span className={cn(
                  'font-bold flex items-center gap-0.5',
                  impact.isPositive ? 'text-emerald-600' : 'text-red-500'
                )}>
                  {impact.direction === 'up' ? <TrendingUp className="w-3 h-3" /> : impact.direction === 'down' ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                  {impact.change}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="pt-1">
        <button
          onClick={() => onCreateCampaign(campaign)}
          className="btn-secondary w-full text-sm"
        >
          Tạo chiến dịch từ gợi ý
        </button>
      </div>
    </div>
  );
}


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

  const handleCreateCampaign = (campaign: AICampaignSuggestion) => {
    localStorage.setItem(CAMPAIGN_DRAFT_STORAGE_KEY, JSON.stringify(campaign));
    navigate('/campaigns?fromAI=1');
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

      {/* Campaign Suggestions */}
      {analysis.campaignSuggestions && analysis.campaignSuggestions.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Megaphone className="w-5 h-5 text-orange-500" />
            <h2 className="font-semibold text-gray-900">Gợi ý chiến dịch kinh doanh</h2>
            <span className="ml-auto text-xs text-gray-400 italic">Bao gồm chi phí · nhân lực · timeline</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analysis.campaignSuggestions.map((c, i) => (
              <CampaignCard key={i} campaign={c} onCreateCampaign={handleCreateCampaign} />
            ))}
          </div>
        </div>
      )}

      {/* Action Plans */}
      {analysis.actionPlans && analysis.actionPlans.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <ListChecks className="w-5 h-5 text-indigo-600" />
            <h2 className="font-semibold text-gray-900">Kế hoạch hành động ưu tiên</h2>
            <span className="ml-auto text-xs text-gray-400 italic">Sắp xếp theo thứ tự ưu tiên triển khai</span>
          </div>
          <div className="space-y-4">
            {analysis.actionPlans.map((plan: AIActionPlan) => (
              <div key={plan.step} className="border border-gray-200 rounded-xl p-4 hover:border-indigo-200 transition-colors">
                <div className="flex items-start gap-3 mb-3">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-600 text-white text-sm font-bold flex items-center justify-center">
                    {plan.step}
                  </span>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">{plan.title}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{plan.owner}</p>
                  </div>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed mb-3 pl-11">{plan.description}</p>
                <div className="pl-11 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="flex items-start gap-1.5 bg-green-50 rounded-lg p-2">
                    <DollarSign className="w-3.5 h-3.5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-medium">Chi phí ước tính</p>
                      <p className="text-xs font-semibold text-green-700">{plan.estimatedCost}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5 bg-blue-50 rounded-lg p-2">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-medium">Nhân lực</p>
                      <p className="text-xs font-semibold text-blue-700">{plan.manpower}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-1.5 bg-purple-50 rounded-lg p-2">
                    <Clock className="w-3.5 h-3.5 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-medium">Timeline</p>
                      <p className="text-xs font-semibold text-purple-700">{plan.timeline}</p>
                    </div>
                  </div>
                </div>
                <div className="pl-11 mt-2 bg-gray-50 rounded-lg p-2">
                  <p className="text-[10px] text-gray-500 font-medium mb-0.5">KPI mục tiêu</p>
                  <p className="text-xs text-gray-800 font-medium">{plan.kpi}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Macro & Micro Context */}
      {(analysis.macroContext || analysis.microContext) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {analysis.macroContext && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Globe className="w-5 h-5 text-teal-600" />
                <h2 className="font-semibold text-gray-900">Bối cảnh kinh tế vĩ mô</h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{analysis.macroContext}</p>
            </div>
          )}
          {analysis.microContext && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <Microscope className="w-5 h-5 text-rose-600" />
                <h2 className="font-semibold text-gray-900">Phân tích vi mô</h2>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">{analysis.microContext}</p>
            </div>
          )}
        </div>
      )}

      {/* Competitor Benchmarks */}
      {analysis.competitorInsights && analysis.competitorInsights.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <GitCompareArrows className="w-5 h-5 text-amber-600" />
            <h2 className="font-semibold text-gray-900">So sánh với chuẩn ngành</h2>
            <span className="ml-auto text-xs text-gray-400 italic">Benchmark thị trường Việt Nam 2026</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left text-xs font-semibold text-gray-500 pb-2 pr-4">Chỉ số</th>
                  <th className="text-center text-xs font-semibold text-gray-500 pb-2 px-4">TB ngành</th>
                  <th className="text-center text-xs font-semibold text-gray-500 pb-2 px-4">Của bạn</th>
                  <th className="text-left text-xs font-semibold text-gray-500 pb-2 px-4">Đánh giá</th>
                  <th className="text-left text-xs font-semibold text-gray-500 pb-2 pl-4">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {analysis.competitorInsights.map((item, i) => {
                  const isLeading = item.gap.includes('Dẫn đầu') || item.gap.includes('Top') || item.gap.includes('Tốt hơn');
                  return (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="py-2.5 pr-4 font-medium text-gray-900 text-xs">{item.benchmark}</td>
                      <td className="py-2.5 px-4 text-center text-xs text-gray-500">{item.industryAvg}</td>
                      <td className="py-2.5 px-4 text-center">
                        <span className={cn('text-xs font-bold', isLeading ? 'text-emerald-600' : 'text-amber-600')}>
                          {item.yourValue}
                        </span>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className={cn(
                          'inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-medium',
                          isLeading ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                        )}>
                          {isLeading ? '✓' : '△'} {item.gap}
                        </span>
                      </td>
                      <td className="py-2.5 pl-4 text-xs text-gray-600">{item.recommendation}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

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
