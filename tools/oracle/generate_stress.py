#!/usr/bin/env python3
"""Generate a large seeded oracle set from py-enigma for the stress test.

    python tools/oracle/generate_stress.py [count] [output]

Defaults to 1200 configs written to src/enigma/__fixtures__/oracle-stress.json
(git-ignored). The stress test skips silently when the file is absent.
"""
import json
import random
import string
import sys

from enigma.machine import EnigmaMachine

ROTORS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
rng = random.Random(19430707)
count = int(sys.argv[1]) if len(sys.argv) > 1 else 1200
out_path = sys.argv[2] if len(sys.argv) > 2 else "src/enigma/__fixtures__/oracle-stress.json"


def letters(n):
    return "".join(rng.choice(string.ascii_uppercase) for _ in range(n))


def make(i):
    kind = "M3" if i % 2 == 0 else "M4"
    rotors = rng.sample(ROTORS, 3)
    rings = [rng.randrange(26) for _ in range(3)]
    positions = [rng.randrange(26) for _ in range(3)]
    # Bias some configs onto notches so double-stepping gets exercised.
    if i % 5 == 0:
        positions = [rng.randrange(26), rng.choice([4, 12, 25]), rng.choice([21, 25, 12])]

    # py-enigma accepts at most 10 pairs.
    pairs = rng.choice([0, 2, 5, 8, 10])
    alphabet = list(string.ascii_uppercase)
    rng.shuffle(alphabet)
    plugboard = " ".join(
        f"{alphabet[2 * j]}{alphabet[2 * j + 1]}" for j in range(pairs)
    )

    plaintext = letters(rng.randint(40, 80))
    py_rotors = list(rotors)
    py_rings = list(rings)
    py_positions = "".join(chr(65 + p) for p in positions)
    reflector = rng.choice(["B", "C"])
    greek = None
    greek_ring = 0
    greek_pos = 0

    if kind == "M4":
        greek = rng.choice(["Beta", "Gamma"])
        greek_ring = rng.randrange(26)
        greek_pos = rng.randrange(26)
        reflector = rng.choice(["B-Thin", "C-Thin"])
        py_rotors = [greek, *rotors]
        py_rings = [greek_ring, *rings]
        py_positions = chr(65 + greek_pos) + py_positions

    machine = EnigmaMachine.from_key_sheet(
        rotors=" ".join(py_rotors),
        ring_settings=py_rings,
        reflector=reflector,
        plugboard_settings=plugboard or None,
    )
    machine.set_display(py_positions)
    ciphertext = machine.process_text(plaintext, replace_char=None)
    final_display = machine.get_display()

    return {
        "name": f"stress-{i:04d}",
        "kind": kind,
        "rotors": rotors,
        "rings": rings,
        "positions": positions,
        "reflector": reflector.replace("-Thin", "-thin"),
        "plugboard": plugboard,
        "greek": greek,
        "greekRing": greek_ring,
        "greekPosition": greek_pos,
        "plaintext": plaintext,
        "ciphertext": ciphertext,
        "finalDisplay": final_display,
    }


vectors = [make(i) for i in range(count)]
with open(out_path, "w", encoding="utf-8") as fh:
    json.dump(vectors, fh, ensure_ascii=False, separators=(",", ":"))
print(f"wrote {len(vectors)} vectors to {out_path}")
