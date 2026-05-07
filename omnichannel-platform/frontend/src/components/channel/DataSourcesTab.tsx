import { useState, useEffect, useCallback } from 'react';
import {
  Globe, FileText, Plus, Trash2, RefreshCw,
  CheckCircle, AlertCircle, Clock, Loader2, Upload, Eye, EyeOff,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { dataSourceApi } from '../../services/api';
import Modal from '../common/Modal';

// ── Types ───────────────────────────────────────────────────────────────────

type SourceType   = 'URL' | 'TEXT' | 'FILE';
type SourceStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

interface DataSource {
  id: string;
  name: string;
  type: SourceType;
  sourceUrl: string | null;
  status: SourceStatus;
  chunkCount: number;
  errorMsg: string | null;
  uploadedBy: string | null;
  uploadedAt: string | null;
  isActive: boolean | null;
  createdAt: string;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

const StatusIcon = ({ status }: { status: SourceStatus }) => {
  switch (status) {
    case 'READY':      return <CheckCircle className="w-4 h-4 text-green-500" />;
    case 'FAILED':     return <AlertCircle className="w-4 h-4 text-red-500" />;
    case 'PROCESSING': return <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />;
    default:           return <Clock className="w-4 h-4 text-gray-400" />;
  }
};

const statusLabel: Record<SourceStatus, string> = {
  PENDING:    'Chờ xử lý',
  PROCESSING: 'Đang xử lý',
  READY:      'Sẵn sàng',
  FAILED:     'Lỗi',
};

// ── Component ────────────────────────────────────────────────────────────────

export default function DataSourcesTab() {
  const [sources, setSources]     = useState<DataSource[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving]       = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    type: 'URL' as SourceType,
    sourceUrl: '',
    textContent: '',
    crawlSite: false,
    maxPages: 10,
    file: null as File | null,
  });

  const load = useCallback(async () => {
    try {
      const res = await dataSourceApi.list();
      setSources(res.data?.data ?? []);
    } catch {
      toast.error('Không thể tải danh sách nguồn dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Poll sources that are PENDING / PROCESSING
  useEffect(() => {
    const hasPending = sources.some(
      (s) => s.status === 'PENDING' || s.status === 'PROCESSING',
    );
    if (!hasPending) return;
    const timer = setInterval(load, 4000);
    return () => clearInterval(timer);
  }, [sources, load]);

  const handleCreate = async () => {
    if (!form.name.trim()) { toast.error('Vui lòng nhập tên nguồn dữ liệu'); return; }
    if (form.type === 'URL' && !form.sourceUrl.trim()) {
      toast.error('Vui lòng nhập URL'); return;
    }
    if (form.type === 'TEXT' && !form.textContent.trim()) {
      toast.error('Vui lòng nhập nội dung văn bản'); return;
    }
    if (form.type === 'FILE' && !form.file) {
      toast.error('Vui lòng chọn file'); return;
    }
    setSaving(true);
    try {
      if (form.type === 'FILE' && form.file) {
        await dataSourceApi.upload(form.name.trim(), form.file);
      } else if (form.type === 'URL' && form.crawlSite) {
        await dataSourceApi.crawlSite({
          name: form.name.trim(),
          rootUrl: form.sourceUrl.trim(),
          maxPages: Math.max(1, Math.min(30, Number(form.maxPages) || 10)),
        });
      } else {
        await dataSourceApi.create({
          name: form.name.trim(),
          type: form.type,
          sourceUrl: form.type === 'URL' ? form.sourceUrl.trim() : null,
          textContent: form.type === 'TEXT' ? form.textContent.trim() : null,
        });
      }
      toast.success('Đã thêm nguồn dữ liệu – đang xử lý...');
      setShowModal(false);
      setForm({
        name: '',
        type: 'URL',
        sourceUrl: '',
        textContent: '',
        crawlSite: false,
        maxPages: 10,
        file: null,
      });
      load();
    } catch {
      toast.error('Thêm nguồn dữ liệu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Xoá nguồn dữ liệu này? Chatbot sẽ không còn dùng nội dung này.')) return;
    try {
      await dataSourceApi.delete(id);
      toast.success('Đã xoá');
      setSources((prev) => prev.filter((s) => s.id !== id));
    } catch {
      toast.error('Xoá thất bại');
    }
  };

  const handleRecrawl = async (id: string) => {
    try {
      await dataSourceApi.recrawl(id);
      toast.success('Đang thu thập lại...');
      load();
    } catch {
      toast.error('Không thể khởi động lại thu thập');
    }
  };

  const handleToggleActive = async (id: string, currentActive: boolean | null) => {
    try {
      const newActive = !currentActive;
      await dataSourceApi.toggleActive(id, newActive);
      toast.success(newActive ? 'Bật nguồn dữ liệu' : 'Tắt nguồn dữ liệu');
      setSources((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, isActive: newActive } : s,
        ),
      );
    } catch {
      toast.error('Không thể cập nhật trạng thái');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Nguồn dữ liệu Chatbot</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            Thêm URL, nội dung văn bản để chatbot trả lời dựa trên thông tin doanh nghiệp của bạn.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Thêm nguồn
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center h-24">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      ) : sources.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <Globe className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm">Chưa có nguồn dữ liệu nào.</p>
          <p className="text-gray-400 text-xs mt-1">
            Thêm URL trang web hoặc nội dung văn bản để chatbot sử dụng khi trả lời khách hàng.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
          {sources.map((src) => (
            <div key={src.id} className="flex items-start gap-3 p-4 bg-white hover:bg-gray-50">
              {/* Icon */}
              <div className="mt-0.5">
                {src.type === 'URL'
                  ? <Globe className="w-5 h-5 text-blue-400" />
                  : <FileText className="w-5 h-5 text-purple-400" />}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-gray-900 text-sm truncate">{src.name}</span>
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full
                    ${src.status === 'READY'      ? 'bg-green-50 text-green-700'
                    : src.status === 'FAILED'     ? 'bg-red-50 text-red-700'
                    : src.status === 'PROCESSING' ? 'bg-blue-50 text-blue-700'
                    : 'bg-gray-100 text-gray-500'}`}>
                    <StatusIcon status={src.status} />
                    {statusLabel[src.status]}
                  </span>
                  {src.isActive === false && (
                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                      <EyeOff className="w-3 h-3" /> Tắt
                    </span>
                  )}
                </div>
                {src.sourceUrl && src.sourceUrl.startsWith('http') && (
                  <a
                    href={src.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-500 hover:underline truncate block mt-0.5"
                  >
                    {src.sourceUrl}
                  </a>
                )}
                {src.sourceUrl && !src.sourceUrl.startsWith('http') && (
                  <p className="text-xs text-gray-500 truncate mt-0.5">{src.sourceUrl}</p>
                )}
                <div className="text-xs text-gray-400 mt-1">
                  {src.chunkCount > 0 && <span>{src.chunkCount} đoạn văn bản</span>}
                  {src.errorMsg && (
                    <span className="text-red-500 ml-2">{src.errorMsg}</span>
                  )}
                  {src.uploadedBy && (
                    <span className="ml-2">• Thêm bởi: <span className="text-gray-600">{src.uploadedBy}</span></span>
                  )}
                  {src.uploadedAt && (
                    <span className="ml-2">• {new Date(src.uploadedAt).toLocaleDateString('vi-VN')}</span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleToggleActive(src.id, src.isActive)}
                  title={src.isActive === false ? 'Bật' : 'Tắt'}
                  className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-gray-700"
                >
                  {src.isActive === false ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
                {src.type === 'URL' && (
                  <button
                    onClick={() => handleRecrawl(src.id)}
                    title="Thu thập lại"
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-blue-600"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => handleDelete(src.id)}
                  title="Xoá"
                  className="p-1.5 rounded hover:bg-gray-100 text-gray-500 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title="Thêm nguồn dữ liệu"
        size="md"
      >
        <div className="space-y-4">
          {/* Type selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loại nguồn</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['URL', 'TEXT', 'FILE'] as SourceType[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setForm((f) => ({ ...f, type: t }))}
                  className={`flex items-center gap-2 p-3 rounded-lg border text-sm transition
                    ${form.type === t
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'}`}
                >
                  {t === 'URL'
                    ? <Globe className="w-4 h-4" />
                    : t === 'TEXT' ? <FileText className="w-4 h-4" />
                      : <Upload className="w-4 h-4" />}
                  {t === 'URL' ? 'Trang web / URL' : t === 'TEXT' ? 'Văn bản thủ công' : 'File PDF/DOCX'}
                </button>
              ))}
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tên nguồn dữ liệu <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ví dụ: Trang giới thiệu sản phẩm, Chính sách đổi trả..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* URL input */}
          {form.type === 'URL' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                URL trang web <span className="text-red-500">*</span>
              </label>
              <input
                type="url"
                value={form.sourceUrl}
                onChange={(e) => setForm((f) => ({ ...f, sourceUrl: e.target.value }))}
                placeholder="https://example.com/chinh-sach"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-400 mt-1">
                Hệ thống sẽ tự động thu thập nội dung từ trang này.
              </p>
              <label className="inline-flex items-center gap-2 mt-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.crawlSite}
                  onChange={(e) => setForm((f) => ({ ...f, crawlSite: e.target.checked }))}
                />
                Crawl nhiều trang trong cùng website
              </label>
              {form.crawlSite && (
                <div className="mt-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Số trang tối đa (1-30)</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={form.maxPages}
                    onChange={(e) => setForm((f) => ({ ...f, maxPages: Number(e.target.value) }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}
            </div>
          )}

          {/* Text content */}
          {form.type === 'TEXT' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nội dung <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={8}
                value={form.textContent}
                onChange={(e) => setForm((f) => ({ ...f, textContent: e.target.value }))}
                placeholder="Dán nội dung chính sách, thông tin khuyến mãi, mô tả sản phẩm... vào đây."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          )}

          {form.type === 'FILE' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                File <span className="text-red-500">*</span>
              </label>
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,.csv"
                onChange={(e) => setForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              />
              <p className="text-xs text-gray-400 mt-1">Hỗ trợ PDF, DOCX, TXT, MD, CSV</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Huỷ
            </button>
            <button
              onClick={handleCreate}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Thêm nguồn
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
