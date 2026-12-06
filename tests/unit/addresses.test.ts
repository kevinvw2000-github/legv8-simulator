import { formatAddress, lineAddresses, lineAtAddress } from '../../src/core/addresses';
import { EXAMPLES } from '../../src/core/examples';
import { parseProgram } from '../../src/core/parser';

describe('lineAddresses', () => {
  it('numbers instructions by 4 bytes and skips comments and blank lines', () => {
    const layout = lineAddresses('// header\n\nADD X1, X2, X3\n   // indented comment\nSUB X1, X1, X2 // trailing');
    expect(layout).toEqual([
      null,
      null,
      { address: 0, kind: 'instruction' },
      null,
      { address: 4, kind: 'instruction' },
    ]);
  });

  it('points a label-only line at the next instruction, and a final label at the end', () => {
    const layout = lineAddresses('B Go\nGo:\n// c\nADD X1, X1, X1\nEnd: // done');
    expect(layout).toEqual([
      { address: 0, kind: 'instruction' },
      { address: 4, kind: 'label' },
      null,
      { address: 4, kind: 'instruction' },
      { address: 8, kind: 'label' },
    ]);
  });

  it('handles labels sharing a line with an instruction', () => {
    const layout = lineAddresses('A: B: ADD X1, X1, X1\nLoop: SUBI X1, X1, #1');
    expect(layout).toEqual([
      { address: 0, kind: 'instruction' },
      { address: 4, kind: 'instruction' },
    ]);
  });

  it('copes with CRLF line endings, empty text and half-typed code', () => {
    expect(lineAddresses('ADD X1, X1, X1\r\nSUB X1, X1, X1')).toHaveLength(2);
    expect(lineAddresses('')).toEqual([null]);
    // Syntax problems don't matter: it only counts lines that hold something after the labels.
    expect(lineAddresses('ADD X1,\nFOO')).toEqual([
      { address: 0, kind: 'instruction' },
      { address: 4, kind: 'instruction' },
    ]);
  });
});

describe('lineAtAddress and formatAddress', () => {
  const layout = lineAddresses('Loop:\nADD X1, X1, X1\nB Loop');
  it('finds the instruction line at an address (never a label line)', () => {
    expect(lineAtAddress(layout, 0)).toBe(2); // the label line also says 0, but the instruction is line 2
    expect(lineAtAddress(layout, 4)).toBe(3);
    expect(lineAtAddress(layout, 8)).toBeNull(); // the end of the program
    expect(lineAtAddress(layout, 2)).toBeNull();
  });

  it('formats like the rest of the app', () => {
    expect(formatAddress(28, false)).toBe('28');
    expect(formatAddress(28, true)).toBe('0x1C');
    expect(formatAddress(0, true)).toBe('0x0');
  });
});

describe('the address column agrees with the real parser', () => {
  it('matches the table for "The fix: saving X30"', () => {
    const ex = EXAMPLES.find((e) => e.id === 'fix-save-lr')!;
    const lines = ex.code.split('\n');
    const rows = lineAddresses(ex.code).flatMap((l, i) => (l?.kind === 'instruction' ? [[l.address, lines[i]!.split('//')[0]!.trim()]] : []));
    expect(rows).toEqual([
      [0, 'ADDI X0, XZR, #2'],
      [4, 'BL Outer'],
      [8, 'ADDI X9, XZR, #99'],
      [12, 'B Done'],
      [16, 'SUBI X28, X28, #8'],
      [20, 'STUR X30, [X28, #0]'],
      [24, 'BL Inner'],
      [28, 'LDUR X30, [X28, #0]'],
      [32, 'ADDI X28, X28, #8'],
      [36, 'BR X30'],
      [40, 'ADDI X0, X0, #1'],
      [44, 'BR X30'],
    ]);
  });

  it.each(EXAMPLES.map((e) => [e.id, e] as const))('%s: every instruction line and label is where the parser puts it', (_id, ex) => {
    const layout = lineAddresses(ex.code);
    const program = parseProgram(ex.code, ex.mode);
    const instructionLines = layout.flatMap((l, i) => (l?.kind === 'instruction' ? [{ line: i + 1, address: l.address }] : []));
    expect(instructionLines).toHaveLength(program.instructions.length);
    instructionLines.forEach((l, index) => {
      expect(l.address).toBe(index * 4);
      expect(program.instructions[index]!.line).toBe(l.line);
    });
    // A label's address is 4 times the instruction index the parser resolved it to.
    for (const [name, index] of program.labels) {
      const line = program.labelLines.get(name)!;
      expect(layout[line - 1]!.address, name).toBe(index * 4);
    }
  });
});
