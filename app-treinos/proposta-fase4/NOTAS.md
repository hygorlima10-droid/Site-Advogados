# Arte 3D: barra, anilhas e medalhas

## Técnica
- **Barra e anilhas**: modelo no Blender 5.3 (`bpy`) e traçado de caminhos no Cycles, com fundo transparente. A pose é fixa, então a foto pronta dá o melhor realismo e custo zero no celular. São 7 fotos (`s0` a `s6`) e peças soltas (`p0`-`p5`, `b0` manga, `c0` presilha) só para a animação. Ao assentar, a foto final, com as sombras entre as peças, entra em transição.
- **Medalhas**: `medal3d.js`, WebGL2 próprio, sem biblioteca. Traça o raio contra a peça (faces com relevo e borda serrilhada); luz de estúdio analítica, metal escovado, esmalte sobre guilhochê, oclusão. O relevo nasce dos emblemas de `art.js`. Um contexto WebGL para o app todo.
- **Grade, "próxima" e lista da comemoração**: imagens prontas do mesmo shader, sem usar WebGL. Também são o plano B se não houver WebGL2 (giro de cartão em CSS).

## Tamanhos
- `img/bar`: ~510 KB no total; cada tela baixa uma foto (40-71 KB) e, se animar, `s0` + peças (até ~90 KB).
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
