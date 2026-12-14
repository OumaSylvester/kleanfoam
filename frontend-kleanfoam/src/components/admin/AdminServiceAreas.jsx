import { useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { AdminLayout } from './AdminLayout'

const EMPTY_AREA = {
  name: '',
  slug: '',
  description: '',
  is_active: true,
}

export function AdminServiceAreas() {
  const { areas, refreshAreas, flash } = useApp()
  const formId = useId()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_AREA)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const openEditor = (area = null) => {
    setEditing(area)
    setForm(
      area
        ? {
            name: area.name || '',
            slug: area.slug || '',
            description: area.description || '',
            is_active: area.is_active ?? true,
          }
        : EMPTY_AREA
    )
    setShowForm(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim(),
        is_active: form.is_active,
      }
      if (editing?.slug) {
        await apiRequest(URLS.serviceAreaDetail(editing.slug), {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        flash(`Service area "${payload.name}" updated.`)
      } else {
        await apiRequest(URLS.serviceAreas, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        flash(`Service area "${payload.name}" added.`)
      }
      setShowForm(false)
      setEditing(null)
      await refreshAreas()
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await apiRequest(URLS.serviceAreaDetail(deleteTarget.slug), {
        method: 'DELETE',
      })
      setDeleteTarget(null)
      await refreshAreas()
      flash('Service area deleted.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminLayout
      title="Service Areas"
      subtitle="Add and manage towns, estates, and coverage zones where Kleanfoam operates."
      actions={
        <button
          type="button"
          className="button"
          onClick={() => openEditor(null)}
        >
          + Add service area
        </button>
      }
    >
      {showForm && (
        <form className="admin-card-form" onSubmit={handleSave}>
          <h3>{editing ? `Edit area — ${editing.name}` : 'Add service area'}</h3>
          <div className="form-row">
            <div className="field">
              <label htmlFor={`${formId}-name`}>Area / neighborhood name</label>
              <input
                id={`${formId}-name`}
                required
                placeholder="e.g. Westlands, Kilimani, Karen"
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </div>
            <div className="field">
              <label htmlFor={`${formId}-slug`}>Slug (optional)</label>
              <input
                id={`${formId}-slug`}
                placeholder="Auto-generated if left blank"
                value={form.slug}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, slug: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor={`${formId}-desc`}>Coverage description</label>
            <textarea
              id={`${formId}-desc`}
              rows={3}
              placeholder="Pickup windows, same-day availability, or notes…"
              value={form.description}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, description: e.target.value }))
              }
            />
          </div>

          <label className="checkbox-inline">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_active: e.target.checked }))
              }
            />
            <span>Active and visible to customers</span>
          </label>

          <div className="form-actions-inline">
            <button type="submit" className="button" disabled={busy}>
              {busy ? 'Saving…' : 'Save service area'} <span>↗</span>
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {areas.length === 0 ? (
        <div className="empty-state">
          No service areas added yet. Click “+ Add service area” above to
          publish your coverage zones.
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Service areas table"
          className="table-wrapper"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Area Name</th>
                <th>Description</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {areas.map((area) => (
                <tr key={area.id}>
                  <th scope="row">
                    <span className="table-primary">{area.name}</span>
                    <small className="table-sub">/{area.slug}</small>
                  </th>
                  <td data-label="Description">
                    {area.description || 'No description'}
                  </td>
                  <td data-label="Status">
                    <span
                      className={
                        area.is_active
                          ? 'status status-completed'
                          : 'status status-cancelled'
                      }
                    >
                      {area.is_active ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => openEditor(area)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="action-btn danger"
                        onClick={() => setDeleteTarget(area)}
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
        title="Delete service area"
        message={`Delete "${deleteTarget?.name}" from service areas?`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default AdminServiceAreas
