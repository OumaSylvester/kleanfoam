import { useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { StarRating } from '../common/StarRating'
import { AdminLayout } from './AdminLayout'

const EMPTY_REVIEW = {
  customer_name: '',
  service: '',
  rating: 5,
  comment: '',
  show_to_customers: true,
}

export function AdminReviews() {
  const { reviews, services, refreshReviews, flash } = useApp()
  const formId = useId()

  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_REVIEW)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const openEditor = (review = null) => {
    setEditing(review)
    setForm(
      review
        ? {
            customer_name: review.customer_name || '',
            service: review.service || '',
            rating: review.rating || 5,
            comment: review.comment || '',
            show_to_customers: Boolean(review.show_to_customers),
          }
        : EMPTY_REVIEW
    )
    setShowForm(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        customer_name: form.customer_name,
        service: form.service || null,
        rating: Number(form.rating),
        comment: form.comment,
        show_to_customers: form.show_to_customers,
      }
      if (editing?.id) {
        await apiRequest(URLS.reviewDetail(editing.id), {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        flash('Review updated.')
      } else {
        await apiRequest(URLS.reviews, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        flash('Review added.')
      }
      setShowForm(false)
      setEditing(null)
      await refreshReviews()
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleToggleVisibility = async (review) => {
    try {
      const updated = await apiRequest(URLS.reviewToggleVisibility(review.id), {
        method: 'POST',
        body: JSON.stringify({
          show_to_customers: !review.show_to_customers,
        }),
      })
      await refreshReviews()
      flash(
        updated.show_to_customers
          ? `Review by ${review.customer_name} is now visible to customers.`
          : `Review by ${review.customer_name} is now hidden from customers.`
      )
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await apiRequest(URLS.reviewDetail(deleteTarget.id), {
        method: 'DELETE',
      })
      setDeleteTarget(null)
      await refreshReviews()
      flash('Review deleted.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminLayout
      title="Client Reviews"
      subtitle="Manage 5-star client feedback and toggle which reviews are shown to customers on the public website."
      actions={
        <button
          type="button"
          className="button"
          onClick={() => openEditor(null)}
        >
          + Add review
        </button>
      }
    >
      {showForm && (
        <form className="admin-card-form" onSubmit={handleSave}>
          <h3>{editing ? 'Edit review' : 'Add client review'}</h3>
          <div className="form-row">
            <div className="field">
              <label htmlFor={`${formId}-name`}>Customer name</label>
              <input
                id={`${formId}-name`}
                required
                value={form.customer_name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, customer_name: e.target.value }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor={`${formId}-service`}>Service (optional)</label>
              <select
                id={`${formId}-service`}
                value={form.service}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, service: e.target.value }))
                }
              >
                <option value="">General Kleanfoam service</option>
                {services.map((svc) => (
                  <option key={svc.id} value={svc.id}>
                    {svc.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor={`${formId}-rating`}>Rating (out of 5)</label>
              <select
                id={`${formId}-rating`}
                value={form.rating}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    rating: Number(e.target.value),
                  }))
                }
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5 stars
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor={`${formId}-comment`}>Review comment</label>
            <textarea
              id={`${formId}-comment`}
              required
              rows={3}
              value={form.comment}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, comment: e.target.value }))
              }
            />
          </div>

          <label className="switch-label">
            <input
              type="checkbox"
              switch=""
              checked={form.show_to_customers}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  show_to_customers: e.target.checked,
                }))
              }
            />
            <span>Show to customers on public website</span>
          </label>

          <div className="form-actions-inline">
            <button type="submit" className="button" disabled={busy}>
              {busy ? 'Saving…' : 'Save review'} <span>↗</span>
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

      {reviews.length === 0 ? (
        <div className="empty-state">
          No client reviews submitted yet. Add one or wait for customers to
          submit reviews from their portal.
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Client reviews table"
          className="table-wrapper"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Rating (out of 5)</th>
                <th>Review</th>
                <th>Show to Customers</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((review) => (
                <tr key={review.id}>
                  <th scope="row">
                    <span className="table-primary">{review.customer_name}</span>
                    <small className="table-sub">
                      {review.service_display || 'General service'}
                    </small>
                  </th>
                  <td data-label="Rating">
                    <StarRating rating={review.rating} />
                  </td>
                  <td data-label="Comment">
                    <span className="table-comment">{review.comment}</span>
                  </td>
                  <td data-label="Show to Customers">
                    <label className="switch-label">
                      <input
                        type="checkbox"
                        switch=""
                        checked={Boolean(review.show_to_customers)}
                        onChange={() => handleToggleVisibility(review)}
                        aria-label={`Show review by ${review.customer_name} to customers`}
                      />
                      <span>
                        {review.show_to_customers ? 'Visible' : 'Hidden'}
                      </span>
                    </label>
                  </td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => openEditor(review)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="action-btn danger"
                        onClick={() => setDeleteTarget(review)}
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
        title="Delete review"
        message={`Delete review from ${deleteTarget?.customer_name}?`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default AdminReviews
