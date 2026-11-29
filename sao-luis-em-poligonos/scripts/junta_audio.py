#!/usr/bin/env python3
"""Junta uma narração ao vídeo sem áudio, sem reencodar o vídeo (-c:v copy).

Uso:  python3 scripts/junta_audio.py <slug> <audio.(wav|mp3|m4a)> [--saida caminho.mp4]

- Áudio mais curto que o vídeo: completa com silêncio no final.
- Áudio mais longo: estende o último quadro (um clipe curto codificado com as mesmas
  configurações, anexado com concat -c copy) para o vídeo acabar junto com a voz.
"""
import argparse, json, subprocess, sys, tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
FOLGA_FINAL = 0.4          # segundos de respiro depois da última palavra
ENC_VIDEO = ['-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-level', '4.1',
             '-pix_fmt', 'yuv420p', '-r', '30', '-g', '60', '-keyint_min', '60', '-sc_threshold', '0', '-bf', '2',
             '-video_track_timescale', '30000']


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(f"ffmpeg/ffprobe falhou: {' '.join(map(str, cmd))}\n{r.stderr}")
    return r.stdout


def duracao(arq):
    return float(json.loads(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', str(arq)]))['format']['duration'])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('slug'); ap.add_argument('audio'); ap.add_argument('--saida')
    a = ap.parse_args()
    base = RAIZ / 'videos' / a.slug / 'saida'
    video = base / f'{a.slug}_sem-audio.mp4'
    if not video.exists():
        sys.exit(f'Não achei {video}. Rode antes: node scripts/render.mjs {a.slug}')
    saida = Path(a.saida) if a.saida else base / f'{a.slug}_final.mp4'
    dv, da = duracao(video), duracao(a.audio)
    alvo = da + FOLGA_FINAL
    print(f'vídeo {dv:.2f}s · áudio {da:.2f}s')
    tmp = Path(tempfile.mkdtemp(prefix='junta_'))
    parcial = saida.with_suffix('.tmp.mp4')

    if alvo <= dv:
        # áudio cabe: o vídeo fica como está e o áudio é completado com silêncio
        print(f'áudio cabe no vídeo; silêncio de {dv - da:.2f}s no final')
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(video), '-i', a.audio, '-map', '0:v', '-map', '1:a',
             '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'apad', '-t', f'{dv:.5f}', '-movflags', '+faststart', '-f', 'mp4', str(parcial)])
    else:
        extra = alvo - dv
        print(f'áudio passa do vídeo; estendendo o último quadro por {extra:.2f}s')
        solo = tmp / 'video.mp4'; ultimo = tmp / 'ultimo.png'; seguro = tmp / 'extra.mp4'; lista = tmp / 'lista.txt'; junto = tmp / 'junto.mp4'
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(video), '-an', '-c:v', 'copy', str(solo)])
        run(['ffmpeg', '-y', '-loglevel', 'error', '-sseof', '-0.3', '-i', str(video), '-update', '1', '-frames:v', '1', str(ultimo)])
        run(['ffmpeg', '-y', '-loglevel', 'error', '-loop', '1', '-framerate', '30', '-i', str(ultimo), '-t', f'{extra:.5f}', *ENC_VIDEO, '-an', str(seguro)])
        lista.write_text(f"file '{solo}'\nfile '{seguro}'\n")
        run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lista), '-c', 'copy', str(junto)])
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(junto), '-i', a.audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
             '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-af', 'apad', '-t', f'{alvo:.5f}', '-movflags', '+faststart', '-f', 'mp4', str(parcial)])
    parcial.rename(saida)
    print('pronto:', saida, f'({duracao(saida):.2f}s)')
    if abs(da - dv) > 4:
        print('Aviso: a sua narração difere do roteiro por mais de 4 s; as legendas (palavra a palavra) vão ficar fora de sincronia.\n'
              'Se for sua voz definitiva, me peça para recalcular os tempos a partir do áudio.')


if __name__ == '__main__':
    main()
