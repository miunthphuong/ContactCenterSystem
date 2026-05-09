import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  BookOpen, Plus, ChevronRight, ChevronDown, Search,
  FileText, Eye, Edit2, Trash2, FolderOpen, Save, X,
} from 'lucide-react';
import { knowledgeApi } from '../../services/api';
import { KnowledgeCategory, KnowledgeArticle } from '../../types';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { formatRelativeTime } from '../../utils/format';
import { cn } from '../../utils/cn';
import { matchesIgnoringDiacritics } from '../../utils/stringNormalization';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';

const STATUS_VARIANTS: Record<string, 'success' | 'warning' | 'gray'> = {
  PUBLISHED: 'success',
  DRAFT: 'warning',
  ARCHIVED: 'gray',
};

interface CategoryNode {
  category: KnowledgeCategory;
  children: CategoryNode[];
}

interface CategoryOption {
  id: string;
  label: string;
}

function buildCategoryTree(categories: KnowledgeCategory[]): CategoryNode[] {
  const nodeMap = new Map<string, CategoryNode>();
  const roots: CategoryNode[] = [];

  categories.forEach((category) => {
    nodeMap.set(category.id, { category, children: [] });
  });

  nodeMap.forEach((node) => {
    const parentId = node.category.parentId;
    const parentNode = parentId ? nodeMap.get(parentId) : null;

    if (parentNode && parentId !== node.category.id) {
      parentNode.children.push(node);
      return;
    }

    roots.push(node);
  });

  const sortNodes = (nodes: CategoryNode[]) => {
    nodes.sort((a, b) => a.category.name.localeCompare(b.category.name, 'vi'));
    nodes.forEach((node) => sortNodes(node.children));
  };

  sortNodes(roots);
  return roots;
}

function buildCategoryOptions(categories: KnowledgeCategory[]): CategoryOption[] {
  const nodes = buildCategoryTree(categories);
  const options: CategoryOption[] = [];

  const walk = (items: CategoryNode[], parentPath: string[]) => {
    items.forEach((item) => {
      const fullPath = [...parentPath, item.category.name].join(' > ');
      options.push({ id: item.category.id, label: fullPath });
      if (item.children.length > 0) {
        walk(item.children, [...parentPath, item.category.name]);
      }
    });
  };

  walk(nodes, []);
  return options;
}

