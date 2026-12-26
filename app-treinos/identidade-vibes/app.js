'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const tela=$('#tela'),media=matchMedia('(prefers-reduced-motion: reduce)');
let logo='a',estado='normal',calmo=media.matches,lenta=false,vez=0,anims=[],pausas=[],vt=null,fase='login',n=0;
const RITMO=()=>lenta?.2:1, SAI='cubic-bezier(.23,1,.32,1)',VIA='cubic-bezier(.32,.72,0,1)';

/* ---------- símbolo ---------- */
const PV=d=>'M'+(20+d)+' 30L'+(41+d)+' 70L'+(62+d)+' 30', B1='M16 31L33 71L49 36C55 21 74 18 84 31',B2='M69 53H84C84 69 77 77 66.5 77C56 77 51 69 53 59';
function camada(id,d,w,cores,corte,cw){
  const u='s'+(++n),t=(c,l,x)=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+l+'" stroke-linecap="round" stroke-linejoin="round" '+(x||'')+'/>';
  const m=corte?'<mask id="'+u+'m" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><path d="'+corte+'" fill="none" stroke="#000" stroke-width="'+cw+'" stroke-linecap="round" stroke-linejoin="round"/></mask>':'';
  return '<div class="peca" data-p="'+id+'"><svg viewBox="0 0 100 100" aria-hidden="true"><defs>'+m+'<linearGradient id="'+u+'g" gradientUnits="userSpaceOnUse" x1="20" y1="18" x2="60" y2="84"><stop stop-color="'+cores[0]+'"/><stop offset="1" stop-color="'+cores[1]+'"/></linearGradient><filter id="'+u+'f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter></defs><g'+(m?' mask="url(#'+u+'m)"':'')+'>'+t('url(#'+u+'g)',w)+'<g filter="url(#'+u+'f)">'+t('#fff',w*.13,'opacity=".55" transform="translate(-'+w*.2+' -'+w*.2+')"')+'</g></g></svg></div>';
}
const AZ=['#6FB0FF','#2F7BE6'],CO=['#FF8A6B','#EE4E33'],AM=['#FFD564','#F7AE1A'],GE=['#FFFFFF','#C9DAE8'];
const marca=(c)=>'<div class="marca '+(c||'')+'" aria-hidden="true"><div class="chao"></div>'+(logo==='a'?camada('e2',PV(0),22,AZ,PV(9),27)+camada('e1',PV(9),22,CO,PV(18),27)+camada('v',PV(18),22,AM):camada('b1',B1,15,GE,B2,21)+camada('b2',B2,15,AM))+'</div>';

