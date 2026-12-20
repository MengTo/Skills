import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { makeClip } from './retime.mjs';
import { beats, practiceRig } from './hook.mjs';

const moduleFile = process.argv[2];
const T = await import(moduleFile ? pathToFileURL(moduleFile).href : 'three');
const a = practiceRig(T), b = practiceRig(T);
assert.ok(a.clip.validate());
const copy = T.AnimationClip.parse(T.AnimationClip.toJSON(a.clip));
assert.ok(copy.validate());
assert.deepEqual(copy.tracks[0].times, a.clip.tracks[0].times);
assert.equal(a.clip.tracks.length, 3);
for (const track of a.clip.tracks) {
  for (const {game} of beats) assert.ok(track.times.includes(Math.fround(game)));
  for (let i = 0; i < track.values.length; i += 4) {
    const v = track.values.slice(i,i+4);
    assert.ok(Math.abs(Math.hypot(...v)-1) < 1e-6);
    if (i) assert.ok(v.reduce((s,k,j) => s + k*track.values[i+j-4], 0) >= 0);
  }
}
const rest = a.pose(0), crest = a.pose(0.77), contact = a.pose(1.21);
assert.ok(crest.y > 2.2 && crest.z < 0);
assert.ok(contact.z > 1 && contact.y > rest.y);
assert.ok(rest.distanceTo(a.pose(10)) < 1e-6);
assert.ok(contact.distanceTo(a.pose(1.21)) < 1e-6);
assert.ok(contact.distanceTo(a.pose(1.21)) < 1e-6);
const grip = b.pose(0.77);
let previous = a.pose(0), jump = 0;
for (let i = 1; i <= 180; i++) {
  const current = a.pose(i/60);
  jump = Math.max(jump, previous.distanceTo(current));
  previous = current;
}
assert.ok(jump < 0.2);
assert.ok(b.root.getObjectByName('Grip').getWorldPosition(new T.Vector3()).distanceTo(grip) < 1e-6);
assert.throws(() => makeClip(T, a.root, beats.map((beat,i) =>
  i ? beat : {...beat, pose: {...beat.pose, Spine: [0,NaN,0]}})), /XYZ/);
const duplicate = new T.Bone();
duplicate.name = 'Shoulder';
a.root.add(duplicate);
assert.throws(() => makeClip(T, a.root, beats), /Shoulder/);
console.log('Three.js r'+T.REVISION, '· two rigs · peak grip step', jump.toFixed(3), 'm at 60 Hz');
a.dispose();
b.dispose();
