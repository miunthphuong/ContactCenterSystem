import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Globe, FileText, Plus, Trash2, RefreshCw, ToggleLeft, ToggleRight,
  CheckCircle, AlertCircle, Clock, Loader2, Upload, Pencil,
  X, Link2, FilePlus2, Zap, Plus as PlusIcon,
} from 'lucide-react';
import 'quill/dist/quill.snow.css';
import toast from 'react-hot-toast';
import { dataSourceApi } from '../../services/api';
import Modal from '../common/Modal';

// ── Types ───────────────────────────────────────────────────────────────────

type SourceType   = 'URL' | 'TEXT' | 'FILE' | 'API_JSON';
type SourceStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

interface DataSource {
  id: string;
  name: string;
  type: SourceType;
  sourceUrl: string | null;
  status: SourceStatus;
  chunkCount: number;
  errorMsg: string | null;
  originalContent: string | null;
  uploadedBy: string | null;
  uploadedAt: string | null;
  isActive: boolean | null;
  createdAt: string;
  updatedAt: string;
  apiUrl: string | null;
  apiMethod: string | null;
  apiHeaders: string | null;
  apiBody: string | null;
  apiJsonPath: string | null;
}

interface UrlRow { id: number; name: string; url: string; crawlSite: boolean; maxPages: number; }
interface FileRow { id: number; file: File; name: string; }
interface HeaderRow { id: number; key: string; value: string; }

// ── Rich Text Editor (Quill v2) ──────────────────────────────────────────────

interface RichEditorProps { value: string; onChange: (v: string) => void; placeholder?: string; }

function RichTextEditor({ value, onChange, placeholder = '' }: RichEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef     = useRef<any>(null);
  const onChangeRef  = useRef(onChange);
  const suppressRef  = useRef(false);

  useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return;
    import('quill').then(({ default: Quill }) => {
      if (!containerRef.current || quillRef.current) return;
      const q = new Quill(containerRef.current, {
        theme: 'snow',
        placeholder,
        modules: {
          toolbar: [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ list: 'ordered' }, { list: 'bullet' }],
            [{ indent: '-1' }, { indent: '+1' }],
            ['link', 'clean'],
          ],
        },
      });
      quillRef.current = q;
      if (value) { suppressRef.current = true; q.clipboard.dangerouslyPasteHTML(value); suppressRef.current = false; }
      q.on('text-change', () => { if (!suppressRef.current) onChangeRef.current(q.root.innerHTML); });
    });
    return () => { quillRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      <div ref={containerRef} style={{ minHeight: 220 }} />
    </div>
  );
}

// ── Status / helpers ─────────────────────────────────────────────────────────

const StatusIcon = ({ status }: { status: SourceStatus }) => {
  switch (status) {
    case 'READY':      return <CheckCircle className="w-3.5 h-3.5 text-green-500" />;
    case 'FAILED':     return <AlertCircle className="w-3.5 h-3.5 text-red-500" />;
    case 'PROCESSING': return <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin" />;
    default:           return <Clock className="w-3.5 h-3.5 text-gray-400" />;
  }
};

const statusLabel: Record<SourceStatus, string> = { PENDING: 'Chờ xử lý', PROCESSING: 'Đang xử lý', READY: 'Sẵn sàng', FAILED: 'Lỗi' };
const statusColor: Record<SourceStatus, string> = {
  READY:      'bg-green-50 text-green-700 border-green-100',
  FAILED:     'bg-red-50 text-red-700 border-red-100',
  PROCESSING: 'bg-blue-50 text-blue-700 border-blue-100',
  PENDING:    'bg-gray-50 text-gray-500 border-gray-200',
};

