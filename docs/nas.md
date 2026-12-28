# Reina on your NAS or small server

Here Reina lives on her own machine, always on. You talk to her from a browser or the Android app.

## What you need

- A 64-bit machine with Docker: NAS, mini PC, old Linux PC. Allow 2 GB of free memory and 4 GB of disk. With 1 GB, everything works except the Workshop (then set `mem_limit: 1g`).
- A brain: a Claude, ChatGPT, Grok, Gemini or OpenRouter key, or a model already running at home (Ollama, LM Studio, vLLM, llama.cpp), on this machine or another.
- For her voice, a fish.audio key. Without one, she writes.

## Start

1. Download this repository, and change `PUID` and `PGID` in `boite/compose.yaml` if needed (the `id` command gives them). For English, add `REINA_LANGUE: en` under `environment`.
2. In the `boite` folder: `docker compose up -d --build`
3. Read your code: `docker logs reina`
4. Open `http://YOUR-MACHINE:8790` and type the code.
5. In Settings, pick her brain, then her voice.
6. For the phone: Menu, “Your devices”, and scan the code.

She restarts with the machine.

## Good to know

- `donnees` holds her memory, your chats and your keys. Back it up, never share it.
- She only sees `fichiers` and the folders you add under `/partage`.
- Don't open port 8790 to the internet. When you're out, use Tailscale or another private network.
- Browsers only allow the microphone over https. To call her, use the phone app.
- Services that log in through their web page (Google, for example) don't work in this version yet.

## Useful commands

- New code for a browser: `docker exec reina reina-code`
- Update: download the new version, then `docker compose up -d --build`
