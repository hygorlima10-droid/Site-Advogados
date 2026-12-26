'use strict';
const $=(s,r=document)=>r.querySelector(s), M=window.MARCAS;
const D={
  afinco:{nome:'Afinco',ideia:'Dedicação',frase:'Firme no próximo treino.',
    titulo:'Quem treina com afinco, finca o pé.',
    porque:'“Afinco” é dedicação que não larga, exatamente o que as anilhas e medalhas premiam. A palavra carrega “fincar”, e o símbolo nasce daí: um corpo inclinado no esforço e um apoio âmbar cravado mais fundo que o chão. Juntos formam o A.',
    bom:'Diz o que o app valoriza sem falar de academia. Escreve-se como se fala, sem acento, e existe em espanhol com o mesmo sentido.',
    ruim:'É uma palavra séria, menos falada no dia a dia. Também é nome comum de empresas de serviço, o que pede cuidado no registro.',
    letra:'Barlow Condensed em curvas; o pingo do i repete o âmbar do apoio.',
    achados:'Não apareceu app nem marca de treino ou saúde com este nome. Há várias empresas de outros ramos: <a href="https://afincocontabilidade.com.br/">contabilidade</a>, <a href="https://afinco.digital/">marketing digital</a>, <a href="https://afincosolucoes.com.br/">serviços financeiros</a>, <a href="https://afincoimoveis.com.br/">imóveis</a>, <a href="https://afinconet.com.br/conheca-a-afinco/">gestão</a> e <a href="https://www.afincoempresas.com.br/site/pt/o-grupo/">auditoria</a>.'},
  vaivem:{nome:'Vaivém',ideia:'Movimento',frase:'Vai, volta e segue.',
    titulo:'Toda repetição vai e vem. O hábito também.',
    porque:'O nome descreve o gesto do treino e a vida real: a rotina escapa e a pessoa volta. O símbolo é um mesmo corpo nos dois extremos do balanço. A sombra é a ida, o claro é a volta, e o âmbar está onde os dois se cruzam. A figura é um V.',
    bom:'O mais simpático e brasileiro dos três. O símbolo já é um movimento, então a animação sai dele naturalmente.',
    ruim:'“Vaivém” também pode soar como inconstância, o contrário do que se quer. O acento atrapalha em endereço e em busca.',
    letra:'Barlow em curvas, minúscula; “vai” em névoa e “vém” em gelo, como no símbolo.',
    achados:'As buscas não trouxeram app, academia nem marca de saúde com este nome. Os resultados foram todos de <a href="https://www.techtudo.com.br/listas/2026/01/8-apps-de-treinos-de-academia-para-comecar-2026-com-mais-saude-edapps.ghtml">outros apps de treino</a>.'},
  refrao:{nome:'Refrão',ideia:'Repetição',frase:'O que se repete, fica.',
    titulo:'A parte que se repete é a que fica.',
    porque:'Refrão é o trecho que volta até você saber de cor. Treinar é isso: a mesma série, na mesma semana, até virar parte de você. O símbolo é um r minúsculo em que o til, o sinal mais brasileiro da escrita, faz a curva da letra.',
    bom:'O nome mais surpreendente, e o que mais fica na memória. O til vira assinatura e pode aparecer sozinho.',
    ruim:'Lembra música antes de lembrar treino, e exigiria explicar. Quem não fala português não pronuncia o “ão”. De longe, o símbolo pode parecer uma bandeira.',
    letra:'Barlow Condensed extra negrita em curvas; o til da palavra é o mesmo do símbolo.',
    achados:'As buscas não trouxeram app de treino nem de música com este nome. O mais próximo foi um app de <a href="https://www.fitcomfe.online/">música para treinar</a>, com outro nome.'}
};
const ORDEM=['afinco','vaivem','refrao'];
const media=matchMedia('(prefers-reduced-motion: reduce)');
let dir='afinco',estado='normal',calmo=media.matches,vez=0,anims=[],pausas=[];

