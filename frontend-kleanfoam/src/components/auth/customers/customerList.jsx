import { useCallback, useEffect, useState } from 'react'

import { useApp } from '../../../context/useApp'
import { apiRequest } from '../../../utils/api'
import { URLS } from '../../../utils/urls'
import { AdminLayout } from '../../admin/AdminLayout'
import { ConfirmDialog } from '../../common/ConfirmDialog'
import { CreateCustomerForm } from './createCustomerForm'

export function CustomerList() {
  const { user: currentUser, flash } = useApp()
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [busyDelete, setBusyDelete] = useState(false)

  const loadCustomers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page_size: '100' })
      if (roleFilter !== 'all') params.set('role', roleFilter)
      const data = await apiRequest(`${URLS.customers}?${params.toString()}`)
      setCustomers(data.results || data)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setLoading(false)
    }
  }, [roleFilter, flash])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams({ page_size: '100' })
    if (roleFilter !== 'all') params.set('role', roleFilter)
    apiRequest(`${URLS.customers}?${params.toString()}`)
      .then((data) => {
        if (active) setCustomers(data.results || data)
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
  }, [roleFilter, flash])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setBusyDelete(true)
    try {
      await apiRequest(URLS.customerDetail(deleteTarget.id), {
        method: 'DELETE',
      })
      setCustomers((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      flash('Customer deleted.')
      setDeleteTarget(null)
    } catch (err) {
      flash(err.message, true)
    } finally {
      setBusyDelete(false)
    }
  }

  const filtered = customers.filter((c) => {
    if (!search.trim()) return true
    const q = search.toLowerCase()
    return (
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q) ||
      (c.address || '').toLowerCase().includes(q)
    )
  })

  return (
    <AdminLayout
      title="Customers"
      subtitle="Create, edit, search, and manage customer and administrator accounts."
      actions={
        <button
          type="button"
          className="button"
          onClick={() => {
            setEditingCustomer(null)
            setShowForm(true)
          }}
        >
          + Add customer
        </button>
      }
    >
      {showForm && (
        <CreateCustomerForm
          customer={editingCustomer}
          onSaved={() => {
            setShowForm(false)
            setEditingCustomer(null)
            loadCustomers()
          }}
          onCancel={() => {
            setShowForm(false)
            setEditingCustomer(null)
          }}
        />
      )}

      <div className="admin-toolbar">
        <search>
          <input
            type="search"
            aria-label="Search customers"
            placeholder="Search by name, email, phone, or address…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </search>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="all">All roles</option>
          <option value="customer">Customers only</option>
          <option value="admin">Admins only</option>
        </select>
      </div>

      {loading ? (
        <p className="muted">Loading customers…</p>
      ) : filtered.length === 0 ? (
        <div className="empty-state">No customers match your search.</div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label="Customers directory"
          className="table-wrapper"
        >
          <table className="admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone &amp; Address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((customer) => (
                <tr key={customer.id}>
                  <th scope="row">
                    <span className="table-primary">
                      {customer.full_name || customer.username}
                    </span>
                    <small className="table-sub">{customer.email}</small>
                  </th>
                  <td data-label="Contact">
                    <strong>{customer.phone || 'No phone'}</strong>
                    <small className="table-sub">
                      {customer.address || 'No address saved'}
                    </small>
                  </td>
                  <td data-label="Role">
                    <span
                      className={
                        customer.is_admin ? 'pill-admin' : 'pill-neutral'
                      }
                    >
                      {customer.is_admin ? 'Administrator' : 'Customer'}
                    </span>
                  </td>
                  <td data-label="Status">
                    <span
                      className={
                        customer.is_active ? 'status status-completed' : 'status status-cancelled'
                      }
                    >
                      {customer.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="table-actions">
                      <button
                        type="button"
                        className="action-btn"
                        onClick={() => {
                          setEditingCustomer(customer)
                          setShowForm(true)
                        }}
                      >
                        Edit
                      </button>
                      {currentUser?.id !== customer.id && (
                        <button
                          type="button"
                          className="action-btn danger"
                          onClick={() => setDeleteTarget(customer)}
                        >
                          Delete
                        </button>
                      )}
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
        title="Delete customer account"
        message={`Delete account for ${
          deleteTarget?.full_name || deleteTarget?.email
        }?`}
        busy={busyDelete}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminLayout>
  )
}

export default CustomerList
