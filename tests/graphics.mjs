// Run with Node 22.12+ from the project root using node --test tests/graphics.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelFor } from '../src/graphics/Models.js';
import { createIsland } from '../src/graphics/Island.js';
import { STRIDE } from '../src/graphics/Mesh.js';
import { installWorld3D } from '../src/graphics/World3D.js';

const read = path => JSON.parse(readFileSync(new URL('../'+path, import.meta.url), 'utf8'));
const map = read('data/map.json');
const { assets } = read('assets/manifest.json');
const flat = new Set(['build_rug', 'deco_rug_persian', 'deco_rug_round', 'deco_rug_runner']);

function check(model, label) {
  assert.ok(model, label);
  assert.ok(model.data.length > 0 && model.data.length % (STRIDE * 3) === 0, label);
  assert.ok(model.data.every(Number.isFinite), label);
  assert.ok(model.left < model.right && model.top < model.bottom, label);
}

test('the world manifest has geometry for each object and animation pose', () => {
  for (const [key, asset] of Object.entries(assets)) {
    if (!/^(obj_|char_|crop_|farm_soil|turret_|ug_|build_|deco_)/.test(key)) continue;
    for (const [index,frame] of (asset.frames || ['']).entries()) {
      const m = modelFor(key,frame,index);
      if (flat.has(key)) assert.equal(m,null,key);
      else check(m,key+'/'+frame);
    }
  }
});

test('terrain covers the whole walkable island including viewport margins', () => {
  const parts = createIsland(map);
  for (const part of parts) check(part,'island');
  const ranges = [Infinity,-Infinity,Infinity,-Infinity];
  for (const {data} of parts) for (let i=0; i<data.length; i+=STRIDE) {
    const c = (data[i+2]+data[i])/80, r = (data[i+2]-data[i])/80;
    ranges[0] = Math.min(ranges[0],c);
    ranges[1] = Math.max(ranges[1],c);
    ranges[2] = Math.min(ranges[2],r);
    ranges[3] = Math.max(ranges[3],r);
  }
  map.terrain.forEach((row,r)=>row.forEach((type,c)=>{
    if (type) assert.ok(c-22.5>ranges[0] && c+22.5<ranges[1] && r-22.5>ranges[2] && r+22.5<ranges[3]);
  }));
});

test('the canvas renderer and the 2D override never allocate 3D buffers', () => {
  globalThis.location = { search:'' };
  try {
    assert.equal(installWorld3D({game:{renderer:{}}}),null);
    location.search = '?view=2d';
    assert.equal(installWorld3D({game:{renderer:{gl:{}}}}),null);
  } finally { delete globalThis.location; }
});
