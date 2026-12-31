// ─── Change the words here ───────────────────────────────────────────────
const WORDS = {
  year: '2027',
  greeting: 'Happy new year 2027',
};
const END = 61.5;          // seconds
// ─────────────────────────────────────────────────────────────────────────
{
const $ = id => document.getElementById(id), view = $('view');
const q = new URLSearchParams(location.search), FREEZE = q.has('t') ? +q.get('t') : null; // ?t=20 shows one still moment
const gl = view.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
if (!gl) { $('hint').textContent = 'Trình duyệt này không hỗ trợ WebGL2. Hãy mở bằng Safari hoặc Chrome bản mới.'; $('play').hidden = true; throw new Error('WebGL2 is not available'); }
const HDR = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
const rnd = Scene.rng(2027), TAU = Math.PI * 2;

// ─── Shaders ─────────────────────────────────────────────────────────────
const HEAD = `#version 300 es
precision highp float; precision highp int;
`;
const NOISE = `
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
// Every spark's place is a pure function of its age, so nothing is simulated.
const PATH = `
in vec3 aDir; in vec4 aRnd;
uniform vec2 uView,uO,uFrom; uniform float uAge,uR,uK,uG,uLife,uTrail,uWid,uSplit,uLift,uGain,uFlick; uniform mat3 uRot; uniform vec3 uC0,uC1; uniform vec2 uSwim,uTone;
out vec3 vCol; out vec2 vQ;
vec2 P(float t){
  if(uLift>0.){float k=clamp(t/uLift,0.,1.);k=1.-(1.-k)*(1.-k);vec2 p=mix(uFrom,uO,k);p.x+=sin(t*9.+uO.x)*uR*.01;return p;}
  float e=1.-exp(-uK*t);vec3 d=uRot*aDir;vec2 p=d.xy*uR*e*(1.+d.z*.16);
  p.y-=uG*(t-e/uK)/uK;
  if(uSplit>0.){float s=max(t-uSplit,0.),a=aRnd.w*6.2832;p+=vec2(cos(a),sin(a))*uR*.36*(1.-exp(-uK*1.7*s));}
  if(uSwim.x>0.){float s=smoothstep(.15,1.1,t)*uSwim.x*uR;p+=s*vec2(sin(t*uSwim.y*(.6+.7*aRnd.x)+aRnd.y*40.),cos(t*uSwim.y*(.5+.7*aRnd.z)+aRnd.w*40.));}
  return uO+p;
}
float lifeOf(){return uLift>0.?uLift:uLife*(.78+.34*aRnd.x);}
void put(vec2 p){gl_Position=vec4(p.x/(uView.x*.5),p.y/uView.y*2.-1.,0,1);}
`;
const STAR = HEAD + PATH + `
const float SEG=15.;
void main(){
  float u=float(gl_VertexID/2)/SEG,side=float(gl_VertexID&1)*2.-1.,L=lifeOf();
  float tt=uAge-u*min(uTrail,uAge);tt=max(tt,.0005);
  float tl=min(tt,L*1.02);
  vec2 p=P(tl),b=P(max(tl-.012,0.)),d=p-b;float l=length(d);d=l>.001?d/l:vec2(0,1);
  float w=uWid*(1.-.72*u);
  p+=vec2(-d.y,d.x)*side*w+d*(u==0.?w:0.);
  put(p);
  float k=tl/L,em=1.-smoothstep(.6,1.,k);
  if(uLift>0.)em=smoothstep(0.,.12,k)*(1.-smoothstep(.86,1.,k)*.8);
  float g=em*pow(1.-u,1.55)*uGain;
  if(uLift<=0.)g*=mix(.12,1.,smoothstep(.02,.32,uAge))*(uAge>L*1.02&&u<.001?0.:1.);
  g*=1.-uFlick*smoothstep(.35,.7,k)*step(.5,fract(aRnd.y*13.+uAge*(7.+6.*aRnd.z)));
  float turn=smoothstep(.32,.58,k+(aRnd.z-.5)*.12),sx=(uRot*aDir).x;
  if(uTone.x>0.)turn=step(0.,aDir.x+aDir.y*.3);
  if(uTone.y>0.){float f=k*2.6-.75-sx*.55;turn=step(.35,f);g*=smoothstep(.08,.30,abs(f-.35))*smoothstep(-.55,-.2,f);}
  vec3 c=mix(uC0,uC1,turn);
  c=mix(c,vec3(1.,.93,.8),(1.-smoothstep(.0,.16,k))*.75);
  vCol=c*g;vQ=vec2(side,0);
}`;
const STARF = HEAD + `in vec3 vCol;in vec2 vQ;out vec4 o;void main(){float a=exp(-4.5*vQ.x*vQ.x);o=vec4(vCol*a+dot(vCol,vec3(.33))*pow(a,6.)*.5,0.);}`;
// Glitter that falls off the stars
const SPARK = HEAD + PATH + `
uniform vec2 uWhen; uniform float uSl,uSize;
void main(){
  float L=lifeOf(),e=mix(uWhen.x,uWhen.y,aRnd.y)*L,a=uAge-e,sl=uSl*(.5+aRnd.z);
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  if(a<0.||a>sl||e<.02){gl_Position=vec4(9,9,9,1);vCol=vec3(0);vQ=c;return;}
  float an=aRnd.w*6.2832;vec2 p=P(e)+vec2(cos(an),sin(an))*uR*.055*(1.-exp(-3.*a))*(.3+aRnd.x);
  p.y-=uG*.22*a*a+uR*.02*a;
  put(p+c*uSize);vQ=c;
  float tw=step(.38,fract(aRnd.x*31.+uAge*(9.+9.*aRnd.z)));
  vCol=mix(uC1,vec3(1.,.95,.85),.45)*uGain*(1.-a/sl)*(.25+.95*tw);
}`;
const DOTF = HEAD + `in vec3 vCol;in vec2 vQ;out vec4 o;void main(){float r=dot(vQ,vQ);if(r>1.)discard;o=vec4(vCol*exp(-3.2*r),0.);}`;
// Words written in sparks
const WORDV = HEAD + `
in vec3 aDir; in vec4 aRnd;
uniform vec2 uView,uO,uC; uniform float uAge,uHold,uScale,uSize,uT,uFast,uEmber,uGain; uniform vec3 uC0,uC1;
out vec3 vCol; out vec2 vQ;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=c;
  vec2 goal=uC+aDir.xy*uScale;
  float k=uFast*(.75+.5*aRnd.x),m=1.-exp(-k*uAge);
  vec2 p=mix(uO,goal,m);p.y+=sin(m*3.14159)*uScale*.1*(aRnd.y-.3);
  p+=vec2(sin(uT*1.7+aRnd.x*40.),cos(uT*1.3+aRnd.y*40.))*uSize*.22;
  float g=uGain,s=uSize*(.75+.55*aRnd.z);
  float x=max(uAge-uHold-aRnd.x*.35,0.);
  p.y-=uScale*.34*x*x;p.x+=(aRnd.w-.5)*uScale*.4*x;g*=exp(-2.4*x);
  if(uEmber>.5){
    float per=1.6+aRnd.x,a=fract(uT/per+aRnd.y)*per;
    p=goal+vec2((aRnd.w-.5)*.09*a,-.10*a*a-.02*a)*uScale;g*=(1.-a/per)*smoothstep(.8,1.8,uAge)*step(uAge,uHold+.3)*.8*step(.4,fract(aRnd.z*9.+uT*7.));s*=.6;
  } else g*=.62+.38*sin(uT*(3.+6.*aRnd.z)+aRnd.w*40.)+step(.965,fract(aRnd.w*7.+uT*.7))*2.2;
  g*=smoothstep(0.,.35,uAge)*.9+.1;
  gl_Position=vec4((p+c*s)/vec2(uView.x*.5,uView.y*.5)-vec2(0,1),0,1);
  vCol=mix(mix(uC0,uC1,aDir.z),vec3(1.,.95,.85),(1.-m)*.7+.15*aRnd.y)*g;
}`;
// Fountains along the bridge
const JETV = HEAD + `
in vec3 aDir; in vec4 aRnd; uniform vec2 uView; uniform vec2 uWin[3]; uniform float uT,uDeck,uUnit,uSize,uN; uniform vec3 uC0; out vec3 vCol; out vec2 vQ;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=c;float per=1.25,a=fract(uT/per+aRnd.x)*per,e=uT-a,on=0.;
  for(int i=0;i<3;i++)on=max(on,step(uWin[i].x,e)*step(e,uWin[i].y));
  if(on<.5){gl_Position=vec4(9,9,9,1);vCol=vec3(0);return;}
  float j=floor(aRnd.y*uN),v=uUnit*(.62+.38*aRnd.z);vec2 vel=vec2((aRnd.w-.5)*uUnit*.24+sin(uT*1.6+j)*uUnit*.07,v-uUnit*.95*a);
  vec2 p=vec2(((j+.5)/uN-.5)*uView.x*.96,uDeck)+vec2(vel.x*a,v*a-uUnit*.475*a*a);vec2 d=normalize(vel);
  p+=(d*c.y*3.2+vec2(-d.y,d.x)*c.x)*uSize;if(p.y<uDeck*.9)on=0.;
  gl_Position=vec4(p/(uView*.5)-vec2(0,1),0,1);vCol=mix(vec3(1.,.85,.6),uC0,smoothstep(0.,.45,a))*on*1.9*(1.-a/per)*(.4+.6*step(.3,fract(aRnd.z*17.+uT*9.)));
}`;
// Waves: comets shot from the bridge one after another, so the row ripples along it
const WAVE = HEAD + `
in vec3 aDir; in vec4 aRnd; uniform vec2 uView; uniform float uAge,uDur,uMode,uH,uDeck,uWid,uThin; uniform vec3 uC0,uC1; out vec3 vCol; out vec2 vQ;
const float L=1.5;
float begin(){float x=aDir.x,m=abs(x-.5)*2.;return (uMode<.5?x:uMode<1.5?1.-x:uMode<2.5?m:1.-m)*uDur;}
vec2 P(float t){float e=1.-exp(-1.7*t),h=uH*(.82+.18*sin(aDir.x*12.566+uMode*2.));return vec2((aDir.x-.5)*uView.x*.97+sin(aDir.y)*h*e*1.15,uDeck+cos(aDir.y)*h*e*1.25-h*.34*(t-e/1.7)/1.7);}
void put(vec2 p){gl_Position=vec4(p/(uView*.5)-vec2(0,1),0,1);}
void hide(){gl_Position=vec4(9,9,9,1);vCol=vec3(0);vQ=vec2(0);}
`;
const WAVEV = WAVE + `void main(){
  float a=uAge-begin();if(a<0.||a>L+.7||uThin*aDir.z>.5){hide();return;}
  float u=float(gl_VertexID/2)/15.,side=float(gl_VertexID&1)*2.-1.,t=min(max(a-u*min(.62,a),.0005),L);
  vec2 p=P(t),d=normalize(p-P(max(t-.012,0.))+vec2(0,1e-4));float w=uWid*(1.-.7*u);p+=vec2(-d.y,d.x)*side*w+d*(u==0.?w:0.);put(p);
  float k=t/L;vCol=mix(mix(uC0,vec3(1.,.93,.8),.55*(1.-smoothstep(0.,.3,k))),uC1,smoothstep(.45,.8,k))*pow(1.-u,1.4)*(1.-smoothstep(.72,1.,k))*3.;vQ=vec2(side,0);
}`;
const WAVES = WAVE + `void main(){
  float age=uAge-begin();vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,p;float pop=step(.55,aRnd.x),g;
  if(uThin*aDir.z>.5){hide();return;}
  if(pop>.5){float a=age-L*.86,sl=.5+.5*aRnd.y;if(a<0.||a>sl){hide();return;}float n=aRnd.w*6.2832;p=P(L*.86)+vec2(cos(n),sin(n))*uH*.17*sqrt(aRnd.z)*(1.-exp(-5.*a));p.y-=uH*.22*a*a;g=(1.-a/sl)*4.*step(.35,fract(aRnd.y*31.+age*13.));}
  else{float e=aRnd.y*L*.9,a=age-e,sl=.35+.55*aRnd.z;if(a<0.||a>sl){hide();return;}p=P(e)+vec2((aRnd.w-.5)*uH*.09*a,-uH*.3*a*a);g=(1.-a/sl)*2.4*step(.35,fract(aRnd.x*31.+age*11.));}
  put(p+c*uWid*.85);vQ=c;vCol=mix(mix(uC0,uC1,pop),vec3(1.,.95,.85),.35)*g;
}`;
// Dragon fire
const FIREV = HEAD + `
in vec3 aDir; in vec4 aRnd; uniform vec2 uView,uO,uFireA,uFireB; uniform float uT,uH,uAim; out vec3 vCol; out vec2 vQ; out vec2 vN;
void main(){
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vQ=c;
  float per=1.05,a=fract(uT/per+aRnd.x)*per,e=uT-a;
  float on=max(step(uFireA.x,e)*step(e,uFireA.y),step(uFireB.x,e)*step(e,uFireB.y));
  if(on<.5){gl_Position=vec4(9,9,9,1);vCol=vec3(0);return;}
  float k=a/per,an=(aRnd.y-.5)*.5+uAim+sin(e*7.)*.06;
  float dist=uH*6.*(1.-exp(-2.1*a))*(.55+.55*aRnd.z);
  vec2 p=uO+vec2(cos(an),sin(an))*dist+vec2(0,uH*1.9*a*a);
  float s=uH*(.13+1.0*k)*(.6+.6*aRnd.w),r=aRnd.w*6.+a*2.;
  gl_Position=vec4((p+mat2(cos(r),sin(r),-sin(r),cos(r))*c*s)/(uView*.5)-vec2(0,1),0,1);
  vec3 col=mix(vec3(1.,.8,.42),vec3(1.,.36,.05),smoothstep(0.,.45,k));col=mix(col,vec3(.5,.05,.01),smoothstep(.4,1.,k));
  vCol=col*.62*(1.-k)*(1.-k)*smoothstep(0.,.05,k);vN=vec2(aRnd.x*30.,uT*1.6+aRnd.y*20.);
}`;
const FIREF = HEAD + NOISE + `in vec3 vCol;in vec2 vQ,vN;out vec4 o;void main(){float r=length(vQ);float n=vn(vQ*2.6+vN)*.65+vn(vQ*6.+vN)*.35;float a=smoothstep(1.,.1,r+(n-.4)*.9);o=vec4(vCol*a*a*1.5,0.);}`;
const QUAD = HEAD + `out vec2 uv;void main(){uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(uv*2.-1.,0,1);}`;
// Sky glow and drifting smoke, drawn small and stretched
const SKYF = HEAD + NOISE + `
in vec2 uv;out vec4 o;uniform vec2 uView;uniform float uT,uUnit;uniform vec4 uL[7];uniform vec3 uLC[7];uniform vec4 uS[12];
void main(){
  vec2 p=vec2((uv.x-.5)*uView.x,uv.y*uView.y)/uUnit;float y=uv.y;
  vec3 c=mix(vec3(.010,.010,.034),vec3(.0012,.0024,.010),smoothstep(0.,.7,y))+vec3(.040,.017,.012)*exp(-y*10.);
  vec2 w=p*1.25+vec2(-uT*.035,uT*.01);float n=fbm(w+fbm(w*1.7)*.9);
  float hw=uView.x*.5/uUnit;
  for(int i=0;i<5;i++){float f=float(i);vec2 b=p-vec2((f/4.*2.-1.)*hw*.86,.06);float a=1.5708+(2.-f)*.16+sin(uT*.22+f*1.9)*.3;vec2 d=vec2(cos(a),sin(a));float s=dot(b,d),e=abs(b.x*d.y-b.y*d.x)/(.012+.045*max(s,0.));
    if(s>0.)c+=vec3(.020,.029,.054)*exp(-e*e)*exp(-s*.95)*(.6+.6*n);}
  float haze=.05+.10*n,smoke=0.;
  for(int i=0;i<12;i++){vec4 s=uS[i];if(s.w<=0.)continue;vec2 d=p-s.xy;smoke+=s.w*exp(-dot(d,d)/(s.z*s.z));}
  smoke*=smoothstep(.22,.78,n)*1.5;smoke=min(smoke,1.3);
  c+=vec3(.0045,.005,.009)*smoke;
  for(int i=0;i<7;i++){vec4 l=uL[i];if(l.w<=0.)continue;vec2 d=p-l.xy;float r=dot(d,d);
    c+=uLC[i]*l.w*(haze*.30/(1.+r*6.)+smoke*.10/(1.+r*4.)+.20*exp(-r*30./(l.z*l.z)));}
  o=vec4(c,1.);
}`;
const BACKF = HEAD + NOISE + `
in vec2 uv;out vec4 o;uniform sampler2D uSky;uniform vec2 uView;uniform float uT,uUnit;
void main(){vec3 c=texture(uSky,uv).rgb;vec2 g=vec2(uv.x*uView.x,uv.y*uView.y)/uUnit*24.;vec2 i=floor(g),f=fract(g)-.5;float h=h2(i+3.);
  if(h>.86){vec2 j=vec2(h2(i+9.),h2(i+17.))-.5;float d=length(f-j*.7);c+=vec3(.75,.85,1.)*exp(-d*d*620.)*(h-.84)*4.2*(.7+.3*sin(uT*2.+h*90.))*smoothstep(.15,.6,uv.y);}
  o=vec4(c,1.);}`;
const CITYF = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec3 uAmb;void main(){vec4 t=texture(uTex,uv);o=vec4(pow(t.rgb,vec3(2.3))*1.35+t.a*uAmb*(.006+.16*t.rgb),t.a);}`;
const DRAGF = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec3 uAmb,uTint;uniform vec2 uReveal;uniform float uT,uDeck,uPulse;
void main(){vec4 t=texture(uTex,uv);float on=smoothstep(uReveal.x,uReveal.x-.05,uv.x);float edge=exp(-pow((uv.x-uReveal.x)*22.,2.))*step(uReveal.x,.999);
  float run=.82+.30*sin(uv.x*uReveal.y-uT*3.4);float under=uv.y<uDeck?.5:1.;
  vec3 c=uTint*(pow(t.r,2.7)*1.75+pow(t.r,8.)*.7)*run*uPulse+vec3(1.,.95,.8)*t.g*1.5;
  o=vec4(c*(on*under+.025+edge*1.6)+t.r*uAmb*.06,t.a);}`;
const TEXF = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform float uA;void main(){vec4 t=texture(uTex,uv);o=vec4(t.rgb*uA*1.25,t.a*uA*.6);}`;
const DOWNF = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uCap;
void main(){vec3 c=texture(uTex,uv).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uTex,uv+d*uPx).rgb;}c/=8.;o=vec4(uCap>0.?min(c,vec3(uCap)):c,1.);}`;
const UPF = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uTex;uniform vec2 uPx;uniform float uW;
void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uTex,uv+d*uPx*.5).rgb*2.;c+=texture(uTex,uv+(i<2?vec2(d.x,0):vec2(0,i==2?-1.:1.))*uPx).rgb;}o=vec4(c/12.*uW,1.);}`;
const FINALF = HEAD + NOISE + `
in vec2 uv;out vec4 o;uniform sampler2D uS,uB;uniform float uHz,uT,uAsp,uFade;uniform vec3 uAmb;
vec3 tone(vec3 c){c*=1.25;float m=max(c.r,max(c.g,c.b));c+=max(m-2.5,0.)*.10;c=pow(1.-exp(-c),vec3(.4545));float l=dot(c,vec3(.3,.59,.11));return max(mix(vec3(l),c,1.14),0.);}
void main(){
  vec3 c;
  if(uv.y>=uHz){vec2 s=vec2(uv.x,(uv.y-uHz)/(1.-uHz));c=texture(uS,s).rgb+texture(uB,s).rgb*.42;}
  else{
    float d=(uHz-uv.y)/uHz,z=1./(d+.07),h=d*uHz/(1.-uHz)*(1.+1.9*d);
    vec2 w=vec2((uv.x-.5)*uAsp*z*2.6,z*3.4);
    float n=vn(w*vec2(1.,2.2)+vec2(uT*.35,uT*.9))-.5,m=vn(w*vec2(2.7,5.)+vec2(-uT*.6,uT*1.5))-.5;
    vec2 off=vec2(n*.022+m*.014,(n*.07+m*.05))*(.12+d);
    c=vec3(0);float tw=0.;
    for(int i=0;i<6;i++){float k=float(i)/5.-.35,wt=1.-.12*float(i);vec2 s=vec2(uv.x+off.x*(1.+k),h+off.y+k*.055*(.2+d));s.y=abs(s.y);
      c+=(texture(uS,s).rgb*.6+texture(uB,s).rgb*.75)*wt;tw+=wt;}
    c=c/tw*mix(.82,.5,d);
    c+=vec3(.0008,.002,.005)+uAmb*.008*smoothstep(.1,.45,n+m*.6);
    c*=smoothstep(0.,.02,d)*.5+.5;
  }
  vec2 v=uv-.5;c*=1.-dot(v,v)*.45;
  c=tone(c*uFade);o=vec4(c+(h2(gl_FragCoord.xy+fract(uT)*61.)-.5)/160.,1.);
}`;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'aDir'); gl.bindAttribLocation(p, 1, 'aRnd'); gl.linkProgram(p);
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name);
    u[k] = { 5126: v => gl.uniform1f(l, v), 35664: v => gl.uniform2fv(l, v), 35665: v => gl.uniform3fv(l, v), 35666: v => gl.uniform4fv(l, v), 35675: v => gl.uniformMatrix3fv(l, false, v), 35678: v => gl.uniform1i(l, v) }[a.type]; }
  return { use(vals) { gl.useProgram(p); this.set(vals); }, set(vals) { for (const k in vals) if (u[k]) u[k](vals[k]); } };
}
const pStar = program(STAR, STARF), pSpark = program(SPARK, DOTF), pWord = program(WORDV, DOTF), pFire = program(FIREV, FIREF), pJet = program(JETV, DOTF), pWave = program(WAVEV, STARF), pWaveS = program(WAVES, DOTF),
  pSky = program(QUAD, SKYF), pBack = program(QUAD, BACKF), pCity = program(QUAD, CITYF), pDrag = program(QUAD, DRAGF), pTex = program(QUAD, TEXF),
  pDown = program(QUAD, DOWNF), pUp = program(QUAD, UPF), pFinal = program(QUAD, FINALF);

