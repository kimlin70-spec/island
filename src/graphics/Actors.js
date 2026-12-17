import { mul, plus, STRIDE } from './Mesh.js';

const dark=0x302131, ivory=0xfff2d2, leather=0x6a392b, gold=0xffbd34;
const walk = {walk1:1,walk2:-1,walk3:0,walk4:0,climb1:1,climb2:-1};

// Each mesh is a pose in the existing animation timeline. Hand positions
// change with the tool, and the hit is still timed by Body and manifest.json.
function held(m,frame,p,hero) {
  const raised=/1$|attack0/.test(frame), low=/3$/.test(frame);
  const shaft=0x9a592d, blade=0xbad4dd;
  if (/gun|aim|shoot|reload/.test(frame)) {
    const tip=plus(p,[hero?25:30,frame==='gun2'||frame==='shoot'?7:2,0]);
    m.beam(plus(p,[-12,-3,0]),plus(p,[12,0,0]),4,3,shaft);
    m.beam(p,tip,3.7,3.1,0x374657,8);
    m.beam(plus(tip,[-3,0,0]),tip,3.6,3.6,gold,8);
  } else if (/water/.test(frame)) {
    const b=plus(p,[0,-6,0]);
    m.beam(plus(b,[0,-8,0]),plus(b,[0,6,0]),8,8,0x38a39f,9);
    m.beam(b,plus(b,[16,raised?6:-6,0]),3.5,2.5,0x68d8c7);
  } else if (/eat/.test(frame)) {
    m.oval(p,[4,5,4],0xff6533);
  } else if (/axe|hoe|pick/.test(frame)) {
    const tip=plus(p,raised?[2,21,-2]:low?[12,-13,0]:[20,0,1]);
    m.beam(plus(p,[-4,-3,0]),tip,2,2.2,shaft);
    if (/pick/.test(frame)) {
      for (const d of [-1,1]) m.beam(tip,plus(tip,raised?[d*13,-2,0]:[-2,d*13,0]),3.6,0,blade,5);
    } else {
      m.box(tip,raised?[13,7,5]:[6,14,5],0x637785);
      m.box(plus(tip,raised?[7,0,0]:[0,-7,0]),raised?[3,10,5]:[10,3,5],blade);
    }
  } else if (/dagger|attack/.test(frame)) {
    const tip=plus(p,raised?[5,23,0]:[hero?22:29,low?-6:5,0]);
    m.beam(p,tip,4.4,0,blade,4);
    m.box(p,raised?[10,2,5]:[2,11,5],gold);
  }
}

function head(m,frame,hero,zombie,pirate) {
  const skin=zombie?0x88c594:0xffc48c;
  const hair=zombie?0x294744:hero?0x572f27:0x492526;
  const band=pirate===2?0x227b94:0xc93134;
  m.oval([0,1,0],[17,16,16],skin,12,8);
  for (const d of [-1,1]) {
    m.oval([d*15,0,1],[3.7,4.4,3.2],skin,6,4);
    const eye=[d*6.4,2,14.6];
    const shut=frame==='blink'||frame==='hurt'||frame==='down'||/^die/.test(frame);
    m.oval(eye,[2.2,shut ? .65 : 3.5,1.55],zombie?0xffee6c:dark,7,4);
    if (!shut && !zombie) m.oval(plus(eye,[-.5,1.55,1.22]),[.82,.9,.86],0xffffff,5,3);
    m.oval([10*d,-1,12],[2.7,1.6,1.45],zombie?0x538874:0xf18a68,6,3);
    m.beam([5*d,7,14],[9*d,8,11],.92,1.1,hair,5);
  }
  m.oval([0,-2.6,15.4],[2.3,1.05,1.1],zombie?0x354438:0xb96047,6,3);
  m.oval([0,6,-4],[18,15,15.5],hair,10,6);
  for (const d of [-1,1]) m.oval([d*14,6,5],[3.8,7,5.4],hair,6,4);
  if (pirate) {
    m.oval([0,14,0],[19,9,18],band,10,5);
    m.beam([0,9.5,0],[0,13,0],18.7,19,ivory,12);
    m.beam([-5,1,15],[-15,10,6],1,1,dark,5);
    m.oval([-6.4,2,15],[4,4,2.6],dark,7,4);
    m.oval([-16,-3,4],[2,3.8,2],gold,5,4);
    if (pirate===3) {
      m.oval([0,20,0],[24,4,22],0x30273c,9,4);
      m.beam([0,20,0],[0,31,0],15,11,0x30273c,8);
      m.oval([0,25,14],[4.8,4.8,3],ivory);
    }
  } else {
    for (let i=-2;i<=2;i++) {
      const x=i*6;
      m.oval([x,14-i,10-.024*x*x],[6,6+(i===1?3:0),6],
        i<0?mul(hair,1.25):hair,7,4);
    }
    if (hero) {
      m.beam([-6,16,0],[-1,25,-4],6,0,hair);
      m.beam([1,16,1],[11,23,2],5,0,mul(hair,1.24));
    }
  }
}

