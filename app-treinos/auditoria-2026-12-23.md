# Auditoria do Anilha Treinos

23/12/2026. Versão no ar, `app-treinos/app/`. Nada foi editado, publicado ou commitado.

**Como foi feito.** Abri o app de verdade no Chromium, com os dados de exemplo e um banco simulado, em 393x852, 393x741 e 320x568, com as fontes Barlow reais. **Limite:** não há Safari neste ambiente. Tudo o que depende do iPhone (fluidez, giro da medalha, transições) precisa de conferência no aparelho. As capturas citadas estão nesta pasta; as individuais, em `shots/`.

Em cada achado: **impacto** e **esforço** (P = poucas linhas; M = algumas horas; G = mexe em estrutura).

## Veredito

A base é boa: a identidade é própria, a ação principal é sempre clara e a tela de treino funciona. O que mais separa o app de um produto vendável hoje:

1. Há um número errado (kg movidos em três exercícios).
2. As instruções mais importantes estão no menor texto da tela.
3. O fim do exercício atropela três eventos em meio segundo.
4. Entrar e sair do treino é um corte seco, embora o resto do app seja animado.
5. Abrir Medalhas trava o aparelho por um instante.

---

## FASE 1: design, texto e uso

### Correções (são erros, não gosto)

**1.1 "kg movidos" conta em dobro exercícios de um halter só. Impacto alto, esforço P.**
- Evidência: uma série de Agachamento goblet, 18 kg × 10, soma 360 kg; o certo é 180. O mesmo ocorre em Tríceps francês com halter e vale para Elevação pélvica com halter. Causa: `views.js:215` dobra todo exercício de halter que não seja unilateral. Na `folha-5`, "1.044 kg movidos" deveria ser 522.
- O campo também diz "kg por halter" num exercício de um halter.
- Proposta: marcar esses três exercícios como "um halter" em `exercises.js`; não dobrar; rótulo **hoje** "kg por halter", **proposto** "kg do halter". O total é só exibido, não é salvo: nenhum dado antigo muda.

**1.2 O cardio é gravado como feito sem a pessoa informar. Impacto alto, esforço P.**
- Evidência: "Como foi o treino?" já abre com 15 minutos preenchidos (`app.js:289`; `folha-5`). Quem só toca em Salvar registra cardio que talvez não fez.
- Proposta: **hoje** "Minutos de cardio feitos [15]"; **proposto** pergunta "Fez o cardio?" com "Não" e "Sim, 15 min", sem resposta marcada, e um campo para outro valor.

**1.3 "Salvar como incompleto" não salva. Impacto médio, esforço P.**
- Evidência: o botão da folha "Encerrar antes do fim?" leva a outra tela, que repete o aviso e pede "Salvar treino" (`app.js:371`; `folha-5`). Quem fechar o app ali acha que salvou.
- Proposta: **hoje** "Salvar como incompleto", **proposto** "Encerrar treino". Na tela seguinte, trocar o aviso por "Você fez 3 de 19 séries. Menos da metade não conta para a meta da semana."

**1.4 A medalha "Ciclo completo" chega antes de o ciclo acabar. Impacto médio, esforço P.**
- Evidência: conquistada enquanto a tela Hoje diz "Ciclo 1, semana 6 de 6" (`folha-2`, `folha-6`). A regra conta seis semanas com treino, e o primeiro treino da sexta já basta.
- Proposta: manter a regra, para não mexer em medalhas já ganhas, e mudar o nome. **Hoje** "Ciclo completo", **proposto** "6 semanas de ficha", com o texto "Seis semanas treinando com a mesma ficha." O nome no verso é desenhado na hora; as imagens da grade não levam nome.

### Hierarquia

**1.5 Treino: o texto que orienta a série é o menos visível. Impacto alto, esforço M.**
- Evidência (`folha-3`): a linha "Exercício 1 de 8. Quadríceps · Halteres. 8–12 reps. Pare quando ainda conseguir fazer mais 2." junta cinco informações em 14 px, e a decisiva é a última. "Exercício 1 de 8" repete a barra do topo. "Mesma carga, uma repetição a mais" fica solta acima do título da série. "Meta: 18 kg × 10" repete os números grandes logo abaixo.
- Proposta:

