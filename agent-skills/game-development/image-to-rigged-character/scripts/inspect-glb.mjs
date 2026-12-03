import { readFileSync } from 'node:fs';
const buf = readFileSync(process.argv[2]);
const jsonLen = buf.readUInt32LE(12);
const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
const acc = json.accessors || [];
let tris = 0, verts = 0;
for (const m of json.meshes || []) for (const p of m.primitives) { if (p.indices != null) tris += acc[p.indices].count / 3; verts += acc[p.attributes.POSITION].count; }
console.log('generator:', json.asset?.generator, '| extensions:', (json.extensionsUsed || []).join(', ') || 'none');
console.log('meshes:', (json.meshes || []).length, '| primitives:', (json.meshes || []).reduce((a, m) => a + m.primitives.length, 0), '| triangles:', tris, '| vertices:', verts);
console.log('materials:', (json.materials || []).map(m => ({ name: m.name, base: m.pbrMetallicRoughness?.baseColorTexture ? 'tex' : 'none', mr: m.pbrMetallicRoughness?.metallicRoughnessTexture ? 'tex' : `m${m.pbrMetallicRoughness?.metallicFactor ?? 1}/r${m.pbrMetallicRoughness?.roughnessFactor ?? 1}`, normal: m.normalTexture ? 'tex' : 'none' })));
console.log('images:', (json.images || []).map(i => i.mimeType + ' ' + (i.bufferView != null ? json.bufferViews[i.bufferView].byteLength + 'B' : i.uri?.slice(0, 30))));
const skin = (json.skins || [])[0];
console.log('skins:', (json.skins || []).length, '| joints:', skin?.joints.length);
if (skin) console.log('joint names:', skin.joints.map(j => json.nodes[j].name).join(', '));
for (const a of json.animations || []) { const times = a.samplers.map(s => acc[s.input]); const dur = Math.max(...times.map(t => t.max?.[0] ?? 0)); const frames = Math.max(...times.map(t => t.count)); const paths = new Set(a.channels.map(c => c.target.path)); console.log('clip:', a.name, '| seconds:', dur.toFixed(2), '| keys:', frames, '| channels:', a.channels.length, '| paths:', [...paths].join('/')); }
const attrs = json.meshes?.[0]?.primitives?.[0]?.attributes; console.log('attributes:', Object.keys(attrs || {}).join(', '));
