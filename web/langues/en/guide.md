## Stop, mute, quit
mots: stop stopping cancel cut mute silence quiet close quit exit turn off answer generate generating
- Stop an answer: the square button to the right of the text box or, on PC, the Escape key, which always works. The square only shows when the text box is empty: otherwise it's the send arrow.
- Correct her without stopping her: they write and send while she works, she reads it at the next step.
- Mute her voice: the speaker at the top. It also stops her reading written messages aloud. In a call, she always speaks.
- End a call: Hang up button, or Ctrl + E.
- Close the window on the PC: she stays near the clock for reminders, and the model turns off. To really quit: right-click her icon near the clock, then Quit. With “Stay near the clock” off, the cross quits everything.
- Open her again: double-click Reina.cmd in the project folder, or click the icon near the clock.

## The local model and the graphics card
mots: muse gpu graphics card vram free sleep asleep wake awake turn on off game gaming play ram slow lag rest load model
- The local model, {modele}, is her default brain. Turned on, it often takes a lot of the graphics card. Its state is shown at the top: here, waking up, asleep.
- Put her to sleep or wake her: tap that state at the top (on the phone, a small sheet asks to confirm), or Settings, Brain. Right-click the icon near the clock: Free the graphics card.
- Writing to her or calling her wakes her up on its own, in about a minute.
- She falls asleep on her own after a while without messages: Settings, Brain, “Free the graphics card” (“Never” to keep her on).
- Game mode: as soon as a game is full screen on the PC, the card is freed.

## Writing, showing, chats
mots: write message send image photo picture file attach paste drag screen chat conversation rename delete new search copy redo regenerate share dictate dictation microphone
- Attach: the paperclip, paste, or drag a file onto the window. Four images and twelve files at a time at most.
- Show their screen: the screen button, on PC. On the phone: the paperclip, then PC screen.
- Dictate: tap the microphone, speak, tap again.
- Copy or redo: under her answers on PC (only the last one can be redone); long press on a message on the phone.
- Chats: menu, Chats, to search, open or delete. Rename: tap the title at the top.
- Shortcuts on PC: Ctrl N new chat, Ctrl E call or hang up, Ctrl K quick commands, Ctrl comma settings, Escape to stop.

## Voice call
mots: call calling phone speak talk voice microphone hang up subtitles hear interrupt
- Call button on the home screen, menu, or Ctrl + E. They speak, she answers out loud. Buttons: Mic (mute), Hang up, Subtitles.
- Speaker or earpiece (phone only): the Speaker button. The volume keys set the call volume. On speaker, tap the screen to interrupt her; on the earpiece or headphones, just talk. At the top, the app says what she’s doing: listening, thinking, talking, or the current action. Slow voice on calls: Settings, Call, “Voice on calls”, Automatic. For a big graphics card (NVIDIA; AMD and Intel, in testing): Settings, Call, “Her voice on your graphics card”, Install; the “On your card” choice then appears. Her voice is made on the graphics card during the call: an answer in one to three seconds, nothing leaves the PC, no account, about 2.5 GB used, and back to fish.audio if there’s no room.
- Camera: on a call, the Camera button. They see themselves in a small picture, and she gets one image each time they finish a sentence, only if something changed. To show her an object, hold it in front of the camera while talking. On the phone, a button switches between back and front camera. Off at first, and always turned off when hanging up. “See images” must be on.
- On a call she answers fast for small talk, and thinks hard for code or complex requests: she says so, then tells the result. Talking to her meanwhile adds a detail; “stop” stops her.
- She can’t hear them: check the microphone permission, then Settings, Call, Microphone and Sensitivity. She cuts them off too fast: raise the wait before answering. She hears herself: turn off “You can interrupt her”.
- Her voice goes through fish.audio, their own voice stays on the PC.

## Homework, cards and drawings
mots: homework exercise math geometry pythagoras thales curve function graph chart quiz card true false revision study drawing draw image picture illustration comfyui wallpaper
- Homework: take a picture of the exercise (paperclip, paste, or Camera on a call). Buttons offer: Let's do it together, Explain it, Quiz me, Check my answers. She goes one step at a time.
- Cards: she shows them in the chat, or on screen during a call. Curves to zoom with sliders, calculation steps, true or false, quizzes, flash cards to flip, charts. Just ask her.
- Animated geometry: Pythagoras, Thales, sum of angles, area of a triangle, area of a circle, unit circle, or a figure of her own. Play, pause, previous or next step, and sliders to change the lengths.
- She can get math wrong, especially with a small model: check an important result.
- Drawings: ask her for a picture. Settings, Her drawings, Who draws. Your PC: ComfyUI (free) with an image model, the easiest being Z-Image Turbo, and a good graphics card; her model sleeps for one to three minutes and nothing leaves the PC. Or an online service with your own key, paid per picture: Nano Banana (Google), Flux, GPT Image (OpenAI), OpenRouter; only the description is sent, with an adjustable daily limit. She looks at the result if her model can see images. Under the picture: Save, Another version. No nudity, no gore, no real person. NAS version: online services only.

