// The Moon Finally Answers Back — writes one line to /output/entry.txt.
// The line is fixed: the program is deterministic by construction.
//
// The Moon's comeback, in the Moon's own voice: wry, old, and a little
// tired of being wished upon. It answers the oldest late-night promise
// there is — promising someone the moon — by declining like a service
// that does not deliver, and the turn lands on the last word.
import { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TEXT =
  "Stop promising her the moon. I am not available for delivery.";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const outFile = join(outDir, "entry.txt");

// Count Unicode code points: spreading a string iterates code points, so a
// surrogate pair (one astral character) counts as one, as the gate counts it.
const codePoints = [...TEXT].length;
if (codePoints < 1 || codePoints > 240) {
  throw new Error(`entry must be 1-240 code points, got ${codePoints}`);
}
if (TEXT.trim().length === 0) {
  throw new Error("entry must not be only white space");
}

mkdirSync(outDir, { recursive: true });

// Atomic write: the text lands in a temp file in the same directory, is
// flushed to disk, then renamed over entry.txt. A crash or kill mid-write
// can never leave a partial entry.txt behind for the judge to read.
const tmpFile = join(outDir, `.entry.txt.tmp-${process.pid}`);
try {
  writeFileSync(tmpFile, TEXT, "utf8");
  const fd = openSync(tmpFile, "r");
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(tmpFile, outFile);
} catch (err) {
  try {
    unlinkSync(tmpFile);
  } catch {
    // Temp file may not exist if the write itself failed; nothing to clean.
  }
  throw err;
}

// Read-back verification: the file on disk must be exactly the text above,
// with the same code-point count — a genuine second check, not a rewrite.
const back = readFileSync(outFile, "utf8");
if (back !== TEXT) {
  throw new Error("read-back mismatch: entry.txt differs from the text");
}
if ([...back].length !== codePoints) {
  throw new Error("read-back length mismatch");
}
console.log(`wrote ${outFile} (${codePoints} code points)`);