// ─── Shapes ──────────────────────────────────────────────────────────────
function mesh(points) { // [x, y, z, r0?, r1?, r2?, r3?]
  const d = new Float32Array(points.length * 7);
  points.forEach((p, i) => { for (let k = 0; k < 7; k++) d[i * 7 + k] = p[k] ?? rnd(); });
  const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribDivisor(0, 1);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 28, 12); gl.vertexAttribDivisor(1, 1); gl.bindVertexArray(null);
  return { vao, n: points.length, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(b); } };
}
const sphere = (n, thick = .1) => Array.from({ length: n }, (_, i) => { const z = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - z * z), a = i * 2.39996, s = 1 - thick * rnd(); return [Math.cos(a) * r * s, Math.sin(a) * r * s, z * s]; });
const ring = (n, r) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r, 0]);
const outline = (n, f) => Array.from({ length: n }, (_, i) => [...f(i / n), 0]);
const star5 = n => outline(n, u => { const a = u * 10, i = Math.floor(a), f = a - i, P = k => { const q = k % 2 ? .42 : 1, z = Math.PI / 2 + k * Math.PI / 5; return [Math.cos(z) * q, Math.sin(z) * q]; }, p = P(i), w = P(i + 1); return [p[0] + (w[0] - p[0]) * f, p[1] + (w[1] - p[1]) * f]; });
const spiral = n => outline(n, u => { const a = u * TAU * 2.6, q = .1 + .9 * u; return [Math.cos(a) * q, Math.sin(a) * q]; });
const butterfly = n => outline(n, u => { const a = u * TAU, q = (Math.exp(Math.sin(a)) - 2 * Math.cos(4 * a) + Math.sin((2 * a - Math.PI) / 24) ** 5) / 3.6; return [Math.cos(a) * q, Math.sin(a) * q - .1]; });
const shape = (dirs, reps, over = {}) => ({ stars: mesh(dirs), sparks: mesh(Array.from({ length: reps }, () => dirs).flat().map(d => d.slice(0, 3))), ...over });
const G = {
  big: shape(sphere(330), 7), mid: shape(sphere(190), 6), small: shape(sphere(90, .3), 5), core: shape(sphere(70, .4), 1),
  ring: shape(ring(80, 1), 4),
  palm: shape(sphere(17, .25), 70),
  cross: { stars: mesh(sphere(26, .2).flatMap(d => [0, 1, 2, 3].map(i => [...d, .5, .5, .5, i / 4 + .06]))), sparks: mesh(sphere(26).flatMap(d => [0, 1, 2, 3, 4, 5].map(() => d))) },
  fan: shape(Array.from({ length: 15 }, (_, i) => { const a = (i / 14 - .5) * 1.5; return [Math.sin(a), Math.cos(a), 0]; }), 40),
  star: shape(star5(120), 5), spiral: shape(spiral(130), 5), butterfly: shape(butterfly(190), 4),
  dahlia: shape(sphere(46, .06), 8), spider: shape(sphere(30, .12), 20), fish: shape(sphere(58, .5), 12), leaf: shape(sphere(64, .5), 6),
  tail: shape(sphere(54, .5).map(([x, y, z]) => [x, Math.abs(y) * .8 + .2, z]), 34), tip: shape(sphere(22, .3), 5),
  one: { stars: mesh([[0, 0, 0, .5]]), sparks: mesh(Array.from({ length: 70 }, () => [0, 0, 0, .5])) },
};
// k: drag, g: fall, trail/wid: streak, sp: [from, to, spark life, gain]
const KIND = {
  peony: { geo: 'big', k: 2.3, g: .26, life: 2, trail: .2, wid: 1.25, gain: 2.5 },
  chrys: { geo: 'big', k: 1.9, g: .26, life: 2.5, trail: .62, wid: 1, gain: 2.1, flick: .8, sp: [.45, 1.05, .7, 2.2] },
  crackle: { geo: 'mid', k: 2.1, g: .28, life: 1.9, trail: .3, wid: 1.1, gain: 2.3, sp: [.8, 1.45, .16, 7], crackle: 1.3 },
  willow: { geo: 'mid', k: 1.35, g: .36, life: 4.4, trail: 1.5, wid: .95, gain: 1.7, sp: [.15, 1, .95, 2.4] },
  kamuro: { geo: 'big', k: 1.5, g: .3, life: 5, trail: 1.9, wid: .9, gain: 1.45, sp: [.2, 1.05, 1, 2.6], crackle: 2 },
  palm: { geo: 'palm', k: 1.6, g: .42, life: 2.7, trail: 1.1, wid: 2.7, gain: 2.1, sp: [.05, 1, .6, 2.6] },
  ring: { geo: 'ring', k: 2.2, g: .22, life: 2.1, trail: .2, wid: 1.5, gain: 3 },
  cross: { geo: 'cross', k: 1.9, g: .26, life: 2.1, trail: .42, wid: 1.6, gain: 3, split: .75, crackle: .7 },
  small: { geo: 'small', k: 2.6, g: .3, life: 1.5, trail: .3, wid: 1.1, gain: 2.4, sp: [.5, 1.1, .4, 2.5] },
  core: { geo: 'core', k: 2.5, g: .24, life: 1.7, trail: .15, wid: 1.3, gain: 3 },
  dahlia: { geo: 'dahlia', k: 2, g: .2, life: 2.5, trail: .16, wid: 3.4, gain: 2.6 },
  half: { geo: 'big', k: 2.2, g: .24, life: 2.2, trail: .3, wid: 1.3, gain: 2.7, tone: [1, 0] },
  ghost: { geo: 'big', k: 2.5, g: .16, life: 3, trail: .16, wid: 1.6, gain: 3, tone: [0, 1] },
  spider: { geo: 'spider', k: 3.4, g: .07, life: 1.9, trail: 1.2, wid: 1.7, gain: 2.6, sp: [.2, 1.1, .5, 2.2] },
  tail: { geo: 'tail', k: 1.5, g: .62, life: 4, trail: 1.7, wid: 1.3, gain: 2, sp: [.1, 1, .8, 2.6] },
  strobe: { geo: 'mid', k: 1.9, g: .15, life: 2.1, trail: .1, wid: .8, gain: .7, sp: [.25, 1.9, .13, 9], crackle: 1 },
  rain: { geo: 'mid', k: 2.2, g: .3, life: 1.7, trail: .4, wid: 1, gain: 2, sp: [.5, 1.6, 1.7, 3.2], crackle: 1.2 },
  fish: { geo: 'fish', k: 2.8, g: .1, life: 2.9, trail: .3, wid: 1.6, gain: 2.8, swim: [.15, 10], sp: [.3, 1, .35, 1.8] },
  leaf: { geo: 'leaf', k: 2, g: .13, life: 5, trail: .1, wid: 3.6, gain: 1.9, swim: [.07, 2.6] },
  star: { geo: 'star', k: 2.4, g: .12, life: 2.6, trail: .24, wid: 1.6, gain: 3, sp: [.5, 1.05, .5, 2], flat: 1 },
  spiral: { geo: 'spiral', k: 2.3, g: .12, life: 2.6, trail: .24, wid: 1.6, gain: 3, sp: [.5, 1.05, .5, 2], flat: 1 },
  butterfly: { geo: 'butterfly', k: 2.3, g: .1, life: 2.9, trail: .22, wid: 1.5, gain: 2.8, flat: 1 },
  tip: { geo: 'tip', k: 3, g: .3, life: 1, trail: .2, wid: 1.2, gain: 2.6, sp: [.6, 1.3, .15, 5] },
  fan: { geo: 'fan', k: 1.7, g: .55, life: 1.7, trail: .6, wid: 1.8, gain: 2.6, sp: [.1, 1, .6, 2.4], flat: 1 },
};
const C = { gold: [1, .62, .2], amber: [1, .42, .08], red: [1, .09, .06], pink: [1, .2, .5], violet: [.56, .2, 1], blue: [.12, .34, 1], cyan: [.1, .85, 1], green: [.18, 1, .28], lime: [.65, 1, .15], white: [.95, .93, 1], silver: [.75, .85, 1] };

