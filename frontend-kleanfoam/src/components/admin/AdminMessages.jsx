import { useCallback, useEffect, useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { AdminLayout } from './AdminLayout'

export function AdminMessages() {
  const { flash } = useApp()
  const formId = useId()

  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const reloadMessages = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiRequest(`${URLS.contactMessages}?page_size=100`)
      setMessages(data.results || data)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setLoading(false)
    }
  }, [flash])

  useEffect(() => {
    let active = true
    apiRequest(`${URLS.contactMessages}?page_size=100`)
      .then((data) => {
        if (active) setMessages(data.results || data)
      })
      .catch((err) => {
        if (active) flash(err.message, true)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [flash])

  const handleToggleRead = async (msg) => {
    try {
      const updated = await apiRequest(URLS.contactMessageDetail(msg.id), {
        method: 'PATCH',
        body: JSON.stringify({ is_read: !msg.is_read }),
      })
      setMessages((prev) =>
        prev.map((item) => (item.id === msg.id ? updated : item))
      )
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleReplySubmit = async (event) => {
    event.preventDefault()
    if (!replyingTo) return
    setBusy(true)
    try {
      const updated = await apiRequest(URLS.contactMessageReply(replyingTo.id), {
        method: 'POST',
        body: JSON.stringify({ reply: replyText }),
      })
      setMessages((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setReplyingTo(null)
      setReplyText('')
      flash('Reply sent to client via email and in-app notification.')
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
      await apiRequest(URLS.contactMessageDetail(deleteTarget.id), {
        method: 'DELETE',
      })
      setDeleteTarget(null)
      await reloadMessages()
      flash('Message deleted.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminLayout
      title="Customer Messages"
      subtitle="Read inquiries submitted via the Contact Us page and reply directly via email and client notifications."
    >
      {replyingTo && (
        <form className="admin-card-form" onSubmit={handleReplySubmit}>
          <h3>
            Reply to {replyingTo.name} ({replyingTo.email})
          </h3>
          <p className="muted">
            <strong>Original message:</strong> {replyingTo.message}
          </p>
          <div className="field">
            <label htmlFor={`${formId}-reply`}>Your response</label>
            <textarea
              id={`${formId}-reply`}
              required
              rows={4}
              placeholder="Write your reply here… It will be emailed and sent as an in-app notification."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
            />
          </div>
          <div className="form-actions-inline">
            <button type="submit" className="button" disabled={busy}>
              {busy ? 'Sending…' : 'Send reply'} <span>↗</span>
            </button>
            <button
              type="button"
              className="button button-outline"
              onClick={() => {
                setReplyingTo(null)
                setReplyText('')
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="muted">Loading messages…</p>
      ) : messages.length === 0 ? (
        <div className="empty-state">No contact messages yet.</div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Customer messages table"
          className="table-wrapper"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Sender</th>
                <th>Subject &amp; Message</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((msg) => (
                <tr key={msg.id}>
                  <th scope="row">
                    <span className="table-primary">{msg.name}</span>
                    <small className="table-sub">{msg.email}</small>
                    {msg.phone && (
                      <small className="table-sub">{msg.phone}</small>
                    )}
                  </th>
                  <td data-label="Message">
                    <strong>{msg.subject || 'General Inquiry'}</strong>
                    <span className="table-comment">{msg.message}</span>
                    {msg.admin_reply && (
                      <small className="table-sub">
                        <b>Replied:</b> {msg.admin_reply}
                      </small>
                    )}
                  </td>
                  <td data-label="Status">
                    <span
                      className={
                        msg.is_read
                          ? 'status status-completed'
                          : 'status status-not_started'
                      }
                    >
                      {msg.admin_reply
                        ? 'Replied'
                        : msg.is_read
                          ? 'Read'
                          : 'Unread'}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => {
                          setReplyingTo(msg)
                          setReplyText(msg.admin_reply || '')
                        }}
                      >
                        Reply
                      </button>
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => handleToggleRead(msg)}
                      >
                        {msg.is_read ? 'Mark Unread' : 'Mark Read'}
                      </button>
                      <button
                        type="button"
                        className="action-btn danger"
                        onClick={() => setDeleteTarget(msg)}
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
        title="Delete message"
        message={`Delete message from ${deleteTarget?.name}?`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default AdminMessages
