// Balanced brackets checker.
// Reads the single <id>.in file from the input directory and writes
// <id>.out with one "true"/"false" line per input line.
// A line ends at LF (byte 10) and nowhere else, so the scan is done
// on raw bytes: every other byte, including the bytes of multi-byte
// UTF-8 characters, BOM and NUL, is simply not a bracket byte.
import * as fs from "node:fs";
import * as path from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const inName = fs.readdirSync(inputDir).find((name) => name.endsWith(".in"));
const id = inName.slice(0, -3);
const data = fs.readFileSync(path.join(inputDir, inName));

// Byte action table: an opener maps to its closing byte (( -> ),
// [ -> ], { -> }), a closer maps to its own negation, everything
// else maps to 0 and is ignored entirely.
const action = new Int16Array(256);
action[40] = 41;
action[91] = 93;
action[123] = 125;
action[41] = -41;
action[93] = -93;
action[125] = -125;

// One answer per LF; size the output buffer exactly up front
// (6 bytes covers "false\n", the longer answer) instead of
// joining half a million small strings at the end.
let lines = 0;
for (let i = 0; i < data.length; i++) if (data[i] === 10) lines++;
const out = Buffer.alloc(lines * 6);
let outPos = 0;

// Closing bytes still owed, innermost last. A line holds at most
// 40,000 brackets, so this never needs to grow within the limits;
// the grow branch is only a guard, keeping the scan iterative and
// safe at any nesting depth.
let stack = new Uint8Array(40000);
let depth = 0;
let ok = true; // current line has not failed yet

for (let i = 0; i < data.length; i++) {
  const b = data[i];
  if (b === 10) {
    // LF: the line is balanced iff it never failed and nothing is open.
    if (ok && depth === 0) {
      out[outPos++] = 116; // t
      out[outPos++] = 114; // r
      out[outPos++] = 117; // u
      out[outPos++] = 101; // e
    } else {
      out[outPos++] = 102; // f
      out[outPos++] = 97; // a
      out[outPos++] = 108; // l
      out[outPos++] = 115; // s
      out[outPos++] = 101; // e
    }
    out[outPos++] = 10;
    depth = 0;
    ok = true;
  } else if (!ok) {
    // Line already failed; only the next LF matters now.
    continue;
  } else {
    const a = action[b];
    if (a > 0) {
      if (depth === stack.length) {
        const bigger = new Uint8Array(stack.length * 2);
        bigger.set(stack);
        stack = bigger;
      }
      stack[depth++] = a;
    } else if (a < 0) {
      if (depth === 0 || stack[--depth] !== b) ok = false;
    }
  }
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, id + ".out"), out.subarray(0, outPos));
