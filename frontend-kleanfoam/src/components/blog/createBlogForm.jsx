import { useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'

export function CreateBlogForm({ onCreated }) {
  const { flash } = useApp()
  const [form, setForm] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    category: '',
    status: 'draft',
  })
  const [busy, setBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const created = await apiRequest(URLS.blogPosts, {
        method: 'POST',
        body: JSON.stringify(form),
      })
      flash('Blog article created.')
      onCreated?.(created)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="blog-title">Title</label>
        <input
          id="blog-title"
          name="title"
          required
          value={form.title}
          onChange={handleChange}
        />
      </div>
      <div className="field">
        <label htmlFor="blog-slug">Slug</label>
        <input
          id="blog-slug"
          name="slug"
          required
          value={form.slug}
          onChange={handleChange}
        />
      </div>
      <div className="field">
        <label htmlFor="blog-excerpt">Excerpt</label>
        <input
          id="blog-excerpt"
          name="excerpt"
          required
          value={form.excerpt}
          onChange={handleChange}
        />
      </div>
      <div className="field">
        <label htmlFor="blog-content">Content</label>
        <textarea
          id="blog-content"
          name="content"
          rows={5}
          required
          value={form.content}
          onChange={handleChange}
        />
      </div>
      <button type="submit" className="button" disabled={busy}>
        {busy ? 'Saving…' : 'Save article'} <span>↗</span>
      </button>
    </form>
  )
}

export default CreateBlogForm
