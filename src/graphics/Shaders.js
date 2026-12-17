// Attribute w carries a material tag. Negative values encode distance offshore.
// uMode 0 = regular geometry, 1 = projected sun shadow, 2 = contact shadow.
export const vertex = `
attribute vec3 aPoint;
attribute vec4 aColor;
uniform vec4 uView;   // camera centre and clip scale
uniform vec4 uPose;   // anchor and signed scale
uniform vec3 uTurn;
uniform vec4 uTint;
uniform float uTime, uSnow, uMode;
varying vec3 vColor;
varying vec3 vSurface;
void main(){
  vec3 p=aPoint*vec3(uPose.z,uPose.w,abs(uPose.z));
  float tag=aColor.w;
  if(tag==1.0 || tag==2.0) {
    float height=tag==1.0 ? max(0.,p.y-28.)*.018 : max(0.,p.y)*.12;
    p.x+=sin(uTime*1.7+(uPose.x+p.x)*.03+p.y*.024)*height;
  }
  vec2 ground=vec2(uPose.x+p.x,uPose.y*2.+p.z);
  if(tag<0.0) {
    p.y += smoothstep(1.42,1.9,-tag)*1.05*sin(ground.y*.071+uTime*1.76+sin(ground.x*.038));
  }
  vec2 local = vec2(p.x,p.z*.5-p.y*.8660254);
  float depth = uTurn.z + (uPose.y-uView.y)*1.7320508 + p.z*.8660254+p.y*.5;
  if(uMode==1.) {
    local=vec2(p.x+p.y*.54,p.z*.5+p.y*.19);
    depth=0.;
  }
  local=mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x)*local;
  gl_Position=vec4((uPose.xy-uView.xy+local)*uView.zw,-depth/4096.,1.);
  vColor=mix(aColor.rgb*uTint.rgb,vec3(1.),uTint.a);
  if(tag!=0. && tag<3.) {
    float k=tag==1.?smoothstep(.42,.84,dot(aColor.rgb,vec3(.3,.65,.05))):1.;
    vColor=mix(vColor,vec3(.79,.89,.98)+.15*aColor.rgb,k*uSnow);
    // Broad, slow cloud shadows drift across the grass and tree crowns.
    vec2 sky=ground*vec2(.009,.007) + vec2(-.108,.038)*uTime;
    float light=sin(sky.x+.5*sin(sky.y))+sin(sky.y+.46*sky.x)+.58*sin(1.6*sky.x-sky.y);
    vColor*=mix(vec3(.88,.935,.97),vec3(1.035,1.01,.988),smoothstep(-2.35,.42,light));
  }
  vSurface=vec3(uMode==2.?aPoint.xz:ground,tag);
}`;

export const fragment = `
precision highp float;
varying vec3 vColor;
varying vec3 vSurface;
uniform float uTime, uAlpha, uMode;
void main(){
  vec3 c=vColor;
  float alpha=uAlpha;
  if(uMode>0.) {
    c=vec3(.075,.16,.21);
    if(uMode==2.) alpha*=1.-smoothstep(.01,1.,dot(vSurface.xy,vSurface.xy));
  } else if(vSurface.z<0.) {
    // Two travelling crests follow the actual coast. Ripples break into flecks
    // of light near the beach and become longer streaks further out to sea.
    float sea=-vSurface.z-1.;
    if(sea>.20) {
      vec2 p=vSurface.xy;
      float a=sin(p.x*.083+p.y*.031+uTime*1.12);
      float swell=sin(p.x*.022-p.y*.014+uTime*.47);
      float b=sin(p.y*.095-uTime*1.63+a*1.4+swell);
      float c0=sin(p.x*.017-p.y*.21+uTime*2.02+a+swell*1.5);
      float t=sea+.043*b+.018*sin(.32*p.x+b*3.)+.045*sin(uTime*1.48+a*.7);
      vec3 ocean=mix(vec3(.42,.90,.79),vec3(.09,.71,.76),smoothstep(.38,1.14,t));
      ocean=mix(ocean,vec3(.055,.42,.72),smoothstep(.94,2.,sea));
      ocean+=.022*(a+b+c0);
      float glitter=smoothstep(2.40,2.85,b+c0+sin(p.x*.15+p.y*.029+uTime+swell));
      ocean+=vec3(.62,.54,.43)*glitter;
      float foam=(1.-smoothstep(.01,.08,abs(t-.49)))+.45*(1.-smoothstep(0.,.035,abs(t-.65)));
      ocean=mix(ocean,vec3(.97,1.,.95),clamp(foam,0.,1.));
      c=mix(c*.96,ocean,smoothstep(.32,.48,t));
    }
  }
  gl_FragColor=vec4(c,alpha);
}`;

// Phaser owns the context and restores its own pipeline after an Extern.
export function link(gl) {
  const program=gl.createProgram();
  const shaders=[];
  try {
    for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.bindAttribLocation(program,0,'aPoint');
    gl.bindAttribLocation(program,1,'aColor');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const loc={};
    for (const name of ['View','Pose','Turn','Tint','Time','Snow','Mode','Alpha']) {
      loc[name]=gl.getUniformLocation(program,'u'+name);
    }
    return { program,loc };
  } catch (err) {
    gl.deleteProgram(program);
    throw err;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}
