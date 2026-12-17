import { STEP, LIFT, TURN, mul, plus } from './Mesh.js';
import { flame } from './Camp.js';

const diagonal=Math.PI/4, half=STEP/2, top=95/LIFT;
const wood=0xaf6638, oak=0xd28b4d, trim=0x7e492f, dark=0x4b302e;
const stone=0x8a7882, iron=0x544652, gold=0xffbc44, ivory=0xffebbc;

function tile(m,key) {
  m.shadow=false;
  if (key==='ug_pillar') {
    m.beam([0,0,-38],[0,top,-38],5,4,trim);
    return;
  }
  if (key.startsWith('ug_cut_') || key.startsWith('ug_edge_')) {
    const edge=key.startsWith('ug_edge');
    const h=edge?9:34, tint=edge?(key.endsWith('stone')?stone:wood):0x624336;
    m.at([0,0,0],key.includes('_l')?-diagonal:diagonal,()=>{
      m.box([0,-h/2,half-1+(edge ? .6 : 0)],[STEP,h,2],tint);
    });
    return;
  }
  m.at([0,0,0],diagonal,()=>{
    if (key==='ug_cap') {
      m.box([0,top-3,0],[STEP,6,STEP],0x79513c);
      for (const x of [-1,1]) m.oval([x*13,top,7*x],[10,4,10],0x81593d,6,3);
      return;
    }
    const alt=key.endsWith('2');
    if (key.includes('oak')||key.includes('walnut')) {
      m.box([0,-2,0],[STEP,3,STEP],dark);
      const k=key.includes('oak')?oak:trim;
      for (let i=-2;i<=2;i++) m.box([0,-1,i*STEP/5],[STEP-.75,2,STEP/5-.7],mul(k,1+(i%3)*.035+(alt ? .07 : 0)));
    } else if (key.includes('stone')) {
      m.box([0,-2,0],[STEP,3,STEP],iron);
      for (const x of [-1,1]) for (const z of [-1,1]) m.box([x*half/2,-1,z*half/2],[half-1.2,2,half-1.2],mul(stone,1+.05*x*z));
    } else {
      m.box([0,-2,0],[STEP,4,STEP],alt?0xc58c60:0xc18a5d);
      for (const i of [-1,1]) m.oval([15*i,.1,alt?9:18*i],[4,1.6,2.8],0x996843,6,3);
    }
  });
}

function mushroom(m,p,h) {
  m.beam(p,plus(p,[0,h,0]),h*.22,h*.16,ivory,6);
  m.oval(plus(p,[0,h,0]),[h*.6,h*.37,h*.6],0xdf4c39,8,4);
  m.oval(plus(p,[-h*.16,h*1.25,h*.2]),[1.9,1.5,1.9],ivory,5,3);
}

// Walls are anchored on the adjacent dug tile. Their front plane is the
// back edge of that diamond. Keeping this plane exact also keeps digging aligned.
function wall(m,key) {
  m.shadow=false;
  const kind=key.split('_').pop();
  m.at([0,0,0],key.includes('_l_')?diagonal:-diagonal,()=>{
    const z=-half;
    m.box([0,top/2,z-2],[STEP,top,4],kind==='plaster'?ivory:dark);
    if (kind==='wood') {
      for (let i=-2;i<=2;i++) m.box([i*STEP/5,top/2,z+.7],[STEP/5-.8,top,2],i%2?wood:oak);
      for (const y of [4,top-4]) m.box([0,y,z+2],[STEP,6,4],trim);
    } else if (kind==='plaster') {
      for (const y of [6,top-3]) m.box([0,y,z+.5],[STEP,5,2],oak);
    } else {
      for (let j=0;j<6;j++) {
        const y=top*(j+.5)/6;
        const len=j%2?STEP*.32:STEP*.61;
        const tint=kind==='iron'?0x696572:kind==='b'?0x906045:0x9f6b48;
        m.box([(len-STEP)/2,y,z],[len-.45,top/6-.5,3],mul(tint,.9+j*.04));
        m.box([len/2,y,z],[STEP-len-.45,top/6-.5,2],mul(tint,.86+(j%3)*.08));
      }
      if (kind==='iron') for (let i=-2;i<=2;i++) {
        const p=[i*10,56+i*10,z+2];
        m.beam(p,plus(p,[-3,10,5]),7,4,0xe2834a,5);
        m.beam(plus(p,[-3,10,5]),plus(p,[-3,14,6]),4,0,0xffc983,5);
      }
      if (kind==='mush') for (let j=0;j<3;j++) mushroom(m,[j*12-15,10+15*j,z+4],12);
    }
  });
}

