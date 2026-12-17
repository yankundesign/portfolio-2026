/* Yogurt, second round: the real cat, modelled.
 * He is a British Shorthair: round cheeks, small ears set wide, stripes up the forehead, a grey smudge down
 * the nose, a white chest. The rule: he is one solid, sitting behind the footer's line, and the cursor is the
 * lamp. The head turns to it, the eyes lead the head, and his shadow falls away from it on the cloth.
 *
 * How: no model file and no library. The body is a distance function (spheres and capsules melted together),
 * and each pixel walks along its line of sight until it touches him. Short fur is noise stretched along the coat. */
(function () {
  const { FEET, frame, run, pointer, ease, clamp, reduced, EMAIL } = Foot;

  const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position=vec4(a,0.,1.); }`;
  const FRAG = `#version 300 es
precision highp float; out vec4 o;
uniform vec4 uCam;      /* where the line meets his middle (device px, from the top), px per unit, canvas height */
uniform mat3 uHead; uniform vec3 uAt; uniform vec3 uLamp; uniform vec4 uEye; /* gaze x, gaze y, openness, pupil */
uniform vec4 uBody; uniform vec4 uTail; uniform vec4 uEars; uniform float uTime; uniform float uHere;
const float CD=10.; const float WALL=-1.5; const float EDGE=.80;
const vec3 INK=vec3(.086,.149,.369), PAPER=vec3(.957,.945,.918), DEEP=vec3(.030,.055,.160);
vec3 hp; /* the point in the head's own space, kept for colouring */

/* as smoothstep, but the edges may run either way (the built-in leaves that undefined) */
float ss(float a,float b,float x){ x=clamp((x-a)/(b-a),0.,1.); return x*x*(3.-2.*x); }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float smax(float a,float b,float k){ return -smin(-a,-b,k); }
float ell(vec3 p, vec3 r){ float k0=length(p/r), k1=length(p/(r*r)); return k0*(k0-1.)/k1; }
float cap(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 q=p-a, d=b-a; float h=clamp(dot(q,d)/dot(d,d),0.,1.); return length(q-d*h)-mix(ra,rb,h); }
vec2 bez(vec3 p, vec3 A, vec3 B, vec3 C){ /* distance to a quadratic curve, and how far along */
  float best=1e9, bt=0.; vec3 q=A; for(int i=1;i<=7;i++){ float t=float(i)/7.; vec3 r=mix(mix(A,B,t),mix(B,C,t),t), d=r-q; float h=clamp(dot(p-q,d)/dot(d,d),0.,1.), l=length(p-q-d*h); if(l<best){best=l; bt=(float(i)-1.+h)/7.;} q=r; } return vec2(best,bt); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float noise(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }

/* the eyes: a ball, and two lids that close over it */
const vec3 EYE=vec3(.400,.015,.600); const float BALL=.222;
vec3 eyeP(vec3 h){ h.x=abs(h.x); vec3 e=h-EYE; float c=.990, s=-.14; e.xy=mat2(c,s,-s,c)*e.xy; return e; }
vec2 lids(vec3 e){ float a=mix(-.42,.74,uEye.z), b=mix(-.42,-.86,uEye.z); return vec2(e.y*cos(a)-e.z*sin(a)+e.x*e.x*.5*uEye.z, -(e.y*cos(b)-e.z*sin(b))+e.x*e.x*.35*uEye.z); }

float ears(vec3 h){ float s=sign(h.x), tw=s<0.?uEars.x:uEars.y; vec3 p=vec3(abs(h.x),h.yz)-vec3(.66,.46,-.02);
  float a=.44+tw; p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; float b=.30; p.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz;
  float t=clamp(p.y/.56,0.,1.), w=mix(.36,.030,t*(1.18-.18*t));
  vec3 q=p-vec3(0,clamp(p.y,0.,.56),0); float d=(length(q*vec3(1.,1.,1.8))-w)*.62;
  float in_=ell(p-vec3(0,.16,.24),vec3(.25,.36,.20)); return smax(d,-in_,.05); }

float head(vec3 h){
  vec3 m=vec3(abs(h.x),h.yz);
  float d=ell(h-vec3(0,.04,0),vec3(1.05,.78,.80));
  d=smin(d,ell(m-vec3(.56,-.25,.18),vec3(.53,.44,.52)),.26);               /* cheeks */
  d=smin(d,ell(h-vec3(0,-.06,.66),vec3(.22,.26,.20)),.22);                   /* bridge */
  d=smin(d,ears(h),.10);
  vec3 e=eyeP(h); d=smax(d,-(length(e-vec3(0,0,.10))-.170),.10);             /* sockets */
  d=smin(d,length(m-vec3(.150,-.335,.735))-.190,.13);                        /* whisker pads */
  d=smin(d,ell(h-vec3(0,-.515,.655),vec3(.20,.13,.17)),.12);                 /* chin */
  vec2 l=lids(e); float ball=length(e), lid=min(max(ball-.246,-l.x),max(ball-.246,-l.y)); d=smin(d,lid,.06);
  d=min(d,ball-BALL);
  float nose=ell(h-vec3(0,-.185-abs(h.x)*-.22,.905),vec3(.105,.062,.07)); return smin(d,nose,.02); }

float body(vec3 p){
  p.x-=uBody.x*ss(0.,1.2,p.y); float br=uBody.y;
  float d=ell(p-vec3(0,.10,-.34),vec3(1.16+br*.5,1.42+br,.82+br));
  d=smin(d,ell(p-vec3(0,.72,.06),vec3(.72,.72,.60+br)),.30);                 /* chest */
  vec3 m=p; float k=p.x<0.?uBody.z:uBody.w; m.x=abs(m.x);
  d=smin(d,cap(m,vec3(.50,.62,.28),vec3(.45,.10+k,.86),.27,.20),.16);         /* forelegs */
  vec3 q=m-vec3(.45,.035+k,1.02); float paw=ell(q,vec3(.285,.205,.27));
  float g=min(abs(q.x-.085),abs(q.x+.085)); paw+=.030*exp(-g*g*1500.)*ss(-.02,.14,q.z); /* toes */
  return smin(d,paw,.09); }
vec2 tail(vec3 p){ float s=uTail.x; vec3 j=vec3(1.36,-.02,.98); vec2 a=bez(p,vec3(.62,.30,-.85),vec3(1.62,.50,.05),j), b=bez(p,j,vec3(1.42+s*.10,-.36,1.06),vec3(1.34+s*.46,-.52+abs(s)*.06,1.10));
  return a.x<b.x?vec2(a.x-mix(.17,.185,a.y),a.y*.5):vec2(b.x-mix(.185,.165,b.y),.5+b.y*.5); }

float map(vec3 p){
  vec3 q=p-uAt; float far=length(q)-1.55, d; hp=q*uHead;
  d=far>.35?far:head(hp);
  float bf=length(p-vec3(0,.35,.1))-1.75; float b=bf>.35?bf:body(p);
  if(far<=.35&&bf<=.35) d=smin(d,b,.10); else d=min(d,b);
  float tf=length(p-vec3(1.1,-.05,.3))-1.45; return tf>.3?min(d,tf):smin(d,tail(p).x,.05); }
vec3 normal(vec3 p){ const vec2 e=vec2(.0035,-.0035); return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx)); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
bool near(vec3 ro, vec3 rd){ vec3 c=vec3(.15,1.0,.1)-ro; float b=dot(c,rd); return length(c-rd*max(b,0.))<3.0; }
float shadow(vec3 ro, vec3 l, float far, float k, int n){ if(!near(ro,l)) return 1.; vec3 cc=vec3(.15,1.0,.1)-ro; float r=1., t=max(.05,dot(cc,l)-2.5)+.07*ign(gl_FragCoord.xy); for(int i=0;i<44;i++){ if(i>=n) break; float d=map(ro+l*t); r=min(r,k*d/t); if(r<.005||t>far) break; t+=clamp(d*(.62+.34*ign(gl_FragCoord.yx+float(i)*5.3)),.035,.34); } r=clamp(r,0.,1.); r=r*r*(3.-2.*r); vec3 c=vec3(.15,1.0,.1)-ro; float b=max(dot(c,l),0.); return mix(1.,r,ss(2.5,1.75,length(c-l*b))); }

/* the coat, from the photograph */
vec3 coat(vec3 p, out float kind){ kind=0.; vec3 G=mix(INK,PAPER,.70), W=PAPER*1.02, D=mix(INK,PAPER,.36); G=mix(G,vec3(dot(G,vec3(.3,.5,.2))),.30); D=mix(D,vec3(dot(D,vec3(.3,.5,.2))),.38); vec3 c;
  map(p); vec3 h=hp; float dh=head(h), db=body(p); vec2 tl=tail(p); float wob=(noise(p*9.)-.5)*.10;
  if(tl.x<min(dh,db)){ float s=ss(.1,.5,sin(tl.y*34.+wob*8.)); c=mix(G,D,s*.42); c=mix(c,W,.18); return mix(c,D,ss(.86,.95,tl.y)*.75); }
  if(dh<db+.02){ vec3 m=vec3(abs(h.x),h.yz);
    c=mix(G,W,ss(.10,-.34,h.y+wob)*ss(-.35,.25,h.z));                    /* pale below the eyes */
    c=mix(c,W,.75*ss(.30,.10,length((m-vec3(.39,.17,.72))*vec3(1.,1.5,.6))));      /* pale brows */
    float up=ss(.17,.34,h.y)*ss(-.55,.1,h.z), bars=ss(.15,.75,cos((m.x-.02+wob*.4)*(21.-5.*h.y)))*ss(.40,.30,m.x);
    c=mix(c,D,up*bars*.80);                                                                /* forehead stripes */
    c=mix(c,D,.55*ss(.15,.02,m.x-.06*(1.-ss(-.2,.2,h.y)))*ss(.30,.10,h.y)*ss(-.24,-.10,h.y)*step(.4,h.z)); /* smudge */
    float ck=abs(m.y+.05+(m.x-.62)*.32+wob*.3); c=mix(c,D,.60*ss(.060,.02,ck)*ss(.60,.70,m.x)*ss(.98,.86,m.x)); ck=abs(m.y+.22+(m.x-.62)*.26+wob*.3); c=mix(c,D,.34*ss(.05,.015,ck)*ss(.62,.74,m.x));
    vec3 e=eyeP(h); float r=length(e); vec2 l=lids(e);
    if(r<BALL+.006&&min(-l.x,-l.y)>-.004&&l.x<.012&&l.y<.012){ kind=1.; return c; }
    float rim=min(abs(l.x),abs(l.y)); c=mix(c,INK*.45,ss(.040,.016,rim)*ss(.290,.255,r)*ss(-.02,.06,e.z));
    c=mix(c,D*.9,.30*ss(.34,.26,r)*ss(-.1,.1,e.z)*(1.-.8*ss(0.,.2,e.y)));
    float ed=ell(h-vec3(0,-.185+abs(h.x)*.22,.905),vec3(.105,.062,.07)); if(ed<.012){ kind=2.; return INK*.75; }
    float my=-.350-.075*sin(clamp(m.x/.21,0.,1.)*2.15); float mouth=min(abs(h.y-my)+step(.215,m.x), abs(h.x)+step(h.y,-.35)+step(-.24,h.y)); c=mix(c,INK*.6,ss(.017,.006,mouth)*step(.6,h.z)*ss(.215,.16,m.x));
    if(h.y>.50){ float s=sign(h.x); vec3 q=vec3(abs(h.x),h.yz)-vec3(.66,.46,-.02); float a=.44; q.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xy; float b=.30; q.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.xz; float in_=ell(q-vec3(0,.16,.24),vec3(.25,.36,.20)); c=mix(c,mix(INK,PAPER,.50),ss(.05,.0,in_)*.9*ss(.0,.10,ell(h-vec3(0,.04,0),vec3(1.05,.78,.80)))); }
    vec2 pd=vec2(m.x-.17,h.y+.33); if(h.z>.7){ vec2 g=fract(vec2(pd.x*13.,pd.y*15.)+vec2(0,.5))-.5; c=mix(c,D,.5*ss(.16,.08,length(g))*step(.05,abs(pd.x-.02)+.06)*ss(.12,.08,length(pd))); }
    return c; }
  vec3 m=vec3(abs(p.x),p.yz); c=mix(W,G,ss(.36,.66,m.x+wob-.10*ss(1.2,.2,p.y)+.5*ss(.2,-.5,p.z)));
  c=mix(c,D,.46*ss(.1,.7,sin(p.y*10.5+m.x*4.5+wob*9.))*ss(.62,.92,m.x)*ss(.5,.2,p.z));
  { float leg=ss(.36,.66,p.z); c=mix(c,mix(W,G,.28),leg); c=mix(c,D,.26*leg*ss(.1,.9,sin(p.z*19.+wob*9.))*ss(.98,.84,p.z)); vec3 q=m-vec3(.45,.035+(p.x<0.?uBody.z:uBody.w),1.02); float g=min(abs(q.x-.085),abs(q.x+.085)); c=mix(c,INK,.40*exp(-g*g*3200.)*ss(.05,.2,q.z)); }
  return c; }

vec3 eyeball(vec3 p, vec3 v, vec3 l, float sh){
  vec3 h=(p-uAt)*uHead; float s=sign(h.x); vec3 c=vec3(s*EYE.x,EYE.yz), n=normalize(h-c), ax=normalize(vec3(uEye.x*.34+s*.05,uEye.y*.30,1.)), vh=v*uHead, lh=l*uHead;
  /* look through the cornea to an iris set back inside */
  vec3 r=refract(vh,n,.72), q=n*BALL; float t=(BALL*.50-dot(q,ax))/min(dot(r,ax),-.2); vec3 k=q+r*t; float d=length(k-ax*dot(k,ax));
  vec3 u=normalize(cross(ax,vec3(0,1,0))), w=cross(u,ax); float ang=atan(dot(k,w),dot(k,u));
  float pupil=mix(.062,.140,uEye.w), R=.205; float fib=.5+.5*noise(vec3(cos(ang)*9.,sin(ang)*9.,d*14.)); fib=mix(fib,noise(vec3(cos(ang)*26.,sin(ang)*26.,3.)),.5);
  float lit=.50+.75*max(dot(-lh,ax)*-1.,0.)*sh; float opp=.5+.5*dot(normalize(k-ax*dot(k,ax)+1e-4),-normalize(lh-ax*dot(lh,ax)+1e-4)); /* light gathers opposite the lamp */
  vec3 iris=mix(mix(INK,PAPER,.20),mix(INK,PAPER,.70),fib*.45+.55*ss(pupil*.8,R*.8,d)*opp)*lit*1.15; iris=mix(iris,INK*.30,ss(R*.84,R*1.04,d));
  iris=mix(INK*.13,iris,ss(pupil-.010,pupil+.012,d));
  vec3 e=eyeP(h); vec2 lv=lids(e); iris*=mix(.35,1.,ss(0.,.10,-lv.x));                                  /* the lid's shadow */
  vec3 rf=reflect(vh,n); float fr=.03+.97*pow(1.-max(dot(-vh,n),0.),5.); vec3 col=iris+mix(INK,PAPER,.35)*fr*.5*ss(-.2,.6,rf.y);
  float sp=dot(rf,lh); col+=PAPER*ss(.972,.984,sp)*1.0; vec3 l2=normalize(vec3(-.55,.62,.75)); col+=PAPER*ss(.975,.99,dot(rf,l2))*.28; return col; }

void main(){
  vec2 f=vec2(gl_FragCoord.x,uCam.w-gl_FragCoord.y); vec2 s=vec2(f.x-uCam.x,uCam.y-f.y)/uCam.z;
  vec3 ro=vec3(0,0,CD), rd=normalize(vec3(s,-CD)); float px=1./uCam.z/CD;
  bool under=s.y<0.; float back=under?EDGE:WALL, tmax=(back-CD)/rd.z; vec3 w=ro+rd*tmax;
  float t=CD-2.4, best=1e9, bt=1e3; bool hit=false;
  if(near(ro,rd)&&uHere>.001){ t=max(t,(1.75-CD)/rd.z); for(int i=0;i<72;i++){ float d=map(ro+rd*t), r=d/(t*px); if(r<best){best=r;bt=t;} if(d<.0012){hit=true;break;} t+=d*.86; if(t>tmax) break; } }
  /* the cloth: a pool of light where the lamp is, and his shadow */
  vec3 lv=uLamp-w; float ll=length(lv); vec3 ld=lv/ll; float pool=max(ld.z,0.)*(7.5/(2.6+ll*ll*.62)), sh=uHere>.001?shadow(w+vec3(0,0,.02),ld,ll,5.5,44):1.;
  float dark=(1.-sh)*.66*uHere*ss(13.,4.,ll); float g=clamp(pool*.17*mix(1.,sh,uHere),0.,.6); vec4 bg=vec4(mix(INK,PAPER,.46)*g,g)+vec4(DEEP*.5*dark,dark)*(1.-g);
  float cover=hit?1.:0.; if(!hit){ /* edges: part of a pixel, then a little fuzz */
    float dd=best*bt*px; vec3 q=ro+rd*bt; cover=clamp(1.-best*.9,0.,1.); if(dd<.030&&bt<tmax){ float a=atan(q.y-1.0,q.x)*230., st=.65*noise(vec3(a,length(q.xy)*7.,q.z*5.))+.35*noise(vec3(a*2.3,length(q.xy)*9.,4.)); cover=max(cover,ss(0.,.5,st-dd/.030*.8)*.55); } t=bt; }
  if(cover<=.003){ o=clamp(bg+(ign(gl_FragCoord.xy)-.5)/255.,0.,1.); return; }
  vec3 p=ro+rd*t, n=normal(p); float kind; vec3 c=coat(p,kind), l=uLamp-p; float lr=length(l); l/=lr; float at=14./(7.+lr*lr*.72);
  float sd=shadow(p+n*.03,l,lr,9.,20); float ao=1.; { float a=0., k=1.; for(int i=1;i<=4;i++){ float d=float(i)*.075; a+=(d-map(p+n*d))*k; k*=.72; } ao=clamp(1.-a*1.9,0.,1.); }
  vec3 col;
  if(kind>.5&&kind<1.5) col=eyeball(p,rd,l,sd)*mix(.7,1.,ao)*mix(.75,1.15,clamp(at,0.,1.));
  else { if(kind<.5){ /* fur: strands lie down and back; they tilt the light and break the colour */
      bool hd=length(p-uAt)<1.35&&p.y>uAt.y-.75; vec3 g=hd?(p-uAt)*uHead:p; vec3 fl=hd?vec3(g.x*34.,g.y*13.,g.z*13.):vec3(g.x*36.,g.y*9.,g.z*14.); if(hd) { vec2 u=g.xy+vec2(0,.12); float L=length(u); fl=vec3(u/(L+.10)*19.,L*7.+g.z*7.); }
      float n1=noise(fl*1.9), n2=noise(fl*4.1+7.), fz=n1*.6+n2*.4-.5; vec3 tn=normalize(cross(n,vec3(0,1,.2))); n=normalize(n+tn*fz*.34+vec3(0,-.10,0)*fz); c*=1.+fz*.30; }
    float nl=dot(n,l), wrap=clamp((nl+.32)/1.32,0.,1.), dif=wrap*wrap*mix(.12,1.,sd), rimf=pow(1.-max(dot(n,-rd),0.),2.6);
    vec3 sky=mix(INK*.9,mix(INK,PAPER,.56),.5+.5*n.y); col=c*(sky*.62*ao + PAPER*1.12*dif*at*mix(.75,1.,ao));
    col+=mix(INK,PAPER,.62)*rimf*(.22+.5*max(dot(n,normalize(vec3(-.5,.8,-.6))),0.))*ao*(kind<.5?1.:.25)*c;        /* light through the coat's edge */
    if(kind>1.5){ vec3 hv=normalize(l-rd); col+=PAPER*pow(max(dot(n,hv),0.),42.)*.5*sd; } }
  col=col/(1.+max(max(col.r,max(col.g,col.b))-.82,0.)*.75); col+=(ign(gl_FragCoord.xy+3.)-.5)*.010; cover*=uHere;
  o=vec4(col*cover,cover)+bg*(1.-cover); }`;

  const WV = `#version 300 es
in vec4 a; out vec2 k; void main(){ k=a.zw; gl_Position=vec4(a.xy,0.,1.); }`;
  const WF = `#version 300 es
precision highp float; in vec2 k; out vec4 o; uniform float uA; void main(){ float a=(1.-smoothstep(.25,1.,abs(k.y)))*uA*(1.-k.x*.55); o=vec4(vec3(.957,.945,.918)*a,a); }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  /* columns of the head's turn: side to side, then nod, then tilt */
  function turn(yaw, nod, roll) {
    const [a, b, c] = [yaw, nod, roll], ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c);
    const rx = [[1, 0, 0], [0, cb, -sb], [0, sb, cb]], ry = [[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]], rz = [[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]], mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
    return mul(ry, mul(rx, rz));
  }

  /* STAND-IN words */
  const SAYS = { asleep: ['Yogurt is', 'asleep.'], watching: ['Yogurt', 'sees you.'], near: ['That is', 'close enough.'], petting: ['Correct.', 'Carry on.'], link: ['Yes.', 'That one.'] };

  function mount(root) {
    const f = frame(root, { id: 'yogurt', ground: 'cloth', label: 'Yogurt, head of reception', colophon: 'Field notebook · About',
      play: `<svg class="y-line" aria-hidden="true"><path/></svg>
        <div class="y-words"><p class="y-mood" aria-live="off"><span></span> <em></em></p><a class="say y-say" href="mailto:${EMAIL}" aria-label="Say hello: write to ${EMAIL}">Say <br>hello</a></div>
        <div class="y-hand" role="img" aria-label="Yogurt, a silver tabby cat, sitting behind the line and watching the cursor"></div>` });
    f.foot.classList.add('y-solid');
    const cv = document.createElement('canvas'); cv.className = 'y-scene'; cv.setAttribute('aria-hidden', 'true'); f.foot.prepend(cv);
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) { cv.remove(); return () => {}; }
    const P = pointer(), play = f.play, say = f.$('.y-say'), mood = f.$('.y-mood'), hand = f.$('.y-hand'), line = f.$('.y-line'), path = line.firstElementChild;
    const cat = program(gl, VERT, FRAG), hair = program(gl, WV, WF), vb = gl.createBuffer(), wb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0);
    const s = { gx: 0, gy: 0, yaw: 0, nod: 0, roll: 0, vx: 0, vy: 0, open: 1, pup: 0.4, pet: 0, hot: 0, blink: 0, nextBlink: 2, tw: [0, 0], nextTwitch: 3, side: 0, tail: 0, tv: 0, say: '', awake: 0, boop: 0, sink: 0, lx: -2, ly: 3 };
    let link = false, lastX = 0, V = {}, most = Math.min(2, devicePixelRatio || 1), dens = most, slow = 0;
    say.addEventListener('pointerenter', () => (link = true)); say.addEventListener('pointerleave', () => (link = false)); say.addEventListener('focus', () => (link = true)); say.addEventListener('blur', () => (link = false));
    hand.addEventListener('click', () => { s.boop = 1; s.pet = 1; }); // one click: a press of the head into your hand

    function size() { cv.width = Math.round(V.w * dens); cv.height = Math.round(V.h * dens); }
    function fit() {
      const a = f.foot.getBoundingClientRect(), l = line.getBoundingClientRect(), p = play.getBoundingClientRect(), small = a.width < 720, w = say.getBoundingClientRect();
      const base = l.top - a.top + 20, room = small ? base - (w.bottom - a.top) + 26 : base - (p.top - a.top), S = Math.min(room / 3.22, (small ? p.width * 0.97 : p.width * 0.46) / 2.9); // he is 3.2 units tall and 2.9 wide
      V = { w: a.width, h: a.height, S, oy: base, ox: small ? a.width / 2 - 0.12 * S : p.left - a.left + p.width * 0.235 }; size();
      hand.style.cssText = `left:${V.ox - (p.left - a.left) - S * 1.15}px;top:${V.oy - (p.top - a.top) - S * 3}px;width:${S * 2.3}px;height:${S * 3.15}px`;
    }
    const ro = new ResizeObserver(fit); ro.observe(f.foot); fit(); document.fonts?.ready.then(fit);

    function speak(k) { if (s.say === k) return; s.say = k; mood.firstElementChild.textContent = SAYS[k][0]; mood.lastElementChild.textContent = SAYS[k][1]; mood.getAnimations({ subtree: true }).forEach((a) => a.cancel()); if (!reduced.matches) [...mood.children].forEach((c, i) => c.animate([{ transform: 'translateY(.5em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: i * 50, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' })); }

    /* whiskers: hairs rooted in the pads, carried by the head, drawn as ribbons over him */
    const ROOT = [[-0.20, -0.29, 0.90, 0.16, 1.0], [-0.22, -0.335, 0.89, -0.02, 1.12], [-0.21, -0.385, 0.87, -0.22, 1.05], [-0.18, -0.415, 0.87, -0.42, 0.86]], N = 12;
    const ribs = new Float32Array(8 * N * 6 * 4);
    function whiskers(R, at, t, k) {
      let n = 0; const pr = (h) => { const x = R[0][0] * h[0] + R[0][1] * h[1] + R[0][2] * h[2] + at[0], y = R[1][0] * h[0] + R[1][1] * h[1] + R[1][2] * h[2] + at[1], z = R[2][0] * h[0] + R[2][1] * h[1] + R[2][2] * h[2] + at[2], q = (10 / (10 - z)) * V.S; return [V.ox + x * q, V.oy - y * q]; };
      for (const sd of [-1, 1]) ROOT.forEach(([x, y, z, up, len], i) => {
        const sway = Math.sin(t * 1.3 + i + sd) * 0.02 + k * 0.10, pt = []; for (let j = 0; j <= N; j++) { const u = j / N; pt.push(pr([sd * (-x + len * u * 0.94), y + up * u * 0.62 + sway * u * u - 0.30 * u * u, z - 0.10 * u - 0.34 * u * u])); }
        for (let j = 0; j < N; j++) { const [a, b] = [pt[j], pt[j + 1]], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = (u) => 1.5 * (1 - u * 0.7) + 0.45, v = (p, o, u) => { ribs[n++] = ((p[0] - (dy / m) * o * w(u)) / V.w) * 2 - 1; ribs[n++] = 1 - ((p[1] + (dx / m) * o * w(u)) / V.h) * 2; ribs[n++] = u; ribs[n++] = o; }, u0 = j / N, u1 = (j + 1) / N; v(a, -1, u0); v(a, 1, u0); v(b, 1, u1); v(a, -1, u0); v(b, 1, u1); v(b, -1, u1); }
      });
      gl.useProgram(hair.p); gl.bindBuffer(gl.ARRAY_BUFFER, wb); gl.bufferData(gl.ARRAY_BUFFER, ribs, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform1f(hair.u.uA, 0.95); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, n / 4); gl.disable(gl.BLEND);
    }

    function step(dt, t) {
      slow = ease(slow, dt, 1, dt); if (t > 1.2 && slow > 0.022 && dens > 0.75) { dens = Math.max(0.75, dens - 0.25); slow = 0.016; size(); } // a slower machine gets fewer pixels, never fewer frames
      const still = reduced.matches, b = f.foot.getBoundingClientRect(), hx = b.left + V.ox, hy = b.top + V.oy - 1.85 * V.S, touch = !P.seen, dx = P.x - hx, dy = P.y - hy, dist = Math.hypot(dx, dy) / V.S;
      const focusLink = link && document.activeElement === say && touch, asleep = !still && !link && s.boop <= 0 && s.pet < 0.05 && (touch ? s.awake <= 0 : P.idle > 7); if (s.awake > 0) s.awake -= dt;
      let tx = 0, ty = 0;
      if (focusLink) { const r = say.getBoundingClientRect(); tx = clamp((r.left + r.width / 2 - hx) / 520, -1, 1); ty = clamp((r.top + r.height / 2 - hy) / 420, -1, 1); }
      else if (!touch) { const m = Math.hypot(dx, dy) || 1, reach = 1 - Math.exp(-dist / 1.5); tx = (dx / m) * reach; ty = (dy / m) * reach; }
      else if (!still) { tx = Math.sin(t * 0.7) * 0.7; ty = Math.sin(t * 0.43 + 1) * 0.35; }
      if (asleep) { tx *= 0.2; ty = 0.3; }
      const on = !touch && Math.abs(dx) < V.S * 1.1 && dy > -V.S * 1.2 && dy < V.S * 0.9;
      if (on) s.pet = clamp(s.pet + Math.abs(P.x - lastX) / V.S / 7, 0, 1); lastX = P.x;
      s.pet = Math.max(0, s.pet - dt * (on ? 0.16 : 0.5)); s.boop = Math.max(0, s.boop - dt * 0.7); const petting = s.pet > 0.22;
      /* the eyes arrive first, then the head, with its own weight */
      s.gx = ease(s.gx, tx, asleep ? 2 : 16, dt); s.gy = ease(s.gy, ty, asleep ? 2 : 16, dt);
      if (still) { s.yaw = tx; s.nod = ty; } else { s.vx += ((tx - s.yaw) * (asleep ? 6 : 46) - s.vx * 11) * dt; s.yaw += s.vx * dt; s.vy += ((ty - s.nod) * (asleep ? 6 : 46) - s.vy * 11) * dt; s.nod += s.vy * dt; }
      s.hot = ease(s.hot, link ? 1 : 0, 9, dt); s.sink = ease(s.sink, asleep ? 1 : 0, 1.5, dt); s.roll = ease(s.roll, petting ? clamp(dx / V.S, -1, 1) * 0.2 : s.yaw * -0.05 + s.hot * 0.06, 5, dt);
      if ((s.nextBlink -= dt) < 0) { s.blink = 1; s.nextBlink = 2.2 + Math.random() * 4; } s.blink = Math.max(0, s.blink - dt * 5.5);
      if ((s.nextTwitch -= dt) < 0) { s.tw[(s.side ^= 1)] = 1; s.nextTwitch = 2 + Math.random() * 5; } s.tw = s.tw.map((v) => Math.max(0, v - dt * 2.6));
      s.open = ease(s.open, asleep || petting ? 0 : 1, asleep ? 1.6 : 8, dt); const open = s.open * (1 - (still ? 0 : Math.sin(s.blink * Math.PI)));
      const close = 1 - clamp((dist - 0.9) / 3.6, 0, 1); s.pup = ease(s.pup, clamp(0.32 + (touch ? 0.15 : close * 0.4) + s.hot * 0.5, 0, 1), 6, dt);
      const br = still ? 0 : Math.sin(t * (asleep ? 1.5 : 2.2)) * (asleep ? 0.028 : 0.014), purr = petting && !still ? Math.sin(t * 157) * 0.006 * s.pet : 0;
      const wig = s.hot > 0.3 && !still ? Math.sin(t * 24) * 0.03 * s.hot * (0.5 + 0.5 * Math.sin(t * 2.6)) : 0; // the wiggle before a pounce
      const drive = (asleep ? 0.1 : 0.45 + s.hot * 1.1) * Math.sin(t * (asleep ? 0.9 : 2.1 + s.hot * 3)); s.tv += (-(s.tail - drive) * 22 - s.tv * 4) * dt; s.tail += s.tv * dt;
      const k = s.sink * s.sink * (3 - 2 * s.sink), R = turn(s.yaw * 0.62 * (1 - k * 0.5), 0.10 + s.nod * 0.34 * (s.nod > 0 ? 0.8 : 1) + k * 0.30 - s.boop * 0.1, -s.roll), at = [s.yaw * 0.10 + purr, 1.86 - s.nod * 0.05 + br * 1.4 - k * 0.80 - (petting ? 0.05 : 0) + s.boop * 0.06, 0.30 + k * 0.40];
      /* the lamp: at the cursor, held in front of the cloth */
      const li = touch ? [-1.9 + (still ? 0 : Math.sin(t * 0.5) * 0.9), 3.4] : [(P.x - b.left - V.ox) / V.S, (V.oy - (P.y - b.top)) / V.S]; if (asleep) { li[0] = -1.7; li[1] = 3.2; } // once he sleeps, the lamp is left by him
      const ls = still ? 99 : asleep ? 1 : 8; s.lx = ease(s.lx, clamp(li[0], -5, 9), ls, dt); s.ly = ease(s.ly, clamp(li[1], -1.4, 4.6), ls, dt);
      const knead = petting && !still, u = cat.u;
      gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(cat.p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform4f(u.uCam, V.ox * dens, V.oy * dens, V.S * dens, cv.height); gl.uniformMatrix3fv(u.uHead, false, [R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]); gl.uniform3fv(u.uAt, at); gl.uniform3f(u.uLamp, s.lx, s.ly, 3.1);
      gl.uniform4f(u.uEye, s.gx, -s.gy, open, s.pup); gl.uniform4f(u.uBody, wig, br, knead ? Math.max(0, Math.sin(t * 5)) * 0.07 : 0, knead ? Math.max(0, -Math.sin(t * 5)) * 0.07 : 0); gl.uniform4f(u.uTail, still ? 0.2 : clamp(s.tail, -1.15, 1.15), 0, 0, 0); const tw = (i) => Math.sin(s.tw[i] * 12) * 0.16 * s.tw[i] + s.hot * -0.1 + k * 0.12; gl.uniform4f(u.uEars, tw(0), tw(1), 0, 0); gl.uniform1f(u.uHere, 1);
      gl.drawArrays(gl.TRIANGLES, 0, 3); whiskers(R, at, still ? 0 : t, s.hot - k * 0.6);
      /* the line he sits behind carries the purr */
      const W = line.clientWidth, amp = petting && !still ? 9 * s.pet : 0, cx = hx - line.getBoundingClientRect().left;
      if (amp > 0.2) { let d = ''; for (let x = 0; x <= W; x += 5) { const g = Math.exp(-(((x - cx) / (W * 0.3)) ** 2)) * Math.sin((x / W) * Math.PI); d += `${x ? 'L' : 'M'}${x} ${(20 + Math.sin(x * 0.09 - t * 34) * amp * g).toFixed(1)}`; } path.setAttribute('d', d); s.flat = false; } else if (!s.flat || s.W !== W) { path.setAttribute('d', `M0 20H${W}`); s.flat = true; s.W = W; }
      speak(link ? 'link' : petting ? 'petting' : asleep ? 'asleep' : !touch && dist < 1.9 ? 'near' : 'watching'); f.read(petting ? '25 Hz purr' : 'Pet the cat');
    }
    const stop = run(f.foot, { step, arrive() { s.awake = 1e9; s.nextBlink = 0.5; P.at = Math.max(P.at, performance.now()); }, leave() { s.awake = 0; } });
    return () => { stop(); P.off(); ro.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
  }
  FEET.push({ name: 'Yogurt', mount });
})();
