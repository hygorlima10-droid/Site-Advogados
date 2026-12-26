'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const tela=$('#tela'),media=matchMedia('(prefers-reduced-motion: reduce)');
let estado='normal',calmo=media.matches,lenta=false,vez=0,fase='login',visivel=true;
const RITMO=()=>lenta?.2:1,PI2=Math.PI*2;

/* ---------- física: tudo é escrito no tempo da cena, em segundos ---------- */
const lim=t=>Math.max(0,Math.min(1,t)),mix=(a,b,u)=>a+(b-a)*u,suave=t=>{t=lim(t);return t*t*(3-2*t)},freia=u=>1-(1-lim(u))**3;
/* mola: vai de 0 a 1, f = balanços por segundo, z = quanto freia (1 = não passa do ponto) */
function mola(t,f,z){if(t<=0)return 0;const w=PI2*f,d=w*Math.sqrt(Math.max(1e-4,1-z*z));return 1-Math.exp(-z*w*t)*(Math.cos(d*t)+z*w/d*Math.sin(d*t))}
/* corda: o que sobra de uma batida, balançando até parar */
const corda=(t,f,d)=>t<=0?0:Math.exp(-d*t)*Math.sin(PI2*f*t);

/* ---------- motor: um relógio só; os elementos andam em transform e opacity, os desenhos leem o mesmo relógio ---------- */
let anims=[],cena=null,raf=0,espera=0;
function grava(el,de,ate,f){          /* transforma uma função do tempo em quadros-chave */
  if(!el)return;const n=Math.max(2,Math.ceil((ate-de)*42)),q=[];for(let i=0;i<=n;i++)q.push(f(de+(ate-de)*i/n));
  const a=el.animate(q,{duration:(ate-de)*1000,delay:de*1000,fill:'both',easing:'linear'});a.playbackRate=RITMO();anims.push(a);return a;
}
function filma(dur,quadro,marcos,fim){const b=tela.animate([{opacity:1},{opacity:1}],{duration:dur*1000,fill:'both'});b.playbackRate=RITMO();anims.push(b);cena={b,dur,quadro,marcos:marcos.sort((x,y)=>x[0]-y[0]),fim,v:vez};acorda()}
function limpa(){vez++;clearTimeout(espera);cena=null;anims.forEach(a=>a.cancel());anims=[];$$('.viaja,.faisca',tela).forEach(e=>e.remove());$$('.v-acao',tela).forEach(e=>e.style.visibility='')}
function acorda(){if(!raf)raf=requestAnimationFrame(laco)}
let par=0;
function laco(agora){
  raf=0;
  if(cena){
    const c=cena,t=(c.b.currentTime||0)/1000;c.quadro(Math.min(t,c.dur));
    while(cena===c&&c.marcos.length&&t>=c.marcos[0][0])c.marcos.shift()[1]();
    if(cena===c&&t>=c.dur){cena=null;const antigas=anims;anims=[];c.fim();antigas.forEach(a=>a.cancel())}
    return acorda();
  }
  if(fase!=='login'||calmo||!visivel||document.hidden||tela.contains(document.activeElement)&&document.activeElement.id==='em'&&agora/1000-vida.ultimo>1.3)return;
  const s=agora/1000,agitado=vida.dedo||s-vida.ultimo<1.3;
  if(agitado||(par^=1))desenhaVida(s);
  if(s>vida.proximo){belisca(ocupado?.5:.32,s);vida.proximo=s+(ocupado?.85:5.2)}
  acorda();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)acorda()});

