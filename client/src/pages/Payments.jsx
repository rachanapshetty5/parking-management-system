import { useEffect, useState } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import Notice from '../components/Notice'
import { api } from '../api'

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const when = (t) =>
  new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

const PAGE_SIZE = 10

export default function Payments() {
  const [payments, setPayments] = useState([])
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [notice, setNotice] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        setPayments(await api('/api/payments'))
      } catch (e) {
        setNotice({ type: 'error', text: e.message })
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const total = payments.reduce((sum, p) => sum + Number(p.amount), 0)
  const average = payments.length ? total / payments.length : 0

  const filtered = payments.filter((p) =>
    `${p.vehicle_number} ${p.owner_name} ${p.slot_number} ${p.method || ''}`
      .toLowerCase()
      .includes(query.toLowerCase())
  )
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Payments</h1>
        <p className="text-sm text-slate-500">Full payment history</p>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total collected</p>
          <p className="mt-2 text-3xl font-semibold text-indigo-600">{money(total)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Payments</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{payments.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Average per payment</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{money(Math.round(average))}</p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
          placeholder="Search by vehicle, owner or slot"
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-4 py-3 font-medium">Receipt</th>
              <th className="px-4 py-3 font-medium">Vehicle</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 font-medium">Slot</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Paid on</th>
              <th className="px-4 py-3 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shown.map((p) => (
              <tr key={p.payment_id}>
                <td className="px-4 py-3 text-slate-500">#{p.payment_id}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{p.vehicle_number}</td>
                <td className="px-4 py-3 text-slate-600">{p.owner_name}</td>
                <td className="px-4 py-3 text-slate-600">{p.slot_number}</td>
                <td className="px-4 py-3 text-slate-600">{p.method || 'Cash'}</td>
                <td className="px-4 py-3 text-slate-600">{when(p.payment_time)}</td>
                <td className="px-4 py-3 text-right font-medium text-slate-800">{money(p.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="p-6 text-center text-sm text-slate-400">
            {loading ? 'Loading...' : payments.length ? 'No payments match your search.' : 'No payments yet. They appear here when a vehicle exits.'}
          </p>
        )}
      </div>

      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>
            Page {current} of {pages}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
              className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50 disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage(current + 1)}
              disabled={current === pages}
              className="rounded-lg border border-slate-200 bg-white p-2 hover:bg-slate-50 disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}