```
Agachamento goblet                         34 px
Quadríceps, halter                         14 px
Pare quando ainda der para fazer mais 2.   16 px, peso 600

[cartão]
Série 1 de 3                   Meta 8 a 12
 18 kg do halter        10 repetições
Uma repetição a mais que da última vez (18 kg × 9)
[Concluir série]
```
- "Última vez" sobe para dentro do cartão, porque é a comparação que interessa na hora. O painel do rodapé some. A frase deve acompanhar o conselho do motor (subir, manter ou baixar carga).
- Com o texto junto, "Senti dor" e "Como fazer" passam a caber sem rolar na primeira série (hoje o último par fica cortado em 393x741).

**1.6 Prévia da ficha: o botão "Usar esta ficha" está quatro telas abaixo. Impacto alto, esforço P/M.**
- Evidência: o botão começa em 3.164 px numa tela de 741 px. São 526 palavras, e "Pare quando ainda conseguir fazer mais…" aparece 24 vezes (`folha-2`).
- Proposta: botão fixo no rodapé; o Treino A aberto e os outros fechados; cada exercício em uma linha, como já é na aba Ficha ("3 × 8–12"); a regra de parada uma vez só, no alto: "Em quase todas as séries, pare quando ainda der para fazer mais 2." O gráfico por músculo fica fechado.
- A lista "Ver os exercícios", em Hoje, deve usar a mesma linha curta.

**1.7 O fim do treino é anticlimático. Impacto médio, esforço M.**
- Evidência: "Treino salvo" é uma folha com um "Fechar" pequeno no canto, sem ação principal (`folha-5`). O recorde aparece numa linha comum, sem dizer o que superou. Para um app que quer ser recompensador, é o momento mais fraco.
- Proposta: título "Treino A concluído"; os três números; recorde como "Agachamento goblet: 18 kg × 10, antes 18 kg × 9"; botão âmbar "Concluir" embaixo. A medalha, se houver, vem depois, uma vez só, como hoje.

### Texto

| # | Onde | Hoje | Proposto | Impacto |
|---|---|---|---|---|
| 1.8 | Pergunta de esforço | "Como foi?" / "Quando parou, quantas repetições a mais conseguiria fazer? Responda pela média das séries." | Título: "Daria para fazer quantas a mais?" Abaixo: "Agachamento goblet, na média das 3 séries." No conjugado, a pergunta aparece uma vez, e não por exercício | alto |
| 1.9 | Respostas | "0 nenhuma", "1 muito difícil", "2 difícil", "3 moderado", "4+ fácil" | "0 no limite" e o resto igual. Hoje a primeira é quantidade e as outras são dificuldade. Texto de 12 para 14 px (11 px em telas pequenas); "muito difícil" já quebra em duas linhas, então há espaço | médio |
| 1.10 | Exercício concluído | "Dava para fazer mais 2. Mudar" | "Esforço: dava mais 2" com "Mudar" à direita | médio |
| 1.11 | Histórico do treino | "dava mais 2" repetido em cada série; "dava mais 4+" | Uma vez, junto ao nome do exercício; "dava mais 4 ou mais". Só separar por série em treinos antigos com respostas diferentes | médio |
| 1.12 | Aviso da ficha | "No tempo escolhido, ficam abaixo da faixa: peito, costas, quadríceps… Aumentar os minutos ou os dias resolve." | "Com 3 dias de 50 min, estes músculos recebem menos séries que o ideal para o seu nível: glúteos e ombro lateral. Para mudar, aumente os dias ou os minutos." Com 5 ou mais músculos: "Com 3 dias de 50 min, a ficha mantém o básico. Para evoluir mais rápido, use 4 dias de 60 min." | alto |
| 1.13 | Hoje, conta nova | "0 semanas seguidas" | Não mostrar até haver 1 | médio |
| 1.14 | Hoje, em andamento | "O treino só termina quando você tocar em Encerrar." | "Ele continua aberto até você encerrar." O botão citado é uma bandeira sem texto | médio |
| 1.15 | Encerramento | "Encerrar", "Finalizar treino", "Salvar treino" | "Encerrar treino" em todo lugar; "Salvar treino" só na tela final | médio |
| 1.16 | Hoje | "adaptação, parando uma repetição antes do normal" | "semana de adaptação: pare uma repetição antes" | baixo |
| 1.17 | Descanso | "−15", "+15" | "−15 s", "+15 s" | baixo |
| 1.18 | Evolução | "1RM estimado 24 kg" | "Máximo estimado para 1 repetição: 24 kg", só ao abrir o exercício | baixo |
| 1.19 | Ficha | "Treino A: Corpo inteiro A" | "Treino A" e abaixo "Corpo inteiro" | baixo |
| 1.20 | Triagem com alerta | "O gerador fica bloqueado até…" | "Você só poderá montar a ficha depois de confirmar que um médico liberou." | médio |

