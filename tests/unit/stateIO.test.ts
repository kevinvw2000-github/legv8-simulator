import {
  IMPORT_PARSE_ERROR,
  MEMORY_FORMAT_ERROR,
  REGISTERS_FORMAT_ERROR,
  exportWorkspace,
  importWorkspace,
} from '../../src/core/stateIO';

describe('export', () => {
  it('matches the zyBooks format', () => {
    const text = exportWorkspace({
      code: 'ADD X1, X2, X3\nB end',
      registers: [
        { key: 'X2', value: '5' },
        { key: 'X3', value: '-4' },
      ],
      memory: [
        { key: '4000', value: '30' },
        { key: '4008', value: '1' },
      ],
    });
    expect(text).toBe(
      '{"code":"ADD X1, X2, X3\\nB end","registers":"X2 5, X3 -4","memory":"4000 30, 4008 1"}',
    );
  });

  it('writes empty strings when nothing is set', () => {
    expect(exportWorkspace({ code: '', registers: [], memory: [] })).toBe('{"code":"","registers":"","memory":""}');
  });
});

describe('import', () => {
  it('round-trips an export', () => {
    const ws = {
      code: 'LDUR X1, [X2, #0]',
      registers: [{ key: 'X2', value: '4000' }],
      memory: [{ key: '4000', value: '-9223372036854775808' }],
    };
    expect(importWorkspace(exportWorkspace(ws))).toEqual(ws);
  });

  it('accepts flexible spacing and drops XZR', () => {
    expect(importWorkspace('{"registers":"X1  7,X2 8, XZR 3"}')).toEqual({
      registers: [
        { key: 'X1', value: '7' },
        { key: 'X2', value: '8' },
      ],
    });
  });

  it('only replaces fields that are present as strings', () => {
    expect(importWorkspace('{"code":"ADD X1, X1, X1"}')).toEqual({ code: 'ADD X1, X1, X1' });
    expect(importWorkspace('{"memory":""}')).toEqual({ memory: [] });
  });

  it('accepts unsigned 64-bit values', () => {
    expect(importWorkspace('{"registers":"X1 18446744073709551615"}').registers).toEqual([
      { key: 'X1', value: '18446744073709551615' },
    ]);
  });

  describe('text pasted from the zyBooks register and memory tables', () => {
    it('reads registers and memory', () => {
      const text =
        'Registers\tX6\t6000\nX7\t7000\nX28\t2000\nMemory\t7000\t50\n7008\t93\n7016\t60\n7024\t74\n7032\t89\n7040\t-1\n';
      expect(importWorkspace(text)).toEqual({
        registers: [
          { key: 'X6', value: '6000' },
          { key: 'X7', value: '7000' },
          { key: 'X28', value: '2000' },
        ],
        memory: [
          { key: '7000', value: '50' },
          { key: '7008', value: '93' },
          { key: '7016', value: '60' },
          { key: '7024', value: '74' },
          { key: '7032', value: '89' },
          { key: '7040', value: '-1' },
        ],
      });
    });

    it('reads a registers-only paste and leaves memory alone', () => {
      expect(importWorkspace('Registers\tX19\t1\nX20\t1\nX21\t1\nX22\t3')).toEqual({
        registers: [
          { key: 'X19', value: '1' },
          { key: 'X20', value: '1' },
          { key: 'X21', value: '1' },
          { key: 'X22', value: '3' },
        ],
      });
    });

    it('copes with spaces instead of tabs, CRLF, case and a colon', () => {
      expect(importWorkspace('registers: X1 5\r\nX2 6\r\nMEMORY 8 9')).toEqual({
        registers: [
          { key: 'X1', value: '5' },
          { key: 'X2', value: '6' },
        ],
        memory: [{ key: '8', value: '9' }],
      });
    });

    it('still checks the names and values', () => {
      expect(() => importWorkspace('Registers\tX31\t1')).toThrow(REGISTERS_FORMAT_ERROR);
      expect(() => importWorkspace('Registers\tX1\t1\tX2')).toThrow(REGISTERS_FORMAT_ERROR);
      expect(() => importWorkspace('Memory\t-8\t1')).toThrow(MEMORY_FORMAT_ERROR);
    });
  });

  it.each([
    ['not JSON', 'hello', IMPORT_PARSE_ERROR],
    ['JSON but not an object', '42', IMPORT_PARSE_ERROR],
    ['unknown register', '{"registers":"X31 1"}', REGISTERS_FORMAT_ERROR],
    ['lowercase register', '{"registers":"x1 1"}', REGISTERS_FORMAT_ERROR],
    ['non-numeric register value', '{"registers":"X1 abc"}', REGISTERS_FORMAT_ERROR],
    ['missing register value', '{"registers":"X1"}', REGISTERS_FORMAT_ERROR],
    ['register value too big', '{"registers":"X1 18446744073709551616"}', REGISTERS_FORMAT_ERROR],
    ['negative address', '{"memory":"-8 1"}', MEMORY_FORMAT_ERROR],
    ['address too large', `{"memory":"${1n << 62n} 1"}`, MEMORY_FORMAT_ERROR],
    ['non-numeric memory value', '{"memory":"4000 x"}', MEMORY_FORMAT_ERROR],
  ])('rejects %s', (_name, text, message) => {
    expect(() => importWorkspace(text)).toThrow(message);
  });
});