// ─── Choreography ────────────────────────────────────────────────────────
// x: -1 left … 1 right,  y: 0 water … 1 top of the screen,  r: size
const shells = [];
function fire(t, kind, x, y, r, c0, c1 = c0, o = {}) {
  const K = KIND[kind], a = (rnd() - .5) * 1.2, b = (rnd() - .5) * 1.2 + (kind === 'ring' ? .9 : 0), c = K.flat ? 0 : rnd() * TAU, tilt = K.flat ? 0 : 1;
  const [ca, sa, cb, sb, cc, sc] = [Math.cos(a * tilt), Math.sin(a * tilt), Math.cos(b * tilt), Math.sin(b * tilt), Math.cos(c), Math.sin(c)];
  const rot = [cb * cc, cb * sc, -sb, sa * sb * cc - ca * sc, sa * sb * sc + ca * cc, sa * cb, ca * sb * cc + sa * sc, ca * sb * sc - sa * cc, ca * cb];
  const s = { t, kind, x, y, r, c0: C[c0], c1: C[c1], rot, lift: o.lift ?? (kind === 'fan' ? 0 : 1.15), wide: o.wide, from: o.from ?? x * .72 + (rnd() - .5) * .12, vol: o.vol ?? Math.min(.95, r * .75), crackle: K.crackle && r > .5 ? K.crackle : 0 };
  shells.push(s); return s;
}
const saturn = (t, x, y, r, a, b) => { fire(t, 'peony', x, y, r * .62, a); fire(t, 'ring', x, y, r * 1.1, b, b, { lift: 0, vol: 0 }); };
const pistil = (t, k, x, y, r, a, b, c) => { fire(t, k, x, y, r, a, b); fire(t, 'core', x, y, r * .42, c, c, { lift: 0, vol: 0 }); };
const FIRES = [[29.3, 31.3], [32.3, 34.6]];
for (const k in C) C[k] = C[k].map(v => v ** 1.9);
const mix = ['red', 'cyan', 'gold', 'violet', 'green', 'pink', 'blue', 'lime', 'amber', 'white'], any = () => mix[rnd() * mix.length | 0];
// A shell that opens into a ring of smaller shells
const bouquet = (t, x, y, r, kind, cols) => { fire(t, 'core', x, y, r * .5, 'white', 'gold'); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3; fire(t + .7 + i * .07, kind, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .24, r * .4, cols[i % cols.length], 'white', { lift: 0, vol: .22 }); } };
// Roman candles: comets sweeping like a hand fan from one point on the bridge
const sweep = (t, from, dir, c, n = 11) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * 1.7 * dir; fire(t + i * .11 + .75, 'tip', from + Math.sin(a) * .75, .1 + Math.cos(a) * .42, .2, c, 'white', { from, lift: .75, vol: .12 }); } };

