/* PhoneXpress — l'accueil est un écran de téléphone : une boule électrique le brise à l'arrivée,
   puis chaque éclat se retourne et se répare au défilement.
   Scène A = « Un problème ? » (écran cassé), scène B = « On répare. » (écran neuf). */
(() => {
'use strict';
const root = document.documentElement;
const hero = document.getElementById('accueil');
const cadre = document.getElementById('cadre');
const cv = document.getElementById('verre');
if (!root.classList.contains('gl') || !hero || !cv) return;

const abandon = () => { root.classList.remove('gl'); root.classList.add('sans-gl'); };
const gl = cv.getContext('webgl2', { antialias: (devicePixelRatio || 1) < 2, alpha: false, powerPreference: 'high-performance' });
if (!gl) return abandon();

/* ---------- shaders ---------- */
const VS_PLEIN = `#version 300 es
in vec2 aPos; out vec2 vP; uniform vec2 uRes;
void main(){ vP=vec2(aPos.x*.5+.5,.5-aPos.y*.5)*uRes; gl_Position=vec4(aPos,0.,1.); }`;

const FS_SCENE = `#version 300 es
precision highp float;
in vec2 vP; out vec4 o;
uniform vec2 uRes,uPtr,uImpact; uniform vec4 uX,uQuad,uCrop; uniform vec2 uHead;
uniform float uB,uTime,uPx,uCrack,uOrbI,uNuit; uniform vec2 uOrb; uniform sampler2D uMasc,uTexte;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
/* le X du logo : deux barres inclinées, avec les coupes d'origine */
vec2 sdX(vec2 q){
  float k=.8;
  float bout=abs(q.y)-.5;
  float s1=(abs(q.x-.748*q.y)-.127)*k;
  float s2=(abs(q.x+.748*q.y)-.127)*k;
  float barre1=max(max(s1,bout),.017-abs(q.y-.012));
  float barre2=max(max(s2,bout),-(s1-.026));
  return vec2(barre1,barre2);
}
vec4 masc(vec2 p){
  vec2 u=(p-uQuad.xy)/uQuad.zw;
  u.y+=sin(uTime*1.5)*.0016*(1.-u.y);
  u.x+=sin(uTime*1.2+u.y*7.)*.0011*smoothstep(.22,.0,u.y);
  if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return vec4(0.);
  return texture(uMasc,u,-.75); /* biais négatif : jamais la version adoucie de l'image */
}
void main(){
  vec2 p=vP; vec2 par=uPtr*uPx;
  vec2 q=(p-uX.xy+par*10.)/uX.z; q.y=-q.y;
  float r=length((p-uHead)/uRes.y);
  float aa=1.2/uX.z;
  vec2 dx=sdX(q);
  float X1=smoothstep(aa,-aa,dx.x), X2=smoothstep(aa,-aa,dx.y), X=max(X1,X2);
  vec3 c;
  if(uB>.5){
    c=mix(vec3(.075,.385,1.),vec3(.012,.165,.83),smoothstep(.05,1.25,r));
    /* lignes de vitesse */
    vec2 v=p-uX.xy; float an=atan(v.y,v.x)*40.; float id=floor(an); float f=abs(fract(an)-.5);
    float rr=length(v)/uX.z; float l=h1(id)*.45+.62;
    float w=.5*smoothstep(l,l+.9,rr)*step(.42,h1(id+7.));
    c=mix(c,vec3(.30,.62,1.),smoothstep(w,w-.09,f)*step(.01,w)*.55);
    /* le X allumé */
    float halo=exp(-max(min(dx.x,dx.y),0.)*16.)*.6;
    c+=vec3(.10,.24,.32)*halo*(.92+.08*sin(uTime*2.));
    vec3 xc=mix(vec3(1.),vec3(.72,.90,1.),smoothstep(.35,-.5,q.y));
    c=mix(c,xc,X);
  }else{
    c=mix(vec3(.040,.185,.62),vec3(.008,.040,.20),smoothstep(.0,1.15,r));
    c=mix(c,c*1.42+vec3(.004,.012,.05),X1*.9); c=mix(c,c*1.2,X2*.9);
    float bord=smoothstep(.006,.0,abs(min(dx.x,dx.y)));
    c+=vec3(.06,.16,.42)*bord*.55;
    /* trame de points, comme une case imprimée */
    float g=8.*uPx; mat2 m=mat2(.866,-.5,.5,.866); vec2 gp=fract(m*p/g)-.5;
    float t=smoothstep(.45,1.05,p.y/uRes.y)*.62;
    c=mix(c,c*.42,smoothstep(t,t-.12,length(gp))*step(.02,t));
  }
  /* texte de la scène, derrière le personnage */
  vec2 tuv=(p+par*5.)/uRes; vec3 tx=texture(uTexte,tuv).rgb; float ta=uB>.5?tx.g:tx.r;
  float tx1=ta;
  /* personnage : ombre franche, puis encre, puis liseré de lumière */
  vec2 pm=p-par*7.;
  float om=masc(pm-vec2(26.,16.)*uPx*(uB>.5?1.5:1.)).a;
  c=mix(c,uB>.5?mix(c*.42,vec3(.0,.09,.55),.55):c*.45,om*(uB>.5?.62:.6));
  vec4 m=masc(pm);
  float lis=m.a*(1.-masc(pm+vec2(1.3,-1.2)*uPx).a);
  float lis2=m.a*(1.-masc(pm+vec2(-1.2,-1.)*uPx).a);
  vec3 mc=m.rgb;
  if(uB>.5){ mc=mc*1.05+vec3(.012,.022,.05)*m.a; mc=mix(mc,vec3(.62,.86,1.)*m.a,max(lis,lis2)*.35); }
  else { float lu=dot(mc,vec3(.3,.59,.11)); mc=mix(vec3(lu),mc,.62)*vec3(.70,.80,1.02)+vec3(.006,.014,.05)*m.a; mc=mix(mc,vec3(.30,.55,1.)*m.a,lis*.8+lis2*.35); }
  if(uOrbI>.001||uNuit>.001){
    /* la lumière ambiante baisse, la boule éclaire le décor et découpe le personnage de son côté */
    vec2 to=uOrb-p; float od=length(to)/uRes.y, li=uOrbI/(1.+od*od*55.), am=1.-.50*uNuit;
    float a1=masc(pm+normalize(to)*3.*uPx).a, a2=masc(pm+normalize(to)*13.*uPx).a, rim=m.a*(1.-a1), lat=m.a*(1.-a2);
    c=c*am*(1.+li*vec3(.2,.7,1.25))+vec3(0.,.05,.24)*li;
    vec3 ec=mc*am*(1.+li*vec3(.10,.42,.85)); mc=ec/(1.+max(max(ec.r,ec.g),ec.b)*.16*li);
    mc+=(vec3(.10,.42,1.)*lat*.26+vec3(.55,.90,1.)*rim*1.1)*min(li*1.5,1.);
  }
  c=mix(c,vec3(1.),tx1); c=c*(1.-m.a)+mc;
  if(uB<.5){
    /* dalle abîmée : lignes mortes et tache d'encre autour du choc */
    float ck=smoothstep(.55,1.,uCrack);
    float x=p.x/uPx, W=uRes.x/uPx, bx=uImpact.x/uPx;
    for(int i=0;i<5;i++){ float fi=float(i); float lx=floor(bx+(h1(fi+3.)-.38)*min(W*.17,190.));
      float w=i==1?2.:1.; float s=step(lx,x)*step(x,lx+w)*step(lx,W-14.)*step(.12,h1(floor(uTime*3.+fi*9.)+fi));
      vec3 k=i==0?vec3(.1,1.,.72):i==1?vec3(1.,.16,.72):i==2?vec3(.35,.9,1.):i==3?vec3(1.):vec3(.25,.45,1.);
      c=mix(c,k,s*.8*ck); }
    vec2 d=(p-uImpact)/uPx; float n=bruit(d*.045)*.6+bruit(d*.11)*.4;
    float ta2=smoothstep(58.,57.,length(d)+n*46.)*ck;
    c=mix(c,vec3(.0,.004,.02),ta2*.94);
  }
  c+=(h2(floor(p))-.5)*.008;
  o=vec4(clamp(c,0.,1.),1.);
}`;

const VS_VERRE = `#version 300 es
in vec2 aPos,aCen; in float aBord; in vec4 aAlea;
uniform vec2 uRes,uImpact; uniform float uQ,uDiag,uLift;
out vec2 vP; out float vBord,vDos,vS,vA; flat out vec4 vAlea; flat out vec2 vCen;
const float PI=3.14159265;
void main(){
  float d=length(aCen-uImpact)/uDiag;
  float t=clamp((uQ*1.62-d*.95-aAlea.w*.17)/.5,0.,1.);
  float e=t*t*(3.-2.*t), th=e*PI, dos=step(PI*.5,th), a=th-dos*PI, s=sin(e*PI);
  vec2 ax=vec2(cos(aAlea.x),sin(aAlea.x)), nx=vec2(-ax.y,ax.x);
  vec2 l=(aPos-aCen)*(1.-s*.07);
  float per=dot(l,nx);
  vec3 P=vec3(aCen+ax*dot(l,ax)+nx*per*cos(a),per*sin(a));
  P.xy+=normalize(aCen-uImpact+.01)*s*uDiag*.03;
  P.z+=s*uLift*(.45+aAlea.w);
  float D=uDiag*1.15, w=(D-P.z)/D; vec2 ctr=uRes*.5; vec2 scr=(P.xy-ctr)/w+ctr;
  gl_Position=vec4((scr/uRes*2.-1.)*vec2(1.,-1.),-P.z/(uDiag*2.),1.)*w;
  vP=aPos; vBord=aBord; vDos=dos; vS=s; vA=a; vAlea=aAlea; vCen=aCen;
}`;

const FS_VERRE = `#version 300 es
precision highp float;
in vec2 vP; in float vBord,vDos,vS,vA; flat in vec4 vAlea; flat in vec2 vCen; out vec4 o;
uniform vec2 uRes,uImpact,uPtr; uniform float uPx,uCrack,uDiag,uHeal,uTime,uForce,uElec; uniform vec2 uVisage; uniform sampler2D uA,uBt;
vec3 lire(vec2 p){ vec2 u=vec2(p.x/uRes.x,1.-p.y/uRes.y); return vDos<.5?texture(uA,u).rgb:texture(uBt,u).rgb; }
void main(){
  float di=length(vP-uImpact);
  float front=uCrack*uDiag*1.05;
  float ck=smoothstep(front,front-30.*uPx,mix(di,length(vCen-uImpact),.86))*step(.001,uCrack); /* les éclats sautent un par un */
  float gu=1.-smoothstep(0.,.22,uHeal*1.3-length(vCen-uImpact)/uDiag);   /* 1 = encore fendu */
  float fendu=ck*gu;
  vec2 tilt=vAlea.yz;
  float net=mix(.18,1.,smoothstep(.09,.21,length(vCen-uVisage)/uRes.y)); /* le visage reste lisible */
  vec2 off=floor(tilt*uForce*uPx*fendu*net+.5); /* décalage en pixels entiers : l'image reste nette dans chaque éclat */
  float ab=(1.-smoothstep(0.,7.*uPx,vBord))*fendu;
  vec3 c; vec2 ca=floor(tilt*ab*uForce*.4*uPx*net+.5);
  c.r=lire(vP+off+ca).r; c.g=lire(vP+off).g; c.b=lire(vP+off-ca).b;
  /* chaque éclat prend la lumière à sa façon */
  c*=1.+(tilt.x*.6-tilt.y*.5)*.24*fendu;
  float refl=dot(tilt,vec2(.8,.6))+uPtr.x*.9+uPtr.y*.4+sin(uTime*.5+vAlea.x)*.12;
  c+=vec3(.55,.74,1.)*pow(clamp(1.-abs(refl-.35)*2.6,0.,1.),4.)*.26*fendu;
  /* biseau puis trait de cassure */
  float bis=exp(-vBord/(1.6*uPx))*fendu;
  c=mix(c,vAlea.y>0.?c+.16:c*.35,bis);
  float ep=(vAlea.w>.7?.95:vAlea.w>.3?.55:.35)*uPx;
  float tr=1.-smoothstep(ep-.5,ep+.5,vBord); /* bord franc, lissé sur un seul pixel */
  float force=mix(.7,1.,vAlea.w)*mix(1.,.8,smoothstep(.0,.6,di/uDiag));
  c=mix(c,vec3(.90,.96,1.),tr*force*fendu*mix(.55,1.,net));
  if(uElec>=0.){
    float age=uElec-di/(uDiag*3.6), ch=step(0.,age)*exp(-max(age,0.)*3.1), sc=.6+.4*sin(vAlea.x*40.+uElec*80.+di*.03/uPx);
    c+=(vec3(.30,.74,1.)*exp(-vBord/(2.*uPx))*1.5+vec3(.05,.27,.95)*exp(-vBord/(9.*uPx)))*ch*sc*fendu+vec3(tr*ch*.7*fendu);
  }
  /* point d'impact : verre pilé, facettes nettes */
  float pile=step(length(vCen-uImpact),27.*uPx)*fendu; c=mix(c,vec3(.80,.90,1.)*(.55+.45*vAlea.w),pile*.72);
  /* éclairage pendant le retournement */
  float f=abs(cos(vA));
  c*=mix(1.,.42+.72*f,vS);
  c+=vec3(.75,.88,1.)*(pow(max(cos(vA-.55),0.),30.)*.85+pow(max(cos(vA+.7),0.),22.)*.45)*vS;
  c=mix(c,vec3(.96,.99,1.),(1.-smoothstep(.6*uPx,2.2*uPx,vBord))*vS);
  o=vec4(c,1.);
}`;

/* sous les éclats : la lumière de l'écran neuf, puis l'écran neuf lui-même */
const FS_FIN = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec2 uRes; uniform float uFin,uPx; uniform sampler2D uBt;
void main(){ vec2 u=vec2(vP.x/uRes.x,1.-vP.y/uRes.y); vec3 c=texture(uBt,u).rgb;
  if(uFin<0.) c=mix(c,vec3(.36,.68,1.),.42);
  else { float b=(vP.x+vP.y*.75)/(uRes.x+uRes.y*.75); float d=b-(uFin*1.5-.25);
    c+=vec3(.8,.92,1.)*(exp(-d*d*900.)*.55+exp(-d*d*60.)*.12)*step(uFin,.999); }
  o=vec4(c,1.); }`;

/* un éclair = une suite de segments ; la distance exacte au segment donne un trait net à toute définition */
const VS_ARC = `#version 300 es
in vec2 aQ; in vec4 aS; in vec2 aW; uniform vec2 uRes; out vec2 vP; flat out vec4 vS; flat out vec2 vW;
void main(){ vec2 a=aS.xy,b=aS.zw,d=b-a; float L=max(length(d),.001),pad=aW.x*13.+4.; vec2 t=d/L,n=vec2(-t.y,t.x);
  vec2 P=mix(a-t*pad,b+t*pad,aQ.x)+n*aQ.y*pad; vP=P; vS=aS; vW=aW; gl_Position=vec4((P/uRes*2.-1.)*vec2(1.,-1.),0.,1.); }`;
const FS_ARC = `#version 300 es
precision highp float; in vec2 vP; flat in vec4 vS; flat in vec2 vW; out vec4 o;
void main(){ vec2 a=vP-vS.xy,b=vS.zw-vS.xy; float d=length(a-b*clamp(dot(a,b)/max(dot(b,b),.001),0.,1.)),w=vW.x,f=clamp(1.-d/(w*13.+4.),0.,1.);
  o=vec4((1.-smoothstep(w-.6,w+.6,d))*vW.y,(exp(-d/(w*1.7))*.8+exp(-d/(w*5.2))*.42)*f*f*vW.y,0.,1.); }`;
const FS_ORBE = `#version 300 es
precision highp float; in vec2 vP; out vec4 o; uniform vec2 uRes,uImpact; uniform vec3 uO; uniform float uI,uT,uFlash,uPx,uRing,uRingA; uniform sampler2D uE;
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 e=texture(uE,vec2(vP.x/uRes.x,1.-vP.y/uRes.y)).rg;
  vec3 ar=vec3(.07,.28,1.)*e.g+vec3(.36,.60,1.)*e.g*e.g*.85+vec3(1.)*e.r, c=vec3(0.);
  if(uI>.001){
    vec2 q=(vP-uO.xy)/uO.z; float d=length(q);
    if(d<9.){
      vec2 dir=q/max(d,.001);
      float n=bruit(dir*2.2+vec2(uT*6.,-uT*4.)+9.)*.6+bruit(dir*5.+vec2(-uT*10.,uT*8.)+31.)*.4, ed=.80+.20*n;
      float plein=smoothstep(ed+.025,ed-.06,d), z=sqrt(max(0.,1.-min(d/ed,1.)*min(d/ed,1.)));
      /* filaments enroulés sur la sphère */
      vec2 sp=q/(.42+z); float f1=abs(bruit(sp*2.3+vec2(uT*3.1,-uT*2.3)+17.)-.5)*2., f2=abs(bruit(sp*4.7-vec2(uT*4.3,uT*3.7)+53.)-.5)*2.;
      float fil=pow(1.-f1,9.)+pow(1.-f2,11.)*.75, bord=pow(1.-z,2.4);
      vec3 s=vec3(.02,.16,.72)+vec3(.05,.36,1.)*bord*1.3+vec3(.42,.86,1.)*fil*1.15+vec3(1.)*pow(fil,2.)*.55;
      s+=vec3(.75,.93,1.)*exp(-d*d*9.)*1.15+vec3(.55,.90,1.)*smoothstep(.10,.0,abs(d-ed+.03))*.9;
      c=mix(c,min(s,1.),plein*uI);
      float fin=clamp(1.-d/9.,0.,1.), h=max(d-ed,0.); c+=(vec3(.10,.46,1.)*exp(-h*3.6)*.9+vec3(.03,.20,.90)*(exp(-h*1.05)*.75+.22/(1.+h*h*.6)))*fin*fin*uI*(1.-plein);
    }
  }
  c+=ar; float di=length(vP-uImpact);
  c+=vec3(.62,.86,1.)*uFlash*(.30+1.3*exp(-di/(uRes.y*.20)));
  c+=vec3(.45,.82,1.)*uRingA*exp(-abs(di-uRing)/(2.2*uPx));
  o=vec4(clamp(c,0.,1.),1.);
}`;

const prog = (vs, fs) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
    gl.attachShader(p, h);
  }
  gl.linkProgram(p); return p;
};
const lire = p => {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s))); return null; }
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u, a: n => gl.getAttribLocation(p, n) };
};
/* tout est lancé d'un coup, puis relu : la carte graphique compile en parallèle */
const [pScene, pVerre, pFin, pArc, pOrbe] = [[VS_PLEIN, FS_SCENE], [VS_VERRE, FS_VERRE], [VS_PLEIN, FS_FIN], [VS_ARC, FS_ARC], [VS_PLEIN, FS_ORBE]].map(s => prog(...s)).map(lire);
if (!pScene || !pVerre || !pFin || !pArc || !pOrbe) return abandon();

const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
const vaoDe = p => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  const l = p.a('aPos'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return v; };
const vScene = vaoDe(pScene), vFin = vaoDe(pFin), vOrbe = vaoDe(pOrbe), vVerre = gl.createVertexArray(), bVerre = gl.createBuffer();

const texture = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return t; };
const tTexte = texture(), tA = texture(), tB = texture(), fA = gl.createFramebuffer(), fB = gl.createFramebuffer();
const toile = document.createElement('canvas'), ctx = toile.getContext('2d');

const borne = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));

/* ---------- géométrie des éclats ---------- */
const hasard = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let nVerre = 0, axes = [];
const eclats = (W, H, ix, iy, px) => {
  const R = hasard(11), max = Math.hypot(Math.max(ix, W - ix), Math.max(iy, H - iy)) * 1.25;
  const rayons = []; let r = 16 * px; while (r < max) { rayons.push(r); r *= 1.5 + rayons.length * .085 + R() * .12; } rayons.push(max * 1.15);
  const N0 = 15, coupe = 3, angles = [];
  for (let i = 0; i < N0; i++) angles.push((i + (R() - .5) * .62) / N0 * Math.PI * 2);
  axes = angles;
  /* à partir d'un certain anneau, les fentes se dédoublent */
  const anneau = k => { const a = []; const fin = k >= coupe;
    for (let i = 0; i < N0; i++) { const a0 = angles[i], a1 = angles[(i + 1) % N0] + (i === N0 - 1 ? Math.PI * 2 : 0);
      a.push(a0); if (fin) a.push(a0 + (a1 - a0) * (.36 + milieux[i] * .28)); } return a; };
  const milieux = Array.from({ length: N0 }, R);
  const pts = rayons.map((ra, k) => anneau(k).map(an => { const j = k === rayons.length - 1 ? 1 : 1 + (R() - .5) * .46, da = (R() - .5) * .045;
    return [ix + Math.cos(an + da) * ra * j, iy + Math.sin(an + da) * ra * j]; }));
  const polys = [];
  for (let i = 0; i < N0; i++) polys.push([[ix, iy], pts[0][i], pts[0][(i + 1) % N0]]);
  for (let k = 1; k < rayons.length; k++) {
    const A = pts[k - 1], B = pts[k], da = A.length !== B.length;
    if (da) for (let i = 0; i < N0; i++) polys.push([A[i], B[i * 2], B[i * 2 + 1], B[(i * 2 + 2) % B.length], A[(i + 1) % N0]]);
    else for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length, q = [A[i], B[i], B[j], A[j]];
      if (R() < .42) R() < .5 ? polys.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]) : polys.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]);
      else polys.push(q); }
  }
  const out = [];
  for (const P of polys) {
    if (P.every(p => p[0] < 0) || P.every(p => p[0] > W) || P.every(p => p[1] < 0) || P.every(p => p[1] > H)) continue;
    const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]);
    const al = [R() * Math.PI, (R() - .5) * 2, (R() - .5) * 2, R()];
    for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length];
      const h = Math.abs((b[0] - a[0]) * (a[1] - c[1]) - (a[0] - c[0]) * (b[1] - a[1])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const [p, e] of [[c, h], [a, 0], [b, 0]]) out.push(p[0], p[1], c[0], c[1], e, ...al); }
  }
  nVerre = out.length / 9;
  gl.bindVertexArray(vVerre); gl.bindBuffer(gl.ARRAY_BUFFER, bVerre); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  for (const [n, s, d] of [['aPos', 2, 0], ['aCen', 2, 2], ['aBord', 1, 4], ['aAlea', 4, 5]]) { const l = pVerre.a(n); if (l < 0) continue;
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 36, d * 4); }
};

/* ---------- mise en page de la scène ---------- */
let W = 0, H = 0, px = 1, qual = 1, etroit = false, S = {}, okA = false, okB = false;
/* cadres des images dans le dessin d'origine (640 × 960) : x, y, largeur, hauteur */
const POSES = { fermee: { cadre: [150, 0, 380, 640], tete: [262, 100] }, ouverte: { cadre: [0, 0, 640, 960], tete: [262, 98] } };
const placer = (pose, haut, tx, ty) => { const e = haut / 960, c = pose.cadre; return { quad: [tx - (pose.tete[0] - c[0]) * e, ty - (pose.tete[1] - c[1]) * e, c[2] * e, c[3] * e], tete: [tx, ty] }; };
const mesurer = () => {
  const w = cadre.clientWidth, h = cadre.clientHeight; if (!w || !h) return;
  /* définition native de l'écran (3x sur téléphone) : un pixel calculé = un pixel affiché */
  const dpr = Math.min(devicePixelRatio || 1, 3, Math.sqrt(8.4e6 / (w * h))) * qual;
  px = dpr; W = Math.round(w * dpr); H = Math.round(h * dpr);
  cv.width = W; cv.height = H; etroit = w / h < .86;
  for (const [t, f] of [[tA, fA], [tB, fB]]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); okA = okB = false;
  if (etroit) {
    /* tout se cale sous le titre, quelle que soit la hauteur de l'écran */
    const sous = cadre.querySelector('.mots').getBoundingClientRect().bottom - cadre.getBoundingClientRect().top;
    const haut = Math.min(h * 1.42, w * 3.05), hb = Math.min(w * 1.62, h * .80), hx = Math.min(w * 1.12, h * .8), yx = sous + h * .038 + hx / 2;
    S.A = placer(POSES.fermee, haut * px, w * .485 * px, (sous + haut * .104 + h * .01) * px);
    S.B = placer(POSES.ouverte, hb * px, w * .44 * px, (sous + hb * .104 + h * .035) * px);
    S.XA = S.XB = [w * .5, yx, hx];
    S.imp = [w * .90, h * .335];
  } else {
    const cx = Math.max(w * .735, w - h * .78);
    S.A = placer(POSES.fermee, h * 1.62 * px, (cx - h * .03) * px, h * .235 * px);
    S.B = placer(POSES.ouverte, Math.min(h * 1.36, w * .98) * px, (cx - h * .03) * px, h * .245 * px);
    const hx = h * 1.04, yx = Math.max(98, h * .115) + hx / 2; S.XA = [cx, yx, hx]; S.XB = [cx, yx, hx];
    S.imp = [Math.min(cx + h * .40, w * .95), h * .33];
  }
  /* texte : dessiné à l'endroit exact où la page le place */
  toile.width = W; toile.height = H; ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
  const o = cadre.getBoundingClientRect();
  for (const [sel, col] of [['.etat-a .l', '#f00'], ['.etat-b .l', '#0f0']]) for (const l of cadre.querySelectorAll(sel)) {
    const b = l.getBoundingClientRect(), cs = getComputedStyle(l), fs = parseFloat(cs.fontSize);
    ctx.font = `900 ${fs * px}px "PX Titre"`; ctx.fillStyle = col; ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(l.textContent), as = m.fontBoundingBoxAscent, ds = m.fontBoundingBoxDescent;
    ctx.fillText(l.textContent, (b.left - o.left) * px, (b.top - o.top + b.height / 2) * px + (as - ds) / 2);
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, tTexte); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toile);
  eclats(W, H, S.imp[0] * px, S.imp[1] * px, px);
};

/* ---------- images ---------- */
/* pxTex (dans l'en-tête de la page) choisit la taille juste nécessaire à cet écran.
   Lecture par fetch : utilisable même dans un cadre isolé ; décodage hors du fil principal : aucun à-coup. */
const tM = { fermee: texture(), ouverte: texture() };
const charger = async (nom, reponse) => {
  const r = await (reponse || fetch(window.pxTex(nom))); if (!r.ok) throw Error(nom);
  const b = await r.blob(); let i, pre = true;
  try { i = await createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); }
  catch { pre = false; const u = URL.createObjectURL(b); i = new Image(); await new Promise((ok, non) => { i.onload = ok; i.onerror = non; i.src = u; }); URL.revokeObjectURL(u); }
  gl.bindTexture(gl.TEXTURE_2D, tM[nom]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !pre);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); i.close?.();
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
};

/* ---------- la boule électrique ---------- */
const FRAPPE = 1000, FIN = FRAPPE + 1500, MAXS = 2600;
const vArc = gl.createVertexArray(), bArc = gl.createBuffer(), seg = new Float32Array(MAXS * 6); let nS = 0;
{ gl.bindVertexArray(vArc); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
  let l = pArc.a('aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, bArc); gl.bufferData(gl.ARRAY_BUFFER, seg.byteLength, gl.DYNAMIC_DRAW);
  for (const [n, s, d] of [['aS', 4, 0], ['aW', 2, 16]]) { l = pArc.a(n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 24, d); gl.vertexAttribDivisor(l, 1); } }
const trait = (a, b, c, d, w, i) => { if (nS < MAXS) seg.set([a, b, c, d, Math.max(w, .55), i], nS++ * 6); };
const eclair = (R, x0, y0, x1, y1, w, i, ramif, rug = .2) => {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 2) return; let P = [[x0, y0], [x1, y1]], amp = L * rug;
  while (L / (P.length - 1) > 6 * px && P.length < 129) { const o = [P[0]];
    for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m = (R() - .5) * 2 * amp; o.push([(a[0] + b[0]) / 2 - (b[1] - a[1]) / l * m, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * m], b); }
    P = o; amp *= .53; }
  const n = P.length - 1; for (let k = 0; k < n; k++) trait(...P[k], ...P[k + 1], w * (1 - .75 * k / n), i * (1 - .35 * k / n));
  for (let b = 0; b < ramif; b++) { const k = 1 + (.12 + R() * .68) * (n - 1) | 0, p = P[k], t = Math.atan2(y1 - y0, x1 - x0) + (R() < .5 ? -1 : 1) * (.35 + R() * .7), l = L * (.16 + R() * .3);
    eclair(R, p[0], p[1], p[0] + Math.cos(t) * l, p[1] + Math.sin(t) * l, w * .55, i * .72, ramif > 2 ? 1 : 0, rug * 1.1); }
};
/* la boule vient de l'extérieur, près de nous : elle accélère et rapetisse en fonçant vers l'écran */
const trajet = t => { const u = Math.min(1, Math.max(0, (t - 140) / (FRAPPE - 140))), e = Math.pow(u, 1.75), f = 1 - e, m = Math.min(W, H), I = [S.imp[0] * px, S.imp[1] * px];
  const A = [-.22 * W, .98 * H], B = [etroit ? .16 * W : I[0] - .42 * W, etroit ? .50 * H : .30 * H];
  return [f * f * A[0] + 2 * f * e * B[0] + e * e * I[0], f * f * A[1] + 2 * f * e * B[1] + e * e * I[1], m * (.062 + .15 * f * f), u]; };
const gerbe = (() => { const R = hasard(77); return Array.from({ length: 54 }, () => [R() * 6.283, 260 + R() * R() * 1500, .28 + R() * .62, .55 + R() * .75]); })();
const electricite = t => {
  nS = 0; const R = hasard(900 + (t / 42 | 0) * 13), diag = Math.hypot(W, H), I = [S.imp[0] * px, S.imp[1] * px], tt = t - FRAPPE;
  const nuit = tt < 0 ? borne(t, 60, 420) : 1 - borne(tt, 60, 700);
  let O = [0, 0, 1], i = 0, flash = 0, onde = 0, ondeA = 0, lum = 0, L = I;
  const vac = .86 + .14 * R();
  if (tt < 0) {
    const T = trajet(t); O = T; L = T; i = Math.min(1, T[3] * 5) * vac; lum = (.9 + 1.1 * T[3]) * vac * Math.min(1, T[3] * 4);
    const n = 15; for (let k = 0; k < n; k++) { const a = (k + R()) / n * 6.283, l = T[2] * (1.5 + R() * R() * 2.6), c = Math.cos(a), s = Math.sin(a), a2 = a + (R() - .5) * .7;
      eclair(R, T[0] + c * T[2] * .9, T[1] + s * T[2] * .9, T[0] + Math.cos(a2) * l, T[1] + Math.sin(a2) * l, (.75 + R() * .8) * px, i * (.6 + R() * .4), R() < .6 ? 2 : 1, .22); }
    /* traîne, puis éclairs précurseurs qui cherchent déjà la vitre */
    for (let k = 1; k < 5; k++) { const Q = trajet(t - 34 * k - R() * 30); eclair(R, T[0], T[1], Q[0] + (R() - .5) * T[2] * 1.5, Q[1] + (R() - .5) * T[2] * 1.5, 1.1 * px, i * .7, 1, .17); }
    if (T[3] > .6) for (let k = 0; k < 3; k++) eclair(R, T[0], T[1], I[0] + (R() - .5) * 40 * px, I[1] + (R() - .5) * 40 * px, (.8 + T[3]) * px, i * (T[3] - .35) * 1.4, 3, .13);
  } else {
    flash = Math.exp(-tt / 62); onde = (1 - Math.exp(-tt / 210)) * diag * .6; ondeA = Math.exp(-tt / 150) * .55; lum = 3.4 * Math.exp(-tt / 200) * vac;
    O = [I[0], I[1], Math.min(W, H) * (.052 + .05 * Math.exp(-tt / 40))]; i = Math.exp(-tt / 85);
    const v = Math.max(0, 1 - tt / 620), n = Math.round(12 * v); for (let k = 0; k < n; k++) { const a = axes[(k * 2 + (R() * 3 | 0)) % axes.length] + (R() - .5) * .3, l = diag * (.10 + .46 * R() * R()) * (.5 + .5 * v);
      eclair(R, I[0], I[1], I[0] + Math.cos(a) * l, I[1] + Math.sin(a) * l, (.7 + 1.1 * v * R()) * px, v * (.55 + .45 * R()), 3, .15); }
    const s = tt / 1000, bout = x => (1 - Math.exp(-3.4 * x)) / 3.4;
    for (const [a, vit, vie, w] of gerbe) { if (s > vie) continue; const pos = x => [I[0] + Math.cos(a) * vit * bout(x) * px, I[1] + (Math.sin(a) * vit * bout(x) + 520 * x * x) * px], A = pos(Math.max(0, s - .024)), B = pos(s); trait(...A, ...B, w * px, Math.pow(1 - s / vie, .7)); }
  }
  return { O, i, flash, onde, ondeA, lum, L, nuit };
};
let tE = null, fE = null;
const dessinerElec = (E, t) => {
  if (!tE) { tE = texture(); fE = gl.createFramebuffer(); tE.w = 0; }
  if (tE.w !== W || tE.h !== H) { gl.bindTexture(gl.TEXTURE_2D, tE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); tE.w = W; tE.h = H;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fE); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tE, 0); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, fE); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  if (nS) { gl.useProgram(pArc.p); gl.bindVertexArray(vArc); gl.bindBuffer(gl.ARRAY_BUFFER, bArc); gl.bufferSubData(gl.ARRAY_BUFFER, 0, seg, 0, nS * 6);
    gl.uniform2f(pArc.u.uRes, W, H); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nS); gl.blendEquation(gl.FUNC_ADD); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pOrbe.p); gl.bindVertexArray(vOrbe); const u = pOrbe.u;
  gl.bindTexture(gl.TEXTURE_2D, tE); gl.uniform1i(u.uE, 0); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uImpact, S.imp[0] * px, S.imp[1] * px); gl.uniform3f(u.uO, ...E.O.slice(0, 3));
  gl.uniform1f(u.uI, E.i); gl.uniform1f(u.uT, t / 1000); gl.uniform1f(u.uFlash, E.flash); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uRing, E.onde); gl.uniform1f(u.uRingA, E.ondeA);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
};
const oublierElec = () => { if (tE) { gl.deleteFramebuffer(fE); gl.deleteTexture(tE); tE = fE = null; } };

/* ---------- rendu ---------- */
const dessinerScene = (b, t, ptr, ck, E) => {
  const s = b ? S.B : S.A, X = b ? S.XB : S.XA, u = pScene.u;
  gl.bindFramebuffer(gl.FRAMEBUFFER, b ? fB : fA); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST);
  gl.useProgram(pScene.p); gl.bindVertexArray(vScene);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tM[b ? 'ouverte' : 'fermee']); gl.uniform1i(u.uMasc, 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tTexte); gl.uniform1i(u.uTexte, 1); gl.activeTexture(gl.TEXTURE0);
  gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uPtr, ptr[0], ptr[1]); gl.uniform2f(u.uImpact, S.imp[0] * px, S.imp[1] * px);
  gl.uniform4f(u.uX, X[0] * px, X[1] * px, X[2] * px, 0); gl.uniform4f(u.uQuad, ...s.quad); gl.uniform2f(u.uHead, ...s.tete);
  gl.uniform1f(u.uB, b ? 1 : 0); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uPx, px); gl.uniform1f(u.uCrack, ck);
  gl.uniform1f(u.uOrbI, E ? E.lum : 0); gl.uniform1f(u.uNuit, E ? E.nuit : 0); gl.uniform2f(u.uOrb, E ? E.L[0] : 0, E ? E.L[1] : 0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};
/* vivant = false pendant le défilement : les deux scènes restent en mémoire, seul le verre est recalculé */
const rendre = (e, t, ptr, vivant = true, te = -1) => {
  const A = e.q < 1, B = e.q > .02, E = te >= 0 ? electricite(te) : null;
  if (A && (vivant || !okA)) { dessinerScene(false, t, ptr, e.crack, E); okA = e.crack === 1 && !E; }
  if (B && (vivant || !okB)) { dessinerScene(true, t, ptr, 1); okB = true; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
  const entier = e.heal >= 1;
  if (B) { gl.disable(gl.DEPTH_TEST); gl.useProgram(pFin.p); gl.bindVertexArray(vFin); gl.bindTexture(gl.TEXTURE_2D, tB); gl.uniform1i(pFin.u.uBt, 0);
    gl.uniform2f(pFin.u.uRes, W, H); gl.uniform1f(pFin.u.uFin, entier ? e.eclat : -1); gl.uniform1f(pFin.u.uPx, px); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  if (!entier) {
    const u = pVerre.u; gl.clearColor(.01, .04, .2, 1); gl.clear(B ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.useProgram(pVerre.p); gl.bindVertexArray(vVerre);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA); gl.uniform1i(u.uA, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB); gl.uniform1i(u.uBt, 1); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uImpact, S.imp[0] * px, S.imp[1] * px); gl.uniform2f(u.uPtr, ptr[0], ptr[1]);
    gl.uniform1f(u.uQ, e.q); gl.uniform1f(u.uDiag, Math.hypot(W, H)); gl.uniform1f(u.uLift, Math.hypot(W, H) * .16);
    gl.uniform1f(u.uForce, etroit ? 3.6 : 8); gl.uniform2f(u.uVisage, S.A.tete[0], S.A.tete[1]); gl.uniform1f(u.uElec, te >= FRAPPE ? (te - FRAPPE) / 1000 : -1);
    gl.uniform1f(u.uPx, px); gl.uniform1f(u.uCrack, e.crack); gl.uniform1f(u.uHeal, e.heal); gl.uniform1f(u.uTime, t);
    gl.drawArrays(gl.TRIANGLES, 0, nVerre);
  }
  if (E) dessinerElec(E, te);
};

/* ---------- déroulé ---------- */
let P = 0, Pl = 0, crack = 0, debut = 0, vu = true, pret = false, neuf = false, boucle = 0, eclatDebut = 0, dernier = 0, rendu = 0, tv = 3, lent = 0, modeste = false, calme = 0, elec = true, course = 0;
const ptr = [0, 0], but = [0, 0];
const mesurerCourse = () => { course = hero.offsetHeight - cadre.offsetHeight; };
const lirePos = () => { P = course > 0 ? Math.min(1, Math.max(0, (scrollY - hero.offsetTop) / course)) : 0; };
const etat = () => ({ crack, q: neuf ? borne(Pl, .04, .74) : 0, heal: neuf ? borne(Pl, .66, .84) : 0, eclat: eclatDebut ? borne(performance.now(), eclatDebut, eclatDebut + 1100) : 1 });
const fissure = te => { const c = borne(te, FRAPPE, FRAPPE + 300); return 1 - Math.pow(1 - c, 2.2); };
const image1 = now => {
  boucle = 0; if (!vu || document.hidden) return;
  const brut = now - dernier, dt = Math.min(brut, 100); dernier = now;
  const bouge = Math.abs(P - Pl) > .0006; calme = bouge ? 0 : calme + dt;
  /* 30 images/s est une cadence normale (économie d'énergie, cadre intégré) : on ne touche à rien.
     Sous 20 images/s seulement, on allège PENDANT le mouvement ; à l'arrêt, toujours la pleine définition. */
  lent = bouge && brut > 50 ? lent + 1 : Math.max(0, lent - 1); if (lent > 8) modeste = true;
  if (modeste && bouge && qual === 1) { qual = .67; mesurer(); }
  if (qual < 1 && calme > 160) { qual = 1; mesurer(); }
  Pl += (P - Pl) * (1 - Math.exp(-dt / 80)); if (Math.abs(P - Pl) < .0004) Pl = P;
  const dp = Math.abs(but[0] - ptr[0]) + Math.abs(but[1] - ptr[1]); ptr[0] += (but[0] - ptr[0]) * .07; ptr[1] += (but[1] - ptr[1]) * .07;
  const te = now - debut; if (elec && (P > .02 || te > FIN)) { elec = false; okA = false; oublierElec(); }
  crack = elec ? fissure(te) : 1;
  const e = etat(), av = cadre.dataset.etat, ap = e.q > .5 ? 'b' : 'a';
  if (av !== ap) cadre.dataset.etat = ap;
  cadre.classList.toggle('orage', elec && te < FRAPPE + 120);
  if (e.heal >= 1 && !eclatDebut) eclatDebut = now; if (e.heal < 1) eclatDebut = 0;
  const choc = elec && te > FRAPPE ? Math.exp(-(te - FRAPPE) / 120) : 0;
  cv.style.transform = choc > .01 ? `translate(${Math.sin(te * .09) * 10 * choc}px,${Math.cos(te * .11) * 8 * choc}px) scale(${1 + .014 * choc})` : '';
  const actif = elec || bouge || e.eclat < 1 || dp > .004;
  /* au repos : 24 images/s suffisent pour la respiration du personnage, puis tout s'arrête (batterie) */
  if (!actif && now - rendu < 41) { boucle = requestAnimationFrame(image1); return; }
  if (!bouge) tv += Math.min(now - rendu, 100) / 1000; rendu = now;
  rendre(e, tv, ptr, !bouge, elec ? te : -1);
  if (!actif && calme > (modeste ? 200 : 9000)) return;
  boucle = requestAnimationFrame(image1);
};
const relancer = () => { if (pret && !boucle && vu && !document.hidden) { dernier = performance.now(); boucle = requestAnimationFrame(image1); } };

/* le second dessin n'est utile qu'au défilement : il arrive après l'ouverture, ou dès le premier geste */
let demande = false;
const chargerNeuf = () => { if (demande) return; demande = true; charger('ouverte').then(() => { neuf = true; okB = false; Pl = Math.min(Pl, .04); relancer(); }).catch(abandon); };
addEventListener('scroll', () => { chargerNeuf(); lirePos(); relancer(); }, { passive: true });
addEventListener('touchstart', chargerNeuf, { passive: true, once: true });
document.addEventListener('visibilitychange', relancer);
if (matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { but[0] = e.clientX / innerWidth * 2 - 1; but[1] = e.clientY / innerHeight * 2 - 1; calme = 0; relancer(); }, { passive: true });
new IntersectionObserver(l => { vu = l[l.length - 1].isIntersecting; relancer(); }).observe(cadre);
let lw = 0, lh = 0;
new ResizeObserver(() => { const w = cadre.clientWidth, h = cadre.clientHeight; if (!pret || w === lw && Math.abs(h - lh) < 2) return; lw = w; lh = h; mesurerCourse(); mesurer(); lirePos(); calme = 0; relancer(); }).observe(cadre);
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); pret = false; abandon(); });

Promise.all([charger('fermee', window.pxA), document.fonts.load('900 80px "PX Titre"', 'Un problème ? On répare.')]).then(() => {
  lw = cadre.clientWidth; lh = cadre.clientHeight; mesurerCourse(); mesurer(); lirePos(); Pl = P; elec = P <= .02;
  debut = rendu = performance.now(); pret = true; root.classList.add('gl-pret'); relancer(); setTimeout(chargerNeuf, P > .02 ? 0 : FIN);
  const fige = () => { pret = false; cancelAnimationFrame(boucle); boucle = 0; elec = false; };
  window.__px = {
    voir: async (p, t = 3) => { fige(); if (!neuf) { demande = true; await charger('ouverte'); neuf = true; } Pl = P = p; crack = 1; eclatDebut = 0; const e = etat(); e.eclat = 1; cadre.dataset.etat = e.q > .5 ? 'b' : 'a'; rendre(e, t, [0, 0]); },
    choc: ms => { fige(); Pl = P = 0; crack = fissure(ms); rendre(etat(), 3 + ms / 1000, [0, 0], true, ms); }
  };
}).catch(abandon);

/* bouton « Réparer l'écran » : défile jusqu'à la fin de la réparation */
document.getElementById('reparer')?.addEventListener('click', () => {
  const fin = hero.offsetTop + (hero.offsetHeight - cadre.offsetHeight) * .9, dep = scrollY, t0 = performance.now(), d = 2600;
  let stop = false; const arret = () => { stop = true; }; addEventListener('wheel', arret, { once: true, passive: true }); addEventListener('touchstart', arret, { once: true, passive: true });
  const pas = n => { if (stop) return; const x = Math.min(1, (n - t0) / d), e = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    scrollTo({ top: dep + (fin - dep) * e, behavior: 'instant' }); if (x < 1) requestAnimationFrame(pas); };
  requestAnimationFrame(pas);
});
})();