export default function Knowledge() {
  const [categories, setCategories] = useState<KnowledgeCategory[]>([]);
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<KnowledgeCategory | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<KnowledgeArticle | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showCreateCategory, setShowCreateCategory] = useState(false);
  const [showCreateArticle, setShowCreateArticle] = useState(false);
  const [editingArticle, setEditingArticle] = useState(false);
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const knowledgeObserverRef = useRef<IntersectionObserver | null>(null);
  // Refs so the callback-ref observer never goes stale
  const hasMoreRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const pageRef = useRef(0);
  const selectedCategoryIdRef = useRef<string | undefined>(undefined);
  const categoryTree = useMemo(() => buildCategoryTree(categories), [categories]);
  const categoryOptions = useMemo(() => buildCategoryOptions(categories), [categories]);

  const load = async () => {
    setLoading(true);
    try {
      const catRes = await knowledgeApi.getCategories().catch(() => ({ data: { data: [] } }));
      setCategories(catRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  const loadArticles = async (categoryId?: string, currentPage = 0, append = false) => {
    if (append) { setLoadingMore(true); loadingMoreRef.current = true; }
    try {
      const res = await knowledgeApi.getArticles({
        categoryId,
        page: currentPage,
        size: PAGE_SIZE,
      }).catch(() => ({ data: { data: { content: [], totalPages: 0, totalElements: 0, number: 0 } } }));

      const paged = res.data.data || {};
      const newItems = paged.content || [];
      if (append) {
        setArticles((prev) => [...prev, ...newItems]);
      } else {
        setArticles(newItems);
      }
      const tp = paged.totalPages || 0;
      const more = currentPage < tp - 1;
      setHasMore(more);
      hasMoreRef.current = more;
      setTotalElements(paged.totalElements || 0);
      setPage(currentPage);
      pageRef.current = currentPage;
    } catch {
      if (!append) {
        setArticles([]);
        setHasMore(false);
        hasMoreRef.current = false;
        setTotalElements(0);
      }
    } finally {
      if (append) { setLoadingMore(false); loadingMoreRef.current = false; }
    }
  };

  useEffect(() => { load(); }, []);

  // Reset and reload when category or search changes
  useEffect(() => {
    selectedCategoryIdRef.current = selectedCategory?.id;
    setArticles([]);
    setPage(0); pageRef.current = 0;
    setHasMore(false); hasMoreRef.current = false;
    if (searchQuery) {
      knowledgeApi.search(searchQuery, 0, PAGE_SIZE).then((res) => {
        const paged = res.data.data || {};
        setArticles(paged.content || []);
        const more = 0 < (paged.totalPages || 0) - 1;
        setHasMore(more); hasMoreRef.current = more;
        setTotalElements(paged.totalElements || 0);
        setSelectedCategory(null);
      }).catch(() => {
        setArticles([]);
        setHasMore(false); hasMoreRef.current = false;
        setTotalElements(0);
      });
    } else {
      loadArticles(selectedCategory?.id, 0, false);
    }
  }, [searchQuery, selectedCategory]); // eslint-disable-line react-hooks/exhaustive-deps

  // Callback ref: observer is created/destroyed exactly when sentinel enters/leaves the DOM
  const articleSentinelRef = useCallback((node: HTMLDivElement | null) => {
    if (knowledgeObserverRef.current) {
      knowledgeObserverRef.current.disconnect();
      knowledgeObserverRef.current = null;
    }
    if (!node) return;
    knowledgeObserverRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreRef.current && !loadingMoreRef.current) {
          loadingMoreRef.current = true;
          loadArticles(selectedCategoryIdRef.current, pageRef.current + 1, true);
        }
      },
      { threshold: 0.1 }
    );
    knowledgeObserverRef.current.observe(node);
  }, []); // stable — reads live state via refs

  const handleSelectCategory = (cat: KnowledgeCategory) => {
    setSearchQuery('');
    setSelectedCategory(cat);
    setSelectedArticle(null);
    setEditingArticle(false);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setSelectedArticle(null);
    setEditingArticle(false);
  };

  const handleDeleteArticle = async (id: string) => {
    if (!confirm('Delete this article?')) return;
    try {
      await knowledgeApi.deleteArticle(id);
      toast.success('Article deleted');
      setSelectedArticle(null);
      loadArticles(selectedCategory?.id, 0, false);
      load();
    } catch {
      toast.error('Failed to delete article');
    }
  };

  const handlePublish = async (id: string) => {
    try {
      await knowledgeApi.publishArticle(id);
      toast.success('Article published');
      loadArticles(selectedCategory?.id, 0, false);
      if (selectedArticle?.id === id) {
        setSelectedArticle((prev) => prev ? { ...prev, status: 'PUBLISHED' } : null);
      }
    } catch {
      toast.error('Failed to publish article');
    }
  };

  const handleArchive = async (id: string) => {
    try {
      await knowledgeApi.archiveArticle(id);
      toast.success('Article archived');
      loadArticles(selectedCategory?.id, 0, false);
      load();
      if (selectedArticle?.id === id) {
        setSelectedArticle((prev) => prev ? { ...prev, status: 'ARCHIVED' } : null);
      }
    } catch {
      toast.error('Failed to archive article');
    }
  };

  const handleEditArticle = async (id: string) => {
    try {
      const res = await knowledgeApi.getArticle(id);
      const fullArticle = res.data.data;
      if (fullArticle) {
        setSelectedArticle(fullArticle);
      }
      setEditingArticle(true);
    } catch {
      toast.error('Failed to load article for editing');
    }
  };

  const handleDeleteCategory = async (category: KnowledgeCategory) => {
    const count = category.articleCount ?? 0;
    if (count > 0) {
      toast.error('Only empty categories can be deleted');
      return;
    }

    if (!confirm(`Delete category \"${category.name}\"?`)) return;

    try {
      await knowledgeApi.deleteCategory(category.id);
      toast.success('Category deleted');

      const nextCategoryId = selectedCategory?.id === category.id ? undefined : selectedCategory?.id;

      if (selectedCategory?.id === category.id) {
        setSelectedCategory(null);
      }

      await load();
      await loadArticles(nextCategoryId, 0, false);
    } catch {
      toast.error('Failed to delete category');
    }
  };

  return (
    <div className="p-6 h-full flex flex-col space-y-4">
      {/* Header */}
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

      {/* Search */}
      <div className="relative flex-shrink-0">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search articles..."
          className="w-full max-w-md input-field pl-10"
        />
      </div>

      {/* Three-pane layout */}
      <div className="flex gap-4 flex-1 min-h-0">
        {/* Categories Pane */}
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
                  setSearchQuery('');
                  setPage(0);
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
              {categoryTree.map((node) => (
                <CategoryTreeItem
                  key={node.category.id}
                  node={node}
                  level={0}
                  selectedId={selectedCategory?.id}
                  onClick={handleSelectCategory}
                  onDelete={handleDeleteCategory}
                />
              ))}
            </div>
          )}
        </div>

        {/* Articles List Pane */}
        <div className="w-72 flex-shrink-0 bg-white rounded-xl border border-gray-100 shadow-sm flex flex-col min-h-0">
          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              {selectedCategory ? selectedCategory.name : 'All Articles'}
            </p>
            <span className="text-xs text-gray-400">{totalElements}</span>
          </div>
          <div className="flex-1 overflow-y-auto">
            {articles.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                <FileText className="w-8 h-8 mb-2" />
                <p className="text-sm">No articles</p>
              </div>
            ) : (
              <div className="p-2 space-y-0.5">
                {articles.map((article) => (
                  <button
                    key={article.id}
                    onClick={() => { setSelectedArticle(article); setEditingArticle(false); }}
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
            {/* Infinite scroll sentinel */}
            <div ref={articleSentinelRef} className="h-4" />
            {loadingMore ? (
              <div className="flex justify-center py-2">
                <LoadingSpinner />
              </div>
            ) : !hasMore && articles.length > 0 && (
              <p className="text-center text-xs text-gray-400 py-3">All articles loaded</p>
            )}
          </div>
        </div>

        {/* Article Detail Pane */}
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
              categoryOptions={categoryOptions}
              editing={editingArticle}
              onEdit={() => handleEditArticle(selectedArticle.id)}
              onCancelEdit={() => setEditingArticle(false)}
              onDelete={() => handleDeleteArticle(selectedArticle.id)}
              onPublish={() => handlePublish(selectedArticle.id)}
              onArchive={() => handleArchive(selectedArticle.id)}
              onSaved={(updated) => {
                setSelectedArticle(updated);
                setEditingArticle(false);
                loadArticles(selectedCategory?.id, 0, false);
                load();
              }}
            />
          )}
        </div>
      </div>

      <CreateCategoryModal
        open={showCreateCategory}
        categoryOptions={categoryOptions}
        onClose={() => setShowCreateCategory(false)}
        onCreated={() => { setShowCreateCategory(false); load(); }}
      />

      <CreateArticleModal
        open={showCreateArticle}
        categoryOptions={categoryOptions}
        defaultCategoryId={selectedCategory?.id}
        onClose={() => setShowCreateArticle(false)}
        onCreated={() => {
          setShowCreateArticle(false);
          loadArticles(selectedCategory?.id);
          load();
        }}
      />
    </div>
  );
}

