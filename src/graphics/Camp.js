import { LIFT, STEP, TURN, mul, plus } from './Mesh.js';

const wood=0xad653b, end=0xffbf72, dark=0x66382c, iron=0x42536a, silver=0xa6bfc2;
const cream=0xffeac0, red=0xdc4830, gold=0xffc045;
const diagonal=Math.PI/4;

export function flame(m,phase) {
  const sway=Math.sin(phase*2.1)*3;
  for (let i=-1;i<=1;i++) {
    const base=[i*6,7,i===0?2:-2];
    const r=i===0?11:6;
    m.beam(base,plus(base,[sway-i*2,r*2.8+2*(phase%3),1]),r,0,0xff6621,7);
    m.beam(plus(base,[0,0,4]),plus(base,[sway,r*1.94,6]),r*.86,0,0xffdb35,6);
  }
  m.oval([0,13,10],[5,8,4],0xfff89e);
  m.oval([sway+3,38+phase,0],[1.7,2.4,1.7],gold,5,3);
}

function campfire(m,phase) {
  for (let i=0;i<10;i++) {
    const a=TURN*i/10;
    m.oval([19*Math.cos(a),3,19*Math.sin(a)],[6,5,6],i%2?iron:0x728092,6,3);
  }
  for (const a of [-.74,.74]) m.at([0,0,0],a,()=>{
    m.beam([-16,7,0],[16,7,0],4.5,4.5,dark);
    m.beam([15,7,0],[17,7,0],4,4,end);
  });
  flame(m,phase);
}

function tent(m,lit) {
  m.at([0,0,0],diagonal,()=>{
    m.box([0,2,0],[103,4,106],dark);
    const top=[0,79,53];
    m.tri([-53,3,53],[53,3,53],top,lit?0xffb43f:0x583539);
    m.tri([-53,3,-53],[53,3,-53],[0,79,-53],cream);
    for (const s of [-1,1]) {
      const p=(n,z)=>[s*53*n,79-76*n,z];
      // Alternating canvas panels, border stripes and open door flaps.
      for (const [a,b,c] of [[0,.62,cream],[.62,.67,red],[.67,.74,cream],[.74,.94,red],[.94,1,cream]]) {
        m.quad(p(a,-55),p(a,55),p(b,55),p(b,-55),c);
      }
      for (const z of [-55,55]) {
        m.beam(p(0,z),p(1,z),2,2,wood);
        m.beam(p(.48,z),[s*63,2,z+Math.sign(z)*9],1,1,cream,4);
        m.beam([s*63,0,z+Math.sign(z)*9],[s*64,10,z+Math.sign(z)*9],2,2,dark);
      }
      m.tri([0,75,54],p(1,54),[s*31,3,56],0xfac686);
      m.beam([0,75,56],[s*31,3,56],2,2,end);
      if (lit) m.oval([s*15,13,54],[7,9,3],gold);
    }
    m.beam([0,79,-59],[0,79,60],2.6,2.6,wood);
    m.beam([0,78,49],[0,101,49],1.7,1.7,dark);
    m.tri([0,100,49],[0,87,49],[0,94,74],red);
  });
}

function barrier(m,key) {
  const wire=key.startsWith('build_wire'), mask=Number(key.split('_').pop());
  m.beam([0,0,0],[0,37,0],wire?3.4:6,wire?3.4:5,wire?iron:wood,6);
  m.beam([0,37,0],[0,wire?39:43,0],wire?3.8:5,wire?3:0,wire?silver:end,6);
  if (!wire) m.beam([0,27,0],[0,31,0],6.1,6.1,0xf0b960);
  for (const [i,a] of [diagonal,diagonal+Math.PI,-diagonal,-diagonal+Math.PI].entries()) {
    if (!(mask & (1<<i))) continue;
    m.at([0,0,0],a,()=>{
      for (const h of [12,27]) {
        m.box([0,h,STEP/4],[wire?1.8:5,wire?1.8:7,STEP/2+.15],wire?silver:wood);
        if (wire) for (const j of [-1,1]) m.beam([0,h-5,15-j*4],[0,h+5,15+j*4],1.35,.3,iron,4);
      }
    });
  }
}

