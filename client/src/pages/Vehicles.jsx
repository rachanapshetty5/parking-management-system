import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import Modal from '../components/Modal'
import Notice from '../components/Notice'
import { api } from '../api'

const types = ['Car', 'Bike', 'Scooter', 'Truck', 'Other']
const empty = { owner_id: '', vehicle_number: '', type: 'Car' }

export default function Vehicles() {
  const [vehicles, setVehicles] = useState([])
  const [owners, setOwners] = useState([])
  const [query, setQuery] = useState('')
  const [form, setForm] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      setLoading(true)
      const [v, o] = await Promise.all([api('/api/vehicles'), api('/api/owners')])
      setVehicles(v)
      setOwners(o)
    } catch (e) {
      setNotice({ type: 'error', text: e.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const shown = vehicles.filter((v) =>
    `${v.vehicle_number} ${v.owner_name} ${v.vehicle_type || ''}`.toLowerCase().includes(query.toLowerCase())
  )

  function openAdd() {
    setForm(empty)
    setEditingId(null)
    setFormError('')
  }

  function openEdit(v) {
    setForm({ owner_id: String(v.owner_id), vehicle_number: v.vehicle_number, type: v.vehicle_type || 'Car' })
    setEditingId(v.vehicle_id)
    setFormError('')
  }

  async function save(e) {
    e.preventDefault()
    const number = form.vehicle_number.replace(/\s/g, '').toUpperCase()
    if (!form.owner_id) return setFormError('Choose an owner.')
    if (!number) return setFormError('Vehicle number is required.')
    if (number.length > 20) return setFormError('Vehicle number is too long.')
    setBusy(true)
    try {
      await api(editingId ? `/api/vehicles/${editingId}` : '/api/vehicles', {
        method: editingId ? 'PUT' : 'POST',
        body: JSON.stringify({ owner_id: Number(form.owner_id), vehicle_number: number, type: form.type }),
      })
      setNotice({ type: 'success', text: editingId ? 'Vehicle updated.' : 'Vehicle added.' })
      setForm(null)
      await load()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(v) {
    if (!window.confirm(`Delete vehicle ${v.vehicle_number}?`)) return
    try {
      await api(`/api/vehicles/${v.vehicle_id}`, { method: 'DELETE' })
      setNotice({ type: 'success', text: `${v.vehicle_number} deleted.` })
      await load()
    } catch (err) {
      setNotice({ type: 'error', text: err.message })
    }
  }

  const input =
    'mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400'

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Vehicles</h1>
          <p className="text-sm text-slate-500">{vehicles.length} registered</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus size={16} /> Add vehicle
        </button>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by number, owner or type"
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Vehicle number</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((v) => (
              <tr key={v.vehicle_id}>
                <td className="px-4 py-3 font-medium text-slate-800">{v.vehicle_number}</td>
                <td className="px-4 py-3 text-slate-600">{v.vehicle_type || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{v.owner_name}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-slate-400">
                    <button onClick={() => openEdit(v)} aria-label="Edit" className="hover:text-indigo-600">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => remove(v)} aria-label="Delete" className="hover:text-rose-600">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-400">
            {loading ? 'Loading...' : vehicles.length ? 'No vehicles match your search.' : 'No vehicles yet. Add the first one.'}
          </p>
        )}
      </div>

      {form && (
        <Modal title={editingId ? 'Edit vehicle' : 'Add vehicle'} onClose={() => setForm(null)}>
          {owners.length === 0 ? (
            <p className="text-sm text-slate-500">
              You need an owner first.{' '}
              <Link to="/owners" className="font-medium text-indigo-600">
                Add an owner
              </Link>
              .
            </p>
          ) : (
            <form onSubmit={save} className="space-y-4">
              {formError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {formError}
                </div>
              )}
              <label className="block text-sm font-medium text-slate-700">
                Owner
                <select className={input} value={form.owner_id} onChange={(e) => setForm({ ...form, owner_id: e.target.value })}>
                  <option value="">Select an owner</option>
                                    {owners.map((o) => {
                    const count = vehicles.filter((v) => v.owner_id === o.owner_id).length
                    return (
                      <option key={o.owner_id} value={o.owner_id}>
                        {o.name}
                        {o.phone ? ` · ${o.phone}` : ''} ({count} vehicle{count === 1 ? '' : 's'})
                      </option>
                    )
                  })}
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Vehicle number
                <input
                  className={input}
                  value={form.vehicle_number}
                  onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                  placeholder="KA19AB1234"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Type
                <select className={input} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {types.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {editingId ? 'Save changes' : 'Add vehicle'}
              </button>
            </form>
          )}
        </Modal>
      )}
    </div>
  )
}