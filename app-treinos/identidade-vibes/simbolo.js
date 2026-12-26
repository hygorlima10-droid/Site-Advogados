'use strict';
/* O V que vibra, em volume.
   Cada letra é um tubo dobrado (duas cápsulas). O brilho, a sombra de uma letra na outra e a borda lisa são calculados por pixel (WebGL).
   Sem WebGL, o mesmo desenho sai em 2D. Unidades: as do logotipo (quadro de 100 x 100), com origem no centro. */
window.Simbolo=(function(){
  const D=430,R=11,VAO=13.5,L=45.18,TETA=.4836,Z=[-21,0,21],BX=[-9,0,9],CHAO=31;
  const CORES=[['#1C4FA8','#4D9BFF','#A9D2FF'],['#B4301F','#FF6A4D','#FFB39B'],['#E08A06','#FFC53D','#FFE79A']];
  const VS='attribute vec2 a;uniform vec4 cx;uniform vec4 jan;varying vec2 q;void main(){q=mix(cx.xy,cx.zw,a);gl_Position=vec4(q.x*jan.x+jan.z,q.y*jan.y+jan.w,0.,1.);}';
  const FS=`precision highp float;varying vec2 q;uniform vec3 S[9];uniform float raio[3];uniform float px,luz,clarao;uniform vec4 som;uniform vec3 cor[9];
const float D=${D}.;const vec3 L=vec3(-.40,-.66,.635);
float perto(vec3 o,vec3 u,vec3 a,vec3 b,out vec3 pr,out vec3 pc){vec3 v=b-a,w=o-a;float B=dot(u,v),C=dot(v,v),d=dot(u,w),e=dot(v,w);float s=clamp((e-B*d)/max(C-B*B,1e-4),0.,1.);float t=B*s-d;pc=a+v*s;pr=o+u*t;return length(pr-pc);}
float sombra(vec3 o,vec3 a,vec3 b,float r){vec3 v=b-a,w=o-a;float B=dot(L,v),C=dot(v,v),d=dot(L,w),e=dot(v,w);float s=clamp((e-B*d)/max(C-B*B,1e-4),0.,1.);float t=B*s-d;return t<0.?1.:smoothstep(r-5.,r+7.,length(o+L*t-a-v*s));}
float bate(vec3 o,vec3 u,vec3 a,vec3 b,float r){vec3 ba=b-a,oa=o-a;float baba=dot(ba,ba),bard=dot(ba,u),baoa=dot(ba,oa),rdoa=dot(u,oa),oaoa=dot(oa,oa);float A=baba-bard*bard,B=baba*rdoa-baoa*bard,C=baba*oaoa-baoa*baoa-r*r*baba,h=B*B-A*C;
 if(h>=0.){float t=(-B-sqrt(h))/A,y=baoa+t*bard;if(y>0.&&y<baba)return t;vec3 oc=y<=0.?oa:o-b;B=dot(u,oc);C=dot(oc,oc)-r*r;h=B*B-C;if(h>0.)return -B-sqrt(h);}return 1e5;}
vec3 no(vec3 p,vec3 a,vec3 b,float r,out float w){vec3 v=b-a;vec3 k=p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.);float l=length(k);w=exp(-max(l-r,0.)*.28);return k/max(l,1e-3);}
float caixa(vec3 r,vec3 c,vec3 x,vec3 y,vec2 m,float f){float k=dot(r,c);if(k<.05)return 0.;vec2 s=abs(vec2(dot(r,x),dot(r,y))/k)-m;return (1.-smoothstep(-f,f,s.x))*(1.-smoothstep(-f,f,s.y));}
void main(){vec3 o=vec3(0.,0.,D),u=normalize(vec3(q,-D));vec4 c=vec4(0.);
 vec2 e=(q-som.xy)/vec2(som.z,som.z*.17);float s=1.-clamp(length(e),0.,1.);float chao=s*s*(3.-2.*s)*som.w;
 for(int i=0;i<3;i++){
  vec3 A=S[0],B=S[1],C=S[2],k0=cor[0],k1=cor[1],k2=cor[2];float r=raio[0];
  if(i==1){A=S[3];B=S[4];C=S[5];k0=cor[3];k1=cor[4];k2=cor[5];r=raio[1];}if(i==2){A=S[6];B=S[7];C=S[8];k0=cor[6];k1=cor[7];k2=cor[8];r=raio[2];}
  vec3 r1,c1,r2,c2;float d1=perto(o,u,A,B,r1,c1),d2=perto(o,u,B,C,r2,c2),d=min(d1,d2);
  float vao=r*${(VAO/R).toFixed(4)};
  c*=1.-clamp((vao-d)/px+.5,0.,1.);
  float cob=clamp((r-d)/px+.5,0.,1.);if(cob<=0.)continue;
  float t=min(bate(o,u,A,B,r),bate(o,u,B,C,r));vec3 p=t<9e4?o+u*t:(d1<d2?r1:r2);
  float w1,w2;vec3 n1=no(p,A,B,r,w1),n2=no(p,B,C,r,w2),n=normalize(n1*w1+n2*w2);
  float nv=max(dot(n,-u),0.),f=pow(1.-nv,4.);vec3 f3=reflect(u,n);
  float sh=1.;if(i<1)sh*=sombra(p,S[3],S[4],raio[1])*sombra(p,S[4],S[5],raio[1]);if(i<2)sh*=sombra(p,S[6],S[7],raio[2])*sombra(p,S[7],S[8],raio[2]);
  float df=dot(n,L)*.5+.5;df*=mix(.62,1.,sh);
  vec3 col=mix(k0,k1,smoothstep(.20,.80,df));col=mix(col,k2,smoothstep(.86,1.02,df)*.7);
  col*=mix(.10,1.,luz);
  float jan1=caixa(f3,normalize(vec3(-.50,-.62,.60)),normalize(vec3(.77,-.64,0.)),normalize(vec3(-.38,-.46,-.80)),vec2(.34,.17),.05);
  float jan2=caixa(f3,normalize(vec3(.86,-.18,.42)),normalize(vec3(-.44,0.,.90)),vec3(0.,1.,0.),vec2(.10,.75),.07);
  col+=vec3(1.,.97,.90)*jan1*(.50+.5*f)*mix(.35,1.,luz)*mix(.4,1.,sh);
  col+=vec3(.72,.88,1.)*jan2*(.20+.6*f);
  col+=mix(vec3(.10,.32,.62),vec3(.55,.80,1.),clamp(.5-n.y*.5,0.,1.))*f*(.30+1.9*(1.-luz));
  col+=vec3(1.,.62,.18)*max(n.y*.8+n.z*.15,0.)*clarao*.75;
  c=mix(c,vec4(min(col,1.),1.),cob);}
 c.a+=chao*(1.-c.a);gl_FragColor=c;}`;
  /* a saída é pré-multiplicada: a mistura acima já trata a cor assim */
  const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
  /* pose -> nove pontos. e: {yaw,pitch,roll, l:[{x,y,z,abre,pende}]} já com x/y em unidades a partir do lugar do logotipo juntado no centro */
  function pontos(e){
    const S=[],raio=[],cy=Math.cos(e.yaw||0),sy=Math.sin(e.yaw||0),cp=Math.cos(e.pitch||0),sp=Math.sin(e.pitch||0),cr=Math.cos(e.roll||0),sr=Math.sin(e.roll||0);
    e.l.forEach((c,i)=>{
      const z=Z[i]*(c.z==null?1:c.z),k=(D-z)/D,vx=c.x,vy=20+c.y,th=TETA+(c.abre||0),q=c.pende||0,ln=L*(c.alto||1);
      [[vx-Math.sin(th-q)*ln,vy-Math.cos(th-q)*ln],[vx,vy],[vx+Math.sin(th+q)*ln,vy-Math.cos(th+q)*ln]].forEach(p=>{
        /* roda em torno do pé do V, depois gira no espaço em torno do centro */
        let x=p[0],y=p[1]-CHAO;[x,y]=[x*cr-y*sr,x*sr+y*cr];y+=CHAO;x*=k;y*=k;
        const X=x*cy+z*sy,Z1=-x*sy+z*cy;S.push(X,y*cp-Z1*sp,y*sp+Z1*cp);
      });
      raio.push(R*k*(c.r||1));
    });
    return{S,raio};
  }
  const proj=(S,j)=>{const k=D/(D-S[j+2]);return[S[j]*k,S[j+1]*k,k]};
  function gl(cv){
    const g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});if(!g)return null;
    const sh=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));return x};
    const p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,VS));g.attachShader(p,sh(g.FRAGMENT_SHADER,FS));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('link');
    g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),g.STATIC_DRAW);const a=g.getAttribLocation(p,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
    const u=n=>g.getUniformLocation(p,n),U={cx:u('cx'),jan:u('jan'),S:u('S'),raio:u('raio'),px:u('px'),luz:u('luz'),clarao:u('clarao'),som:u('som')};
    g.uniform3fv(u('cor'),CORES.flat().flatMap(hex));
    /* z = pixels físicos por unidade; ox, oy = centro do símbolo no canvas, em pixels físicos */
    return(P,som,luz,cl,z,ox,oy)=>{
      const W=cv.width,H=cv.height;g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);
      let x0=som[0]-som[2],x1=som[0]+som[2],y0=som[1],y1=som[1]+som[2]*.17;
      for(let j=0;j<27;j+=3){const[x,y,k]=proj(P.S,j),r=16*k;x0=Math.min(x0,x-r);x1=Math.max(x1,x+r);y0=Math.min(y0,y-r);y1=Math.max(y1,y+r)}
      g.uniform4f(U.cx,x0,y0,x1,y1);g.uniform4f(U.jan,2*z/W,-2*z/H,2*ox/W-1,1-2*oy/H);g.uniform3fv(U.S,P.S);g.uniform1fv(U.raio,P.raio);g.uniform1f(U.px,1/z);g.uniform1f(U.luz,luz);g.uniform1f(U.clarao,cl);g.uniform4fv(U.som,som);
      g.drawArrays(g.TRIANGLE_STRIP,0,4);
    };
  }
  function plano(cv){
    const g=cv.getContext('2d');
    return(P,som,luz,cl,z,ox,oy)=>{
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(z,0,0,z,ox,oy);g.lineCap=g.lineJoin='round';
      for(let i=0;i<3;i++){
        const p=[0,1,2].map(j=>proj(P.S,i*9+j*3)),V=()=>{g.beginPath();p.forEach((q,j)=>j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]))},r=P.raio[i]*p[1][2];
        g.globalCompositeOperation='destination-out';g.lineWidth=r*2.455;V();g.stroke();g.globalCompositeOperation='source-over';
        const h=g.createLinearGradient(0,-31,0,31);h.addColorStop(0,CORES[i][1]);h.addColorStop(1,i===2?'#F7AE1A':CORES[i][0]);g.lineWidth=r*2;g.strokeStyle=h;V();g.stroke();
        g.save();g.translate(-r*.4,-r*.4);g.globalAlpha=.4;g.lineWidth=r*.26;g.strokeStyle='#fff';V();g.stroke();g.restore();
      }
      g.globalCompositeOperation='destination-over';g.save();g.translate(som[0],som[1]);g.scale(1,.17);const s=g.createRadialGradient(0,0,0,0,0,som[2]);s.addColorStop(0,'rgba(0,8,14,'+som[3]+')');s.addColorStop(1,'rgba(0,8,14,0)');g.fillStyle=s;g.fillRect(-som[2],-som[2],2*som[2],2*som[2]);g.restore();
    };
  }
  function novo(cls,aoTrocar){
    let cv=document.createElement('canvas');cv.className=cls;cv.setAttribute('aria-hidden','true');let f=null;
    if(!window.SEM_GL)try{f=gl(cv)}catch(e){f=null}
    const o={cv,gl:!!f};
    if(f)cv.addEventListener('webglcontextlost',()=>{const n=document.createElement('canvas');n.className=cls;n.width=cv.width;n.height=cv.height;n.style.cssText=cv.style.cssText;n.setAttribute('aria-hidden','true');cv.replaceWith(n);o.cv=cv=n;o.gl=false;f=plano(n);aoTrocar&&aoTrocar()});
    else{cv=cv.cloneNode();o.cv=cv;f=plano(cv)}
    o.pinta=(e,z,ox,oy)=>{const P=pontos(e),s=e.sombra||{};f(P,[s.x||0,CHAO+1+(s.y||0),s.w==null?46:s.w,s.a==null?.5:s.a],e.luz==null?1:e.luz,e.clarao||0,z,ox,oy)};
    return o;
  }
  return{novo,BX,CHAO};
})();
