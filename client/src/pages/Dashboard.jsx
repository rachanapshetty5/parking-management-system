import { useEffect, useState } from 'react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { IndianRupee, RefreshCw } from 'lucide-react'

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const when = (t) =>
  new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

const tones = {
  slate: 'text-slate-900',
  green: 'text-emerald-600',
  red: 'text-rose-600',
  indigo: 'text-indigo-600',
}

function StatCard({ label, value, hint, tone = 'slate' }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`mt-2 text-3xl font-semibold ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}

function Card({ title, children, className = '' }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 ${className}`}>
      <h2 className="mb-4 text-sm font-semibold text-slate-700">{title}</h2>
      {children}
    </section>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      setLoading(true)
      const res = await fetch('/api/dashboard')
      if (!res.ok) throw new Error('Request failed')
      setData(await res.json())
      setError('')
    } catch {
      setError('Could not load the dashboard. Is the backend running on port 5000?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [])

  const slots = data?.slots
  const percent = slots && slots.total ? Math.round((slots.occupied / slots.total) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">Live overview of your parking lot</p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>
      )}

      {!data && loading && <p className="text-sm text-slate-500">Loading...</p>}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total slots" value={slots.total} />
            <StatCard label="Free slots" value={slots.free} tone="green" />
            <StatCard label="Occupied" value={slots.occupied} tone="red" hint={`${percent}% full`} />
            <StatCard
              label="Today's revenue"
              value={money(data.today.revenue)}
              tone="indigo"
              hint={`${data.today.payments} payment${data.today.payments === 1 ? '' : 's'}`}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card title="Revenue, last 7 days" className="lg:col-span-2">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.weeklyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} />
                    <Tooltip formatter={(v) => money(v)} cursor={{ fill: '#f1f5f9' }} />
                    <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Recent payments">
              {data.recentPayments.length === 0 ? (
                <p className="text-sm text-slate-400">No payments yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {data.recentPayments.map((p) => (
                    <li key={p.payment_id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-medium text-slate-800">{p.vehicle_number}</p>
                        <p className="text-xs text-slate-400">
                          Slot {p.slot_number} · {when(p.payment_time)}
                        </p>
                      </div>
                      <span className="flex items-center font-medium text-slate-800">
                        <IndianRupee size={14} />
                        {Number(p.amount).toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card title="Currently parked">
            {data.currentlyParked.length === 0 ? (
              <p className="text-sm text-slate-400">No vehicles are parked right now.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-slate-400">
                    <tr>
                      <th className="pb-3 font-medium">Vehicle</th>
                      <th className="pb-3 font-medium">Owner</th>
                      <th className="pb-3 font-medium">Slot</th>
                      <th className="pb-3 font-medium">Entered</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.currentlyParked.map((r) => (
                      <tr key={r.record_id}>
                        <td className="py-3 font-medium text-slate-800">{r.vehicle_number}</td>
                        <td className="py-3 text-slate-600">{r.owner_name}</td>
                        <td className="py-3 text-slate-600">{r.slot_number}</td>
                        <td className="py-3 text-slate-600">{when(r.entry_time)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  )
}