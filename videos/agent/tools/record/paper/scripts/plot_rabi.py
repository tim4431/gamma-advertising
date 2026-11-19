"""Figure 2: Rabi oscillations of one atom and of the pair, from data/rabi.csv."""
import csv
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parent.parent
rows = list(csv.DictReader(open(ROOT / "data" / "rabi.csv")))
t = [float(r["t_us"]) for r in rows]
one, one_err = [float(r["p_one"]) for r in rows], [float(r["p_one_err"]) for r in rows]
pair, pair_err = [float(r["p_pair"]) for r in rows], [float(r["p_pair_err"]) for r in rows]

plt.rcParams.update({"font.family": "serif", "mathtext.fontset": "cm", "font.size": 12})
fig, ax = plt.subplots(figsize=(6.4, 3.4), dpi=300)
ax.errorbar(t, one, one_err, fmt="o", ms=4, capsize=2, label="one atom")
ax.errorbar(t, pair, pair_err, fmt="s", ms=4, capsize=2, label="pair, one excitation")
ax.set_xlabel(r"pulse length $t$ ($\mu$s)")
ax.set_ylabel("Rydberg probability")
ax.set_xlim(0, 2.0)
ax.set_ylim(-0.03, 1.05)
ax.legend(frameon=False, loc="upper right")
fig.tight_layout()
fig.savefig(ROOT / "figures" / "rabi.png")
