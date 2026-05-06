import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Trash2, Eye, ChevronRight, BarChart3, MessageSquare, Ticket, Users, Star } from 'lucide-react';
import { AIAnalysis, AIAnalysisTab } from '../../types';
import { loadAllAnalyses, deleteAnalysis } from '../../utils/aiAnalysisStore';
import EmptyState from '../../components/common/EmptyState';
import { cn } from '../../utils/cn';
import toast from 'react-hot-toast';

const TAB_ICONS: Record<AIAnalysisTab, React.ReactNode> = {
  Overview: <BarChart3 className="w-4 h-4" />,
  Conversations: <MessageSquare className="w-4 h-4" />,
  Tickets: <Ticket className="w-4 h-4" />,
  Agents: <Users className="w-4 h-4" />,
  CSAT: <Star className="w-4 h-4" />,
};

const TAB_COLORS: Record<AIAnalysisTab, string> = {
  Overview: 'bg-blue-100 text-blue-700',
  Conversations: 'bg-purple-100 text-purple-700',
  Tickets: 'bg-orange-100 text-orange-700',
  Agents: 'bg-green-100 text-green-700',
  CSAT: 'bg-yellow-100 text-yellow-700',
};

const SCORE_COLOR: Record<string, string> = {
  Excellent: 'text-green-600 bg-green-50 border-green-200',
  Good: 'text-blue-600 bg-blue-50 border-blue-200',
  Average: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  'Needs Attention': 'text-red-600 bg-red-50 border-red-200',
};

const ANALYSES_PAGE_SIZE = 12;

function ScoreRing({ score, label }: { score: number; label: string }) {
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const progress = circumference * (1 - score / 100);

  const ringColor =
    score >= 85 ? '#16a34a' : score >= 70 ? '#2563eb' : score >= 55 ? '#ca8a04' : '#dc2626';

  return (
    <div className="relative flex-shrink-0">
      <svg width={72} height={72} className="-rotate-90">
        <circle cx={36} cy={36} r={r} fill="none" stroke="#e5e7eb" strokeWidth={5} />
        <circle
          cx={36} cy={36} r={r} fill="none"
          stroke={ringColor} strokeWidth={5}
          strokeDasharray={circumference}
          strokeDashoffset={progress}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-base font-bold text-gray-900" style={{ color: ringColor }}>{score}</span>
        <span className="text-[9px] text-gray-500 leading-tight text-center">{label}</span>
      </div>
    </div>
  );
}

export default function AIAnalyses() {
  const navigate = useNavigate();
  const [analyses, setAnalyses] = useState<AIAnalysis[]>([]);
  const [filterTab, setFilterTab] = useState<AIAnalysisTab | ''>('');
  const [analysisPage, setAnalysisPage] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const load = () => setAnalyses(loadAllAnalyses());

  useEffect(() => { load(); }, []);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteAnalysis(id);
    load();
    toast.success('Đã xóa phân tích');
  };

  const displayed = useMemo(
    () => (filterTab ? analyses.filter((a) => a.tab === filterTab) : analyses),
    [analyses, filterTab]
  );

  const visibleCount = (analysisPage + 1) * ANALYSES_PAGE_SIZE;
  const visibleAnalyses = displayed.slice(0, visibleCount);
  const hasMore = visibleAnalyses.length < displayed.length;

  const tabs: (AIAnalysisTab | '')[] = ['', 'Overview', 'Conversations', 'Tickets', 'Agents', 'CSAT'];

  useEffect(() => {
    setAnalysisPage(0);
  }, [filterTab]);

  useEffect(() => {
    if (!hasMore || loadingMore) {
      return;
    }

    const sentinel = loadMoreRef.current;
    if (!sentinel) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || loadingMore || !hasMore) {
          return;
        }

        setLoadingMore(true);
        setTimeout(() => {
          setAnalysisPage((prev) => prev + 1);
          setLoadingMore(false);
        }, 120);
      },
      { root: null, rootMargin: '160px 0px', threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, loadingMore]);

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Brain className="w-7 h-7 text-purple-600" />
            Phân tích AI
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Lịch sử các báo cáo phân tích tự động từ AI — {analyses.length} báo cáo
          </p>
        </div>
        <button
          onClick={() => navigate('/reports')}
          className="btn-primary flex items-center gap-2"
        >
          <Brain className="w-4 h-4" />
          Tạo phân tích mới
        </button>
      </div>

      {/* Tab filter */}
      <div className="flex gap-1 flex-wrap">
        {tabs.map(tab => (
          <button
            key={tab || 'all'}
            onClick={() => setFilterTab(tab as AIAnalysisTab | '')}
            className={cn(
              'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5',
              filterTab === tab
                ? 'bg-purple-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            )}
          >
            {tab ? TAB_ICONS[tab as AIAnalysisTab] : <BarChart3 className="w-4 h-4" />}
            {tab || 'Tất cả'}
          </button>
        ))}
      </div>

      {/* List */}
      {displayed.length === 0 ? (
        <EmptyState
          title="Chưa có phân tích nào"
          description="Vào trang Reports và nhấn 'Phân tích AI' để tạo báo cáo đầu tiên"
          className="py-20"
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {visibleAnalyses.map((analysis) => (
              <div
                key={analysis.id}
                onClick={() => navigate(`/reports/analyses/${analysis.id}`)}
                className="card hover:shadow-md cursor-pointer transition-all border border-gray-100 hover:border-purple-200"
              >
                <div className="flex items-start gap-4">
                  <ScoreRing score={analysis.overallScore} label={analysis.scoreLabel} />

                  <div className="flex-1 min-w-0">
                    {/* Badges */}
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium', TAB_COLORS[analysis.tab])}>
                        {TAB_ICONS[analysis.tab]}
                        {analysis.tab}
                      </span>
                      <span className={cn('px-2 py-0.5 rounded-full text-xs font-semibold border', SCORE_COLOR[analysis.scoreLabel])}>
                        {analysis.scoreLabel}
                      </span>
                      <span className="text-xs text-gray-400">{analysis.dateRangeLabel}</span>
                    </div>

                    {/* Title */}
                    <h3 className="font-semibold text-gray-900 text-sm leading-snug mb-1.5 line-clamp-1">
                      {analysis.title}
                    </h3>

                    {/* Summary preview */}
                    <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                      {analysis.summary}
                    </p>

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-gray-400">
                        {new Date(analysis.createdAt).toLocaleString('vi-VN', {
                          year: 'numeric', month: '2-digit', day: '2-digit',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); navigate(`/reports/analyses/${analysis.id}`); }}
                          className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title="Xem chi tiết"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(analysis.id, e)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <ChevronRight className="w-4 h-4 text-gray-300" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div ref={loadMoreRef} className="flex items-center justify-center py-2 min-h-8">
            {loadingMore && <span className="text-xs text-gray-400">Đang tải thêm...</span>}
          </div>

          {!hasMore && visibleAnalyses.length > 0 && (
            <p className="text-center text-xs text-gray-400">Đã hiển thị tất cả báo cáo</p>
          )}
        </div>
      )}
    </div>
  );
}
