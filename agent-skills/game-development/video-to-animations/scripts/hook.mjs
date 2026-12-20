import { makeClip, makeClock } from './retime.mjs';

// Visually selected landmarks from a five-second 24 fps study of the Keywarden.
// The game times are a teaching edit anchored to his attack. Offsets below
// are original poses for this three-joint practice rig, not captured joint data.
const rows = [
  // label       frame   game    spine XYZ            shoulder XYZ         forearm XYZ
  ['Rest',           0,  0.00, [0,0,0],              [0,0,0],             [0,0,0]],
  ['Load',          24,  0.38, [-0.08,0.34,0.07],   [0.2,0.36,0.76],     [0.42,0.16,0]],
  ['Crest',         42,  0.77, [-0.12,0.48,0.1],    [0.74,0.55,2.28],    [0.65,0.23,0.08]],
  ['Release',       51,  0.98, [0.05,0.08,0.03],    [-0.95,0.4,1.90],    [0.38,-0.17,0.03]],
  ['Contact',       60,  1.21, [0.14,-0.30,-0.02],  [-1.63,-0.24,0.05],  [0.11,0,0]],
  ['Slack',         73,  1.53, [0.16,-0.38,-0.05],  [-1.22,-0.30,-0.12], [0.24,-0.11,0]],
  ['Recoil',        94,  2.26, [-0.05,0.27,0.04],   [0.14,0.68,0.95],    [0.80,0.13,0.06]],
  ['Settle',       119,  2.98, [0,0,0],              [0,0,0],             [0,0,0]],
];
export const beats = rows.map(([name,frame,game,Spine,Shoulder,Forearm]) =>
  ({ name, frame, source: frame/24, game, pose: { Spine, Shoulder, Forearm } }));
export const at = makeClock(beats);

export function practiceRig(THREE) {
  const root = new THREE.Group();
  function add(parent, name, x,y,z) {
    const bone = new THREE.Bone();
    bone.name = name;
    bone.position.set(x,y,z);
    parent.add(bone);
    return bone;
  }
  const spine = add(root, 'Spine', 0,1,0);
  const arm = add(spine, 'Shoulder', 0.28,0.60,0);
  const elbow = add(arm, 'Forearm', 0,-0.48,0);
  const grip = add(elbow, 'Grip', 0,-0.43,0);
  const clip = makeClip(THREE, root, beats, { name: 'Chain cast' });
  const mixer = new THREE.AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.setLoop(THREE.LoopOnce, 1);
  action.clampWhenFinished = true;
  action.play();

  function pose(gameTime) {
    if (!Number.isFinite(gameTime)) throw new TypeError('Expected seconds');
    // Sample an absolute time so a seek or frozen frame does not double-advance.
    action.paused = true;
    action.time = Math.max(0, Math.min(clip.duration, gameTime));
    mixer.update(0);
    root.updateMatrixWorld(true);
    return grip.getWorldPosition(new THREE.Vector3());
  }
  function dispose() { mixer.stopAllAction(); mixer.uncacheRoot(root); }
  return { clip, root, pose, dispose };
}
