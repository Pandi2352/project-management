import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageCircleCode, Search, X, Heart, Loader2, AlertCircle, RefreshCw,
  Pencil, Trash2, Send, Clock, Sparkles, ArrowLeft, Eye, FileEdit, TrendingUp,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Avatar } from '../../components/common/Avatar';
import { Drawer } from '../../components/common/Drawer';
import { Select } from '../../components/common/Select';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../components/common/toast/ToastContext';
import { useAuth } from '../../context/AuthContext';
import {
  useTechTalkPosts,
  useCreateTechTalkPost,
  useUpdateTechTalkPost,
  usePublishTechTalkPost,
  useLikeTechTalkPost,
  useDeleteTechTalkPost,
} from '../../hooks/useTechTalk';
import { RichTextEditor } from '../../components/editor/RichTextEditor';
import { RichTextRenderer } from '../../components/editor/RichTextRenderer';
import { TagInput } from '../../components/editor/TagInput';
import { getApiErrorMessage } from '../../services/apiClient';
import { techTalkService } from '../../services/techTalk.service';
import type { GenerateResponse, TrendingTopic } from '../../services/techTalk.service';
import type { TechTalkPost } from '../../types/users';
import { formatRelativeTime } from '../../utils/format';

const TAG_COLORS = [
  'bg-blue-100 text-blue-700 border-blue-200', 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'bg-purple-100 text-purple-700 border-purple-200', 'bg-amber-100 text-amber-700 border-amber-200',
  'bg-rose-100 text-rose-700 border-rose-200', 'bg-cyan-100 text-cyan-700 border-cyan-200',
  'bg-indigo-100 text-indigo-700 border-indigo-200', 'bg-teal-100 text-teal-700 border-teal-200',
];

function tagColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