/* ---------- marca com volume: cada peça é uma camada, para animar só transform e opacity ---------- */
let nid=0;
function peca(c,k){
  const id='g'+(++nid), luz={'#F4F8FB':['#FFFFFF','#CFDDE8','#6E8CA3'],'#FFC53D':['#FFD977','#F2AE1C','#9A6500'],'#7FA6C4':['#9CC0DB','#5F88A8','#33566F']}[c.cor];
  const clip=window.RECORTE.replace('"vv"','"'+id+'v"'), el=c.el.replace('#vv','#'+id+'v');
  const pinta=(f)=>el.replace(/(<(?:path|rect)\b)/,'$1 fill="'+f+'"');
  let lado='';if(!(k==='vaivem'))for(let i=7;i>0;i--)lado+='<g transform="translate('+(i*.32)+' '+(i*.36)+')">'+pinta(luz[2])+'</g>';
  return '<div class="peca" data-p="'+c.id+'"><svg viewBox="0 0 100 100" aria-hidden="true">'+(c.id==='meio'?clip:'')+'<defs><linearGradient id="'+id+'" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="'+luz[0]+'"/><stop offset="1" stop-color="'+luz[1]+'"/></linearGradient></defs>'+lado+pinta('url(#'+id+')')+'</svg></div>';
}
function marca(k){
  const c=M[k].camadas, ecos=k==='refrao'?[1,2].map(()=>peca(c[1],k).replace('class="peca"','class="peca eco"').replace('data-p="til"','data-p="eco"')).join(''):'';
  return '<div class="marca" data-k="'+k+'"><div class="chao"></div><div class="onda"></div>'+ecos+c.map(x=>peca(x,k)).join('')+'</div>';
}
const sai='cubic-bezier(.23,1,.32,1)',cai='cubic-bezier(.55,0,.9,.45)',linear='linear';
function anima(el,q,o,lista){if(!el||!el.animate)return;const a=el.animate(q,Object.assign({fill:'backwards',easing:sai},o));(lista||anims).push(a);return a}
/* Monta o símbolo. Devolve quanto dura, em ms. */
function monta(m,k,lista){
  const p=n=>$('[data-p="'+n+'"]',m);
  if(k==='afinco'){
    anima(p('corpo'),[{transform:'translate(-46%,66%)',opacity:0},{opacity:1,offset:.35},{transform:'none',opacity:1}],{duration:460},lista);
    anima(p('estaca'),[{transform:'translateY(-120%)',opacity:0},{opacity:1,offset:.4},{transform:'none',opacity:1}],{duration:280,delay:330,easing:cai},lista);
    anima(m,[{transform:'none'},{transform:'translateY(3.5%)',offset:.25},{transform:'none'}],{duration:300,delay:610},lista);
    anima($('.onda',m),[{transform:'scale(.2)',opacity:0},{transform:'scale(.35)',opacity:.9,offset:.08},{transform:'scale(1.25)',opacity:0}],{duration:560,delay:610},lista);
    anima($('.chao',m),[{transform:'scale(.4)',opacity:0},{transform:'none',opacity:1}],{duration:260,delay:420},lista);
    return 760;
  }
  if(k==='vaivem'){
    const v=p('vem');v.style.transformOrigin='50% 71%';
    anima(v,[{transform:'rotate(-54deg)',opacity:0,easing:'ease-out'},{transform:'rotate(-54deg)',opacity:1,offset:.16,easing:'cubic-bezier(.5,0,.2,1)'},{transform:'rotate(9deg)',offset:.62,easing:'ease-in-out'},{transform:'rotate(-4deg)',offset:.82,easing:'ease-in-out'},{transform:'none'}],{duration:820},lista);
    anima(p('vai'),[{opacity:0},{opacity:0,offset:.3},{opacity:1}],{duration:460},lista);
    anima(p('meio'),[{opacity:0},{opacity:1}],{duration:220,delay:560},lista);
    anima($('.chao',m),[{opacity:0},{opacity:1}],{duration:300},lista);
    return 820;
  }
  anima(p('haste'),[{transform:'translateY(60%)',opacity:0},{transform:'none',opacity:1}],{duration:380},lista);
  const cai1={duration:520,delay:180};
  anima(p('til'),[{transform:'translate(-38%,20%)',opacity:0},{opacity:1,offset:.4},{transform:'none',opacity:1}],cai1,lista);
  m.querySelectorAll('.eco').forEach((e,i)=>anima(e,[{transform:'none',opacity:0},{transform:'translateY('+(12+i*13)+'%)',opacity:.55-i*.2,offset:.45},{transform:'none',opacity:0}],{duration:620,delay:320+i*50,easing:'ease-in-out'},lista));
  anima($('.chao',m),[{opacity:0},{opacity:1}],{duration:300},lista);
  return 880;
}