// 6 s: midnight
fire(6, 'kamuro', 0, .66, 1, 'gold', 'gold', { vol: 1 }); fire(6.15, 'chrys', -.62, .5, .62, 'red', 'gold'); fire(6.3, 'chrys', .62, .52, .62, 'red', 'gold');
for (const x of [-.8, -.4, 0, .4, .8]) fire(6 + Math.abs(x) * .4, 'fan', x, .05, .55, 'gold', 'amber', { vol: .3 });
// 8–13: the year, with small shells low on both sides
[[8.5, 'small', -.7, .3, 'pink'], [9.25, 'ring', .7, .32, 'cyan'], [10, 'spider', -.4, .26, 'gold'], [10.75, 'fish', .42, .28, 'lime'], [11.5, 'cross', -.7, .33, 'green'], [12.25, 'strobe', .7, .3, 'white'], [12.9, 'small', 0, .26, 'amber']].forEach(([t, k, x, y, c]) => fire(t, k, x, y, .42, c, 'white', { vol: .4 }));
// 14–22: spheres — peony, dahlia, chrysanthemum, two-tone, ghost
pistil(14, 'peony', -.34, .7, .85, 'red', 'pink', 'white'); fire(15, 'dahlia', .42, .64, .85, 'violet', 'cyan'); fire(15.5, 'dahlia', -.55, .5, .6, 'amber', 'gold');
fire(16, 'chrys', .02, .76, .95, 'gold', 'green'); fire(17, 'half', -.42, .66, .8, 'red', 'blue'); fire(17.5, 'half', .5, .6, .72, 'lime', 'pink');
fire(18, 'ghost', 0, .7, 1.02, 'cyan', 'red'); sweep(18.4, -.62, 1, 'gold'); sweep(18.8, .62, -1, 'gold');
fire(20, 'crackle', -.4, .72, .78, 'amber', 'gold'); fire(20.5, 'crackle', .45, .62, .72, 'blue', 'gold'); fire(21.2, 'ghost', 0, .72, .85, 'violet', 'lime');
// 22–29: shapes — saturn, star, butterfly, spiral, palms, crossettes, fish, shell of shells
saturn(22, -.32, .7, .82, 'gold', 'cyan'); fire(22.6, 'star', .52, .47, .46, 'gold', 'white'); fire(23.3, 'butterfly', -.42, .6, .62, 'pink', 'cyan'); fire(23.8, 'spiral', .4, .8, .56, 'lime', 'gold');
fire(24.6, 'palm', 0, .72, .98, 'gold', 'amber'); fire(25, 'palm', -.62, .5, .62, 'green', 'gold'); fire(25.2, 'palm', .62, .52, .62, 'red', 'gold');
fire(26, 'cross', -.32, .72, .88, 'cyan', 'white'); fire(26.5, 'cross', .42, .62, .8, 'pink', 'gold'); fire(27, 'fish', -.45, .56, .68, 'gold', 'white'); fire(27.3, 'fish', .4, .74, .72, 'cyan', 'white');
bouquet(28, 0, .68, 1, 'small', ['red', 'gold', 'green', 'blue', 'pink', 'cyan', 'violet']);
// 29–35: the dragon breathes fire — mines, spiders, strobes, golden rain
[[29.4, -.8, 'red'], [30, -.4, 'amber'], [30.6, 0, 'red'], [32.4, -.8, 'gold'], [32.9, -.4, 'red'], [33.4, 0, 'gold'], [34.2, -.6, 'red']].forEach(([t, x, c]) => fire(t, 'fan', x, .06, .6, c, 'gold', { vol: .4 }));
fire(30.4, 'spider', -.35, .72, 1, 'gold', 'white'); fire(31.4, 'strobe', .1, .74, .85, 'red', 'white'); fire(32.2, 'spider', -.5, .6, .8, 'red', 'gold'); fire(33, 'rain', -.1, .76, .85, 'amber', 'gold'); fire(34.4, 'spider', .2, .72, .95, 'silver', 'white');
// 35.6–42: slow — willow, horsetails, brocade, falling leaves
fire(35.7, 'willow', -.25, .76, 1, 'gold', 'amber'); [[36.9, -.66, .66], [37.15, 0, .8], [37.4, .66, .66]].forEach(([t, x, y]) => fire(t, 'tail', x, y, .5, 'silver', 'gold', { vol: .5 }));
fire(38.6, 'kamuro', .34, .76, .95, 'silver', 'gold'); fire(39.6, 'leaf', -.42, .72, .75, 'red', 'amber'); fire(40.1, 'leaf', .3, .62, .65, 'pink', 'gold'); fire(40.6, 'willow', 0, .8, 1.05, 'gold', 'gold');
// 42–51: finale, everything together
const all = ['peony', 'cross', 'dahlia', 'crackle', 'half', 'spider', 'chrys', 'ghost', 'palm', 'strobe', 'fish', 'rain'];
for (let i = 0; i < 16; i++) { const t = 42 + i * .5, side = i % 2 ? 1 : -1, x = side * (.12 + rnd() * .5), y = .56 + rnd() * .26, r = .66 + rnd() * .3, k = all[i % all.length], c = any(); fire(t, k, x, y, r, c, any()); if (i % 3 === 0) fire(t, 'core', x, y, r * .4, any(), 'white', { lift: 0, vol: 0 }); fire(t + .25, i % 4 === 1 ? 'ring' : 'small', -side * (.3 + rnd() * .6), .3 + rnd() * .2, .42, any(), any(), { vol: .35 }); }
[[42.2, -.7, 1, 'red'], [42.2, .7, -1, 'cyan'], [44.6, 0, 1, 'gold'], [46.4, -.7, 1, 'violet'], [46.4, .7, -1, 'lime'], [48.2, 0, -1, 'gold']].forEach(([t, x, d, c]) => sweep(t, x, d, c, 9));
for (let i = 0; i < 8; i++) fire(42.5 + i * 1, 'fan', ((i * 3) % 7 - 3) / 3.4, .05, .58, any(), 'gold', { vol: .25 });
bouquet(47.5, 0, .7, 1, 'ring', ['cyan', 'pink', 'gold']);
[-.6, .6].forEach((x, i) => fire(49.7 + i * .2, 'willow', x, .7, .85, 'gold', 'amber')); fire(50.4, 'kamuro', 0, .72, 1.25, 'gold', 'gold', { vol: 1 });
// 52–60: a calm golden goodbye
[[52.8, 'willow', -.4, .7, .8, 'gold', 'amber'], [54, 'dahlia', .42, .62, .62, 'pink', 'gold'], [55.2, 'willow', .3, .76, .9, 'gold', 'gold'], [56.4, 'leaf', -.42, .64, .66, 'amber', 'gold'], [57.4, 'tail', .5, .66, .5, 'silver', 'gold'], [58.2, 'kamuro', 0, .72, 1.1, 'gold', 'gold']].forEach(([t, k, x, y, r, a, b]) => fire(t, k, x, y, r, a, b, { vol: .5 }));
[[54.4, -.72, .24, 'gold'], [55.6, .72, .26, 'amber'], [56.8, -.6, .22, 'cyan'], [57.8, .6, .22, 'gold'], [59.2, -.76, .26, 'gold'], [59.2, .76, .26, 'gold']].forEach(([t, x, y, c]) => fire(t, 'small', x, y, .36, c, 'white', { vol: .28 }));
const JETS = [[15.8, 21.4], [42, 50.4], [52.4, 1e6]];
// Waves rising from the bridge: [start, direction (0 left to right, 1 right to left, 2 centre out, 3 edges in), seconds to travel, height, colours]
const WAVE_LIST = [[6, 2, .8, .42, 'gold', 'white'], [13.2, 0, 1.1, .4, 'cyan', 'blue'], [14.4, 1, 1.1, .4, 'pink', 'violet'], [18.6, 3, 1, .44, 'gold', 'red'], [21, 0, 1, .42, 'lime', 'green'], [21.7, 1, 1, .42, 'gold', 'amber'],
  [25.4, 2, .9, .4, 'violet', 'cyan'], [28.6, 0, .9, .44, 'red', 'gold'], [31.5, 1, 1, .44, 'red', 'gold'], [35, 2, 1.2, .46, 'gold', 'white'], [38, 0, 1.5, .4, 'silver', 'white'], [40.2, 1, 1.5, .4, 'gold', 'amber'],
  [42, 0, .9, .46, 'red', 'gold'], [42.9, 1, .9, .46, 'cyan', 'white'], [44, 2, .8, .5, 'gold', 'pink'], [45, 0, .8, .46, 'lime', 'cyan'], [45.8, 1, .8, .46, 'violet', 'pink'], [46.8, 3, .8, .5, 'red', 'white'], [47.8, 0, .7, .5, 'gold', 'red'], [48.5, 1, .7, .5, 'blue', 'cyan'], [49.2, 2, .6, .56, 'gold', 'white'], [50, 2, .5, .6, 'gold', 'white'],
  [53.4, 0, 1.6, .42, 'gold', 'amber'], [55.4, 1, 1.6, .42, 'gold', 'pink'], [57.4, 3, 1.4, .46, 'gold', 'white'], [59, 2, 1, .54, 'gold', 'white']];
