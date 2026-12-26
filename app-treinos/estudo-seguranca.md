# Estudo de segurança: dados, rede, usuário e uso compartilhado

Base: código atual do app e fontes consultadas em 26/12/2026. É um estudo para decisão: nada foi criado na Cloudflare e o app não foi alterado.

**Como ler as marcas**
- **[C]** conferido no texto ou na documentação oficial.
- **[P]** conferido só em parte: ementa, resumo ou trecho de busca. Ler o original antes de citar.
- **[N]** não conferido.
- Sem marca: recomendação técnica minha.

---

## 1. Resumo

1. **O travamento se resolve na arquitetura.** O app deve abrir do próprio aparelho, gravar primeiro nele e só depois enviar à conta. A internet deixa de ser condição para treinar.
2. **Cópia no iPhone não é backup.** Ela ajuda a treinar sem sinal, mas o iOS pode apagá-la. O que protege o histórico é a cópia na conta, mais uma cópia de segurança separada.
3. **Domínio e nome vêm antes do login.** A passkey e os dados guardados no aparelho ficam presos ao endereço do app. Trocar o endereço depois obriga todos a recadastrar.
4. **Abrir para outra pessoa muda o regime jurídico.** O uso só pelo dono tende a ficar fora da LGPD. Com terceiros, há um controlador que trata dado de saúde e precisa de consentimento específico e destacado.
5. **O custo inicial é baixo.** O plano gratuito serve para o dono. Para abrir a outras pessoas, recomendo o pago, a partir de US$ 5/mês, mais o domínio.

### O que existe hoje

| Ponto | Situação no código |
|---|---|
| Abrir sem internet | Não abre. Não há *service worker* (o componente que guarda o app no aparelho). |
| Treinar sem banco | Só continua treino ou cardio já começado. Não inicia um novo. |
| Fila de envio | Treinos e cardio ficam em fila durável. Perfil, plano e medalhas com falha ficam só na memória e se perdem ao fechar o app. |
| Conflito entre aparelhos | No plano e no perfil, a última gravação apaga a anterior, sem aviso. |
| Triagem de saúde | **As respostas não são guardadas**, só o resultado (liberado, liberado com avaliação ou bloqueado) e a data. É uma boa escolha e deve ser mantida. |
| Outros dados sensíveis | Articulações a poupar, dor marcada no treino, dia ruim e déficit alimentar também revelam ou sugerem condição de saúde. |
| Idade | Autodeclaração de 18 anos ou mais. |
| Termos, privacidade, consentimento | Não existem. |
| Backup em arquivo | Inclui perfil, plano, treinos, medalhas e cardio. **Não inclui treino em andamento.** Se o cardio estiver indisponível, avisa e o deixa de fora. |

---

## 2. Arquitetura na Cloudflare

### Recomendação

| Peça | Função |
|---|---|
| **Workers + arquivos estáticos** | Entregar o app e receber os dados, em um único endereço. |
| **D1** (banco SQL), criado na jurisdição **União Europeia** | Contas, sessões de login, planos, treinos, cardio e consentimentos. |
| **R2** (arquivos), também na União Europeia | Cópia diária por usuário, separada do banco. |
| **Serviço de e-mail** | Código de acesso e avisos de segurança. |