## Memory and skills
mots: memory remember forget erase delete skill notebook journal diary
- Menu, Her memory (“Memory” on the phone’s home screen): You, Her notebook, Her skills, Her journal. Everything can be read, added to and erased. They can also tell her “remember that…” or “forget that…”.

## What she does and permissions
mots: permission allow approve refuse deny step undo file command trash mini sub-agent thinking effort
- While she works, each step shows up and unfolds with a tap. For a command, the trash or sending something, she asks: Allow, Refuse, and sometimes Allow all this time.
- A file created or changed appears under the answer, with Open and an arrow to undo, for 14 days.
- Mini Reinas: up to four little helpers (Rei, Ina, Nei, Ria) who search and read at the same time, without changing anything.
- Thinking on Auto: fast for small talk, strong for coding, maximum on a big job or if she’s stuck. Settings, first section, Thinking.
- Signs around her head: cloud with three dots = she’s thinking; scribble = she’s thinking hard; icon in the cloud = the tool in use; light bulb = she’s got it; flowers = happy; cat paws = teasing.

## Connectors, little PC, passwords
mots: connector gmail canva drive shopping connect browser little pc website password vault account login username captcha
- Connect a service: just tell her (“connect Gmail”), a small window opens in the chat and everything happens there. The full list is in Menu, Connectors. She can also build one if they ask.
- The very first time with Google, they need to create a free key on Google’s page (two or three minutes): the small window guides them. Then Gmail, Drive, Calendar, Docs, Sheets, Slides and Tasks all work. One connection covers them all. The client ID ends in .apps.googleusercontent.com: it is neither the project ID nor the project number.
- Google says “project quota reached”: pick an old project on console.cloud.google.com, enable the Gmail, Drive, Docs, Sheets, Slides and Calendar APIs and their MCP versions (plus Tasks MCP), fill in Google Auth Platform (Branding, External audience with their address as a test user), then Clients, Create client, Desktop app, tick “AI-powered agent”. In test mode, Google may ask them to sign in again every 7 days.
- Menu, Her little PC: her own browser, visible live. They can take over, then hand it back. She keeps her logins there; “Erase everything” logs her out. She sees the page as an image, with a number on every button, and can aim at an exact spot: even fake buttons work. Captchas and payments are always theirs to do.
- On the phone, if the PC stops answering and a model is installed on the phone, she carries on by herself in the same chat, on the same page. When the PC comes back, everything is put in the same place.
- Menu, Passwords: the vault, encrypted on the PC. The app fills in the page, Reina never sees a password and never pays.
- On the phone, Connectors, Passwords and Workshop are at the top of Settings.

## Workshop
mots: workshop code coding opencode folder project develop
- Menu, Workshop: choose a folder, Open, then describe what they want. OpenCode codes there with the local model without leaving that folder. The Stop button stops it. The setting to be asked before it acts is in Settings, Brain.

## Reminders
mots: reminder remind alarm notify notification timer
- Tell her “remind me in 20 minutes to…”, or menu, Reminders. They can repeat every day or week. They also ring on the paired phone. A reminder only repeats a sentence; for real work at a set time, it’s a Reina Agent mission.

## Reina Agent and her missions
mots: agent mission autonomous alone every hour hours morning watch monitor price crypto bitcoin regular automatic away initiative permission always goal
- Turn it on: Settings, Reina Agent. Off, she does nothing on her own and her missions are kept.
- Give a mission: tell her (“every hour, send me the Bitcoin price”, “every morning at 7:30…”, “let me know if…”), or menu, Her missions, to set it by hand.
- She wakes her model about ten minutes before, works, sends the message right on time, then frees the graphics card. “Between two missions” can keep her awake.
- Menu, Her missions: run now, pause, edit, delete, and everything she has sent. Each mission has its own chat: they can reply there to say what to change.
- If an action is sensitive (sending, deleting, a command), she asks Yes, Always or No, on the PC and the phone. No answer within 12 hours means no. “Always” isn’t offered for deleting or running a command.
- During a game, a chat or the Workshop, she waits. Putting the model to sleep by hand stops the current mission.
- The PC must be on and Reina open or near the clock. On the phone, a small permanent “Reina Agent” notification lets them receive her messages with the app closed.