function gate(m,key,index) {
  m.at([0,0,0],key.endsWith('col')?diagonal:-diagonal,()=>{
    for (const s of [-1,1]) {
      m.box([0,21,s*25],[8,42,8],dark);
      m.box([0,43,s*25],[10,4,10],end);
    }
    m.at([0,0,-21],index*Math.PI/6,()=>{
      for (const z of [5,16,27,38]) m.box([0,19,z],[4,32,9],wood);
      for (const y of [9,30]) m.box([0,y,21],[7,5,43],end);
      m.beam([0,9,2],[0,30,39],3.5,3.5,dark,4);
      m.oval([4,20,36],[3,3,3],gold,5);
    });
  });
}

function tower(m,gun) {
  const h=(gun?87.5:105)/LIFT;
  const k=gun?iron:wood;
  m.at([0,0,0],diagonal,()=>{
    for (const x of [-1,1]) for (const z of [-1,1]) {
      m.beam([x*22,0,z*22],[x*18,h-13,z*18],5,4.5,k,6);
      for (const y of [6,h-28,h-12]) m.box([x*20,y,z*20],[10,5,10],gun?silver:dark);
    }
    for (const s of [-1,1]) {
      m.beam([-20,12,s*21],[20,h-23,s*19],3,3,k);
      m.beam([20,12,s*21],[-20,h-23,s*19],3,3,k);
      m.beam([s*21,12,-20],[s*19,h-23,20],3,3,k);
      m.beam([s*21,12,20],[s*19,h-23,-20],3,3,k);
    }
    for (const y of [h*.45,h-14]) m.box([0,y,0],[50,5,50],k);
    const w=gun?55:68;
    m.box([0,h-9,0],[w,9,w],gun?0x60718a:0xc37d45);
    m.box([0,h-14,0],[w+2,3,w+2],dark);
    for (let i=-2;i<=2;i++) m.box([0,h-4,i*w/5],[w,2,w/5-.8],gun?0x75929e:end);
    m.beam([0,h-4,0],[0,h+1,0],13,10,iron,8);
    m.box([w/2,h-17,w/2],[7,12,7],gold);
  });
}

function turret(m,gun,index,frame) {
  m.shadow=false;
  m.at([0,0,0],Math.PI/2-index*TURN/16,()=>{
    m.oval([0,5,0],[10,10,11],gun?iron:wood);
    if (gun) {
      m.beam([0,9,-10],[0,9,34],7,4.4,iron,9);
      for (const z of [11,30]) m.beam([0,9,z],[0,9,z+3],5.5,5.5,gold,9);
      m.beam([0,9,34],[0,9,35],3,3,0x1a2634,8);
    } else {
      m.box([0,10,6],[6,6,46],dark);
      for (const s of [-1,1]) {
        m.beam([0,11,20],[s*24,11,9],3.6,1.8,wood);
        m.beam([s*24,11,9],[0,11,frame.startsWith('load')?-11:18],.8,.8,cream,4);
      }
      if (frame.startsWith('load')) {
        m.beam([0,13,-11],[0,13,38],1.6,1.6,cream);
        m.beam([0,13,35],[0,13,42],4,0,silver,5);
      }
    }
  });
}

