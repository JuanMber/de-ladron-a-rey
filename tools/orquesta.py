"""Recorta las notas de orquesta que toca la música.

    git clone --filter=blob:none https://github.com/sgossner/vsco-2-ce RUTA
    python3 -I tools/orquesta.py RUTA

Deja en src/audio/orquesta un MP3 por nota, `instrumento-NOTA.mp3` (NOTA en MIDI), y los golpes sin nota.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'src/audio/orquesta'
SR = 32000
STRINGS, BRASS, PERC = 'Strings/', 'Brass/', 'Percussion/'
OLD = 'VSCO 1 Percussion/drums/'
CELLO, VIOLIN = STRINGS + 'Cello Section/', STRINGS + 'Violin Section/'

# instrumento: (segundos, {nota MIDI: grabación}). El paquete cuenta las octavas una por debajo, menos en el arpa.
NOTES = {
    'cello': (3.4, {m: f'{CELLO}susvib/susvib_{n}_v3_1.wav' for m, n in {36: 'C1', 43: 'G1', 50: 'D2', 57: 'A2', 64: 'E3'}.items()}),
    'arco': (0.75, {m: f'{CELLO}spic/spic_{n}_v2_RR1.wav' for m, n in {36: 'C1', 40: 'E1', 43: 'G1', 47: 'B1', 50: 'D2', 53: 'F2', 57: 'A2'}.items()}),
    'violin': (3.4, {m: f'{VIOLIN}susVib/VlnEns_susVib_{n}_v2.wav' for m, n in {55: 'G2', 62: 'D3', 69: 'A3', 76: 'E4'}.items()}),
    'tremolo': (3.4, {**{m: f'{CELLO}trem/trem_{n}_v2_1.wav' for m, n in {36: 'C1', 43: 'G1', 50: 'D2'}.items()},
                      **{m: f'{VIOLIN}Trem/VlnEns_Trem_{n}_v2.wav' for m, n in {57: 'A2', 62: 'D3', 69: 'A3', 76: 'E4'}.items()}}),
    'trompa': (3.4, {m: f'{BRASS}F Horn/sus/MOHorn_sus_{n}_1.wav' for m, n in {46: 'A#1_v3', 50: 'D2_v3', 53: 'F2_v3', 57: 'A2_v3', 60: 'C3_v3', 74: 'D4_v1'}.items()}),
    'trombon': (3.0, {m: f'{BRASS}Tenor Trombone/sus/tenortbn_sus_{n}_v3_1.wav' for m, n in {41: 'F1', 46: 'A#1', 50: 'D2', 53: 'F2', 60: 'C3'}.items()}),
    'golpe': (0.6, {m: f'{BRASS}Tenor Trombone/stac/tenortbn_stac_{n}_v4_rr1.wav' for m, n in {34: 'A#0', 41: 'F1', 46: 'A#1', 53: 'F2', 58: 'A#2'}.items()}),
    'trompeta': (3.0, {m: f'{BRASS}Trumpet/susvib/Sum_SHTrumpet_susvib_{n}_v2_rr1.wav' for m, n in {57: 'A2', 63: 'D#3', 67: 'G3', 70: 'A#3', 74: 'D4', 77: 'F4'}.items()}),
    'oboe': (3.0, {m: f'Woodwinds/Oboe/Vib/Oboe_Vib_{n}_v3_Main.wav' for m, n in {58: 'A#2', 62: 'D3', 65: 'F3', 70: 'A#3', 74: 'D4', 77: 'F4'}.items()}),
    'arpa': (2.4, {m: f'{STRINGS}Harp/KSHarp_{n}_mf.wav' for m, n in {38: 'D2', 45: 'A2', 52: 'E3', 59: 'B3', 65: 'F4', 69: 'A4'}.items()}),
}
# golpe: (segundos, grabación)
HITS = {
    'bombo': (1.6, OLD + 'bass/bdrum_fff_1.wav'), 'timbal': (1.6, PERC + 'Timpani/Timpani3_Hit_v4_rr1_Sum.wav'),
    'redoble': (3.0, PERC + 'Timpani/Rolls/Timpani3_Roll_v5_rr1_Sum.wav'), 'gong': (5.0, PERC + 'gongHit_f.wav'),
    'plato': (2.6, PERC + 'cymbal-crash1_ff_rr1.wav'), 'yunque': (0.7, PERC + 'Anvil_Hit1_v3_Sum.wav'),
    'pandereta': (0.4, PERC + 'Tamb1-Hit_v2_rr1_Sum.wav'), 'cascabel': (0.6, PERC + 'Sleighbells_Hit_v1_rr1_Mid.wav'),
    'dum': (0.7, OLD + 'other/ethnic/congo/open/ethnicLowOpen_hit_f_1.wav'), 'tek': (0.45, OLD + 'other/ethnic/congo/open/ethnicHighOpen_hit_f_1.wav'),
    'tambor': (0.8, OLD + 'other/ethnic/giant/mallet/EthnicLargeMallet_hit_ff_1.wav'), 'mano': (0.6, OLD + 'other/ethnic/giant/hand/EthnicLargeHand_hit_ff_1.wav'),
    'caja': (0.5, OLD + 'tenor/tenor_higher/tenorH_ff_1.wav'),
}


def load(path: str) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(SRC / path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def save(name: str, x: np.ndarray, rate: int) -> int:
    path = OUT / f'{name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{rate}k', '-map_metadata', '-1', str(path)], input=x.astype(np.float32).tobytes(), check=True)
    return path.stat().st_size


def cut(x: np.ndarray, secs: float, fade: float) -> np.ndarray:
    """Desde que empieza a sonar, con el final apagado."""
    on = max(0, int(np.argmax(np.abs(x) > 0.05 * np.abs(x).max())) - int(0.004 * SR))
    x = x[on:on + int(secs * SR)]
    n = min(len(x), int(fade * SR))
    x[len(x) - n:] *= np.linspace(1, 0, n) ** 1.5
    return x


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    size = 0
    for who, (secs, notes) in NOTES.items():
        for midi, path in notes.items():
            x = cut(load(path), secs, 0.25 if secs < 1 else 0.6)
            # Todas las notas a la misma altura; el equilibrio lo pone la partitura.
            loud = np.sqrt(np.mean(x[:int(min(secs * 0.4, 1.2) * SR)] ** 2))
            size += save(f'{who}-{midi}', x * min(0.11 / loud, 0.95 / np.abs(x).max()), 48)
    for name, (secs, path) in HITS.items():
        x = cut(load(path), secs, secs * 0.4)
        size += save(name, x * 0.9 / np.abs(x).max(), 56)
    print(f'{len(list(OUT.glob("*.mp3")))} archivos, {size / 1024:.0f} KB')


main()
