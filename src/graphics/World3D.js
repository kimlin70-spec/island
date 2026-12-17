import { CONFIG } from '../config.js';
import { Mesh, LIFT, STRIDE, rgb } from './Mesh.js';
import { createIsland } from './Island.js';
import { modelFor } from './Models.js';
import { link } from './Shaders.js';

// Match taps against the projected triangles, including the space between
// branches. The game's existing priority, reach and touch padding still apply.
function contains(model,x,y) {
  if (x<model.left || x>model.right || y<model.top || y>model.bottom) return false;
  const a=model.data;
  for (let i=0; i<a.length; i+=STRIDE*3) {
    const j=i+STRIDE, k=j+STRIDE;
    const ax=a[i]-x, bx=a[j]-x, cx=a[k]-x;
    if ((ax>0 && bx>0 && cx>0) || (ax<0 && bx<0 && cx<0)) continue;
    const ay=a[i+2]*.5-a[i+1]*LIFT-y, by=a[j+2]*.5-a[j+1]*LIFT-y, cy=a[k+2]*.5-a[k+1]*LIFT-y;
    const ab=ax*by-bx*ay, bc=bx*cy-cx*by, ca=cx*ay-ax*cy;
    if ((ab>=0 && bc>=0 && ca>=0) || (ab<=0 && bc<=0 && ca<=0)) return true;
  }
  return false;
}

const floorKey = /^(ug_(floor|cut|edge)_|farm_soil)/;
const modeled = /^(obj_|char_|crop_|farm_soil|turret_|ug_|build_|deco_)/;
const white = [1,1,1];
const flat = { x:0,y:0, scaleX:1, scaleY:1, rotation:0, alpha:1 };

class World3D {
  constructor(scene) {
    this.scene=scene;
    this.gl=scene.game.renderer.gl;
    this.cache=new Map();
    this.buffers=new Map();
    this.instances=[];
    this.hidden=new Set();
    this.ground=createIsland(scene.mapData);
    const contact=new Mesh();
    contact.quad([-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],0xffffff,true);
    this.contact=contact.finish();
    this.start();
    // Leave footprints, rugs and placement markers between the two passes.
    this.land=scene.add.extern().setDepth(1.55);
    this.objects=scene.add.extern().setDepth(CONFIG.depth.floor+1);
    this.land.render=(_,cam)=>this.render(cam,true);
    this.objects.render=(_,cam)=>this.render(cam,false);
    scene.events.on('prerender',this.prepare,this);
    scene.game.renderer.on('restorewebgl',this.restore,this);
    scene.events.once('shutdown',this.dispose,this);
  }

  start() {
    this.shader=link(this.gl);
    this.buffers.clear();
  }

  restore() {
    try { this.start(); }
    catch (err) { this.fallback(err); }
  }

  dispose() {
    this.scene.events.off('prerender',this.prepare,this);
    this.scene.events.off('shutdown',this.dispose,this);
    this.scene.game.renderer.off('restorewebgl',this.restore,this);
    for (const b of this.buffers.values()) this.gl.deleteBuffer(b);
    this.gl.deleteProgram(this.shader.program);
    this.buffers.clear();
    this.cache.clear();
    this.scene.world3D=null;
  }

  fallback(err) {
    console.warn('3D 화면을 그릴 수 없어 기존 그래픽으로 전환합니다.',err);
    this.land.setVisible(false);
    this.objects.setVisible(false);
    for (const s of this.hidden) s.cameraFilter &= ~this.scene.cameras.main.id;
    this.dispose();
    const weather=this.scene.weather;
    if (weather.kind==='snow' || weather.cover>0) weather.loadSnowGround();
  }

  model(s) {
    const key=s.texture?.key;
    if (!key || !modeled.test(key)) return null;
    const index=s.frame.name;
    const id=key+':'+index;
    if (!this.cache.has(id)) {
      const name=this.scene.map.assets[key]?.frames?.[index] || '';
      this.cache.set(id,modelFor(key,name,index));
    }
    return this.cache.get(id);
  }

  hit(s,x,y) {
    const m=this.model(s);
    if (!m) return null;
    const c=Math.cos(s.rotation), d=Math.sin(s.rotation), dx=x-s.x, dy=y-s.y;
    const sx=s.scaleX*(s.flipX?-1:1);
    return contains(m,(dx*c+dy*d)/sx,(dy*c-dx*d)/s.scaleY);
  }

  prepare() {
    try {
      const cam=this.scene.cameras.main;
      this.instances.length=0;
      // Hide only the colour pass of replaced sprites. Their animation clocks,
      // physics, texture changes, visibility and pointer handling stay intact.
      for (const s of this.hidden) s.cameraFilter &= ~cam.id;
      this.hidden.clear();
      for (const s of this.scene.children.list) {
        if (!s.visible || !s.alpha || !s.texture || (s.cameraFilter & cam.id)) continue;
        const key=s.texture.key;
        const ground=key.startsWith('ground_');
        const mesh=ground?null:this.model(s);
        if (!mesh && !ground) continue;
        s.cameraFilter |= cam.id;
        this.hidden.add(s);
        if (mesh) this.instances.push({s,mesh,floor:floorKey.test(key)});
      }
    } catch (error) { this.fallback(error); }
  }

