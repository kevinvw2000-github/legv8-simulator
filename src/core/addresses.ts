// Which source line sits at which instruction address. Instructions take 4 bytes each, starting
// at address 0; comments, blank lines and labels take none. A label stands for the address of
// the instruction after it. This is a light scan of the text (it needs no valid program), so it
// can label code while it is still being typed.

export interface LineAddress {
  /** Byte address: of the instruction on this line, or the one a label-only line points at. */
  address: number;
  kind: 'instruction' | 'label';
}

const COMMENT = /\/\/.*$/;
/** Leading labels, e.g. "Loop:" or "A: B:". */
const LABELS = /^\s*(?:\w+:\s*)*/;

/** One entry per source line (index 0 = line 1); null for lines with no address. */
export function lineAddresses(source: string): Array<LineAddress | null> {
  let count = 0;
  return source.split(/\r\n|\r|\n/).map((text) => {
    const code = text.replace(COMMENT, '');
    const labels = LABELS.exec(code)![0];
    if (code.slice(labels.length).trim() !== '') return { address: 4 * count++, kind: 'instruction' as const };
    if (labels.trim() !== '') return { address: 4 * count, kind: 'label' as const };
    return null;
  });
}

/** The 1-based line of the instruction at `address`, or null. */
export function lineAtAddress(layout: ReadonlyArray<LineAddress | null>, address: number): number | null {
  const i = layout.findIndex((l) => l?.kind === 'instruction' && l.address === address);
  return i < 0 ? null : i + 1;
}

/** "28" or "0x1C" (hex as the registers show it, without the zero padding). */
export const formatAddress = (address: number, hex: boolean): string =>
  hex ? `0x${address.toString(16).toUpperCase()}` : String(address);