function person(m,key,name) {
  const hero=key==='char_player', zombie=key==='char_zombie';
  const pirate=key.startsWith('char_pirate')?Number(key.slice(-1)):0;
  const back=/^b(?!link)/.test(name)||name.startsWith('climb');
  const f=name.replace(/^b(?!link)/,'');
  const gait=walk[f]||0, climbing=f.startsWith('climb');
  const passing=f==='walk3'?1:f==='walk4'?-1:0;
  const sit=f==='sit'||f==='crouch', hurt=f==='hurt';
  const bend=sit?9:hurt?5:0;
  const y=Math.abs(gait)*1.7+(f==='idle2'?1:0)-bend;
  const shirt=hero?0xeb4932:zombie?0x4e6883:pirate===2?0xf6d596:0x65447b;
  const skin=zombie?0x88c594:0xffc48c;
  const pants=hero?0x304e6a:zombie?0x544060:0x453241;
  const using=/dagger|axe|pick|hoe|water|gun|attack|aim|shoot|reload|eat/.test(f);
  // Turn the shoulders further than the head when reaching sideways.
  const yaw=back ? Math.PI-.55 : using ? .58 : .32;
  m.at([0,y,0],yaw,()=>{
    for (const i of [-1,1]) {
      const lift=passing===i?4:0;
      const knee=[i*5,12+lift,sit?12:i*gait*5+lift];
      const boot=[i*6,4-y+Math.max(0,i*gait)*(climbing?11:3)+lift,sit?16:i*gait*11];
      m.beam([i*5,22,0],knee,5,4.3,pants,7);
      m.beam(knee,boot,4.4,3.6,pants,7);
      m.oval(plus(boot,[0,0,2]),[5.2,4.9,7.4],leather,8);
      m.oval(plus(boot,[0,-2,2]),[5.5,2.9,7.6],0x422a2c,8);
    }
    m.beam([0,20,0],[0,43,0],10,12,shirt,10);
    m.beam([0,20,0],[0,24,0],10.8,10.8,leather,10);
    m.box([0,22,10.4],[6,4,2],gold);
    if (hero) {
      m.box([0,32,-12],[17,19,8],0xb66231);
      m.box([0,35,-16],[18,8,3],0xd28840);
      m.box([0,33,-18],[4,5,1.5],gold);
      for (const i of [-1,1]) m.beam([7*i,42,7],[7*i,28,8],1.8,1.5,leather);
    }
    if (pirate) for (const h of [27,33,39]) m.beam([0,h,0],[0,h+2,0],11.9,12,ivory,10);
    m.oval([0,42,1],[13,4.5,12],hero?gold:zombie?0x45566d:0xab3433,9);
    if (hero) m.beam([-3,40,11],[-8,32,11],4,0,0xffab23,4);
    // The far-side pose must still reach the selected target on screen.
    const toolSide=back?-1:1;
    for (const i of [-1,1]) {
      const shoulder=[i*11,38,0];
      let hand=[i*14,24,3-i*gait*10];
      if (zombie) hand=[i*10,f==='attack0'?48:36,21+i*gait*3];
      if (climbing) hand=[i*11,44+gait*i*11,12];
      if (sit) hand=[i*10,19,14];
      if (hurt) hand=[i*18,34,-8];
      if (using && !zombie && i===toolSide) {
        const up=/^(dagger|axe|pick|hoe)1$|attack0/.test(f);
        hand=up?[20,55,1]:/3$/.test(f)?[20,21,7]:f==='eat'?[6,48,14]:[26,37,8];
        hand[0]*=toolSide;
      }
      const elbow=plus(shoulder,[(hand[0]-shoulder[0])*.55,-4+(hand[1]-38)*.5,(hand[2]-3)*.5]);
      m.beam(shoulder,elbow,5.5,4.2,shirt,7);
      m.beam(elbow,hand,3.6,3.2,skin,7);
      m.oval(hand,[4.4,4.5,4.5],skin,6);
      if (using && !zombie && i===toolSide) {
        m.at(hand,back?Math.PI:0,()=>held(m,f,[0,0,0],hero));
      }
    }
    m.at([hurt?-3:0,57,sit?4:0],0,()=>head(m,f,hero,zombie,pirate));
  });
  // Falling and rising are rotations about the feet, not flattened sprites.
  const angle=({down:1.48,die1:.36,die2:.92,die3:1.52})[f]||0;
  const height=({rise1:.24,rise2:.54,rise3:.82})[f]||1;
  if (angle || height!==1) {
    const data=m.vertices;
    for (let i=0;i<data.length;i+=STRIDE) {
      const x=data[i], h=data[i+1];
      data[i]=x*Math.cos(angle)-(h-23)*Math.sin(angle);
      data[i+1]=(h*Math.cos(angle)+(x+13)*Math.sin(angle))*height;
    }
  }
}