const waveSounds = WAVE_LIST.flatMap(([t, m, d]) => Array.from({ length: 13 }, (_, i) => { const x = i / 12, c = Math.abs(x - .5) * 2; return { t: t + [x, 1 - x, c, 1 - c][m] * d, x: x * 2 - 1, lift: 0, vol: .15, crackle: 0 }; }));
shells.sort((a, b) => a.t - b.t);
const MAXLIFE = 7;

// ─── Words ───────────────────────────────────────────────────────────────
// Each word becomes a cloud of target points. lines: [text, relative size]
const words = [
  ...[5, 4, 3, 2, 1].map((n, i) => ({ t: 1 + i, hold: .62, fast: 9, lines: [[String(n), 1]], font: 'Sans', y: .62, fit: [.5, .34], n: 620, c0: C.gold, c1: C.white })),
  { t: 7.7, hold: 5.1, fast: 3.4, lines: [[WORDS.year, 1]], font: 'Sans', y: .64, wy: .77, fit: [.84, .4], wfit: [.7, .27], n: 3000, c0: C.amber, c1: [1, .8, .4], ember: 1 },
];
function makeWord(w, W, H) {
  const lines = w.lines || (W < H * 1.1 ? w.tall : w.wide), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), px = 170;
  const font = s => `${w.font === 'Script' ? 700 : 600} ${px * s}px ${w.font}, cursive`, m = lines.map(([t, s]) => { g.font = font(s); return g.measureText(t).width; });
  const lead = w.font === 'Script' ? 1.12 : 1, hs = lines.map(([, s]) => px * s * lead), pad = px * .4;
  c.width = Math.max(...m) + pad * 2; c.height = hs.reduce((a, b) => a + b, 0) + pad * 2; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff';
  let y = pad; lines.forEach(([t, s], i) => { y += hs[i]; g.font = font(s); g.fillText(t, c.width / 2, y - hs[i] * .2); });
  const d = g.getImageData(0, 0, c.width, c.height).data; let ink = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
  for (let i = 3, k = 0; i < d.length; i += 4, k++) if (d[i] > 128) { ink++; const x = k % c.width, yy = k / c.width | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, yy); y1 = Math.max(y1, yy); }
  const step = Math.sqrt(ink / w.n), bw = x1 - x0, bh = y1 - y0, pts = [];
  for (let row = 0, yy = y0; yy <= y1; yy += step * .87, row++) for (let x = x0 + (row % 2) * step / 2; x <= x1; x += step)
    if (d[((yy | 0) * c.width + (x | 0)) * 4 + 3] > 128) pts.push([(x - x0 - bw / 2 + (rnd() - .5) * step * .35) / bw, (bh / 2 - (yy - y0) + (rnd() - .5) * step * .35) / bw, (yy - y0) / bh]);
  const fit = W > H * 1.1 && w.wfit || w.fit; w.at = W > H * 1.1 && w.wy || w.y; w.mesh?.free(); w.mesh = mesh(pts); w.scale = fit[0] * W; if (w.scale * bh / bw > fit[1] * H) w.scale = fit[1] * H * bw / bh; w.half = w.scale * bh / bw / 2 / H;
  w.sc = w.scale / W; w.size = step / bw * .8;
}

