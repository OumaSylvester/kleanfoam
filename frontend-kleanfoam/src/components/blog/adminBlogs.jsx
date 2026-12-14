import { useId, useState } from 'react'
import { Link } from 'react-router-dom'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { AdminLayout } from '../admin/AdminLayout'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { CreateBlogForm } from './createBlogForm'

export function AdminBlogs() {
  const { posts, blogCategories, refreshBlog, flash } = useApp()
  const formId = useId()

  const [showPostForm, setShowPostForm] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [busyCat, setBusyCat] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busyDelete, setBusyDelete] = useState(false)

  const handleCreateCategory = async (event) => {
    event.preventDefault()
    if (!newCategoryName.trim()) return
    setBusyCat(true)
    try {
      await apiRequest(URLS.blogCategories, {
        method: 'POST',
        body: JSON.stringify({ name: newCategoryName.trim() }),
      })
      setNewCategoryName('')
      await refreshBlog()
      flash('Blog category created.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyCat(false)
    }
  }

  const handleTogglePublish = async (post) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published'
    try {
      await apiRequest(URLS.blogPostDetail(post.slug), {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      })
      await refreshBlog()
      flash(
        nextStatus === 'published'
          ? `"${post.title}" published.`
          : `"${post.title}" moved to drafts.`
      )
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusyDelete(true)
    try {
      const url =
        deleteTarget.type === 'category'
          ? URLS.blogCategoryDetail(deleteTarget.slug)
          : URLS.blogPostDetail(deleteTarget.slug)
      await apiRequest(url, { method: 'DELETE' })
      await refreshBlog()
      flash('Deleted successfully.')
      setDeleteTarget(null)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyDelete(false)
    }
  }

  return (
    <AdminLayout
      title="Blog & Journal"
      subtitle="Create, edit, publish, and organize SEO-friendly articles readable by all visitors."
      actions={
        <button
          type="button"
          className="button"
          onClick={() => {
            setEditingPost(null)
            setShowPostForm(true)
          }}
        >
          + Write article
        </button>
      }
    >
      {showPostForm && (
        <CreateBlogForm
          post={editingPost}
          onSaved={() => {
            setShowPostForm(false)
            setEditingPost(null)
          }}
          onCancel={() => {
            setShowPostForm(false)
            setEditingPost(null)
          }}
        />
      )}

      <section className="admin-card-form">
        <h3>Blog categories</h3>
        <form className="inline-create-row" onSubmit={handleCreateCategory}>
          <label htmlFor={`${formId}-new-bcat`} className="visually-hidden">
            New blog category name
          </label>
          <input
            id={`${formId}-new-bcat`}
            placeholder="New category name (e.g. Laundry Care Tips)"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
          />
          <button type="submit" className="button" disabled={busyCat}>
            Add category
          </button>
        </form>
        <div className="tag-list">
          {blogCategories.map((cat) => (
            <span className="tag-chip" key={cat.id}>
              {cat.name}
              <button
                type="button"
                aria-label={`Delete ${cat.name}`}
                onClick={() =>
                  setDeleteTarget({
                    type: 'category',
                    slug: cat.slug,
                    label: cat.name,
                  })
                }
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </section>

      {posts.length === 0 ? (
        <div className="empty-state">
          No blog articles yet. Create a category above and write your first
          article.
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Blog posts table"
          className="table-wrapper"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post.id}>
                  <th scope="row">
                    <span className="table-primary">{post.title}</span>
                    <small className="table-sub">{post.excerpt}</small>
                  </th>
                  <td data-label="Category">{post.category_name}</td>
                  <td data-label="Status">
                    <span
                      className={
                        post.status === 'published'
                          ? 'status status-completed'
                          : 'status status-not_started'
                      }
                    >
                      {post.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => handleTogglePublish(post)}
                      >
                        {post.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => {
                          setEditingPost(post)
                          setShowPostForm(true)
                        }}
                      >
                        Edit
                      </button>
                      {post.status === 'published' && (
                        <Link
                          className="action-btn"
                          to={`/blog/${post.slug}`}
                        >
                          View
                        </Link>
                      )}
                      <button
                        type="button"
                        className="action-btn danger"
                        onClick={() =>
                          setDeleteTarget({
                            type: 'post',
                            slug: post.slug,
                            label: post.title,
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm deletion"
        message={`Delete "${deleteTarget?.label}"?`}
        busy={busyDelete}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default AdminBlogs