/* ---------- o símbolo ---------- */
const palco=Simbolo.novo('palco',()=>acorda()),BX=Simbolo.BX,ATRASO=[.052,.026,0];
let lado=0,PW=0,PH=0,dpr=1;
function mede(){
  const h=tela.clientHeight;tela.classList.toggle('baixa',h<640);tela.classList.toggle('justa',h<800);
  const m=parseFloat(getComputedStyle(tela).getPropertyValue('--m'))||122;dpr=Math.min(3,devicePixelRatio||1);PW=Math.round(Math.min(tela.clientWidth,m*3.4));PH=Math.round(m*4.4);
  const c=palco.cv,w=Math.round(PW*dpr),hh=Math.round(PH*dpr);if(c.width!==w||c.height!==hh){c.width=w;c.height=hh}c.style.width=PW+'px';c.style.height=PH+'px';
}
/* x, y: centro do símbolo na tela; s: tamanho do quadro do logotipo em px */
function poe(x,y,s,e){const c=palco.cv;c.style.transform='translate3d('+(x-PW/2).toFixed(2)+'px,'+(y-PH*.6).toFixed(2)+'px,0)';palco.pinta(e,s/100*dpr,PW/2*dpr,PH*.6*dpr)}
const parado=()=>({yaw:0,pitch:0,l:BX.map(x=>({x,y:0,abre:0})),sombra:{},luz:1});
const T=()=>tela.getBoundingClientRect(),cx=(e,t)=>{const r=e.getBoundingClientRect();return{x:r.left-t.left,y:r.top-t.top,w:r.width,h:r.height}};
let casa=null;                       /* onde o símbolo mora no login */
function acha(){const L=$('.camada[data-c=login]',tela),r=cx($('.marca',L),T());casa={x:r.x+r.w/2,y:r.y+r.h/2+L.scrollTop,s:r.w,L}}
const poeEmCasa=e=>poe(casa.x,casa.y-casa.L.scrollTop,casa.s,e);
/* o símbolo em repouso: respira devagar, e de tempos em tempos a corda é tocada de leve */
const vida={muda:[-9,0],t0:0,toques:[],nega:-9,proximo:0,ultimo:-9,dedo:null,giro:[0,0],solto:-9};
function vibra(e,dt,f){              /* braços como um diapasão; as cópias de cor balançam mais e param depois */
  e.l[2].abre+=.13*f*corda(dt,7,5.5);e.l[1].abre+=.12*f*corda(dt-.018,6.4,5);e.l[0].abre+=.11*f*corda(dt-.036,5.8,4.5);
  e.l[2].x+=2.2*f*corda(dt,6,6);e.l[1].x-=6.5*f*corda(dt-.01,5.2,4.6);e.l[0].x-=12*f*corda(dt-.025,4.5,4.2);
}
function poseViva(s){
  const e=parado(),t=s-vida.t0,k=suave(t/2);
  e.yaw=.15*k*Math.sin(t*PI2/7.5);e.pitch=.05*k*Math.sin(t*PI2/5.6);
  vida.toques=vida.toques.filter(q=>s-q[0]<1.6);vida.toques.forEach(q=>vibra(e,s-q[0],q[1]));
  const n=s-vida.nega;if(n<1)e.roll=.13*corda(n,3.4,5);
  const d=s-vida.solto,g=vida.dedo?1:d<1.6?Math.exp(-4.6*d)*Math.cos(PI2*1.7*d):0;e.yaw+=vida.giro[0]*g;e.pitch+=vida.giro[1]*g;
  return e;
}
const desenhaVida=s=>{if(!casa)return;const d=s-vida.muda[0],y=d<.8?vida.muda[1]*(1-mola(d*RITMO(),2.1,.62)):0;poe(casa.x,casa.y-casa.L.scrollTop+y,casa.s,poseViva(s))};
/* o painel mudou de altura (e-mail, aviso): símbolo e nome escorregam até o novo lugar em vez de pular */
function muda(de){
  acha();const y=de-casa.y;if(calmo||Math.abs(y)<1){poeEmCasa(calmo?parado():poseViva(performance.now()/1000));return}
  vida.muda=[performance.now()/1000,y];vida.ultimo=vida.muda[0];desenhaVida(vida.muda[0]);acorda();
  const a=$('.palavra',tela);grava(a,0,.7,t=>({transform:'translateY('+(y*(1-mola(t-.02,2,.66))).toFixed(2)+'px)'})).onfinish=e=>e.target.cancel();
}
function belisca(f,s){if(calmo)return;s=s||performance.now()/1000;vida.toques.push([s,f]);vida.ultimo=s;acorda()}
function vive(){const s=performance.now()/1000;Object.assign(vida,{muda:[-9,0],t0:s,toques:[],nega:-9,proximo:s+4,ultimo:-9,dedo:null,giro:[0,0],solto:-9});acorda()}
/* o mesmo desenho, impresso no cabeçalho da tela Hoje: assim o palco descansa */
function carimba(){
  const c=$('.h-topo .marca canvas',tela),s=c.parentNode.clientWidth;if(!s)return;poe(-9999,0,s,parado());
  const w=Math.round(s*1.5*dpr);c.width=c.height=w;c.getContext('2d').drawImage(palco.cv,PW/2*dpr-w/2,PH*.6*dpr-w/2,w,w,0,0,w,w);palco.cv.style.visibility='hidden';
}

