import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
import Modal from '../components/Modal'
import { api } from '../api'

const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const when = (t) =>
  new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function Slots() {
  const [slots, setSlots] = useState([])
  const [active, setActive] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [selected, setSelected] = useState(null)
  const [vehicleId, setVehicleId] = useState('')
  const [newSlot, setNewSlot] = useState('')
  const [notice, setNotice] = useState(null)
  const [modalError, setModalError] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  async function load() {
    try {
      setLoading(true)
      const [s, a, v] = await Promise.all([
        api('/api/slots'),
        api('/api/payments/active'),
        api('/api/vehicles'),
      ])
      setSlots(s)
      setActive(a)
      setVehicles(v)
    } catch (e) {
      setNotice({ type: 'error', text: e.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const activeBySlot = Object.fromEntries(active.map((a) => [a.slot_number, a]))
  const freeVehicles = vehicles.filter((v) => !active.some((a) => a.vehicle_id === v.vehicle_id))
  const freeCount = slots.filter((s) => s.is_available).length

  function openSlot(slot) {
    setSelected(slot)
    setVehicleId('')
    setModalError('')
  }

  async function run(action, successText) {
    setBusy(true)
    try {
      const result = await action()
      setNotice({
        type: 'success',
        text: typeof successText === 'function' ? successText(result) : successText,
      })
      setSelected(null)
      await load()
      return true
    } catch (e) {
      if (selected) setModalError(e.message)
      else setNotice({ type: 'error', text: e.message })
      return false
    } finally {
      setBusy(false)
    }
  }

  async function addSlot(e) {
    e.preventDefault()
    const name = newSlot.trim()
    if (!name) return setNotice({ type: 'error', text: 'Enter a slot number, for example B1.' })
    if (name.length > 10) return setNotice({ type: 'error', text: 'Slot number is too long (max 10 characters).' })
    if (slots.some((s) => s.slot_number.toLowerCase() === name.toLowerCase()))
      return setNotice({ type: 'error', text: `Slot ${name} already exists.` })
    const ok = await run(
      () => api('/api/slots', { method: 'POST', body: JSON.stringify({ slot_number: name }) }),
      `Slot ${name} added.`
    )
    if (ok) setNewSlot('')
  }

  const park = () =>
    run(
      () =>
        api('/api/parking/park', {
          method: 'POST',
          body: JSON.stringify({ vehicle_id: Number(vehicleId), slot_id: selected.slot_id }),
        }),
      `Vehicle parked in slot ${selected.slot_number}.`
    )

  const exitVehicle = (info) =>
    run(
      () =>
        api('/api/parking/exit', {
          method: 'POST',
          body: JSON.stringify({ vehicle_id: info.vehicle_id }),
        }),
      (r) => `${info.vehicle_number} exited after ${r.total_hours} hr. Amount: ${money(r.total_amount)}.`
    )

  const markAvailable = () =>
    run(
      () =>
        api(`/api/slots/${selected.slot_id}`, {
          method: 'PUT',
          body: JSON.stringify({ is_available: true }),
        }),
      `Slot ${selected.slot_number} is now available.`
    )

  function deleteSlot() {
    if (!window.confirm(`Delete slot ${selected.slot_number}?`)) return
    run(
      () => api(`/api/slots/${selected.slot_id}`, { method: 'DELETE' }),
      `Slot ${selected.slot_number} deleted.`
    )
  }

  const info = selected ? activeBySlot[selected.slot_number] : null

  const deleteButton = (
    <button
      onClick={deleteSlot}
      disabled={busy}
      className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
    >
      <Trash2 size={16} /> Delete slot
    </button>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Slots</h1>
          <p className="text-sm text-slate-500">
            {freeCount} free · {slots.length - freeCount} occupied · click a slot to park or exit
          </p>
        </div>
        <div className="flex gap-2">
          <form onSubmit={addSlot} className="flex gap-2">
            <input
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value)}
              placeholder="New slot, e.g. B1"
              className="w-36 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-400"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Plus size={16} /> Add
            </button>
          </form>
          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`flex items-start justify-between rounded-lg border p-4 text-sm ${
            notice.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="ml-4 font-medium">
            Dismiss
          </button>
        </div>
      )}

      <div className="flex gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-200" /> Free
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-rose-200" /> Occupied
        </span>
      </div>

      {slots.length === 0 && !loading ? (
        <p className="text-sm text-slate-400">No slots yet. Add your first slot above.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {slots.map((s) => {
            const a = activeBySlot[s.slot_number]
            return (
              <button
                key={s.slot_id}
                onClick={() => openSlot(s)}
                className={`rounded-xl border p-4 text-left transition ${
                  s.is_available
                    ? 'border-emerald-200 bg-emerald-50 hover:border-emerald-400'
                    : 'border-rose-200 bg-rose-50 hover:border-rose-400'
                }`}
              >
                <p className="text-lg font-semibold text-slate-900">{s.slot_number}</p>
                <p className={`mt-1 truncate text-xs ${s.is_available ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {s.is_available ? 'Free' : a ? a.vehicle_number : 'Occupied'}
                </p>
              </button>
            )
          })}
        </div>
      )}

      {selected && (
        <Modal title={`Slot ${selected.slot_number}`} onClose={() => setSelected(null)}>
          {modalError && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
              {modalError}
            </div>
          )}

          {selected.is_available ? (
            <div className="space-y-4">
              {freeVehicles.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No vehicle is available to park.{' '}
                  <Link to="/vehicles" className="font-medium text-indigo-600">
                    Add a vehicle
                  </Link>{' '}
                  first.
                </p>
              ) : (
                <>
                  <label className="block text-sm font-medium text-slate-700">
                    Vehicle
                    <select
                      value={vehicleId}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-400"
                    >
                      <option value="">Select a vehicle</option>
                      {freeVehicles.map((v) => (
                        <option key={v.vehicle_id} value={v.vehicle_id}>
                          {v.vehicle_number} · {v.owner_name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    onClick={park}
                    disabled={!vehicleId || busy}
                    className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    Park vehicle
                  </button>
                </>
              )}
              {deleteButton}
            </div>
          ) : info ? (
            <div className="space-y-4">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Vehicle</dt>
                  <dd className="font-medium text-slate-800">{info.vehicle_number}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Owner</dt>
                  <dd className="font-medium text-slate-800">{info.owner_name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Entered</dt>
                  <dd className="font-medium text-slate-800">{when(info.entry_time)}</dd>
                </div>
              </dl>
              <button
                onClick={() => exitVehicle(info)}
                disabled={busy}
                className="w-full rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white hover:bg-amber-600 disabled:opacity-50"
              >
                Exit and bill
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-slate-500">
                This slot is marked occupied, but no vehicle is parked in it, so there is no vehicle to show. It was
                probably marked by hand.
              </p>
              <button
                onClick={markAvailable}
                disabled={busy}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                Mark as available
              </button>
              {deleteButton}
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}