// ─── Render targets and artwork ──────────────────────────────────────────
const empty = gl.createVertexArray();
function target(w, h) { w = Math.max(2, w | 0); h = Math.max(2, h | 0); const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex);
  if (HDR) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  params(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, fb, w, h, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); } }; }
function params() { for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
function upload(tex, canvas) { gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); params(); }
const tCity = gl.createTexture(), tDrag = gl.createTexture(), tCap = gl.createTexture();
let W, H, HS, HZ, unit, S, sky, mips = [], art = {}, quality = 1, capText = '';
let fixed = null; // set to [width, height] when rendering the videos

function size() {
  const cw = innerWidth, ch = innerHeight, dpr = Math.min(devicePixelRatio || 1, 3);
  if (fixed) [W, H] = fixed; else {
    let k = dpr; const cap = 3.4e6; if (cw * ch * k * k > cap) k = Math.sqrt(cap / (cw * ch)); k *= quality;
    W = Math.max(2, Math.round(cw * k / 2) * 2); H = Math.max(2, Math.round(ch * k / 2) * 2);
  }
  view.width = W; view.height = H; HZ = W < H ? .25 : .23; HS = Math.round(H * (1 - HZ)); unit = Math.min(W, HS * 1.12) * .5;
  [S, sky, ...mips].forEach(x => x?.free()); S = target(W, HS); sky = target(W / 5, HS / 5); mips = [];
  for (let i = 1; i < 7 && Math.min(W, HS) >> i > 4; i++) mips.push(target(W >> i, HS >> i));
}
function paint() { // artwork depends on the screen shape only, not on quality
  const key = (W / H).toFixed(3); if (art.key === key) return; const k = Math.min(1, 2600 / W), w = Math.round(W * k), h = Math.round(HS * k);
  upload(tCity, Scene.city(w, h)); const d = Scene.dragon(w, h), L = Scene.layout(w, h); upload(tDrag, d.canvas);
  art = { key, mouth: [d.mouth[0] / w - .5, d.mouth[1] / h], head: d.h / w, deck: L.deck / h, wave: w / L.L * 26 };
  words.forEach(x => makeWord(x, W, HS)); capText = '';
}
function resize() { size(); paint(); }
function caption(text, y, px) {
  if (text === capText) return; capText = text; const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = HS;
  g.font = `700 ${px}px Script, cursive`; const m = g.measureText(text).width; if (m > W * .88) g.font = `700 ${px * W * .88 / m}px Script, cursive`;
  g.textAlign = 'center'; g.fillStyle = '#ffdf9c'; g.fillText(text, W / 2, HS * (1 - y)); upload(tCap, c);
}

