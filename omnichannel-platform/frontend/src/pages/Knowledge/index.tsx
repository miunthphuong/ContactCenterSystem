import { useEffect, useState } from 'react';
import {
  BookOpen, Plus, ChevronRight, ChevronDown, Search,
  FileText, Eye, Edit2, Trash2, FolderOpen, Save, X,
} from 'lucide-react';
import ReactQuill from 'react-quill';
import DOMPurify from 'dompurify';
import { knowledgeApi } from '../../services/api';
import { KnowledgeCategory, KnowledgeArticle } from '../../types';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatRelativeTime } from '../../utils/format';
import { cn } from '../../utils/cn';
import { Controller, useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import 'react-quill/dist/quill.snow.css';

const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'gray'> = {
  PUBLISHED: 'success',
  DRAFT: 'warning',
  ARCHIVED: 'gray',
};

const EDITOR_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    ['blockquote', 'code-block'],
    [{ color: [] }, { background: [] }],
    ['link', 'clean'],
  ],
};

const EDITOR_FORMATS = [
  'header',
  'bold',
  'italic',
  'underline',
  'strike',
  'list',
  'bullet',
  'blockquote',
  'code-block',
  'color',
  'background',
  'link',
];

function normalizeArticle(article: KnowledgeArticle): KnowledgeArticle {
  const summary = article.summary ?? article.excerpt;

  return {
    ...article,
    summary,
    excerpt: summary,
  };
}

function sanitizeArticleContent(content?: string): string {
  if (!content) return '';

  const looksLikeHtml = /<\/?[a-z][\s\S]*>/i.test(content);
  const htmlContent = looksLikeHtml ? content : content.replace(/\n/g, '<br />');

  return DOMPurify.sanitize(htmlContent);
}

