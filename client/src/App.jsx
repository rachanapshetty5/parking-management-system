import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Slots from './pages/Slots'
import Owners from './pages/Owners'
import Vehicles from './pages/Vehicles'
import Payments from './pages/Payments'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/slots" element={<Slots />} />
        <Route path="/owners" element={<Owners />} />
        <Route path="/vehicles" element={<Vehicles />} />
        <Route path="/payments" element={<Payments />} />
      </Route>
    </Routes>
  )
}