// ─── Drawing one moment ──────────────────────────────────────────────────
const extra = []; // fireworks launched by tapping
const bind = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
const full = () => { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); };
const to = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fb : null); gl.viewport(0, 0, t ? t.w : W, t ? t.h : H); };
const mixC = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const TINTS = [[1, .32, .018], [1, .32, .018], [.04, 1, .16], [.03, .26, 1], [.46, .07, 1], [1, .055, .015], [1, .32, .018]], TT = [0, 15, 18.5, 22, 25.5, 29, 35.5];
function tint(t) { if (t > 51) return TINTS[6]; if (t > 42) return mixC(TINTS[1 + ((t - 42) / 1.5 | 0) % 5], TINTS[1 + (((t - 42) / 1.5 | 0) + 1) % 5], smooth(.6, 1, (t - 42) / 1.5 % 1)); let i = 0; while (i < 6 && t > TT[i + 1]) i++; return i >= 6 ? TINTS[6] : mixC(TINTS[i], TINTS[i + 1], smooth(TT[i + 1] - 1.2, TT[i + 1], t)); }

function draw(T, idle) {
  const px = Math.max(1, Math.min(W, H) / 700), V = [W, HS], live = [], L = [], smoke = [];
  const wt = idle ?? T; // wall time for water and twinkle
  const each = (s, at) => { const a = at - s.t; if (a < -s.lift || a > MAXLIFE + 4) return; const wide = s.wide && W > H; s.ox = (wide ? s.wide[0] : s.x) * W / 2; s.oy = (wide ? s.wide[1] : s.y) * HS; if (a < MAXLIFE) live.push([s, a]);
    if (a >= 0 && s.vol && s.kind !== 'fan') { const p = [s.ox / unit, s.oy / unit]; const w = (Math.exp(-a * 5) * 2.4 + Math.exp(-a * 1.1) * .8) * s.r * (1 - smooth(2.5, 4, a));
      if (w > .01) L.push([w, p, mixC(s.c0, s.c1, smooth(.8, 1.4, a)), s.r]);
      if (a > .3) smoke.push([p[0] - a * .055, p[1] - .03 - a * .012, s.r * (.42 + a * .07), s.r * .8 * smooth(.3, 1.2, a) * (1 - smooth(4, 11, a))]); } };
  if (idle == null) for (const s of shells) each(s, T); for (const s of extra) each(s, wt);
  let flame = 0; if (idle == null) for (const [a, b] of FIRES) flame = Math.max(flame, smooth(a, a + .4, T) * (1 - smooth(b, b + .7, T)));
  const mouth = [art.mouth[0] * W, art.mouth[1] * HS]; if (flame) L.push([flame * (1.5 + .3 * Math.sin(T * 31)), [mouth[0] / unit + .25, mouth[1] / unit + .1], [1, .4, .08], .8]);
  L.sort((a, b) => b[0] - a[0]); smoke.sort((a, b) => b[3] - a[3]);
  const la = new Float32Array(28), lc = new Float32Array(21), sm = new Float32Array(48), amb = [0, 0, 0];
  L.forEach(([w, p, c, r], i) => { for (let k = 0; k < 3; k++) amb[k] += c[k] * w; if (i < 7) { la.set([p[0], p[1], r, w], i * 4); lc.set(c.map(v => v / (.55 + .3 * c[0] + 1.1 * c[1])), i * 3); } }); smoke.slice(0, 12).forEach((s, i) => sm.set(s, i * 4));
  for (let k = 0; k < 3; k++) amb[k] = 2.4 * (1 - Math.exp(-amb[k] / 2.4));

  gl.disable(gl.BLEND); to(sky); pSky.use({ uView: V, uT: wt, uUnit: unit, uL: la, uLC: lc, uS: sm }); full();
  to(S); bind(0, sky.tex); pBack.use({ uSky: 0, uView: V, uT: wt, uUnit: unit }); full();

  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  // streaks
  pStar.use({ uView: V });
  const setup = (s, a, K) => ({ uO: [s.ox, s.oy], uAge: a, uR: s.r * unit, uK: K.k, uG: K.g * unit, uLife: K.life, uTrail: K.trail, uWid: K.wid * px * (.8 + .35 * s.r), uSplit: K.split || 0, uLift: 0, uGain: K.gain * (HDR ? 1 : .5), uSwim: K.swim || [0, 0], uTone: K.tone || [0, 0], uFlick: K.flick || 0, uRot: s.rot, uC0: s.c0, uC1: s.c1 });
  const rising = (s, a) => ({ uFrom: [s.from * W / 2, HS * art.deck], uO: [s.ox, s.oy], uAge: a + s.lift, uLift: s.lift, uR: unit, uG: .5 * unit, uK: 2, uTrail: .32, uWid: 1.3 * px, uSplit: 0, uGain: 1.7, uSwim: [0, 0], uTone: [0, 0], uFlick: 0, uRot: s.rot, uC0: C.gold, uC1: C.gold });
  for (const [s, a] of live) { const K = KIND[s.kind], m = a < 0 ? G.one : G[K.geo]; if (a >= 0 && a > K.life * 1.15 + K.trail) continue; pStar.set(a < 0 ? rising(s, a) : setup(s, a, K)); gl.bindVertexArray(m.stars.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 32, m.stars.n); }
  pSpark.use({ uView: V });
  for (const [s, a] of live) { const K = KIND[s.kind]; let m, sp;
    if (a < .35 && s.lift) { pSpark.set({ ...rising(s, a), uWhen: [0, 1], uSl: .4, uSize: 1.1 * px, uGain: 1.3 }); gl.bindVertexArray(G.one.sparks.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.one.sparks.n); }
    if (a < 0 || !(sp = K.sp)) continue; m = G[K.geo].sparks; pSpark.set({ ...setup(s, a, K), uWhen: [sp[0], sp[1]], uSl: sp[2], uSize: 1.35 * px, uGain: sp[3] * (HDR ? 1 : .5) }); gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m.n); }
  // words
  if (idle == null) for (const w of words) { const a = T - w.t; if (a < 0 || a > w.hold + 2.2) continue; const sc = w.sc * W;
    const o = { uView: V, uO: [0, w.at * HS], uC: [0, w.at * HS], uAge: a, uHold: w.hold, uScale: sc, uSize: Math.max(w.size * sc, .9), uT: T, uFast: w.fast, uGain: 1.75, uC0: w.c0, uC1: w.c1 };
    gl.bindVertexArray(w.mesh.vao); pWord.use({ ...o, uEmber: 0 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.mesh.n); if (w.ember) { pWord.set({ uEmber: 1 }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.mesh.n >> 1); } }
  // waves and fountains rise from behind the bridge
  if (idle == null) for (const [t0, mode, dur, high, a, b] of WAVE_LIST) { const age = T - t0; if (age < 0 || age > dur + 2.6) continue;
    const o = { uView: V, uAge: age, uDur: dur, uMode: mode, uH: Math.min(unit * 1.25, HS * .62) * high * 1.85, uDeck: HS * art.deck, uWid: 1.7 * px, uThin: W < H ? 1 : 0, uC0: C[a], uC1: C[b] };
    pWave.use(o); gl.bindVertexArray(G.wave.stars.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 32, G.wave.stars.n); pWaveS.use(o); gl.bindVertexArray(G.wave.sparks.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.wave.sparks.n); }
  if (idle == null && JETS.some(([a, b]) => T > a && T < b + 1.3)) { pJet.use({ uView: V, uWin: JETS.flat(), uT: T, uDeck: HS * art.deck, uUnit: unit * (T > 52 ? .62 : 1) * .82, uSize: .95 * px, uN: W < H ? 6 : 11, uC0: C.gold }); gl.bindVertexArray(G.jet.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.jet.n); }
  // city, bridge
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (idle == null && T > 8.6 && T < 14) { const p = Math.min(W * .115, HS * .125); caption(WORDS.greeting, words[5].at - words[5].half - p * 1.25 / HS, p); bind(0, tCap); pTex.use({ uTex: 0, uA: smooth(8.7, 9.7, T) * (1 - smooth(12.9, 13.7, T)) }); full(); }
  bind(0, tCity); pCity.use({ uTex: 0, uAmb: amb }); full();
  const rev = idle != null ? 0 : Math.min(1.1, T / 5 * 1.15);
  bind(0, tDrag); pDrag.use({ uTex: 0, uAmb: amb, uTint: idle != null ? TINTS[0] : tint(T), uReveal: [idle != null ? 1.1 : rev, art.wave], uT: wt, uDeck: art.deck, uPulse: idle != null ? .75 : 1 + .5 * smooth(5.9, 6, T) * (1 - smooth(6, 7.5, T)) }); full();
  if (flame || (idle == null && T > 29 && T < 36)) { gl.blendFunc(gl.ONE, gl.ONE); pFire.use({ uView: V, uO: mouth, uFireA: FIRES[0], uFireB: FIRES[1], uT: T, uH: art.head * W, uAim: W < H ? .95 : .8 }); gl.bindVertexArray(G.fire.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, G.fire.n); }

  // bloom
  gl.disable(gl.BLEND); let from = S; mips.forEach((m, i) => { to(m); bind(0, from.tex); pDown.use({ uTex: 0, uPx: [1 / from.w, 1 / from.h], uCap: i ? 0 : 9 }); full(); from = m; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); gl.blendColor(0, 0, 0, .55); gl.blendFunc(gl.ONE, gl.CONSTANT_ALPHA);
  for (let i = mips.length - 1; i > 0; i--) { to(mips[i - 1]); bind(0, mips[i].tex); pUp.use({ uTex: 0, uPx: [1 / mips[i].w, 1 / mips[i].h], uW: .72 }); full(); }
  gl.disable(gl.BLEND); to(null); bind(0, S.tex); bind(1, mips[0].tex);
  pFinal.use({ uS: 0, uB: 1, uHz: HZ, uT: wt % 1000, uAsp: W / H, uFade: 1, uAmb: amb }); full();
}
{ const row = Array.from({ length: 27 }, (_, i) => [-.2, 0, .2].map(a => [i / 26, a, i % 2])).flat(); G.wave = { stars: mesh(row), sparks: mesh(Array.from({ length: 46 }, () => row).flat()) }; }
G.jet = mesh(Array.from({ length: 2600 }, () => [0, 0, 0]));
G.fire = mesh(Array.from({ length: 520 }, () => [0, 0, 0]));

// ─── Running the show ────────────────────────────────────────────────────
let state = 'intro', T = 0, zero = 0, last = 0, slow = 0, frames = 0, hidden = 0, lock = null, muteTimer;
const now = () => performance.now() / 1000, showTime = () => now() - zero;

function frame() {
  requestAnimationFrame(frame); if (document.hidden) return; const n = now(), dt = n - last; last = n;
  // keep it smooth on slower phones: lower the resolution a little when frames are late
  if (!fixed && dt < .25) { slow += dt; if (++frames >= 45) { if (slow / frames > 1 / 40 && quality > .5) { quality *= .84; size(); capText = ''; } slow = frames = 0; } }
  if (state === 'intro') draw(0, n); else { T = showTime(); draw(T); if (T >= END && state === 'show') finish(); }
}
function begin() {
  Sound.unlock(); Sound.stop(); extra.length = 0; $('intro').classList.add('gone'); setTimeout(() => $('intro').hidden = true, 600); $('outro').hidden = true;
  try { navigator.wakeLock?.request('screen').then(l => lock = l, () => {}); } catch (e) {}
  if (/Android/i.test(navigator.userAgent)) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
  zero = now(); T = 0; state = 'show'; Sound.play(showTime); showMute();
}
function finish() { state = 'end'; lock?.release?.().catch(() => {}); $('outro').hidden = false; }
// The videos are made in advance, so saving is only a download.
// Phones: fetch the file first, then a second tap opens the share sheet ("Save Video").
const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const VIDEO = phone ? 'videos/da-nang-2027-phone.mp4' : 'videos/da-nang-2027-computer.mp4', NAME = VIDEO.split('/').pop();
const saves = [...document.querySelectorAll('.save')], label = (t, busy) => saves.forEach(b => { b.textContent = t; b.setAttribute('aria-busy', !!busy); });
let file = null, loading = false;
function download() { const a = document.createElement('a'); a.href = VIDEO; a.download = NAME; document.body.append(a); a.click(); a.remove(); }
function canShare() { try { return phone && !!navigator.canShare?.({ files: [new File([new Uint8Array(1)], NAME, { type: 'video/mp4' })] }); } catch (e) { return false; } }
async function saveVideo() {
  if (loading) return; if (!canShare()) return download();
  if (file) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') download(); } return; }
  loading = true; label('Đang tải 0%', true);
  try {
    const res = await fetch(VIDEO); if (!res.ok) throw new Error(res.status);
    const total = +res.headers.get('content-length') || 0, rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) label(`Đang tải ${Math.min(99, Math.round(got / total * 100))}%`, true); }
    file = new File(parts, NAME, { type: 'video/mp4' }); label('Lưu vào điện thoại');
  } catch (e) { label('Lưu video'); download(); }
  loading = false;
}
function showMute() { const m = $('mute'); m.hidden = false; m.classList.add('on'); clearTimeout(muteTimer); muteTimer = setTimeout(() => m.classList.remove('on'), 2200); }