**Por que União Europeia?**
- O D1 não roda na América do Sul. As jurisdições oferecidas são UE, EUA e FedRAMP, e a escolha **só pode ser feita na criação do banco** **[C]** ([D1: localização](https://developers.cloudflare.com/d1/configuration/data-location/)).
- A ANPD reconheceu a UE como destino adequado para transferência internacional (Res. CD/ANPD 32/2026) **[P]**.
- Desvantagem: a resposta do servidor fica mais distante. Como o app grava primeiro no aparelho, isso quase não aparece no treino.
- Limite: a jurisdição fixa onde o banco roda e guarda os dados, mas o programa que o acessa pode rodar em outros países **[C]**.

**Alternativa: um Durable Object por usuário.** Cada pessoa teria seu pequeno banco, com isolamento mais forte e ordem natural das gravações. Exige mais programação e ferramentas próprias, como a própria Cloudflare reconhece ([comparação](https://developers.cloudflare.com/workers/platform/storage-options/)) **[C]**. Só compensa com edição simultânea ou crescimento grande.

**KV não serve para o login:** uma alteração pode demorar a aparecer em todos os lugares **[C]** ([KV](https://developers.cloudflare.com/kv/reference/faq/)). Uma sessão encerrada poderia continuar valendo por algum tempo.

### Custo

| Item | Gratuito | Pago (US$ 5/mês) |
|---|---|---|
| Programa (Workers) | 100 mil pedidos/dia, 10 ms de processamento por pedido | 10 milhões de pedidos/mês incluídos |
| Arquivos do app | Gratuitos e ilimitados | Igual |
| D1 | 5 milhões de linhas lidas e 100 mil gravadas por dia, 5 GB. **Ao passar do limite, para até 00:00 UTC (21h em Brasília)** | 25 bilhões lidas e 50 milhões gravadas/mês, 5 GB; excedente cobrado |
| Voltar o banco no tempo | 7 dias | 30 dias |
| E-mail | Só para endereços verificados na própria conta | 3.000/mês incluídos, depois US$ 0,35 por mil |
| R2 | 10 GB | Mesma franquia; depois US$ 0,0185/GB-mês em assinaturas novas a partir de 01/01/2027 |

Fontes **[C]**: [Workers](https://developers.cloudflare.com/workers/platform/pricing/), [arquivos estáticos](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [D1](https://developers.cloudflare.com/d1/platform/pricing/), [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/), [e-mail](https://developers.cloudflare.com/email-service/platform/pricing/), [R2](https://developers.cloudflare.com/r2/pricing/).

O envio de e-mail da Cloudflare ainda está em **beta** **[C]**. Convém deixar o código pronto para trocar de fornecedor. Preço do domínio: **[N]**.

---

## 3. Login, sessão e recuperação

| Forma | Recomendação |
|---|---|
| **Passkey** (Face ID) | **Principal.** Não há senha para vazar, e ela não funciona em site falso. |
| **Código de 6 dígitos por e-mail** | **Entrada e recuperação.** Melhor que link: no iPhone, o link tende a abrir no Safari, fora do app instalado **[N]**, a testar. |
| Apple e Google | Depois, se houver demanda. Trazem outro fornecedor e mais configuração. |
| Senha, SMS, pergunta secreta | **Não usar.** |
| Login ou criptografia feitos em casa | **Não usar.** Adotar biblioteca conhecida e mantida. |

**Regras do código:** vale 10 minutos, serve uma vez, aceita no máximo 5 tentativas e tem limite de envios. A tela responde o mesmo texto exista ou não a conta.

**Sessão**
- Fica em cookie que o código da página não consegue ler, só por conexão segura. O banco guarda apenas o resumo criptográfico dele.
- Duração longa e renovável (sugestão: 90 dias), para não pedir login no meio da academia.
- **Sessão vencida nunca bloqueia o treino nem apaga a fila.** Só suspende o envio até o novo login.
- Tela "Meus aparelhos", com data de uso e botão para encerrar cada um.
- Excluir conta, trocar e-mail e exportar tudo exigem nova confirmação.

**Recuperação**
- Perdeu o aparelho: entra pelo e-mail, cria outra passkey e encerra as sessões antigas.
- Perdeu também o e-mail: usa um código de recuperação entregue no cadastro. Sem ele, não há recuperação por conversa, porque é assim que contas são tomadas.
- Troca de e-mail: aviso ao endereço antigo.

Quem controla o e-mail controla a conta. Isso deve ser dito ao usuário, com a recomendação de proteger o e-mail com verificação em duas etapas.

---

## 4. Proteção técnica

| Risco | Medida |
|---|---|
| Uma pessoa ver dados de outra | O servidor identifica o usuário **pela sessão**, nunca por número enviado pelo app. Toda consulta filtra pelo dono. **Teste automático obrigatório:** a conta A tenta ler, alterar e apagar tudo da conta B. |
| Código malicioso na página (XSS) | Política de conteúdo (CSP) que só aceita código do próprio app. Os scripts já são arquivos separados. Há cerca de 14 linhas com estilo embutido a ajustar. O app monta telas com texto do usuário: manter o filtro atual e testá-lo. |
| Outro site agir em nome do usuário (CSRF) | Cookie restrito ao próprio site, conferência da origem e recusa de formatos inesperados. |
| App embutido em página falsa | Proibir exibição dentro de outros sites. Forçar HTTPS. Desligar câmera, microfone e localização. |
| Dado inválido ou adulterado | O servidor repete a validação do app (as regras de `engine.js` são aproveitáveis) e impõe tamanho máximo. |
| Tentativas em massa | Limite por conta, e-mail e origem. O limitador da Cloudflare é aproximado e contado por local **[C]** ([doc](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)); a contagem de tentativas do código deve ficar no banco. |
| Robôs no cadastro | Turnstile, gratuito até 20 instalações **[C]** ([planos](https://developers.cloudflare.com/turnstile/plans/)). Só no cadastro: não pode ser necessário para treinar. |
| Chaves expostas | Só nos segredos do Workers, que não são exibidos depois de gravados **[C]** ([doc](https://developers.cloudflare.com/workers/configuration/secrets/)). Nunca no Git. |
| Conta Cloudflare ou GitHub invadida | **É o maior risco individual.** Passkey ou verificação em duas etapas, códigos de recuperação fora do computador e chaves de publicação com permissão mínima. |

Os cabeçalhos de segurança dos arquivos estáticos não valem para as respostas do programa **[C]** ([doc](https://developers.cloudflare.com/workers/static-assets/headers/)). É preciso configurar os dois lados.

**Registros (logs).** Guardar data, tipo de operação, código de erro e identificador interno. Nunca corpo do pedido, e-mail, plano, dor ou resultado da triagem. Os logs da Cloudflare podem reter o endereço IP **[C]** ([doc](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)); isso deve constar da política de privacidade.

**Backup em três camadas**
1. Voltar o banco no tempo (7 ou 30 dias). Restaura o banco **inteiro**, não uma pessoa.
2. Cópia diária no R2, **um arquivo por usuário**, por 30 dias. Permite recuperar uma só pessoa e apagar a cópia de quem saiu.
3. Exportação pelo próprio usuário, como hoje.

Regras:
- Testar a restauração antes de abrir a terceiros e a cada três meses. Backup nunca testado não conta.
- Manter lista de contas excluídas, só com identificador interno, para **repetir as exclusões** após qualquer restauração.

**Incidente: roteiro de uma página**
1. Conter: encerrar sessões, trocar chaves, suspender a função afetada.
2. Preservar os registros e anotar a hora em que se soube.
3. Definir quem foi atingido e quais dados.
4. Avaliar risco e comunicar, se for o caso (item 6).
5. Corrigir, restaurar, testar e registrar.

---

## 5. Rede instável e dados no aparelho

### Como deve funcionar

1. **Abrir:** o app inteiro (cerca de 2 MB) fica no aparelho e abre dele, sem esperar a rede.
2. **Gravar:** cada série vai primeiro para o banco local (IndexedDB) e, na mesma operação, para a fila de envio.
3. **Enviar:** quando há sinal, com novas tentativas espaçadas. O item só sai da fila **depois da confirmação do servidor**. Cada item tem número único: reenviar não duplica.
4. **Mostrar:** "Salvo neste aparelho" ou "Salvo na conta". Nunca dizer "salvo" sem dizer onde.
5. **Falhar:** nenhuma tela sem saída. Servidor fora, sessão vencida ou banco parado não impedem começar, registrar e terminar treino. Fica mantida a boa regra atual: **falha de leitura nunca é tratada como "não há dados"**.

O primeiro acesso em cada aparelho precisa de internet. Isso não tem solução.

### Conflito entre aparelhos

| Dado | Regra |
|---|---|
| Treinos e cardio concluídos | São somados, nunca substituídos. Exclusão vira marca de exclusão, para o item não reaparecer. |
| Mesmo treino corrigido em dois aparelhos | Guardar as duas versões e perguntar. |
| Plano e perfil | Número de versão. Se os dois mudaram, manter ambas e deixar escolher. |
| Medalhas | Soma. |
| Triagem de saúde | Vale sempre a **mais restritiva**, até nova triagem. |
| Treino em andamento | Pertence a um aparelho. Para continuar em outro, "Trazer para cá". |

O relógio do celular não deve decidir quem vence, pois pode estar errado. Quem ordena é o servidor.

### Nova versão sem quebrar o treino

- A versão nova é baixada por inteiro em segundo plano e só entra **quando não há treino ou cardio ativo**. A Cloudflare avisa que, logo após uma publicação, página e arquivos podem vir de versões diferentes **[C]** ([doc](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)); por isso o conjunto tem de ser completo e conferido.
- A versão anterior fica no aparelho até a nova abrir corretamente.
- O servidor aceita o formato antigo por um período definido.
- Publicação com defeito: voltar à versão anterior. Isso **não desfaz mudanças no banco** **[C]**; toda mudança de banco precisa ser compatível com a versão anterior.

### O que o iOS apaga

| Situação | O que ocorre |
|---|---|
| Site aberto no Safari, sem instalar | Dados gravados pela página podem ser apagados após 7 dias de uso do Safari sem interação com o site **[P]** |
| App instalado na Tela de Início | Seu próprio endereço está isento dessa regra **[P]** ([WebKit](https://webkit.org/tracking-prevention/)) |
| Pouco espaço no aparelho | Pode haver limpeza, começando pelo menos usado. O app pode pedir armazenamento persistente, e estar instalado ajuda a obtê-lo **[P]** ([WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/)) |
| Relato contrário | Há registro público de app instalado que perdeu dados após 9 dias sem uso **[P]** ([bug 211775](https://bugs.webkit.org/show_bug.cgi?id=211775)) |
| Remover o app ou limpar dados do site | Tratar como perda da cópia local **[N]** |

O site webkit.org está fora da rede permitida nesta sessão; li trechos pela busca, não as páginas.

**Consequências**
- Instalar na Tela de Início é parte do cadastro no iPhone.
- O armazenamento do app instalado é separado do Safari **[P]**: login e importação devem ser feitos **dentro do app instalado**.
- Se houver treino não enviado há mais de 24 horas, avisar e oferecer o arquivo de backup.
- Não prometer envio com o app fechado. Ele envia quando está aberto.
- **Teste no iPhone real antes da troca:** modo avião, fechar à força, reiniciar, 10 dias sem abrir e atualização no meio do treino.

---

## 6. Proteção do usuário

### Quando a LGPD se aplica

- **Só o dono, para si:** tende a valer a exceção do art. 4º, I (pessoa natural, fins exclusivamente particulares e não econômicos) **[C]**.
- **Com outras pessoas, mesmo de graça:** tratar como sujeito à LGPD. Quem decide sobre o app é o **controlador**; a Cloudflare atua como operadora no serviço contratado.

### Base legal

| Dado | Base sugerida |
|---|---|
| E-mail, sessão, conta, pagamento | Execução de contrato (art. 7º, V) **[C]** |
| Triagem, dor, articulações, dieta e treino que revele saúde | **Consentimento específico e destacado** (art. 11, I) **[C]** |
| Autenticação e fraude | Art. 11, II, "g", se envolver dado sensível **[C]** |

Pontos que costumam gerar erro:
- Para dado sensível **não existe** base de legítimo interesse nem de execução geral de contrato. O art. 11, II, "d" fala em exercício regular de direitos, "inclusive em contrato", o que é mais estreito.
- A **tutela da saúde** (art. 11, II, "f") é exclusiva de profissionais e serviços de saúde ou autoridade sanitária. Não serve ao app.
- O art. 11, § 1º alcança dado comum que **revele** dado sensível e possa causar dano.

**Tela de consentimento:** separada dos termos, sem caixa pré-marcada, com finalidade, dados, onde ficam e como revogar. Guardar versão do texto, data e hora, pois a prova é do controlador (art. 8º, § 2º) **[C]**. Pedir autorização à parte para compartilhar com outra pessoa.

**Quem recusar:** a triagem precisa existir por segurança. Proposta: permitir a triagem só no aparelho, sem envio à conta, ou explicar com destaque que o plano personalizado não funciona sem esses dados.

### Direitos dentro do app

| Direito (art. 18) **[C]** | Como atender |
|---|---|
| Acesso e portabilidade | "Exportar meus dados", como hoje |
| Correção | Edição no próprio app |
| Revogação | Mesmo lugar do consentimento, tão fácil quanto aceitar |
| Eliminação | "Excluir conta", com nova confirmação |
| Informação | Lista de quem recebe os dados: Cloudflare, e-mail e pessoas autorizadas |

Prazo geral de acesso: imediato na forma simplificada e até 15 dias na completa (art. 19) **[C]**. Para agente de pequeno porte, a Res. 2/2022 dá 15 dias para a simplificada (art. 15) e prazo em dobro em outros casos (art. 14) **[P]**. Com o botão de exportar, a questão perde peso.

### Prazos de guarda

| Dado | Prazo sugerido |
|---|---|
| Conta ativa | Enquanto existir |
| Conta sem uso | Aviso com 12 meses; exclusão com 24 |
| Conta excluída | Sai do banco e das cópias por usuário de imediato; do histórico do D1, em até 30 dias |
| Registro de acesso | 6 meses. É obrigação do provedor **pessoa jurídica**, profissional e com fins econômicos (Marco Civil, art. 15) **[C, conferir compilado]** |
| Prova de consentimento | Enquanto houver prazo de responsabilidade; sugestão de 5 anos, com dados mínimos |
| Dados fiscais de venda | Conforme o contador **[N]** |

O prazo de 5 anos toma por referência o art. 27 do CDC, para fato do serviço **[C, conferir compilado]**.

### Incidente

- Comunicar à ANPD e aos titulares quando houver **risco ou dano relevante** (art. 48) **[C]**.
- Prazo: **3 dias úteis** a partir de saber que o incidente afetou dados pessoais. Complemento em 20 dias úteis. **Em dobro para agente de pequeno porte** (Res. 15/2024, anexo, arts. 6º e 9º) **[C]** ([texto](https://bibliotecadigital.mj.gov.br/bitstream/1/12879/2/RES_ANPD_2024_15.html)).
- Manter registro do incidente por pelo menos 5 anos **[P]**.
- Planejar sempre para os 3 dias úteis.

### Pequeno agente e encarregado

- Pequeno agente pode dispensar encarregado, mas deve manter **canal de comunicação** com o titular (Res. 2/2022, art. 11) **[P]** ([texto oficial](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022)).
- O benefício cai em **tratamento de alto risco**: um critério geral (larga escala **ou** possível efeito significativo sobre direitos) somado a um específico, entre eles dado sensível (arts. 3º e 4º) **[P]**.
- O app já cumpre o critério específico. Com poucos usuários, larga escala é improvável, mas o outro critério geral exige análise. Recomendo registrar essa análise por escrito e **não depender do benefício**.
- Fazer desde já um relatório de impacto curto. A ANPD pode exigi-lo (art. 38) **[C]**, e ele serve de prova de diligência.
- Manter registro das operações (art. 37) **[C]**.

### Transferência internacional

- Com o banco na UE, o fundamento é o art. 33, I, da LGPD **[C]**, com a Res. 32/2026 **[P]**.
- Isso não cobre tudo: a Cloudflare é empresa dos EUA e o programa pode rodar em outros países. Antes de abrir a terceiros, verificar se o contrato dela traz as **cláusulas-padrão da ANPD** (Res. 19/2024) **[N]**.
- Evitar basear a transferência só no consentimento.

### Menores

- Manter o app para **maiores de 18**. A LGPD exige consentimento específico de um dos pais para dados de crianças (art. 14, § 1º) **[C]**.
- O ECA Digital (Lei 15.211/2025) alcança produto dirigido a menores **ou de acesso provável por eles** **[C, conferir compilado]**. Ele tem decreto regulamentador (12.880/2026) **[P]**. É preciso avaliar por escrito se o acesso de adolescentes é provável.
- Medidas: pedir data de nascimento sem sugerir a resposta, não fazer divulgação voltada a adolescentes e bloquear conta identificada como de menor.
- Se a decisão for aceitar menores, o projeto muda. Não recomendo.

### Saúde e responsabilidade

- **O aviso informa, mas não elimina a responsabilidade.** O fornecedor responde sem culpa por defeito do serviço e por informação insuficiente sobre riscos (CDC, art. 14); cláusula que exonere essa responsabilidade é nula (art. 51, I) **[C, conferir compilado]**.
- O que protege é o comportamento do app: triagem antes do plano, bloqueio real, parada em caso de dor no peito, tontura ou desmaio, limites de progressão e registro da versão das regras.
- Texto-base: *"Este app organiza treinos e não substitui médico nem profissional de educação física. Pare e procure atendimento se sentir dor no peito, falta de ar fora do comum, tontura ou desmaio."*
- Não anunciar que o app trata, previne ou diagnostica doença. A Anvisa regula software como dispositivo médico (RDC 657/2022) **[P]**; o enquadramento depende da finalidade declarada **[N]**.
- **Prescrição de exercício:** a Lei 9.696/1998 reserva o exercício das atividades de Educação Física a profissionais registrados e inclui planejar e executar programas (arts. 1º e 3º) **[C, conferir compilado]**. Se ela alcança plano gerado por software é questão aberta, que não pesquisei. **Resolver antes de vender.** Ter profissional registrado como responsável pelas regras de treino reduz o risco.

### O que muda com a venda

- Relação de consumo plena, inclusive responsabilidade por falha e por publicidade.
- Arrependimento em **7 dias** (CDC, art. 49) **[C, conferir compilado]**, pela mesma ferramenta da compra.
- Decreto 7.962/2013 **[C, conferir compilado]**: identificar o fornecedor (nome, CPF ou CNPJ e endereço), informar preço total e **riscos à saúde**, apresentar resumo do contrato, atender por meio eletrônico e responder em até 5 dias.
- Pagamento sempre por empresa especializada. O app **nunca** recebe número de cartão.
- Fim da assinatura não pode reter o histórico: a exportação continua gratuita.
- Dado de saúde nunca é vendido nem usado em publicidade. A LGPD veda, com exceções, o compartilhamento de dado de saúde entre controladores para vantagem econômica (art. 11, § 4º) **[C]**.
- Sanções da LGPD: de advertência a multa de até 2% do faturamento, limitada a R$ 50 milhões por infração, além de bloqueio e eliminação de dados (art. 52) **[C]**.

**Documentos mínimos:** termos de uso, política de privacidade, consentimento de saúde, aviso de saúde, relatório de impacto, registro de operações e roteiro de incidente.

---

## 7. Uso compartilhado

| Situação | Proposta |
|---|---|
| **Várias pessoas** | Uma conta para cada. Nunca login dividido: mistura histórico, carga e triagem, com risco físico. |
| **Mesmo aparelho** | Dados separados por conta. Ao sair, enviar a fila e apagar a cópia local. Se não houver sinal, avisar e oferecer o backup **antes** de apagar. |
| **Aparelho emprestado** | Opção "Não manter meus dados aqui". |
| **Compartilhar com personal ou outra pessoa** | Por convite, com escolha do que mostrar, prazo e revogação imediata. |
| **Administrador** | Vê contagem de contas, erros e situação do serviço. **Não vê** treino, dor nem triagem. |

**Regras do compartilhamento**
- Itens separados: (a) plano, (b) progresso, (c) dor e restrições. O item (c) vem desligado e pede consentimento próprio. O resultado da triagem não é compartilhado.
- Só leitura no início. Sugestão do personal vira **proposta que o aluno aceita**; nunca muda treino em andamento nem afasta o bloqueio da triagem.
- Prazo padrão de 90 dias, com lista de quem tem acesso e registro das consultas.
- Avisar que a revogação impede novos acessos, mas não apaga o que a pessoa já viu ou copiou.
- Nada de link público com dados de treino.
- O personal que usa os dados na própria atividade pode ser também controlador. Se houver venda para profissionais, isso pede contrato próprio.

**Suporte:** se for preciso ver dados de alguém, só com autorização do usuário na hora, por tempo curto e com registro. Restaurações de emergência também são registradas. Vale ser franco: quem administra a conta Cloudflare **tem meios técnicos** de acessar o banco. Isso se controla com regra, registro e poucas pessoas, e não deve ser negado ao usuário.

---

## 8. Plano de migração

| Fase | Entrega | Só avança se |
|---|---|---|
| **0. Preparação** | Nome, domínio e decisões. **Backup do app atual agora**, guardado fora do iPhone. | Arquivo aberto e contagens conferidas |
| **1. App que abre sempre** | Novo endereço, instalação, funcionamento sem internet e importação do backup. Ainda sem conta. | Testes no iPhone aprovados, inclusive 10 dias sem abrir |
| **2. Conta e envio** | Login, banco na UE, fila, conflitos, backup diário. Só o dono. | Conta A não acessa B; restauração testada; dois aparelhos sem perda |
| **3. Mudança dos dados** | Passos abaixo | Conferência completa |
| **4. Convidados** | Documentos jurídicos, consentimento, exclusão de conta, plano pago. Até 10 adultos. | Simulação de incidente e revisão jurídica |
| **5. Compartilhamento** | Convites de leitura | Teste de acesso e revogação |
| **6. Venda** | Pagamento, CDC, estrutura do fornecedor, questão profissional resolvida | Decisão expressa do dono |

**Mudança dos dados, sem perda**
1. No app atual, terminar o treino e o cardio em andamento, **que não entram no backup**.
2. Com internet, conferir que nada está pendente.
3. Exportar e verificar que **não apareceu aviso de cardio fora do arquivo**. Se apareceu, repetir.
4. Anotar: número de treinos e de cardios, primeira e última data, carga total, medalhas e plano.
5. Guardar duas cópias em lugares diferentes. O arquivo contém dado de saúde e não é cifrado.
6. Importar **dentro do app já instalado** e comparar todos os números do passo 4.
7. Abrir em outro aparelho e comparar de novo.
8. Parar de registrar no app antigo e mantê-lo só para consulta por 60 dias. Registrar nos dois criaria duas histórias.
9. Ao fim, apagar os dados do app antigo e manter uma cópia do arquivo.

Cuidados para quem programar:
- O arquivo atual se identifica como `anilha`. O novo app deve **continuar aceitando essa identificação** depois da troca de nome.
- O app lê no máximo 1.000 treinos e 1.000 cardios. O novo não deve cortar em silêncio.
- A importação repetida não pode duplicar.

---

## 9. Decisões do dono

| # | Decisão | Recomendação | Quando |
|---|---|---|---|
| 1 | Nome e domínio definitivos | Definir antes de criar o login | Fase 0 |
| 2 | Quem usa no início | Só o dono; depois, até 10 convidados adultos | Fase 0 |
| 3 | Local dos dados | União Europeia. **Mudar depois exige novo banco e cópia dos dados** | Fase 2 |
| 4 | Plano da Cloudflare | Gratuito para o dono; US$ 5/mês antes do primeiro convidado | Fase 2 |
| 5 | Forma de login | Passkey e código por e-mail; Apple e Google depois | Fase 2 |
| 6 | Quem responde pelos dados | Pessoa física nos testes próprios; definir com contador se haverá empresa antes de vender | Fase 4 |
| 7 | Idade mínima | 18 anos | Fase 4 |
| 8 | Quem recusar guardar dados de saúde | Permitir triagem só no aparelho | Fase 4 |
| 9 | Conta parada | Aviso com 12 meses, exclusão com 24 | Fase 4 |
| 10 | Acesso do administrador | Sem ver dados de saúde; exceção autorizada e registrada | Fase 4 |
| 11 | Personal trainer | Depois; primeiro só leitura | Fase 5 |
| 12 | Venda | Não decidir agora. Antes, resolver a questão profissional (Lei 9.696) e o enquadramento na Anvisa | Fase 6 |

---

## 10. O que não foi conferido

- **iPhone:** páginas do WebKit lidas só por trechos de busca. Para abri-las, é preciso liberar `webkit.org` na rede do ambiente. Também não testei passkey, abertura de link e perda de dados em aparelho real.
- **ANPD:** li o texto dos arts. 6º e 9º da Res. 15/2024. A Res. 2/2022 foi lida por resumo da página oficial; da 32/2026, resumo da tradução oficial; da 19/2024, só a ementa.
- **Compilados:** CDC, Marco Civil, Lei 9.696, Decreto 7.962 e ECA Digital vieram de texto reconstruído. Conferir no Diário Oficial ou no Planalto antes de citar em documento.
- **ECA Digital:** não li o Decreto 12.880/2026 nem conferi a data de vigência de cada obrigação.
- **Cloudflare:** não examinei o contrato de tratamento de dados, as cláusulas brasileiras, os suboperadores nem o prazo de retenção dos logs.
- **Outros:** normas do Confef sobre plano gerado por software, jurisprudência, RDC 657/2022 (texto), tributos, regras das lojas de aplicativos, preço do domínio e custos de Apple e Google.