function CategoryTreeItem({ node, level, selectedId, onClick, onDelete }: {
  node: CategoryNode;
  level: number;
  selectedId?: string;
  onClick: (cat: KnowledgeCategory) => void;
  onDelete: (cat: KnowledgeCategory) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        style={{ paddingLeft: `${10 + level * 14}px` }}
        className={cn(
          'w-full flex items-center gap-2 pr-2.5 py-2 rounded-lg text-sm transition-colors',
          selectedId === node.category.id ? 'bg-blue-50 text-blue-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
        )}
      >
        <button
          type="button"
          onClick={() => onClick(node.category)}
          className="flex items-center gap-2 min-w-0 flex-1 text-left"
        >
          {hasChildren ? (
            <span
              role="button"
              aria-label={expanded ? 'Collapse category' : 'Expand category'}
              onClick={(event) => {
                event.stopPropagation();
                setExpanded((prev) => !prev);
              }}
              className="flex items-center justify-center w-4 h-4 rounded hover:bg-gray-100"
            >
              {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </span>
          ) : (
            <span className="w-4 h-4" />
          )}
          <span className="w-4 h-4 flex items-center justify-center text-sm leading-none">
            {node.category.icon || <FolderOpen className="w-4 h-4 flex-shrink-0" />}
          </span>
          <span className="truncate">{node.category.name}</span>
        </button>

        {node.category.articleCount !== undefined && (
          <span className="ml-auto text-xs text-gray-400">{node.category.articleCount}</span>
        )}

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onDelete(node.category);
          }}
          disabled={(node.category.articleCount ?? 0) > 0}
          title={(node.category.articleCount ?? 0) > 0 ? 'Only empty category can be deleted' : 'Delete category'}
          className="ml-1 p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {hasChildren && expanded && (
        <div className="space-y-0.5">
          {node.children.map((child) => (
            <CategoryTreeItem
              key={child.category.id}
              node={child}
              level={level + 1}
              selectedId={selectedId}
              onClick={onClick}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ArticleDetail({ article, categoryOptions, editing, onEdit, onCancelEdit, onDelete, onPublish, onArchive, onSaved }: {
  article: KnowledgeArticle;
  categoryOptions: CategoryOption[];
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onPublish: () => void;
  onArchive: () => void;
  onSaved: (updated: KnowledgeArticle) => void;
}) {
  const articleSummary = article.excerpt ?? (article as { summary?: string }).summary ?? '';

  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: {
      title: article.title || '',
      categoryId: article.categoryId || article.category?.id || '',
      content: article.content || '',
      excerpt: articleSummary,
    },
  });

  useEffect(() => {
    reset({
      title: article.title || '',
      categoryId: article.categoryId || article.category?.id || '',
      content: article.content || '',
      excerpt: article.excerpt ?? (article as { summary?: string }).summary ?? '',
    });
  }, [article, reset]);

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      const payload = {
        title: data.title ? String(data.title) : undefined,
        content: data.content ? String(data.content) : undefined,
        summary: data.excerpt ? String(data.excerpt) : undefined,
        categoryId: data.categoryId ? String(data.categoryId) : undefined,
      };

      const res = await knowledgeApi.updateArticle(article.id, payload);
      toast.success('Article saved');
      onSaved(res.data.data);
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
                  <Trash2 className="w-3.5 h-3.5" /> Archive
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select {...register('categoryId')} className="input-field">
                <option value="">No category</option>
                {categoryOptions.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Excerpt</label>
              <textarea {...register('excerpt')} className="input-field" rows={2} placeholder="Short summary..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
              <textarea {...register('content', { required: true })} className="input-field font-mono text-sm" rows={20} />
            </div>
          </form>
        ) : (
          <div className="prose prose-sm max-w-none">
            {article.excerpt && (
              <p className="text-gray-500 italic border-l-4 border-blue-200 pl-4 mb-4">{article.excerpt}</p>
            )}
            <div className="text-gray-800 whitespace-pre-wrap text-sm leading-relaxed">
              {article.content || 'No content yet.'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CreateCategoryModal({ open, categoryOptions, onClose, onCreated }: {
  open: boolean;
  categoryOptions: CategoryOption[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      await knowledgeApi.createCategory(data);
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
            {categoryOptions.map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Icon (emoji)</label>
          <input {...register('icon')} className="input-field" placeholder="📚" maxLength={4} />
        </div>
      </form>
    </Modal>
  );
}

function CreateArticleModal({ open, categoryOptions, defaultCategoryId, onClose, onCreated }: {
  open: boolean;
  categoryOptions: CategoryOption[];
  defaultCategoryId?: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm<Record<string, unknown>>({
    defaultValues: { categoryId: defaultCategoryId, status: 'DRAFT' },
  });

  const onSubmit = async (data: Record<string, unknown>) => {
    try {
      await knowledgeApi.createArticle(data);
      toast.success('Article created');
      reset();
      onCreated();
    } catch {
      toast.error('Failed to create article');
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
              {categoryOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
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
          <textarea {...register('excerpt')} className="input-field" rows={2} placeholder="Brief summary..." />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Content *</label>
          <textarea {...register('content', { required: true })} className="input-field font-mono text-sm" rows={10} placeholder="Article content..." />
        </div>
      </form>
    </Modal>
  );
}
