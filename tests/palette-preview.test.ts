import test from 'node:test'
import assert from 'node:assert/strict'
import {compilePreview} from '../src/utils/palettePreview.ts'

const p = 227*454+227
const base = Buffer.alloc(454*454*3)
base.fill(255,3*p+6,3*p+9)
const mask = Buffer.alloc(12)
mask.writeUInt32LE(p*3)
mask.writeUInt16LE(6,4)
mask.set([255,255,255,128,107,96],6)
const preview = {pending:false as const,base:base.toString('base64'),layers:[mask.toString('base64'),'']}
const decode = (s:string) => Uint8Array.from(Buffer.from(s,'base64')).buffer
test('Studio mask respects coverage, empty slots, fixed white neighbours and reset', () => {
  const layers = compilePreview(preview,2,decode)
  const target = new Uint8ClampedArray(454*454*4)
  layers.paint(target,['FF0000','00FF00'])
  assert.deepEqual([...target.slice(4*p,4*p+12)],[255,0,0,255,128,0,0,255,255,255,255,255])
  assert.equal(target[3],0)
  layers.paint(target,['FFFFFF','FFFFFF'])
  assert.equal(target[4*p+1],255)
  assert.deepEqual([...target.slice(4*p+4,4*p+7)],[128,107,96])
  assert.equal(layers.matched,1)
})
test('incomplete or mismatched layers are rejected', () => {
  assert.throws(()=>compilePreview(preview,1,decode))
  assert.throws(()=>compilePreview({...preview,layers:[mask.subarray(0,7).toString('base64')]},1,decode))
})
