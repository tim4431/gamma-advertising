"""The Rabi dynamics of one atom and of a pair under the Rydberg blockade, solved exactly.

One atom is a two-level system |g>, |r> driven at Omega; the pair is |gg>, |gr>, |rg>, |rr>, each atom driven at Omega
and |rr> shifted by the interaction V. The Schroedinger equation is solved in the Hamiltonian's eigenbasis; a
dephasing time tau damps the oscillations toward their long-time mean, and the readout's contrast is amp.
Frequencies are f = omega/2pi in MHz, times in microseconds.
"""
import numpy as np

OMEGA, TAU, AMP = 1.21, 3.0, 0.95


def rabi(t, omega=OMEGA, V=None, tau=TAU, amp=AMP):
    """P(one atom in |r>): of one atom (V None), or of exactly one atom of the pair (V the interaction, MHz)."""
    t = np.asarray(t, float)
    half = 2 * np.pi * omega / 2                       # Omega/2, rad/us
    drive = np.array([[0.0, half], [half, 0.0]])
    if V is None:
        h, proj = drive, np.diag([0.0, 1.0])
    else:
        h = np.kron(drive, np.eye(2)) + np.kron(np.eye(2), drive)
        h[3, 3] += 2 * np.pi * V                       # |rr> shifted by V
        proj = np.diag([0.0, 1.0, 1.0, 0.0])           # |gr> + |rg>: exactly one excited
    psi0 = np.zeros(len(h))
    psi0[0] = 1.0
    e, v = np.linalg.eigh(h)
    c = v.T @ psi0
    psi = (v * c) @ np.exp(-1j * np.outer(e, t))       # sum_k c_k |k> exp(-i e_k t)
    p = np.einsum("it,ij,jt->t", psi.conj(), proj, psi).real
    mean = np.sum(c ** 2 * np.einsum("ik,ij,jk->k", v, proj, v))
    return amp * (mean + (p - mean) * np.exp(-t / tau))


def rabi_one(t):
    return rabi(t)


def rabi_pair(t, V=210.0):
    return rabi(t, V=V)


if __name__ == "__main__":
    t = np.linspace(0, 2, 5)
    print("one atom:", np.round(rabi_one(t), 3))
    print("pair:    ", np.round(rabi_pair(t), 3))