function hatch(m,frame) {
  m.at([0,0,0],diagonal,()=>{
    m.box([0,2,0],[49,5,49],dark);
    m.box([0,5,0],[39,2,39],0x271d27);
    for (const x of [-21,21]) m.box([x,6,0],[5,5,46],oak);
    for (const z of [-21,21]) m.box([0,6,z],[46,5,5],oak);
    if (frame==='open') {
      m.box([0,24,-19],[38,37,4],wood);
      for (const y of [13,34]) m.box([0,y,-16],[37,4,3],iron);
    } else if (frame==='broken') {
      for (const x of [-16,16]) m.box([x,8,0],[6,4,35],wood);
      for (const i of [-1,1]) m.beam([i*14,9,-13],[i*5,15,-12],4,2,oak,5);
    } else {
      for (let i=-2;i<=2;i++) m.box([i*7.5,7,0],[7,3,37],i%2?wood:oak);
      for (const z of [-13,13]) m.box([0,9,z],[36,2,4],iron);
      m.oval([0,10,2],[6,3.5,4],gold);
      if (frame==='damaged') {
        m.beam([5,10,-18],[-7,11,5],2,2,dark);
        m.beam([-7,11,5],[1,11,17],2,1.5,dark);
      }
    }
  });
}

function chest(m,key,open) {
  const treasure=key==='deco_treasure', crate=key==='obj_seed_crate';
  const band=treasure?gold:crate?oak:iron;
  m.at([0,0,0],-.44,()=>{
    m.box([0,12,0],[44,24,32],trim);
    m.box([0,24,0],[40,1,28],dark);
    for (const h of [5,13,21]) m.box([0,h,0],[45,6.8,33],treasure?0xaa3531:wood);
    for (const x of [-15,15]) m.box([x,12,0],[4,25,35],band);
    if (open) {
      m.box([0,36,-15],[46,26,6],wood);
      for (const x of [-15,15]) m.box([x,36,-15],[4,26,8],band);
      if (treasure) for (let i=-2;i<=2;i++) m.oval([i*7,25,1],[5,4+i%2,6],gold);
    } else {
      m.box([0,28,0],[46,9,34],oak);
      for (const x of [-15,15]) m.box([x,28,0],[4,10,36],band);
    }
    if (crate) {
      m.box([0,13,18],[20,17,2],ivory);
      for (const i of [-1,1]) m.beam([0,9,20],[i*6,19,20],3,0,0x529e40);
    } else m.box([0,22,18],[7,10,3],gold);
  });
}

function bed(m,sleep) {
  m.at([0,0,0],diagonal,()=>{
    m.box([0,10,0],[48,15,103],trim);
    for (const z of [-50,50]) m.box([0,z<0?20:12,z],[50,z<0?40:24,5],wood);
    m.box([0,19,0],[45,10,96],ivory);
    m.oval([0,26,-30],[20,6,13],0xffefca);
    if (sleep) {
      m.oval([0,34,-23],[15,14,15],dark);
      m.oval([0,37,-18],[13,12,12],0xffc08b);
      for (const x of [-5,5]) m.oval([x,45,-9],[3,1,1.3],dark);
    }
    m.box([0,sleep?28:23,15],[48,sleep?19:8,65],0x379895);
    for (const z of [-12,36]) m.box([0,sleep?29:24,z],[49,sleep?20:9,5],ivory);
  });
}

function fireplace(m,index) {
  m.at([0,0,0],diagonal,()=>{
    m.box([0,54,-22],[36,108,11],stone);
    m.box([0,27,-13],[50,54,22],0xac7968);
    m.box([0,20,-1],[32,36,5],0x291c24);
    for (const x of [-21,21]) for(let j=0;j<4;j++) m.box([x,6+j*12,0],[11,11,9],stone);
    m.box([0,45,-2],[54,10,13],0x9d8a83);
    m.box([0,54,-8],[56,7,32],wood);
    m.box([0,3,4],[52,6,26],stone);
    if (index>0) flame(m,index);
    else m.beam([-13,7,5],[13,7,5],3,3,dark);
  });
}

function lamp(m,on) {
  m.beam([-8,0,0],[-8,66,0],3,3,wood);
  m.box([2,65,0],[28,4,4],trim);
  m.beam([11,55,0],[11,65,0],1.5,1.5,iron);
  m.box([11,47,0],[12,17,12],on?0xffdf69:iron);
  for (const h of [38,56]) m.box([11,h,0],[15,3,15],dark);
  for (const x of [5,17]) m.box([x,47,6],[1.5,18,1.5],iron);
}

function table(m,small) {
  const h=small?14:28, w=small?19:40;
  m.at([0,0,0],diagonal,()=>{
    for (const x of [-1,1]) for (const z of [-1,1]) m.box([x*w*.36,h/2,z*w*.36],[5,h,5],trim);
    m.box([0,h,0],[w,5,w],wood);
    m.box([0,h+2,0],[w+1,2,w+1],oak);
  });
}

function candle(m,on) {
  m.beam([0,0,0],[0,13,0],3.1,3.1,ivory,7);
  if (on) m.beam([0,13,0],[1,24,0],3.8,0,0xffbc28,7);
}