function pet(m,key,name) {
  const cat=key==='char_cat', f=name.replace(/^b(?=idle|walk)/,'');
  const back=f!==name, sit=f.startsWith('sit'), down=/lie|sleep/.test(f);
  const stride=walk[f]||0, dogBrown=0xae5b26;
  const fur=cat?0xf59436:ivory, patch=cat?0xbf5824:dogBrown;
  const y=down?7:sit?13:cat?12:16;
  m.at([0,f==='happy2'?5:0,0],back?2.1:1.04,()=>{
    m.oval([0,y,0],[9,9,cat?13:16],fur,8,5);
    m.oval([1,y+4,-4],[8,6,9],patch);
    for (const d of [-1,1]) for (const k of [-1,1]) {
      const paw=[d*5,3,k*(cat?7:10)+d*k*stride*5+(sit?3:0)];
      m.beam([d*5,y,k*8],paw,3,2.5,fur,6);
      m.oval(paw,[3.4,3,4],ivory,6,3);
    }
    const end=[2+stride*4,down?10:y+13,-22];
    m.beam([0,y,-10],end,3.2,2.5,patch);
    m.beam(end,plus(end,[0,cat?7:3,3]),2.6,1.1,ivory);
    m.at([0,y+(down?1:10),cat?10:14],-.53,()=>{
      m.oval([0,-7,0],[9,4,9],cat?0x48a798:0xed4936);
      m.oval([0,1,0],[11,11,10],fur,9,5);
      for (const d of [-1,1]) {
        if (cat) m.beam([d*6,7,1],[d*9,16,1],5.2,0,patch,4);
        else m.oval([d*9,3,0],[4.5,9,5.2],dogBrown,6,4);
        m.oval([d*4,3,9],[1.8,down ? .7 : 2.4,1.6],dark,6,4);
      }
      m.oval([0,-.4,9],[5,4,4],ivory);
      m.oval([0,1,13],[2.3,1.7,1.4],dark);
      if (/happy|bark|meow|bite/.test(f)) m.oval([0,-3,12],[2,2.8,1.5],0xff7185);
    });
  });
}

export function actor(m,key,frame) {
  if (key==='char_cat' || key==='char_dog') pet(m,key,frame);
  else person(m,key,frame);
}
