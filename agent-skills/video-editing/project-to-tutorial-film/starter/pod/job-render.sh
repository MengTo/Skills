# Unpacks the film and renders every scene. JOBS: about one per 5.6 GB of the machine's real memory, never more than 8.
cd /workspace && mkdir -p film && cat up/film.tar.* | tar -xf - -C film && cd film
export FILM_PLAYWRIGHT=/workspace/pw/package.json FILM_ANGLE=${FILM_ANGLE:-vulkan}
node -e "
import('./tools/lib.mjs').then(async ({ open }) => { const P = await open({ log: false }); const g = await P.page.evaluate(() => { const c = document.createElement('canvas').getContext('webgl2'), e = c && c.getExtension('WEBGL_debug_renderer_info'); return e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'none'; }); console.log('WebGL: ' + g); await P.close(); process.exit(/swiftshader|llvmpipe|none/i.test(g) ? 3 : 0); });" || { echo "FATAL: drawn in software; try FILM_ANGLE=gl-egl"; exit 3; }
M=$(cat /sys/fs/cgroup/memory.max 2>/dev/null || cat /sys/fs/cgroup/memory/memory.limit_in_bytes); J=$(( M / 5800000000 )); [ "$J" -gt 8 ] && J=8; [ "$J" -lt 1 ] && J=1
node tools/render.mjs --fresh --jobs ${JOBS:-$J}
