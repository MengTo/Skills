# Render on a rented GPU

A 30-minute 4K60 film is about 110,000 frames. On a rented RTX 4090 that is roughly 1 to 2 hours and one to two dollars; on a laptop people are using it is an evening. Price it, get a typed yes for that amount, then:

1. `./make-env.sh` writes `token.txt` (keep it out of git) and prints the two values the machine needs: `UPHASH` and `BOOT`.
2. Rent one secure RTX 4090 (RunPod, or any host with a proxied port): image `runpod/pytorch:1.0.2-cu1281-torch280-ubuntu2204` or any Ubuntu 22.04 with CUDA, 16+ vCPUs, 48+ GB RAM, 100 GB disk, port `9100/http`, environment `UPHASH`, `BOOT`, `NVIDIA_DRIVER_CAPABILITIES=all`, start command `bash -c 'echo $BOOT | base64 -d | gunzip | bash'`.
3. `export POD_URL=https://<id>-9100.proxy.runpod.net`, then `./send.sh` (packs the film, uploads it in 300 MB parts).
4. `./p.sh job render job-render.sh`, `./p.sh log render` until it says `RENDER_DONE`, then `./fetch.sh` (chunks into `fx/render/`, sizes checked).
5. Delete the machine and read it back as gone. Mix and check on your own machine.

What went wrong before, and is handled in these files or must be checked by you:

- **Plain headless Chromium draws in software.** The job tests WebGL first and stops if it finds SwiftShader. If three.js scenes look wrong under Vulkan (missing canopies, no light), run with `FILM_ANGLE=gl-egl`.
- **A font only your machine has changes line breaks.** Everything the film draws must be in the film folder (`engine/fonts/` or `fonts/`). Scenes that copy a Mac app with system fonts are rendered on the Mac.
- **A WebGL canvas copied into 2D canvases can flash** every other frame on a server driver. Run `node tools/check.mjs` on one such scene first; render those scenes at home if it flashes.
- **Workers are limited by memory:** about 5.6 GB each at 4K. Read the machine's real limits, not `nproc` (a container sees the host's).
- **Uploads over about 580 MB are refused:** parts of 300 MB, each checked by size.
- **A stopped job resumes:** finished scenes are skipped with `--fresh`.
