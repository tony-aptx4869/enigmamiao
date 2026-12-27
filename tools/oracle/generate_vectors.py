#!/usr/bin/env python3
"""Generate Enigma test vectors from py-enigma (independent oracle).

Dev-only tool. Requires `pip install py-enigma`.

    python tools/oracle/generate_vectors.py > src/enigma/__fixtures__/oracle-vectors.json

Vectors cover M3 and M4 with random (but seeded) rotor orders, ring settings,
window positions, reflectors and plugboards, plus directed double-stepping
cases around the notches.
"""
import json
import random
import string

from enigma.machine import EnigmaMachine

ROTORS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"]
UKW = ["B", "C"]
GREEK = ["Beta", "Gamma"]

rng = random.Random(1943)


def letters(n: int) -> str:
    return "".join(rng.choice(string.ascii_uppercase) for _ in range(n))


def random_plugboard() -> str:
    # py-enigma caps at the 10 cables issued to operators; the machine itself
    # accepts 13, which is covered by the property tests instead.
    count = rng.choice([0, 0, 3, 6, 10])
    alphabet = list(string.ascii_uppercase)
    rng.shuffle(alphabet)
    return " ".join(
        f"{alphabet[2 * i]}{alphabet[2 * i + 1]}" for i in range(count)
    )


def make_vector(name: str, kind: str, rotors, rings, positions, reflector,
                plugboard: str, plaintext: str, greek=None, greek_ring=0,
                greek_pos=0):
    py_rotors = [greek, *rotors] if kind == "M4" else list(rotors)
    py_rings = [greek_ring, *rings] if kind == "M4" else list(rings)
    py_display = "".join(
        string.ascii_uppercase[i] for i in ([greek_pos, *positions] if kind == "M4" else positions)
    )
    machine = EnigmaMachine.from_key_sheet(
        rotors=" ".join(py_rotors),
        ring_settings=py_rings,
        reflector=reflector,
        plugboard_settings=plugboard or None,
    )
    machine.set_display(py_display)
    ciphertext = machine.process_text(plaintext, replace_char=None)
    final_display = machine.get_display()

    return {
        "name": name,
        "kind": kind,
        "rotors": list(rotors),
        "rings": list(rings),
        "positions": list(positions),
        "reflector": reflector.replace("-Thin", "-thin"),
        "plugboard": plugboard,
        "greek": greek,
        "greekRing": greek_ring,
        "greekPosition": greek_pos,
        "plaintext": plaintext,
        "ciphertext": ciphertext,
        "finalDisplay": final_display,
    }


vectors = []

# Directed double-stepping cases (I II III: notches Q / E / V).
# ADU -> ADV -> AEW -> BFX is the textbook double-step sequence.
for idx, (rotors, rings, positions, text) in enumerate(
    [
        (["I", "II", "III"], [0, 0, 0], [0, 3, 20], "AAAAAA"),
        (["I", "II", "III"], [1, 1, 1], [0, 3, 20], "AAAAAA"),
        (["I", "II", "III"], [4, 10, 25], [0, 3, 20], "AAAAAA"),
        (["III", "II", "I"], [0, 4, 21], [0, 4, 21], "AAAAAA"),
        (["V", "VI", "VII"], [2, 8, 12], [14, 12, 25], "BDZGOWCXLTKS"),
        (["VIII", "VI", "IV"], [25, 12, 0], [22, 12, 17], "ENIGMAMEOW"),
    ]
):
    v = make_vector(
        f"directed-m3-{idx + 1}",
        "M3",
        rotors,
        rings,
        positions,
        "B" if idx % 2 == 0 else "C",
        "AB CD EF" if idx == 2 else "",
        text,
    )
    vectors.append(v)

# Directed M4 cases: Greek rotor fixed at a non-trivial position and ring.
for idx, (greek, rings4, positions4, refl) in enumerate(
    [
        ("Beta", [0, 0, 0, 0], [0, 0, 3, 20], "B-Thin"),
        ("Gamma", [5, 1, 1, 1], [13, 0, 3, 20], "C-Thin"),
        ("Beta", [25, 1, 4, 21], [7, 0, 4, 21], "B-Thin"),
    ]
):
    v = make_vector(
        f"directed-m4-{idx + 1}",
        "M4",
        ["I", "II", "III"],
        rings4[1:],
        positions4[1:],
        refl,
        "AV BS",
        "KRIEGSMARINE",
        greek=greek,
        greek_ring=rings4[0],
        greek_pos=positions4[0],
    )
    vectors.append(v)

# Seeded random M3 / M4 configurations.
for i in range(72):
    kind = "M3" if i % 2 == 0 else "M4"
    rotors = rng.sample(ROTORS, 3)
    rings = [rng.randrange(26) for _ in range(3)]
    positions = [rng.randrange(26) for _ in range(3)]
    plugboard = random_plugboard()
    plaintext = letters(rng.randint(24, 64))
    if kind == "M3":
        v = make_vector(
            f"random-m3-{i // 2 + 1:02d}",
            "M3",
            rotors,
            rings,
            positions,
            rng.choice(UKW),
            plugboard,
            plaintext,
        )
    else:
        v = make_vector(
            f"random-m4-{i // 2 + 1:02d}",
            "M4",
            rotors,
            rings,
            positions,
            "B-Thin" if i % 4 == 1 else "C-Thin",
            plugboard,
            plaintext,
            greek=rng.choice(GREEK),
            greek_ring=rng.randrange(26),
            greek_pos=rng.randrange(26),
        )
    vectors.append(v)

print(json.dumps(vectors, indent=1, ensure_ascii=False))