/* ---------- motor: tudo em transform e opacity, com ritmo único para a câmera lenta ---------- */
function anima(el,q,o){if(!el)return;const a=el.animate(q,Object.assign({fill:'backwards',easing:SAI},o));a.playbackRate=RITMO();anims.push(a);return a}
function depois(ms,f){const v=vez;pausas.push(setTimeout(()=>{if(v===vez)f()},ms/RITMO()))}
function limpa(){vez++;pausas.forEach(clearTimeout);pausas=[];anims.forEach(a=>a.cancel());anims=[];if(vt){vt.skipTransition();vt=null}document.documentElement.classList.remove('vt');$$('.viaja',tela).forEach(e=>e.remove());$$('.v-marca',tela).forEach(e=>e.style.visibility='')}
/* o tremor: as três letras saem de fase e voltam a se alinhar */
function vibra(m,at,f){
  if(logo==='b'){anima($('[data-p=b2]',m),[{transform:'none'},{transform:'translate('+5*f+'%,'+3*f+'%)'},{transform:'translate(-'+3*f+'%,0)'},{transform:'none'}],{duration:420,delay:at,easing:'ease-in-out'});return}
  const q=k=>[0,1,-.75,.5,-.3,.12,0].map(x=>({transform:'translateX('+(x*k*f)+'%)'}));
  anima($('[data-p=v]',m),q(5),{duration:460,delay:at,easing:'linear'});anima($('[data-p=e1]',m),q(-8),{duration:520,delay:at+20,easing:'linear'});anima($('[data-p=e2]',m),q(-14),{duration:580,delay:at+40,easing:'linear'});
}
function monta(m){
  if(logo==='b'){
    anima($('[data-p=b1]',m),[{transform:'translate(-50%,-14%) rotate(-14deg)',opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],{duration:480});
    anima($('[data-p=b2]',m),[{transform:'translate(34%,46%) rotate(50deg)',opacity:0},{opacity:1,offset:.4},{transform:'none',opacity:1}],{duration:460,delay:240});
    anima($('.chao',m),[{opacity:0},{opacity:1}],{duration:300,delay:200});vibra(m,640,1);return 760;
  }
  /* o V cai, achata, e o impacto solta as cópias para o lado */
  const cai=[{transform:'translateY(-130%) scale(.96,1.06)',opacity:0,easing:'cubic-bezier(.5,0,.9,.5)'},{opacity:1,offset:.25,easing:'cubic-bezier(.5,0,.9,.5)'},{transform:'translateY(0) scale(1)',offset:.52,easing:'ease-out'},{transform:'translateY(5%) scale(1.07,.88)',offset:.66,easing:'ease-in-out'},{transform:'translateY(-4%) scale(.98,1.03)',offset:.84,easing:'ease-in-out'},{transform:'none',opacity:1}];
  const v=$('[data-p=v]',m);v.style.transformOrigin='58% 82%';anima(v,cai,{duration:560});
  const solta=(x,k)=>[{transform:'translateX('+x+'%)',opacity:0},{transform:'translateX('+x+'%)',opacity:1,offset:.05},{transform:'translateX('+-k+'%)',offset:.4},{transform:'translateX('+k*.55+'%)',offset:.62},{transform:'translateX('+-k*.25+'%)',offset:.82},{transform:'none',opacity:1}];
  anima($('[data-p=e1]',m),solta(9,9),{duration:560,delay:290,easing:'ease-in-out'});anima($('[data-p=e2]',m),solta(18,16),{duration:640,delay:290,easing:'ease-in-out'});
  anima($('.chao',m),[{transform:'scale(.3)',opacity:0},{transform:'none',opacity:1}],{duration:300,delay:200});return 860;
}

/* ---------- telas ---------- */
const meio=(id,t,c)=>'<button class="btn meio '+(c||'')+'" data-meio="'+id+'"><span class="gira" aria-hidden="true"><b></b><b></b><b></b></span><span class="txt">'+t+'</span></button>';
let email=false,ocupado='',aviso='',erroEmail='',valor='';
function desenha(){
  tela.innerHTML='<div class="ceu" aria-hidden="true"><i></i><i></i><i></i></div>'+
  '<div class="camada" data-c="login"><div class="login"><div class="barra"><span class="selo v-selo">Protótipo</span></div><div class="vaga"><div class="assina">'+marca('v-marca')+'<div class="palavra v-nome" role="img" aria-label="Vibes Gym">'+window.PALAVRA+'</div></div></div><div class="painel v-texto"></div></div></div>'+
  '<div class="camada" data-c="hoje" hidden><div class="hoje"><div class="h-topo">'+marca('v-marca')+'<h3 class="v-c0" tabindex="-1">Hoje</h3><span class="pilula v-c4">4 semanas seguidas</span></div>'+
  '<div class="cartao v-c1"><div class="arte"><img class="barra-i" src="barra.webp" alt=""><img class="relogio" src="relogio.webp" alt=""></div><div class="dupla"><div><b>30</b>de 90 min<br>de cardio</div><div><b>1</b>de 3 treinos<div class="pontos"><i></i><i></i><i></i></div></div></div></div>'+
  '<div class="cartao forte v-c2"><div class="t-linha"><h3>Treino A</h3><span>50 min</span></div><p>Corpo inteiro. 8 exercícios.</p><button class="btn principal acao v-acao" data-hoje><span>Começar treino A</span></button></div></div></div>'+
  '<div class="nav v-c3" data-c="hoje" hidden aria-hidden="true"><span>Hoje</span><span>Ficha</span><span>Evolução</span><span>Medalhas</span><span>Você</span></div>';
  medida();painel();
}
function painel(){
  const p=$('.painel',tela);let a='';
  if(aviso==='erro')a='<div class="aviso" role="alert"><strong>Não deu para entrar.</strong>Tente de novo ou escolha outro meio.</div>';
  if(aviso==='rede')a='<div class="aviso rede" role="alert"><strong>Sem conexão.</strong>O primeiro acesso precisa de internet. Conecte e tente de novo.</div>';
  p.innerHTML='<h3>Bora treinar?</h3>'+(a||'<p class="sub">Entre para guardar treinos e medalhas.</p>')+
  (email?'<form class="campo" novalidate><label for="em">Seu e-mail</label><input id="em" type="email" inputmode="email" autocomplete="off" placeholder="nome@exemplo.com" value="'+valor.replace(/[&"<]/g,'')+'" aria-describedby="em-m" aria-invalid="'+!!erroEmail+'"><span class="msg" id="em-m" role="alert">'+erroEmail+'</span>'+meio('email','Receber link de acesso','principal v-acao')+'</form>'+meio('voltar','Usar outro meio','quieto')
  :meio('email','Continuar com e-mail','principal v-acao')+meio('apple','Continuar com Apple')+meio('google','Continuar com Google')+meio('passkey','Entrar com Face ID (passkey)','quieto'))+'<p class="legal">Os meios de acesso são provisórios.</p>';
  if(ocupado)$$('.meio',p).forEach(b=>{b.disabled=true;if(b.dataset.meio===ocupado){b.setAttribute('aria-busy','true');$('.txt',b).textContent='Entrando'}});
}
function fixa(){ocupado=estado==='carregando'?'email':'';aviso=estado==='erro'||estado==='rede'?estado:'';email=false;erroEmail='';valor=''}
function medida(){const h=tela.clientHeight;tela.classList.toggle('baixa',h<640);tela.classList.toggle('justa',h<800)}
function mostra(q){$$('[data-c]',tela).forEach(e=>e.hidden=e.dataset.c!==q);fase=q}
const diz=t=>$('#diz').textContent=t;
function repouso(){limpa();fixa();desenha();mostra('login')}

/* ---------- 1. abertura ---------- */
function abertura(){
  repouso();fase='abrindo';
  const as=$('.assina',tela),p=$('.painel',tela),b=$('.barra',tela);
  if(calmo){anima(as,[{opacity:0},{opacity:1}],{duration:200});anima(p,[{opacity:0},{opacity:1}],{duration:200,delay:300});depois(500,()=>fase='login');diz('Movimento reduzido: só transparência.');return}
  const r=tela.getBoundingClientRect(),q=as.getBoundingClientRect(),ini='translateY('+((r.top+r.height*.46)-(q.top+q.height/2)).toFixed(1)+'px) scale(1.3)';
  const t=monta($('.marca',as));
  anima($('.palavra svg',as),[{transform:'translateY(110%) skewX(-8deg)'},{transform:'none'}],{duration:400,delay:t-330});
  const s=t+160;
  anima(as,[{transform:ini},{transform:'none'}],{duration:480,delay:s,easing:VIA});
  anima(b,[{opacity:0},{opacity:1}],{duration:240,delay:s+200});
  [...p.children].forEach((e,i)=>anima(e,[{opacity:0,transform:'translateY(40px)'},{opacity:1,transform:'none'}],{duration:420,delay:s+90+i*35}));
  depois(s+90+5*35+420,()=>{if(fase==='abrindo')fase='login'});
  diz('Abertura: '+((s+685)/1000).toFixed(1).replace('.',',')+' s. Toque na tela para pular.');
}

/* ---------- 2. login para Hoje ---------- */
function chega(d){ /* o que acontece dentro da tela Hoje, igual nos dois caminhos */
  anima($('.barra-i',tela),[{transform:'translateX(-55%)'},{transform:'translateX(2%)',offset:.75},{transform:'none'}],{duration:620,delay:d+120,easing:'ease-out'});
  anima($('.relogio',tela),[{transform:'translateY(-120%)'},{transform:'none',offset:.6,easing:'ease-out'},{transform:'translateY(-4%)',offset:.78,easing:'ease-in'},{transform:'none'}],{duration:560,delay:d+260,easing:'cubic-bezier(.5,0,.9,.6)'});
  anima($('.pontos i',tela),[{transform:'scale(0)'},{transform:'scale(1.35)',offset:.6},{transform:'none'}],{duration:360,delay:d+620});
}
function passagem(){
  if(fase==='abrindo'||fase==='hoje'||fase==='passando')repouso();else limpa();
  medida();fase='passando';$$('.camada',tela).forEach(c=>c.scrollTop=0);
  const foco=()=>{fase='hoje';if(tela.contains(document.activeElement)||document.activeElement===document.body)$('.hoje h3',tela).focus({preventScroll:true})};
  const L=$('[data-c=login]',tela),H=$('.camada[data-c=hoje]',tela),N=$('.nav',tela);
  if(calmo){H.hidden=N.hidden=false;anima(H,[{opacity:0},{opacity:1}],{duration:200,easing:'linear'});anima(N,[{opacity:0},{opacity:1}],{duration:200,easing:'linear'});anima(L,[{opacity:1},{opacity:0}],{duration:200,easing:'linear',fill:'both'});depois(210,()=>{mostra('hoje');foco()});diz('Movimento reduzido: troca por transparência.');return}
  if(document.startViewTransition&&tela.classList.contains('cheia')&&!window.SEM_VT){
    const eu=vez,raiz=document.documentElement;raiz.classList.add('vt');
    vt=document.startViewTransition(()=>{if(eu!==vez)return;mostra('hoje');fase='passando'});
    vt.ready.then(()=>{if(eu!==vez)return;document.getAnimations().forEach(a=>{const p=a.effect&&a.effect.pseudoElement;if(p&&p.startsWith('::view-transition'))a.playbackRate=RITMO()})}).catch(()=>{});
    const meu=vt;meu.finished.catch(()=>{}).then(()=>{if(eu!==vez)return;vt=null;raiz.classList.remove('vt');vibra($('.h-topo .marca',tela),0,1.6);foco()});
    /* dentro dos cartões, imagens ao vivo continuam animando */
    meu.ready.then(()=>{if(eu===vez)chega(150)}).catch(()=>{});
    diz('Passagem com View Transitions.');return;
  }
  /* alternativa: mede antes e depois, e move um elemento só */
  const T=tela.getBoundingClientRect(),cx=e=>{const r=e.getBoundingClientRect();return{x:r.left-T.left,y:r.top-T.top,w:r.width,h:r.height}};
  const m1=$('.v-marca',L),b1=$('.v-acao',L),A=cx(m1),B=cx(b1);
  H.hidden=N.hidden=false;
  const m2=$('.v-marca',H),b2=$('.v-acao',H),C=cx(m2),D=cx(b2);
  const v=document.createElement('div');v.className='viaja';v.style.cssText='width:'+A.w+'px;height:'+A.h+'px';v.innerHTML=marca();$('.marca',v).style.setProperty('--m',A.w+'px');tela.append(v);
  m1.style.visibility=m2.style.visibility='hidden';b1.style.visibility='hidden';
  const pos=(r,s)=>'translate('+r.x+'px,'+r.y+'px) scale('+s+')',fim=C.w/A.w;
  v.style.transform=pos(C,fim);anima(v,[{transform:pos(A,1)},{transform:pos(C,fim)}],{duration:620,easing:VIA});
  anima($('.chao',v),[{opacity:1},{opacity:0}],{duration:240,fill:'both'});
  /* o botão âmbar é o mesmo: sai do login e vira "Começar treino" */
  const bv=document.createElement('div');bv.className='viaja btn principal acao';bv.style.cssText='width:'+D.w+'px;height:'+D.h+'px;min-height:0;z-index:5;transform:'+pos(D,1);const rot=$('.txt',b1);bv.innerHTML='<span>Começar treino A</span><b style="position:absolute;font:600 17px Barlow,sans-serif;opacity:0">'+rot.textContent+'</b>';tela.append(bv);b2.style.visibility='hidden';
  anima(bv,[{transform:'translate('+B.x+'px,'+B.y+'px) scale('+B.w/D.w+','+B.h/D.h+')'},{transform:'translate('+D.x+'px,'+D.y+'px) scale(1,1)'}],{duration:560,delay:70,easing:VIA});
  anima($('span',bv),[{opacity:0},{opacity:1}],{duration:240,delay:200,easing:'linear'});
  anima($('b',bv),[{opacity:1},{opacity:0}],{duration:130,easing:'linear'});
  [$('.barra',L),$('.v-nome',L),...$('.painel',L).children].forEach(e=>e!==b1&&anima(e,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(22px)'}],{duration:200,easing:'cubic-bezier(.4,0,1,1)',fill:'both'}));
  const entra=(e,d,t)=>anima(e,[{opacity:0,transform:'translateY(44px)'},{opacity:1,transform:'none'}],{duration:t||480,delay:d});
  entra($('.v-c0',H),200,440);entra($('.pilula',H),240,440);entra($('.v-c1',H),270);entra($('.v-c2',H),350);entra(N,430,440);chega(150);
  L.style.pointerEvents='none';
  depois(640,()=>{m2.style.visibility='';v.remove();vibra(m2,0,1.6)});
  depois(910,()=>{b2.style.visibility='';bv.remove();mostra('hoje');foco()});
  diz('Passagem pela alternativa sem View Transitions.');
}

/* ---------- login ---------- */
function tenta(id){
  if(ocupado)return;
  const foco=s=>$(s,tela).focus({preventScroll:true});
  if(id==='voltar'){email=false;erroEmail=aviso='';painel();foco('[data-meio=email]');return}
  if(id==='email'&&!email){email=true;aviso='';painel();foco('#em');return}
  if(id==='email'){valor=$('#em',tela).value.trim();if(!/^\S+@\S+\.\S+$/.test(valor)){erroEmail=valor?'Confira o endereço: falta algo, como @ ou .com.':'Digite seu e-mail para receber o link.';painel();foco('#em');return}}
  erroEmail=aviso='';ocupado=id;painel();if(estado==='carregando')return;
  depois(1000,()=>{ocupado='';if(estado!=='normal'){aviso=estado;painel();return}passagem()});
}
tela.addEventListener('click',e=>{
  if(fase==='abrindo'){anims.forEach(a=>{try{a.finish()}catch(x){}});fase='login';return}
  if(e.target.closest('[data-hoje]')){diz('Fim do protótipo. Repita a abertura ou a passagem.');return}
  const b=e.target.closest('[data-meio]');if(b&&fase==='login'){e.preventDefault();tenta(b.dataset.meio)}
});
tela.addEventListener('submit',e=>{e.preventDefault();if(fase==='login')tenta('email')});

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
  if(a==='lenta'){lenta=!lenta;$$('[data-a=lenta]').forEach(x=>x.setAttribute('aria-pressed',lenta));anims.forEach(x=>x.playbackRate=RITMO());diz(lenta?'Câmera lenta: cinco vezes mais devagar.':'Velocidade normal.');return}
  if(!tela.classList.contains('cheia'))$('.aparelho').scrollIntoView({block:'center',behavior:calmo?'auto':'smooth'});
  a==='abre'?abertura():passagem()});
const seg=(id,ops,at,f)=>{const c=$(id),pinta=v=>$$('button',c).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));c.innerHTML=ops.map(o=>'<button data-v="'+o[0]+'">'+o[1]+'</button>').join('');pinta(at);c.onclick=e=>{const b=e.target.closest('button');if(b){pinta(b.dataset.v);f(b.dataset.v)}}};
seg('#c-estado',[['normal','Normal'],['carregando','Carregando'],['erro','Erro'],['rede','Sem conexão']],'normal',v=>{estado=v;repouso();diz('')});
seg('#c-logo',[['a','V que vibra'],['b','Iniciais VG']],'a',v=>{logo=v;abertura()});
function calma(v){calmo=v;$('#b-calmo').checked=v;document.documentElement.classList.toggle('calmo',v)}
$('#b-calmo').onchange=e=>calma(e.target.checked);media.addEventListener('change',e=>calma(e.matches));
let larg=innerWidth;addEventListener('resize',()=>{medida();if(innerWidth!==larg){larg=innerWidth;if(fase==='passando'){repouso();mostra('hoje')}}});

/* ---------- provas do logo ---------- */
function prova(el,k,cheio){
  const i=(s,a,x)=>'<img src="logos/'+k+'-'+s+'.svg" alt="'+a+'" '+(x||'')+'>',f=(c,h,t)=>'<figure class="quadro '+c+'"><div>'+h+'</div><figcaption>'+t+'</figcaption></figure>',vaz='<span class="app"><i></i></span>'.repeat(3);
  $(el).innerHTML=f('larga',i('horizontal','Vibes Gym, logotipo horizontal','style="width:270px"'),'Horizontal')+f('',i('vertical','Vibes Gym, logotipo vertical','style="width:128px"'),'Vertical')+f('',i('simbolo','Símbolo','style="width:128px"'),'Símbolo')+
  '<figure class="quadro larga"><div class="casa"><span class="app">'+i('icone','')+'Vibes Gym</span>'+vaz+'</div><figcaption>No iPhone, tamanho real</figcaption></figure>'+f('larga',i('icone','Ícone ampliado','class="icone-g"'),'Ícone ampliado')+
  f('','<div class="mask">'+i('icone-maskable','Ícone maskable')+'</div>','Maskable, com a área segura')+f('',i('icone-maskable','Ícone em corte redondo','class="redonda"'),'Em corte redondo')+
  f('clara',i('horizontal-uma-cor','Uma cor em fundo claro','style="width:150px"'),'Uma cor, fundo claro')+f('escura',i('simbolo-uma-cor','Uma cor em fundo escuro','class="inv" style="width:104px"'),'Uma cor, fundo escuro');
}
prova('#prova-a','a-vibracao');prova('#prova-b','b-monograma');
calma(media.matches);repouso();
if('IntersectionObserver'in window){const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();if(fase==='login'&&!ocupado&&!email&&estado==='normal')abertura()}},{threshold:.35});o.observe($('.aparelho'))}
