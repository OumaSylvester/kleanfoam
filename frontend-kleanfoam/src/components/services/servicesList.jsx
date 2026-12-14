import { useId, useState } from 'react'

import { useApp } from '../../context/useApp'
import { apiRequest, formatKES } from '../../utils/api'
import { URLS } from '../../utils/urls'
import { AdminLayout } from '../admin/AdminLayout'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { CreateServiceForm } from './createServiceform'

export function ServicesList() {
  const { services, categories, refreshCatalog, flash } = useApp()
  const formId = useId()

  const [tab, setTab] = useState('services')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')

  const [showServiceForm, setShowServiceForm] = useState(false)
  const [editingService, setEditingService] = useState(null)

  const [showCategoryForm, setShowCategoryForm] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    description: '',
    sort_order: 0,
    is_active: true,
  })
  const [busyCat, setBusyCat] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busyDelete, setBusyDelete] = useState(false)

  const openCategoryEditor = (category = null) => {
    setEditingCategory(category)
    setCatForm({
      name: category?.name || '',
      slug: category?.slug || '',
      description: category?.description || '',
      sort_order: category?.sort_order ?? 0,
      is_active: category?.is_active ?? true,
    })
    setShowCategoryForm(true)
  }

  const handleSaveCategory = async (event) => {
    event.preventDefault()
    setBusyCat(true)
    try {
      const payload = {
        name: catForm.name,
        slug: catForm.slug || undefined,
        description: catForm.description,
        sort_order: Number(catForm.sort_order) || 0,
        is_active: catForm.is_active,
      }
      if (editingCategory?.id) {
        await apiRequest(URLS.categoryDetail(editingCategory.id), {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
        flash('Service category updated.')
      } else {
        await apiRequest(URLS.categories, {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        flash('Service category created.')
      }
      setShowCategoryForm(false)
      setEditingCategory(null)
      await refreshCatalog()
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyCat(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusyDelete(true)
    try {
      const url =
        deleteTarget.type === 'category'
          ? URLS.categoryDetail(deleteTarget.id)
          : URLS.serviceDetail(deleteTarget.slug)
      await apiRequest(url, { method: 'DELETE' })
      await refreshCatalog()
      flash(
        `${
          deleteTarget.type === 'category' ? 'Category' : 'Service'
        } deleted.`
      )
      setDeleteTarget(null)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyDelete(false)
    }
  }

  const filteredServices = services.filter((svc) => {
    if (
      categoryFilter !== 'all' &&
      String(svc.category) !== String(categoryFilter)
    ) {
      return false
    }
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      svc.name.toLowerCase().includes(q) ||
      (svc.summary || '').toLowerCase().includes(q) ||
      (svc.category_name || '').toLowerCase().includes(q)
    )
  })

  return (
    <AdminLayout
      title="Services & Categories"
      subtitle="Manage Kleanfoam's service divisions, individual offerings, pricing modes, and visibility."
      actions={
        tab === 'services' ? (
          <button
            type="button"
            className="button"
            onClick={() => {
              setEditingService(null)
              setShowServiceForm(true)
            }}
          >
            + Add service
          </button>
        ) : (
          <button
            type="button"
            className="button"
            onClick={() => openCategoryEditor(null)}
          >
            + Add category
          </button>
        )
      }
    >
      <div className="portal-tabs" role="tablist" aria-label="Services or categories">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'services'}
          className={tab === 'services' ? 'filter-pill active' : 'filter-pill'}
          onClick={() => setTab('services')}
        >
          Services ({services.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'categories'}
          className={
            tab === 'categories' ? 'filter-pill active' : 'filter-pill'
          }
          onClick={() => setTab('categories')}
        >
          Service Categories ({categories.length})
        </button>
      </div>

      {tab === 'services' && (
        <>
          {showServiceForm && (
            <CreateServiceForm
              service={editingService}
              onSaved={() => {
                setShowServiceForm(false)
                setEditingService(null)
              }}
              onCancel={() => {
                setShowServiceForm(false)
                setEditingService(null)
              }}
            />
          )}

          <div className="admin-toolbar">
            <search>
              <input
                type="search"
                aria-label="Search services"
                placeholder="Search services…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </search>
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {filteredServices.length === 0 ? (
            <div className="empty-state">No services found.</div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Services management table"
              className="table-wrapper"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Service</th>
                    <th>Category</th>
                    <th>Pricing</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredServices.map((svc) => (
                    <tr key={svc.id}>
                      <th scope="row">
                        <span className="table-primary">{svc.name}</span>
                        <small className="table-sub">{svc.summary}</small>
                      </th>
                      <td data-label="Category">{svc.category_name}</td>
                      <td data-label="Pricing">
                        {svc.price_mode === 'starting' && svc.starting_price
                          ? `From ${formatKES(svc.starting_price)}`
                          : 'Quote required'}
                      </td>
                      <td data-label="Status">
                        <span
                          className={
                            svc.is_active
                              ? 'status status-completed'
                              : 'status status-cancelled'
                          }
                        >
                          {svc.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="action-btn"
                            onClick={() => {
                              setEditingService(svc)
                              setShowServiceForm(true)
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="action-btn danger"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'service',
                                slug: svc.slug,
                                label: svc.name,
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
        </>
      )}

      {tab === 'categories' && (
        <>
          {showCategoryForm && (
            <form className="admin-card-form" onSubmit={handleSaveCategory}>
              <h3>
                {editingCategory
                  ? `Edit category — ${editingCategory.name}`
                  : 'Create service category'}
              </h3>
              <div className="form-row">
                <div className="field">
                  <label htmlFor={`${formId}-cat-name`}>Category name</label>
                  <input
                    id={`${formId}-cat-name`}
                    required
                    value={catForm.name}
                    onChange={(e) =>
                      setCatForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-cat-slug`}>Slug (optional)</label>
                  <input
                    id={`${formId}-cat-slug`}
                    value={catForm.slug}
                    onChange={(e) =>
                      setCatForm((prev) => ({ ...prev, slug: e.target.value }))
                    }
                  />
                </div>
                <div className="field">
                  <label htmlFor={`${formId}-cat-order`}>Sort order</label>
                  <input
                    id={`${formId}-cat-order`}
                    type="number"
                    min="0"
                    value={catForm.sort_order}
                    onChange={(e) =>
                      setCatForm((prev) => ({
                        ...prev,
                        sort_order: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>
              <div className="field">
                <label htmlFor={`${formId}-cat-desc`}>Description</label>
                <textarea
                  id={`${formId}-cat-desc`}
                  rows={2}
                  value={catForm.description}
                  onChange={(e) =>
                    setCatForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                />
              </div>
              <label className="checkbox-inline">
                <input
                  type="checkbox"
                  checked={catForm.is_active}
                  onChange={(e) =>
                    setCatForm((prev) => ({
                      ...prev,
                      is_active: e.target.checked,
                    }))
                  }
                />
                <span>Category active</span>
              </label>
              <div className="form-actions-inline">
                <button type="submit" className="button" disabled={busyCat}>
                  {busyCat ? 'Saving…' : 'Save category'} <span>↗</span>
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setShowCategoryForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {categories.length === 0 ? (
            <div className="empty-state">No service categories yet.</div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-label="Service categories table"
              className="table-wrapper"
            >
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Slug</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => (
                    <tr key={cat.id}>
                      <th scope="row">
                        <span className="table-primary">{cat.name}</span>
                        <small className="table-sub">{cat.description}</small>
                      </th>
                      <td data-label="Slug">{cat.slug}</td>
                      <td data-label="Order">{cat.sort_order}</td>
                      <td data-label="Status">
                        <span
                          className={
                            cat.is_active
                              ? 'status status-completed'
                              : 'status status-cancelled'
                          }
                        >
                          {cat.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="action-btn"
                            onClick={() => openCategoryEditor(cat)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="action-btn danger"
                            onClick={() =>
                              setDeleteTarget({
                                type: 'category',
                                id: cat.id,
                                label: cat.name,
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
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Confirm deletion"
        message={`Delete ${deleteTarget?.label}?`}
        busy={busyDelete}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default ServicesList