function getInitials(email: string | null): string {
  if (!email) return '?';
  return email.split('@')[0].split(/[._-]/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

function fmtDate(dt: string | null) {
  if (!dt) return '';
  try { return new Date(dt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return ''; }
}

let _rid = 1;
const nid = () => ++_rid;
const emptyUrl = (): UrlRow => ({ id: nid(), name: '', url: '', crawlSite: false, maxPages: 10 });
const emptyHeader = (): HeaderRow => ({ id: nid(), key: '', value: '' });

// ── Component ────────────────────────────────────────────────────────────────

export default function DataSourcesTab() {
  const [sources, setSources]     = useState<DataSource[]>([]);
  const [loading, setLoading]     = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving]       = useState(false);

  // Create form
  const [activeTab, setActiveTab]     = useState<SourceType>('URL');
  const [urlRows, setUrlRows]         = useState<UrlRow[]>([emptyUrl()]);
  const [fileRows, setFileRows]       = useState<FileRow[]>([]);
  const [textName, setTextName]       = useState('');
  const [richContent, setRichContent] = useState('');

  // API JSON form state
  const [apiName, setApiName]         = useState('');
  const [apiUrl, setApiUrl]           = useState('');
  const [apiMethod, setApiMethod]     = useState<'GET' | 'POST'>('GET');
  const [apiHeaders, setApiHeaders]   = useState<HeaderRow[]>([emptyHeader()]);
  const [apiBody, setApiBody]         = useState('');
  const [apiJsonPath, setApiJsonPath] = useState('');

  // Edit
  const [editTarget, setEditTarget]   = useState<DataSource | null>(null);
  const [editName, setEditName]       = useState('');
  const [editContent, setEditContent] = useState('');
  const [editApiHeaders, setEditApiHeaders] = useState<HeaderRow[]>([]);
  const [editApiBody, setEditApiBody] = useState('');
  const [editApiJsonPath, setEditApiJsonPath] = useState('');
  const [editApiUrl, setEditApiUrl]   = useState('');
  const [editApiMethod, setEditApiMethod] = useState<'GET' | 'POST'>('GET');
  const [editSaving, setEditSaving]   = useState(false);

  const load = useCallback(async () => {
    try { const res = await dataSourceApi.list(); setSources(res.data?.data ?? []); }
    catch { toast.error('Không thể tải danh sách nguồn dữ liệu'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const hp = sources.some((s) => s.status === 'PENDING' || s.status === 'PROCESSING');
    if (!hp) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [sources, load]);

  const resetCreate = () => {
    setUrlRows([emptyUrl()]); setFileRows([]); setTextName(''); setRichContent(''); setActiveTab('URL');
    setApiName(''); setApiUrl(''); setApiMethod('GET'); setApiHeaders([emptyHeader()]); setApiBody(''); setApiJsonPath('');
  };

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleCreate = async () => {
    setSaving(true);
    try {
      if (activeTab === 'URL') {
        const valid = urlRows.filter((r) => r.url.trim());
        if (!valid.length) { toast.error('Vui lòng nhập ít nhất một URL'); setSaving(false); return; }
        await Promise.all(valid.map((r) => {
          const name = r.name.trim() || (() => { try { return new URL(r.url.trim()).hostname; } catch { return r.url.trim(); } })();
          return r.crawlSite
            ? dataSourceApi.crawlSite({ name, rootUrl: r.url.trim(), maxPages: Math.min(30, r.maxPages || 10) })
            : dataSourceApi.create({ name, type: 'URL', sourceUrl: r.url.trim() });
        }));
        toast.success(`Đã thêm ${valid.length} URL – đang xử lý...`);
      } else if (activeTab === 'FILE') {
        if (!fileRows.length) { toast.error('Vui lòng chọn ít nhất một file'); setSaving(false); return; }
        await Promise.all(fileRows.map((r) => dataSourceApi.upload(r.name.trim() || r.file.name, r.file)));
        toast.success(`Đã thêm ${fileRows.length} file – đang xử lý...`);
      } else if (activeTab === 'API_JSON') {
        if (!apiName.trim()) { toast.error('Vui lòng nhập tên'); setSaving(false); return; }
        if (!apiUrl.trim()) { toast.error('Vui lòng nhập API URL'); setSaving(false); return; }
        const headersObj: Record<string, string> = {};
        apiHeaders.filter((h) => h.key.trim()).forEach((h) => { headersObj[h.key.trim()] = h.value; });
        await dataSourceApi.createApiJson({
          name: apiName.trim(),
          type: 'API_JSON',
          apiUrl: apiUrl.trim(),
          apiMethod,
          apiHeaders: Object.keys(headersObj).length ? JSON.stringify(headersObj) : undefined,
          apiBody: apiMethod === 'POST' && apiBody.trim() ? apiBody.trim() : undefined,
          apiJsonPath: apiJsonPath.trim() || undefined,
        });
        toast.success('Đã thêm nguồn API JSON – đang xử lý...');
      } else {
        if (!textName.trim()) { toast.error('Vui lòng nhập tên'); setSaving(false); return; }
        const stripped = richContent.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        if (!stripped) { toast.error('Vui lòng nhập nội dung'); setSaving(false); return; }
        await dataSourceApi.create({ name: textName.trim(), type: 'TEXT', textContent: richContent });
        toast.success('Đã thêm nguồn văn bản – đang xử lý...');
      }
      setShowCreate(false); resetCreate(); load();
    } catch (err: any) {
      toast.error('Thêm thất bại: ' + (err?.response?.data?.message ?? err?.message ?? ''));
    } finally { setSaving(false); }
  };

  const openEdit = (src: DataSource) => {
    setEditTarget(src);
    setEditName(src.name);
    setEditContent(src.originalContent ?? '');
    if (src.type === 'API_JSON') {
      setEditApiUrl(src.apiUrl ?? '');
      setEditApiMethod((src.apiMethod as 'GET' | 'POST') ?? 'GET');
      setEditApiJsonPath(src.apiJsonPath ?? '');
      setEditApiBody(src.apiBody ?? '');
      try {
        const parsed = src.apiHeaders ? JSON.parse(src.apiHeaders) : {};
        setEditApiHeaders(Object.entries(parsed).map(([k, v]) => ({ id: nid(), key: k, value: String(v) })));
      } catch {
        setEditApiHeaders([emptyHeader()]);
      }
    }
  };

  const handleSaveEdit = async () => {
    if (!editTarget || !editName.trim()) { toast.error('Tên không được trống'); return; }
    setEditSaving(true);
    try {
      const payload: Record<string, unknown> = { name: editName.trim() };
      if (editTarget.type === 'TEXT') payload.textContent = editContent;
      if (editTarget.type === 'API_JSON') {
        payload.apiUrl = editApiUrl.trim();
        payload.apiMethod = editApiMethod;
        const headersObj: Record<string, string> = {};
        editApiHeaders.filter((h) => h.key.trim()).forEach((h) => { headersObj[h.key.trim()] = h.value; });
        payload.apiHeaders = Object.keys(headersObj).length ? JSON.stringify(headersObj) : '';
        payload.apiBody = editApiBody.trim();
        payload.apiJsonPath = editApiJsonPath.trim();
      }
      const res = await dataSourceApi.update(editTarget.id, payload);
      const updated: DataSource = res.data?.data;
      setSources((prev) => prev.map((s) => (s.id === editTarget.id ? updated : s)));
      toast.success('Đã cập nhật'); setEditTarget(null);
    } catch { toast.error('Cập nhật thất bại'); }
    finally { setEditSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Xoá nguồn dữ liệu này?')) return;
    try { await dataSourceApi.delete(id); toast.success('Đã xoá'); setSources((prev) => prev.filter((s) => s.id !== id)); }
    catch { toast.error('Xoá thất bại'); }
  };

  const handleRecrawl = async (id: string) => {
    try { await dataSourceApi.recrawl(id); toast.success('Đang thu thập lại...'); load(); }
    catch { toast.error('Không thể khởi động lại'); }
  };

  const handleToggle = async (id: string, current: boolean | null) => {
    const next = !current;
    try {
      await dataSourceApi.toggleActive(id, next);
      toast.success(next ? 'Bật nguồn dữ liệu – AI sẽ sử dụng' : 'Tắt nguồn dữ liệu – AI bỏ qua');
      setSources((prev) => prev.map((s) => (s.id === id ? { ...s, isActive: next } : s)));
    } catch { toast.error('Cập nhật thất bại'); }
  };

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rows: FileRow[] = Array.from(e.target.files ?? []).map((f) => ({ id: nid(), file: f, name: f.name.replace(/\.[^.]+$/, '') }));
    setFileRows((prev) => [...prev, ...rows]);
    e.target.value = '';
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900">Nguồn dữ liệu Chatbot</h3>
          <p className="text-sm text-gray-500 mt-0.5">Quản lý thông tin doanh nghiệp giúp chatbot trả lời chính xác hơn.</p>
        </div>
        <button onClick={() => { resetCreate(); setShowCreate(true); }}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition">
          <Plus className="w-4 h-4" /> Thêm nguồn
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center h-24"><Loader2 className="w-6 h-6 animate-spin text-blue-500" /></div>
      ) : sources.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
          <Globe className="w-10 h-10 text-gray-300 mx-auto mb-2" />
          <p className="text-gray-500 text-sm">Chưa có nguồn dữ liệu nào.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
          {sources.map((src) => {
            const inactive = src.isActive === false;
            return (
              <div key={src.id} className={`flex items-start gap-3 p-4 transition hover:bg-gray-50 ${inactive ? 'opacity-50 bg-gray-50' : 'bg-white'}`}>
                {/* Type icon */}
                <div className="mt-0.5 shrink-0">
                  {src.type === 'URL' ? <Globe className="w-5 h-5 text-blue-400" />
                    : src.type === 'FILE' ? <FilePlus2 className="w-5 h-5 text-orange-400" />
                    : src.type === 'API_JSON' ? <Zap className="w-5 h-5 text-violet-400" />
                    : <FileText className="w-5 h-5 text-purple-400" />}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-medium text-sm ${inactive ? 'text-gray-400 line-through' : 'text-gray-900'}`}>{src.name}</span>
                    <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${statusColor[src.status]}`}>
                      <StatusIcon status={src.status} />{statusLabel[src.status]}
                    </span>
                    {inactive && (
                      <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 border border-gray-200">
                        Không dùng
                      </span>
                    )}
                  </div>

                  {src.sourceUrl?.startsWith('http') ? (
                    <a href={src.sourceUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-blue-500 hover:underline truncate block mt-0.5 max-w-sm">{src.sourceUrl}</a>
                  ) : src.sourceUrl ? (
                    <p className="text-xs text-gray-400 truncate mt-0.5">{src.sourceUrl}</p>
                  ) : null}

                  <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 mt-1.5">
                    {src.chunkCount > 0 && <span className="text-xs text-gray-500">{src.chunkCount} đoạn văn bản</span>}
                    {src.uploadedBy && (
                      <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                        <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 font-bold text-[9px] flex items-center justify-center shrink-0">
                          {getInitials(src.uploadedBy)}
                        </span>
                        <span className="truncate max-w-[140px]">{src.uploadedBy}</span>
                      </span>
                    )}
                    {src.uploadedAt && <span className="text-xs text-gray-400">{fmtDate(src.uploadedAt)}</span>}
                    {src.errorMsg && <span className="text-xs text-red-500">{src.errorMsg}</span>}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button onClick={() => handleToggle(src.id, src.isActive)}
                    title={inactive ? 'Bật – AI sẽ dùng dữ liệu này' : 'Tắt – AI bỏ qua dữ liệu này'}
                    className={`p-1 rounded transition ${inactive ? 'text-gray-400 hover:text-green-600 hover:bg-green-50' : 'text-green-600 hover:text-gray-400 hover:bg-gray-100'}`}>
                    {inactive ? <ToggleLeft className="w-7 h-7" /> : <ToggleRight className="w-7 h-7" />}
                  </button>
                  <button onClick={() => openEdit(src)} title="Chỉnh sửa"
                    className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition">
                    <Pencil className="w-4 h-4" />
                  </button>
                  {src.type === 'URL' && (
                    <button onClick={() => handleRecrawl(src.id)} title="Thu thập lại"
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-blue-600 transition">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  )}
                  {src.type === 'API_JSON' && (
                    <button onClick={() => handleRecrawl(src.id)} title="Lấy lại dữ liệu API"
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-violet-600 transition">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  )}
                  <button onClick={() => handleDelete(src.id)} title="Xoá"
                    className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600 transition">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── CREATE MODAL ─────────────────────────────────────────────────── */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Thêm nguồn dữ liệu" size="lg">
        <div className="space-y-5">
          {/* Tab */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            {([
              { type: 'URL' as SourceType,      icon: <Link2 className="w-4 h-4" />,    label: 'URL / Website' },
              { type: 'FILE' as SourceType,     icon: <Upload className="w-4 h-4" />,   label: 'File PDF/DOCX' },
              { type: 'TEXT' as SourceType,     icon: <FileText className="w-4 h-4" />, label: 'Văn bản' },
              { type: 'API_JSON' as SourceType, icon: <Zap className="w-4 h-4" />,      label: 'API JSON' },
            ]).map(({ type, icon, label }) => (
              <button key={type} onClick={() => setActiveTab(type)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition
                  ${activeTab === type ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {icon}{label}
              </button>
            ))}
          </div>

          {/* URL panel */}
          {activeTab === 'URL' && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">Thêm một hoặc nhiều URL. Mỗi URL tạo một nguồn dữ liệu riêng.</p>
              {urlRows.map((row, i) => (
                <div key={row.id} className="flex gap-2 items-start border border-gray-200 rounded-lg p-3">
                  <div className="flex-1 space-y-1.5">
                    <input type="text" value={row.name} placeholder={`Tên nguồn (VD: Trang chính sách ${i + 1})`}
                      onChange={(e) => setUrlRows((prev) => prev.map((r) => r.id === row.id ? { ...r, name: e.target.value } : r))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <input type="url" value={row.url} placeholder="https://example.com/chinh-sach"
                      onChange={(e) => setUrlRows((prev) => prev.map((r) => r.id === row.id ? { ...r, url: e.target.value } : r))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                    <div className="flex items-center gap-4">
                      <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer select-none">
                        <input type="checkbox" checked={row.crawlSite}
                          onChange={(e) => setUrlRows((prev) => prev.map((r) => r.id === row.id ? { ...r, crawlSite: e.target.checked } : r))} />
                        Crawl nhiều trang
                      </label>
                      {row.crawlSite && (
                        <label className="flex items-center gap-1.5 text-xs text-gray-600">
                          Số trang tối đa:
                          <input type="number" min={1} max={30} value={row.maxPages}
                            onChange={(e) => setUrlRows((prev) => prev.map((r) => r.id === row.id ? { ...r, maxPages: Number(e.target.value) } : r))}
                            className="w-16 border border-gray-300 rounded px-2 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </label>
                      )}
                    </div>
                  </div>
                  {urlRows.length > 1 && (
                    <button onClick={() => setUrlRows((prev) => prev.filter((r) => r.id !== row.id))}
                      className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500 shrink-0 mt-0.5">
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              <button onClick={() => setUrlRows((prev) => [...prev, emptyUrl()])}
                className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700">
                <Plus className="w-4 h-4" /> Thêm URL khác
              </button>
            </div>
          )}

          {/* FILE panel */}
          {activeTab === 'FILE' && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition">
                <Upload className="w-7 h-7 text-gray-400 mb-1" />
                <span className="text-sm text-gray-500">Kéo thả hoặc <span className="text-blue-600 font-medium">chọn nhiều file</span></span>
                <span className="text-xs text-gray-400 mt-0.5">PDF, DOCX, TXT, MD, CSV</span>
                <input type="file" multiple accept=".pdf,.docx,.txt,.md,.csv" className="hidden" onChange={onPickFiles} />
              </label>
              {fileRows.length > 0 && (
                <div className="space-y-2">
                  {fileRows.map((row) => (
                    <div key={row.id} className="flex items-center gap-2 p-2 border border-gray-200 rounded-lg">
                      <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="text-xs text-gray-500 w-28 truncate shrink-0">{row.file.name}</span>
                      <input type="text" value={row.name} placeholder="Tên nguồn..."
                        onChange={(e) => setFileRows((prev) => prev.map((r) => r.id === row.id ? { ...r, name: e.target.value } : r))}
                        className="flex-1 border border-gray-300 rounded-lg px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <button onClick={() => setFileRows((prev) => prev.filter((r) => r.id !== row.id))}
                        className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TEXT panel */}
          {activeTab === 'TEXT' && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên nguồn <span className="text-red-500">*</span></label>
                <input type="text" value={textName} onChange={(e) => setTextName(e.target.value)}
                  placeholder="Ví dụ: Chính sách bảo hành tháng 5"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung <span className="text-red-500">*</span></label>
                <RichTextEditor key="create-editor" value={richContent} onChange={setRichContent}
                  placeholder="Nhập chính sách, thông tin khuyến mãi, mô tả sản phẩm..." />
              </div>
            </div>
          )}

          {/* API JSON panel */}
          {activeTab === 'API_JSON' && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">Kết nối API bên ngoài để chatbot lấy dữ liệu JSON. Hệ thống sẽ gọi API và lưu kết quả vào knowledge base.</p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên nguồn <span className="text-red-500">*</span></label>
                <input type="text" value={apiName} onChange={(e) => setApiName(e.target.value)}
                  placeholder="Ví dụ: Danh sách sản phẩm ERP"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex gap-2">
                <div className="w-28 shrink-0">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Phương thức</label>
                  <select value={apiMethod} onChange={(e) => setApiMethod(e.target.value as 'GET' | 'POST')}
                    className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">API URL <span className="text-red-500">*</span></label>
                  <input type="url" value={apiUrl} onChange={(e) => setApiUrl(e.target.value)}
                    placeholder="https://api.example.com/products"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Headers <span className="text-xs font-normal text-gray-400">(key-value, dùng cho API key, Bearer token...)</span></label>
                <div className="space-y-1.5">
                  {apiHeaders.map((h) => (
                    <div key={h.id} className="flex gap-2 items-center">
                      <input type="text" placeholder="Header name" value={h.key}
                        onChange={(e) => setApiHeaders((prev) => prev.map((r) => r.id === h.id ? { ...r, key: e.target.value } : r))}
                        className="w-40 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <input type="text" placeholder="Value" value={h.value}
                        onChange={(e) => setApiHeaders((prev) => prev.map((r) => r.id === h.id ? { ...r, value: e.target.value } : r))}
                        className="flex-1 border border-gray-300 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <button onClick={() => setApiHeaders((prev) => prev.filter((r) => r.id !== h.id))}
                        className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <button onClick={() => setApiHeaders((prev) => [...prev, emptyHeader()])}
                    className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700">
                    <PlusIcon className="w-3 h-3" /> Thêm header
                  </button>
                </div>
              </div>
              {apiMethod === 'POST' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Request Body <span className="text-xs font-normal text-gray-400">(JSON)</span></label>
                  <textarea value={apiBody} onChange={(e) => setApiBody(e.target.value)} rows={3}
                    placeholder={'{\n  "key": "value"\n}'}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">JSON Path <span className="text-xs font-normal text-gray-400">(tuỳ chọn – đường dẫn đến dữ liệu trong response)</span></label>
                <input type="text" value={apiJsonPath} onChange={(e) => setApiJsonPath(e.target.value)}
                  placeholder="Ví dụ: data.items  hoặc  results"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <p className="text-xs text-gray-400 mt-1">Để trống nếu muốn dùng toàn bộ response JSON.</p>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button onClick={() => setShowCreate(false)}
              className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Huỷ</button>
            <button onClick={handleCreate} disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}Thêm nguồn
            </button>
          </div>
        </div>
      </Modal>

      {/* ── EDIT MODAL ───────────────────────────────────────────────────── */}
      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title={`Chỉnh sửa: ${editTarget?.name ?? ''}`} size="lg">
        {editTarget && (
          <div className="space-y-4">
            {editTarget.uploadedBy && (
              <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
                <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                  {getInitials(editTarget.uploadedBy)}
                </span>
                <span>Thêm bởi <strong>{editTarget.uploadedBy}</strong></span>
                {editTarget.uploadedAt && <span className="ml-1 text-gray-400">• {fmtDate(editTarget.uploadedAt)}</span>}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tên nguồn</label>
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>

            {editTarget.type === 'TEXT' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung</label>
                <RichTextEditor key={`edit-${editTarget.id}`} value={editContent} onChange={setEditContent} placeholder="Nhập nội dung..." />
                <p className="text-xs text-gray-400 mt-1">Sau khi lưu, chatbot sẽ cập nhật theo nội dung mới.</p>
              </div>
            )}

            {editTarget.type === 'URL' && (
              <div className="text-sm text-gray-500 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                URL: <a href={editTarget.sourceUrl ?? ''} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">{editTarget.sourceUrl}</a>
                <p className="text-xs text-gray-400 mt-1">Để cập nhật nội dung, dùng nút <strong>Thu thập lại</strong> ở danh sách.</p>
              </div>
            )}

            {editTarget.type === 'FILE' && (
              <div className="text-sm text-gray-500 bg-orange-50 border border-orange-100 rounded-lg px-3 py-2">
                File: <strong>{editTarget.sourceUrl}</strong>
                <p className="text-xs text-gray-400 mt-1">Để thay thế, xoá nguồn này và tải lên file mới.</p>
              </div>
            )}

            {editTarget.type === 'API_JSON' && (
              <div className="space-y-3 border border-violet-100 bg-violet-50 rounded-lg p-3">
                <p className="text-xs font-semibold text-violet-700">Cấu hình API</p>
                <div className="flex gap-2">
                  <div className="w-28 shrink-0">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Phương thức</label>
                    <select value={editApiMethod} onChange={(e) => setEditApiMethod(e.target.value as 'GET' | 'POST')}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400">
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                    </select>
                  </div>
                  <div className="flex-1">
                    <label className="block text-xs font-medium text-gray-700 mb-1">API URL</label>
                    <input type="url" value={editApiUrl} onChange={(e) => setEditApiUrl(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Headers</label>
                  <div className="space-y-1.5">
                    {editApiHeaders.map((h) => (
                      <div key={h.id} className="flex gap-2 items-center">
                        <input type="text" placeholder="Header name" value={h.key}
                          onChange={(e) => setEditApiHeaders((prev) => prev.map((r) => r.id === h.id ? { ...r, key: e.target.value } : r))}
                          className="w-36 border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                        <input type="text" placeholder="Value" value={h.value}
                          onChange={(e) => setEditApiHeaders((prev) => prev.map((r) => r.id === h.id ? { ...r, value: e.target.value } : r))}
                          className="flex-1 border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                        <button onClick={() => setEditApiHeaders((prev) => prev.filter((r) => r.id !== h.id))}
                          className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-500">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <button onClick={() => setEditApiHeaders((prev) => [...prev, emptyHeader()])}
                      className="inline-flex items-center gap-1 text-xs text-violet-600 hover:text-violet-700">
                      <PlusIcon className="w-3 h-3" /> Thêm header
                    </button>
                  </div>
                </div>
                {editApiMethod === 'POST' && (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Request Body (JSON)</label>
                    <textarea value={editApiBody} onChange={(e) => setEditApiBody(e.target.value)} rows={3}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">JSON Path <span className="text-gray-400 font-normal">(tuỳ chọn)</span></label>
                  <input type="text" value={editApiJsonPath} onChange={(e) => setEditApiJsonPath(e.target.value)}
                    placeholder="data.items"
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-violet-400" />
                </div>
                <p className="text-xs text-gray-500">Thay đổi cấu hình API sẽ tự động lấy lại dữ liệu.</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setEditTarget(null)}
                className="px-4 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50">Huỷ</button>
              <button onClick={handleSaveEdit} disabled={editSaving}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50">
                {editSaving && <Loader2 className="w-4 h-4 animate-spin" />}Lưu thay đổi
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