  bind(m) {
    const gl=this.gl;
    if (!this.buffers.has(m)) {
      const buf=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);
      this.buffers.set(m,buf);
    } else gl.bindBuffer(gl.ARRAY_BUFFER,this.buffers.get(m));
    gl.vertexAttribPointer(0,3,gl.FLOAT,false,STRIDE*4,0);
    gl.vertexAttribPointer(1,4,gl.FLOAT,false,STRIDE*4,12);
  }

  draw(mesh,s=flat,alpha=1,mode=0) {
    const gl=this.gl, u=this.shader.loc;
    this.bind(mesh);
    const tint=s.isTinted?rgb(s.tintTopLeft):white;
    const sx=s.scaleX*(s.flipX?-1:1);
    const lift=mesh.lift || 0;
    gl.uniform4f(u.Pose,s.x,s.y,sx,s.scaleY);
    gl.uniform3f(u.Turn,Math.cos(s.rotation),Math.sin(s.rotation),lift*s.scaleY);
    gl.uniform4f(u.Tint,...tint,s.tintFill ? 1 : 0);
    gl.uniform1f(u.Alpha,alpha);
    gl.uniform1f(u.Mode,mode);
    const count=mesh.data.length/STRIDE;
    if (alpha<1 && !mode) {
      // Only blend the front shell of a faded tree, even with overlapping leaves.
      gl.colorMask(false,false,false,false);
      gl.drawArrays(gl.TRIANGLES,0,count);
      gl.colorMask(true,true,true,true);
      gl.depthFunc(gl.EQUAL);
      gl.drawArrays(gl.TRIANGLES,0,count);
      gl.depthFunc(gl.LEQUAL);
    } else gl.drawArrays(gl.TRIANGLES,0,count);
  }

  shadows(items) {
    const gl=this.gl, ug=this.scene.ug.active;
    const strength=ug ? .07 : CONFIG.graphics.shadow*(1-this.scene.weather.level.rain*.58);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.depthFunc(gl.LESS);  // keep overlapping triangles from stacking opacity
    for (const {s,mesh} of items) {
      if (!mesh.shadow) continue;
      this.draw(mesh,s,strength*s.alpha,1);
    }
    gl.disable(gl.DEPTH_TEST);
    for (const {s,mesh} of items) {
      if (!mesh.shadow) continue;
      const r=Math.min(40,(mesh.right-mesh.left)*.54)*s.scaleX;
      this.draw(this.contact,{...flat,x:s.x,y:s.y,scaleX:r,scaleY:r},.37*s.alpha,2);
    }
  }

  render(camera,land) {
    const gl=this.gl, u=this.shader.loc, view=camera.worldView;
    if (gl.isContextLost()) return;
    try {
      gl.useProgram(this.shader.program);
      gl.enableVertexAttribArray(0);
      gl.enableVertexAttribArray(1);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform4f(u.View,view.centerX,view.centerY,2/view.width,-2/view.height);
      gl.uniform1f(u.Time,this.scene.elapsed);
      gl.uniform1f(u.Snow,this.scene.ug.active?0:this.scene.weather.cover);
      if (land) {
        if (!this.scene.ug.active) for (const m of this.ground) {
          if (m.left<view.right && m.right>view.x && m.top<view.bottom+3 && m.bottom>view.y-3) this.draw(m);
        }
        this.visible=this.instances.filter(({s,mesh}) => {
          // Include cast shadows and falling trees even if their base is off screen.
          const w=Math.max(Math.abs(mesh.left),Math.abs(mesh.right))*Math.abs(s.scaleX);
          const h=Math.max(Math.abs(mesh.top),Math.abs(mesh.bottom))*Math.abs(s.scaleY);
          const r=w+h+4;
          return s.x>view.x-r && s.x<view.right+r && s.y>view.y-r && s.y<view.bottom+r;
        });
        for (const {s,mesh,floor} of this.visible) if (floor) this.draw(mesh,s,s.alpha);
        this.shadows(this.visible);
      } else {
        // Opaque surfaces write depth before the tree/cave visibility fades.
        for (const {s,mesh,floor} of this.visible) if (!floor && s.alpha>=1) this.draw(mesh,s);
        for (const {s,mesh,floor} of this.visible) if (!floor && s.alpha<1) this.draw(mesh,s,s.alpha);
      }
    } catch (error) { this.fallback(error); }
    finally {
      gl.colorMask(true,true,true,true);
      gl.depthMask(true);
      gl.depthFunc(gl.LESS);
      gl.disableVertexAttribArray(0);
      gl.disableVertexAttribArray(1);
      gl.bindBuffer(gl.ARRAY_BUFFER,null);
    }
  }
}

export function installWorld3D(scene) {
  const renderer=scene.game.renderer;
  if (!CONFIG.graphics.enabled || new URLSearchParams(location.search).get('view')==='2d' ||
      !renderer.gl || !renderer.gl.getContextAttributes()?.depth) return null;
  try { return new World3D(scene); }
  catch (err) {
    console.warn('기존 그래픽으로 시작합니다.',err);
    return null;
  }
}
