# Fase 3 no Anilha Treinos (aguardando aprovação)

Origem: o usuário aprovou as animações, as anilhas e as medalhas do protótipo (`prototipo-fase3/`), mas quer a tipografia, as cores e a identidade do app atual. Pediu revisão de hierarquia e de design, sem os botões "Virar a medalha" e "Ver a comemoração" (comemoração uma única vez, na conquista; giro só arrastando). Sem IA.

## Identidade
Barlow e Barlow Condensed, fundo petróleo e azul com luzes azul, verde e âmbar, painéis de vidro, cores de anilha. O âmbar passa a indicar só a ação principal; seleção usa claro neutro. Escala de texto: 34/24/19/16/14/12,5, mais 44/30 para números grandes e 22 para o botão principal.

## Hierarquia
- Hoje: semana e ciclo no mesmo painel; lista de exercícios dentro do cartão do treino. Alertas de segurança (triagem, liberação vencida, dor) sempre visíveis; os demais, um por vez.
- Ficha: nome e séries × repetições em cada linha; descanso, esforço e controles em "Editar"; "Gerar nova ficha" no fim.
- Treino: carga e repetições lado a lado, formulário antes do histórico, aquecimento e troca de visão compactos; técnica, dica de carga e séries de aquecimento continuam visíveis.
- Você: preferências em linhas; "Apagar todos os meus dados" separado dos backups.
- Evolução: gráfico abre no composto mais treinado; linha mais clara; linhas tocáveis com seta.

## Novidades
- Barra em três quartos. Cheia com 6 anilhas; o texto destaca o total de semanas e as barras completas aparecem como ícones. Some o texto "par de anilhas".
- Aba Medalhas e detalhe com giro pelo dedo.
- Comemoração: depois do resumo do treino salvo, uma apresentação com todas as medalhas novas.
- Deslizar entre abas.
- Animações de entrada só na primeira visita a cada aba.
- Correção: o último "A" de "CONSTÂNCIA" sai cortado no Safari (causa provável: degradê no texto curvo; usar cor sólida).

## Regras das medalhas
- Calculadas do histórico; contam treinos com metade das séries ou mais, um por dia.
- "Semanas seguidas" segue a regra atual do app, que perdoa uma semana perdida a cada 8.
- "Ciclo completo": 6 semanas distintas com treino na mesma ficha, contando a semana atual.
- Gravadas em documento próprio (`medals`), com "conquistada" e "já mostrada" separados. Só após o treino ser salvo; sem conexão, ficam para a próxima abertura. Entram no backup, são somadas na restauração e apagadas em "Apagar tudo".
- Na primeira abertura, as já merecidas aparecem em uma única apresentação.

## Técnica
Paginador com moldura fixa: redesenha só a aba ativa e marca as outras para redesenhar. O endereço é substituído (sem criar passos no "voltar"); sem deslize no treino, na triagem, na prévia e sem conexão. Painéis sem desfoque dentro das abas. Conferir se as regras do banco permitem o documento novo.

## Ordem (teste e revisão do Opus a cada etapa)
1. Identidade, barra e hierarquia. 2. Deslize entre abas, testado sozinho. 3. Medalhas: regras, gravação, aba e comemoração. 4. Demais animações. 5. Atualizar o artefato.

## Depois, em separado
Convite de subida de nível. Precisa derivar ciclos e frequência dos treinos (o número do ciclo não serve), limitar a um nível acima, não aparecer em semana leve, fadiga ou estagnação, e ficar dentro de "Ciclo concluído".