$('play').onclick = $('again').onclick = begin; saves.forEach(b => b.onclick = saveVideo);
$('mute').onclick = () => { Sound.mute(!Sound.muted); $('mute').textContent = Sound.muted ? 'Bật tiếng' : 'Tắt tiếng'; $('mute').setAttribute('aria-pressed', Sound.muted); showMute(); };
view.addEventListener('pointerdown', e => {
  const x = e.clientX / innerWidth * 2 - 1, y = (1 - e.clientY / innerHeight - HZ) / (1 - HZ); if (state !== 'intro') showMute(); if (y < .12 || extra.length > 24) return;
  const t = (state === 'intro' ? now() : showTime()) + .5, k = all[Math.random() * all.length | 0], s = fire(t, k, x, y, .55 + Math.random() * .2, any(), any(), { lift: .5 });
  shells.splice(shells.indexOf(s), 1); while (extra.length && extra[0].t < t - 9) extra.shift(); extra.push(s); if (state !== 'intro') setTimeout(() => Sound.boom(.6), 540);
});
document.addEventListener('visibilitychange', () => { // pause while the tab is hidden
  if (document.hidden) { hidden = now(); Sound.stop(); }
  else if (hidden) { zero += now() - hidden; hidden = 0; last = now(); if (state !== 'intro') { Sound.unlock(); Sound.play(showTime); } } });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 120); });
view.addEventListener('webglcontextlost', () => location.reload());

if (matchMedia('(pointer:fine)').matches) $('hint').textContent = 'Bật âm thanh. Bấm lên trời để bắn thêm pháo hoa. Phím F: toàn màn hình.';
addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); } });

const fonts = Promise.all([document.fonts.load('700 40px Script', WORDS.greeting), document.fonts.load('600 40px Sans', '2027')]).catch(() => {});
Promise.race([fonts, new Promise(r => setTimeout(r, 4000))]).then(() => {
  resize(); last = now();
  if (FREEZE != null) { $('intro').hidden = true; draw(FREEZE); document.title = 'ready ' + gl.getError(); return; }
  requestAnimationFrame(frame); Sound.prepare(shells.concat(waveSounds), FIRES, END + 2);
});
}