/* ---------- comparação ---------- */
const img=(k,s,alt,ex)=>'<img src="logos/'+k+'-'+s+'.svg" alt="'+(alt||'')+'" '+(ex||'')+'>';
$('#cartas').innerHTML=ORDEM.map(k=>'<button class="carta" data-k="'+k+'">'+img(k,'vertical',D[k].nome)+img(k,'vertical-uma-cor',D[k].nome)+'<span>'+D[k].ideia+'</span></button>').join('');
function detalhe(k){
  const d=D[k],n=d.nome,tiles='<span class="app"><i></i></span>';
  $('#detalhe').innerHTML='<div class="abre"><h3>'+d.titulo+'</h3><p>'+d.porque+'</p></div>'+
  '<div class="prova">'+
  '<figure class="quadro larga"><div>'+img(k,'horizontal',n+', logotipo horizontal','style="width:280px"')+'</div><figcaption>Horizontal. '+d.letra+'</figcaption></figure>'+
  '<figure class="quadro"><div>'+img(k,'vertical',n+', logotipo vertical','style="width:130px"')+'</div><figcaption>Vertical</figcaption></figure>'+
  '<figure class="quadro"><div>'+img(k,'simbolo','Símbolo '+n,'style="width:124px"')+'</div><figcaption>Símbolo</figcaption></figure>'+
  '<figure class="quadro larga"><div class="casa"><span class="app">'+img(k,'icone','')+n+'</span>'+tiles.repeat(7)+'</div><figcaption>Na tela do iPhone, em tamanho real (60 pontos)</figcaption></figure>'+
  '<figure class="quadro larga"><div>'+img(k,'icone','Ícone '+n+' ampliado','class="icone-g"')+'</div><figcaption>Ícone ampliado</figcaption></figure>'+
  '<figure class="quadro"><div><div class="mask">'+img(k,'icone-maskable','Ícone maskable')+'</div></div><figcaption>Maskable: o desenho cabe na área segura</figcaption></figure>'+
  '<figure class="quadro"><div>'+img(k,'icone-maskable','Ícone em corte redondo','class="redonda"')+'</div><figcaption>O mesmo, em corte redondo</figcaption></figure>'+
  '<figure class="quadro clara"><div>'+img(k,'horizontal-uma-cor',n+' em uma cor','style="width:150px"')+'</div><figcaption>Uma cor, fundo claro</figcaption></figure>'+
  '<figure class="quadro escura"><div>'+img(k,'simbolo-uma-cor',n+' em branco','class="inv" style="width:96px"')+'</div><figcaption>Uma cor, fundo escuro</figcaption></figure>'+
  '</div><div class="prosc"><div><h3>A favor</h3><p>'+d.bom+'</p></div><div><h3>Contra</h3><p>'+d.ruim+'</p></div></div>'+
  '<div class="achado"><h3>O nome já existe?</h3><p>'+d.achados.replace(/<a /g,'<a target="_blank" rel="noopener" ')+'</p><p class="nota">Busca na web em 26 de dezembro de 2026. Não significa que o nome esteja livre para registro.</p></div>';
}