export default function Knowledge() {
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showCreateArticle, setShowCreateArticle] = useState(false);
  const [editingArticle, setEditingArticle] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});

  const load = async () => {
    setLoading(true);
    try {
      const catRes = await knowledgeApi.getCategories().catch(() => ({ data: { data: [] } }));
      setCategories(catRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  const loadArticles = async (categoryId?: string) => {
    try {
      const res = await knowledgeApi.getArticles({
        categoryId,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        includeDescendants: true,
        page: 0,
        size: 50,
      }).catch(() => ({ data: { data: { content: [] } } }));
      setArticles((res.data.data?.content || []).map(normalizeArticle));
    } catch {
      setArticles([]);
    }
  };

  const fetchArticleDetail = async (articleId: string, fallback?: KnowledgeArticle) => {
    try {
      const res = await knowledgeApi.getArticle(articleId);
      setSelectedArticle(normalizeArticle(res.data.data));
    } catch {
      setSelectedArticle(fallback ? normalizeArticle(fallback) : null);
      toast.error('Failed to load article details');
    }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (searchQuery) {
      knowledgeApi.getArticles({
        categoryId: selectedCategory?.id,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        includeDescendants: true,
        page: 0,
        size: 50,
      }).then((res) => {
        const normalized = (res.data.data?.content || []).map(normalizeArticle);
        const query = searchQuery.trim().toLowerCase();

        setArticles(normalized.filter((article: KnowledgeArticle) => {
          const haystack = [article.title, article.summary, article.content, article.category?.name]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(query);
        }));
      }).catch(() => setArticles([]));
    } else {
      loadArticles(selectedCategory?.id);
    }
  }, [searchQuery, selectedCategory, statusFilter]);

  const handleSelectCategory = (cat: KnowledgeCategory) => {
    setSelectedCategory(cat);
    setSelectedArticle(null);
    setEditingArticle(false);
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Delete this article?')) return;
    try {
      await knowledgeApi.deleteArticle(id);
      toast.success('Article deleted');
      setSelectedArticle(null);
      await Promise.all([
        loadArticles(selectedCategory?.id),
        load(),
      ]);
    } catch {
      toast.error('Failed to delete article');
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await knowledgeApi.publishArticle(id);
      toast.success('Article published');
      loadArticles(selectedCategory?.id);
      if (selectedArticle?.id === id) {
        fetchArticleDetail(id, selectedArticle);
      }
    } catch {
      toast.error('Failed to publish article');
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await knowledgeApi.archiveArticle(id);
      toast.success('Article archived');
      loadArticles(selectedCategory?.id);
      if (selectedArticle?.id === id) {
        fetchArticleDetail(id, selectedArticle);
      }
    } catch {
      toast.error('Failed to archive article');
    }
  };

  const filteredArticles = articles;

  const toggleCategoryCollapse = (categoryId: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const categoryNodes = buildCategoryTree(categories);

  return (
    <div className="p-6 h-full flex flex-col space-y-4">
      <div className="flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Knowledge Base</h1>
          <p className="text-sm text-gray-500 mt-0.5">Articles, FAQs, and guides for your team and customers</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowCreateCategory(true)} className="btn-secondary flex items-center gap-2">
            <FolderOpen className="w-4 h-4" /> New Category
          </button>
          <button onClick={() => setShowCreateArticle(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> New Article
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between flex-shrink-0">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search articles..."
            className="w-full input-field pl-10"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'ALL' | 'DRAFT' | 'PUBLISHED' | 'ARCHIVED');
            setSelectedArticle(null);
          }}
          className="input-field w-full md:w-48"
        >
          <option value="ALL">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        <div className="w-56 flex-shrink-0 bg-white rounded-xl border border-gray-100 shadow-sm overflow-y-auto">
          <div className="p-3 border-b border-gray-100">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Categories</p>
          </div>
          {loading ? (
            <div className="flex justify-center py-8"><LoadingSpinner /></div>
          ) : categories.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No categories</p>
          ) : (
            <div className="p-2 space-y-0.5">
              <button
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedArticle(null);
                  setEditingArticle(false);
                }}
                className={cn(
                  'w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors text-left',
                  !selectedCategory ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
                )}
              >
                <BookOpen className="w-4 h-4 flex-shrink-0" />
                All Articles
              </button>
              {categoryNodes.map((node) => (
                <CategoryTreeItem
                  key={node.category.id}
                  node={node}
                  level={0}
                  selectedCategoryId={selectedCategory?.id}
                  collapsedMap={collapsedCategories}
                  onToggleCollapse={toggleCategoryCollapse}
                  onSelectCategory={handleSelectCategory}
                />
              ))}
            </div>
          )}
        </div>

        <div className="w-72 flex-shrink-0 bg-white rounded-xl border border-gray-100 shadow-sm overflow-y-auto">
          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {selectedCategory ? selectedCategory.name : 'All Articles'}
            </p>
            <span className="text-xs text-gray-400">{filteredArticles.length}</span>
          </div>
          {filteredArticles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <FileText className="w-8 h-8 mb-2" />
              <p className="text-sm">No articles</p>
            </div>
          ) : (
            <div className="p-2 space-y-0.5">
              {filteredArticles.map((article) => (
                <button
                  key={article.id}
                  onClick={() => {
                    setEditingArticle(false);
                    fetchArticleDetail(article.id, article);
                  }}
                  className={cn(
                    'w-full text-left px-3 py-2.5 rounded-lg transition-colors',
                    selectedArticle?.id === article.id ? 'bg-blue-50' : 'hover:bg-gray-50'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-gray-900 line-clamp-2">{article.title}</p>
                    <Badge variant={STATUS_VARIANTS[article.status] || 'gray'} className="flex-shrink-0 text-[10px]">
                      {article.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{formatRelativeTime(article.updatedAt)}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 bg-white rounded-xl border border-gray-100 shadow-sm overflow-y-auto">
          {!selectedArticle ? (
            <EmptyState
              icon={<FileText className="w-8 h-8 text-gray-300" />}
              title="Select an article"
              description="Click an article from the list to view its content"
              className="h-full"
            />
          ) : (
            <ArticleDetail
              article={selectedArticle}
              categories={categories}
              editing={editingArticle}
              onEdit={() => setEditingArticle(true)}
              onCancelEdit={() => setEditingArticle(false)}
              onDelete={() => handleDeleteArticle(selectedArticle.id)}
              onPublish={() => handlePublish(selectedArticle.id)}
              onArchive={() => handleArchive(selectedArticle.id)}
              onSaved={(updated) => {
                setSelectedArticle(updated);
                setEditingArticle(false);
                Promise.all([
                  loadArticles(selectedCategory?.id),
                  load(),
                ]);
              }}
            />
          )}
        </div>
      </div>

      <CreateCategoryModal
        open={showCreateCategory}
        categories={categories}
        onClose={() => setShowCreateCategory(false)}
        onCreated={() => {
          setShowCreateCategory(false);
          load();
        }}
      />

      <CreateArticleModal
        open={showCreateArticle}
        categories={categories}
        defaultCategoryId={selectedCategory?.id}
        onClose={() => setShowCreateArticle(false)}
        onCreated={() => {
          setShowCreateArticle(false);
          Promise.all([
            loadArticles(selectedCategory?.id),
            load(),
          ]);
        }}
      />
    </div>
  );
}

type CategoryNode = {
  category: KnowledgeCategory;
  children: CategoryNode[];
};

type CategoryOption = {
  id: string;
  label: string;
};

function buildCategoryTree(categories: KnowledgeCategory[]): CategoryNode[] {
  const byId = new Map<string, CategoryNode>();
  const roots: CategoryNode[] = [];

  categories.forEach((category) => {
    byId.set(category.id, { category, children: [] });
  });

  categories.forEach((category) => {
    const node = byId.get(category.id);
    if (!node) return;

    if (category.parentId && byId.has(category.parentId)) {
      byId.get(category.parentId)?.children.push(node);
      return;
    }

    roots.push(node);
  });

  return roots;
}

function buildCategoryOptions(categories: KnowledgeCategory[]): CategoryOption[] {
  const nodes = buildCategoryTree(categories);
  const options: CategoryOption[] = [];

  const walk = (items: CategoryNode[], level: number) => {
    items.forEach((item) => {
      const prefix = level > 0 ? `${'— '.repeat(level)}` : '';
      options.push({
        id: item.category.id,
        label: `${prefix}${item.category.name}`,
      });
      if (item.children.length > 0) {
        walk(item.children, level + 1);
      }
    });
  };

  walk(nodes, 0);
  return options;
}

function CategoryTreeItem({
  node,
  level,
  selectedCategoryId,
  collapsedMap,
  onToggleCollapse,
  onSelectCategory,
}: {
  node: CategoryNode;
  level: number;
  selectedCategoryId?: string;
  collapsedMap: Record<string, boolean>;
  onToggleCollapse: (categoryId: string) => void;
  onSelectCategory: (category: KnowledgeCategory) => void;
}) {
  const { category, children } = node;
  const hasChildren = children.length > 0;
  const isCollapsed = collapsedMap[category.id] ?? false;
  const selected = selectedCategoryId === category.id;

  return (
    <div>
      <button
        onClick={() => onSelectCategory(category)}
        className={cn(
          'w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-sm transition-colors text-left',
          selected ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
        )}
        style={{ paddingLeft: `${10 + level * 16}px` }}
      >
        <span
          className={cn('w-4 h-4 flex items-center justify-center flex-shrink-0', !hasChildren && 'opacity-0')}
          onClick={(e) => {
            e.stopPropagation();
            if (hasChildren) onToggleCollapse(category.id);
          }}
        >
          {hasChildren ? (
            isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />
          ) : null}
        </span>
        <FolderOpen className="w-4 h-4 flex-shrink-0" />
        <span className="truncate">{category.name}</span>
        {category.articleCount !== undefined && (
          <span className="ml-auto text-xs text-gray-400">{category.articleCount}</span>
        )}
      </button>

      {!isCollapsed && children.map((child) => (
        <CategoryTreeItem
          key={child.category.id}
          node={child}
          level={level + 1}
          selectedCategoryId={selectedCategoryId}
          collapsedMap={collapsedMap}
          onToggleCollapse={onToggleCollapse}
          onSelectCategory={onSelectCategory}
        />
      ))}
    </div>
  );
}

function ArticleDetail({ article, categories, editing, onEdit, onCancelEdit, onDelete, onPublish, onArchive, onSaved }: {
  article: KnowledgeArticle;
  categories: KnowledgeCategory[];
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onPublish: () => void;
  onArchive: () => void;
  onSaved: (updated: KnowledgeArticle) => void;
}) {
  const categoryOptions = buildCategoryOptions(categories);

  const { register, handleSubmit, reset, control, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: {
      title: article.title,
      content: article.content,
      summary: article.summary ?? article.excerpt,
      categoryId: article.categoryId ?? '',
    },
  });

  useEffect(() => {
    reset({
      title: article.title,
      content: article.content,
      summary: article.summary ?? article.excerpt,
      categoryId: article.categoryId ?? '',
    });
  }, [article, reset]);

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      const categoryId = typeof data.categoryId === 'string' ? data.categoryId.trim() : '';
      const payload = {
        ...data,
        categoryId: categoryId || undefined,
      };

      const res = await knowledgeApi.updateArticle(article.id, payload);
      toast.success('Article saved');
      onSaved(normalizeArticle(res.data.data));
    } catch {
      toast.error('Failed to save article');
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Article Header */}
      <div className="p-4 border-b border-gray-100 flex items-start justify-between gap-3 flex-shrink-0">
        <div className="flex-1 min-w-0">
          {editing ? (
            <input {...register('title', { required: true })} className="input-field text-lg font-bold" />
          ) : (
            <h2 className="text-lg font-bold text-gray-900">{article.title}</h2>
          )}
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={STATUS_VARIANTS[article.status] || 'gray'}>{article.status}</Badge>
            <span className="text-xs text-gray-400">Updated {formatRelativeTime(article.updatedAt)}</span>
            <span className="text-xs text-gray-400">· {article.viewCount ?? 0} views</span>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {editing ? (
            <>
              <button onClick={onCancelEdit} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
                <X className="w-4 h-4" />
              </button>
              <button
                form="edit-article-form"
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-xs rounded-lg hover:bg-blue-700"
              >
                <Save className="w-3.5 h-3.5" /> {isSubmitting ? 'Saving...' : 'Save'}
              </button>
            </>
          ) : (
            <>
              {article.status === 'DRAFT' && (
                <button
                  onClick={onPublish}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-green-600 text-white text-xs rounded-lg hover:bg-green-700"
                >
                  <Eye className="w-3.5 h-3.5" /> Publish
                </button>
              )}
              {article.status !== 'ARCHIVED' && (
                <button
                  onClick={onArchive}
                  className="flex items-center gap-1 px-2.5 py-1.5 bg-amber-600 text-white text-xs rounded-lg hover:bg-amber-700"
                >
                  <FolderOpen className="w-3.5 h-3.5" /> Archive
                </button>
              )}
              <button onClick={onEdit} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                <Edit2 className="w-4 h-4" />
              </button>
              <button onClick={onDelete} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg">
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Article Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {editing ? (
          <form id="edit-article-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Excerpt</label>
              <textarea {...register('summary')} className="input-field" rows={2} placeholder="Short summary..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select {...register('categoryId')} className="input-field">
                <option value="">Select category</option>
                {categoryOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
              <Controller
                name="content"
                control={control}
                rules={{ required: true }}
                render={({ field }) => (
                  <ReactQuill
                    theme="snow"
                    value={typeof field.value === 'string' ? field.value : ''}
                    onChange={field.onChange}
                    modules={EDITOR_MODULES}
                    formats={EDITOR_FORMATS}
                    className="bg-white kb-article-editor"
                  />
                )}
              />
            </div>
          </form>
        ) : (
          <div className="prose prose-sm max-w-none">
            {(article.summary ?? article.excerpt) && (
              <p className="text-gray-500 italic border-l-4 border-blue-200 pl-4 mb-4">{article.summary ?? article.excerpt}</p>
            )}
            {article.content ? (
              <div
                className="text-gray-800 text-sm leading-relaxed"
                dangerouslySetInnerHTML={{ __html: sanitizeArticleContent(article.content) }}
              />
            ) : (
              <div className="text-gray-500 text-sm">No content yet.</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function CreateCategoryModal({ open, categories, onClose, onCreated }: {
  open: boolean; categories: KnowledgeCategory[]; onClose: () => void; onCreated: () => void;
}) {
  const categoryOptions = buildCategoryOptions(categories);

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: {
      name: '',
      description: '',
      parentId: '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: '',
        description: '',
        parentId: '',
      });
    }
  }, [open, reset]);

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      const parentId = typeof data.parentId === 'string' ? data.parentId.trim() : '';
      const payload = {
        name: data.name,
        description: data.description,
        parentId: parentId || undefined,
      };

      await knowledgeApi.createCategory(payload);
      toast.success('Category created');
      reset();
      onCreated();
    } catch {
      toast.error('Failed to create category');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Category"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-cat-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Category'}
          </button>
        </>
      }
    >
      <form id="create-cat-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Category Name *</label>
          <input {...register('name', { required: true })} className="input-field" placeholder="e.g. Getting Started" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea {...register('description')} className="input-field" rows={2} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Parent Category</label>
          <select {...register('parentId')} className="input-field">
            <option value="">None (root category)</option>
            {categoryOptions.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}

function CreateArticleModal({ open, categories, defaultCategoryId, onClose, onCreated }: {
  open: boolean; categories: KnowledgeCategory[]; defaultCategoryId?: string;
  onClose: () => void; onCreated: () => void;
}) {
  const categoryOptions = buildCategoryOptions(categories);

  const { register, handleSubmit, reset, control, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: { categoryId: defaultCategoryId, status: 'DRAFT' },
  });

  useEffect(() => {
    if (open) {
      reset({ categoryId: defaultCategoryId ?? '', status: 'DRAFT', title: '', summary: '', content: '' });
    }
  }, [open, defaultCategoryId, reset]);

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      const { status, ...articlePayload } = data;

      const categoryId = typeof articlePayload.categoryId === 'string' ? articlePayload.categoryId.trim() : '';
      const payload = {
        ...articlePayload,
        title: typeof articlePayload.title === 'string' ? articlePayload.title.trim() : articlePayload.title,
        summary: typeof articlePayload.summary === 'string' ? articlePayload.summary.trim() : articlePayload.summary,
        categoryId: categoryId || undefined,
      };

      const res = await knowledgeApi.createArticle(payload);
      if (status === 'PUBLISHED') {
        await knowledgeApi.publishArticle(res.data.data.id);
      }
      toast.success('Article created');
      reset();
      onCreated();
    } catch (error: any) {
      const apiMessage = error?.response?.data?.message;
      toast.error(apiMessage || 'Failed to create article');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Article"
      size="xl"
      footer={
        <>
          <button onClick={onClose} className="btn-secondary">Cancel</button>
          <button form="create-article-form" type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Creating...' : 'Create Article'}
          </button>
        </>
      }
    >
      <form id="create-article-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
          <input {...register('title', { required: true })} className="input-field" placeholder="Article title" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select {...register('categoryId')} className="input-field">
              <option value="">Select category</option>
              {categoryOptions.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select {...register('status')} className="input-field">
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Excerpt</label>
          <textarea {...register('summary')} className="input-field" rows={2} placeholder="Brief summary..." />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Content *</label>
          <Controller
            name="content"
            control={control}
            rules={{ required: true }}
            render={({ field }) => (
              <ReactQuill
                theme="snow"
                value={typeof field.value === 'string' ? field.value : ''}
                onChange={field.onChange}
                modules={EDITOR_MODULES}
                formats={EDITOR_FORMATS}
                className="bg-white kb-article-editor"
              />
            )}
          />
        </div>
      </form>
    </Modal>
  );
}