/* ---------- telas ---------- */
const meio=(id,t,c)=>'<button class="btn meio '+(c||'')+'" data-meio="'+id+'"><span class="gira" aria-hidden="true"><b></b><b></b><b></b></span><span class="txt">'+t+'</span></button>';
const rolo=v=>'<b class="rolo"><span class="so-leitor">'+v+'</span>'+[...String(v)].map((d,i)=>{const p=10**(String(v).length-1-i),s=[...Array(Math.floor(v/p)+1).keys()].map(x=>x%10);return'<span class="tira" aria-hidden="true" style="--n:'+(s.length-1)+'" data-v="'+v+'" data-p="'+p+'">'+s.map(x=>'<i>'+x+'</i>').join('')+'</span>'}).join('')+'</b>';
let email=false,ocupado='',aviso='',erroEmail='',valor='';
function desenha(){
  tela.innerHTML='<div class="ceu" aria-hidden="true"><i></i><i></i><i></i><b class="noite"></b><b class="clarao"></b><b class="onda"></b><b class="onda"></b></div>'+
  '<div class="camada" data-c="login"><div class="login"><div class="barra"><span class="selo">Protótipo</span></div><div class="vaga"><div class="assina"><div class="marca" aria-hidden="true"></div><div class="palavra" role="img" aria-label="Vibes Gym">'+window.PALAVRA+'</div></div></div><div class="painel"></div></div></div>'+
  '<div class="camada" data-c="hoje" hidden><div class="hoje"><div class="h-topo"><div class="marca" aria-hidden="true"><canvas></canvas></div><h3 tabindex="-1">Hoje</h3><span class="pilula">4 semanas seguidas</span></div>'+
  '<div class="cartao c1"><div class="arte" aria-hidden="true"><canvas class="barra-i"></canvas><canvas class="relogio"></canvas></div><div class="dupla"><div>'+rolo(30)+'de 90 min<br>de cardio</div><div>'+rolo(1)+'de 3 treinos<div class="pontos"><i></i><i></i><i></i></div></div></div></div>'+
  '<div class="cartao forte c2"><div class="t-linha"><h3>Treino A</h3><span>50 min</span></div><p>Corpo inteiro. 8 exercícios.</p><button class="btn principal acao v-acao" data-hoje><span>Começar treino A</span></button></div></div></div>'+
  '<div class="nav" data-c="hoje" hidden aria-hidden="true"><span>Hoje</span><span>Ficha</span><span>Evolução</span><span>Medalhas</span><span>Você</span></div>';
  tela.append(palco.cv);palco.cv.style.visibility='';tela.classList.remove('em-hoje');mede();painel();
  $('.camada[data-c=login]',tela).addEventListener('scroll',()=>{if(fase==='login'&&!cena&&casa)poeEmCasa(calmo?parado():poseViva(performance.now()/1000))},{passive:true});
}
function painel(){
  const antes=fase==='login'&&!cena&&casa&&casa.L.isConnected?casa.y:null;
  const p=$('.painel',tela);let a='';
  if(aviso==='erro')a='<div class="aviso" role="alert"><strong>Não deu para entrar.</strong>Tente de novo ou escolha outro meio.</div>';
  if(aviso==='rede')a='<div class="aviso rede" role="alert"><strong>Sem conexão.</strong>O primeiro acesso precisa de internet. Conecte e tente de novo.</div>';
  p.innerHTML='<h3>Bora treinar?</h3>'+(a||'<p class="sub">Entre para guardar treinos e medalhas.</p>')+
  (email?'<form class="campo" novalidate><label for="em">Seu e-mail</label><input id="em" type="email" inputmode="email" autocomplete="off" placeholder="nome@exemplo.com" value="'+valor.replace(/[&"<]/g,'')+'" aria-describedby="em-m" aria-invalid="'+!!erroEmail+'"><span class="msg" id="em-m" role="alert">'+erroEmail+'</span>'+meio('email','Receber link de acesso','principal v-acao')+'</form>'+meio('voltar','Usar outro meio','quieto')
  :meio('email','Continuar com e-mail','principal v-acao')+meio('apple','Continuar com Apple')+meio('google','Continuar com Google')+meio('passkey','Entrar com Face ID (passkey)','quieto'))+'<p class="legal">Os meios de acesso são provisórios.</p>';
  if(ocupado)$$('.meio',p).forEach(b=>{b.disabled=true;if(b.dataset.meio===ocupado){b.setAttribute('aria-busy','true');$('.txt',b).textContent='Entrando'}});
  if(antes!==null)muda(antes);
}
function fixa(){ocupado=estado==='carregando'?'email':'';aviso=estado==='erro'||estado==='rede'?estado:'';email=false;erroEmail='';valor=''}
function mostra(q){$$('[data-c]',tela).forEach(e=>e.hidden=e.dataset.c!==q);tela.classList.toggle('em-hoje',q==='hoje');fase=q}
const diz=t=>$('#diz').textContent=t,virg=n=>n.toFixed(1).replace('.',',');
function repouso(){limpa();fixa();desenha();mostra('login');acha();poeEmCasa(parado());vive()}

/* ---------- 1. abertura ---------- */
function abertura(){
  repouso();
  const as=$('.assina',tela),itens=[...$('.painel',tela).children],topo=$('.barra',tela);
  if(calmo){fase='abrindo';[as,palco.cv,topo,...itens].forEach((e,i)=>grava(e,i>2?.15:0,.5,t=>({opacity:lim((t-(i>2?.15:0))/.3)})));filma(.5,()=>{},[],()=>{fase='login'});diz('Movimento reduzido: só transparência.');return}
  fase='abrindo';
  const t0=T(),q=cx(as,t0),ZOOM=1.3,GRANDE=1.9,dy=t0.height*.47-(q.y+q.h/2),meioY=q.y+q.h/2+dy,pal=cx($('.palavra',as),t0),B=casa,s0=casa.s*GRANDE,chaoY=meioY+(pal.y-q.y-q.h/2)*ZOOM-22,A={x:casa.x,y:chaoY-Simbolo.CHAO*s0/100,s:s0};
  /* horários: solta, bate, quica, bate de novo, agacha, salta, pousa */
  const S=0,I=.36,Q=.45,I2=.70,AG=1.20,J=1.35,P=1.74,FIM=2.2,alto=(A.y/A.s)*100+48;
  const alt=t=>t<S?alto:t<I?alto*(1-((t-S)/(I-S))**2):t>Q&&t<I2?17*4*((t-Q)/(I2-Q))*(1-(t-Q)/(I2-Q)):0;
  const onde=t=>{const u=lim((t-J)/(P-J)),k=1-(1-u)**2.6;return{y:mix(A.y,B.y,k)-20*Math.sin(Math.PI*u)*u,x:mix(A.x,B.x,k),s:mix(A.s,B.s,suave(u))}};
  const treme=t=>8*corda(t-I,8,9)+3*corda(t-I2,8,10);
  const quadro=t=>{
    const c=onde(t),e=parado(),un=c.s/100,ag=t>AG&&t<J?Math.sin(Math.PI*lim((t-AG)/(J-AG))):0;
    e.l.forEach((l,i)=>{
      const a=t-ATRASO[i]*(t<I2?1.25:1),v=onde(a);
      l.y=-alt(a)+(v.y-c.y)/un;l.x=BX[i]*(i===2?mola(t-Q,3.6,.42):i===1?mola(t-Q-.01,3.3,.27):mola(t-Q-.02,2.8,.21))+(v.x-c.x)/un;
      l.abre=.62*corda(a-I,4.4,8.5)+.24*corda(a-I2,5,8)+.20*ag-.10*lim((t-J)/.08)*(1-lim((t-J)/(P-J)))+.22*corda(a-P,5.4,8);
      l.alto=1-.16*corda(a-I,4.4,10)-.10*ag+.07*Math.sin(Math.PI*lim((t-J)/(P-J)));
    });
    vibra(e,t-I2,.75);vibra(e,t-P,.55*(1-suave((t-P-.16)/.3)));
    e.yaw=(t<I?-.7*(1-((t-S)/(I-S))):0)+.62*corda(t-Q,1.15,3.1)+.42*Math.sin(Math.PI*suave((t-J)/(P-J)));e.pitch=(t<I?.35*(1-lim((t-S)/(I-S))):0)+.16*corda(t-I,2,4);
    e.roll=t<I?.16*(1-lim((t-S)/(I-S))):.05*corda(t-Q,2.2,4);
    e.luz=.10+.90*lim((t-I)/.07);e.clarao=t<I?0:1.2*Math.exp(-6*(t-I))+(t>I2?.35*Math.exp(-7*(t-I2)):0);
    const perto=1-lim(alt(t)/90),voo=Math.sin(Math.PI*lim((t-J)/(P-J)));e.sombra={w:mix(66,46,perto),a:.55*perto*(1-voo),y:voo*20};
    poe(c.x,c.y+treme(t),c.s,e);
  };
  /* luz e fundo: escuro até a batida; é ela que acende a cena */
  const noite=$('.noite',tela),cl=$('.clarao',tela),on=$$('.onda',tela);
  [cl,...on].forEach(e=>{e.style.left=A.x+'px';e.style.top=chaoY+'px'});
  grava(noite,0,.95,t=>({opacity:t<I?1:Math.max(0,.45*Math.exp(-9*(t-I)))*(1-lim((t-.8)/.15))}));
  grava(cl,I,1.1,t=>({opacity:Math.exp(-4.6*(t-I))*lim((t-I)/.03)*(1-lim((t-.9)/.2)),transform:'scale('+(.35+1.0*freia((t-I)/.6))+')'}));
  on.forEach((e,i)=>{const o=i?I2:I,f=i?.55:1;grava(e,o,o+.7,t=>{const u=(t-o)/.7;return{opacity:f*(1-lim(u))**1.6*lim(u*20),transform:'scale('+(.15+(i?1.5:2.6)*freia(u)).toFixed(3)+')'}})});
  $$('.ceu i',tela).forEach((e,i)=>{const d=[[34,-30],[-40,14],[24,34]][i];grava(e,0,1.6,t=>{const k=mola(t-I,1.5,.38);return{transform:'translate('+(d[0]*(1-k)*-1).toFixed(1)+'px,'+(d[1]*(1-k)*-1).toFixed(1)+'px) scale('+mix(.7,1,k).toFixed(3)+')',opacity:mix(.35,1,lim(k))}})});
  /* o nome entra letra a letra, no embalo do quique, e o conjunto acompanha o salto com um atraso */
  const L0=.56;$$('.letra',as).forEach((e,i)=>{const o=L0+i*.042;grava(e,o,o+.75,t=>{const d=t-o,k=mola(d,3.1,.44),r=mola(d,2.6,.5);return{opacity:lim(d/.07),transform:'translateY('+((1-k)*78).toFixed(1)+'%) rotate('+((1-r)*(i%2?-13:15)).toFixed(2)+'deg) scale('+mix(.55,1,k).toFixed(3)+','+mix(.3,1,k).toFixed(3)+')'}})});
  grava(as,0,FIM,t=>{const k=mola(t-J-.035,2.35,.74),a=t>AG?4*Math.sin(Math.PI*lim((t-AG-.02)/(J-AG))):0;return{transform:'translateY('+(dy*(1-k)+treme(t)*.5+a).toFixed(2)+'px) scale('+mix(ZOOM,1,k).toFixed(4)+')'}});
  grava(topo,1.6,1.9,t=>({opacity:lim((t-1.6)/.3)}));
  itens.forEach((e,i)=>{const o=J+.13+i*.04;grava(e,o,FIM,t=>{const k=mola(t-o,2.3,.72);return{opacity:lim((t-o)/.12),transform:'translateY('+((1-k)*(70+i*10)).toFixed(1)+'px) scale('+mix(.94,1,k).toFixed(4)+')'}})});
  filma(FIM,quadro,[],()=>{fase='login';poeEmCasa(parado());vive()});quadro(0);
  diz('Abertura: '+virg(FIM)+' s. Toque na tela para pular.');
}

/* ---------- 2. login para Hoje ---------- */
const META=1/3,PASSO=.125,BATE=.74;
function premios(){                  /* tamanho dos desenhos, uma vez por visita */
  const b=$('.barra-i',tela),r=$('.relogio',tela);[[b,498/1200],[r,1075/960]].forEach(([c,p])=>{const w=Math.round(c.clientWidth*dpr);if(w&&c.width!==w){c.width=w;c.height=Math.round(w*p)}});return[b,r];
}
const PECAS=Premios.pecas(BATE*1000,PASSO*1000);
function pintaPremios(t){const[b,r]=premios();Premios.barra(b,t*1000,PECAS,freia((t-.26)/.4));const u=lim((t-.86)/.72);Premios.crono(r,META*(u<.5?2*u*u:1-2*(1-u)**2),t>.76&&t<.98?Math.sin(Math.PI*(t-.76)/.22):0)}
const prontos=Premios.carrega().then(()=>{if(fase==='hoje'&&!cena)pintaPremios(99)}).catch(()=>{});
function assenta(){mostra('hoje');pintaPremios(99);carimba()}
function passagem(){
  if(fase!=='login'||cena)repouso();else limpa();
  mede();fase='passando';const L=$('.camada[data-c=login]',tela),H=$('.camada[data-c=hoje]',tela),N=$('.nav',tela);H.scrollTop=0;
  const foco=()=>{if(tela.contains(document.activeElement)||document.activeElement===document.body)$('.hoje h3',tela).focus({preventScroll:true})};
  if(calmo){
    H.hidden=N.hidden=false;pintaPremios(99);[H,N].forEach(e=>grava(e,0,.22,t=>({opacity:t/.22})));[L,palco.cv].forEach(e=>grava(e,0,.22,t=>({opacity:1-t/.22})));
    filma(.22,()=>{},[],()=>{assenta();foco()});diz('Movimento reduzido: troca por transparência.');return;
  }
  /* mede antes e depois; daqui em diante nada mais mexe no arranjo da página */
  const t0=T(),b1=$('.v-acao',L),A=cx($('.marca',L),t0),B=cx(b1,t0),antes=poseViva(performance.now()/1000),rot=$('.txt',b1).textContent;
  const saem=[...$$('.letra',L),$('.barra',L),...$$('.painel>*:not(form),.painel form>*',L)].filter(e=>e!==b1).map(e=>[e,cx(e,t0)]);
  H.hidden=N.hidden=false;const b2=$('.v-acao',H),C=cx($('.marca',H),t0),D_=cx(b2,t0),c2=cx($('.c2',H),t0);premios();
  const P0={x:A.x+A.w/2,y:A.y+A.h/2,s:A.w},P1={x:C.x+C.w/2,y:C.y+C.h/2,s:C.w};
  const J=.12,P=.62,FIM=1.72;
  /* o V agacha, salta em arco, vira no ar com as cópias em rastro e pousa ao lado do título */
  const onde=t=>{const u=lim((t-J)/(P-J)),k=u<.5?2*u*u:1-2*(1-u)**2,ky=1-(1-u)**2.2;return{x:mix(P0.x,P1.x,k),y:mix(P0.y,P1.y,ky)-26*Math.sin(Math.PI*u)*u,s:mix(P0.s,P1.s,suave(u*1.05))}};
  const quadro=t=>{
    if(palco.cv.style.visibility!=='hidden'){
      const c=onde(t),e=parado(),un=c.s/100,ag=Math.sin(Math.PI*lim(t/J)),u=lim((t-J)/(P-J)),voo=Math.sin(Math.PI*u),r=Math.exp(-11*t);
      e.l.forEach((l,i)=>{const v=onde(t-ATRASO[i]*1.5),b=antes.l[i];l.x+=(v.x-c.x)/un+(b.x-BX[i])*r;l.y=ag*2+(v.y-c.y)/un;l.abre=.26*ag+b.abre*r-.12*voo+.42*corda(t-P-ATRASO[i],5,7);l.alto=1-.12*ag+.08*voo});
      vibra(e,t-P,.8);e.yaw=antes.yaw*r+.62*Math.sin(PI2*suave(u))*.9;e.pitch=antes.pitch*r+.2*voo;e.roll=-.30*voo+.10*corda(t-P,2.6,5);
      e.sombra={a:.5*Math.max(1-lim(t/.2),lim((t-P)/.25)),y:voo*60};poe(c.x,c.y-H.scrollTop,c.s,e);
    }
    pintaPremios(t);
  };
  /* o botão âmbar é o mesmo objeto: levanta um nada, desce e vira o botão do treino */
  const bv=document.createElement('div');bv.className='viaja btn principal acao';bv.style.cssText='width:'+D_.w+'px;height:'+D_.h+'px';bv.innerHTML='<span>Começar treino A</span><b></b>';$('b',bv).textContent=rot;tela.append(bv);b1.style.visibility=b2.style.visibility='hidden';
  const K=.05,by=t=>mix(B.y,D_.y,mola(t-K,2.1,.66)),BP=.80;
  grava(bv,0,BP,t=>{const k=lim(mola(t-K,2.6,.85)),z=t>.7?(BP-t)/.1:1,h=1-.05*Math.sin(Math.PI*lim(t/.12));return{transform:'translate('+mix(B.x,D_.x,k).toFixed(2)+'px,'+(D_.y+(by(t)-D_.y)*z).toFixed(2)+'px) scale('+mix(B.w/D_.w,1,k).toFixed(4)+','+(mix(B.h/D_.h,1,k)*h).toFixed(4)+')'}});
  grava($('span',bv),.16,.36,t=>({opacity:lim((t-.16)/.2),transform:'translateY('+(14*(1-freia((t-.16)/.2))).toFixed(1)+'px)'}));grava($('b',bv),0,.16,t=>({opacity:1-lim(t/.16),transform:'translateY('+(-14*lim(t/.16)**2).toFixed(1)+'px)'}));
  /* o que estava no login abre caminho: o que está acima sobe com o V, o que está abaixo cai */
  const eixo=B.y+B.h/2;
  saem.forEach(([e,r])=>{const cima=r.y+r.h/2<eixo,letra=e.classList.contains('letra'),n=letra?$$('.letra',L).indexOf(e):0,o=letra?.05+Math.abs(n-3.5)*.012:cima?0:Math.min(.1,(r.y+r.h/2-eixo)/2400),d=letra?.22:cima?.15:.18;
    grava(e,o,o+d,t=>{const u=lim((t-o)/d),g=u*u;return{opacity:1-lim((u-.15)/.85),transform:letra?'translate('+((3.5-n)*7*g).toFixed(1)+'px,'+(-70*g).toFixed(1)+'px) scale('+(1-.35*g).toFixed(3)+')':'translateY('+((cima?-16:70)*g).toFixed(1)+'px) scale('+(1-.05*g).toFixed(3)+')'}})});
  /* a câmera desce junto: as luzes do fundo passam para a posição da tela Hoje */
  const de=[[0,0,1],[0,0,1],[0,0,1]],para=[[-150,120,1.15],[250,-190,1.1],[-120,-60,1.25]];
  $$('.ceu i',tela).forEach((e,i)=>grava(e,0,1.4,t=>{const k=mola(t-.05,.95,.82)/mola(1.35,.95,.82);return{transform:'translate('+mix(de[i][0],para[i][0],k).toFixed(1)+'px,'+mix(de[i][1],para[i][1],k).toFixed(1)+'px) scale('+mix(1,para[i][2],k).toFixed(3)+')'}}));
  /* o cartão do treino nasce do botão; o das recompensas deita e levanta; o resto responde ao pouso do V */
  const orig=((D_.y+D_.h/2-c2.y)/c2.h*100).toFixed(1),q2=$('.c2',H);q2.style.transformOrigin='50% '+orig+'%';
  grava(q2,.17,.95,t=>{const k=mola(t-.17,2.4,.68),f=1-lim((t-.7)/.1);return{opacity:lim((t-.17)/.1),transform:'translateY('+((by(t)-D_.y)*f).toFixed(2)+'px) scale('+mix(.95,1,k).toFixed(4)+','+mix(.42,1,k).toFixed(4)+')'}});
  [$('.t-linha',H),$('.c2 p',H)].forEach((e,i)=>grava(e,.36-i*.05,.95,t=>{const k=mola(t-.36+i*.05,2.6,.7);return{opacity:lim((t-.36+i*.05)/.14),transform:'translateY('+((1-k)*22).toFixed(1)+'px)'}}));
  const c1=$('.c1',H);c1.style.transformOrigin='50% 100%';
  grava(c1,.24,1.05,t=>{const k=mola(t-.24,2.1,.66);return{opacity:lim((t-.24)/.12),transform:'perspective(900px) translateY('+((1-k)*70).toFixed(1)+'px) rotateX('+((1-k)*-38).toFixed(2)+'deg)'}}).onfinish=e=>e.target.cancel(); /* solta a camada: o texto volta a ficar nítido já no meio da cena */
  $$('.dupla>div',H).forEach((e,i)=>grava(e,.44+i*.06,1.1,t=>{const k=mola(t-.44-i*.06,2.4,.72);return{opacity:lim((t-.44-i*.06)/.14),transform:'translateY('+((1-k)*26).toFixed(1)+'px)'}}));
  /* cronômetro: desliza pelo chão, freia inclinado e se acomoda */
  grava($('.relogio',H),.36,1.5,t=>{const k=freia((t-.36)/.44),a=-13*Math.sin(Math.PI*lim((t-.40)/.42))+5.5*corda(t-.80,2.9,5.5);return{opacity:lim((t-.36)/.06),transform:'translateX('+((k-1)*150).toFixed(1)+'%) rotate('+a.toFixed(2)+'deg)'}});
  /* números rodam como um contador; o ponto do treino acende quando a barra fica pronta */
  $$('.tira',H).forEach((e,i)=>{const V=+e.dataset.v,p=+e.dataset.p,o=V>1?.86:BATE+4*PASSO-.06,d=V>1?.78:.36;grava(e,o,o+d,t=>{const v=V*(V>1?freia((t-o)/d):mola(t-o,2.4,.6)/mola(d,2.4,.6)),q=Math.floor(v/p),u=p>1?lim(v%p-(p-1)):v/p-q;return{transform:'translateY('+(-(q+u)).toFixed(3)+'em)'}})});
  $$('.pontos i',H).forEach((e,i)=>{const o=i?.66+i*.05:BATE+4*PASSO+.04;grava(e,o,o+.42,t=>{const k=mola(t-o,3.2,.42);return{transform:'scale('+Math.max(0,k).toFixed(3)+')'}})});
  grava($('.h-topo h3',H),P+.01,1.3,t=>{const d=t-P-.01,k=mola(d,2.6,.5);return{opacity:lim(d/.08),transform:'translateX('+((1-k)*-10).toFixed(1)+'px)'}});
  grava($('.pilula',H),P,1.3,t=>{const k=mola(t-P,2.3,.55);return{opacity:lim((t-P)/.1),transform:'translateX('+((1-k)*46).toFixed(1)+'px)'}});
  grava(N,.34,1.1,t=>{const k=mola(t-.34,2.1,.72);return{transform:'translateY('+((1-k)*130).toFixed(1)+'px)'}});
  L.style.pointerEvents='none';
  filma(FIM,quadro,[[BP,()=>{b2.style.visibility='';bv.remove()}],[1.0,()=>{L.hidden=true;foco()}]],()=>{q2.style.transformOrigin=c1.style.transformOrigin='';assenta()});quadro(0);
  diz('Passagem: '+virg(FIM)+' s. O botão do treino já responde aos 0,8 s.');
}

/* ---------- login ---------- */
function tenta(id){
  if(ocupado)return;
  const foco=s=>$(s,tela).focus({preventScroll:true});
  if(id==='voltar'){email=false;erroEmail=aviso='';painel();foco('[data-meio=email]');return}
  if(id==='email'&&!email){email=true;aviso='';painel();foco('#em');return}
  if(id==='email'){valor=$('#em',tela).value.trim();if(!/^\S+@\S+\.\S+$/.test(valor)){erroEmail=valor?'Confira o endereço: falta algo, como @ ou .com.':'Digite seu e-mail para receber o link.';painel();foco('#em');nega();return}}
  erroEmail=aviso='';ocupado=id;painel();if(estado==='carregando')return;
  vida.proximo=0;acorda();const v=vez;espera=setTimeout(()=>{if(v!==vez)return;ocupado='';if(estado!=='normal'){aviso=estado;painel();nega();return}passagem()},1000/RITMO());
}
const nega=()=>{if(calmo)return;vida.nega=vida.ultimo=performance.now()/1000;acorda()};
tela.addEventListener('click',e=>{
  if(fase==='abrindo'){anims.forEach(a=>{try{a.finish()}catch(x){}});acorda();return}
  if(e.target.closest('[data-hoje]')){diz('Fim do protótipo. Repita a abertura ou a passagem.');return}
  const b=e.target.closest('[data-meio]');if(b&&fase==='login'){e.preventDefault();tenta(b.dataset.meio)}
});
tela.addEventListener('submit',e=>{e.preventDefault();if(fase==='login')tenta('email')});
/* toque: uma luz nasce sob o dedo e o V sente a batida */
tela.addEventListener('pointerdown',e=>{
  if(calmo)return;
  const b=e.target.closest('.btn');
  if(b&&!b.disabled){const r=b.getBoundingClientRect(),f=document.createElement('i');f.className='faisca';f.style.left=e.clientX-r.left+'px';f.style.top=e.clientY-r.top+'px';b.append(f);const a=f.animate([{transform:'scale(.1)',opacity:.75},{transform:'scale(1)',opacity:0}],{duration:520,easing:'cubic-bezier(.2,.7,.3,1)'});a.onfinish=a.oncancel=()=>f.remove();if(fase==='login')belisca(.38);return}
  if(fase!=='login'||cena||!e.target.closest('.login .marca'))return;
  vida.dedo=e.pointerId;vida.de=[e.clientX,e.clientY];vida.giro=[0,0];try{e.target.setPointerCapture(e.pointerId)}catch(x){}belisca(1);
});
tela.addEventListener('pointermove',e=>{if(vida.dedo===e.pointerId){vida.giro=[Math.max(-.8,Math.min(.8,(e.clientX-vida.de[0])*.011)),Math.max(-.45,Math.min(.45,(vida.de[1]-e.clientY)*.008))];vida.ultimo=performance.now()/1000}});
['pointerup','pointercancel'].forEach(n=>tela.addEventListener(n,e=>{if(vida.dedo!==e.pointerId)return;vida.dedo=null;vida.solto=vida.ultimo=performance.now()/1000;if(Math.hypot(...vida.giro)>.1)belisca(.8)}));
tela.addEventListener('focusout',()=>acorda());

/* ---------- controles ---------- */
const com=document.createElement('div');com.className='comando';com.innerHTML='<button class="btn" data-a="abre">Abertura</button><button class="btn" data-a="passa">Passagem</button><button class="btn" data-a="lenta" aria-pressed="false">Lenta</button><button class="btn" data-a="fecha">Fechar</button>';document.body.append(com);
function cheia(v){
  document.body.classList.toggle('tem-cheia',v);tela.classList.toggle('cheia',v);document.documentElement.style.overflow=v?'hidden':'';$('main').inert=v;
  if(v){document.body.insertBefore(tela,com);abertura();$('.btn',com).focus({preventScroll:true})}else{$('.aparelho').append(tela);repouso();$('#b-tudo').focus({preventScroll:true})}
}
$('#b-tudo').onclick=()=>cheia(true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&tela.classList.contains('cheia'))cheia(false)});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='fecha')return cheia(false);
  if(a==='lenta'){lenta=!lenta;$$('[data-a=lenta]').forEach(x=>x.setAttribute('aria-pressed',lenta));anims.forEach(x=>x.updatePlaybackRate?x.updatePlaybackRate(RITMO()):x.playbackRate=RITMO());diz(lenta?'Câmera lenta: cinco vezes mais devagar.':'Velocidade normal.');return}
  if(!tela.classList.contains('cheia'))$('.aparelho').scrollIntoView({block:'center',behavior:calmo?'auto':'smooth'});
  a==='abre'?abertura():passagem()});
