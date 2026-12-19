# 녹음 목소리 만들기(오픈소스 Kokoro 모델 · Apache-2.0) — 언어·목소리별로 글마다 mp3 하나.
# 파일 이름 = sha1(NFC 글)[:16] — 앱(src/lang/clips.ts)이 같은 식으로 찾는다. 이미 있으면 건너뛴다(이어 만들기).
# 쓰기: python gen.py <texts.json> <lang> <voice> <outdir> [shard] [shards]
import sys, json, hashlib, unicodedata, os, subprocess, io
import soundfile as sf
from kokoro_onnx import Kokoro
src, lang, voice, out = sys.argv[1:5]
shard, shards = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (0, 1)
texts = [t for i, t in enumerate(json.load(open(src))[lang]) if i % shards == shard]
k = Kokoro(os.environ.get('KOKORO_MODEL', 'kokoro-v1.0.onnx'), os.environ.get('KOKORO_VOICES', 'voices-v1.0.bin'))
g2p = None
if lang == 'ja':
    from misaki import ja; g2p = ja.JAG2P()
elif lang in ('zh', 'zs'):
    from misaki import zh; g2p = zh.ZHG2P()
os.makedirs(out, exist_ok=True)
done = fail = 0
for t in texts:
    h = hashlib.sha1(unicodedata.normalize('NFC', t).encode()).hexdigest()[:16]
    f = os.path.join(out, h + '.mp3')
    if os.path.exists(f): continue
    try:
        if g2p:
            ps, _ = g2p(t)
            if not ps: raise ValueError('no phonemes')
            a, sr = k.create(ps, voice=voice, speed=1.0, is_phonemes=True)
        else:
            a, sr = k.create(t, voice=voice, speed=1.0, lang='en-us')
        buf = io.BytesIO(); sf.write(buf, a, sr, format='WAV')
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'wav', '-i', '-', '-ac', '1', '-b:a', '32k', f], input=buf.getvalue(), check=True)
        done += 1
    except Exception as e:
        fail += 1; print('FAIL', repr(t)[:60], e, flush=True)
    if done % 200 == 0 and done: print(lang, voice, done, flush=True)
print('END', lang, voice, shard, 'made', done, 'fail', fail, 'of', len(texts), flush=True)
