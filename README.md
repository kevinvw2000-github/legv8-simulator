# LEGv8 Simulator

**▶ [Open the simulator](https://kevinvw2000-github.github.io/legv8-simulator/)** (runs in your browser; nothing to install)

A browser-based simulator for the LEGv8 teaching subset of ARMv8, with a debugger-style interface. It runs
programs the same way as the zyBooks LEGv8 simulator, producing the same register and memory results and the
same error messages. An optional ARM-accurate mode fixes zyBooks' known quirks, and a Full LEGv8 mode adds the
textbook instructions zyBooks doesn't have.

This is an independent project. It isn't affiliated with or endorsed by zyBooks, Wiley, Elsevier or Arm.

## Using it

1. Write assembly in the editor. Set starting values in **Registers** and **Memory** with **+ Add**.
2. **Enter simulation** checks the whole program. A parse error is shown with its line marked.
3. **Step** runs one instruction. **Run** runs at the chosen speed (Slow 3 s, Medium 2 s, Fast 1 s, Instant)
   until the program ends, an error occurs, you press **Pause**, or a breakpoint is reached.
4. **Step back** undoes the last instruction, up to the last 10,000 steps. It also works after the program finishes
   or stops with an error, so you can back up to just before the problem and step through it again.
5. Click a **line number** to toggle a breakpoint. Run stops *before* that line; Run again continues.
   A breakpoint on a blank, comment or label line stops at the next instruction.
6. **Exit simulation** returns to editing with your starting values restored.

During simulation the panels show only the registers and memory the program has read or written, as zyBooks does.
Values that just changed are highlighted, and the flags (N Z C V), PC (byte address) and step count are shown.
**Show values as** switches the register and memory values between signed decimal (the zyBooks default), unsigned
decimal, hex and binary; hex also applies to the PC. Hover over any value to see all four. Starting values are
still entered in decimal, and Import/Export always uses decimal.

**Call stack** lists the procedures currently running (innermost first), where each was called from and where it
will return. Click one to find its `BL` in the editor. Below it, **Stack** shows the doublewords from SP (`X28`)
up to the top of the stack (the first value `X28` had, usually your starting value), grouped by the call that owns them and labeled with the register each `STUR`
saved there (a saved `X30` also shows the line it returns to). Reading this view never adds entries to the memory
panel. LEGv8 has no hardware call stack, so calls are inferred: `BL` starts a call and a `BR` to its return
address ends it. If `BR X30` goes anywhere else, the panel warns that `X30` was probably overwritten by a nested
`BL` without being saved. It also explains an invalid SP (for example `X28` never set) and flags popping past
the top of the stack.

**Watch** pins memory you want to follow, such as an output array, so it's shown from the first step instead of
appearing only once the program touches it. Enter an address (decimal, or hex like `0xFA0`; a multiple of 8), an
optional name and a number of doublewords (up to 64). Watches can be added at any time, are saved with your code
(but not in Import/Export, which uses zyBooks' format), and never add entries to the Memory panel. A `—` means
the doubleword hasn't been accessed yet (it reads as 0).

**Expected results** checks your program against values you expect when it ends. Enter them in the same pair
format as zyBooks' Import (registers `X0 15, X9 -1`; memory `5000 1, 5008 350`, addresses a multiple of 8).
While simulating, the Registers and Memory panels gain an **Expected** column. It shows the targets while you
step, then ✓ or ✗ once the program finishes or stops on an error, with a summary in the console (for example
"Expected values: 3 of 5 match. X2 is 6, expected 7"). Expected values the program never accessed are still
listed, marked "not accessed", and count as 0. Only listed values are checked. **Show Expected column** hides the
column and summary. Expected values are saved with your work and included in share links. This is a self-check
against the values you entered, not a copy of how zyBooks scores labs.

**Share link** (top bar) copies a link that opens your code, starting registers and memory, watches, breakpoints
and semantics mode, plus expected results, for whoever clicks it. Nothing is uploaded: everything is compressed into the part of the URL
after `#`, which browsers never send to a server. Opening a link shows a banner and leaves your own program alone
until you choose **Keep it** (replace yours with the shared one) or **Back to my program**. A link that was cut off
when pasted is reported as damaged instead of half-loading. Anyone with a link can read the code in it, so check
your course's rules before sharing graded work.

**Help** (top bar) lists every instruction the simulator accepts, grouped, with its syntax, a one-line meaning,
its number ranges and whether it sets or reads the flags. Search narrows the list, and **Insert** adds an example
line to your code. It follows the **Compatibility** setting: the few instructions that behave differently in
zyBooks-compatible and ARM-accurate mode (the flag-setting instructions, `SDIV`, `MOVZ`/`MOVK`) carry a note for
the selected mode, and **Show how the other mode differs** adds the other one. In Full LEGv8 mode the extra
instructions appear too, marked "Full LEGv8 only". Help also covers the syntax rules, registers, LEGv8 textbook
instructions that aren't available (with what to write instead, such as `CMP` → `SUBS XZR, …`) and the keyboard
shortcuts. The instruction list is built from the same tables the parser uses, and tests check that it can't drift
from what the simulator accepts.

**Examples** (top bar) loads a ready-made program with its starting values, watches and expected results. There are
twelve, in groups: *Basics* (add two numbers, sum an array), *Numbers and bits* (signed vs unsigned comparisons),
*Memory* (copy an array in reverse, bytes and endianness), *Procedures* (a simple call, recursion, and two common
bugs with their fix: forgetting to save `X30`, and a stack pointer that was never set), *Debugging* (an off-by-one
loop that the Expected column flags) and *Full LEGv8* (a textbook-style program using `CMP`, `MOV` and `SP`). The
bug examples are meant to be stepped through: for instance the `X30` one stops at a breakpoint right before the bad
return and the Call stack panel explains what went wrong. Opening an example never replaces your own program: it
shows the same banner as a shared link, and **Keep it** or **Back to my program** decides what happens next (an
example that needs a different Compatibility setting switches it and says so). They are original programs, written
for this simulator, and each one (like the starting demo) begins with a comment saying it's an example.

**Compatibility** (top bar) chooses what the simulator accepts and how it behaves:

| Choice | Instructions | Behavior | Runs in zyBooks? |
|---|---|---|---|
| **zyBooks-compatible** (default) | zyBooks' 47 | Exactly like zyBooks, quirks included | Yes |
| **ARM-accurate** | zyBooks' 47 | Real ARM where zyBooks differs | Yes, but a few results can differ |
| **Full LEGv8** | zyBooks' 47 plus the textbook extras | Real ARM | Not if you use the extras |

Full LEGv8 adds `CMP`, `CMPI` and `MOV` (shorthands that expand to `SUBS XZR, …`, `SUBIS XZR, …` and `ADD`/`ADDI`/
`MOVZ`), the register names `SP`, `FP`, `LR`, `IP0` and `IP1`, `ANDS`, `ANDIS`, `UDIV`, `SMULH` and `UMULH`, and the
textbook's larger numbers (immediates up to 4095, `MOVZ`/`MOVK` pieces up to 65535). Floating point and
`LDXR`/`STXR` aren't included. While Full LEGv8 is selected a **Not zyBooks-compatible** tag shows in the top bar,
and **Export** and **Copy** warn about lines zyBooks would reject. **Convert to zyBooks** rewrites what it can
(`CMP X1, X2` becomes `SUBS XZR, X1, X2`, `SP` becomes `X28`, and so on), keeps your lines, comments and breakpoints
where they are, lists anything that has no zyBooks equivalent, and switches to zyBooks-compatible when nothing is
left over (Ctrl+Z in the editor undoes the rewrite). In the other two modes, using one of the extras gives the usual
error plus a hint about what to write instead.

**Addresses** (the checkbox in the toolbar, on by default) puts a column of byte addresses next to the line numbers:
each instruction's address, counted from 0 in steps of 4. Comments, blank lines and labels take no space, which is why
an editor line number is usually not its address. A label line shows (dimmed) the address the label points to, since
that's where `B`, `BL` and `CBZ` jump. While you step, the address of the instruction about to run is emphasized, and
a **↩** marks the instruction `X30` currently points to, which is where a `BR X30` would return. After a `BL` it
jumps to the line after the call; if a nested `BL` overwrites `X30` you can watch the arrow move. The addresses are
decimal, or hex when **Show values as** is Hex or Binary, and they work while editing too (even before the code runs).

**Register hover:** while simulating, rest the pointer on a register in your code (`X5`, `XZR`, …) to see its
current value in decimal, unsigned, hex and binary, with your chosen format emphasized. `X28` is labeled as the
stack pointer, and `X30` shows the line it will return to. Over the `[Xn, #off]` part of a load or store it shows
the address that works out to (`= X28 (800) + 8`) and what's in memory there, or warns that the address isn't valid.
The tooltip says when the value is from ("before line 4 runs", "at the end of the program") and updates live while
the program runs or steps. Hovering never marks anything accessed, so it adds no rows to the Registers or Memory
panels. It needs a mouse pointer; there's no hover on touch screens yet.

**Keyboard:** <kbd>F5</kbd> Run/Continue · <kbd>F6</kbd> Pause · <kbd>F10</kbd> Step · <kbd>Ctrl</kbd>+<kbd>Z</kbd> Step back (while simulating) ·
<kbd>F9</kbd> toggle breakpoint · <kbd>Ctrl</kbd>+<kbd>Enter</kbd> Enter/Exit simulation.

**Import / Export** uses the zyBooks simulator's text format, so you can move a program and its starting values
between the two (zyBooks: *More options → Export / Import*, where an activity offers it). The format was built from
the zyBooks simulator's behavior but hasn't yet been tried in a live zyBooks activity:

```json
{"code":"ADD X1, X2, X3","registers":"X2 5, X3 4","memory":"4000 30, 4008 1"}
```

You can also paste the **Registers / Memory table text** copied from zyBooks (`Registers X6 6000 X7 7000 Memory 7000 50 ...`)
into the same box and press Import. Only the sections you paste are replaced.

Your code, starting values, breakpoints, speed and mode are saved in this browser only.

## Language

- **Instructions (47):** ADD ADDS ADDI ADDIS AND ANDI B B.EQ B.NE B.HS B.LO B.MI B.PL B.VS B.VC B.HI B.LS
  B.GE B.LT B.GT B.LE BL BR CBZ CBNZ EOR EORI LDUR LDURB LDURH LDURSW LSL LSR MOVK MOVZ MUL ORR ORRI SDIV
  STUR STURB STURH STURW SUB SUBI SUBIS SUBS
- **Registers:** `X0`–`X30`, `XZR`. Uppercase only; there are no `SP`/`LR` aliases. `BL` writes `X30`.
- **Syntax:**
  - `OP Xd, Xn, Xm`
  - `OP Xd, Xn, #imm` (also LSL/LSR)
  - `OP Xt, [Xn, #off]` (the offset is required)
  - `OP label`
  - `CBZ Xt, label`
  - `BR Xn`
  - `MOVZ Xd, imm, LSL 0|16|32|48` (no `#`)
- **Ranges:** I-format immediates and shift amounts −1024…1023; load/store offsets −256…255; MOVZ/MOVK −32768…32767.
- **Comments:** `//` to the end of the line. Labels end in `:` and may share a line with an instruction.
- **Memory:** byte-addressed and little-endian, from 0 to 2^62−1, with no alignment checks. Values are shown as signed decimal doublewords.
- **BL/BR:** instructions occupy 4 bytes from address 0, so `BL` on instruction *i* sets `X30 = (i + 1) × 4`.

## zyBooks compatibility

The default **zyBooks-compatible** mode reproduces these behaviors of the zyBooks simulator, each confirmed against it
(details in [docs/COMPATIBILITY.md](docs/COMPATIBILITY.md)).
**ARM-accurate** mode (Compatibility menu) gives real hardware results instead.

| Behavior | zyBooks-compatible | ARM-accurate |
|---|---|---|
| `ADDS`/`SUBS`/`ADDIS`/`SUBIS` flags | Computed *after* Rd is written, from the re-read sources (e.g. `SUBS X0, X0, X1` uses the new X0) | From the original operands |
| `SUBIS` carry | Signed-style comparison against the immediate | Unsigned borrow |
| `SDIV` | Ignores bits 32–39 of both operands (−7 / 2 = −547608330243) | Correct signed division |
| `MOVK`/`MOVZ` with a negative immediate | Sign-extended before shifting | Low 16 bits only |

Behaviors shared by both modes:
- Reading memory or a register makes it appear in the panel.
- Writes to `XZR` are ignored.
- Shift amounts use only their low 6 bits.
- Out-of-range addresses report `Invalid address: <unsigned value>`.
- Runtime errors read `Error: <instruction>. <message>`.

Two deliberate interface differences:
- After a runtime error, the registers and memory stay visible (zyBooks resets them).
- The interface has no step limit. Run continues until you press Pause. `runProgram()` accepts a `maxSteps` option.

## For developers

You don't need any of this to use the simulator. It's for running or changing the code on your own computer.

### Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Typecheck and build static files into `dist/`, which can be hosted on any static web host |
| `npm run preview` | Serve the built `dist/` locally (it needs a web server; opening the file directly won't run) |
| `npm test` | Unit and conformance tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright; first run `npx playwright install chromium`) |
| `npm run typecheck` | TypeScript only |

### Project layout

```
src/core/   parser, instruction table, execution, machine state, import/export (no DOM)
src/ui/     editor (CodeMirror 6), register/memory panels, app controller
tests/unit/     per-feature tests
tests/golden/   conformance cases recorded from the zyBooks simulator
tests/e2e/      Playwright interface tests
docs/COMPATIBILITY.md   the zyBooks behaviors this simulator reproduces
```

#### Conformance tests

Each JSON file in `tests/golden/` holds programs and the results the zyBooks simulator produced for them. The
test runner replays every case. To add one, run a program in zyBooks, record the registers, memory or error it
shows, and add a case:

```json
{ "name": "my-case", "source": "ADDI X1, XZR, #5",
  "initial": { "registers": {}, "memory": {} },
  "expected": { "registers": { "X1": "5", "XZR": "0" }, "memory": {}, "error": null } }
```

Cases can use `"sourceFile"` instead of `"source"`. Cases whose source file is missing are skipped. Files named
`*.local.*` (for example `my-lab.local.json` and `my-lab.local.s`) are gitignored, so you can keep conformance
cases built from graded coursework on your own machine without publishing them.

### Deploying

`npm run build` produces a static site in `dist/` that any static host can serve. The included workflow
[.github/workflows/deploy.yml](.github/workflows/deploy.yml) runs the tests, builds, and publishes to GitHub Pages
on every push to `main`. To turn it on, set **Settings → Pages → Source** to **GitHub Actions** in the repository.

## License

[MIT](LICENSE). zyBooks is a trademark of its owner and is named here only to describe compatibility.