export const TechTalkPage: React.FC = () => {
  const toast = useToast();
  const { user: currentUser, hasPermission } = useAuth();
  const { data: posts, isLoading, isError, error, refetch, isFetching } = useTechTalkPosts();
  const createPost = useCreateTechTalkPost();
  const updatePost = useUpdateTechTalkPost();
  const publishPost = usePublishTechTalkPost();
  const likePost = useLikeTechTalkPost();
  const deletePost = useDeleteTechTalkPost();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [aiOpen, setAiOpen] = useState(false);
  const [trendingOpen, setTrendingOpen] = useState(false);
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingPage, setTrendingPage] = useState(1);
  const [trendingLoadMore, setTrendingLoadMore] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiSize, setAiSize] = useState<'short' | 'medium' | 'long'>('medium');
  const [aiTone, setAiTone] = useState<'professional' | 'casual' | 'technical'>('professional');
  const [aiInstructions, setAiInstructions] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const [generated, setGenerated] = useState<GenerateResponse | null>(null);

  const [editingPost, setEditingPost] = useState<TechTalkPost | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [viewingPost, setViewingPost] = useState<TechTalkPost | null>(null);

  const [qaQuestion, setQaQuestion] = useState('');
  const [qaAnswer, setQaAnswer] = useState<string | null>(null);
  const [qaLoading, setQaLoading] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [sqLoading, setSqLoading] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    if (!viewingPost) return;
    setQaAnswer(null);
    setQaQuestion('');
    setSqLoading(true);
    techTalkService.getSuggestedQuestions(viewingPost.id).then(setSuggestedQuestions).catch(() => {}).finally(() => setSqLoading(false));
  }, [viewingPost]);

  const allTags = useMemo(() => {
    if (!posts) return [];
    const tagSet = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (!posts) return [];
    let filtered = posts;
    if (selectedTag) filtered = filtered.filter((p) => p.tags.includes(selectedTag));
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase();
      filtered = filtered.filter(
        (p) => p.title.toLowerCase().includes(q) || p.content.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)),
      );
    }
    return filtered;
  }, [posts, debouncedSearch, selectedTag]);

  const openAi = () => {
    setAiPrompt('');
    setAiSize('medium');
    setAiTone('professional');
    setAiInstructions('');
    setGenerated(null);
    setAiOpen(true);
  };

  const openTrending = async () => {
    setTrendingOpen(true);
    setTrendingPage(1);
    setTrendingLoadMore(false);
    setTrendingLoading(true);
    try {
      const topics = await techTalkService.getTrendingTopics(1);
      setTrendingTopics(topics);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load popular topics'));
    } finally {
      setTrendingLoading(false);
    }
  };

  const handleLoadMoreTrending = async () => {
    const nextPage = trendingPage + 1;
    setTrendingLoadMore(true);
    try {
      const topics = await techTalkService.getTrendingTopics(nextPage);
      setTrendingTopics((prev) => [...prev, ...topics]);
      setTrendingPage(nextPage);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to load more topics'));
    } finally {
      setTrendingLoadMore(false);
    }
  };

  const handleSelectTrending = (topic: string) => {
    setTrendingOpen(false);
    setAiPrompt(topic);
    setAiSize('medium');
    setAiTone('professional');
    setAiInstructions('');
    setGenerated(null);
    setAiOpen(true);
  };

  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) { toast.error('Please describe what you want to post about'); return; }
    setAiLoading(true);
    try {
      const result = await techTalkService.generate({
        prompt: aiPrompt.trim(),
        size: aiSize,
        tone: aiTone,
        instructions: aiInstructions.trim() || undefined,
      });
      setGenerated(result);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'AI generation failed. Check your API key.'));
    } finally {
      setAiLoading(false);
    }
  };

  const handleSavePost = async (status: 'draft' | 'published') => {
    if (!generated) return;
    if (!generated.title.trim()) { toast.error('Title is required'); return; }
    const plainText = generated.content.replace(/<[^>]*>/g, '').trim();
    if (!plainText) { toast.error('Content is required'); return; }
    try {
      await createPost.mutateAsync({
        title: generated.title.trim(),
        content: generated.content,
        tags: generated.tags || [],
        status,
      });
      toast.success(status === 'published' ? 'Post published!' : 'Draft saved');
      setAiOpen(false);
      setGenerated(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to create post'));
    }
  };

  const openEdit = (post: TechTalkPost) => {
    setEditingPost(post);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditTags(post.tags);
  };

  const handleEditSave = async () => {
    if (!editingPost) return;
    if (!editTitle.trim()) { toast.error('Title is required'); return; }
    if (!editContent.replace(/<[^>]*>/g, '').trim()) { toast.error('Content is required'); return; }
    try {
      await updatePost.mutateAsync({ id: editingPost.id, payload: { title: editTitle.trim(), content: editContent, tags: editTags } });
      toast.success('Post updated');
      setEditingPost(null);
    } catch (err) { toast.error(getApiErrorMessage(err, 'Failed to update post')); }
  };

  const handlePublish = async (id: string) => {
    try {
      await publishPost.mutateAsync(id);
      toast.success('Post published');
    } catch (err) { toast.error(getApiErrorMessage(err, 'Failed to publish')); }
  };

  const handleLike = async (post: TechTalkPost) => {
    if (!currentUser) return;
    try { await likePost.mutateAsync({ id: post.id, liked: post.likes.includes(currentUser.id) }); }
    catch (err) { toast.error(getApiErrorMessage(err, 'Failed to update like')); }
  };

  const handleAskAi = async () => {
    if (!viewingPost || !qaQuestion.trim()) return;
    setQaLoading(true);
    setQaAnswer(null);
    try {
      const answer = await techTalkService.askAi(viewingPost.id, qaQuestion.trim());
      setQaAnswer(answer);
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to get answer'));
    } finally {
      setQaLoading(false);
    }
  };

  const handleSuggestedClick = (q: string) => {
    setQaQuestion(q);
    if (viewingPost) {
      setQaLoading(true);
      setQaAnswer(null);
      techTalkService.askAi(viewingPost.id, q).then(setQaAnswer).catch(() => {}).finally(() => setQaLoading(false));
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deletePost.mutateAsync(deletingId);
      toast.success('Post deleted');
      setDeletingId(null);
    } catch (err) { toast.error(getApiErrorMessage(err, 'Failed to delete post')); }
  };

  const canCreate = hasPermission('techtalk:create');

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Header */}
      <div className="px-8 pt-6 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="bg-primary-glow/15 text-primary rounded-md p-2 border border-primary/25 flex items-center justify-center">
            <MessageCircleCode className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
              Tech Talk
              {isFetching && !isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-400" />}
            </h1>
            <p className="text-xs text-slate-500 font-semibold">{posts?.length ?? 0} posts</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-56">
            <Input placeholder="Search posts..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-slate-400" />}
              rightIcon={searchInput ? <button onClick={() => setSearchInput('')} className="text-slate-400 hover:text-slate-600 cursor-pointer pointer-events-auto"><X className="h-4.5 w-4.5" /></button> : undefined} />
          </div>
          {canCreate && (
            <>
              <Button variant="outline" size="md" onClick={openTrending} icon={<TrendingUp className="h-4 w-4" />} className="font-semibold tracking-wide shrink-0">
                Popular Topics
              </Button>
              <Button variant="primary" size="md" onClick={openAi} icon={<Sparkles className="h-4 w-4" />} className="font-semibold tracking-wide shrink-0">
                New Post
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Tag filters */}
      {allTags.length > 0 && (
        <div className="px-8 pb-4 flex flex-wrap items-center gap-2">
          <button onClick={() => setSelectedTag(null)}
            className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${!selectedTag ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>All</button>
          {allTags.map((tag) => (
            <button key={tag} onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors cursor-pointer ${selectedTag === tag ? 'bg-slate-800 text-white border-slate-800' : `bg-white text-slate-600 border-slate-200 hover:bg-slate-50 ${tagColor(tag)}`}`}>{tag}</button>
          ))}
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-8 pb-8 min-h-0">
        {generated ? (
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-purple-100 text-purple-600 p-2 rounded-md"><Sparkles className="h-5 w-5" /></div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Review Generated Post</h3>
                  <p className="text-xs text-slate-500">Edit the content below before publishing</p>
                </div>
              </div>
              <button onClick={() => { setAiOpen(false); setGenerated(null); }}
                className="text-sm font-semibold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer">Cancel</button>
            </div>
            <div className="space-y-5 mb-8">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">Title</label>
                <Input value={generated.title} onChange={(e) => setGenerated({ ...generated, title: e.target.value })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">Preview</label>
                <div className="border border-slate-200 rounded-md p-4 bg-white">
                  <RichTextRenderer content={generated.content} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">Content (edit if needed)</label>
                <RichTextEditor content={generated.content} onChange={(html) => setGenerated({ ...generated, content: html })} />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">Tags</label>
                <TagInput tags={generated.tags} onChange={(tags) => setGenerated({ ...generated, tags })} placeholder="Type tag and press Enter" />
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-slate-200">
              <Button variant="outline" onClick={() => handleSavePost('draft')} className="flex-1 justify-center" icon={<FileEdit className="h-4 w-4" />}
                isLoading={createPost.isPending}>
                Save as Draft
              </Button>
              <Button variant="primary" onClick={() => handleSavePost('published')} className="flex-1 justify-center" icon={<Send className="h-4 w-4" />}
                isLoading={createPost.isPending}>
                Publish
              </Button>
            </div>
          </div>
        ) : viewingPost ? (
          <div className="max-w-3xl mx-auto">
            <button onClick={() => setViewingPost(null)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer mb-6">
              <ArrowLeft className="h-4 w-4" /> Back to posts
            </button>
            <div className="flex items-center gap-3 mb-6">
              <Avatar name={viewingPost.author.name} size="md" />
              <div>
                <p className="text-sm font-bold text-slate-900">{viewingPost.author.name}</p>
                <p className="text-xs text-slate-400 flex items-center gap-1"><Clock className="h-3 w-3" />{formatRelativeTime(viewingPost.createdAt)}</p>
              </div>
              <div className="flex-1" />
              {viewingPost.status === 'draft' && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold border bg-amber-50 text-amber-700 border-amber-200">
                  <FileEdit className="h-3 w-3" /> Draft
                </span>
              )}
              {viewingPost.status === 'draft' && viewingPost.author.userId === currentUser?.id && (
                <button onClick={() => handlePublish(viewingPost.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 transition-colors cursor-pointer">
                  <Eye className="h-3.5 w-3.5" /> Publish
                </button>
              )}
              <button onClick={() => handleLike(viewingPost)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${viewingPost.likes.includes(currentUser?.id || '') ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-500 border-slate-200 hover:text-rose-500'}`}>
                <Heart className={`h-4 w-4 ${viewingPost.likes.includes(currentUser?.id || '') ? 'fill-rose-500' : ''}`} />{viewingPost.likeCount}
              </button>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-4">{viewingPost.title}</h1>
            <RichTextRenderer content={viewingPost.content} className="text-base [&_h2]:text-xl [&_h3]:text-lg [&_p]:my-2 [&_p]:leading-relaxed" />
            {viewingPost.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-8 pt-6 border-t border-slate-200">
                {viewingPost.tags.map((tag) => (
                  <span key={tag} className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-bold border ${tagColor(tag)}`}>{tag}</span>
                ))}
              </div>
            )}

            {/* AI Q&A */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-500" /> Ask AI about this post
              </h3>

              {suggestedQuestions.length > 0 && (
                <div className="mb-3">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Suggested Questions</p>
                  <div className="flex flex-wrap gap-1.5">
                    {sqLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-300" />
                    ) : (
                      suggestedQuestions.map((q, i) => (
                        <button key={i} onClick={() => handleSuggestedClick(q)}
                          className="text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700 rounded-full px-2.5 py-1 transition-colors cursor-pointer">
                          {q}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <input value={qaQuestion} onChange={(e) => setQaQuestion(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !qaLoading) handleAskAi(); }}
                  placeholder="Ask a question about this post..."
                  className="flex-1 px-3 py-2 rounded-md border border-slate-200 bg-white text-xs text-slate-700 placeholder-slate-400 focus:border-purple-300 focus:outline-none focus:ring-1 focus:ring-purple-200" />
                <Button variant="primary" size="sm" onClick={handleAskAi} isLoading={qaLoading} icon={<Send className="h-3.5 w-3.5" />} className="shrink-0">
                  Ask
                </Button>
              </div>

              {qaAnswer && (
                <div className="mt-3 p-3 rounded-md bg-purple-50 border border-purple-100">
                  <div className="flex items-start gap-2">
                    <Sparkles className="h-4 w-4 text-purple-500 mt-0.5 shrink-0" />
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">{qaAnswer}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin mb-3" />
            <p className="text-sm font-medium">Loading posts…</p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="bg-red-50 text-red-500 p-3 rounded-full mb-4 border border-red-100"><AlertCircle className="h-7 w-7" /></div>
            <h3 className="text-base font-bold text-slate-800 mb-1">Could not load posts</h3>
            <p className="text-sm text-slate-500 max-w-sm mb-5">{getApiErrorMessage(error)}</p>
            <Button variant="primary" size="sm" onClick={() => refetch()} icon={<RefreshCw className="h-4 w-4" />}>Retry</Button>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="bg-slate-100 text-slate-400 p-4 rounded-full mb-4 border border-slate-200"><MessageCircleCode className="h-8 w-8" /></div>
            <h3 className="text-base font-bold text-slate-800 mb-1">{debouncedSearch || selectedTag ? 'No matching posts' : 'No posts yet'}</h3>
            <p className="text-sm text-slate-500 max-w-sm mb-5">
              {debouncedSearch || selectedTag ? 'Try a different search.' : 'Ask AI to create the first post!'}
            </p>
            {canCreate && !debouncedSearch && !selectedTag && (
              <Button variant="primary" size="sm" onClick={openAi} icon={<Sparkles className="h-4 w-4" />}>Create First Post with AI</Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {filteredPosts.map((post) => {
              const isAuthor = currentUser?.id === post.author.userId;
              const isLiked = currentUser ? post.likes.includes(currentUser.id) : false;
              const plainPreview = post.content.replace(/<[^>]*>/g, '').slice(0, 150);
              const isDraft = post.status === 'draft';
              return (
                <div key={post.id}
                  className={`bg-white border rounded-lg overflow-hidden hover:shadow-sm transition-all cursor-pointer flex flex-col ${isDraft ? 'border-amber-200/70 hover:border-amber-300' : 'border-slate-200 hover:border-slate-300'}`}
                  onClick={() => setViewingPost(post)}>
                  <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={post.author.name} size="xs" />
                      <div>
                        <p className="text-xs font-bold text-slate-800">{post.author.name}</p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1"><Clock className="h-2.5 w-2.5" />{formatRelativeTime(post.createdAt)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isDraft && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold border bg-amber-50 text-amber-700 border-amber-200">
                          <FileEdit className="h-2.5 w-2.5" /> Draft
                        </span>
                      )}
                      {isAuthor && (
                        <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => openEdit(post)} title="Edit" className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 p-1 rounded-md transition-colors cursor-pointer"><Pencil className="h-3.5 w-3.5" /></button>
                          <button onClick={() => setDeletingId(post.id)} title="Delete" className="text-slate-400 hover:text-red-600 hover:bg-red-50 p-1 rounded-md transition-colors cursor-pointer"><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="px-4 py-2 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 mb-1 line-clamp-1">{post.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">{plainPreview}</p>
                  </div>
                  <div className="px-4 pb-3 pt-1.5 flex items-center justify-between border-t border-slate-100/80 mt-auto">
                    <div className="flex flex-wrap items-center gap-1 max-w-[70%]">
                      {post.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold border ${tagColor(tag)}`}>{tag}</span>
                      ))}
                      {post.tags.length > 3 && <span className="text-[9px] text-slate-400 font-bold">+{post.tags.length - 3}</span>}
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); handleLike(post); }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${isLiked ? 'bg-rose-50 text-rose-600 border-rose-200' : 'bg-white text-slate-500 border-slate-200 hover:text-rose-500'}`}>
                      <Heart className={`h-3 w-3 ${isLiked ? 'fill-rose-500' : ''}`} />{post.likeCount}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Popular Topics Modal */}
      {trendingOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => setTrendingOpen(false)}>
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[80vh] flex flex-col shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-3">
                <div className="bg-orange-100 text-orange-600 p-2 rounded-md"><TrendingUp className="h-5 w-5" /></div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Popular Tech Topics</h3>
                  <p className="text-xs text-slate-500">Pick a topic to create a post with AI</p>
                </div>
              </div>
              <button onClick={() => setTrendingOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {trendingLoading && trendingTopics.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                  <Loader2 className="h-8 w-8 animate-spin mb-3" />
                  <p className="text-sm font-medium">Discovering popular topics…</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {trendingTopics.map((topic, i) => (
                      <button key={i} onClick={() => handleSelectTrending(topic.title)}
                        className="text-left p-4 rounded-lg border border-slate-200 bg-white hover:border-primary/40 hover:bg-primary-glow/5 transition-all cursor-pointer group">
                        <h4 className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors line-clamp-2">{topic.title}</h4>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{topic.description}</p>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-center mt-4">
                    <Button variant="outline" size="sm" onClick={handleLoadMoreTrending} isLoading={trendingLoadMore} icon={<TrendingUp className="h-4 w-4" />}>
                      Load More Topics
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Prompt Modal */}
      {aiOpen && !generated && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          onClick={() => { if (!aiLoading) { setAiOpen(false); } }}>
          <div className="bg-white rounded-lg max-w-lg w-full p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-purple-100 text-purple-600 p-2 rounded-md"><Sparkles className="h-5 w-5" /></div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Create Post with AI</h3>
                <p className="text-xs text-slate-500">Describe what you want to post about</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">What should the post be about? *</label>
                <textarea value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g. A comparison of React 19 and Svelte 5 with feature table and code examples..."
                  rows={3}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 resize-none" />
              </div>

              <div className="flex gap-3">
                <div className="flex-1">
                  <Select label="Post Size" value={aiSize} onChange={(v) => setAiSize(v as any)}
                    options={[{ value: 'short', label: 'Short' }, { value: 'medium', label: 'Medium' }, { value: 'long', label: 'Long' }]} />
                </div>
                <div className="flex-1">
                  <Select label="Tone" value={aiTone} onChange={(v) => setAiTone(v as any)}
                    options={[{ value: 'professional', label: 'Professional' }, { value: 'casual', label: 'Casual' }, { value: 'technical', label: 'Technical' }]} />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600">Additional Instructions</label>
                <textarea value={aiInstructions} onChange={(e) => setAiInstructions(e.target.value)}
                  placeholder="e.g. Include a comparison table, focus on performance benchmarks, mention real-world use cases..."
                  rows={2}
                  className="w-full px-3 py-2.5 rounded-md border border-slate-200 bg-white text-sm text-slate-700 placeholder-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/30 resize-none" />
              </div>
            </div>

            <div className="flex gap-2 mt-5 pt-4 border-t border-slate-200">
              <Button variant="primary" onClick={handleAiGenerate} className="flex-1 justify-center" icon={<Sparkles className="h-4 w-4" />} isLoading={aiLoading}>Generate</Button>
              <Button variant="outline" onClick={() => setAiOpen(false)} className="flex-1 justify-center">Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Drawer */}
      <Drawer isOpen={!!editingPost} onClose={() => setEditingPost(null)} title="Edit Post" widthClass="max-w-2xl">
        <div className="space-y-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Title *</label>
            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Content *</label>
            <RichTextEditor content={editContent} onChange={setEditContent} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-600">Tags</label>
            <TagInput tags={editTags} onChange={setEditTags} placeholder="Type tag and press Enter" />
          </div>
          <div className="flex gap-2 pt-2 border-t border-slate-200">
            <Button variant="primary" onClick={handleEditSave} className="flex-1 justify-center" icon={<Send className="h-4 w-4" />} isLoading={updatePost.isPending}>Save Changes</Button>
            <Button variant="outline" onClick={() => setEditingPost(null)} className="flex-1 justify-center">Cancel</Button>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog isOpen={deletingId !== null} onCancel={() => setDeletingId(null)} onConfirm={handleDelete}
        title="Delete Post" message="Are you sure you want to delete this post?"
        confirmLabel="Delete" isLoading={deletePost.isPending} />
    </div>
  );
};
