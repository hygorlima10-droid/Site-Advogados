/* Biblioteca de exercícios.
   Linha: id | nome | músculo principal | secundários | padrão | equipamento | nível mínimo | marcas | dica
   marcas: c=composto, j=joelho, o=ombro, l=lombar, s=medido em segundos, u=um lado por vez, m=um halter só
   O id é gravado no histórico: nunca mude um id já publicado. */
(function (root) {
  'use strict';

  const RAW = [
    // Quadríceps
    'leg45|Leg press 45°|quadriceps|gluteo|squat|maq|1|cj|Desça até onde a lombar continua apoiada. Não trave os joelhos no topo.',
    'legh|Leg press horizontal|quadriceps|gluteo|squat|maq|1|cj|Pés na largura do quadril, joelhos seguindo a direção dos pés.',
    'hack|Agachamento hack|quadriceps|gluteo|squat|maq|2|cj|Costas inteiras no apoio. Desça com controle.',
    'smith_sq|Agachamento no Smith|quadriceps|gluteo|squat|maq|2|cjl|Pés um pouco à frente da barra. Ajuste as travas antes.',
    'goblet|Agachamento goblet|quadriceps|gluteo|squat|halter|1|cjm|Halter junto ao peito, tronco alto, joelhos para fora.',
    'back_sq|Agachamento livre com barra|quadriceps|gluteo,lombar|squat|barra|2|cjl|Use as travas do suporte. Tronco firme durante toda a repetição.',
    'bw_sq|Agachamento com peso do corpo|quadriceps|gluteo|squat|peso|1|cj|Sente para trás e para baixo, calcanhares no chão.',
    'band_sq|Agachamento com elástico|quadriceps|gluteo|squat|elas|1|cj|Pise no elástico e segure nos ombros.',
    'split_bw|Afundo parado|quadriceps|gluteo|lunge|peso|1|cju|Passada longa. Desça o joelho de trás na vertical.',
    'lunge_db|Passada com halteres|quadriceps|gluteo|lunge|halter|1|cju|Carga por halter. Tronco levemente inclinado à frente.',
    'bulgarian|Agachamento búlgaro|quadriceps|gluteo|lunge|halter|2|cju|Pé de trás no banco. Comece sem peso até ter equilíbrio.',
    'ext|Cadeira extensora|quadriceps||knee_ext|maq|1|j|Alinhe o joelho ao eixo da máquina. Segure um instante no topo.',
    'band_ext|Extensão de joelho com elástico|quadriceps||knee_ext|elas|1|j|Elástico preso atrás, extensão lenta.',

    // Posterior de coxa e glúteos
    'curl_lie|Mesa flexora|posterior||knee_flex|maq|1||Quadril colado no apoio. Volte devagar.',
    'curl_sit|Cadeira flexora|posterior||knee_flex|maq|1||Trave bem o apoio da coxa antes de começar.',
    'curl_stand|Flexora em pé|posterior||knee_flex|maq|1|u|Tronco parado; só o joelho se move.',
    'band_curl|Flexão de joelho com elástico|posterior||knee_flex|elas|1||Deitado de bruços, elástico preso aos tornozelos.',
    'slide_curl|Flexora deslizante no chão|posterior|gluteo|knee_flex|peso|1||Calcanhares sobre um pano em piso liso, quadril elevado.',
    'rdl_db|Stiff com halteres|posterior|gluteo,lombar|hinge|halter|1|cl|Quadril vai para trás, coluna neutra, joelhos semiflexionados.',
    'rdl_bar|Stiff com barra|posterior|gluteo,lombar|hinge|barra|2|cl|Barra rente às pernas. Pare antes de a coluna arredondar.',
    'deadlift|Levantamento terra|posterior|gluteo,lombar,quadriceps|hinge|barra|2|cl|Empurre o chão. Barra junto ao corpo do início ao fim.',
    'back_ext|Extensão lombar no banco 45°|posterior|gluteo,lombar|hinge|peso|1|l|Suba só até alinhar o corpo, sem arquear.',
    'pull_thru|Pull-through na polia|posterior|gluteo|hinge|cabo|1|c|De costas para a polia, estenda o quadril sem usar os braços.',
    'band_gm|Bom dia com elástico|posterior|gluteo,lombar|hinge|elas|1|l|Elástico sob os pés e atrás do pescoço, quadril para trás.',
    'hip_thrust|Elevação pélvica com barra|gluteo|posterior|hip_ext|barra|2|c|Queixo recolhido. No topo, costelas baixas e glúteos contraídos.',
    'hip_machine|Elevação pélvica na máquina|gluteo|posterior|hip_ext|maq|1|c|Apoie bem as escápulas e estenda o quadril por completo.',
    'glute_br|Ponte de glúteos|gluteo|posterior|hip_ext|peso|1|c|Pés perto do quadril. Segure um instante no topo.',
    'hip_db|Elevação pélvica com halter|gluteo|posterior|hip_ext|halter|1|cm|Halter sobre o quadril, costas apoiadas no banco.',
    'kickback|Glúteo na polia|gluteo||hip_ext|cabo|1|u|Tronco estável; não arqueie a lombar para subir mais.',
    'abd|Cadeira abdutora|gluteo||abduction|maq|1||Abra com controle e não deixe as placas baterem.',
    'band_abd|Abdução com elástico|gluteo||abduction|elas|1||Elástico acima dos joelhos, passos curtos para o lado.',
    'add|Cadeira adutora|adutores||adduction|maq|1||Feche sem impulso.',

    // Peito
    'chest_m|Supino na máquina|peito|triceps,ombro_ant|push_h|maq|1|c|Ajuste o banco para as mãos na linha do meio do peito.',
    'bench_db|Supino reto com halteres|peito|triceps,ombro_ant|push_h|halter|1|c|Carga por halter. Cotovelos a cerca de 45 graus do tronco.',
    'bench_bar|Supino reto com barra|peito|triceps,ombro_ant|push_h|barra|2|co|Sempre com apoio ou travas. Barra toca o peito sem quicar.',
    'pushup|Flexão de braços|peito|triceps,ombro_ant|push_h|peso|1|c|Corpo em linha reta. Desça o peito perto do chão.',
    'pushup_knee|Flexão com joelhos apoiados|peito|triceps,ombro_ant|push_h|peso|1|c|Quadril alinhado com o tronco.',
    'band_press|Supino com elástico|peito|triceps,ombro_ant|push_h|elas|1|c|Elástico preso atrás, empurre à frente.',
    'inc_m|Supino inclinado na máquina|peito|ombro_ant,triceps|push_i|maq|1|c|Escápulas apoiadas e para trás.',
    'inc_db|Supino inclinado com halteres|peito|ombro_ant,triceps|push_i|halter|1|c|Banco entre 30 e 45 graus.',
    'inc_bar|Supino inclinado com barra|peito|ombro_ant,triceps|push_i|barra|2|co|Com apoio ou travas. Desça na parte alta do peito.',
    'pushup_dec|Flexão com pés elevados|peito|ombro_ant,triceps|push_i|peso|2|c|Pés no banco, abdômen firme.',
    'pec|Peck deck|peito|ombro_ant|fly|maq|1||Cotovelos levemente flexionados. Aperte no fim sem bater.',
    'cross|Crossover na polia|peito|ombro_ant|fly|cabo|1||Mesmo ângulo de cotovelo do início ao fim.',
    'fly_db|Crucifixo com halteres|peito|ombro_ant|fly|halter|2|o|Desça só até sentir o alongamento, sem dor no ombro.',
    'band_fly|Crucifixo com elástico|peito|ombro_ant|fly|elas|1||Elástico preso atrás, abraço amplo.',

    // Costas
    'pulld|Puxada frontal aberta|costas|biceps,ombro_post|pull_v|cabo|1|c|Puxe os cotovelos para baixo; barra até o queixo ou o peito.',
    'pulld_n|Puxada com triângulo|costas|biceps|pull_v|cabo|1|c|Peito alto, sem jogar o tronco para trás.',
    'pulld_m|Puxada articulada|costas|biceps|pull_v|maq|1|c|Trave as pernas e comece pelo movimento das escápulas.',
    'pullup_as|Barra fixa com elástico de apoio|costas|biceps|pull_v|elas|2|co|Elástico preso na barra, sob o joelho.',
    'pullup|Barra fixa|costas|biceps|pull_v|peso|2|co|Saia do braço estendido e leve o queixo acima da barra.',
    'band_pulld|Puxada com elástico|costas|biceps|pull_v|elas|1|c|Elástico preso no alto, ajoelhado.',
    'row_cable|Remada baixa na polia|costas|biceps,ombro_post|pull_h|cabo|1|c|Junte as escápulas sem balançar o tronco.',
    'row_m|Remada na máquina com apoio|costas|biceps,ombro_post|pull_h|maq|1|c|Peito no apoio o tempo todo.',
    'row_db|Remada unilateral com halter|costas|biceps,ombro_post|pull_h|halter|1|cum|Apoie a mão no banco e leve o cotovelo ao quadril.',
    'row_inc|Remada no banco inclinado|costas|biceps,ombro_post|pull_h|halter|1|c|Peito apoiado no banco a 30 graus.',
    'row_bar|Remada curvada com barra|costas|biceps,ombro_post,lombar|pull_h|barra|2|cl|Tronco fixo, coluna neutra.',
    'band_row|Remada com elástico|costas|biceps,ombro_post|pull_h|elas|1|c|Elástico preso à frente ou nos pés.',
    'pulldown_str|Pulldown com braços estendidos|costas||pull_v|cabo|1||Cotovelos quase estendidos, leve a barra às coxas.',

    // Ombros
    'press_m|Desenvolvimento na máquina|ombro_ant|triceps,ombro_lat|push_v|maq|1|co|Comece com as mãos na altura das orelhas.',
    'press_db|Desenvolvimento com halteres|ombro_ant|triceps,ombro_lat|push_v|halter|1|co|Banco com encosto. Não arqueie a lombar.',
    'press_bar|Desenvolvimento com barra|ombro_ant|triceps,ombro_lat|push_v|barra|2|col|Glúteos e abdômen firmes, barra sobe rente ao rosto.',
    'pike|Flexão em V invertido|ombro_ant|triceps,ombro_lat|push_v|peso|2|co|Quadril alto, cabeça desce entre as mãos.',
    'band_shp|Desenvolvimento com elástico|ombro_ant|triceps,ombro_lat|push_v|elas|1|co|Pise no elástico e empurre para cima.',
    'lat_db|Elevação lateral com halteres|ombro_lat||lat_raise|halter|1||Suba até a linha dos ombros, sem impulso.',
    'lat_m|Elevação lateral na máquina|ombro_lat||lat_raise|maq|1||Cotovelos no apoio, ombros longe das orelhas.',
    'lat_cable|Elevação lateral na polia|ombro_lat||lat_raise|cabo|1|u|Polia baixa, braço quase estendido.',
    'lat_band|Elevação lateral com elástico|ombro_lat||lat_raise|elas|1||Pise no elástico e suba até a linha dos ombros.',
    'rear_m|Crucifixo inverso na máquina|ombro_post|costas|rear_delt|maq|1||Peito no apoio, abra com os cotovelos.',
    'face|Face pull na polia|ombro_post|costas|rear_delt|cabo|1||Puxe na direção do rosto com os cotovelos altos.',
    'rear_db|Crucifixo inverso com halteres|ombro_post|costas|rear_delt|halter|1||Tronco inclinado, cargas leves.',
    'band_apart|Afastamento com elástico|ombro_post|costas|rear_delt|elas|1||Braços à frente, afaste até o peito.',
    'ytw|Elevação em Y deitado|ombro_post|costas|rear_delt|peso|1||Deitado de bruços, sem carga, movimento lento.',

    // Braços
    'curl_bar|Rosca direta com barra|biceps|antebraco|curl|barra|1||Cotovelos junto ao corpo, sem balanço.',
    'curl_db|Rosca alternada com halteres|biceps|antebraco|curl|halter|1||Gire o punho ao subir.',
    'curl_ham|Rosca martelo|biceps|antebraco|curl|halter|1||Palmas voltadas uma para a outra.',
    'curl_scott|Rosca Scott na máquina|biceps||curl|maq|1||Braços apoiados; não tire o cotovelo do apoio.',
    'curl_cable|Rosca na polia baixa|biceps|antebraco|curl|cabo|1||Tensão contínua, desça devagar.',
    'curl_band|Rosca com elástico|biceps|antebraco|curl|elas|1||Pise no elástico, cotovelos parados.',
    'tri_rope|Tríceps na polia com corda|triceps||tri_ext|cabo|1||Abra a corda no fim, cotovelos parados.',
    'tri_bar|Tríceps na polia com barra|triceps||tri_ext|cabo|1||Estenda por completo sem usar o tronco.',
    'tri_over|Tríceps acima da cabeça na polia|triceps||tri_ext|cabo|1|o|Cotovelos apontados para frente.',
    'tri_m|Tríceps na máquina|triceps||tri_ext|maq|1||Costas no apoio, empurre até estender.',
    'tri_db|Tríceps francês com halter|triceps||tri_ext|halter|2|om|Um halter com as duas mãos, atrás da cabeça.',
    'tri_band|Tríceps com elástico|triceps||tri_ext|elas|1||Elástico preso no alto.',
    'dip_bench|Mergulho no banco|triceps|peito,ombro_ant|tri_ext|peso|1|o|Desça só até os cotovelos em 90 graus.',

    // Panturrilha
    'calf_m|Panturrilha em pé na máquina|panturrilha||calf|maq|1||Alongue embaixo, pausa no alto.',
    'calf_sit|Panturrilha sentado|panturrilha||calf|maq|1||Amplitude completa, sem quicar.',
    'calf_leg|Panturrilha no leg press|panturrilha||calf|maq|1||Joelhos estendidos sem travar.',
    'calf_bw|Panturrilha em pé no degrau|panturrilha||calf|peso|1||Calcanhar desce além do degrau.',
    'calf_db|Panturrilha com halter|panturrilha||calf|halter|1|um|Um pé por vez no degrau.',

    // Core
    'crunch_m|Abdominal na máquina|abdomen||core_flex|maq|1||Enrole o tronco; não puxe com os braços.',
    'crunch|Abdominal no chão|abdomen||core_flex|peso|1||Tire só as escápulas do chão.',
    'crunch_cable|Abdominal na polia|abdomen||core_flex|cabo|2||Ajoelhado, aproxime costelas e quadril.',
    'leg_raise|Elevação de joelhos suspenso|abdomen||core_flex|peso|2|o|Sem balanço; enrole o quadril no fim.',
    'plank|Prancha|abdomen|lombar|core_anti|peso|1|s|Cotovelos sob os ombros, glúteos contraídos.',
    'side_plank|Prancha lateral|abdomen||core_anti|peso|1|su|Quadril alto, corpo alinhado.',
    'deadbug|Inseto morto|abdomen||core_anti|peso|1||Lombar no chão, braço e perna opostos.',
    'pallof|Pallof press|abdomen||core_anti|cabo|1|u|Resista à rotação enquanto estende os braços.'
  ];

  const LIST = RAW.map(line => {
    const [id, name, m, sec, pattern, eq, lv, flags, tip] = line.split('|');
    return {
      id, name, m, sec: sec ? sec.split(',') : [], pattern, eq, lv: Number(lv),
      comp: flags.includes('c'), timed: flags.includes('s'), uni: flags.includes('u'), one: flags.includes('m'),
      joints: [flags.includes('j') && 'joelho', flags.includes('o') && 'ombro', flags.includes('l') && 'lombar'].filter(Boolean),
      tip
    };
  });

  const api = {
    LIST,
    BY_ID: Object.fromEntries(LIST.map(e => [e.id, e])),
    MUSCLES: {
      peito: 'Peito', costas: 'Costas', quadriceps: 'Quadríceps', posterior: 'Posterior de coxa',
      gluteo: 'Glúteos', ombro_lat: 'Ombro lateral', ombro_ant: 'Ombro anterior', ombro_post: 'Ombro posterior',
      biceps: 'Bíceps', triceps: 'Tríceps', panturrilha: 'Panturrilha', abdomen: 'Abdômen',
      lombar: 'Lombar', adutores: 'Adutores', antebraco: 'Antebraço'
    },
    EQUIP: { maq: 'Máquina', cabo: 'Polia', halter: 'Halteres', barra: 'Barra', peso: 'Peso do corpo', elas: 'Elástico' }
  };

  root.Exercises = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
