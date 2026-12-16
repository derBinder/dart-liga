// Short column label on screen, the full word for screen readers.
export function Abbr({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span aria-hidden>{short}</span>
      <span className="sr-only">{full}</span>
    </>
  );
}

// Name cells are row headers but look like TableCell.
export const ROW_HEAD = "px-2 py-2.5 text-left align-middle font-normal whitespace-normal";
