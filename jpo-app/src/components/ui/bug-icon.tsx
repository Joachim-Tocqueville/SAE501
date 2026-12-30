/** Petit bug dessiné en SVG (chasse aux indices) : il prend la couleur du texte */
export function BugIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <ellipse cx="12" cy="14" rx="5" ry="6.5" />
      <path d="M12 8v12M9 8.5a3 3 0 0 1 6 0M9.5 5 8 3M14.5 5 16 3M7 12 3.5 10M7 15H3M7.5 18 4.5 20.5M17 12l3.5-2M17 15h4M16.5 18l3 2.5" />
    </svg>
  );
}
