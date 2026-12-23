# Cardio no Anilha: parecer

Proposta aguardando aprovação do dono do app. Nada foi implementado.
Base: versão de teste do app e as referências no fim. Marcação: **[E]** é evidência; **[P]** é decisão de produto.

## a) É viável e vale a pena?

Sim. A crítica do dono está certa: hoje o app pergunta do cardio, guarda e nunca usa. Ainda diz "o cardio conta a favor", e não conta. Ou a pergunta ganha função, ou sai. Recomendo dar função: **uma meta semanal de minutos, opcional, que o app calcula e acompanha.**

Onde discordo:

1. **"Massa pede cardio mais leve" é meia verdade.** Em doses moderadas, o cardio não prejudica o tamanho do músculo nem a força máxima [E1]. Há sinal de efeito pequeno nas fibras, mais visível com corrida [E2]. Por isso massa tem meta menor que gordura e ritmo moderado, mas não abaixo do mínimo de saúde. O app não deve dizer que cardio "queima músculo".
2. **"Perda de gordura = muito cardio" também precisa de cuidado.** Cardio ajuda na proporção do tempo [E3], mas a alimentação pesa muito. O app não promete quilos nem mostra calorias.
3. **Minha correção à análise inicial:** não criar mais um cartão na tela Hoje. O cardio entra dentro do painel da semana, ao lado da barra. Um painel, dois cuidados.

## b) A regra da meta

Unidade: **minutos moderados por semana**. Um minuto forte vale dois [E4]. O esforço é medido pelo fôlego: moderado, dá para conversar; forte, só saem palavras soltas. Musculação não entra na conta.

### Meta final por objetivo

| Situação | Meta final | Por quê |
|---|---|---|
| Gordura (secundário vazio, saúde ou resistência) | **200 min** | A partir de 150 min há redução relevante de cintura e gordura [E3]; 200 fica no meio da faixa de 150 a 250 [E5]. O número exato é [P] |
| Gordura + massa ou força; ou massa/força + gordura; ou "estou em dieta" com outro objetivo principal | **180 min** | Meio-termo [P] |
| Massa, força, resistência, manutenção, saúde | **150 min** | Mínimo de saúde para adultos [E4] |
| Liberação médica após alerta na triagem, qualquer objetivo | **150 min no máximo** | Cautela [P] |

- O objetivo principal manda. O secundário só muda a meta quando um dos dois é gordura. A primeira linha que servir vale; a da liberação médica vence todas.
- **Muita musculação** (dias × minutos a partir de 300 por semana, ou intensidade intensa): teto de 180 min e subida mais lenta [P].
- Tudo isso é meta final. Ninguém começa nela.

### Ponto de partida e subida [P]

| Já faz por semana | Primeira meta |
|---|---|
| Nada | 40 min (2 × 20) |
| Até 1 hora | 60 min (2 × 30) |
| De 1 a 2 horas | 90 min (3 × 30) |
| Mais de 2 horas | 150 min (5 × 30) |

- Quem recebeu liberação médica começa sempre em 40.
- **Cumpriu:** +15 min na semana seguinte, até a meta final. Com muita musculação ou liberação médica, +10.
- **Fez metade ou mais:** a meta repete.
- **Fez menos da metade:** repete na primeira vez; na segunda seguida, desce 15 (mínimo de 40). Sem aviso de falha.
- **Primeira semana incompleta** (ligou no meio dela): só conta a favor.
- **Semana leve na musculação:** a meta não sobe.
- Começar baixo e subir aos poucos é recomendação geral; os passos de 10 e 15 são nossos.
- Do zero até 150 min são cerca de 8 semanas cumpridas; até 200, cerca de 11.

### Divisão na semana e dia de perna

- Vezes = meta ÷ 30, arredondado para cima, entre 2 e 5. O tempo de cada vez é arredondado para múltiplo de 5. Exemplos: 150 = 5 × 30; 200 = 5 × 40.
- A sugestão do dia nunca passa do que falta na semana, com mínimo de 10 min.
- Ordem: **musculação primeiro**. Isso favorece a força das pernas; para massa a ordem não mostrou diferença [E6]. Outro dia também serve. Para força explosiva, separar é melhor [E1].
- **Dia de perna** (metade ou mais das séries em pernas): "Hoje é dia de perna. Prefira bicicleta ou caminhada, depois do treino." É cautela [P]. Em ficha de corpo inteiro o aviso não aparece, senão apareceria sempre.
- O app **sugere só ritmo moderado**. Forte pode ser registrado e vale dobro, mas não é prescrito: isso exigiria mais triagem.

### Triagem

