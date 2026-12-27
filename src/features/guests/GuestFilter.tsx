import { filterRows, type PersonRow, type RowFilter } from './rows';

const FILTERS: readonly (readonly [RowFilter, string])[] = [
  ['all', 'All'],
  ['going', 'Going'],
  ['maybe', 'Maybe'],
  ['no', 'Can’t go'],
  ['none', 'No reply'],
];

interface Props {
  rows: PersonRow[];
  value: RowFilter;
  onChange: (filter: RowFilter) => void;
}

/** Which part of the list to look at, with how many are in each. */
export function GuestFilter({ rows, value, onChange }: Props) {
  return (
    <div className="guest-filter" role="group" aria-label="Show">
      {FILTERS.map(([filter, label]) => (
        <button
          key={filter}
          type="button"
          aria-pressed={value === filter}
          onClick={() => onChange(filter)}
        >
          {label} <span>{filterRows(rows, filter).length}</span>
        </button>
      ))}
    </div>
  );
}
