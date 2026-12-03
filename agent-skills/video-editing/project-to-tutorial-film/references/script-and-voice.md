# 3 · Script and voice

## The script

`script.md`: `##` headings are chapters, each paragraph is one line with a key that never changes.

```md
## How do you make the hit feel heavy?
**HT1** Okay, so the sword was too light. You could see it land, but you couldn't feel it.
**HT2 [CAM]** I typed four words. Make the hits heavier. And the agent did three things at once.
```

`[CAM]` means it is said on camera: whole sentences, 5 to 30 seconds. The key (`HT2`) names the voice take, the camera clip and the sound for good, so a line can change a year later without touching a scene.

**Length.** A person says about 150 to 165 words a minute. 30 minutes is about 4,600 to 5,000 words, 90 to 110 paragraphs of 9 to 45 seconds.

**Words.** Grade-five words, one friend to another. Say what is on screen by its plain name. Two or three natural fillers in 30 seconds, no more. Nothing poetic, nothing you would never say aloud. Vary how sentences start: "so" opened 72 sentences in Saltmere's first voice and the creator asked for it to stop; use "Okay", "Now", "As a result", or nothing.

**Each chapter:** a question → the thing on screen → the real prompt, quoted → what changed → what went wrong → the fix → one tip, said as something to do. Explain a technical word the first time, in one sentence, with what it is good for.

**The first minute:** the thing running from word one. Name three facts with numbers. Show two real prompts. Say what they will be able to do at the end. Tease one thing that comes late. No greeting, no "in this video we will be looking at".

**Do and don't**, about once every three minutes. The "don't" is something the tool or the creator really did.

**Quoted prompts** are read word for word from `prompts.md`, typos out, meaning untouched. An answer to the agent ("Calyx") is not a prompt.

**What went wrong** is told as it was, in plain words, with the fix. In sponsored parts it is told as a try and a tip, never as the sponsor's failure.

**The end:** what to do today in four steps, the one link, stop. No dated offers: the film will be watched for years.

Write it in passes: facts → outline with the demo for each paragraph → spoken draft → claims check → read it aloud with a timer and cut every line that only repeats the picture.

## The voice

Use the creator's own voice from the first thing anyone sees. Both ways put one file a paragraph in `voice/takes/` (`HT1.wav`, or `HT1-1.wav`, `HT1-2.wav`), then `node tools/voice.mjs join` makes the track, the word times and the camera lines.

1. **Their own cloned voice**, with their permission and their account. This is how Saltmere was voiced:
   - an instant clone made from about three minutes of calm, real speech, on ElevenLabs v4, **no style tag**;
   - the paragraph written as it is spoken: run-on sentences joined with commas and "and", lowercase starts, numbers as words, names spelled as they sound, two or three of their own small hesitations in 30 seconds ("and, uh,", "you know,"), no "!" and no "…";
   - one paragraph a run, two takes each. `voice.mjs check` hears every word and measures the pitch; `join` keeps the clean take with the lower pitch, because a clone reads higher than the person;
   - clones rush, so `join` lengthens the quiet after a question to 0.65 s, after a full stop to 0.45 s and after a comma to 0.24 s (`film.config.json` → `voice.pauses`). The words are never touched;
   - one line approved by ear before the batch. A voice that scores better but sounds less like them is the wrong voice.
2. **Their recording.** A quiet room, one take a paragraph, read standing, 48 kHz. Keep the second take. Take `pauses` out of the config.

**For your own timing only:** `node tools/voice.mjs scratch` makes the computer read the script for free. `mix.mjs` refuses to make a film with it unless you say `--draft`, and a draft stays on your machine.

`node tools/voice.mjs check` listens to every take with whisper and lists wrong, missing and added words. Product names are what break: listen to each.

`join` trims each take to its speech, puts 0.35 s between paragraphs and 0.9 s between chapters, sets the track to −16 LUFS, and times every word. Words after a pause are moved to where their sound really starts, because transcripts run up to 0.25 s late and text on screen must land on the sound.

## Changing a line later

Change the paragraph in `script.md`, record or voice that one take, `join`, `node tools/anchors.mjs`, and re-render the scenes after it (`render.mjs --fresh`). If the new take is close to the old one's length, trim its own pauses (down to 0.10 s) until it matches: then nothing after it moves and only that scene renders again. Batch lines that really change the length into one cut.

## A spoken question before any recorded clip

When a real talk, stream or webinar answer is cut in, introduce it with one spoken question (2.5 to 3.6 s) and leave 0.1 to 0.3 s before the answer. Cut 0.15 s before its first word and 0.25 s after its last, 10 ms fades, matched to the narration's loudness. Leave out any clip that names other people, money or a client.
