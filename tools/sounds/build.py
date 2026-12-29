"""Cuts the game's sounds out of the original recordings.

    python3 build.py SOURCES_DIR ../../assets/sounds

SOURCES_DIR holds the originals under the names in the table below (download
them from the links in assets/sounds/CREDITS.md). Needs ffmpeg, numpy and scipy.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 44100

# source: (high-pass Hz, level, denoise, [(start, end, fade in, fade out), ...])
# `level` is the loudness of the loudest tenth of a second.
TAKES = {
    'redwing': (1400, .16, 0, [(.55, 3.3, .04, .3), (15.2, 17.2, .15, .25), (50.7, 52.9, .05, .3), (68.3, 71.0, .05, .3)]),
    'chaffinch': (1500, .16, 0, [(13.0, 15.6, .05, .25), (31.7, 34.3, .05, .25), (44.2, 46.6, .05, .25), (69.5, 72.0, .05, .25)]),
    'greattit': (1800, .15, 0, [(.6, 3.5, .04, .3), (26.6, 30.1, .04, .3), (46.3, 49.9, .04, .3), (56.4, 61.2, .04, .15)]),
    'blackbird': (900, .16, 0, [(4.7, 7.2, .05, .5), (11.95, 13.9, .1, .4), (25.95, 27.9, .08, .5), (29.65, 32.0, .1, .5), (37.65, 39.8, .08, .3), (63.0, 65.4, .06, .5)]),
    'robin': (1500, .15, 0, [(.3, 3.1, .05, .3), (15.1, 18.1, .05, .3), (32.5, 35.2, .05, .3), (45.4, 50.2, .05, .3), (70.9, 74.6, .05, .3)]),
    'lark': (1800, .13, 1, [(9.6, 17.9, .8, 1.2), (44.3, 52.8, .8, 1.2)]),
    'gull': (450, .16, 0, [(8.25, 12.7, .05, .25), (13.4, 14.4, .08, .25), (14.4, 18.7, .05, .3)]),
    'oyster': (1900, .13, 1, [(2.8, 8.65, .15, .4), (9.35, 12.1, .15, .5)]),
    'sheepbell': (450, .15, 0, [(.2, 1.75, .01, .5), (24.35, 26.2, .01, .5), (38.0, 39.7, .01, .5)]),
    'baaA': (180, .16, 0, [(0, 9, .03, .12)]),
    'baaB': (180, .16, 0, [(0, 9, .03, .12)]),
    'baaC': (180, .16, 0, [(0, 9, .03, .12)]),
}
# played on their own or as loops (audio.js cross-fades a loop into itself)
SINGLES = {
    'lap': (90, .12, 0, (18, 32, .02, .02)),
    'falls': (80, .12, 0, (0, 99, .02, .02)),
    'cricketA': (1500, .16, 0, (0, 99, .02, .02)),
    'cricketB': (1500, .16, 0, (0, 99, .02, .02)),
    'bee': (110, .12, 0, (0, 99, 1.2, 1.4)),
    'bikebell': (400, .2, 0, (0, 99, .002, .25)),
}


def load(path, denoise):
    cmd = ['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR)]
    if denoise:
        cmd += ['-af', 'highpass=f=1200,afftdn=nr=24:nf=-34:tn=1']
    raw = subprocess.run(cmd + ['-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, 'f4').astype(float)


def cut(x, hp, level, take):
    start, end, fade_in, fade_out = take
    x = sosfiltfilt(butter(3, hp, 'hp', fs=SR, output='sos'), x)[int(start * SR):int(end * SR)].copy()
    a, b = int(fade_in * SR), int(fade_out * SR)
    x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    w = SR // 10
    loud = max(np.sqrt(np.mean(x[i:i + w] ** 2)) for i in range(0, max(1, len(x) - w), w // 4))
    return x * min(level / loud, .85 / np.abs(x).max())


def save(x, path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-c:a', 'libmp3lame', '-b:a', '72k', '-map_metadata', '-1', str(path)],
                   input=x.astype('f4').tobytes(), check=True)


def main(src, out):
    src, out = Path(src), Path(out)
    out.mkdir(parents=True, exist_ok=True)
    count = {}
    for name, (hp, level, denoise, takes) in TAKES.items():
        x = load(src / f'{name}.mp3', denoise)
        key = name.rstrip('ABC')
        for take in takes:
            n = count[key] = count.get(key, -1) + 1
            save(cut(x, hp, level, take), out / f'{key}{n}.mp3')
    for name, (hp, level, denoise, take) in SINGLES.items():
        save(cut(load(src / f'{name}.mp3', denoise), hp, level, take), out / f'{name}.mp3')
    print({k: n + 1 for k, n in count.items()})


if __name__ == '__main__':
    main(*sys.argv[1:3])
