import { useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest } from '../../utils/api'
import { URLS } from '../../utils/urls'

export function CreateServiceForm({ service = null, onSaved, onCancel }) {
  const { categories, refreshCatalog, flash } = useApp()
  const formId = useId()
  const isEditing = Boolean(service?.slug)

  const [form, setForm] = useState({
    category: service?.category || categories[0]?.id || '',
    name: service?.name || '',
    slug: service?.slug || '',
    summary: service?.summary || '',
    description: service?.description || '',
    price_mode: service?.price_mode || 'quote',
    starting_price: service?.starting_price || '',
    supports_weight: Boolean(service?.supports_weight),
    price_per_kg: service?.price_per_kg || '',
    benefitsText: Array.isArray(service?.benefits)
      ? service.benefits.join('\n')
      : '',
    is_active: service?.is_active ?? true,
  })
  const [imageFile, setImageFile] = useState(null)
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
      const benefits = form.benefitsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)

      let body
      if (imageFile) {
        const fd = new FormData()
        fd.append('category', form.category)
        fd.append('name', form.name)
        if (form.slug) fd.append('slug', form.slug)
        fd.append('summary', form.summary)
        fd.append('description', form.description)
        fd.append('price_mode', form.price_mode)
        if (form.price_mode === 'starting' && form.starting_price !== '') {
          fd.append('starting_price', form.starting_price)
        }
        fd.append('supports_weight', String(form.supports_weight))
        if (form.supports_weight && form.price_per_kg !== '') {
          fd.append('price_per_kg', form.price_per_kg)
        }
        fd.append('benefits', JSON.stringify(benefits))
        fd.append('is_active', String(form.is_active))
        fd.append('image', imageFile)
        body = fd
      } else {
        body = JSON.stringify({
          category: Number(form.category),
          name: form.name,
          slug: form.slug || undefined,
          summary: form.summary,
          description: form.description,
          price_mode: form.price_mode,
          starting_price:
            form.price_mode === 'starting' && form.starting_price !== ''
              ? form.starting_price
              : null,
          supports_weight: form.supports_weight,
          price_per_kg:
            form.supports_weight && form.price_per_kg !== ''
              ? form.price_per_kg
              : null,
          benefits,
          is_active: form.is_active,
        })
      }

      const saved = isEditing
        ? await apiRequest(URLS.serviceDetail(service.slug), {
            method: 'PATCH',
            body,
          })
        : await apiRequest(URLS.createService, {
            method: 'POST',
            body,
          })

      await refreshCatalog()
      flash(
        isEditing
          ? `Service "${saved.name}" updated.`
          : `Service "${saved.name}" created.`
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
      <h3>{isEditing ? `Edit service — ${service.name}` : 'Add new service'}</h3>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-cat`}>Service category</label>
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
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor={`${formId}-name`}>Service name</label>
          <input
            id={`${formId}-name`}
            name="name"
            required
            value={form.name}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-slug`}>Slug (optional, auto-generated)</label>
          <input
            id={`${formId}-slug`}
            name="slug"
            value={form.slug}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor={`${formId}-summary`}>Short summary</label>
          <input
            id={`${formId}-summary`}
            name="summary"
            required
            maxLength={280}
            value={form.summary}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-mode`}>Pricing mode</label>
          <select
            id={`${formId}-mode`}
            name="price_mode"
            value={form.price_mode}
            onChange={handleChange}
          >
            <option value="quote">Request a quote (scoped)</option>
            <option value="starting">Starting price (KES)</option>
          </select>
        </div>

        {form.price_mode === 'starting' && (
          <div className="field">
            <label htmlFor={`${formId}-price`}>Starting price (KES)</label>
            <input
              id={`${formId}-price`}
              name="starting_price"
              type="number"
              min="0"
              step="0.01"
              required
              value={form.starting_price}
              onChange={handleChange}
            />
          </div>
        )}
      </div>

      <div className="form-row">
        <label className="checkbox-inline">
          <input
            type="checkbox"
            name="supports_weight"
            checked={form.supports_weight}
            onChange={handleChange}
          />
          <span>Measured by weight (kg) before invoicing (e.g. Laundry)</span>
        </label>

        {form.supports_weight && (
          <div className="field">
            <label htmlFor={`${formId}-pkg`}>Rate per kg (KES, optional)</label>
            <input
              id={`${formId}-pkg`}
              name="price_per_kg"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 250"
              value={form.price_per_kg}
              onChange={handleChange}
            />
          </div>
        )}
      </div>

      <div className="field">
        <label htmlFor={`${formId}-desc`}>Full description</label>
        <textarea
          id={`${formId}-desc`}
          name="description"
          rows={3}
          value={form.description}
          onChange={handleChange}
        />
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor={`${formId}-benefits`}>
            Key benefits (one per line)
          </label>
          <textarea
            id={`${formId}-benefits`}
            name="benefitsText"
            rows={3}
            placeholder={'Eco-friendly detergents\nSame-day turnaround'}
            value={form.benefitsText}
            onChange={handleChange}
          />
        </div>

        <div className="field">
          <label htmlFor={`${formId}-image`}>Service image (optional)</label>
          <input
            id={`${formId}-image`}
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          />
        </div>
      </div>

      <label className="checkbox-inline">
        <input
          type="checkbox"
          name="is_active"
          checked={form.is_active}
          onChange={handleChange}
        />
        <span>Service active and visible to customers</span>
      </label>

      <div className="form-actions-inline">
        <button type="submit" className="button" disabled={busy}>
          {busy
            ? 'Saving…'
            : isEditing
              ? 'Save service'
              : 'Create service'}{' '}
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

export default CreateServiceForm
