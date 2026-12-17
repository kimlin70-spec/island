import { Mesh, rgb, mul, plus, random, TURN } from './Mesh.js';

const grass = 0x9ed765, forest = 0x71b965, beach = 0xffdb90;
const palette = [beach, beach, grass, forest, 0xd8ac68, 0xbc8e68].map(rgb);
const flowers = [0xfff9ce, 0xffb72e, 0xfe8272, 0xc89cf4];

// The mesh extends past the island so camera bounds never expose a seam.
// At a tile centre the sample is the same tile that pathfinding uses.
function surface(map, col, row) {
  let r=0, g=0, b=0, water=0, weight=0;
  const c = Math.round(col), t = Math.round(row);
  for (let j=t-1; j<=t+1; j++) for (let i=c-1; i<=c+1; i++) {
    const d = (col-i)**2 + (row-j)**2;
    if (d > 1.65) continue;
    const k = Math.max(0,1-d/1.65)**2.8;
    const type = map.terrain[j]?.[i] || 0;
    weight += k;
    if (!type) water += k;
    const color = palette[type];
    r+=color[0]*k; g+=color[1]*k; b+=color[2]*k;
  }
  const sea = water/weight;
  let deep=0;
  if (sea>.8) {
    // Nearest land distance for the lagoon gradient.
    deep = 25;
    for (let j=t-5;j<=t+5;j++) for (let i=c-5;i<=c+5;i++) {
      if (map.terrain[j]?.[i]) deep=Math.min(deep,(i-col)**2+(j-row)**2);
    }
    deep = Math.min(1,Math.max(0,(Math.sqrt(deep)-1.25)/4));
  }
  const x = (col-row)*40, z = (col+row)*40;
  const waves = Math.sin(col*1.7+row*.6) + Math.cos(row*1.28-col*.29);
  const shade = (.99+waves*.023)/weight;
  // Negative material values carry the interpolated shoreline into the shader.
  return { p:[x, waves*.85 - 8*Math.max(0,sea-.4), z],
    color:[r*shade,g*shade,b*shade], material:-1-sea-deep };
}

function sprinkle(m,x,z,kind,rng) {
  const sand = kind===1 || kind===4 || kind===5;
  m.fx = 2;
  if (sand) {
    const color = kind===1 ? 0xdba467 : 0x88654b;
    const size=1.2+rng()*3.8;
    m.oval([x,.6,z],[size,size*.54,size*.8],rng()>.6?0xffe9b6:color,5,3);
    if (kind===1 && rng()<.057) {
      // Little coral sea stars on the tide line.
      for (let k=0; k<5; k++) {
        const a=k*TURN/5;
        m.tri([x+Math.sin(a)*2,2,z-Math.cos(a)*2],
          [x+Math.cos(a)*8,1,z+Math.sin(a)*8],[x-Math.sin(a)*2,2,z+Math.cos(a)*2],0xf57d4a);
      }
    }
    return;
  }
  const h = 3.5 + rng()*6;
  const tone = kind===3 ? 0x438f50 : 0x68ac43;
  for (let i=-1; i<=1; i++) {
    const a=x+i*2, d=z+rng()*5;
    m.tri([a-1.9,-1,d],[a+1.9,-1,d],[a+i*4,h*(.5+rng()*.66),d+2],mul(tone,.9+rng()*.38));
  }
  if (rng()<.13) {
    const tint = flowers[Math.floor(rng()*flowers.length)];
    m.beam([x,0,z],[x,h,z],.7,.45,0x479052,3);
    m.oval([x,h,z],[3.6,2.6,3.4],tint,5,3);
    m.oval([x,h+2,z+.5],[1.6,1.3,1.6],0xffb327,4,3);
  }
}

export function createIsland(map) {
  const rng = random(592), parts=[], grid=new Map();
  // Every adjoining block reads the same vertices, including their irregular offsets.
  function sample(i,j) {
    const key = i*1000+j;
    if (!grid.has(key)) {
      const warp = (x,y) => .10*Math.sin(.87*x+1.9*y)+.065*Math.cos(1.37*x-.67*y);
      grid.set(key,surface(map,i/2+warp(i,j), j/2+warp(j,-i)));
    }
    return grid.get(key);
  }
  function facet(m,a,b,c) {
    const k=.966+rng()*.058;
    for (const v of [a,b,c]) m.vertex(v.p,mul(v.color,k),v.material);
  }
  // At zoom 1.2 a corner of the view extends 22.5 tiles from the player.
  // Render the outer ocean as solid quads instead of densely tessellating it.
  for (let r=-16; r<map.rows+16; r+=8) for (let c=-16; c<map.cols+16; c+=8) {
    const m = new Mesh();
    if (r < -8 || c < -8 || r >= map.rows+8 || c >= map.cols+8) {
      // Follow every vertex along the shared boundary to avoid T-junctions.
      const centre=sample(c*2+8,r*2+8);
      for (let j=0;j<16;j++) {
        const i=2*c+j, k=2*r+j;
        for (const x of [c*2,c*2+16]) facet(m,centre,sample(x,k),sample(x,k+1));
        for (const z of [r*2,r*2+16]) facet(m,centre,sample(i,z),sample(i+1,z));
      }
      parts.push(m.finish());
      continue;
    }
    for (let j=2*r; j<2*r+16; j++) for (let i=2*c; i<2*c+16; i++) {
      const a=sample(i,j), b=sample(i+1,j), d=sample(i,j+1), e=sample(i+1,j+1);
      if (rng()>.5) { facet(m,a,b,e); facet(m,a,e,d); }
      else { facet(m,a,b,d); facet(m,b,e,d); }
    }
    for (let j=r; j<r+8; j++) for (let i=c; i<c+8; i++) {
      const kind = map.terrain[j]?.[i];
      if (!kind) continue;
      const count = Math.floor(rng()*(kind===3?5:kind===2?4:2.5));
      for (let n=0; n<count; n++) {
        const [x,,z] = plus([(i-j)*40,0,(i+j)*40],[(rng()-.5)*38,0,(rng()-.5)*38]);
        sprinkle(m,x,z,kind,rng);
      }
    }
    parts.push(m.finish());
  }
  return parts;
}
