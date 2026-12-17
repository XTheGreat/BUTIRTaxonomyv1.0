export default function MerekButir({ kecil = false }: { kecil?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 font-serif font-bold tracking-wide ${kecil ? "text-xl text-[var(--accent-text)]" : "text-4xl text-white"}`}>
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-current" />
      BUTIR
    </span>
  );
}