// All four wall pieces use the same local frame. The sprite's flipX
// reflects the whole frame onto the opposite wall.
function wallArt(m,key) {
  m.shadow=false;
  m.at([0,0,0],diagonal,()=>{
    if (key==='deco_wheel') {
      const rim=(i,r)=>[r*Math.cos(i*TURN/8),61+r*Math.sin(i*TURN/8),-19];
      for (let i=0;i<8;i++) {
        m.beam(rim(i,0),rim(i,22),1.6,1.6,oak);
        m.beam(rim(i,16),rim(i+1,16),2.4,2.4,wood);
      }
      m.oval([0,61,-18],[5,5,3],gold);
    } else if (key==='deco_flag') {
      m.box([0,61,-22],[40,35,2],0x27273d);
      m.box([0,79,-22],[47,3,3],oak);
      m.oval([0,66,-20],[8,7,2],ivory);
      m.box([0,61,-19],[8,5,2],ivory);
      for (const x of [-3,3]) {
        m.oval([x,67,-18],[2,2,1],dark,5,3);
        m.beam([x*4,50,-20],[-x*4,58,-20],1.2,1.2,ivory);
      }
    } else if (key==='deco_painting') {
      m.box([0,60,-22],[43,35,4],oak);
      m.box([0,60,-19],[36,28,2],0x62bed3);
      m.oval([8,68,-17],[4,4,1.5],gold);
      m.tri([-18,47,-17],[-6,68,-17],[8,47,-17],0x3c8266,true);
      m.tri([-7,47,-16],[8,62,-16],[18,47,-16],0x73ac4f,true);
    } else {
      m.box([0,59,-22],[41,32,2],ivory);
      for (const y of [43,75]) m.box([0,y,-21],[44,4,4],oak);
      for (let i=-2;i<=2;i++) m.oval([i*5,59+Math.sin(i)*4,-20],[1.6,1.4,1],trim,5,3);
      for (const x of [-4,4]) m.beam([11+x,58,-19],[11-x,67,-19],1.4,1.4,0xd6372d);
    }
  });
}

function decoration(m,key,frame) {
  if (['deco_wheel','deco_flag','deco_painting','deco_map'].includes(key)) {
    wallArt(m,key);
  } else if (key==='deco_barrel') {
    m.beam([0,0,0],[0,35,0],19,19,wood,10);
    for (const h of [4,27]) m.beam([0,h,0],[0,h+5,0],20,20,iron,10);
    m.beam([0,35,0],[0,36,0],16,16,oak,10);
  } else if (key==='deco_globe') {
    m.beam([0,0,0],[0,29,0],12,3,wood);
    m.oval([0,42,0],[19,19,19],0x37a3b4,12,7);
    for (const i of [-1,1]) m.oval([10*i,43-i*5,13],[6,9,4],0x8bb556);
    m.beam([-7,20,0],[7,63,0],2,2,gold);
  } else if (key==='deco_candelabra') {
    m.beam([0,0,0],[0,55,0],6,3,gold);
    for (const x of [-15,0,15]) {
      m.beam([0,33,0],[x,50,0],2.5,2.5,gold);
      m.at([x,x?50:56,0],0,()=>candle(m,frame!=='off'));
    }
  } else if (key==='deco_sconce' || key==='deco_shelf') {
    m.shadow=false;
    m.at([0,0,0],diagonal,()=>{
      if (key==='deco_sconce') {
        m.box([0,58,-19],[8,6,19],gold);
        m.at([0,61,-15],0,()=>candle(m,frame!=='off'));
      } else {
        m.box([0,50,-20],[44,5,14],oak);
        for (let i=-2;i<=2;i++) m.box([7*i,61,-19],[6,17+i,10],[0xd7593e,0x429187,gold][(i+2)%3]);
      }
    });
  } else return false;
  return true;
}

export function cave(m,key,frame,index) {
  if (key.startsWith('ug_wall_')) wall(m,key);
  else if (key==='ug_ladder') {
    for (const x of [-13,13]) m.beam([x,0,0],[x,161,-17],3,3,wood);
    for (let j=0;j<11;j++) m.box([0,7+15*j,-1.56*j],[32,4,5],oak);
  } else if (key==='build_burrow'||key==='ug_hole') hatch(m,frame);
  else if (key.startsWith('ug_')) tile(m,key);
  else if (['build_chest','obj_seed_crate','deco_treasure'].includes(key)) chest(m,key,frame==='open');
  else if (key==='build_bed') bed(m,frame==='sleep');
  else if (key==='build_lantern') lamp(m,frame==='on');
  else if (key==='build_fireplace') fireplace(m,index);
  else if (key==='build_stool'||key==='build_table') table(m,key==='build_stool');
  else if (key==='build_planter') {
    m.beam([0,0,0],[0,14,0],15,19,wood,9);
    m.beam([0,12,0],[0,16,0],20,20,oak,9);
    m.beam([0,16,0],[0,17,0],17,17,dark,9);
    if (index) for (const x of [-8,2,9]) mushroom(m,[x,17,x===2?-4:4],4*index+(x===2?4:0));
  } else if (key==='obj_loot') {
    m.oval([0,12,0],[15,14,13],oak);
    m.beam([0,21,0],[0,29,0],6,11,wood,8);
    m.beam([0,20,0],[0,24,0],7,7,gold);
    m.oval([0,12,12],[5,5,2],gold);
  } else return decoration(m,key,frame);
  return true;
}