/* ---------- tela do protótipo ---------- */
const tela=$('#tela');
const meio=(id,t,cls)=>'<button class="btn meio '+(cls||'')+'" data-meio="'+id+'"><span class="gira" aria-hidden="true"><b></b><b></b><b></b></span><span class="txt">'+t+'</span></button>';
function desenha(){
  const d=D[dir];
  tela.innerHTML='<div class="ceu" aria-hidden="true"><i></i><i></i><i></i></div><div class="rola"><div class="login">'+
  '<div class="barra"><span class="selo">Protótipo</span><button class="btn fechar">Fechar</button></div>'+
  '<div class="vaga"><div class="assina">'+marca(dir)+'<div class="palavra" role="img" aria-label="'+d.nome+'">'+M[dir].palavra+'</div></div></div>'+
  '<div class="painel"></div></div></div>';
  painel();
}
let email=false,ocupado='',aviso='',erroEmail='',valor='';
function painel(){
  const d=D[dir],p=$('.painel',tela);if(!p)return;
  let a='';
  if(aviso==='erro')a='<div class="aviso" role="alert"><strong>O acesso não foi concluído.</strong>Tente de novo ou escolha outro meio.</div>';
  if(aviso==='rede')a='<div class="aviso rede" role="alert"><strong>Sem conexão.</strong>O primeiro acesso precisa de internet. Se você já entrou neste aparelho, seus treinos abrem assim mesmo.</div>';
  if(aviso==='link')a='<div class="aviso rede" role="status"><strong>Aqui o app diria: “Confira seu e-mail”.</strong>No protótipo, nada foi enviado.</div>';
  p.innerHTML='<h3>'+d.frase+'</h3>'+(a||'<p class="sub">Entre para guardar seus treinos e medalhas.</p>')+
  (email?'<form class="campo" novalidate><label for="em">Seu e-mail</label><input id="em" type="email" inputmode="email" autocomplete="off" placeholder="nome@exemplo.com" value="'+valor.replace(/[&"<]/g,'')+'" aria-describedby="em-m" aria-invalid="'+!!erroEmail+'"><span class="msg" id="em-m" role="alert">'+erroEmail+'</span>'+meio('email','Receber link de acesso','principal').replace('<button','<button type="submit"')+'</form>'+meio('voltar','Usar outro meio','quieto')
   :meio('email','Continuar com e-mail','principal')+meio('apple','Continuar com Apple')+meio('google','Continuar com Google')+meio('passkey','Entrar com Face ID (passkey)','quieto'))+
  '<p class="legal">Ao entrar, você aceita os termos e a política de privacidade (textos a definir).</p>';
  if(ocupado)p.querySelectorAll('.meio').forEach(b=>{b.disabled=true;if(b.dataset.meio===ocupado){b.setAttribute('aria-busy','true');$('.txt',b).textContent='Entrando'}});
}
function depois(ms,f){const v=vez;pausas.push(setTimeout(()=>{if(v===vez)f()},ms))}
function limpa(){vez++;pausas.forEach(clearTimeout);pausas=[];anims.forEach(a=>a.cancel());anims=[]}
function fixa(e){ocupado=e==='carregando'?'email':'';aviso=e==='erro'?'erro':e==='rede'?'rede':'';email=false;erroEmail='';valor=''}

const altura=()=>{tela.classList.toggle('baixa',tela.clientHeight<640);tela.classList.toggle('justa',tela.clientHeight<800)};
function primeira(){
  limpa();fixa(estado);desenha();altura();tela.dataset.fase='abrindo';
  const as=$('.assina',tela),m=$('.marca',as),w=$('.palavra svg',as),p=$('.painel',tela),b=$('.barra',tela);
  if(calmo){
    anima(as,[{opacity:0},{opacity:1}],{duration:200,easing:linear});anima(p,[{opacity:0},{opacity:1}],{duration:200,delay:350,easing:linear});
    diz('Movimento reduzido: só transparência, 0,55 s.');depois(560,fim);return;
  }
  /* mesmo elemento: começa no centro da tela e vai para a vaga do login */
  const r=tela.getBoundingClientRect(),q=as.getBoundingClientRect(),dy=(r.top+r.height*.46)-(q.top+q.height/2),ini='translateY('+dy.toFixed(1)+'px) scale(1.28)';
  const t=monta(m,dir);
  anima(w,[{transform:'translateY(108%)'},{transform:'none'}],{duration:380,delay:t-180});
  const sobe=t+240;
  anima(as,[{transform:ini},{transform:'none'}],{duration:460,delay:sobe,easing:'cubic-bezier(.32,.72,0,1)'});
  anima(b,[{opacity:0},{opacity:1}],{duration:260,delay:sobe+160,easing:linear});
  anima(p,[{opacity:0,transform:'translateY(48px)'},{opacity:1,transform:'none'}],{duration:440,delay:sobe+70});
  diz('Primeira abertura: '+((sobe+510)/1000).toFixed(1).replace('.',',')+' s. Toque na tela para pular.');
  depois(sobe+510,fim);
}
function fim(){tela.dataset.fase='pronta'}
function diz(t){$('#tempo').textContent=t}
function hoje(texto){
  const h=document.createElement('div');h.className='hoje';h.innerHTML='<img src="hoje.webp" alt="Tela Hoje do app, com dados de exemplo"><button class="btn">Voltar ao login</button>';
  $('.btn',h).onclick=()=>{limpa();fixa(estado);desenha();altura();fim()};tela.append(h);tela.dataset.fase='hoje';if(texto)diz(texto);return h;
}
function volta(){
  limpa();fixa('normal');desenha();altura();$('.rola',tela).remove();
  const h=hoje('Quem já entrou: '+(calmo?'0,3':'0,45')+' s até a tela Hoje.'),c=document.createElement('div');c.className='cortina ceu';c.innerHTML='<i></i><i></i><i></i>'+marca(dir);tela.append(c);tela.dataset.fase='abrindo';
  if(!calmo){anima($('.marca',c),[{transform:'scale(.9)',opacity:0},{transform:'none',opacity:1}],{duration:200});anima($('.marca',c),[{transform:'none'},{transform:'scale(1.12)'}],{duration:180,delay:270,fill:'forwards'})}
  const a=anima(c,[{opacity:1},{opacity:0}],{duration:calmo?120:180,delay:calmo?180:270,easing:linear,fill:'forwards'});
  depois(calmo?300:450,()=>{c.remove();tela.dataset.fase='hoje'});
}
function tenta(id){
  if(id==='voltar'){email=false;erroEmail='';aviso='';painel();$('[data-meio=email]',tela).focus({preventScroll:true});return}
  if(id==='email'&&!email){email=true;aviso='';painel();$('#em',tela).focus({preventScroll:true});return}
  if(id==='email'){valor=$('#em',tela).value.trim();if(!/^\S+@\S+\.\S+$/.test(valor)){erroEmail=valor?'Confira o endereço: falta algo, como @ ou .com.':'Digite seu e-mail para receber o link.';painel();$('#em',tela).focus({preventScroll:true});return}}
  erroEmail='';aviso='';ocupado=id;painel();
  if(estado==='carregando')return;
  depois(1300,()=>{ocupado='';if(estado==='erro'||estado==='rede'){aviso=estado;painel();return}
    if(id==='email'){aviso='link';painel();return}
    const h=hoje('Entrada simulada. Nada foi enviado nem guardado.');anima(h,[{opacity:0,transform:calmo?'none':'scale(1.03)'},{opacity:1,transform:'none'}],{duration:calmo?160:320})});
}
tela.addEventListener('click',e=>{
  if(e.target.closest('.fechar')){cheia(false);return}
  if(tela.dataset.fase==='abrindo'){anims.forEach(a=>{try{a.finish()}catch(x){}});return}
  const b=e.target.closest('[data-meio]');if(b&&b.type!=='submit'||b&&!b.closest('form')){e.preventDefault();tenta(b.dataset.meio)}
});
tela.addEventListener('submit',e=>{e.preventDefault();if(!ocupado)tenta('email')});
let antes=null;
function cheia(v){
  tela.classList.toggle('cheia',v);document.documentElement.style.overflow=v?'hidden':'';
  ['.topo','#direcoes','#estudo','#pendencias','.controles'].forEach(s=>$(s).inert=v);
  if(v){document.body.append(tela);tela.setAttribute('role','dialog');tela.setAttribute('aria-modal','true');primeira();$('.fechar',tela).focus({preventScroll:true})}
  else{$('.aparelho').append(tela);tela.setAttribute('role','region');tela.removeAttribute('aria-modal');limpa();fixa(estado);desenha();altura();fim();$('#b-cheia').focus({preventScroll:true});$('#b-cheia').scrollIntoView({block:'center',behavior:'instant'})}
}
addEventListener('keydown',e=>{if(e.key==='Escape'&&tela.classList.contains('cheia'))cheia(false)});
addEventListener('resize',altura);

/* ---------- controles ---------- */
const seg=(id,ops,f)=>{const c=$(id);c.innerHTML=ops.map(o=>'<button data-v="'+o[0]+'">'+o[1]+'</button>').join('');c.onclick=e=>{const b=e.target.closest('button');if(b)f(b.dataset.v)}};
const marcaSeg=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
seg('#c-dir',ORDEM.map(k=>[k,D[k].nome]),k=>{escolhe(k);primeira()});
seg('#c-estado',[['normal','Normal'],['carregando','Carregando'],['erro','Erro'],['rede','Sem conexão']],v=>{estado=v;marcaSeg('#c-estado',v);limpa();fixa(v);desenha();altura();fim();diz('')});
function escolhe(k){
  dir=k;document.body.dataset.dir=k;marcaSeg('#c-dir',k);
  $('#cartas').querySelectorAll('.carta').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));detalhe(k);
}
$('#cartas').onclick=e=>{const b=e.target.closest('.carta');if(b){escolhe(b.dataset.k);limpa();fixa(estado);desenha();altura();fim()}};
$('#b-primeira').onclick=primeira;$('#b-volta').onclick=volta;$('#b-cheia').onclick=()=>cheia(true);
function calma(v){calmo=v;$('#b-calmo').checked=v;document.documentElement.classList.toggle('calmo',v)}
$('#b-calmo').onchange=e=>calma(e.target.checked);media.addEventListener('change',e=>calma(e.matches));

calma(media.matches);marcaSeg('#c-estado',estado);escolhe(dir);fixa(estado);desenha();altura();fim();
$('#arte').innerHTML=marca('afinco');const topo=[];if(!calmo)monta($('#arte .marca'),'afinco',topo);
/* a abertura toca uma vez, quando o protótipo entra na tela */
if('IntersectionObserver'in window){const o=new IntersectionObserver(es=>{if(es[0].isIntersecting){o.disconnect();if(tela.dataset.fase==='pronta'&&!ocupado&&!email&&estado==='normal')primeira()}},{threshold:.45});o.observe($('.aparelho'))}
