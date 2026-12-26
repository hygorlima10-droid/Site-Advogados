'use strict';
/* As recompensas da tela Hoje: a barra que se carrega e o cronômetro. São as mesmas fotos de estúdio do app, em peças soltas,
   compostas num canvas a partir de um tempo t (em ms). Com t grande, sai a foto final. */
window.Premios=(function(){
  const CUTS={kb:{bar:[0,0,920,135,0,157,920,135],floor:[0,137,400,166,0,0,1200,498]},k0:{p:[0,0,276,422,489,28,276,422],v:[278,0,294,76,626,216,294,76],c:[0,424,886,118,5,172,886,118],g:[0,544,400,166,0,0,1200,498],d:[402,544,400,166,0,0,1200,498]},k1:{p:[0,0,250,382,548,53,250,382],v:[252,0,249,72,671,220,249,72],c:[0,384,839,411,5,38,839,411],g:[0,797,400,164,0,5,1200,493],d:[402,797,280,119,361,142,839,356]},k2:{p:[0,0,220,337,605,80,220,337],v:[222,0,208,67,712,225,208,67],c:[0,339,563,403,283,40,563,403],g:[0,744,400,164,0,5,1200,493],d:[0,910,255,151,435,44,765,454]},k3:{p:[0,0,191,292,657,106,191,292],v:[193,0,171,63,749,229,171,63],c:[0,294,882,404,8,40,882,404],g:[0,700,388,136,37,90,1163,408],d:[390,700,249,94,452,217,748,281]},c4:{p:[0,0,78,112,748,191,78,112],v:[80,0,132,59,788,233,132,59],c:[0,114,848,410,0,34,848,410],d:[0,526,183,27,366,418,550,80]}};
  const NOMES=['kb','k0','k1','k2','k3','c4'],AX=77.12,AY=8.14,ORX=603.85,ORY=236.55,XS=[0,.622,1.194,1.706],TIP=2.168,RT=[[2.25,.6],[2.03,.55],[1.79,.49],[1.55,.44]],MANGA=3.95;
  const lim=t=>Math.max(0,Math.min(1,t)),suave=t=>{t=lim(t);return t*t*(3-2*t)};
  const img={};let pronto=null,relo=null;
  const abre=s=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='img/'+s+'.webp'}).then(i=>i.decode?i.decode().then(()=>i,()=>i):i);
  const carrega=()=>pronto||(pronto=Promise.all([...NOMES.map(k=>abre(k).then(i=>img[k]=i)),abre('crono').then(i=>relo=i)]).catch(e=>{pronto=null;throw e}));
  /* solta na ponta, ganha velocidade, bate na vizinha e recua um nada */
  const vai=u=>u<.16?1-.1*(1-(1-u/.16)**2):u<.84?.9*(1-((u-.16)/.68)**1.9):u<1?.014*Math.sin((u-.84)/.16*Math.PI):0;
  /* horário de cada peça: a batida é o que conta, então ela é que segue o ritmo */
  function pecas(t0,passo){
    const q=RT.map(([r,e],i)=>({n:'k'+i,x:XS[i],face:XS[i]+e*.7+.04,w:r/2.25,ms:430,bate:t0+i*passo}));
    q.push({n:'c4',x:TIP,face:TIP+.39,w:.3,ms:380,bate:t0+4*passo+40});q.forEach(p=>p.t0=p.bate-p.ms*.84);return q;
  }
  let baixo=null;
  function barra(cv,t,P,chega){           /* chega: 0 a 1, a barra entrando pela esquerda */
    if(!img.kb||!img.c4||!cv.width)return false;
    const W=cv.width,z=W/1200,g=cv.getContext('2d');if(!baixo){baixo=document.createElement('canvas');baixo.width=400;baixo.height=166}const f=baixo.getContext('2d'),desl=-(1-chega)*980;
    let jx=0,jy=0,rot=0;
    P.forEach(p=>{
      const u=lim((t-p.t0)/p.ms),longe=vai(u)*(MANGA-p.x+.7);p.dx=longe*AX;p.dy=longe*AY-Math.sin(lim(u/.84)*Math.PI)*0;p.a=suave(u/.14);p.perto=suave(1-longe/1.1);p.toca=suave(1-longe/.55);p.inc=Math.sin(u*9)*.014*lim(longe);
      const h=(t-p.bate)/300;if(h>0&&h<1){const k=Math.sin(h*Math.PI*2.6)*(1-h)*(1-h)*p.w;jx-=k*7;jy+=k*8;rot+=k*.006}
    });
    const poe=(c,n,k,a,dx=0,dy=0)=>{const q=CUTS[n][k];if(q&&a>.003){c.globalAlpha=a;c.drawImage(img[n],q[0],q[1],q[2],q[3],q[4]+dx,q[5]+dy,q[6],q[7])}};
    f.setTransform(1,0,0,1,0,0);f.globalCompositeOperation='source-over';f.clearRect(0,0,400,166);f.setTransform(1/3,0,0,1/3,0,0);
    poe(f,'kb','floor',chega);
    P.forEach(p=>{if(CUTS[p.n].g)poe(f,p.n,'g',p.a*(1-p.perto),p.dx,p.dy);poe(f,p.n,'d',p.a*p.perto,p.dx,p.dy)});
    f.setTransform(1,0,0,1,0,0);f.globalAlpha=1;f.globalCompositeOperation='destination-in';
    [[0,166,0,149.4],[400,0,360,0]].forEach(c=>{const k=f.createLinearGradient(...c);k.addColorStop(0,'rgba(0,0,0,0)');k.addColorStop(1,'#000');f.fillStyle=k;f.fillRect(0,0,400,166)});
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,cv.height);g.globalAlpha=1;g.drawImage(baixo,0,0,W,498*z);
    const px=420,py=200,c=Math.cos(rot),s=Math.sin(rot);
    g.setTransform(z*c,z*s,-z*s,z*c,z*(px-c*px+s*py+jx+desl),z*(py-s*px-c*py+jy+desl*AY/AX));
    poe(g,'kb','bar',1);
    P.forEach(p=>{
      if(!p.a)return;poe(g,p.n,'c',p.a*p.toca);
      const cx=ORX+AX*p.x+p.dx,cy=200+p.dy;g.save();g.translate(cx,cy);g.rotate(p.inc);g.translate(-cx,-cy);poe(g,p.n,'p',p.a,p.dx,p.dy);g.restore();
      const x=ORX+AX*p.face+p.dx,y=ORY+AY*p.face+p.dy;                 /* a ponta da barra passa por dentro da peça */
      if(x<1200){g.save();g.beginPath();g.rect(x,0,1200,498);g.ellipse(x,y,13,23.5,0,0,7);g.clip();poe(g,'kb','bar',1);poe(g,p.n,'v',p.toca);g.restore()}
    });
    return true;
  }
  /* cronômetro: a esfera corre a canaleta e deixa o verde atrás dela (p de 0 a 1) */
  const G={w:960,h:1075,o:[518.86,592.1],y:[183.587,-7.695],z:[0,-187.724],t:[501.64,191.585],v:[0,0,380,429,6,0,949,1072],f:[382,0,265,271,192,256,662,677],c:[649,0,48,50,441,105,121,126],b:[649,52,28,28,484,298,70,70],n:[649,82,28,28,484,298,71,70]},RA=1.38,ME=.15;
  function crono(cv,p,aperta){
    if(!relo||!cv.width)return false;
    const g=cv.getContext('2d'),z=cv.width/G.w,a=p*2*Math.PI,[ox,oy]=G.o,[yx,yy]=G.y,[zx,zy]=G.z,T=-Math.PI/2;
    const plano=()=>g.transform(yx,yy,-zx,-zy,ox,oy),poe=(n,dx=0,dy=0)=>{const c=G[n];g.drawImage(relo,c[0],c[1],c[2],c[3],c[4]+dx,c[5]+dy,c[6],c[7])};
    const corta=(r0,r1,de,ate,ponta)=>{g.save();plano();g.beginPath();g.arc(0,0,r1,T+de,T+ate);g.arc(0,0,r0,T+ate,T+de,true);g.closePath();if(ponta){g.moveTo(ME,-RA);g.arc(0,-RA,ME,0,7)}g.restore();g.save();g.clip();poe('f');g.restore()};
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cv.width,cv.height);g.setTransform(z,0,0,z,0,0);g.globalAlpha=1;
    const cy=-zy*.09*(aperta||0);poe('c',0,cy);poe('v');g.save();g.beginPath();g.rect(G.t[0]-90,0,180,G.t[1]);g.ellipse(G.t[0],G.t[1],yx*.155,yx*.03,0,0,7);g.clip();poe('c',0,cy);g.restore();
    if(a>.001){
      const m=Math.min(a,.16);[[1,RA-ME],[RA+ME,2.05]].forEach(([r0,r1])=>{corta(r0,r1,0,a-m);for(let i=0;i<4;i++){g.globalAlpha=1-(i+.5)/4;corta(r0,r1,a-m+m*i/4,a-m+m*(i+1)/4)}g.globalAlpha=1});
      corta(RA-ME,RA+ME,0,a,true);
      g.save();plano();const e=g.createRadialGradient(.035,-RA,.05,.035,-RA,ME+.04);e.addColorStop(0,'rgba(0,26,14,0)');e.addColorStop(.55,'rgba(0,26,14,.22)');e.addColorStop(1,'rgba(0,18,10,.85)');g.fillStyle=e;g.beginPath();g.arc(0,-RA,ME,Math.PI/2,-Math.PI/2);g.fill();g.restore();
    }
    const u=Math.sin(a)*RA,w=Math.cos(a)*RA,bx=yx*u+zx*(w-RA),by=yy*u+zy*(w-RA);
    g.save();g.translate(ox+yx*(u+.03)+zx*w,oy+yy*u+zy*(w-.045));const s=g.createRadialGradient(0,0,0,0,0,yx*.25);s.addColorStop(0,'rgba(0,8,8,.75)');s.addColorStop(.62,'rgba(0,8,8,.5)');s.addColorStop(1,'rgba(0,8,8,0)');g.fillStyle=s;g.fillRect(-60,-60,120,120);g.restore();
    poe('n',bx,by);if(p>.02){g.globalAlpha=.5;poe('b',bx,by);g.globalAlpha=1}
    return true;
  }
  return{carrega,barra,crono,pecas};
})();