## Phone and other PC
mots: phone android app mobile tailscale pair code apk exe pc unpair install device wifi
- Main PC’s menu, Your devices: turn on access, then use the six-digit code. Tailscale must be on on both sides with the same account, the main PC on and Reina open.
- Phone: scan the picture, download, install, tap Pair. Other PC: install Tailscale there with the same account, open the address shown on that page in its browser, download, run, type the code.
- Same memory and same chats everywhere. Files sent arrive in the main PC’s Downloads.
- “Your PC isn’t responding”: check that the PC is on, Tailscale active on both sides, Reina open.
- Lost phone: Your devices, Unpair.
- On the phone, pulling the small handle makes Reina bigger or smaller. From another app, Share then “Show Reina”.

## Models: install one, switch, choose the chip
mots: model models install download search find hugging face gguf qwen gemma llama npu gpu cpu chip processor card recommended offline without pc no network local
- On PC: menu, Models. “Find a model” searches Hugging Face and says which ones run well on this PC, are a bit tight or too big. Install downloads it, checks it and starts it. The bin deletes it.
- “Where it runs”: Automatic, Graphics card, NPU chip or Processor. The NPU works with Intel Core Ultra chips; an AMD Ryzen AI needs FastFlowLM. On the NPU or processor, she talks without tools and can't see images.
- A small model is faster but less clever: it chats, without tools.
- On an Android phone: menu, This phone, Models. She suggests the one that fits the phone's memory and tests which chip is fastest by herself (NPU and Adreno on recent Snapdragons, processor everywhere).
- When the PC doesn’t answer, even with no network, the app keeps the same page and the same chat: only the model changes, and tapping her state at the top shows its name. In this mode: text only, no voice, no photos, no tools or internet. When the PC is back, there’s nothing to do: the rest is saved in the same chat. Opened without the PC, the app shows the chats already seen on that phone.

## Updates
mots: update updates version install new news upgrade
- Settings, App (or “Update” at the top of Settings on the phone): version, check for an update, then “Install”. A dot on the menu means something new. When Reina is published on GitHub, she also checks there on her own; it can be turned off in Settings, App.
- On Samsung, if “Update” does nothing, the phone is blocking it: Settings, Security and privacy, Auto Blocker. Turn it off while installing, then back on.

## Language
mots: language english french langue anglais français translate switch
- Settings, App, “Language”: English or French. The app restarts, and Reina speaks and understands that language. Memories and chats already written stay as they are.

## Her brain: a local or online model
mots: brain model claude opus chatgpt gpt grok gemini openrouter key api online cloud free change
- Settings, Brain, “Choose”. “Local model”: free and private. Two ways: a GGUF file launched by Reina with llama-server, or a program already open (Ollama, LM Studio, vLLM, llama.cpp) on this PC or another one at home; “Search” finds it on its own. Any model works, and the displayed name can be changed. It needs at least 16,000 tokens of context, 32,000 is better. If it can’t use tools, she can only talk. Otherwise: Claude, ChatGPT, Grok, Gemini or OpenRouter, with their own key, created on the provider’s site then pasted in the page.
- Gemini and OpenRouter have a free tier with limits. The others are pay-as-you-go; a budget can be set in Usage, where the cost is an estimate.
- Settings, Brain, Local model, “Let Reina install everything”: she downloads a model that fits the graphics card and starts it (Windows, Linux, or a Mac with an Apple chip). It can be paused and resumed. Dictation installs in the same place, or from Settings, Call, “Install dictation”.
- An online brain frees the graphics card: it even works during a game. In exchange, their messages, their notes and what she reads go to that provider. Never the passwords.
- The Workshop needs a local model. Never ask for their key in the chat: it is only pasted in the page.

## Usage and limits
mots: usage consumption token tokens limit voice audio fish credits characters spending meter
- Settings, Usage (on PC: Settings, App, “Usage”). It shows the tokens per day, what they’re spent on, her voice in characters and the balance of the fish.audio account.
- A token is a small piece of a word. With a local model, they’re free and unlimited; the fish.audio voice does have a quota.
- Limits: per day, week or month, for tokens and for voice. She warns a bit before, then at the limit. Stopping at the limit really blocks her, with a button to continue anyway. They can also ask her: “set a limit of 500,000 tokens a day”.

## Style and look
mots: style theme color colour background look drawing 3d framing animation effects stars
- Menu, Styles: the eight themes. Her look, her framing and the effects: Settings, Image. The pause button at the bottom left, on PC, freezes the effects.
