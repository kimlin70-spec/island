// Right handed coordinates, in world pixels. +Y is up, +Z is toward the camera.
// The 30 degree orthographic view projects [x, h, z] to [x, z/2 - h*cos(30)].
export const LIFT = Math.sqrt(3) / 2;
export const STEP = 40 * Math.SQRT2;
export const TURN = Math.PI * 2;
export const STRIDE = 7;
export const rgb = n => [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
export const mul = (c, k) => (typeof c === 'number' ? rgb(c) : c).map(x => x * k);
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
export const spin = ([x,y,z], angle) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [x*c + z*s, y, z*c - x*s];
};

// Local randomness never advances the simulation's random sequence.
export function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Static flat shading is baked once for every distinct model/pose.
// No external mesh assets or GPU extensions are required.
export class Mesh {
  constructor() {
    this.vertices = [];
    this.origin = [0,0,0];
    this.yaw = 0;
    this.fx = 0;
    this.shadow = true;
  }

  at(offset, angle, build) {
    const origin = this.origin, yaw = this.yaw;
    this.origin = this.world(offset);
    this.yaw += angle;
    build();
    this.origin = origin;
    this.yaw = yaw;
  }

  world(p) { return plus(this.origin, this.yaw ? spin(p, this.yaw) : p); }

  vertex([x,y,z], c, fx = this.fx) {
    this.vertices.push(x,y,z,c[0],c[1],c[2],fx);
  }

  tri(a,b,c, color, unlit = false) {
    a = this.world(a); b = this.world(b); c = this.world(c);
    let shade = typeof color === 'number' ? rgb(color) : color;
    if (!unlit) {
      let [x,y,z] = unit(cross(minus(b,a), minus(c,a)));
      // Two-sided surfaces, with the visible normal pointing toward the viewer.
      if (z * LIFT + y * .5 < 0) { x = -x; y = -y; z = -z; }
      const sun = Math.max(0, -.57*x + .79*y + .22*z);
      const k = .77 + .13*y + .30*sun;
      shade = [shade[0]*k + .035*sun, shade[1]*k, shade[2]*(k*.72+.28) + .043*(1-sun)];
    }
    this.vertex(a,shade); this.vertex(b,shade); this.vertex(c,shade);
  }

  quad(a,b,c,d,color, unlit) {
    this.tri(a,b,c,color,unlit);
    this.tri(a,c,d,color,unlit);
  }

  box([x,y,z], [w,h,d], color) {
    const ring = t => [[x-w/2,t,z-d/2],[x+w/2,t,z-d/2],[x+w/2,t,z+d/2],[x-w/2,t,z+d/2]];
    const a = ring(y-h/2), b = ring(y+h/2);
    this.quad(...a,color);
    this.quad(...b,color);
    this.join(a,b,color);
  }

  join(a,b,color) {
    for (let i=0; i<a.length; i++) {
      const j = (i+1) % a.length;
      this.quad(a[i],a[j],b[j],b[i],color);
    }
  }

  // A tapered beam between arbitrary endpoints. Ends are capped.
  beam(a,b,ra,rb,color,n=6) {
    const axis = unit(minus(b,a));
    const u = unit(cross(axis, Math.abs(axis[1]) > .95 ? [0,0,1] : [0,1,0]));
    const v = cross(axis,u);
    const ring = (p,r) => Array.from({length:n}, (_,i) => {
      const t = (i+.5)*TURN/n;
      return plus(p,plus(mul(u,r*Math.cos(t)),mul(v,r*Math.sin(t))));
    });
    const bottom = ring(a,ra), top = ring(b,rb);
    if (rb && ra) this.join(bottom,top,color);
    else for (let i=0; i<n; i++) {
      const j = (i+1)%n;
      if (ra) this.tri(bottom[i],bottom[j],b,color);
      else this.tri(top[i],top[j],a,color);
    }
    for (let i=2; i<n; i++) {
      if (ra) this.tri(bottom[0],bottom[i-1],bottom[i],color);
      if (rb) this.tri(top[0],top[i-1],top[i],color);
    }
  }

  // Staggered rings give the crowns, faces and stones their facets.
  oval([x,y,z], [w,h,d], color, sides=7, rows=4, phase=0) {
    let prev;
    for (let i=1; i<rows; i++) {
      const t = i*Math.PI/rows, r = Math.sin(t);
      const ring = Array.from({length:sides}, (_,j) => {
        const a = (j+.35*(i%2))*TURN/sides + phase;
        return [x+w*r*Math.cos(a), y-h*Math.cos(t), z+d*r*Math.sin(a)];
      });
      if (prev) this.join(prev,ring,color);
      for (let j=0; j<sides; j++) {
        const k = (j+1)%sides;
        if (i===1) this.tri([x,y-h,z],ring[j],ring[k],color);
        if (i===rows-1) this.tri(ring[k],ring[j],[x,y+h,z],color);
      }
      prev = ring;
    }
  }

  finish() {
    const data = new Float32Array(this.vertices);
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity;
    for (let i=0; i<data.length; i+=STRIDE) {
      const x=data[i], y=data[i+2]*.5-data[i+1]*LIFT;
      left=Math.min(left,x); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y);
    }
    return { data, left,right,top,bottom, shadow:this.shadow };
  }
}
