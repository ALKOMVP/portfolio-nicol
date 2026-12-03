export default function DriveLoader({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16" role="status" aria-live="polite">
      <div
        className="h-10 w-10 rounded-full border-2 border-white/15 border-t-[#e879a9] animate-spin"
        aria-hidden
      />
      <p className="text-gray-400 text-sm tracking-wide">{label}</p>
    </div>
  );
}
