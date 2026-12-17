import { mul, plus, random, TURN } from './Mesh.js';

const bark = 0x874d31, barkLight = 0xb9713f;
const crowns = {
  a1: [0x368752,0x70bd42,0xbada49], a2: [0x2b8752,0x63b943,0x99d946],
  a3: [0x348448,0x76bf39,0xc9dd43], b1: [0x237e58,0x40a954,0x83ce50],
  b2: [0x277860,0x46ac62,0x8cce42], w1: [0xc34d32,0xf57a2e,0xffb725],
};

function trunk(m,h) {
  m.beam([0,-2,0],[0,h,0],8.5,4.5,bark,8);
  for (let i=0;i<5;i++) {
    const a=i*TURN/5;
    m.beam([0,14,0],[14*Math.cos(a),0,14*Math.sin(a)],4.6,1.5,bark,5);
  }
  m.beam([0,h*.6,0],[-17,h+7,1],4.1,2,bark,5);
  m.beam([0,h*.65,0],[18,h,-3],4,2,barkLight,5);
}

function tree(m,id,rng) {
  const [low,mid,high]=crowns[id], h = (id==='w1'?46:50)+rng()*9;
  trunk(m,h);
  m.fx = 1;
  const width = id[0]==='b' ? .95 : 1.07;
  const clump = (p,r,c) => m.oval(p,[r*width,r*.93,r*.94],c,8,4,rng()*3);
  clump([1,h+10,0],32,low);
  for (let i=0; i<6; i++) {
    const a = i*TURN/6+.25+rng()*.23;
    const x = width*23*Math.cos(a), z = 21*Math.sin(a);
    clump([x,h+9+rng()*14,z],16+rng()*7,mul(mid,1.03-x*.005-rng()*.09));
  }
  clump([-4,h+31,-4],26,mid);
  clump([-12,h+30+rng()*10,3],19,high);
  clump([10,h+29+rng()*11,5],17,mul(high,.94));
  // A scattering of sunlit leaf tips breaks up the large facets.
  for (let i=0;i<12;i++) {
    const a=rng()*TURN, r=rng()*18+11, x=r*Math.cos(a), z=r*Math.sin(a);
    const p=[x,h+48-r*.60+rng()*5,z];
    m.oval(p,[4.8,2.5,3.2],mul(high,.94+rng()*.12),5,3);
  }
}

function pine(m,id) {
  const h = [0,105,117,98][id], k = h/110;
  trunk(m,36*k);
  m.fx=1;
  const colors = [0x167969,0x208864,0x36a56b,0x72bf59];
  for (let j=0;j<4;j++) {
    const w=(37-j*6)*k, y=(29+17*j)*k, n=10;
    const ring = (r,dy) => Array.from({length:n},(_,i)=>{
      const a=i*TURN/n+j*.53;
      return [Math.cos(a)*r, y+dy+(i%2?0:4*k), Math.sin(a)*r];
    });
    const a=ring(w*.45,-4), b=ring(w,2), c=ring(w*.87,10);
    m.join(a,b,mul(colors[j],.7));
    m.join(b,c,colors[j]);
    for (let i=0;i<n;i++) m.tri(c[i],c[(i+1)%n],[0,y+38*k,0],colors[j]);
  }
}

function palm(m,id,rng) {
  const bend=id===1?1:-1;
  const pos = i => [Math.sin(i*.21)*13*bend,i*10,Math.cos(i*.45)*6];
  for (let i=0;i<10;i++) {
    m.beam(pos(i),pos(i+1),8-i*.3,6.6-i*.29, i%2===0?barkLight:0xcb864c,8);
  }
  const top=pos(10);
  m.fx=1;
  for (let i=0;i<12;i++) {
    const a=i*TURN/12, s=i%2===1, radius=s?45:36;
    const col=s?0x29995a:0x8ccc37;
    m.at(top,a,()=>{
      const p=(j,w) => {
        const k=j/6;
        return [radius*k,Math.sin(k*2.94)*(s?18:25)-(s?19:-1)*k-Math.abs(w)*.45,w];
      };
      for (let j=0;j<6;j++) for (const sign of [-1,1]) {
        const width = sign*(s?10:8);
        const a = p(j,0), b = p(j+1,0), c = p(j+1,width*Math.sin((j+1)*Math.PI/6)), d=p(j,width*Math.sin(j*Math.PI/6));
        m.quad(a,b,c,d,mul(col,.87+.06*j+.08*rng()));
        if (j>0 && j<5) m.tri(d,c,plus(d,[8,-5,sign*2]),col);
      }
    });
  }
  for (let i=-1;i<=1;i++) m.oval(plus(top,[i*7,-4+Math.abs(i)*2,6]),[5,6,5],0x99552c);
}

function bush(m, picked, rng) {
  m.fx=1;
  for (let i=0;i<6;i++) {
    const a=TURN*i/6;
    m.oval([Math.cos(a)*16,10+rng()*4,Math.sin(a)*10],[14,13,13],
      i%2?0x268458:0x429a43,7,4);
  }
  m.oval([-1,21,1],[19,13,16],0x77b941);
  for (let i=0;i<15;i++) {
    const a = rng()*Math.PI, r=12+rng()*15, x=Math.cos(a)*r, z=Math.sin(a)*r*.82;
    const p=[x,29-r*.36+rng()*5,z];
    m.oval(p,[4.3,3.7,3.6],0x9bce3c,5,3);
    if (!picked && i%2===0) {
      m.oval(plus(p,[1,1.2,3]),[3.3,3.4,3.4],0xe42f54,6,4);
      m.oval(plus(p,[-2,2.8,2]),[2.5,2.6,2.5],0xff4b47,6,3);
    }
  }
}

function rocks(m,r,ore,rng) {
  const color=ore?0x59586b:0x8995a1;
  for (let i=0;i<5;i++) {
    const a = i*1.69;
    const k = i===0 ? 1 : .31+rng()*.26;
    const size = r*k;
    m.oval([i===0?-2:Math.cos(a)*r*.88,size*.45,i===0?-4:Math.sin(a)*r*.61],
      [size,size*(i?.78:.91),size*.82],mul(color,.88+rng()*.28),6,4,rng()*6);
  }
  if (ore) for (let i=-1;i<=1;i++) {
    const p=[i*r*.49,r*(1-.2*Math.abs(i)),r*.31];
    const tip=plus(p,[i*6,r*.53,2]);
    m.beam(p,tip,7,5,0xd87844,5);
    m.beam(tip,plus(tip,[0,4,0]),5,0,0xffbb68,5);
  }
}

export function nature(m,key) {
  const id=key.split('_').pop();
  const rng=random([...key].reduce((v,c)=>v*31+c.charCodeAt(0),0));
  if (key.startsWith('obj_tree_')) tree(m,id,rng);
  else if (key.startsWith('obj_palm_')) palm(m,+id,rng);
  else if (key.startsWith('obj_pine_')) pine(m,+id);
  else if (key.startsWith('obj_bush_')) bush(m,id==='picked',rng);
  else if (key.startsWith('obj_rock_')) rocks(m,{s:17,m:23,l:30}[id],false,rng);
  else if (key.startsWith('obj_iron_')) rocks(m,id==='1'?22:27,true,rng);
  else if (key==='obj_rubble') rocks(m,9,false,rng);
  else if (key==='obj_stump') {
    m.beam([0,0,0],[0,14,0],15,12,bark,9);
    m.beam([0,14,0],[0,15,0],10,10,0xffce89,9);
    m.beam([0,15,0],[0,15.5,0],5,5,0xd08b4c,8);
  } else return false;
  return true;
}
