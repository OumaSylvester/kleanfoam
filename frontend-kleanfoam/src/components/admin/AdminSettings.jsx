import { useCallback, useEffect, useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { AdminLayout } from './AdminLayout'

const CONFIG_NAMES = [
  'Paybill',
  'Acc',
  'Whatsapp Number',
  'Tel Number',
  'Google Review Link',
]

const EMPTY_CONFIG = {
  name: 'Paybill',
  value: '',
  is_default: true,
}

export function AdminSettings() {
  const { defaults, refreshDefaults, flash } = useApp()
  const formId = useId()

  const [configs, setConfigs] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_CONFIG)
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const reloadConfigs = useCallback(async () => {
    setLoading(true)
    try {
      const data = await apiRequest(`${URLS.systemConfigs}?page_size=100`)
      setConfigs(data.results || data)
      await refreshDefaults()
    } catch (err) {
      flash(err.message, true)
    } finally {
      setLoading(false)
    }
  }, [flash, refreshDefaults])

  useEffect(() => {
    let active = true
    apiRequest(`${URLS.systemConfigs}?page_size=100`)
      .then((data) => {
        if (active) setConfigs(data.results || data)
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

  const openEditor = (item = null) => {
    setEditing(item)
    setForm(
      item
        ? {
            name: item.name,
            value: item.value,
            is_default: Boolean(item.is_default),
          }
        : EMPTY_CONFIG
    )
    setShowForm(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (editing?.id) {
        await apiRequest(URLS.systemConfigDetail(editing.id), {
          method: 'PATCH',
          body: JSON.stringify(form),
        })
        flash('Configuration updated.')
      } else {
        await apiRequest(URLS.systemConfigs, {
          method: 'POST',
          body: JSON.stringify(form),
        })
        flash('Configuration saved.')
      }
      setShowForm(false)
      setEditing(null)
      await reloadConfigs()
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  const handleSetDefault = async (item) => {
    try {
      await apiRequest(URLS.systemConfigDetail(item.id), {
        method: 'PATCH',
        body: JSON.stringify({ is_default: true }),
      })
      await reloadConfigs()
      flash(`${item.name} default set to "${item.value}".`)
    } catch (err) {
      flash(err.message, true)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusy(true)
    try {
      await apiRequest(URLS.systemConfigDetail(deleteTarget.id), {
        method: 'DELETE',
      })
      setDeleteTarget(null)
      await reloadConfigs()
      flash('Configuration deleted.')
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AdminLayout
      title="Payment & Contact Settings"
      subtitle="Manage Paybill, Account, WhatsApp Number, Telephone Number, and Google Review Link dynamically without code changes."
      actions={
        <button
          type="button"
          className="button"
          onClick={() => openEditor(null)}
        >
          + Add config value
        </button>
      }
    >
      <div className="kpi-grid">
        <div className="kpi-card">
          <span>Active Paybill</span>
          <strong>{defaults.paybill}</strong>
        </div>
        <div className="kpi-card">
          <span>Active Account</span>
          <strong>{defaults.acc}</strong>
        </div>
        <div className="kpi-card">
          <span>Active WhatsApp</span>
          <strong>{defaults.whatsapp_number}</strong>
        </div>
        <div className="kpi-card">
          <span>Active Tel Number</span>
          <strong>{defaults.tel_number}</strong>
        </div>
        <div className="kpi-card">
          <span>Google Review Link</span>
          <strong>{defaults.google_review_link ? 'Configured' : 'Unset'}</strong>
        </div>
      </div>

      {showForm && (
        <form className="admin-card-form" onSubmit={handleSave}>
          <h3>{editing ? `Edit ${editing.name}` : 'Create configuration'}</h3>
          <div className="form-row">
            <div className="field">
              <label htmlFor={`${formId}-name`}>Setting name</label>
              <select
                id={`${formId}-name`}
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
              >
                {CONFIG_NAMES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor={`${formId}-value`}>Value</label>
              <input
                id={`${formId}-value`}
                required
                placeholder="e.g. 247247, 312536, +254739870214"
                value={form.value}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, value: e.target.value }))
                }
              />
            </div>
          </div>

          <label className="switch-label">
            <input
              type="checkbox"
              switch=""
              checked={form.is_default}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, is_default: e.target.checked }))
              }
            />
            <span>Set as active default for {form.name}</span>
          </label>

          <div className="form-actions-inline">
            <button type="submit" className="button" disabled={busy}>
              {busy ? 'Saving…' : 'Save setting'} <span>↗</span>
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

      {loading ? (
        <p className="muted">Loading settings…</p>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="System settings table"
          className="table-wrapper"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Value</th>
                <th>Default</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {configs.map((item) => (
                <tr key={item.id}>
                  <th scope="row">
                    <span className="table-primary">{item.name}</span>
                  </th>
                  <td data-label="Value">{item.value}</td>
                  <td data-label="Default">
                    <span
                      className={
                        item.is_default
                          ? 'status status-completed'
                          : 'status status-not_started'
                      }
                    >
                      {item.is_default ? 'IsDefault: True' : 'Inactive'}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      {!item.is_default && (
                        <button
                          type="button"
                          className="action-btn"
                          onClick={() => handleSetDefault(item)}
                        >
                          Make Default
                        </button>
                      )}
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => openEditor(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="action-btn danger"
                        onClick={() => setDeleteTarget(item)}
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
        title="Delete configuration"
        message={`Delete ${deleteTarget?.name} (${deleteTarget?.value})?`}
        busy={busy}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default AdminSettings
