export function Logo({ decorative = false }: { decorative?: boolean }) {
  return (
    <span className="logo">
      <img src="/brand/momenza-logo-horizontal.png" alt={decorative ? "" : "Momenza"} />
    </span>
  );
}
