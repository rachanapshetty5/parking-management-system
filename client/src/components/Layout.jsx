import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { LayoutDashboard, ParkingSquare, Users, Car, CreditCard, Menu, X } from 'lucide-react'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/slots', label: 'Slots', icon: ParkingSquare },
  { to: '/owners', label: 'Owners', icon: Users },
  { to: '/vehicles', label: 'Vehicles', icon: Car },
  { to: '/payments', label: 'Payments', icon: CreditCard },
]

export default function Layout() {
  const [open, setOpen] = useState(false)

  const nav = (
    <nav className="flex flex-col gap-1 p-4">
      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
            }`
          }
        >
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-slate-200 bg-white md:block">
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-5 font-semibold">
          <ParkingSquare className="text-indigo-600" /> ParkEase
        </div>
        {nav}
      </aside>

      {/* Mobile top bar */}
      <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden">
        <span className="flex items-center gap-2 font-semibold">
          <ParkingSquare className="text-indigo-600" /> ParkEase
        </span>
        <button onClick={() => setOpen(!open)} aria-label="Toggle menu">
          {open ? <X /> : <Menu />}
        </button>
      </header>
      {open && <div className="border-b border-slate-200 bg-white md:hidden">{nav}</div>}

      <main className="p-4 md:ml-60 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}