import glob, json, os, struct, sys, time
for d in glob.glob(os.path.join(sys.prefix, 'Lib', 'site-packages', 'nvidia', '*', 'bin')) if os.name == 'nt' else []:
    os.add_dll_directory(d)
    os.environ['PATH'] = d + os.pathsep + os.environ['PATH']
import numpy as np
from faster_whisper import WhisperModel

t = time.time()
LANGUE = "en" if os.environ.get("REINA_LANGUE") == "en" else "fr"
BOITE = bool(os.environ.get("REINA_BOITE"))


def coeurs():  # dans une boîte, le système annonce tous les coeurs de la machine, pas ceux qu'on a le droit d'utiliser
    n = os.cpu_count() or 4
    try:
        q, p = open("/sys/fs/cgroup/cpu.max").read().split()
        n = min(n, max(1, round(int(q) / int(p))))
    except Exception:
        pass
    return min(6, n)


def cpu():
    return WhisperModel(os.environ.get("REINA_DICTEE", "base") if BOITE else "small", device="cpu", compute_type="int8", cpu_threads=coeurs(), local_files_only=not BOITE)


ou = "processeur"
m = None
if sys.argv[1] == "turbo":  # sur la carte graphique, avec un essai à vide ; sinon on se rabat sur le processeur
    try:
        m = WhisperModel("large-v3-turbo", device="cuda", compute_type="int8_float16", local_files_only=True)
        list(m.transcribe(np.zeros(16000, "float32"), language=LANGUE, beam_size=1)[0])
        ou = "carte graphique"
    except Exception as x:
        print("repli : " + str(x)[:200], file=sys.stderr, flush=True)
        m = None
m = m or cpu()
e = sys.stdin.buffer
print(json.dumps({"pret": round(time.time() - t, 1), "ou": ou}), flush=True)
FANTOMES = ("sous-titr", "amara.org", "merci d'avoir regardé", "abonnez-vous", "radio-canada", "thanks for watching", "subscribe to")  # inventions connues de Whisper sur du silence
while True:
    n = e.read(4)
    if len(n) < 4:
        break
    son = np.frombuffer(e.read(struct.unpack("<I", n)[0]), "<i2").astype("float32") / 32768
    try:
        s, _ = m.transcribe(son, language=LANGUE, beam_size=1 if BOITE else 3, vad_filter=True, condition_on_previous_text=False, initial_prompt="Reina, Muse, Discord, a casual conversation." if LANGUE == "en" else "Reina, Muse, Discord, une conversation décontractée.")
        l = [x.text.strip() for x in s if x.no_speech_prob < 0.75]
        r = " ".join(l).strip()
        if any(f in r.lower() for f in FANTOMES):
            r = ""
        print(json.dumps({"texte": r}), flush=True)
    except Exception as x:
        print(json.dumps({"texte": "", "erreur": str(x)}), flush=True)