const seg=(id,ops,at,f)=>{const c=$(id),pinta=v=>$$('button',c).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));c.innerHTML=ops.map(o=>'<button data-v="'+o[0]+'">'+o[1]+'</button>').join('');pinta(at);c.onclick=e=>{const b=e.target.closest('button');if(b){pinta(b.dataset.v);f(b.dataset.v)}}};
seg('#c-estado',[['normal','Normal'],['carregando','Carregando'],['erro','Erro'],['rede','Sem conexão']],'normal',v=>{estado=v;repouso();diz('')});
function calma(v){calmo=v;$('#b-calmo').checked=v;document.documentElement.classList.toggle('calmo',v)}
const trocaCalma=v=>{calma(v);if(fase==='hoje'){limpa();assenta()}else repouso()};
$('#b-calmo').onchange=e=>trocaCalma(e.target.checked);media.addEventListener('change',e=>trocaCalma(e.matches));
let larg=innerWidth;addEventListener('resize',()=>{
  const mudou=innerWidth!==larg;larg=innerWidth;if(cena&&!mudou)return;const era=fase;mede();
  if(era==='hoje'||era==='passando'){limpa();mostra('hoje');palco.cv.style.visibility='';assenta()}else if(mudou&&era==='abrindo')repouso();else{acha();poeEmCasa(parado());acorda()}
});

