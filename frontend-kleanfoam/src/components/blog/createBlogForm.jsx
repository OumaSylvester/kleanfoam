import { useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'

export function CreateBlogForm({ post = null, onSaved, onCancel }) {
  const { blogCategories, refreshBlog, flash } = useApp()
  const formId = useId()
  const isEditing = Boolean(post?.slug)

  const [form, setForm] = useState({
    title: post?.title || '',
    slug: post?.slug || '',
    category: post?.category || blogCategories[0]?.id || '',
    excerpt: post?.excerpt || '',
    content: post?.content || '',
    status: post?.status || 'draft',
    meta_title: post?.meta_title || '',
    meta_description: post?.meta_description || '',
  })
  const [imageFile, setImageFile] = useState(null)
  const [busy, setBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      let body
      if (imageFile) {
        const fd = new FormData()
        Object.entries(form).forEach(([key, val]) => {
          if (val !== '') fd.append(key, val)
        })
        fd.append('featured_image', imageFile)
        body = fd
      } else {
        body = JSON.stringify({
          ...form,
          category: Number(form.category),
          slug: form.slug || undefined,
        })
      }

      const saved = isEditing
        ? await apiRequest(URLS.blogPostDetail(post.slug), {
            method: 'PATCH',
            body,
          })
        : await apiRequest(URLS.blogPosts, {
            method: 'POST',
            body,
          })

      await refreshBlog()
      flash(
        isEditing
          ? `Article "${saved.title}" updated.`
          : `Article "${saved.title}" created.`
      )
      onSaved?.(saved)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="admin-card-form" onSubmit={handleSubmit}>
      <h3>{isEditing ? `Edit article — ${post.title}` : 'Write blog article'}</h3>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-title`}>Article title</label>
          <input
            id={`${formId}-title`}
            name="title"
            required
            value={form.title}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor={`${formId}-slug`}>URL slug (optional)</label>
          <input
            id={`${formId}-slug`}
            name="slug"
            value={form.slug}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-cat`}>Blog category</label>
          <select
            id={`${formId}-cat`}
            name="category"
            required
            value={form.category}
            onChange={handleChange}
          >
            <option value="" disabled>
              Select category…
            </option>
            {blogCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={`${formId}-status`}>Publishing status</label>
          <select
            id={`${formId}-status`}
            name="status"
            value={form.status}
            onChange={handleChange}
          >
            <option value="draft">Draft</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published (Public)</option>
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${formId}-excerpt`}>Excerpt (max 300 chars)</label>
        <input
          id={`${formId}-excerpt`}
          name="excerpt"
          maxLength={300}
          required
          value={form.excerpt}
          onChange={handleChange}
        />
      </div>

      <div className="field">
        <label htmlFor={`${formId}-content`}>Article content</label>
        <textarea
          id={`${formId}-content`}
          name="content"
          rows={6}
          required
          value={form.content}
          onChange={handleChange}
        />
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-mtitle`}>SEO meta title (optional)</label>
          <input
            id={`${formId}-mtitle`}
            name="meta_title"
            value={form.meta_title}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor={`${formId}-img`}>Featured image (optional)</label>
          <input
            id={`${formId}-img`}
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          />
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${formId}-mdesc`}>
          SEO meta description (optional)
        </label>
        <textarea
          id={`${formId}-mdesc`}
          name="meta_description"
          rows={2}
          maxLength={320}
          value={form.meta_description}
          onChange={handleChange}
        />
      </div>

      <div className="form-actions-inline">
        <button type="submit" className="button" disabled={busy}>
          {busy ? 'Saving…' : isEditing ? 'Save article' : 'Create article'}{' '}
          <span>↗</span>
        </button>
        {onCancel && (
          <button
            type="button"
            className="button button-outline"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default CreateBlogForm
