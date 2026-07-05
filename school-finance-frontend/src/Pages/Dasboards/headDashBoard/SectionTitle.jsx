

export default function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h2 className="font-display text-lg font-bold text-text">{children}</h2>
      {action}
    </div>
  );
}
