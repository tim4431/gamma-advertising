"""data/rabi.csv: the measured Rabi oscillations (simulated for the film: damped oscillations at Omega and sqrt(2) Omega,
200 shots a point, binomial noise). Run once; the CSV is the project's data."""
import csv
import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
random.seed(7)
OMEGA, TAU, AMP, SHOTS = 2 * math.pi * 1.21, 3.0, 0.95, 200


def shot(p):
    k = sum(random.random() < p for _ in range(SHOTS))
    q = k / SHOTS
    return q, math.sqrt(max(q * (1 - q), 1 / SHOTS) / SHOTS)


with open(ROOT / "data" / "rabi.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["t_us", "p_one", "p_one_err", "p_pair", "p_pair_err", "p_both"])
    for i in range(41):
        t = i * 0.05
        one = AMP / 2 * (1 - math.cos(OMEGA * t) * math.exp(-t / TAU))
        pair = AMP / 2 * (1 - math.cos(math.sqrt(2) * OMEGA * t) * math.exp(-t / TAU))
        both = 0.02 + 0.015 * (1 - math.exp(-t / TAU))
        (a, ea), (b, eb), (c, _) = shot(one), shot(pair), shot(both)
        w.writerow([f"{t:.2f}", f"{a:.3f}", f"{ea:.3f}", f"{b:.3f}", f"{eb:.3f}", f"{c:.3f}"])
