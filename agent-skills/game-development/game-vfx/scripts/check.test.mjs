import { test } from 'node:test'
import assert from 'node:assert/strict'
import { conduct, example } from './water.mjs'
import { audit } from './audit.mjs'

test('one hit per live body with real contact, path respects bend and layer', () => {
  const input=example()
  const r=conduct(input)
  assert.deepEqual(r.hits.map(h=>h.target),['wolf-1','wolf-2'])
  assert.equal(r.visited,3)
  assert.equal(new Set(r.hits.map(h=>h.event)).size,2)
  assert.deepEqual(r.hits[1].path, [[0,1,0],[1,1,0],[1,1.1,1]])
  input.actors.reverse()
  input.cells.reverse()
  assert.deepEqual(conduct(input),r)
})
test('a wall, height step, short range, expiry and frozen bottleneck break the path', () => {
  for (const patch of [
    s=>s.cells[0].links=[], s=>s.maxStep=.08, s=>s.range=1.9,
    s=>s.cells[1].until=s.at, s=>s.cells[1].material='ice'
  ]) {
    const s=example()
    patch(s)
    assert.deepEqual(conduct(s).hits.map(h=>h.target),['wolf-1'])
  }
})
test('dry direct hit remains, dry ground cast has no targets', () => {
  const s=example()
  s.at=9
  assert.deepEqual(conduct(s).hits.map(h=>[h.target,h.wet,h.path]),[['wolf-1',false,[]]])
  s.direct=null
  assert.equal(conduct(s).hits.length,0)
})
test('bad data cannot silently truncate targets', () => {
  assert.throws(()=>conduct({...example(),maxVisits:2}),/budget/)
  const s=example()
  s.actors.push(s.actors[0])
  assert.throws(()=>conduct(s),/duplicate/)
})
function take(hz=60) {
  return {
    limits:{visualMs:1000/hz,audioMs:35,cap:64,settleMs:700},
    events:[{id:'a',t:1.011,result:'hit',response:'sap'},
            {id:'b',t:1.25,result:'block'},{id:'c',t:1.4,result:'cancel'}],
    cues:[{id:'a',t:Math.ceil(1.011*hz)/hz,channel:'visual',result:'hit',response:'sap'},
          {id:'a',t:1.03,channel:'audio',result:'hit',response:'sap'},
          {id:'b',t:1.25,channel:'visual',result:'block'},
          {id:'b',t:1.26,channel:'audio',result:'block'}],
    samples:[{t:0,active:0},{t:1.04,active:38},{t:2.2,active:0}]
  }
}
test('correct at 30, 60, 120 Hz and with audio muted', () => {
  for (const hz of [30,60,120]) assert.equal(audit(take(hz)).pass,true)
  const a=take()
  a.audio=false
  a.cues=a.cues.filter(c=>c.channel==='visual')
  assert.equal(audit(a).pass,true)
})
test('catches wrong fluid, drift, phantom hit, double fire, missing audio, leak, overflow', () => {
  for (const mutate of [
    a=>a.cues[0].response='red', a=>a.cues[1].t+=.07,
    a=>a.cues.push({id:'c',t:1.4,channel:'visual',result:'hit'}),
    a=>a.cues.push(a.cues[0]), a=>a.cues.pop(), a=>a.samples.at(-1).active=2,
    a=>a.samples[1].active=65, a=>a.samples.pop()
  ]) {
    const a=take()
    mutate(a)
    assert.equal(audit(a).pass,false)
  }
  assert.throws(()=>audit({...take(),events:[]}),/empty/)
})

test('a disconnected cell still gets checked and an expired field cannot arc', () => {
  const a=example()
  a.cells[3].links.push('unknown')
  assert.throws(()=>conduct(a),/missing neighbor/)
  const b=example()
  b.at=9
  b.direct='moth'
  assert.deepEqual(conduct(b).hits.map(h=>h.target),['moth'])
})
