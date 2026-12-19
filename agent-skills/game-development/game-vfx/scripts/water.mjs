import { pathToFileURL } from 'node:url'
import { conduct } from './field.mjs'
export { conduct }

export function example() {
  const c = (id,x,y,z,links,layer='deck') =>
    ({ id, xyz:[x,y,z], layer, material:'water', until:9, links })
  const actor = (id, feet, grounded=true) => ({ id, feet, grounded, alive:true })
  return {
    id:'spring-7', at:2.5, origin:'a', direct:'wolf-1',
    cells:[c('a',0,1,0,['b','e']), c('b',1,1,0,['a','c']),
      c('c',1,1.1,1,['b']), c('d',2,1,1,[]), c('e',0,0,0,['a'],'river')],
    actors:[actor('wolf-1',['a','b']), actor('wolf-2',['c','c']),
      actor('moth',['c'],false), actor('goblin',['d']), actor('under-bridge',['e'])]
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(conduct(example()), null, 2))