Sobre 1.12: rodei o gerador com 15 combinações. Em 11 há aviso, e em 6 ele cita 7 ou 8 músculos. O perfil "18 meses a 3 anos, 3 dias, 50 min", com o padrão de tempo do próprio app, recebe a lista com **oito**. A primeira impressão da ficha vira "está quase tudo errado".

### Uso e aparência

**1.21 Triagem: "Continuar" fica apagado sem dizer o que falta. Impacto médio, esforço P.** Marcada a idade, o aviso some e nada explica que há perguntas sem resposta. Proposta: linha acima do botão, "Faltam 3 respostas", atualizada a cada toque.

**1.22 Contraste baixo sobre a mancha verde do fundo. Impacto médio, esforço P.** Medi 300 trechos nas cinco abas: 18 ficam abaixo de 4,5:1, o mínimo recomendado. Piores: "Apagar todos os meus dados" (3,47) e datas do histórico (3,85). Testei uma cópia com três ajustes: texto secundário de .82 para .88, mancha verde de .45 para .30 e `--bad` para `#FFC9CB`. Caiu para 2 trechos, ambos o botão de apagar, com 4,2. Nele, um fundo sólido resolve. A identidade não muda.

**1.23 Escala tipográfica com degraus demais. Impacto baixo/médio, esforço M.** O CSS usa 17 tamanhos, com vizinhos quase iguais (18, 19, 20, 21, 22 e 24; 11, 12 e 12,5). Proposta: Barlow em 13, 14 e 16; Barlow Condensed em 19, 24, 34 e 44, mais o relógio do descanso. Junto com 1.5, sobe o que é instrução para 16 e deixa 14 só para apoio.

**1.24 Grade de medalhas desalinhada. Impacto baixo, esforço P.** "Primeira evolução" ocupa duas linhas e sobe a moeda (`folha-6`). Proposta: alinhar os itens pelo topo.

**1.25 Em 320x568, "Começar treino" fica parte sob o menu. Impacto baixo, esforço P.** O botão vai de 468 a 526 px e o menu começa em 496. Em 375 e 393 está livre. Proposta: reduzir a altura da barra em telas com menos de 620 px de altura.

**1.26 Gráfico sem acesso por teclado ou leitor de tela. Impacto baixo, esforço P.** Os pontos são `<g data-act>` sem foco (`views.js`, `lineChart`). A tabela já serve de alternativa, então basta declará-la como tal.

**1.27 Cor sem legenda. Impacto baixo, esforço P.** Em Ficha, a barra laranja quer dizer "abaixo", mas só a faixa verde é explicada. Em Evolução a mesma situação fica branca. Usar a mesma regra e dizer: "Laranja: abaixo da meta."

### Está bom, não mexer

- Barra e anilhas em Hoje, medalhas, paleta, vidro fosco e o par Barlow / Barlow Condensed.
- Âmbar reservado à ação principal.
- Números grandes com − e +, e o botão "Concluir série" quase no mesmo lugar entre as séries.
- Tela de descanso: um relógio, o que vem a seguir e ajustes simples.
- Ícones do topo com 44 px e nome acessível; lista sob demanda.
- Aviso de dor com SAMU; "Desfazer" ao remover ou apagar; textos de falha de conexão.
- O anel âmbar visto em "Fechar" em algumas capturas é efeito do meu script. Com toque real ele não aparece.

---

## FASE 2: transições e efeitos

### O que existe e funciona

Deslize entre abas, folhas de baixo, queda da medalha, anilhas entrando, números, relógio crescendo até a tela cheia. Durações e curvas coerentes. "Reduzir movimento" respeitado: no teste, as novas transições também não rodaram.

### Problemas