function crop(m,key,stage) {
  if (key==='farm_soil') {
    m.shadow=false;
    const dirt=stage?0x623729:0xb97342;
    m.at([0,1.7,0],diagonal,()=>{
      m.box([0,0,0],[54,3,54],mul(dirt,.7));
      for (let i=-2;i<=2;i++) m.box([10*i,2,0],[8.6,3,52],dirt);
    });
    return;
  }
  if (!stage) {
    for (const x of [-12,0,12]) m.oval([x,6,2],[3,2,2],cream,5,3);
    return;
  }
  const corn=key==='crop_corn', pumpkin=key==='crop_pumpkin';
  for (const x of [-12,10]) {
    const h=corn?stage*19:stage*6;
    m.at([x,5,x*.4],.34,()=>{
      m.beam([0,0,0],[0,h,0],2,1,0x487c32);
      for (let j=0;j<4;j++) {
        const t=j*Math.PI*.53;
        m.beam([0,h*j/5,0],[Math.cos(t)*11,h*(j/5+.52),Math.sin(t)*11],4.7,0,j%2?0x72bd3a:0x408f3a,5);
      }
      if (stage<2) return;
      if (pumpkin) {
        m.oval([0,6,6],[stage*4,stage*3,stage*4],stage===3?0xff8320:0x92b724,10,5);
        m.beam([0,11,6],[0,19,6],2.5,1.8,0x486432);
      } else if (corn) {
        m.oval([3,h*.68,4],[5,11,5],stage===3?0xffcf38:0x94c02f);
        m.beam([0,h-2,0],[2,h+9,1],2,0,end);
      } else m.beam([0,1,3],[0,stage*4,3],2,6,0xff701e);
    });
  }
}

function boat(m,ship) {
  const w=ship?99:35, d=ship?35:16, h=ship?38:13;
  m.at([0,-3,0],-.17,()=>{
    m.oval([0,6,0],[w,h,d],dark,12,5);
    m.oval([0,h*.58,0],[w,h*.68,d],wood,12,5);
    m.oval([0,h*.93,0],[w*.94,h*.32,d*.92],gold,12,5);
    m.oval([0,h,0],[w*.9,h*.3,d*.86],dark,12,5);
    if (!ship) {
      for (const x of [-14,0,14]) m.box([x,17,0],[6,2,26],end);
      return;
    }
    m.box([53,60,0],[45,28,41],dark);
    m.box([53,77,0],[50,6,46],red);
    for (let i=-3; i<=3;i++) m.oval([i*18,24,33-Math.abs(i)*3],[5,5,3],iron,6);
    for (const x of [-37,36]) {
      const y=x<0?191:155;
      m.beam([x,37,0],[x,y+13,0],4,2,wood);
      for (const k of [0,1]) {
        const w=k?37:27, h=y-k*45;
        m.beam([x-w-3,h,0],[x+w+3,h,0],2,2,wood);
        m.quad([x-w,h,0],[x+w,h,0],[x+w+5,h-26,13],[x-w,h-26,13],cream);
        m.quad([x-w,h-26,13],[x+w+5,h-26,13],[x+w,h-41,6],[x-w,h-41,6],k?red:cream);
      }
    }
    m.box([-17,209,0],[41,24,2],0x252437);
    m.oval([-18,211,1],[7,7,3],cream);
    for (const x of [-21,-15]) m.oval([x,212,4],[1.7,2,1],dark,5,3);
    m.box([-18,205,2],[8,5,3],cream);
    m.box([-35,67,25],[8,14,8],gold);
  });
}

export function camp(m,key,frame,index) {
  if (key==='build_campfire') campfire(m,index);
  else if (key.startsWith('build_tent')) tent(m,key.endsWith('_lit'));
  else if (/^build_(fence|wire)_/.test(key)) barrier(m,key);
  else if (key.startsWith('build_gate')) gate(m,key,index);
  else if (key.endsWith('tower')) tower(m,key==='build_guntower');
  else if (key.startsWith('turret_')) turret(m,key==='turret_gun',index%16,frame);
  else if (key==='farm_soil' || key.startsWith('crop_')) crop(m,key,index);
  else if (key==='obj_ship'||key==='obj_rowboat') boat(m,key==='obj_ship');
  else return false;
  return true;
}
