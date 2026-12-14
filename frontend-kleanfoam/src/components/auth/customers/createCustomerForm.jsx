import { useId, useState } from 'react'

import { useApp } from '../../../context/useApp'
import { apiRequest } from '../../../utils/api'
import { URLS } from '../../../utils/urls'

export function CreateCustomerForm({ customer = null, onSaved, onCancel }) {
  const { flash } = useApp()
  const formId = useId()
  const isEditing = Boolean(customer?.id)

  const [form, setForm] = useState({
    full_name: customer?.full_name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    address: customer?.address || '',
    password: '',
    role: customer?.role || (customer?.is_admin ? 'admin' : 'customer'),
    is_active: customer?.is_active ?? true,
  })
  const [busy, setBusy] = useState(false)

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        full_name: form.full_name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        role: form.role,
        is_admin: form.role === 'admin',
        is_active: form.is_active,
      }
      if (form.password) {
        payload.password = form.password
      }

      const saved = isEditing
        ? await apiRequest(URLS.customerDetail(customer.id), {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiRequest(URLS.customers, {
            method: 'POST',
            body: JSON.stringify(payload),
          })

      flash(
        isEditing
          ? `Updated ${saved.full_name || saved.email}.`
          : `Created ${saved.full_name || saved.email}.`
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
      <h3>{isEditing ? 'Edit customer account' : 'Create customer / admin'}</h3>
      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-name`}>Full name</label>
          <input
            id={`${formId}-name`}
            name="full_name"
            required
            value={form.full_name}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor={`${formId}-email`}>Email address</label>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            required
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={form.email}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-phone`}>Phone number</label>
          <input
            id={`${formId}-phone`}
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor={`${formId}-address`}>Address</label>
          <input
            id={`${formId}-address`}
            name="address"
            type="text"
            value={form.address}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-password`}>
            {isEditing ? 'New password (optional)' : 'Password'}
          </label>
          <input
            id={`${formId}-password`}
            name="password"
            type="password"
            minLength={8}
            required={!isEditing}
            placeholder={isEditing ? 'Leave blank to keep unchanged' : ''}
            value={form.password}
            onChange={handleChange}
          />
        </div>
        <div className="field">
          <label htmlFor={`${formId}-role`}>Account role</label>
          <select
            id={`${formId}-role`}
            name="role"
            value={form.role}
            onChange={handleChange}
          >
            <option value="customer">Customer</option>
            <option value="admin">Administrator</option>
          </select>
        </div>
      </div>

      <label className="checkbox-inline">
        <input
          type="checkbox"
          name="is_active"
          checked={form.is_active}
          onChange={handleChange}
        />
        <span>Account active (can sign in)</span>
      </label>

      <div className="form-actions-inline">
        <button type="submit" className="button" disabled={busy}>
          {busy
            ? 'Saving…'
            : isEditing
              ? 'Save changes'
              : 'Create account'}{' '}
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

export default CreateCustomerForm
