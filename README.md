<p align="center"><img src="docs/images/home.webp" alt="Reina's home screen: an ink-drawn catgirl next to a chat box" width="860"></p>

<h1 align="center">Reina</h1>
<p align="center">The AI catgirl who lives on your PC. Just don't call her a chatbot.</p>
<p align="center"><a href="../../releases/latest"><b>Download for Windows, Linux, Mac and Android</b></a> · <a href="https://projetreina.pages.dev/">Official page</a> · <a href="docs/nas.md">Run her on a NAS</a> · <a href="README.fr.md">Français</a></p>

Reina is a free desktop companion. She talks, remembers you, browses the web, handles your files and works while you sleep. She thinks with a model running on your own graphics card, or with Claude, ChatGPT, Gemini, Grok or OpenRouter if you prefer. No account, no server of ours in the middle.

## What she does

- **Talks with you**, in writing or on a call. She has moods, reacts to what you say, and holds a grudge for about four seconds.
- **Remembers.** What you tell her about yourself is kept in plain files on your PC. You can read and delete every line.
- **Helps with homework.** Show her a photo, or point the camera at it during a call. She works through it with you and puts moving figures, curves and quizzes on screen.
- **Draws.** Ask for a picture and your graphics card makes it, through [ComfyUI](https://www.comfy.org). She looks at it before showing you.
- **Browses the web** in her own window, and shows you what she's looking at. You can take the mouse back at any time.
- **Sends in the minis**: up to four small helpers that research different things in parallel.
- **Handles your files.** She creates, edits and tidies up, and anything she changes can be undone for 14 days.
- **Works on a schedule.** With Reina Agent switched on, she checks prices, prepares your morning news or watches a page, then messages you on time.
- **Codes** in the Workshop, inside a folder you choose.
- **Follows you.** An Android app and a second-PC app reach her over [Tailscale](https://tailscale.com) or your home Wi-Fi.

<p align="center"><img src="docs/images/phone.webp" alt="On the phone: browsing Wikipedia, planning a trip, and on a call" width="860"></p>

## Install

Get the file for your system from the [latest release](../../releases/latest):

| System | File | The first time |
| --- | --- | --- |
| Windows | `Reina-Setup.exe` | Windows may not know the publisher, because the installer isn't signed. Click **More info**, then **Run anyway**. |
| Ubuntu, Debian, Mint | `Reina.deb` | `sudo apt install ./Reina.deb`. Needs Ubuntu 24.04, Debian 13 or newer. |
| Other Linux | `Reina.AppImage` | Make it executable (`chmod +x Reina.AppImage`) and run it. If it won't start, install `fuse2`. |
| Mac with an Apple chip (M1 or later) | `Reina.dmg` | Drag Reina into Applications and open her. macOS blocks her once, because she isn't registered with Apple: go to **System Settings, Privacy & Security**, then click **Open Anyway**. |

The Linux and Mac versions are **new**. They were tested on virtual machines without a graphics card, so tell me how it goes on yours.

Reina introduces herself and asks for your name, a brain, a voice, and whether you want to talk to her out loud. You can skip any step.

<p align="center"><img src="docs/images/first-run.webp" alt="First launch: Reina asks for a brain and offers three ways to get one" width="760"></p>

### Choosing her brain

| Your computer | What she installs for you | Download |
| --- | --- | --- |
| Graphics card with 22 GB or more | Muse Glimmer 1.5 30B | 17 GB |
| 11 GB or more | Gemma 4 12B | 7.4 GB |
| 7 GB or more | Gemma 4 E4B | 5.2 GB |
| Anything else | An online model, with your own key | nothing |

On a Mac, the graphics chip shares the main memory: count about 70% of it (a 16 GB Mac falls in the 11 GB row).

Gemini and OpenRouter offer free keys with limits. Claude, ChatGPT and Grok bill you directly for what you use, and you can set a spending limit in Reina. She also works with Ollama, LM Studio, vLLM, or any GGUF file you already have.

The **Models** page searches Hugging Face from inside the app, tells you which models suit your PC, then downloads, checks and starts the one you pick. You choose where she runs: graphics card (NVIDIA, AMD or Intel), processor, or the NPU of an Intel or AMD chip. The NPU mode is **new and barely tested**, so tell me how it goes. Bigger models are noticeably better at using her tools.

### On your phone, without your PC

The Android app can also run a small model by itself. Open **Models** on the phone, install the one it recommends, and she keeps chatting when your PC is off, even with no network. She only chats there: no web, no files, no voice. When your PC is back, those chats join the others. It can use the processor, the graphics chip or a Snapdragon NPU; the last two are **still in testing**.

### Her voice, her ears and her eyes

She speaks through [fish.audio](https://fish.audio), which has a free plan: create a key and paste it in. On the free plan her voice can take a while to start when their queue is busy: her words show up right away, and on calls a similar, faster voice takes over when needed (**Settings → Call → Voice on calls**). Without a key, she writes.

With a big graphics card, her voice on calls can also be made on your PC, with no account: **Settings → Call → Her voice on your graphics card**. It needs about 2.5 GB of free graphics memory on top of her brain, and downloads 1.8 GB with an NVIDIA card, 1.2 GB with another one. It is tested on NVIDIA; AMD and Intel cards are **still in testing**, so tell me how it goes.

### Her drawings

This part needs [ComfyUI](https://www.comfy.org/download), which is free, and an image model. The easiest is Z-Image Turbo, from ComfyUI's own templates. Reina finds ComfyUI by herself, opens it when you ask for a picture and closes it afterwards. She and the image model take turns on the graphics card, so expect one to three minutes per picture. Tested on an NVIDIA RTX 3090 with 24 GB. She won't draw nudity, gore or real people.

No big graphics card? Connect an online service with your own key in **Settings → Her drawings → Who draws**: Nano Banana (Google), Flux (Black Forest Labs), GPT Image (OpenAI) or OpenRouter. You pay them directly for each picture, only the picture's description is sent, and you can cap how many she makes per day. This also works on the NAS version. It's new and I haven't tried it with a paid account yet, so tell me how it goes.

### Your camera and your voice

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

Your keys and passwords are encrypted by your system (Windows, the macOS keychain, or the Linux keyring; without a keyring, they are not kept), and the model never sees them. She asks before running a command or throwing a file away, and she never pays for anything.

Her memory, your chats and the models live in `%APPDATA%\Reina` on Windows, `~/.config/Reina` on Linux and `~/Library/Application Support/Reina` on a Mac. Updating or uninstalling leaves that folder alone: delete it yourself if you want everything gone.

## Make her yours

Seven personalities, eight styles, English and French. All in Settings.

<p align="center"><img src="docs/images/styles.webp" alt="The eight styles: Ink, Paper, Ruby, Midnight, Sakura, Phosphor, Black gold, Storm" width="760"></p>

## Run from source

You need Node.js 24. On Linux or a Mac, replace the last line with `cd ../web && ../app/node_modules/.bin/electron fenetre.js`.

```
cd app && npm install
cd ../web && npm install
cd .. && Reina.cmd
```

The code and its comments are in French. English is generated from `langues/en.json` by `node langues/traduit.mjs`, so change the French files and the dictionary, never `web/langues/en`.

| Folder | What's inside |
| --- | --- |
| `web` | Reina herself: server, tools, memory and interface |
| `installateur` | the installers for Windows, Linux and Mac |
| `telephone` | the Android app |
| `ordinateur` | the app for a second PC |
| `boite` | the Docker version, for a NAS or a small server |

## A bug, an idea?

Open an [issue](../../issues), or DM me where you found her. Please leave your keys and private chats out of screenshots.

## Thanks

[llama.cpp](https://github.com/ggml-org/llama.cpp), [OpenCode](https://opencode.ai), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Electron](https://www.electronjs.org), [three.js](https://threejs.org), [Temml](https://temml.org), [Lucide](https://lucide.dev) and the Archivo and JetBrains Mono fonts. Reina was drawn with Qwen-Image. 

## License

[MIT](LICENSE). The models and the libraries keep their own licenses.
