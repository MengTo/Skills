// All times are seconds. The video supplies landmarks. Local rotations are authored.
export function makeClock(beats) {
  if (!Array.isArray(beats) || beats.length < 2 || beats[0]?.game !== 0)
    throw new RangeError('Start at game time 0 and include at least two beats');
  const knots = beats.map(({ source, game }) => ({ source, game }));
  const slopes = [];
  for (const [i, { source, game }] of knots.entries()) {
    if (![source, game].every(Number.isFinite) || source < 0)
      throw new RangeError('Expected finite, nonnegative seconds');
    if (i) {
      const prev = knots[i-1];
      if (game <= prev.game || source <= prev.source)
        throw new RangeError('Landmarks must be strictly increasing on both clocks');
      slopes.push((source - prev.source) / (game - prev.game));
    }
  }
  // Harmonic means ease changes of speed without reversing at uneven landmarks.
  const tangent = knots.map((_,i) => {
    const a = slopes[i-1], b = slopes[i];
    if (!i) return b;
    if (i === slopes.length) return a;
    return 2 * a * b / (a + b);
  });
  return seconds => {
    if (!Number.isFinite(seconds)) throw new TypeError('Expected a game time');
    let i = 0;
    while (i < knots.length - 2 && seconds >= knots[i+1].game) i++;
    const a = knots[i], b = knots[i+1], span = b.game - a.game;
    const t = Math.min(1, Math.max(0, (seconds - a.game) / span));
    const u = 1 - t;
    const source = a.source*u*u*(1+2*t) + b.source*t*t*(1+2*u) +
      span*t*u*(u*tangent[i] - t*tangent[i+1]);
    return { source, segment: i, mix: (source - a.source) / (b.source - a.source) };
  };
}

// Supply the same Three.js module used in your game and a rig in its rest pose.
// Each pose maps a unique bone name to a local XYZ offset in radians.
export function makeClip(THREE, root, beats, { hz = 60, name = 'Study' } = {}) {
  const at = makeClock(beats);
  if (!Number.isInteger(hz) || hz < 1 || hz > 480) throw new RangeError('Invalid sample rate');
  const names = Object.keys(beats[0].pose ?? {});
  if (!names.length || beats.some(b => Object.keys(b.pose ?? {}).length !== names.length))
    throw new TypeError('Provide the same set of bones at every beat');

  // Include the exact beats even if they fall between uniform samples.
  const duration = beats.at(-1).game;
  if (duration * hz > 100000) throw new RangeError('Split the motion into shorter takes');
  const times = new Set(beats.map(b => b.game));
  for (let i = 1; i < duration * hz; i++)
    if (!beats.some(b => Math.fround(i/hz) === Math.fround(b.game))) times.add(i/hz);
  const seconds = Array.from(times).sort((a,b) => a-b);
  if (seconds.some((s,i) => i && Math.fround(s) <= Math.fround(seconds[i-1])))
    throw new RangeError('Landmarks collapse at float32 precision');
  const samples = seconds.map(at);
  const tracks = names.map(bone => {
    const matches = [];
    root.traverse(node => { if (node.name === bone) matches.push(node); });
    if (!/^[a-zA-Z0-9_-]+$/.test(bone) || matches.length !== 1 || !matches[0].isBone)
      throw new Error(`Bind exactly one named bone with a simple track name for ${bone}`);
    const base = matches[0].quaternion.clone();
    const keys = beats.map(({ pose }) => {
      const a = pose[bone];
      if (!Array.isArray(a) || a.length !== 3 || !a.every(Number.isFinite))
        throw new TypeError(`Expected XYZ radians for ${bone} at every beat`);
      const offset = new THREE.Quaternion().setFromEuler(new THREE.Euler(...a, 'XYZ'));
      return base.clone().multiply(offset).normalize();
    });
    const values = [];
    let last;
    for (const { segment, mix } of samples) {
      const q = keys[segment].clone().slerp(keys[segment+1], mix).normalize();
      if (last && last.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      values.push(q.x, q.y, q.z, q.w);
      last = q;
    }
    return new THREE.QuaternionKeyframeTrack(bone+'.quaternion', seconds, values);
  });
  return new THREE.AnimationClip(name, duration, tracks);
}

// One projectile. Reuse this function for multiple blades with staggered times.
// from/to are [x,y,z] in one space. The tip lies at the origin of the mesh.
export function bladeAt(from, to, elapsed, duration) {
  if (!(duration > 0) || ![elapsed,duration].every(Number.isFinite)) throw new RangeError('Invalid flight time');
  if (![from,to].every(a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)))
    throw new TypeError('Expected two positions');
  if (elapsed < 0) return null;
  const u = Math.min(1, elapsed / duration);
  const [x,y,z] = to.map((v,i) => v - from[i]);
  const lift = Math.min(0.37, Math.hypot(x,z) * 0.086);
  const dy = y + lift*(1-2*u);
  const norm = Math.hypot(x,dy,z);
  if (!norm) throw new RangeError('Flight needs distinct endpoints');
  return {
    tip: u === 1 ? [...to] : [from[0]+u*x, from[1]+u*y+lift*u*(1-u), from[2]+u*z],
    tangent: [x/norm,dy/norm,z/norm], landed: u === 1,
  };
}
