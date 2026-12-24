/** A column heading that sorts its table, highest first. */
export function SortHeader({
  label,
  active,
  onSort,
  className,
}: {
  label: string;
  active: boolean;
  onSort: () => void;
  className?: string;
}) {
  return (
    <th scope="col" className={className} aria-sort={active ? "descending" : "none"}>
      <button type="button" className="th-btn" onClick={onSort}>
        {label}
        {active && <span aria-hidden="true"> ▾</span>}
      </button>
    </th>
  );
}
