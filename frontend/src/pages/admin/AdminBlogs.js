import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Plus, Edit, Trash2, Image as ImageIcon } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Switch } from '../../components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { toast } from 'sonner';
import { Toaster } from '../../components/ui/sonner';
import RichTextEditor from '../../components/RichTextEditor';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const ALL_TAGS = ["City Events", "City Accomplishments", "What's Next", "Geneva Citizens", "Geneva Businesses", "General"];

function saveButtonLabel(saving, editing) {
  if (saving) return 'Saving...';
  return editing ? 'Update Post' : 'Create Post';
}

export default function AdminBlogs() {
  const [blogs, setBlogs] = useState([]);
  const [galleries, setGalleries] = useState([]);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', excerpt: '', tags: [], published: true, featured_image: null, gallery_id: null });
  const [saving, setSaving] = useState(false);

  const loadBlogs = useCallback(() => {
    axios.get(`${API}/blogs?published_only=false`, { withCredentials: true }).then(r => setBlogs(r.data.blogs || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- API is a module-level constant

  const loadGalleries = useCallback(() => {
    axios.get(`${API}/galleries`, { withCredentials: true }).then(r => setGalleries(r.data.galleries || [])).catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { loadBlogs(); loadGalleries(); }, [loadBlogs, loadGalleries]);

  const resetForm = () => {
    setForm({ title: '', content: '', excerpt: '', tags: [], published: true, featured_image: null, gallery_id: null });
    setEditing(null);
    setShowForm(false);
  };

  const handleEdit = (blog) => {
    setForm({ title: blog.title, content: blog.content, excerpt: blog.excerpt || '', tags: blog.tags || [], published: blog.published, featured_image: blog.featured_image, gallery_id: blog.gallery_id });
    setEditing(blog.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error('Title is required'); return; }
    setSaving(true);
    try {
      if (editing) {
        await axios.put(`${API}/blogs/${editing}`, form, { withCredentials: true });
        toast.success('Blog updated');
      } else {
        await axios.post(`${API}/blogs`, form, { withCredentials: true });
        toast.success('Blog created');
      }
      resetForm();
      loadBlogs();
    } catch { toast.error('Failed to save blog'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this blog post?')) return;
    try {
      await axios.delete(`${API}/blogs/${id}`, { withCredentials: true });
      toast.success('Blog deleted');
      loadBlogs();
    } catch { toast.error('Failed to delete'); }
  };

  const toggleTag = (tag) => {
    setForm(prev => ({
      ...prev,
      tags: prev.tags.includes(tag) ? prev.tags.filter(t => t !== tag) : [...prev.tags, tag]
    }));
  };

  return (
    <div data-testid="admin-blogs">
      <Toaster position="top-right" />
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-heading text-3xl font-light text-brand-text">Blog Posts</h1>
        <Button data-testid="new-blog-btn" onClick={() => { resetForm(); setShowForm(true); }} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body">
          <Plus size={18} className="mr-2" /> New Post
        </Button>
      </div>

      {/* Blog List */}
      <div className="space-y-3">
        {blogs.map(blog => (
          <div key={blog.id} data-testid={`blog-row-${blog.id}`} className="bg-white rounded-xl p-5 shadow-[0_2px_8px_rgb(0,0,0,0.04)] flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-body text-sm font-medium text-brand-text truncate">{blog.title}</h3>
                {!blog.published && <Badge variant="outline" className="text-xs">Draft</Badge>}
              </div>
              <div className="flex flex-wrap gap-1">
                {blog.tags?.map(tag => <Badge key={tag} variant="secondary" className="text-xs bg-brand-purple/10 text-brand-purple border-0">{tag}</Badge>)}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="ghost" size="sm" onClick={() => handleEdit(blog)} data-testid={`edit-blog-${blog.id}`}><Edit size={16} /></Button>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(blog.id)} className="text-red-500 hover:text-red-600" data-testid={`delete-blog-${blog.id}`}><Trash2 size={16} /></Button>
            </div>
          </div>
        ))}
        {blogs.length === 0 && <p className="text-center font-body text-brand-text-muted py-8">No blog posts yet.</p>}
      </div>

      {/* Edit/Create Dialog */}
      <Dialog open={showForm} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{editing ? 'Edit Post' : 'New Post'}</DialogTitle>
            <DialogDescription className="font-body text-sm text-brand-text-muted">Create or edit a blog post for the website.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5 mt-4">
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Title</label>
              <Input data-testid="blog-title-input" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Post title" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Excerpt</label>
              <Input value={form.excerpt} onChange={e => setForm({ ...form, excerpt: e.target.value })} placeholder="Brief summary (auto-generated if empty)" />
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-2 block">Tags</label>
              <div className="flex flex-wrap gap-2">
                {ALL_TAGS.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`font-body text-xs px-3 py-1.5 rounded-full transition-all ${form.tags.includes(tag) ? 'bg-brand-purple text-white' : 'bg-brand-gray/50 text-brand-text-muted hover:bg-brand-gray'}`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">Content</label>
              <RichTextEditor value={form.content} onChange={(val) => setForm({ ...form, content: val })} placeholder="Write your blog post..." />
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={form.published} onCheckedChange={(val) => setForm({ ...form, published: val })} data-testid="blog-published-toggle" />
              <span className="font-body text-sm text-brand-text">{form.published ? 'Published' : 'Draft'}</span>
            </div>
            <div>
              <label className="font-body text-sm text-brand-text-muted mb-1 block">
                <ImageIcon size={14} className="inline mr-1" />Attach Photo Gallery
              </label>
              <Select value={form.gallery_id || 'none'} onValueChange={(val) => setForm({ ...form, gallery_id: val === 'none' ? null : val })}>
                <SelectTrigger className="font-body text-sm" data-testid="blog-gallery-select">
                  <SelectValue placeholder="No gallery attached" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none" className="font-body text-sm">No gallery</SelectItem>
                  {galleries.map(g => (
                    <SelectItem key={g.id} value={g.id} className="font-body text-sm">
                      {g.title} ({g.photo_ids?.length || 0} photos)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="font-body text-xs text-brand-text-muted mt-1">Gallery will display at the bottom of the blog post. Create galleries in Photos &gt; Galleries.</p>
            </div>
            <div className="flex gap-3 pt-4">
              <Button data-testid="save-blog-btn" onClick={handleSave} disabled={saving} className="bg-brand-purple hover:bg-brand-purple-dark text-white rounded-full font-body px-8">
                {saveButtonLabel(saving, editing)}
              </Button>
              <Button variant="outline" onClick={resetForm} className="rounded-full font-body">Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