- Bloqueada, vencida ou ficha a refazer: as mesmas travas da musculação valem para o cardio.
- Com liberação médica: a opção "Forte" não aparece, e o app diz "Respeite o limite que seu médico indicou".
- No cronômetro, o link "Senti algo estranho" abre o aviso que já existe: dor no peito, desmaio ou falta de ar fora do normal, parar e ligar 192.

## c) Conquistas

Resposta ao dono: sim, haverá conquista própria, e uma que só sai com as duas coisas.

- **A volta na pista:** o cardio enche uma pista de corrida, como o treino enche a barra. Meta cumprida = volta fechada, com animação curta.
- **4 medalhas novas:**
  - *Primeiro cardio*: 10 min ou mais.
  - *Primeira volta*: primeira meta semanal cumprida.
  - *Semana completa*: meta de musculação e de cardio na mesma semana.
  - *1.000 minutos*: tempo real somado, sem o dobro.
- As 9 medalhas atuais, a barra e a sequência **não mudam**. Faltar ao cardio não tira nada.
- Não fazer medalha por minutos num só dia nem por dias seguidos: incentiva excesso.

## d) Telas (desenho em `plano-cardio-telas.jpg`)

**1. Questionário, "Sua rotina".** Sai a lista "Cardio depois do treino". Entram:
- "Quer uma meta de cardio?" / "Caminhada rápida, bicicleta, corrida ou escada. O app calcula o tempo pelo seu objetivo." / `Quero` `Só musculação`. Nada vem marcado.
- Só se quiser: "Quanto cardio você já faz por semana?" / `Nada` `Até 1 hora` `De 1 a 2 horas` `Mais de 2 horas`
- Os dias viram `2 3 4 5 6` numa linha, para a tela não crescer.

**2. Prévia da ficha e aba Ficha.** Sai o "+ 15 de cardio" de todo lugar. Entra um painel depois dos treinos:
- "Cardio da semana" / "90 min: 3 vezes de 30, em ritmo de conversa. Depois da musculação ou em outro dia."
- Dobra "Por que essa meta?": "Para ganhar massa, 150 min por semana cuidam do coração sem atrapalhar o músculo. Você começa em 90 e sobe 15 a cada semana cumprida." Para gordura: "Para perder gordura, mais tempo ajuda, junto com a alimentação. Você vai de 90 até 200 min, aos poucos."

**3. Hoje.** Dentro do painel da semana, sob a barra: pista pequena, "**30** de 90 min / de cardio", botão `Fazer cardio`. O amarelo continua só no treino.
- Meta cumprida: "Volta fechada. **95** de 90 min", botão `Registrar mais`.
- Cardio desligado: a linha não existe.
- Cronômetro aberto: "Cardio em andamento" e `Continuar`. O treino só começa depois de encerrar o cardio, e vice-versa.

**4. Fazer cardio (folha).** "Sugestão de hoje: 30 min em ritmo de conversa, depois da musculação."
- `Começar agora, com cronômetro` (amarelo quando a folha abre)
- "Já fez? Toque no tempo, em minutos": `10 15 20 30 40 50 60 Outro`. "Outro" abre − e + de 5 em 5; nada se digita.
- Só depois do toque aparecem `Hoje` `Ontem`, "Como estava o fôlego?" (`Moderado, dava para conversar` já marcado; `Forte, vale o dobro, só palavras soltas`) e `Salvar 20 min`.

**5. Durante o cardio.** Pista grande com o tempo no meio, "Ritmo de conversa / Respiração mais forte, mas você ainda consegue falar uma frase inteira.", `Pausar`, `Encerrar`, "Pode apagar a tela: o tempo continua contando." Com a tela apagada o iPhone não deixa o app apitar; não prometer aviso.
- Ao encerrar: só a pergunta do fôlego e `Salvar 30 min`.
- Se passar de 30 min além do sugerido: "O relógio marcou 2 h 10. Quanto você fez?", com os mesmos botões de tempo.
- Menos de 5 min: "Muito curto para registrar", `Continuar` ou `Descartar`.

**6. Fim do treino.**
- "Como foi o treino?": **o cardio sai por inteiro.**
- "Treino concluído": a frase falsa vira um convite: pista, "30 de 90 min de cardio na semana", "Se quiser fazer agora: 30 min, em ritmo de conversa.", `Começar cardio`. `Concluir` segue amarelo. O convite não aparece com a meta cumprida nem com cardio desligado.

**7. Evolução.** Painel "Cardio por semana": 8 barras de minutos, risco da meta em cada uma, "4 voltas fechadas". No Histórico, "Cardio, 30 min" entra na mesma lista por data; tocar permite apagar. "Treinos", "semanas cumpridas" e "em sequência" continuam só de musculação.

**8. Medalhas.** Grupo próprio "Cardio, 1 de 4", após as atuais. Desligado e sem nenhuma ganha: o grupo não aparece. A contagem "x de 9" não muda.

