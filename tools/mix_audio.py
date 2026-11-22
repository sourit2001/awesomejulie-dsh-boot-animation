#!/usr/bin/env python3
"""Mix the voice track with Mixkit SFX at the login cue times (for the MP4).
usage: python3 tools/mix_audio.py voice.wav sfx_dir out.wav
sfx_dir holds <id>.mp3 downloaded from Mixkit (see SKILL.md). Times are absolute seconds
in the rendered video (PRE=1.06 s of gate before the login starts).
"""
import subprocess, sys
voice, sfx, out = sys.argv[1:4]
S = .55  # sfx master, same as MIX.sfx in the page
EV = [(900, .80, 1), (890, 1.41, .9), (2855, 2.56, .7), (3118, 3.56, .6), (2857, 4.06, .8), (3118, 4.36, .6),
      (2857, 4.71, .8), (2857, 5.36, .8), (2852, 5.91, .7), (2853, 6.86, 1), (2850, 7.11, .9), (3116, 7.41, 1),
      (3114, 8.36, .9), (169, 10.01, .55)]
cmd = ['ffmpeg', '-loglevel', 'error', '-y', '-i', voice]
for i, _, _ in EV: cmd += ['-i', f'{sfx}/{i}.mp3']
fl, lab = [], ['[0:a]']
for n, (i, t, v) in enumerate(EV, 1):
    ms = int(t * 1000)
    fl.append(f'[{n}:a]aresample=48000,aformat=channel_layouts=stereo,volume={v*S:.3f},adelay={ms}|{ms}[s{n}]'); lab.append(f'[s{n}]')
fl.append(''.join(lab) + f'amix=inputs={len(lab)}:normalize=0:duration=first[m]')
subprocess.run(cmd + ['-filter_complex', ';'.join(fl), '-map', '[m]', out], check=True); print('wrote', out)
