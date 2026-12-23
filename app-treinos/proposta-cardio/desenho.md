# Cardio: desenho e movimento

Protótipo aguardando aprovação; não faz parte do app.

Telas: `telas-1.jpg`, `telas-2.jpg`. O vídeo dos efeitos não foi guardado aqui. Protótipo navegável: `app/`.

## Ideia
O app já tem um objeto fotografado que guarda o progresso da semana: a barra. O cardio ganha o seu, o cronômetro, **de pé na mesma cena**, com a mesma luz e o mesmo chão. Nada de cartão novo nem cor nova: painel de vidro, números grandes, fichas de toque da pergunta de esforço e âmbar só na ação principal.
A tela cheia do cardio usa a estrutura do descanso: título, relógio, painel, dois botões, dois botões discretos. O "Encerrar" só fica âmbar quando o tempo do dia termina, como o descanso já faz.

## Efeitos
Curvas do app: *saída* `(.23,1,.32,1)`, *gaveta* `(.32,.72,0,1)`.

| Momento | O que acontece | Duração, curva | O que não anima |
|---|---|---|---|
| Abrir Hoje (1ª visita) | As anilhas entram; depois a esfera sai do zero e para no valor da semana | espera 0,7 s; 0,5 a 1,6 s conforme o trecho | Visitas seguintes; o cartão do treino segue como hoje |
| Fazer cardio | A folha sobe (a que já existe) | a do app | O fundo |
| Tocar num tempo | A ficha dá um pulso; dia, fôlego e Salvar se abrem abaixo | 160 ms; 300 ms, gaveta | As outras fichas |
| Começar | **O próprio cronômetro cresce** de Hoje (ou do convite) até o centro; o resto só esmaece | 460 ms, gaveta; fundo 300 ms | Botões e textos não deslizam |
| Zerar | A esfera volta ao zero, a coroa afunda e só então o tempo corre | 620 ms + 260 ms | O número fica em 0:00 até a coroa afundar |
| Contando | A esfera avança | 4 vezes por segundo, sem animação | Tudo o mais fica parado |
| Pausar | A coroa afunda; o número respira | 260 ms; ciclo de 1,6 s | A esfera |
| Tempo completo | Um reflexo percorre o anel; o título e "Encerrar" ficam âmbar | 900 ms, uma vez | Sem salto na tela: o espaço do aviso já é reservado |
| Salvar | O cronômetro volta para Hoje; a esfera anda e os minutos contam juntos | 460 ms; depois cerca de 0,9 s | O número de treinos |
| Fechar a meta da semana | O reflexo; depois, se houver medalha nova, a queda que o app já tem | 900 ms | As anilhas não se mexem: são da musculação |
| Evolução (1ª visita) | As barras da semana sobem do chão | 520 ms, 50 ms entre elas | Os traços de meta |
| Medalha | Cresce da grade e gira ao arrastar | a do app | Bloqueada não gira |

**Reduzir movimento:** tudo vai direto ao estado final; conferido na abertura do cronômetro. Navegador sem View Transitions: a tela troca sem crescer e funciona igual.

Trocas usam o `swap()` do app, que agora aceita esperar a foto grande carregar (até 400 ms) antes de fotografar a tela nova. Um elemento só tem nome (`watch`), e o nome é retirado no fim.

## O que mudou em relação ao parecer
- A pista azul saiu. O símbolo é o cronômetro de aço; "volta" agora é a volta da esfera.
- Hoje: os dois números dividem uma linha, na ordem dos objetos: minutos sob o cronômetro, treinos sob a barra. O cronômetro também é botão.
- "Senti algo estranho" virou "Não me sinto bem". Pausa e oferece ligar para o 192.
- "Pode apagar a tela" saiu da tela cheia. O tempo é contado pelo horário e continua valendo.
- Questionário: a pergunta do cardio vem depois da divisão, no fim do passo.
- Ficha: o porquê da meta fica fechado, em "Por que 90 min?".
- Metas de semanas passadas ficam gravadas. Sem isso, ajustar a meta apagaria semanas cumpridas e medalhas. Entra no modelo de dados: `past: {semana: meta}`.
- "Meta final" vale para a subida automática; quem ajusta à mão pode passar dela, até 300 (150 com liberação médica).

## O que ainda é protótipo
- Os dados do cardio ficam só neste navegador (`anilha.cardio`). Faltam conta, fila sem conexão, backup, "Apagar todos os meus dados" e a soma das medalhas na conta.
- As medalhas de cardio são recalculadas: apagar um registro pode tirar uma medalha. No app final, conquistada não se perde.
- O aviso para triagem vencida só desliga o botão; o texto é o que Hoje já mostra.
- Falta testar no iPhone: fluidez do crescimento e leitura do cronômetro com a tela apagada.

## Sobre o vídeo
Os 30 minutos foram acelerados e as pausas longas encurtadas na montagem, entre elas cerca de 3 s em que esta máquina, sem placa de vídeo, prepara a medalha. Taxa de captura de cerca de 20 quadros por segundo: no aparelho deve ser mais liso.

Refazer: `node folhas.js`, `node filme.js && bash monta.sh`. Testes: `t3.js` (fim do treino, tela pequena, reduzir movimento), `t4.js` (salvar, outro tempo, ontem, forte, apagar), `t5.js` (ajustar, desligar e religar sem perder histórico).
