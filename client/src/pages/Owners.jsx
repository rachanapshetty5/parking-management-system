import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import Modal from '../components/Modal'
import Notice from '../components/Notice'
import { api } from '../api'

const empty = { name: '', phone: '', email: '' }

export default function Owners() {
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
      setOwners(await api('/api/owners'))
    } catch (e) {
      setNotice({ type: 'error', text: e.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const shown = owners.filter((o) =>
    `${o.name} ${o.phone || ''} ${o.email || ''}`.toLowerCase().includes(query.toLowerCase())
  )

  function openAdd() {
    setForm(empty)
    setEditingId(null)
    setFormError('')
  }

  function openEdit(o) {
    setForm({ name: o.name, phone: o.phone || '', email: o.email || '' })
    setEditingId(o.owner_id)
    setFormError('')
  }

  function validate() {
    if (!form.name.trim()) return 'Name is required.'
    if (form.name.trim().length > 100) return 'Name is too long.'
    const phone = form.phone.replace(/\s/g, '')
    if (phone && !/^\d{10}$/.test(phone)) return 'Phone must be 10 digits.'
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Enter a valid email.'
    return ''
  }

  async function save(e) {
    e.preventDefault()
    const problem = validate()
    if (problem) return setFormError(problem)
    setBusy(true)
    try {
      const body = JSON.stringify({
        name: form.name.trim(),
        phone: form.phone.replace(/\s/g, ''),
        email: form.email.trim(),
      })
      await api(editingId ? `/api/owners/${editingId}` : '/api/owners', {
        method: editingId ? 'PUT' : 'POST',
        body,
      })
      setNotice({ type: 'success', text: editingId ? 'Owner updated.' : 'Owner added.' })
      setForm(null)
      await load()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(o) {
    if (!window.confirm(`Delete owner ${o.name}?`)) return
    try {
      await api(`/api/owners/${o.owner_id}`, { method: 'DELETE' })
      setNotice({ type: 'success', text: `${o.name} deleted.` })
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
          <h1 className="text-2xl font-semibold text-slate-900">Owners</h1>
          <p className="text-sm text-slate-500">{owners.length} registered</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Plus size={16} /> Add owner
        </button>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search owners"
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((o) => (
              <tr key={o.owner_id}>
                <td className="px-4 py-3 font-medium text-slate-800">{o.name}</td>
                <td className="px-4 py-3 text-slate-600">{o.phone || '-'}</td>
                <td className="px-4 py-3 text-slate-600">{o.email || '-'}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-3 text-slate-400">
                    <button onClick={() => openEdit(o)} aria-label="Edit" className="hover:text-indigo-600">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => remove(o)} aria-label="Delete" className="hover:text-rose-600">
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
            {loading ? 'Loading...' : owners.length ? 'No owners match your search.' : 'No owners yet. Add the first one.'}
          </p>
        )}
      </div>

      {form && (
        <Modal title={editingId ? 'Edit owner' : 'Add owner'} onClose={() => setForm(null)}>
          <form onSubmit={save} className="space-y-4">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                {formError}
              </div>
            )}
            <label className="block text-sm font-medium text-slate-700">
              Name
              <input className={input} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Phone
              <input className={input} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10 digits" />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Email
              <input className={input} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {editingId ? 'Save changes' : 'Add owner'}
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}