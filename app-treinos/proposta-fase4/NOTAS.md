# Arte 3D: barra, anilhas e medalhas

## Técnica
- **Barra e anilhas**: modelo no Blender 5.3 (`bpy`) e traçado de caminhos no Cycles, com fundo transparente. A pose é fixa, então a foto pronta dá o melhor realismo e custo zero no celular. São 7 fotos (`s0` a `s6`) e atlas para a animação (`kb` barra, `k0`-`k5` anilhas, `c1`-`c6` presilha).
- **Medalhas**: `medal3d.js`, WebGL2 próprio, sem biblioteca. Traça o raio contra a peça (faces com relevo e borda serrilhada); luz de estúdio analítica, metal escovado, esmalte sobre guilhochê, oclusão. O relevo nasce dos emblemas de `art.js`. Um contexto WebGL para o app todo.
- **Grade, "próxima" e lista da comemoração**: imagens prontas do mesmo shader, sem usar WebGL. Também são o plano B se não houver WebGL2 (giro de cartão em CSS).

## Tamanhos
- `img/bar`: ~900 KB no total; cada tela baixa uma foto (40-71 KB) e, se animar, `kb` + um `k*` por anilha + `c*` (75 KB com 1 anilha, ~270 KB com 6), uma vez só.
- `img/med`: ~350 KB no total (18 imagens, ~20 KB cada; só as exibidas).
- `medal3d.js`: 22 KB (9 KB em gzip). `art.js` caiu de 18,5 para 13,4 KB.

## Como integrar
Copiar de `arte3d/app/`: `art.js`, `medal3d.js` (novo), `motion.js`, `app.css`, `index.html` (uma linha de script a mais) e a pasta `img/`. `views.js` e `app.js` não mudaram. Os caminhos `img/...` são relativos: publicar a pasta junto com o artifact.
Mudou na API: `loadBar(el, onlyLast)` recebe a `div.bar-svg`; `Art` ganhou `emblem` e `wake`; `Motion.sweep` saiu (o reflexo agora vem da luz).
Comportamento: a medalha repousa levemente inclinada, para mostrar a espessura; a bloqueada não gira, como antes.

## Testado (Chromium, WebGL por software)
Roteiro antigo das medalhas (`oficial/medalhas.js`) apontado para esta cópia: 0 falhas. Também: sem WebGL, com movimento reduzido, arrasto com inércia parando de frente, carga das anilhas.

## Não verificado
- Safari/iPhone real: velocidade do giro e aparência. Há redução automática de resolução se o quadro passar de 24 ms.
- Carregamento das imagens `img/...` no artifact publicado (CSP).
- Preparar o relevo de uma medalha nova ocupa a tela uma vez por instantes (medida no relatório); no iPhone não foi medido.

## Refazer
`venv/bin/python src/barra.py out/bar 1200 128 S1,...,C0`; `node src/medalhas.js tudo`; `venv/bin/python src/empacotar.py`; `node src/amostra.js`.

## Revisão 2 (retorno do teste no iPhone)
**Medalha girando**: o giro usava 2x com 1 amostra; parada, 3x com 4. Agora é o mesmo desenho nos dois casos (diferença medida entre quadro do giro e quadro parado no mesmo ângulo: 0). Para caber no quadro: estúdio de luz e grão viram textura; passos conforme o ângulo; 4 amostras só em relevo e contorno; metal só calculado onde há metal; recorte ao retângulo da medalha. Comparação em `medalha_giro_antes_parada_agora.png` (colunas: girando antes, parada antes, agora).
Custo por quadro no mesmo renderizador (ms, software, 983 px): antes girando ~150-220 (a 655 px), antes parada ~940-1260, agora ~400-570 frente/verso e 37 de lado. Só cai de 3x (até 2x) se a média passar de 42 ms por quadro. A inércia agora segue o relógio, não a contagem de quadros.
**Sombras das anilhas**: `loadBar` desenha num canvas. Cada peça leva a própria sombra no chão, que se transforma na sombra encostada; a cor da vizinha muda com a proximidade. Troca pela foto final: diferença média < 1 em 255. Tiras: `filme_carga_completa.png`, `filme_anilha_nova.png` (último quadro = foto).
**Arquivos trocados**: `art.js`, `medal3d.js`, `motion.js`, `img/bar/` (apagar `b0`, `c0`, `p0`-`p5`). **app.css**, única mudança desta revisão: as regras `.bar-svg img,.bar-rig,.bar-body{...}` e `.bar-body img{...}` viraram `.bar-svg img,.bar-rig{position:absolute;inset:0;display:block;width:100%;height:100%}`.
Refazer: `barra.py out/bar2 1200 128 F0..F6,G0..G5,K1..K6,B0,P0..P5,O1..O6,V1..V6,C1..C6`, depois `empacotar_barra.py`; conferir com `custo.js`, `dif.py`, `filme.js`, `filme.py`, `igual.js`.
Não verificado: velocidade no iPhone.
