// ─── components/Empty.jsx ────────────────────────────────────────────────────

export default function Empty({ message }) {
  return (
    <div className="py-10 flex flex-col items-center text-center space-y-2">
      <div className="w-10 h-10 rounded-xl bg-border flex items-center justify-center">
        <svg className="w-5 h-5 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5"
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4" />
        </svg>
      </div>
      <p className="text-sm text-text-muted">{message}</p>
    </div>
  );
}
