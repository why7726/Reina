<p align="center"><img src="docs/images/home.webp" alt="Reina's home screen: an ink-drawn catgirl next to a chat box" width="860"></p>

<h1 align="center">Reina</h1>
<p align="center">The AI catgirl who lives on your PC. Just don't call her a chatbot.</p>
<p align="center"><a href="../../releases/latest"><b>Download for Windows</b></a> · <a href="docs/nas.md">Run her on a NAS</a> · <a href="README.fr.md">Français</a></p>

Reina is a free desktop companion. She talks, remembers you, browses the web, handles your files and works while you sleep. She thinks with a model running on your own graphics card, or with Claude, ChatGPT, Gemini, Grok or OpenRouter if you prefer. No account, no server of ours in the middle.

## What she does

- **Talks with you**, in writing or on a call. She has moods, reacts to what you say, and holds a grudge for about four seconds.
- **Remembers.** What you tell her about yourself is kept in plain files on your PC. You can read and delete every line.
- **Browses the web** in her own window, and shows you what she's looking at. You can take the mouse back at any time.
- **Sends in the minis**: up to four small helpers that research different things in parallel.
- **Handles your files.** She creates, edits and tidies up, and anything she changes can be undone for 14 days.
- **Works on a schedule.** With Reina Agent switched on, she checks prices, prepares your morning news or watches a page, then messages you on time.
- **Codes** in the Workshop, inside a folder you choose.
- **Follows you.** An Android app and a second-PC app reach her over [Tailscale](https://tailscale.com) or your home Wi-Fi.

<p align="center"><img src="docs/images/phone.webp" alt="On the phone: browsing Wikipedia, planning a trip, and on a call" width="860"></p>

## Install on Windows

1. Download `Reina-Setup.exe` from the [latest release](../../releases/latest) and run it.
2. Windows may say it doesn't know the publisher, because the installer isn't signed. Click **More info**, then **Run anyway**.
3. Reina introduces herself and asks for your name, a brain, a voice, and whether you want to talk to her out loud. You can skip any step.

<p align="center"><img src="docs/images/first-run.webp" alt="First launch: Reina asks for a brain and offers three ways to get one" width="760"></p>

### Choosing her brain

| Your PC | What she installs for you | Download |
| --- | --- | --- |
| Graphics card with 22 GB or more | Muse Glimmer 1.5 30B | 17 GB |
| 11 GB or more | Gemma 4 12B | 7.4 GB |
| 7 GB or more | Gemma 4 E4B | 5.2 GB |
| Anything else | An online model, with your own key | nothing |

Gemini and OpenRouter offer free keys with limits. Claude, ChatGPT and Grok bill you directly for what you use, and you can set a spending limit in Reina. She also works with Ollama, LM Studio, vLLM, or any GGUF file you already have.

The **Models** page searches Hugging Face from inside the app, tells you which models suit your PC, then downloads, checks and starts the one you pick. You choose where she runs: graphics card (NVIDIA, AMD or Intel), processor, or the NPU of an Intel or AMD chip. The NPU mode is **new and barely tested**, so tell me how it goes. Bigger models are noticeably better at using her tools.

### On your phone, without your PC

The Android app can also run a small model by itself. Open **Models** on the phone, install the one it recommends, and she keeps chatting when your PC is off, even with no network. She only chats there: no web, no files, no voice. When your PC is back, those chats join the others. It can use the processor, the graphics chip or a Snapdragon NPU; the last two are **still in testing**.

### Her voice, her ears and her eyes

She speaks through [fish.audio](https://fish.audio), which has a free plan: create a key and paste it in. On the free plan her voice can take a while to start when their queue is busy: her words show up right away, and **Voice on calls → Automatic** in the settings picks a faster voice when needed. Without a key, she writes.

With a big graphics card, her voice on calls can also be made on your PC, with no account: **Settings → Call → Her voice on your graphics card**. It needs about 2.5 GB of free graphics memory on top of her brain, and downloads 1.8 GB with an NVIDIA card, 1.2 GB with another one. It is tested on NVIDIA; AMD and Intel cards are **still in testing**, so tell me how it goes.

On a call, the **Camera** button lets you show her something: she gets one picture when you finish a sentence. It needs a brain that can see images.

Dictation (Whisper) runs entirely on your PC and is an optional download, about 4.5 GB with an NVIDIA card and 1.1 GB without.

## What leaves your PC

With a local model, your conversations stay on your PC. These things go out, and only when you use them:

| What | Where |
| --- | --- |
| The sentences she says out loud | fish.audio, if you gave a key |
| Search words, and the pages she opens | the search engine and those sites |
| Requests to a service you connected | that service |
| Your messages, camera pictures, her notes about you and the files she reads | the online model, **only if you picked one** |
| A check for new versions | GitHub (can be turned off) |

Your keys and passwords are encrypted by Windows, and the model never sees them. She asks before running a command or throwing a file away, and she never pays for anything.

Her memory, your chats and the models live in `%APPDATA%\Reina`. Updating or uninstalling leaves that folder alone: delete it yourself if you want everything gone.

## Make her yours

Seven personalities, eight styles, English and French. All in Settings.

<p align="center"><img src="docs/images/styles.webp" alt="The eight styles: Ink, Paper, Ruby, Midnight, Sakura, Phosphor, Black gold, Storm" width="760"></p>

## Run from source

You need Windows and Node.js 24.

```
cd app && npm install
cd ../web && npm install
cd .. && Reina.cmd
```

The code and its comments are in French. English is generated from `langues/en.json` by `node langues/traduit.mjs`, so change the French files and the dictionary, never `web/langues/en`.

| Folder | What's inside |
| --- | --- |
| `web` | Reina herself: server, tools, memory and interface |
| `installateur` | the Windows installer |
| `telephone` | the Android app |
| `ordinateur` | the app for a second PC |
| `boite` | the Docker version, for a NAS or a small server |

## A bug, an idea?

Open an [issue](../../issues), or DM me where you found her. Please leave your keys and private chats out of screenshots.

## Thanks

[llama.cpp](https://github.com/ggml-org/llama.cpp), [OpenCode](https://opencode.ai), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Electron](https://www.electronjs.org), [three.js](https://threejs.org), [Lucide](https://lucide.dev) and the Archivo and JetBrains Mono fonts. Reina was drawn with Qwen-Image. 

## License

[MIT](LICENSE). The models and the libraries keep their own licenses.