**9. Você.** Linha "Cardio: 90 min por semana" ou "Desligado", com `Ajustar`: ligar ou desligar e − / + de 10 em 10 (40 a 300; com liberação médica, até 150). Não gera ficha nova. Desligar mantém histórico e medalhas.

**Quem já usa o app:** um aviso único em Hoje: "Agora o app pode cuidar do seu cardio também." `Criar minha meta` `Agora não`. Não ligar sozinho a partir do "15 min" antigo, que vinha preenchido.

**Onde não mostrar cardio:** durante a musculação e o descanso, "Como foi o treino?", barra, sequência, séries por músculo, melhores marcas, avisos de estagnação.

## e) Dados e compatibilidade

- `data/users/<uid>/cardio`: `{v, on, base, since, ownTarget}`. Documento separado do perfil, porque a limpeza do perfil numa versão antiga aberta em outra aba apagaria campos novos.
- `data/users/<uid>/log/cardio/<id>`: `{v, id, date, startedAt, min, effort:'mod'|'forte', goalMin, source:'timer'|'manual'}`. **Nunca** em `log/sessions`.
- A meta da semana é **recalculada** de `base`, `since` e registros; não há contador que dois aparelhos possam desencontrar. Mudou o objetivo ou ajustou: grava nova `base` e novo `since`. O passado usa o `goalMin` gravado em cada registro.
- Domingo registrado na segunda ("Ontem") cai na semana certa pela data.
- `session.cardioMin`, `profile.cardio` e `plan.cardio` continuam aceitos na leitura e no backup, mas ninguém os usa. Não somar o histórico antigo.
- Falha ao ler o cardio **não trava o app** (como já é com medalhas): a linha mostra "Cardio indisponível agora" e nada é gravado por cima.
- Sem conexão: fila própria `pendingCardio` e cópia no `cache`, como nos treinos. Limite atual: sem conexão o app só abre com um treino em andamento; na fase 1 isso precisa passar a valer também para um cardio em andamento.
- Cronômetro: guarda `startedAt` e pausas neste aparelho; recarregar a página não perde tempo.
- Backup: chave extra `cardio`, somada por `id`; arquivos antigos seguem válidos. "Apagar todos os meus dados" precisa apagar os dois lugares novos.
- **Regra do banco:** o app oficial não declara regras próprias (consultei: lista vazia, vale o padrão). Os caminhos novos ficam na mesma pasta privada; em princípio nada muda. Confirmar com uma gravação real antes de publicar, pois o banco simulado dos testes não aplica regras.
- Medalhas: ids novos no mesmo documento, calculados à parte de `medalStatus`. Uma versão antiga aberta os descartaria, mas eles voltam pelo recálculo.

## f) Fases

| Fase | Entrega | Tamanho |
|---|---|---|
| 0 | Tirar a pergunta, a frase falsa e os "+ 15 de cardio" | Pequeno, sem risco |
| 1 | Regra da meta com testes, dados, questionário, Hoje, folha, cronômetro, fim do treino, Ficha, Você, backup | Grande; o risco está em dados e sem conexão |
| 2 | Evolução, histórico, animação da volta | Médio |
| 3 | 4 medalhas 3D | Médio; o trabalho é a arte |

A fase 0 pode ir sozinha já. As fases 1 e 2 devem sair juntas: registrar sem ver o resultado repetiria o problema atual. O histórico permite dar as medalhas depois, com a data certa.

## g) Decisões do dono

1. **Meta para ganhar massa:** 150 min por semana, alcançados aos poucos (recomendo), ou parar em 90, mais leve, porém abaixo do mínimo de saúde?
2. **Faltar ao cardio quebra a sequência de semanas?** Recomendo que não: a sequência é da musculação, e a medalha *Semana completa* premia quem faz os dois.
3. **O desenho da pista** como símbolo do cardio, ao lado da barra: aprova?

## Referências

- E1 Schumann 2022: https://pubmed.ncbi.nlm.nih.gov/34757594/
- E2 Lundberg 2022: https://pmc.ncbi.nlm.nih.gov/articles/PMC9474354/
- E3 Jayedi 2024, 116 estudos com adultos com sobrepeso ou obesidade: https://pubmed.ncbi.nlm.nih.gov/39724371/ (não transferir os números para quem tem peso normal)
- E4 OMS 2020: https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/
- E5 ACSM 2009: https://pubmed.ncbi.nlm.nih.gov/19127177/
- E6 Eddens 2018: https://pubmed.ncbi.nlm.nih.gov/28917030/

E2, E3 e E6 conferi pelos resumos na busca, não pelo texto completo. E4 e E5 vieram da conferência já feita no pedido.
