export default function Notice({ notice, onClose }) {
  if (!notice) return null
  const style =
    notice.type === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : 'border-emerald-200 bg-emerald-50 text-emerald-700'
  return (
    <div className={`flex items-start justify-between rounded-lg border p-4 text-sm ${style}`}>
      <span>{notice.text}</span>
      <button onClick={onClose} className="ml-4 font-medium">
        Dismiss
      </button>
    </div>
  )
}