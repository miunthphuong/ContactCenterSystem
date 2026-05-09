import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Globe, FileText, Plus, Trash2, RefreshCw, ToggleLeft, ToggleRight,
  CheckCircle, AlertCircle, Clock, Loader2, Upload, Pencil,
  X, Link2, FilePlus2, Zap, Plus as PlusIcon, Server, Wifi, WifiOff, Download,
} from 'lucide-react';
import 'quill/dist/quill.snow.css';
import toast from 'react-hot-toast';
import { dataSourceApi } from '../../services/api';
import Modal from '../common/Modal';
import Pagination from '../common/Pagination';
import { getChatbotDataDefaultPageSize, getChatbotDataPageSizeOptions } from '../../utils/adminSettings';

// ── Types ───────────────────────────────────────────────────────────────────

type SourceType   = 'URL' | 'TEXT' | 'FILE' | 'API_JSON' | 'REMOTE_FILE';
type SourceStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
type RemoteConnStatus = 'UNKNOWN' | 'SUCCESS' | 'FAILED';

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
  // REMOTE_FILE
  remoteProtocol: string | null;
  remoteHost: string | null;
  remotePort: number | null;
  remoteUser: string | null;
  remotePath: string | null;
  remoteConnectionStatus: RemoteConnStatus | null;
  remoteConnectionTestedAt: string | null;
  downloadable: boolean;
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
  const [listTab, setListTab]     = useState<SourceType | 'ALL'>('ALL');
  const [listPage, setListPage]   = useState(0);
  const [listPageSize, setListPageSize] = useState(() => getChatbotDataDefaultPageSize());
  const [saving, setSaving]       = useState(false);

  // Create form
  const [activeTab, setActiveTab]     = useState<SourceType>('URL');
  const [urlRows, setUrlRows]         = useState<UrlRow[]>([emptyUrl()]);
  const [fileRows, setFileRows]       = useState<FileRow[]>([]);
  const [dragOver, setDragOver]       = useState(false);
  const [textName, setTextName]       = useState('');
  const [richContent, setRichContent] = useState('');

  // API JSON form state
  const [apiName, setApiName]         = useState('');
  const [apiUrl, setApiUrl]           = useState('');
  const [apiMethod, setApiMethod]     = useState<'GET' | 'POST'>('GET');
  const [apiHeaders, setApiHeaders]   = useState<HeaderRow[]>([emptyHeader()]);
  const [apiBody, setApiBody]         = useState('');
  const [apiJsonPath, setApiJsonPath] = useState('');
  const [testingApiConn, setTestingApiConn]   = useState(false);
  const [testApiConnResult, setTestApiConnResult] = useState<{ success: boolean; message: string; statusCode: number; sampleResponse: string | null; prettyResponse: string | null } | null>(null);
  const [apiPreviewTab, setApiPreviewTab] = useState<'raw' | 'json'>('json');

  // REMOTE_FILE form state
  const [remoteName, setRemoteName]         = useState('');
  const [remoteProtocol, setRemoteProtocol] = useState<'SFTP' | 'FTP' | 'FTPS'>('SFTP');
  const [remoteHost, setRemoteHost]         = useState('');
  const [remotePort, setRemotePort]         = useState<string>('22');
  const [remoteUser, setRemoteUser]         = useState('');
  const [remotePassword, setRemotePassword] = useState('');
  const [remoteAuthMode, setRemoteAuthMode] = useState<'password'|'key'>('password');
  const [remoteSshKey, setRemoteSshKey]     = useState('');
  const [remotePath, setRemotePath]         = useState('/');
  const [testingConn, setTestingConn]       = useState(false);
  const [testConnResult, setTestConnResult] = useState<{ success: boolean; message: string; files: string[] } | null>(null);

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
  const [editTestingApiConn, setEditTestingApiConn]     = useState(false);
  const [editTestApiConnResult, setEditTestApiConnResult] = useState<{ success: boolean; message: string; statusCode: number; sampleResponse: string | null; prettyResponse: string | null } | null>(null);
  const [editApiPreviewTab, setEditApiPreviewTab] = useState<'raw' | 'json'>('json');

  // Edit REMOTE_FILE state
  const [editRemoteProtocol, setEditRemoteProtocol] = useState<'SFTP'|'FTP'|'FTPS'>('SFTP');
  const [editRemoteHost, setEditRemoteHost]         = useState('');
  const [editRemotePort, setEditRemotePort]         = useState<string>('22');
  const [editRemoteUser, setEditRemoteUser]               = useState('');
  const [editRemotePassword, setEditRemotePassword]       = useState('');
  const [editRemoteAuthMode, setEditRemoteAuthMode]       = useState<'password'|'key'>('password');
  const [editRemoteSshKey, setEditRemoteSshKey]           = useState('');
  const [editRemotePath, setEditRemotePath]               = useState('/');
  const [editTestingConn, setEditTestingConn]       = useState(false);
  const [editTestConnResult, setEditTestConnResult] = useState<{ success: boolean; message: string; files: string[] } | null>(null);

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
    setTestApiConnResult(null);
    setApiPreviewTab('json');
    setRemoteName(''); setRemoteProtocol('SFTP'); setRemoteHost(''); setRemotePort('22');
    setRemoteUser(''); setRemotePassword(''); setRemoteAuthMode('password'); setRemoteSshKey(''); setRemotePath('/'); setTestConnResult(null);
  };

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handleTestApiConnection = async (
    url: string, method: string, headers: HeaderRow[], body: string,
    setTesting: (v: boolean) => void,
    setResult: (v: { success: boolean; message: string; statusCode: number; sampleResponse: string | null; prettyResponse: string | null } | null) => void
  ) => {
    if (!url.trim()) { toast.error('Vui lòng nhập API URL'); return; }
    setTesting(true); setResult(null);
    try {
      const headersObj: Record<string, string> = {};
      headers.filter((h) => h.key.trim()).forEach((h) => { headersObj[h.key.trim()] = h.value; });
      const res = await dataSourceApi.testApiConnectionInline({
        apiUrl: url.trim(),
        apiMethod: method,
        apiHeaders: Object.keys(headersObj).length ? JSON.stringify(headersObj) : undefined,
        apiBody: method === 'POST' && body.trim() ? body.trim() : undefined,
      });
      const d = res.data?.data;
      setResult({ success: d.success, message: d.message, statusCode: d.statusCode, sampleResponse: d.sampleResponse ?? null, prettyResponse: d.prettyResponse ?? null });
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ?? (e as { message?: string })?.message ?? 'Lỗi kết nối';
      setResult({ success: false, message: msg, statusCode: 0, sampleResponse: null, prettyResponse: null });
    } finally {
      setTesting(false);
    }
  };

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
      } else if (activeTab === 'REMOTE_FILE') {
        if (!remoteName.trim()) { toast.error('Vui lòng nhập tên'); setSaving(false); return; }
        if (!remoteHost.trim()) { toast.error('Vui lòng nhập host'); setSaving(false); return; }
        if (!remoteUser.trim()) { toast.error('Vui lòng nhập username'); setSaving(false); return; }
        if (remoteAuthMode === 'password' && !remotePassword.trim()) { toast.error('Vui lòng nhập password'); setSaving(false); return; }
        if (remoteAuthMode === 'key' && !remoteSshKey.trim()) { toast.error('Vui lòng nhập SSH private key'); setSaving(false); return; }
        await dataSourceApi.create({
          name: remoteName.trim(), type: 'REMOTE_FILE',
          remoteProtocol, remoteHost: remoteHost.trim(),
          remotePort: Number(remotePort) || (remoteProtocol === 'SFTP' ? 22 : 21),
          remoteUser: remoteUser.trim(),
          remotePassword: remoteAuthMode === 'password' ? remotePassword : undefined,
          remoteKeyContent: remoteAuthMode === 'key' ? remoteSshKey.trim() : undefined,
          remotePath: remotePath.trim() || '/',
        });
        toast.success('Đã thêm nguồn Remote Files – đang kết nối...');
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
    setEditTestConnResult(null);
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
    if (src.type === 'REMOTE_FILE') {
      setEditRemoteProtocol((src.remoteProtocol as 'SFTP'|'FTP'|'FTPS') ?? 'SFTP');
      setEditRemoteHost(src.remoteHost ?? '');
      setEditRemotePort(String(src.remotePort ?? (src.remoteProtocol === 'SFTP' ? 22 : 21)));
      setEditRemoteUser(src.remoteUser ?? '');
      setEditRemotePassword(''); // never pre-fill password
      setEditRemoteAuthMode('password');
      setEditRemoteSshKey('');
      setEditRemotePath(src.remotePath ?? '/');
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
      if (editTarget.type === 'REMOTE_FILE') {
        payload.remoteProtocol = editRemoteProtocol;
        payload.remoteHost = editRemoteHost.trim();
        payload.remotePort = Number(editRemotePort) || (editRemoteProtocol === 'SFTP' ? 22 : 21);
        payload.remoteUser = editRemoteUser.trim();
        if (editRemoteAuthMode === 'password') {
          if (editRemotePassword.trim()) payload.remotePassword = editRemotePassword;
          payload.remoteKeyContent = ''; // clear any stored key
        } else {
          if (editRemoteSshKey.trim()) payload.remoteKeyContent = editRemoteSshKey.trim();
          payload.remotePassword = ''; // clear any stored password
        }
        payload.remotePath = editRemotePath.trim() || '/';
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

  const onDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const rows: FileRow[] = Array.from(e.dataTransfer.files).map((f) => ({ id: nid(), file: f, name: f.name.replace(/\.[^.]+$/, '') }));
    if (rows.length) setFileRows((prev) => [...prev, ...rows]);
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
      ) : (() => {
        const listTabs: { key: SourceType | 'ALL'; label: string; icon: React.ReactNode }[] = ([
          { key: 'ALL' as const,         label: 'Tất cả',    icon: <Globe className="w-3.5 h-3.5" /> },
          { key: 'URL' as const,         label: 'URL',        icon: <Link2 className="w-3.5 h-3.5" /> },
          { key: 'FILE' as const,        label: 'File',       icon: <FilePlus2 className="w-3.5 h-3.5" /> },
          { key: 'TEXT' as const,        label: 'Văn bản',   icon: <FileText className="w-3.5 h-3.5" /> },
          { key: 'API_JSON' as const,    label: 'API JSON',   icon: <Zap className="w-3.5 h-3.5" /> },
          { key: 'REMOTE_FILE' as const, label: 'Remote',     icon: <Server className="w-3.5 h-3.5" /> },
        ] as { key: SourceType | 'ALL'; label: string; icon: React.ReactNode }[]).filter((t) => t.key === 'ALL' || sources.some((s) => s.type === t.key));

        const filtered = listTab === 'ALL' ? sources : sources.filter((s) => s.type === listTab);
        const totalPages = Math.max(1, Math.ceil(filtered.length / listPageSize));
        const safePage = Math.min(listPage, totalPages - 1);
        const paged = filtered.slice(safePage * listPageSize, (safePage + 1) * listPageSize);

        const tabColors: Record<SourceType | 'ALL', string> = {
          ALL:         'text-blue-700 bg-white shadow-sm',
          URL:         'text-blue-700 bg-white shadow-sm',
          FILE:        'text-orange-700 bg-white shadow-sm',
          TEXT:        'text-purple-700 bg-white shadow-sm',
          API_JSON:    'text-violet-700 bg-white shadow-sm',
          REMOTE_FILE: 'text-teal-700 bg-white shadow-sm',
        };

        return (
          <div className="space-y-3">
            {/* Tab bar */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg overflow-x-auto">
              {listTabs.map(({ key, label, icon }) => (
                <button key={key} onClick={() => { setListTab(key); setListPage(0); }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition
                    ${listTab === key ? tabColors[key] : 'text-gray-500 hover:text-gray-700'}`}>
                  {icon}{label}
                  <span className={`ml-0.5 text-[10px] px-1.5 py-0.5 rounded-full ${listTab === key ? 'bg-gray-100' : 'bg-gray-200 text-gray-500'}`}>
                    {key === 'ALL' ? sources.length : sources.filter((s) => s.type === key).length}
                  </span>
                </button>
              ))}
            </div>

            {/* Items */}
            {filtered.length === 0 ? (
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center">
                <p className="text-gray-400 text-sm">Không có nguồn dữ liệu nào.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
                {paged.map((src) => {
                  const inactive = src.isActive === false;
                  return (
                    <div key={src.id} className={`flex items-start gap-3 p-4 transition hover:bg-gray-50 ${inactive ? 'opacity-50 bg-gray-50' : 'bg-white'}`}>
                {/* Type icon */}
                <div className="mt-0.5 shrink-0">
                  {src.type === 'URL' ? <Globe className="w-5 h-5 text-blue-400" />
                    : src.type === 'FILE' ? <FilePlus2 className="w-5 h-5 text-orange-400" />
                    : src.type === 'API_JSON' ? <Zap className="w-5 h-5 text-violet-400" />
                    : src.type === 'REMOTE_FILE' ? <Server className="w-5 h-5 text-teal-500" />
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
                    {src.type === 'REMOTE_FILE' && (
                      <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${
                        src.remoteConnectionStatus === 'SUCCESS' ? 'bg-teal-50 text-teal-700 border-teal-100' :
                        src.remoteConnectionStatus === 'FAILED'  ? 'bg-red-50 text-red-600 border-red-100' :
                        'bg-gray-50 text-gray-500 border-gray-200'
                      }`}>
                        {src.remoteConnectionStatus === 'SUCCESS' ? <Wifi className="w-3 h-3" /> :
                         src.remoteConnectionStatus === 'FAILED'  ? <WifiOff className="w-3 h-3" /> :
                         <Clock className="w-3 h-3" />}
                        {src.remoteConnectionStatus === 'SUCCESS' ? 'Đã kết nối' :
                         src.remoteConnectionStatus === 'FAILED'  ? 'Lỗi kết nối' : 'Chưa kiểm tra'}
                        {src.remoteHost && <span className="opacity-60 ml-0.5">({src.remoteProtocol} {src.remoteHost})</span>}
                      </span>
                    )}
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
                  {src.type === 'REMOTE_FILE' && (
                    <button onClick={() => handleRecrawl(src.id)} title="Đồng bộ lại từ server"
                      className="p-1.5 rounded hover:bg-gray-100 text-gray-400 hover:text-teal-600 transition">
                      <RefreshCw className="w-4 h-4" />
                    </button>
                  )}
                  {src.type === 'FILE' && src.downloadable && (
                    <button onClick={async () => {
                      try {
                        const res = await dataSourceApi.download(src.id);
                        const url = window.URL.createObjectURL(new Blob([res.data]));
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = src.sourceUrl ?? src.name;
                        a.click();
                        window.URL.revokeObjectURL(url);
                      } catch { toast.error('Không thể tải file'); }
                    }} title="Tải file về"
                      className="p-1.5 rounded hover:bg-blue-50 text-gray-400 hover:text-blue-600 transition">
                      <Download className="w-4 h-4" />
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
            {filtered.length > 0 && (
              <Pagination
                page={safePage}
                totalPages={totalPages}
                totalElements={filtered.length}
                size={listPageSize}
                onPageChange={setListPage}
                pageSizeOptions={getChatbotDataPageSizeOptions()}
                onPageSizeChange={(s) => { setListPageSize(s); setListPage(0); }}
              />
            )}
          </div>
        );
      })()}

      {/* ── CREATE MODAL ─────────────────────────────────────────────────── */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Thêm nguồn dữ liệu" size="lg">
        <div className="space-y-5">
          {/* Tab */}
          <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-lg">
            {([
              { type: 'URL' as SourceType,         icon: <Link2 className="w-4 h-4" />,    label: 'URL' },
              { type: 'FILE' as SourceType,        icon: <Upload className="w-4 h-4" />,   label: 'File' },
              { type: 'TEXT' as SourceType,        icon: <FileText className="w-4 h-4" />, label: 'Văn bản' },
              { type: 'API_JSON' as SourceType,    icon: <Zap className="w-4 h-4" />,      label: 'API JSON' },
              { type: 'REMOTE_FILE' as SourceType, icon: <Server className="w-4 h-4" />,   label: 'Remote' },
            ]).map(({ type, icon, label }) => (
              <button key={type} onClick={() => setActiveTab(type)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-md text-sm font-medium transition min-w-[80px]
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
              <div
                onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
                onDragEnter={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(true); }}
                onDragLeave={(e) => { e.preventDefault(); e.stopPropagation(); setDragOver(false); }}
                onDrop={onDropFiles}
                onClick={() => document.getElementById('filePickerInput')?.click()}
                className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-xl cursor-pointer transition select-none
                  ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}>
                <Upload className="w-7 h-7 text-gray-400 mb-1" />
                <span className="text-sm text-gray-500">Kéo thả hoặc <span className="text-blue-600 font-medium">chọn nhiều file</span></span>
                <span className="text-xs text-gray-400 mt-0.5">PDF, DOCX, XLSX, XLS, PPTX, PPT, TXT, MD, CSV</span>
                <input id="filePickerInput" type="file" multiple
                  accept=".pdf,.docx,.xlsx,.xls,.pptx,.ppt,.txt,.md,.csv"
                  className="hidden" onChange={onPickFiles} />
              </div>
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

              {/* Test API connection */}
              <div className="border border-violet-200 rounded-lg p-3 bg-violet-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-violet-700">Kiểm tra kết nối API</span>
                  <button
                    onClick={() => handleTestApiConnection(apiUrl, apiMethod, apiHeaders, apiBody, setTestingApiConn, setTestApiConnResult)}
                    disabled={testingApiConn || !apiUrl.trim()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50">
                    {testingApiConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                    {testingApiConn ? 'Đang gọi...' : 'Gọi thử API'}
                  </button>
                </div>
                {testApiConnResult && (
                  <div className={`rounded-lg border text-xs ${testApiConnResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                    <div className={`flex items-center gap-1.5 px-3 py-2 font-medium ${testApiConnResult.success ? 'text-green-700' : 'text-red-700'}`}>
                      {testApiConnResult.success ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                      {testApiConnResult.message}
                      {testApiConnResult.statusCode > 0 && (
                        <span className="ml-auto font-mono bg-white border rounded px-1.5 py-0.5">HTTP {testApiConnResult.statusCode}</span>
                      )}
                    </div>
                    {(testApiConnResult.sampleResponse || testApiConnResult.prettyResponse) && (
                      <div className="px-3 pb-2 space-y-1.5">
                        <div className="flex items-center gap-1 bg-white border rounded-md overflow-hidden w-fit">
                          <button onClick={() => setApiPreviewTab('json')}
                            className={`px-2.5 py-1 text-[11px] font-medium transition ${apiPreviewTab === 'json' ? 'bg-violet-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                            JSON
                          </button>
                          <button onClick={() => setApiPreviewTab('raw')}
                            className={`px-2.5 py-1 text-[11px] font-medium transition ${apiPreviewTab === 'raw' ? 'bg-violet-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                            Raw
                          </button>
                        </div>
                        <pre className="bg-white border rounded p-2 text-gray-700 font-mono text-[11px] leading-relaxed overflow-auto max-h-48 whitespace-pre-wrap break-all">
                          {apiPreviewTab === 'json'
                            ? (testApiConnResult.prettyResponse ?? testApiConnResult.sampleResponse ?? '')
                            : (testApiConnResult.sampleResponse ?? '')}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* REMOTE FILE panel */}
          {activeTab === 'REMOTE_FILE' && (
            <div className="space-y-3">
              <p className="text-xs text-gray-500">Kết nối thư mục trên server từ xa qua SFTP/FTP/FTPS. Chatbot sẽ đọc và index các file hỗ trợ (.txt, .md, .pdf, .docx, .xlsx, .pptx, .csv, .json).</p>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên nguồn <span className="text-red-500">*</span></label>
                <input type="text" value={remoteName} onChange={(e) => setRemoteName(e.target.value)}
                  placeholder="Ví dụ: ERP Product Data Server"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Giao thức</label>
                  <select value={remoteProtocol} onChange={(e) => {
                    const p = e.target.value as 'SFTP'|'FTP'|'FTPS';
                    setRemoteProtocol(p);
                    setRemotePort(p === 'SFTP' ? '22' : '21');
                  }} className="w-full border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="SFTP">SFTP</option>
                    <option value="FTP">FTP</option>
                    <option value="FTPS">FTPS</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Host <span className="text-red-500">*</span></label>
                  <input type="text" value={remoteHost} onChange={(e) => setRemoteHost(e.target.value)}
                    placeholder="sftp.example.com"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
                  <input type="number" value={remotePort} onChange={(e) => setRemotePort(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Username <span className="text-red-500">*</span></label>
                  <input type="text" value={remoteUser} onChange={(e) => setRemoteUser(e.target.value)}
                    autoComplete="off"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Xác thực</label>
                  <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm">
                    <button type="button" onClick={() => setRemoteAuthMode('password')}
                      className={`flex-1 py-2 transition ${remoteAuthMode === 'password' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                      Password
                    </button>
                    {remoteProtocol === 'SFTP' && (
                      <button type="button" onClick={() => setRemoteAuthMode('key')}
                        className={`flex-1 py-2 transition ${remoteAuthMode === 'key' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                        SSH Key
                      </button>
                    )}
                  </div>
                </div>
              </div>
              {remoteAuthMode === 'password' ? (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Password <span className="text-red-500">*</span></label>
                  <input type="password" value={remotePassword} onChange={(e) => setRemotePassword(e.target.value)}
                    autoComplete="new-password"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">SSH Private Key <span className="text-red-500">*</span></label>
                  <textarea value={remoteSshKey} onChange={(e) => setRemoteSshKey(e.target.value)}
                    rows={5} placeholder={"-----BEGIN OPENSSH PRIVATE KEY-----\n...\n-----END OPENSSH PRIVATE KEY-----"}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y" />
                  <p className="text-xs text-gray-400 mt-0.5">Dán nội dung private key (PEM / OpenSSH). Không cần passphrase.</p>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Đường dẫn thư mục</label>
                <input type="text" value={remotePath} onChange={(e) => setRemotePath(e.target.value)}
                  placeholder="/data/products/"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              {/* Test connection */}
              <div className="pt-1">
                <button type="button" disabled={testingConn || !remoteHost.trim() || !remoteUser.trim()}
                  onClick={async () => {
                    setTestingConn(true); setTestConnResult(null);
                    try {
                      const res = await dataSourceApi.testRemoteConnectionInline({
                        remoteProtocol, remoteHost: remoteHost.trim(),
                        remotePort: Number(remotePort) || (remoteProtocol === 'SFTP' ? 22 : 21),
                        remoteUser: remoteUser.trim(),
                        remotePassword: remoteAuthMode === 'password' ? remotePassword : undefined,
                        remoteKeyContent: remoteAuthMode === 'key' ? remoteSshKey.trim() : undefined,
                        remotePath: remotePath.trim() || '/',
                      });
                      const d = res.data?.data;
                      setTestConnResult({ success: d.success, message: d.message, files: d.files ?? [] });
                    } catch (err: any) {
                      setTestConnResult({ success: false, message: err?.response?.data?.message ?? err?.message ?? 'Lỗi kết nối', files: [] });
                    } finally { setTestingConn(false); }
                  }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-teal-300 text-teal-700 rounded-lg hover:bg-teal-50 disabled:opacity-50 transition">
                  {testingConn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
                  Kiểm tra kết nối
                </button>
                {testConnResult && (
                  <>
                    <div className={`mt-2 rounded-lg px-3 py-2 text-sm flex items-center gap-2 ${testConnResult.success ? 'bg-teal-50 text-teal-700 border border-teal-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                      {testConnResult.success ? <Wifi className="w-4 h-4 shrink-0" /> : <WifiOff className="w-4 h-4 shrink-0" />}
                      <span className="font-medium">{testConnResult.message}</span>
                      {testConnResult.success && testConnResult.files.length > 0 && (
                        <span className="ml-auto text-xs bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full shrink-0">{testConnResult.files.length} file</span>
                      )}
                    </div>
                    {testConnResult.success && testConnResult.files.length > 0 && (
                      <div className="mt-2 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 border-b border-gray-200 text-xs text-gray-600">
                          <Server className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono truncate">{remotePath || '/'}</span>
                        </div>
                        <ul className="max-h-44 overflow-y-auto divide-y divide-gray-100">
                          {testConnResult.files.map((f, i) => {
                            const ext = f.split('.').pop()?.toLowerCase() ?? '';
                            const color = ['xlsx','xls','csv'].includes(ext) ? 'text-green-600' : ['pptx','ppt'].includes(ext) ? 'text-orange-500' : ['docx','doc'].includes(ext) ? 'text-blue-600' : ext === 'pdf' ? 'text-red-500' : ext === 'json' ? 'text-yellow-600' : 'text-gray-400';
                            return (
                              <li key={i} className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50">
                                <FileText className={`w-3.5 h-3.5 shrink-0 ${color}`} />
                                <span className="text-xs font-mono text-gray-700 truncate">{f}</span>
                              </li>
                            );
                          })}
                        </ul>
                        {testConnResult.files.length === 10 && (
                          <p className="text-xs text-gray-400 text-center px-3 py-1.5 border-t border-gray-100">Hiển thị tối đa 10 file</p>
                        )}
                      </div>
                    )}
                    {testConnResult.success && testConnResult.files.length === 0 && (
                      <p className="mt-1 text-xs text-gray-400">Thư mục trống hoặc không có file được hỗ trợ.</p>
                    )}
                  </>
                )}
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

                {/* Test API connection */}
                <div className="border border-violet-200 rounded-lg p-2.5 bg-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-violet-700">Kiểm tra kết nối</span>
                    <button
                      onClick={() => handleTestApiConnection(editApiUrl, editApiMethod, editApiHeaders, editApiBody, setEditTestingApiConn, setEditTestApiConnResult)}
                      disabled={editTestingApiConn || !editApiUrl.trim()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-violet-600 text-white rounded-lg hover:bg-violet-700 disabled:opacity-50">
                      {editTestingApiConn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                      {editTestingApiConn ? 'Đang gọi...' : 'Gọi thử API'}
                    </button>
                  </div>
                  {editTestApiConnResult && (
                    <div className={`rounded-lg border text-xs space-y-1 ${editTestApiConnResult.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                      <div className={`flex items-center gap-1.5 px-3 py-2 font-medium ${editTestApiConnResult.success ? 'text-green-700' : 'text-red-700'}`}>
                        {editTestApiConnResult.success ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                        {editTestApiConnResult.message}
                        {editTestApiConnResult.statusCode > 0 && (
                          <span className="ml-auto font-mono bg-white border rounded px-1.5 py-0.5">HTTP {editTestApiConnResult.statusCode}</span>
                        )}
                      </div>
                      {(editTestApiConnResult.sampleResponse || editTestApiConnResult.prettyResponse) && (
                            <div className="px-3 pb-2 space-y-1.5">
                              <div className="flex items-center gap-1 bg-white border rounded-md overflow-hidden w-fit">
                                <button onClick={() => setEditApiPreviewTab('json')}
                                  className={`px-2.5 py-1 text-[11px] font-medium transition ${editApiPreviewTab === 'json' ? 'bg-violet-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                                  JSON
                                </button>
                                <button onClick={() => setEditApiPreviewTab('raw')}
                                  className={`px-2.5 py-1 text-[11px] font-medium transition ${editApiPreviewTab === 'raw' ? 'bg-violet-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
                                  Raw
                                </button>
                              </div>
                              <pre className="bg-white border rounded p-2 text-gray-700 font-mono text-[11px] leading-relaxed overflow-auto max-h-40 whitespace-pre-wrap break-all">
                                {editApiPreviewTab === 'json'
                                  ? (editTestApiConnResult.prettyResponse ?? editTestApiConnResult.sampleResponse ?? '')
                                  : (editTestApiConnResult.sampleResponse ?? '')}
                              </pre>
                            </div>
                          )}
                    </div>
                  )}
                </div>

                <p className="text-xs text-gray-500">Thay đổi cấu hình API sẽ tự động lấy lại dữ liệu.</p>
              </div>
            )}

            {editTarget.type === 'REMOTE_FILE' && (
              <div className="space-y-3 border border-teal-100 bg-teal-50 rounded-lg p-3">
                <p className="text-xs font-semibold text-teal-700">Cấu hình Remote Server</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Giao thức</label>
                    <select value={editRemoteProtocol} onChange={(e) => {
                      const p = e.target.value as 'SFTP'|'FTP'|'FTPS';
                      setEditRemoteProtocol(p);
                      if (!editRemotePort || editRemotePort === '22' || editRemotePort === '21')
                        setEditRemotePort(p === 'SFTP' ? '22' : '21');
                    }} className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400">
                      <option value="SFTP">SFTP</option>
                      <option value="FTP">FTP</option>
                      <option value="FTPS">FTPS</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Host</label>
                    <input type="text" value={editRemoteHost} onChange={(e) => setEditRemoteHost(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Port</label>
                    <input type="number" value={editRemotePort} onChange={(e) => setEditRemotePort(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Username</label>
                    <input type="text" value={editRemoteUser} onChange={(e) => setEditRemoteUser(e.target.value)}
                      autoComplete="off"
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Xác thực</label>
                    <div className="flex rounded-lg border border-gray-300 overflow-hidden text-xs">
                      <button type="button" onClick={() => setEditRemoteAuthMode('password')}
                        className={`flex-1 py-1.5 transition ${editRemoteAuthMode === 'password' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                        Password
                      </button>
                      {editRemoteProtocol === 'SFTP' && (
                        <button type="button" onClick={() => setEditRemoteAuthMode('key')}
                          className={`flex-1 py-1.5 transition ${editRemoteAuthMode === 'key' ? 'bg-teal-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                          SSH Key
                        </button>
                      )}
                    </div>
                  </div>
                </div>
                {editRemoteAuthMode === 'password' ? (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">Password <span className="text-gray-400 font-normal">(để trống = giữ nguyên)</span></label>
                    <input type="password" value={editRemotePassword} onChange={(e) => setEditRemotePassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-gray-700 mb-1">SSH Private Key</label>
                    <textarea value={editRemoteSshKey} onChange={(e) => setEditRemoteSshKey(e.target.value)}
                      rows={5} placeholder={"-----BEGIN OPENSSH PRIVATE KEY-----\n...\n-----END OPENSSH PRIVATE KEY-----"}
                      className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-teal-400 resize-y" />
                    <p className="text-xs text-gray-400 mt-0.5">Để trống = giữ key hiện tại. Dán key mới để cập nhật.</p>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Đường dẫn thư mục</label>
                  <input type="text" value={editRemotePath} onChange={(e) => setEditRemotePath(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-2 py-1.5 text-sm font-mono bg-white focus:outline-none focus:ring-2 focus:ring-teal-400" />
                </div>
                {/* Current connection status */}
                {editTarget.remoteConnectionStatus && (
                  <div className={`flex items-center gap-2 text-xs px-2 py-1.5 rounded-lg ${
                    editTarget.remoteConnectionStatus === 'SUCCESS' ? 'bg-teal-100 text-teal-700' :
                    editTarget.remoteConnectionStatus === 'FAILED'  ? 'bg-red-50 text-red-600' :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {editTarget.remoteConnectionStatus === 'SUCCESS' ? <Wifi className="w-3.5 h-3.5" /> :
                     editTarget.remoteConnectionStatus === 'FAILED'  ? <WifiOff className="w-3.5 h-3.5" /> :
                     <Clock className="w-3.5 h-3.5" />}
                    <span>Trạng thái kết nối: <strong>
                      {editTarget.remoteConnectionStatus === 'SUCCESS' ? 'Đã kết nối' :
                       editTarget.remoteConnectionStatus === 'FAILED'  ? 'Lỗi kết nối' : 'Chưa kiểm tra'}
                    </strong></span>
                    {editTarget.remoteConnectionTestedAt && (
                      <span className="opacity-60">• {fmtDate(editTarget.remoteConnectionTestedAt)}</span>
                    )}
                  </div>
                )}
                {/* Test connection button */}
                <div>
                  <button type="button" disabled={editTestingConn || !editRemoteHost.trim()}
                    onClick={async () => {
                      setEditTestingConn(true); setEditTestConnResult(null);
                      try {
                        const res = await dataSourceApi.testConnection(editTarget.id);
                        const d = res.data?.data;
                        setEditTestConnResult({ success: d.success, message: d.message, files: d.files ?? [] });
                        // Refresh list to show updated status
                        load();
                      } catch (err: any) {
                        setEditTestConnResult({ success: false, message: err?.response?.data?.message ?? err?.message ?? 'Lỗi', files: [] });
                      } finally { setEditTestingConn(false); }
                    }}
                    className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border border-teal-300 text-teal-700 rounded-lg hover:bg-teal-100 disabled:opacity-50 transition">
                    {editTestingConn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wifi className="w-4 h-4" />}
                    Kiểm tra kết nối
                  </button>
                  {editTestConnResult && (
                    <>
                      <div className={`mt-2 rounded-lg px-3 py-2 text-sm flex items-center gap-2 ${editTestConnResult.success ? 'bg-teal-50 text-teal-700 border border-teal-100' : 'bg-red-50 text-red-600 border border-red-100'}`}>
                        {editTestConnResult.success ? <Wifi className="w-4 h-4 shrink-0" /> : <WifiOff className="w-4 h-4 shrink-0" />}
                        <span className="font-medium">{editTestConnResult.message}</span>
                        {editTestConnResult.success && editTestConnResult.files.length > 0 && (
                          <span className="ml-auto text-xs bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full shrink-0">{editTestConnResult.files.length} file</span>
                        )}
                      </div>
                      {editTestConnResult.success && editTestConnResult.files.length > 0 && (
                        <div className="mt-2 rounded-lg border border-gray-200 overflow-hidden">
                          <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 border-b border-gray-200 text-xs text-gray-600">
                            <Server className="w-3.5 h-3.5 shrink-0" />
                            <span className="font-mono truncate">{editRemotePath || '/'}</span>
                          </div>
                          <ul className="max-h-44 overflow-y-auto divide-y divide-gray-100">
                            {editTestConnResult.files.map((f, i) => {
                              const ext = f.split('.').pop()?.toLowerCase() ?? '';
                              const color = ['xlsx','xls','csv'].includes(ext) ? 'text-green-600' : ['pptx','ppt'].includes(ext) ? 'text-orange-500' : ['docx','doc'].includes(ext) ? 'text-blue-600' : ext === 'pdf' ? 'text-red-500' : ext === 'json' ? 'text-yellow-600' : 'text-gray-400';
                              return (
                                <li key={i} className="flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50">
                                  <FileText className={`w-3.5 h-3.5 shrink-0 ${color}`} />
                                  <span className="text-xs font-mono text-gray-700 truncate">{f}</span>
                                </li>
                              );
                            })}
                          </ul>
                          {editTestConnResult.files.length === 10 && (
                            <p className="text-xs text-gray-400 text-center px-3 py-1.5 border-t border-gray-100">Hiển thị tối đa 10 file</p>
                          )}
                        </div>
                      )}
                      {editTestConnResult.success && editTestConnResult.files.length === 0 && (
                        <p className="mt-1 text-xs text-gray-400">Thư mục trống hoặc không có file được hỗ trợ.</p>
                      )}
                    </>
                  )}
                </div>
                <p className="text-xs text-gray-500">Thay đổi cấu hình sẽ tự động đồng bộ lại dữ liệu từ server.</p>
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