**2.1 Fim do exercício: três eventos em meio segundo. Impacto alto, esforço M.**
- Medido, desde o toque: 53 ms, já aparece o próximo exercício e o aviso "Agachamento goblet concluído"; 507 ms, o aviso é apagado e sobe a pergunta sobre o exercício **anterior**. O aviso dura 454 ms, cobre os ícones do topo e não dá tempo de ler (`folha-4`).
- Proposta: manter o exercício concluído na tela, com a série entrando e o traço do topo fechando. Aos 450 ms sobe a pergunta. Depois da resposta, a folha desce e o próximo exercício entra. O aviso deixa de existir. Continua uma pergunta por exercício.
- Cuidado: gravar o avanço já no toque, como hoje, e adiar só a troca visual. Assim, fechar o app no meio não perde nada.

**2.2 Começar, continuar e sair do treino são cortes secos. Impacto alto, esforço M.** É a mudança de lugar mais importante do app e a única sem ligação visual. O mesmo vale para os passos da triagem e a prévia.
- Proposta: View Transitions. Entrar avança (24 px, 240 ms); voltar faz o inverso.

**2.3 Medalha: abre com efeito, fecha sumindo. Impacto médio, esforço M.** Detalhe e comemoração são removidos na hora (`app.js:185`).
- Proposta: a moeda tocada cresce da grade até o centro e, ao fechar, volta ao lugar. A comemoração sai em 200 ms, sem mexer na entrada.

**2.4 Avisos aparecem e somem sem transição. Impacto baixo, esforço P.** Entrar em 200 ms e sair em 150 ms, só com opacidade e 8 px. O `@starting-style` das folhas já mostra o caminho.

**2.5 O anel do descanso anda aos trancos. Impacto baixo, esforço P.** O valor muda uma vez por segundo, mas a transição dura 250 ms (`app.css:144` e `286`). Usar 1 s linear dá movimento contínuo.

### Como usar View Transitions aqui

Fiz um protótipo numa cópia (`vt/app`, quadros em `folha-7`). Resultados no Chromium: entrar, sair e abrir medalha animam; sem suporte e com movimento reduzido, a troca é imediata e nada quebra; nenhum erro.

```js
function swap(kind, change) {
  if (!document.startViewTransition || Motion.reduced()) { change(); return; }
  if (moving) moving.skipTransition();
  document.documentElement.dataset.vt = kind;      // forward, back ou medal
  const t = moving = document.startViewTransition(change);
  const end = () => { if (moving === t) { moving = null; delete document.documentElement.dataset.vt; } };
  t.finished.then(end, end); t.ready.catch(() => {});
}
```

Cuidados:
- **Safari:** a API existe a partir do iOS 18. Usar `data-vt` em vez dos "tipos" da API (18.2) amplia o alcance. Conferir no iPhone, pois o app roda dentro do Claude.
- **A troca não é síncrona:** o que lê a tela nova (rolagem, foco, `Motion.nextExercise`) precisa ficar dentro de `change`.
- **Toques durante a animação podem se perder.** Por isso, nunca em "Concluir série", − / +, abas ou descanso, e no máximo 240 a 320 ms.
- **Conflito achado no protótipo:** o giro de entrada da medalha compete com o crescimento, e a moeda aparece de costas no meio do caminho. Retirar o `scale` e o `opacity` de `Motion.detail` e só girar depois de `finished`.
- **Abas:** manter o deslize nativo, que já é interativo. Não trocar.
- **Não usar** na comemoração, no descanso nem nas folhas, que já têm animação própria.

---

## FASE 3: desempenho

Medido no Chromium, com CPU normal e 4x mais lenta. São números de comparação, não de iPhone. O banco simulado responde na hora, então a espera real da rede **não** está incluída.

| Medida | Resultado |
|---|---|
| Código | 10 arquivos, 298 KB; cerca de 96 KB se comprimido |
| Imagens na abertura | 16 arquivos, 429 KB: 271 da barra, 157 de medalhas |
| Fontes | 4 arquivos, 90 KB (cópia local; os do Google podem ser menores) |
| Primeira tela, 15 treinos | 63 ms; 175 ms com CPU 4x mais lenta |
| Primeira tela, 400 treinos | 100 ms; 293 ms |
| Redesenhar Hoje, 400 treinos | 6,5 ms; 33 ms, mais tarefa de até 100 ms para as outras abas |
| Concluir série | 5 a 31 ms; 26 a 76 ms |
| Leitura na abertura | 4 documentos e até 1.000 treinos |
| 4 séries, com descansos pulados e esforço | 11 gravações, 21 KB locais |
| Relevo da medalha, só JavaScript | cerca de 360 ms; cerca de 1,6 s |

