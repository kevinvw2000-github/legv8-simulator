// The address column in the editor: the byte address of each instruction (and of each label),
// next to the line numbers. It marks the instruction being run, and the line that X30 points to
// (where a BR X30 would return).

import { StateEffect, StateField } from '@codemirror/state';
import { GutterMarker, gutter } from '@codemirror/view';
import { formatAddress, lineAddresses, lineAtAddress, type LineAddress } from '../core/addresses';

interface AddressState {
  layout: Array<LineAddress | null>;
  /** Show addresses in hex instead of decimal. */
  hex: boolean;
  /** Address in X30, or null when the program hasn't used it. */
  lr: number | null;
  /** The 1-based line of the instruction X30 points to, if any. */
  lrLine: number | null;
  /** 1-based line about to run. */
  current: number | null;
}

export const setAddressHex = StateEffect.define<boolean>();
export const setAddressLr = StateEffect.define<number | null>();
export const setAddressCurrent = StateEffect.define<number | null>();

/** Always installed, so the settings survive the column being switched off and on. */
export const addressField = StateField.define<AddressState>({
  create: (state) => ({
    layout: lineAddresses(state.doc.toString()),
    hex: false,
    lr: null,
    lrLine: null,
    current: null,
  }),
  update(value, tr) {
    let next = value;
    let lrChanged = false;
    if (tr.docChanged) {
      next = { ...next, layout: lineAddresses(tr.newDoc.toString()) };
      lrChanged = true;
    }
    for (const e of tr.effects) {
      if (e.is(setAddressHex) && e.value !== next.hex) next = { ...next, hex: e.value };
      if (e.is(setAddressCurrent) && e.value !== next.current) next = { ...next, current: e.value };
      if (e.is(setAddressLr) && e.value !== next.lr) {
        next = { ...next, lr: e.value };
        lrChanged = true;
      }
    }
    if (lrChanged) next = { ...next, lrLine: next.lr === null ? null : lineAtAddress(next.layout, next.lr) };
    return next;
  },
});

class AddressMarker extends GutterMarker {
  constructor(
    /** The 1-based source line (0 for the width spacer). */
    readonly line: number,
    readonly text: string,
    readonly label: boolean,
    readonly lr: boolean,
    readonly now: boolean,
  ) {
    super();
    this.elementClass = now ? 'cm-addr-now' : '';
  }

  override eq(other: AddressMarker): boolean {
    return other.line === this.line && other.text === this.text && other.label === this.label && other.lr === this.lr && other.now === this.now;
  }

  override toDOM(): HTMLElement {
    const el = document.createElement('span');
    el.className = this.label ? 'cm-addr cm-addr-label' : 'cm-addr';
    el.dataset.line = String(this.line);
    el.title = this.lr
      ? 'X30 points here: a BR X30 returns to this instruction'
      : this.label
        ? 'This label points to this address'
        : 'Address of this instruction';
    // The arrow slot is always there, so the numbers stay aligned.
    const arrow = document.createElement('span');
    arrow.className = 'cm-addr-lr';
    arrow.textContent = this.lr ? '↩' : '';
    if (this.lr) el.dataset.lr = 'true';
    const num = document.createElement('span');
    num.textContent = this.text;
    el.append(arrow, num);
    return el;
  }
}

export const addressGutter = gutter({
  class: 'cm-address-gutter',
  lineMarker(view, line) {
    const { layout, hex, lrLine, current } = view.state.field(addressField);
    const n = view.state.doc.lineAt(line.from).number;
    const info = layout[n - 1];
    if (!info) return null;
    return new AddressMarker(n, formatAddress(info.address, hex), info.kind === 'label', lrLine === n, current === n);
  },
  lineMarkerChange: (update) =>
    update.docChanged || update.startState.field(addressField) !== update.state.field(addressField),
  // Wide enough for the longest address a typical program reaches, so the column doesn't jump.
  initialSpacer: () => new AddressMarker(0, '0x0000', false, false, false),
});