/* ---------- provas do logo ---------- */
function prova(el,k,cheio){
  const i=(s,a,x)=>'<img src="logos/'+k+'-'+s+'.svg" alt="'+a+'" '+(x||'')+'>',f=(c,h,t)=>'<figure class="quadro '+c+'"><div>'+h+'</div><figcaption>'+t+'</figcaption></figure>',vaz='<span class="app"><i></i></span>'.repeat(3);
  $(el).innerHTML=f('larga',i('horizontal','Vibes Gym, logotipo horizontal','style="width:270px"'),'Horizontal')+f('',i('vertical','Vibes Gym, logotipo vertical','style="width:128px"'),'Vertical')+f('',i('simbolo','Símbolo','style="width:128px"'),'Símbolo')+
  '<figure class="quadro larga"><div class="casa"><span class="app">'+i('icone','')+'Vibes Gym</span>'+vaz+'</div><figcaption>No iPhone, tamanho real</figcaption></figure>'+f('larga',i('icone','Ícone ampliado','class="icone-g"'),'Ícone ampliado')+
  f('','<div class="mask">'+i('icone-maskable','Ícone maskable')+'</div>','Maskable, com a área segura')+f('',i('icone-maskable','Ícone em corte redondo','class="redonda"'),'Em corte redondo')+
  f('clara',i('horizontal-uma-cor','Uma cor em fundo claro','style="width:150px"'),'Uma cor, fundo claro')+f('escura',i('simbolo-uma-cor','Uma cor em fundo escuro','class="inv" style="width:104px"'),'Uma cor, fundo escuro');
}
prova('#prova-a','a-vibracao');
calma(media.matches);repouso();
if('IntersectionObserver'in window){let estreou=false;new IntersectionObserver(es=>{visivel=es[es.length-1].isIntersecting;if(!visivel)return;acorda();if(!estreou&&fase==='login'&&!ocupado&&!email&&estado==='normal'&&!cena){estreou=true;abertura()}},{threshold:.35}).observe(tela)}