O desenho da medalha levou mais 2 s, mas aqui a placa de vídeo é emulada: **esse número não vale para o iPhone**.

**3.1 Abrir Medalhas congela a tela. Impacto alto, esforço M.** O relevo da frente e do verso é calculado de uma vez na linha principal (`medal3d.js`, `frontMaps` e `backMaps`), justo quando a aba termina de entrar.
- Proposta, em ordem: calcular só a frente ao abrir e o verso logo depois, em momento ocioso; preparar a medalha em destaque alguns segundos depois da abertura, fora do treino; se ainda travar no iPhone, levar a conta para um Worker. A imagem pronta já cobre a espera, então nada pisca.

**3.2 As cinco abas são montadas antes de aparecer a primeira. Impacto médio, esforço P.** Testei uma cópia que monta só a aba atual e deixa as outras para 1,5 s depois. Com CPU 4x mais lenta, mediana de 7 aberturas: primeira tela de 185 para **116 ms**, bloqueio de 473 para **372 ms**, e 157 KB de medalhas saem da abertura. Cuidado: montar as demais já no primeiro toque, para o deslize não mostrar aba vazia.

**3.3 Cada mudança em uma aba refaz as outras quatro. Impacto médio, cresce com o histórico; esforço P.** `app.js:122`. Tocar num ponto do gráfico refaz até a medalha 3D. Proposta: marcar as outras como desatualizadas e refazê-las no próximo toque ou em momento ocioso; mudanças só visuais (`point`, `more`, `pick`, `edit-w`) não as invalidam.

**3.4 A primeira tela espera a conta inteira. Impacto provável alto na academia, esforço G. Dedução, não medida.** `Store.load` lê tudo antes de desenhar, com limite de até 15 s, embora o aparelho já guarde uma cópia. Mostrar a cópia primeiro ajudaria com sinal ruim, mas mexe na regra "falha de leitura nunca é falta de dados". Medir antes no iPhone. Se passar de 1,5 s, abrir pela cópia só para leitura e liberar "Começar" quando a conta confirmar.

**3.5 Fontes de um servidor externo. Impacto baixo/médio, esforço P. Dedução.** O CSS do Google segura a primeira pintura, e a gravação da medalha depende da fonte (`art.js:10` já contorna isso). Incluir os arquivos no próprio app, com `preload`, se o artefato aceitar esse tipo.

**Não vale mexer:** o relógio a cada 250 ms; o motor de cálculo (o mais caro, `medalStatus`, leva 2,3 ms com 400 treinos); uma gravação por série; as imagens da barra. Os toques fora de Medalhas acordam a verificação da medalha por 1,5 s (91 quadros), mas sem custo mensurável.

**Regras da skill que não se aplicam:** componentes de servidor, `memo`, hidratação, SWR, divisão de pacotes e importações dinâmicas do Next. **Já cumpridas:** leituras em paralelo, eventos passivos, cálculo de medalhas guardado, gravações com fila, chaves de armazenamento com versão.

---

## Ordem de prioridade

**Lote 1, correções e texto (baixo risco):** 1.1, 1.2, 1.3, 1.4, 1.8 a 1.20, 1.21, 1.24.
**Lote 2, tela de treino e prévia:** 1.5, 1.6, 2.1, 1.22, 1.23. É o lote que mais muda o uso diário.
**Lote 3, desempenho:** 3.1, 3.2, 3.3, com conferência no iPhone.
**Lote 4, movimento:** 2.2, 2.3, 1.7, 2.4, 2.5. Depois do lote 3, para a animação não disputar com o travamento.
**Lote 5, se os testes no aparelho pedirem:** 3.4, 3.5, 1.25, 1.26, 1.27.

Para o dono decidir: o desenho novo da tela de treino (1.5), a ordem do fim do exercício (2.1) e o novo nome da medalha (1.4).
