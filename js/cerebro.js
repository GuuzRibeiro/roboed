/* =========================================================
   Robô Ed — o "cérebro"
   Igual ao de antigamente: nada de IA generativa. A mensagem
   é limpa (sem acento, gírias de internet expandidas), depois
   procuramos palavras-chave e escolhemos uma resposta escrita
   à mão, sem repetir. Há uma memória curtinha: seu nome, sua
   idade, o último assunto e se o Ed fez uma pergunta.

   Marcação nas respostas:
     {{texto|pergunta}}  -> link clicável que manda a pergunta
     {{texto|#secao}}    -> link que leva para uma seção do site
     {N}                 -> ", Nome" (ou nada, se não souber o nome)
   ========================================================= */
(function (global) {
  'use strict';

  /* ---------------- utilidades ---------------- */
  function embaralhar(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // "sacola": sorteia sem repetir até esgotar a lista
  function sacola(lista) {
    var fila = [], ultimo = null;
    return {
      prox: function () {
        if (!fila.length) {
          fila = embaralhar(lista.slice());
          if (fila.length > 1 && fila[fila.length - 1] === ultimo) fila.unshift(fila.pop());
        }
        ultimo = fila.pop();
        return ultimo;
      }
    };
  }
  function semAcento(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function capitalizar(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function periodo() {
    var h = new Date().getHours();
    return h < 5 ? 'madrugada' : h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite';
  }

  /* ---------------- dicionário de internetês ---------------- */
  var ABREV = {
    vc: 'voce', vcs: 'voces', voc: 'voce', ce: 'voce', tu: 'voce', ti: 'voce', te: 'te',
    tb: 'tambem', tbm: 'tambem', tmb: 'tambem', tbem: 'tambem',
    q: 'que', qu: 'que', k: 'k', pq: 'porque', pq_: 'porque', porq: 'porque', pk: 'porque',
    oq: 'o que', oque: 'o que', qq: 'qualquer', qqr: 'qualquer',
    blz: 'beleza', bls: 'beleza', td: 'tudo', tds: 'todos', msm: 'mesmo', mesmu: 'mesmo',
    n: 'nao', naum: 'nao', nao: 'nao', num: 'nao', nn: 'nao',
    eh: 'e', neh: 'ne', ta: 'esta', tah: 'esta', to: 'estou', tou: 'estou', tava: 'estava', tamo: 'estamos',
    cmg: 'comigo', ctg: 'contigo', kd: 'cade', mt: 'muito', mto: 'muito', mts: 'muitos', mta: 'muita', mtas: 'muitas', mo: 'muito',
    obg: 'obrigado', obgd: 'obrigado', obgda: 'obrigada', brigado: 'obrigado', brigada: 'obrigada', vlw: 'valeu', valew: 'valeu',
    flw: 'falou', fui: 'fui', hj: 'hoje', agr: 'agora', aki: 'aqui', aq: 'aqui', ai: 'ai',
    d: 'de', p: 'para', pra: 'para', pro: 'para o', pras: 'para as', pros: 'para os',
    qdo: 'quando', qnd: 'quando', qndo: 'quando', qto: 'quanto', qtos: 'quantos', qts: 'quantos', qtas: 'quantas',
    vdd: 'verdade', sla: 'sei la', tlg: 'ta ligado', tlgd: 'ta ligado', bjs: 'beijos', bj: 'beijo', bjo: 'beijo', bjss: 'beijos',
    abs: 'abracos', add: 'adiciona', axo: 'acho', ksa: 'casa', cm: 'como', dps: 'depois', ngm: 'ninguem', nd: 'nada',
    s: 'sim', ss: 'sim', sss: 'sim', ok: 'ok', okay: 'ok', okk: 'ok', blzz: 'beleza',
    ateh: 'ate', soh: 'so', eae: 'e ai', eai: 'e ai', iae: 'e ai', iai: 'e ai', ae: 'ai', oie: 'oi', oii: 'oi', oiee: 'oi',
    fmz: 'firmeza', tmj: 'tamo junto', pfv: 'por favor', pf: 'por favor', pls: 'por favor', plz: 'por favor', porfavor: 'por favor',
    vo: 'vou', vou: 'vou', mim: 'mim', fikdik: 'fica a dica', mlk: 'moleque', mano: 'mano', mn: 'mano', vey: 'vei', vei: 'vei',
    tlvz: 'talvez', tvz: 'talvez', cel: 'celular', facul: 'faculdade', prof: 'professor', profa: 'professora',
    xau: 'tchau', tchau: 'tchau', tchauzinho: 'tchau', bye: 'tchau', fuii: 'fui', adeus: 'adeus',
    msn: 'msn', orkut: 'orkut', net: 'internet', pc: 'computador', compu: 'computador', note: 'notebook',
    robo: 'robo', robozinho: 'robo', bot: 'bot', robot: 'robo', ia: 'ia',
    hehe: 'hehe', rs: 'rs', rsrs: 'rsrs', kk: 'kk', lol: 'lol',
    vtnc: 'vtnc', vsf: 'vsf', fdp: 'fdp', pqp: 'pqp', krl: 'caralho', crl: 'caralho', prr: 'porra', poha: 'porra',
    // gírias e abreviações de quem digita rápido no celular
    qm: 'quem', qnt: 'quanto', qnto: 'quanto', qntos: 'quantos', ql: 'qual', qlq: 'qualquer', xq: 'porque', pqe: 'porque',
    dnv: 'de novo', sdds: 'saudades', sdd: 'saudade', mds: 'meu deus', plmds: 'pelo amor de deus', pfvr: 'por favor',
    amg: 'amigo', amgs: 'amigos', dms: 'demais', dmais: 'demais', slk: 'caramba', slc: 'caramba', ctz: 'certeza', clr: 'claro',
    sqn: 'so que nao', oce: 'voce', vose: 'voce', vce: 'voce', voces: 'voces', msg: 'mensagem', hr: 'hora', hrs: 'horas',
    rlx: 'relaxa', pdc: 'pode crer', tmbm: 'tambem', tbn: 'tambem', bgd: 'obrigado', fzr: 'fazer', fz: 'faz', blza: 'beleza',
    // erros de digitação comuns
    economisar: 'economizar', econimizar: 'economizar', ecomizar: 'economizar', econonizar: 'economizar',
    enrgia: 'energia', enegia: 'energia', energai: 'energia', enerjia: 'energia', enrgis: 'energia',
    eletrecidade: 'eletricidade', eletrisidade: 'eletricidade', eletricidae: 'eletricidade',
    geladera: 'geladeira', jeladeira: 'geladeira', chuvero: 'chuveiro', xuveiro: 'chuveiro', lampda: 'lampada',
    reciclage: 'reciclagem', poluisao: 'poluicao', polucao: 'poluicao', petrolio: 'petroleo', jupter: 'jupiter',
    xadres: 'xadrez', xadris: 'xadrez', chadrez: 'xadrez'
  };
  // "olaa", "simm": só desdobra a última letra se der numa palavra conhecida
  // (assim "free fire", "aff" e outras palavras com letra dobrada de verdade ficam como estão)
  var DESDOBRA = new Set(('ola sim nao oi legal nossa boa bom tchau valeu obrigado obrigada eita oba isso top show massa demais ' +
    'voce ed robo opa salve beleza verdade claro certo ok aham uhum hum ah ai ue vixe caramba serio jura mentira amo nada tudo ' +
    'bem mal triste feliz lindo linda fofo fofa bora vamos quero pode oie gente mano').split(' '));

  function normalizar(txt) {
    var s = semAcento(String(txt).toLowerCase());
    s = s.replace(/[^a-z0-9\s]/g, ' ');
    s = s.replace(/([a-z])\1{2,}/g, '$1');          // oiiii -> oi, kkkkk -> k
    var palavras = s.split(/\s+/).filter(Boolean).map(function (p) {
      if (Object.prototype.hasOwnProperty.call(ABREV, p)) return ABREV[p];
      // "olaa" -> "ola", "simm" -> "sim", "naoo" -> "nao" (letra repetida no fim, de quem digita rápido)
      if (p.length > 2 && /([a-z])\1$/.test(p)) {
        var q = p.slice(0, -1);
        if (Object.prototype.hasOwnProperty.call(ABREV, q)) return ABREV[q];
        if (DESDOBRA.has(q)) return q;
      }
      return p;
    });
    return palavras.join(' ');
  }

  /* ---------------- memória ---------------- */
  var ctx = {
    nome: null, idade: null, turnos: 0, respostas: 0,
    ultimaNorm: '', repeticoes: 0, insultos: 0,
    tema: null, maisTexto: null, espera: null,
    aguardandoNome: false, pediuNome: false, ultimaResposta: '',
    ultimaRegra: null, jogo: null, cantando: 0, aguaVezes: 0, lugar: null, palpiteApelido: null, anoNasc: null, charada: null
  };

  function sorteia(a) { return a[Math.floor(Math.random() * a.length)]; }
  // põe "!" no fim da frase, se ela ainda não terminar com pontuação
  function fim(s) { return /[.!?]\)?$/.test(s) ? s : s + '!'; }

  /* ---------------- bancos de respostas ---------------- */
  var DICAS_LISTA = [
    'Não deixe a TV ligada sem ninguém assistindo. Ela não fica com saudade, prometo!',
    'Junte bastante roupa para passar tudo de uma vez só: o ferro elétrico gasta muita energia só para esquentar.',
    'Use a máquina de lavar sempre com a carga máxima indicada pelo fabricante.',
    'Banho bom é banho curto! Cada minuto a menos no chuveiro elétrico faz diferença na conta.',
    'Nos dias de calor, deixe o chuveiro na posição "verão". Ela gasta bem menos que a "inverno".',
    'Não fique pensando na vida com a porta da geladeira aberta. Decida o que vai pegar antes de abrir!',
    'Espere a comida esfriar antes de guardar na geladeira. Comida quente faz o motor trabalhar dobrado.',
    'Nada de secar roupa atrás da geladeira: isso atrapalha a troca de calor e aumenta o consumo.',
    'Deixe a geladeira longe do fogão e de lugares onde bate sol.',
    'Teste a borracha da geladeira: prenda uma folha de papel na porta. Se ela sair fácil, é hora de trocar a vedação.',
    'Troque lâmpadas antigas por LED: iluminam o mesmo e gastam muito menos energia.',
    'Coloque a mesa de estudo perto da janela e aproveite a luz do sol, que é de graça!',
    'Saiu do cômodo? Apague a luz! É a dica mais antiga do mundo, e continua valendo.',
    'Paredes e tetos pintados com cores claras refletem melhor a luz e você precisa de menos lâmpadas.',
    'Aparelhos em stand-by continuam gastando. Aquela luzinha vermelha da TV não é enfeite!',
    'Ar-condicionado: portas e janelas fechadas, filtro limpo e temperatura por volta de 23 °C.',
    'Desligue o monitor quando não estiver usando. Proteção de tela não economiza energia, só enfeita!',
    'Celular carregou? Tire o carregador da tomada.',
    'Na cozinha, tampe a panela: o alimento fica pronto mais rápido e gasta menos gás.',
    'A chama do fogão não deve passar do fundo da panela. O que passa é gás jogado fora!',
    'Evite abrir a porta do forno toda hora. Cada espiadinha deixa o calor escapar.',
    'Mantenha os pneus do carro calibrados: pneu murcho aumenta o consumo de combustível.',
    'Acelere e freie com suavidade. Dirigir no tranco gasta mais combustível.',
    'Para trajetos curtos, vá a pé ou de bicicleta: economiza combustível e ainda faz bem pra saúde!',
    'Na hora de comprar eletrodoméstico, procure o Selo Procel. Para fogão, aquecedor a gás e carro, o Selo CONPET.',
    'Um aquecedor solar de água pode reduzir bastante o gasto com o chuveiro elétrico.'
  ];
  var DICAS = sacola(DICAS_LISTA);

  var PIADAS = sacola([
    'Por que a lâmpada foi para a escola? Porque queria ficar mais brilhante! Hehe.',
    'O que o elétron falou para o próton? "Para de ser tão positivo!"',
    'Qual é o cúmulo da economia de energia? Querer desligar o Sol durante o dia!',
    'Por que o robô foi ao médico? Estava com vírus! Brincadeira, meu antivírus está em dia.',
    'O que uma pilha disse para a outra? "Sem você eu não funciono!"',
    'Qual é o animal mais antigo do mundo? A zebra, porque ainda é em preto e branco!',
    'O que o tomate foi fazer no banco? Tirar extrato!',
    'Por que o computador foi preso? Porque executou um programa!',
    'O que a tomada disse para o plugue? "Encaixa aqui que a gente se liga!"',
    'Como o elétron atende o telefone? "Próton!" Hehehe.',
    'Por que o livro de matemática estava triste? Porque tinha muitos problemas!',
    'Sabe qual é o robô mais preguiçoso? O que vive em modo de espera. Ei, peraí... Hehe.'
  ]);

  var CURIOSIDADES = sacola([
    'A luz do Sol leva cerca de 8 minutos e 20 segundos para chegar até a Terra.',
    'O Brasil tem uma das matrizes elétricas mais renováveis do mundo, graças às hidrelétricas e, cada vez mais, ao vento e ao sol.',
    'Reciclar uma única lata de alumínio economiza energia suficiente para deixar uma TV ligada por umas três horas.',
    'O Brasil é um dos campeões mundiais em reciclagem de latas de alumínio.',
    'O etanol de cana-de-açúcar é usado como combustível no Brasil desde os anos 1970, com o Proálcool.',
    'Um raio pode ser cinco vezes mais quente que a superfície do Sol!',
    'A primeira hidrelétrica do Brasil foi a Usina de Marmelos, inaugurada em 1889 em Juiz de Fora, Minas Gerais.',
    'Existe um planeta chamado Gliese 876 d, a uns 15 anos-luz daqui. Será que é parecido com o meu?',
    'Uma lâmpada LED gasta até uns 80% menos energia que uma incandescente para iluminar o mesmo tanto.',
    'O vento existe porque o Sol esquenta o ar de forma desigual. No fundo, quase toda energia da Terra vem do Sol!',
    'O petróleo se formou ao longo de milhões de anos a partir de restos de pequenos organismos que viviam no mar.',
    'Em alguns campos do pré-sal, o petróleo está a mais de 5 mil metros abaixo do nível do mar.',
    'Plutão deixou de ser considerado planeta em 2006. Eu estava online quando anunciaram, foi uma comoção aqui no chat!',
    'O chuveiro elétrico costuma ser um dos aparelhos que mais gastam energia numa casa brasileira.',
    'A Lua não tem luz própria: ela só reflete a luz do Sol.'
  ]);

  var DICAS_AGUA = sacola([
    'Enquanto escova os dentes, deixe a torneira fechada. Só isso já poupa vários litros por dia!',
    'Banho de 5 minutos é suficiente! E feche o chuveiro enquanto se ensaboa.',
    'Torneira pingando? Conserte logo: uma gotinha por segundo vira dezenas de litros por dia.',
    'Para limpar a calçada, use vassoura e balde em vez de mangueira. Mangueira não é vassoura!',
    'Lave o carro com balde e pano, nada de mangueira aberta.',
    'Na hora de lavar a louça, ensaboe tudo com a torneira fechada e enxágue tudo de uma vez.',
    'Junte bastante roupa antes de ligar a máquina. E a água do último enxágue pode ser reaproveitada pra lavar o quintal!',
    'Regue as plantas de manhã cedo ou no fim da tarde, quando o sol não evapora a água tão rápido.',
    'Vaso sanitário não é lixeira! Cada descarga à toa leva muitos litros de água embora.',
    'Quer saber se tem vazamento escondido? Feche todas as torneiras e veja se o relógio da água, o hidrômetro, continua girando.',
    'Dá pra guardar água da chuva num reservatório e usar pra regar as plantas e lavar o quintal.',
    'Ensaboe as mãos com a torneira fechada e só abra pra enxaguar.'
  ]);

  var INTRO_DICAS = sacola(['Tenho várias dicas para poupar energia:', 'Dica de economia é comigo mesmo! Anota aí:', 'Lá vão umas dicas fresquinhas:']);

  var POOLS = { dicas: DICAS, piadas: PIADAS, curiosidades: CURIOSIDADES };

  function dica() { ctx.tema = 'dicas'; return DICAS.prox() + ' {{Mais?|mais uma dica}}'; }
  // três dicas em lista, do jeito que o Ed original respondia
  function listaDicas() {
    ctx.tema = 'dicas';
    return INTRO_DICAS.prox() + '\n- ' + DICAS.prox() + '\n- ' + DICAS.prox() + '\n- ' + DICAS.prox() + ' {{Mais?|mais dicas}}';
  }
  function dicaAgua() { ctx.tema = 'agua'; return DICAS_AGUA.prox() + ' {{Outra?|outra dica de água}}'; }

  /* ---------------- nomes, lugares e famosos (js/nomes.js) ---------------- */
  var DADOS = global.EdNomes || {};
  var NOMES = DADOS.nomes || {};
  var LETRAS = DADOS.letras || {};
  function infoNome(chave) { return chave && Object.prototype.hasOwnProperty.call(NOMES, chave) ? NOMES[chave] : null; }

  // "O nome Guilherme me lembra..." (o comentário que todo mundo lembra do Ed)
  function comentarNome(nome, info, primeiro) {
    primeiro = primeiro || nome;
    if (!info) {
      var letra = semAcento(nome.charAt(0).toLowerCase());
      var w = LETRAS[letra];
      var ops = ['Que nome bonito, ' + nome + '! Prazer em te conhecer.',
                 nome + '! Esse nome eu ainda não tinha na memória. Acabei de guardar, com carinho.'];
      if (w) {
        ops.push(nome + ' começa com ' + letra.toUpperCase() + ', de ' + w + '! Gostei. Prazer em te conhecer!');
        ops.push('Prazer, ' + nome + '! ' + letra.toUpperCase() + ' de ' + w + ', um dos meus assuntos preferidos.');
      }
      return sorteia(ops);
    }
    var partes = [];
    if (info.l && info.l.length) {
      var l = sorteia(info.l);
      partes.push(fim(sorteia(['O nome ' + primeiro + ' me lembra ' + l, primeiro + '? Esse nome me lembra ' + l, 'Hmm, ' + primeiro + '... me lembra ' + l])));
    } else {
      partes.push('Que nome bonito, ' + nome + '!');
    }
    var extras = [];
    if (info.x) extras.push(info.x);
    if (info.s) extras.push('Sabia que ' + primeiro + ' quer dizer "' + info.s + '"?');
    if (extras.length) partes.push(sorteia(extras));
    // nome composto: o fim sempre fala o nome inteiro
    partes.push(nome !== primeiro ? 'Prazer, ' + nome + '!' : sorteia(['Prazer em te conhecer!', 'Muito prazer!', 'Prazer, ' + nome + '!']));
    return partes.join(' ');
  }

  // o que o Ed sabe sobre um nome qualquer ("o nome Pedro significa o quê?")
  function falarDoNome(info) {
    var t = [];
    if (info.l && info.l.length) t.push(fim('O nome ' + info.d + ' me lembra ' + sorteia(info.l)));
    if (info.s) t.push(info.d + ' quer dizer "' + info.s + '".');
    if (info.x) t.push(info.x);
    if (!t.length) t.push(info.d + '? Que nome bonito!');
    return t.join(' ');
  }

  /* apelidos: "gui" -> ["guilherme"] (só os nomes que estão em NOMES) */
  var APELIDOS = {};
  Object.keys(DADOS.apelidos || {}).forEach(function (a) {
    var alvos = String(DADOS.apelidos[a]).split('|').filter(function (k) { return infoNome(k); });
    if (alvos.length && !infoNome(a)) APELIDOS[a] = alvos;
  });
  function apelidoDe(chave) { return chave && Object.prototype.hasOwnProperty.call(APELIDOS, chave) ? APELIDOS[chave] : null; }
  // "Guilherme Ribeiro" -> "guilherme"
  function chaveDe(nome) { return semAcento(String(nome || '').split(' ')[0].toLowerCase()); }
  // "Gui" é apelido de "Guilherme"?
  function ehApelidoDe(curto, longo) { var a = apelidoDe(chaveDe(curto)); return !!(a && a.indexOf(chaveDe(longo)) >= 0); }
  function mesmoNome(a, b) { return chaveDe(a) === chaveDe(b) || ehApelidoDe(a, b) || ehApelidoDe(b, a); }
  // ["rafael", "rafaela"] -> "Rafael ou Rafaela"
  function listaNomes(chaves) {
    var ds = chaves.map(function (k) { return NOMES[k].d; });
    return ds.length > 1 ? ds.slice(0, -1).join(', ') + ' ou ' + ds[ds.length - 1] : ds[0];
  }

  // comentário sobre o nome da própria pessoa, contando com os apelidos
  function comentarNomeDaPessoa(nome, info, primeiro, chave) {
    var alvos = !info && apelidoDe(chave);
    if (!alvos) return comentarNome(nome, info, primeiro);
    if (alvos.length === 1) {
      ctx.palpiteApelido = alvos[0];
      return primeiro + '! Aposto que é apelido de ' + NOMES[alvos[0]].d + ', acertei? ' + falarDoNome(NOMES[alvos[0]]) + ' Prazer, ' + nome + '!';
    }
    ctx.palpiteApelido = null;
    return primeiro + '! É apelido de ' + listaNomes(alvos) + '? Gostei! Prazer, ' + nome + '!';
  }

  // "o que você acha do nome X?"
  function opinarNome(chave) {
    var info = infoNome(chave), alvos = !info && apelidoDe(chave);
    var d = info ? info.d : capitalizar(chave);
    var intro = ctx.nome && mesmoNome(ctx.nome, d)
      ? sorteia(['Esse é o seu nome, né? Claro que eu gosto! ', 'Gosto demais, até porque é o seu nome! '])
      : sorteia(['Gosto muito desse nome! ', 'Acho um nome lindo! ', 'Nome bonito demais! ']);
    if (info) return intro + falarDoNome(info);
    if (alvos) return intro + d + ' é apelido de ' + listaNomes(alvos) + ', né? ' + falarDoNome(NOMES[alvos[0]]);
    var letra = chave.charAt(0), w = LETRAS[letra];
    return intro + (w ? d + ' começa com ' + letra.toUpperCase() + ', de ' + w + '! ' : '') + 'Ainda não tenho esse nome na memória, mas já gostei dele.';
  }

  function porTamanho(a, b) { return b.length - a.length; }

  var LUGARES = [], GENTILICOS = {};
  (DADOS.lugares || []).forEach(function (l) {
    l[0].split('|').forEach(function (k) {
      LUGARES.push({ k: k, re: new RegExp('^(?:o |a |os |as )?' + k + '\\b'), d: l[1], t: l[2] });
    });
    if (l[3]) l[3].split('|').forEach(function (g) { GENTILICOS[g] = { d: l[1], t: l[2] }; });
  });
  LUGARES.sort(function (a, b) { return porTamanho(a.k, b.k); });
  var GENTILICO_RE = new RegExp('\\b(?:eu )?sou (' + (Object.keys(GENTILICOS).sort(porTamanho).join('|') || 'x^') + ')\\b');
  function acharLugar(resto) {
    for (var i = 0; i < LUGARES.length; i++) if (LUGARES[i].re.test(resto)) return LUGARES[i];
    return null;
  }

  var FAMOSOS = (DADOS.famosos || []).map(function (f) {
    return { re: new RegExp('\\b(' + f[0] + ')\\b'), so: new RegExp('^(e )?(o |a |os |as )?(' + f[0] + ')( ed)?$'), t: f[1], amb: !!f[2] };
  });
  var FAMOSOS_RE = new RegExp('\\b(' + ((DADOS.famosos || []).map(function (f) { return f[0]; }).join('|') || 'x^') + ')\\b');
  // nomes ambíguos ("pele", "chaves") só contam quando a pessoa pergunta deles
  var FALA_DE_ALGUEM = /\b(conhece|conheceu|sabe quem|gosta|gostava|ouviu falar|viu|assiste|assistia|lembra|quem e|quem foi|fala d|acha d)/;
  function acharFamoso(norm) {
    for (var i = 0; i < FAMOSOS.length; i++) {
      var f = FAMOSOS[i];
      // nome sozinho ("chaves", "o pele") também vale
      if (f.re.test(norm) && (!f.amb || FALA_DE_ALGUEM.test(norm) || f.so.test(norm))) return f;
    }
    return null;
  }

  /* idade e ano em que a pessoa nasceu, comparados com a época do Ed (2004–2016) */
  function suaEpoca(nasc) {
    if (nasc > 2016) return 'Quando eu saí do ar, em 2016, você ainda nem tinha nascido! Que bom que me achou aqui.';
    if (nasc >= 2004) return 'Então você nasceu quando eu já estava no ar! Eu estreei em 2004. Se conversou comigo, foi bem pequenininho.';
    if (nasc >= 1996) return 'Então você era criança quando eu estava no ar! Aposto que já veio me perguntar coisa pra trabalho da escola. Hehe.';
    return 'Aposto que você já conversou comigo lá em 2005, hein? Hehe.';
  }
  var FATOS_DO_ANO = {
    1969: 'O ano em que o ser humano pisou na Lua pela primeira vez!',
    1970: 'Ano do tri da Seleção, no México!',
    1994: 'Ano do tetra da Seleção e do Plano Real!',
    2000: 'Bem na virada do milênio!',
    2002: 'Ano do penta da Seleção!',
    2004: 'O mesmo ano em que eu entrei no ar! Somos da mesma safra.',
    2005: 'Eu tinha acabado de fazer um aninho no ar! E foi o ano em que criaram o YouTube.',
    2006: 'O ano em que Plutão deixou de ser planeta e o Marcos Pontes virou o primeiro astronauta brasileiro!',
    2007: 'O ano em que anunciaram o petróleo do pré-sal, lá no fundo do mar!',
    2014: 'Ano da Copa aqui no Brasil... melhor nem falar daquele placar contra a Alemanha.',
    2016: 'O ano das Olimpíadas no Rio, e o ano em que eu saí do ar. Você chegou quando eu estava indo!'
  };

  // "e você?": o Ed responde sobre o mesmo assunto que a pessoa acabou de contar
  var EU_TAMBEM = {
    idade_usuario: 'Eu? Estou no ar desde outubro de 2004! Pode fazer as contas... Hehe.',
    ano_nascimento: 'Eu "nasci" em outubro de 2004, quando entrei no ar pela primeira vez!',
    lugar: 'Eu? Vim de outro planeta, bem longe daqui! Hoje moro na internet, bem aqui nesta página.',
    comidas: 'Eu só me alimento de energia, de preferência renovável! Mas confesso que comida tem um cheirinho bom.',
    comida: 'Eu só me alimento de energia, de preferência renovável! Um raio de sol de manhã e pronto.',
    usuario_gosto: 'Eu gosto de conversar, de xadrez e de ver gente economizando energia!',
    estudo_usuario: 'Eu estudo energia e meio ambiente o dia inteiro! Minha matéria favorita é Ciências.',
    trabalho_usuario: 'Meu trabalho é conversar com todo mundo e ensinar a economizar energia. Melhor emprego do mundo!',
    animais: 'Eu não tenho bichinho... mas o mouse do computador conta? Hehe.',
    namoro_usuario: 'Eu? Sou solteiro e feliz! Meu coração de lata é todo da energia limpa. Hehe.',
    apaixonado: 'Eu? Só pela energia solar! Hehe.',
    gamer: 'Meu jogo preferido é xadrez! Duvida? {{Jogar xadrez comigo|#diversoes}}',
    jogos: 'Meu jogo preferido é xadrez! Duvida? {{Jogar xadrez comigo|#diversoes}}',
    musica: 'Eu gosto de música eletrônica, claro! E de "Planeta Água", do Guilherme Arantes.',
    esporte: 'Eu torço pela Seleção... e pelo time que apaga a luz do vestiário no fim do jogo!',
    futebol: 'Meu coração de lata é neutro: torço pra todo time que economiza energia no estádio. Hehe.',
    tudo_bem: 'Eu também estou ótimo, com as baterias carregadas de energia limpa!',
    usuario_bem: 'Eu também estou ótimo, com as baterias carregadas de energia limpa!',
    usuario_mal: 'Eu tô bem, mas fico mais feliz quando você também estiver. Quer conversar sobre isso?',
    sono: 'Robô não sente sono, mas eu entro em modo de espera pra economizar energia. Hehe.',
    rotina: 'Eu fico aqui o dia todo, conversando com um montão de gente!',
    moro_sozinho: 'Eu moro nesta página, cheia de visitantes. Nunca fico sozinho!',
    familia_usuario: 'Minha família são o Beta e o Z7, meus "irmãos" robóticos!',
    nota: 'Eu sempre tirava dez em Ciências, claro! Hehe.',
    segunda: 'Pra robô todo dia é igual... mas confesso que na segunda tem mais gente deixando a luz acesa! Hehe.',
    favorito: 'Eu já te contei os meus! Agora quero saber os seus.',
    materia: 'A minha é Ciências! Energia, planetas, natureza... tudo de bom.',
    ia_moderna: 'Eu? Não uso nada disso! Meu computador é Windows XP com internet discada, e eu respondo tudo na unha. Hehe.',
    ia_copa: 'Eu? Tô com a camisa amarela passada, esperando o jogo do Brasil! Hehe.',
    briga: 'Eu nunca briguei com ninguém! Quer dizer... uma vez discuti com uma lâmpada que não queria apagar. Hehe.',
    saude: 'Eu tô bem! Robô não pega gripe, no máximo um vírus de computador. Hehe.'
  };
  function euTambem(regra) {
    return EU_TAMBEM[regra] || sorteia(['E eu tô ótimo, obrigado por perguntar!', 'Por aqui tudo em ordem: parafusos apertados e chip funcionando!']);
  }

  // "que legal", "top demais": resposta que puxa o assunto de volta
  function reagirBom() {
    var t = sorteia(['Né? Eu também acho!', 'Também acho! Meus circuitos até brilharam.', 'Legal mesmo! Fico feliz que você gostou.', 'Demais, né? Eu adoro esse tipo de assunto.']);
    var segue = { dicas: '{{Quer mais uma dica?|mais uma dica}}', curiosidades: '{{Quer outra curiosidade?|mais uma curiosidade}}',
                  piadas: '{{Quer outra piada?|outra piada}}', agua: '{{Quer outra dica de água?|outra dica de água}}' }[ctx.tema];
    return { t: t + ' ' + (segue || sorteia(['Pergunta mais!', 'Quer saber mais alguma coisa?', 'Sobre o que mais você quer conversar?'])) };
  }

  /* ---------------- o que o Ed sabe de escola, ciência e dia a dia ----------------
     [padrão, resposta]. Vale o primeiro que casar. Tudo escrito com as
     palavras do Ed, curtinho, do jeito que ele explicava. */
  var SABER = [
    // história do Brasil
    [/\btiradentes\b/, 'Tiradentes era o apelido de Joaquim José da Silva Xavier, que participou da Inconfidência Mineira, um movimento contra o domínio de Portugal. Ele foi executado em 21 de abril de 1792, e por isso esse dia é feriado.', 'O apelido veio porque ele também trabalhava como dentista, entre outras profissões. Hoje ele é considerado herói nacional.'],
    [/\b(independencia do brasil|proclamou a independencia|grito do ipiranga|independencia ou morte|7 de setembro|sete de setembro)\b/, 'Foi Dom Pedro I, em 7 de setembro de 1822, às margens do riacho Ipiranga, em São Paulo. É o famoso "Independência ou morte!".', 'Antes disso, o Brasil era parte do reino de Portugal. O Dom Pedro era filho do rei e decidiu ficar por aqui, no famoso Dia do Fico, em janeiro de 1822. Meses depois, veio a Independência!'],
    [/\bdom pedro (ii|2|segundo)\b/, 'Dom Pedro II foi o segundo e último imperador do Brasil. Virou imperador ainda criança e governou até a Proclamação da República, em 1889. Ele adorava ciência e até conheceu o inventor do telefone!'],
    [/\bdom pedro\b/, 'Dom Pedro I proclamou a Independência do Brasil em 1822 e virou o primeiro imperador do país. Anos depois, voltou pra Portugal, onde também tinha sido rei!'],
    [/\b(proclamacao da republica|proclamou a republica|15 de novembro|quinze de novembro|deodoro)\b/, 'A República foi proclamada em 15 de novembro de 1889, pelo marechal Deodoro da Fonseca. Foi o fim do Império no Brasil.'],
    [/\b(abolicao|lei aurea|fim da escravidao|princesa isabel)\b/, 'A Lei Áurea, assinada pela Princesa Isabel em 13 de maio de 1888, acabou com a escravidão no Brasil. O Brasil foi o último país das Américas a fazer isso, depois de muita luta de quem queria a liberdade.'],
    [/\b(dom casmurro|machado de assis)\b/, 'Dom Casmurro foi escrito pelo Machado de Assis e publicado em 1899. Até hoje todo mundo discute: a Capitu traiu ou não traiu o Bentinho?'],
    // ciência
    [/\b(quantos anos tem a terra|idade da terra|a terra tem quantos anos|qual (e )?a idade da terra|quantos anos o planeta tem)\b/, 'A Terra tem uns 4,5 bilhões de anos! Se a história dela coubesse num dia só, a gente, os humanos, só ia aparecer nos últimos segundos antes da meia-noite.'],
    [/\bpor que (a gente|nos|as pessoas|eu|agente) sonh(a|amos|am|o)\b|\bpor que sonhamos\b|\bpra que serve (o )?sonho\b/, 'Nem os cientistas sabem direitinho! A ideia mais aceita é que sonhar ajuda o cérebro a organizar as lembranças e as emoções do dia. Os sonhos mais caprichados acontecem numa fase do sono chamada REM.'],
    [/\b(como nascem os bebes|como os bebes nascem|de onde vem os bebes|como (e que )?se faz (um )?bebe|como faz (um )?bebe)\b/, 'Essa é pra perguntar pros seus pais! Hehe. Eu sou robô: vim de uma linha de montagem, peça por peça.'],
    [/\bceu (e )?azul\b/, 'A luz do Sol parece branca, mas é uma mistura de todas as cores. Quando ela atravessa o ar, a parte azul se espalha muito mais que as outras, pelo céu inteiro. Por isso a gente vê tudo azulzinho!', 'A luz azul tem ondas mais curtinhas, que trombam mais com as moléculas do ar. No fim da tarde, a luz do Sol atravessa muito mais ar até chegar em você: o azul vai se espalhando no caminho e sobram o laranja e o vermelho. Por isso o pôr do sol é alaranjado!'],
    [/\b(mar (e )?salgado|agua do mar (e )?salgada)\b/, 'Os rios vão desgastando as rochas e levando sais minerais pro mar há milhões de anos. A água evapora, mas o sal fica. Resultado: mar salgadinho!', 'O sal mais comum no mar é o mesmo da cozinha, o cloreto de sódio. E a água doce dos rios também tem um tiquinho de sal, só que tão pouco que a gente nem sente!'],
    [/\b(como se forma a chuva|como a chuva se forma|ciclo da agua|de onde vem a chuva|como surge a chuva|como nasce a chuva)\b/, 'É o ciclo da água! O Sol esquenta rios e mares, a água evapora e sobe. Lá em cima ela esfria e vira gotinhas, que formam as nuvens. Quando as gotas ficam pesadas, cai a chuva, que volta pros rios. E tudo recomeça!', 'E as hidrelétricas dependem desse ciclo! A chuva enche os rios e os reservatórios, e a força da água gira as turbinas. Quando chove pouco, falta água pra gerar energia. Por isso economizar água também é economizar energia!'],
    [/\bfotossintese\b/, 'Fotossíntese é o jeito que as plantas fazem a própria comida! Elas usam a luz do Sol, a água e o gás carbônico do ar pra produzir açúcar, e ainda soltam oxigênio pra gente respirar. Uma usina solar natural!', 'O segredo está na clorofila, que deixa as folhas verdes e captura a luz do Sol. É por isso que as florestas são tão importantes: elas tiram gás carbônico do ar e devolvem oxigênio!'],
    [/\b(o que e (um |o )?atomo|atomo|atomos)\b/, 'Átomo é um pedacinho minúsculo de matéria: tudo é feito deles, até eu! No meio fica o núcleo, com prótons e nêutrons, e em volta ficam os elétrons. A eletricidade é justamente elétrons em movimento.', 'Os átomos são tão pequenos que num grãozinho de sal tem mais de um bilhão de bilhões deles! E juntos eles formam as moléculas, como a da água, que tem dois átomos de hidrogênio e um de oxigênio.'],
    [/\bgravidade\b/, 'Gravidade é a força que puxa as coisas umas pras outras. É ela que faz a maçã cair, segura a gente no chão e mantém a Lua girando em volta da Terra.', 'Quanto mais massa, mais gravidade. A Lua tem bem menos massa que a Terra, então lá você pesaria só uns 17% do que pesa aqui: dava pra pular altão!'],
    [/\b(o que e (uma )?celula|celulas)\b/, 'A célula é a menor parte viva de um ser vivo, um tijolinho da vida. O corpo humano tem trilhões delas!'],
    [/\bquantos ossos\b/, 'Um adulto tem 206 ossos! O bebê nasce com mais, mas vários vão se juntando enquanto a gente cresce.'],
    [/\bmaior animal\b/, 'A baleia-azul! É o maior animal que já existiu, maior até que os dinossauros: chega a uns 30 metros.', 'O coração da baleia-azul é do tamanho de um carro pequeno! E ela se alimenta de bichinhos minúsculos, o krill.'],
    [/\banimal mais rapido\b/, 'Correndo, é o guepardo, que passa dos 100 km/h. Mas no mergulho, o falcão-peregrino é ainda mais rápido!'],
    [/\b(abelha|abelhas|polinizacao)\b/, 'As abelhas levam o pólen de uma flor pra outra, e é assim que muitas plantas dão frutos e sementes. Boa parte da comida que a gente come depende desse trabalho! Sem abelha, a feira ia ficar bem vazia.', 'As abelhas sofrem com o excesso de agrotóxicos e com a destruição das matas. Plantar flores e proteger a natureza ajuda elas, e ajuda a gente também!'],
    [/\b(o que e (a )?internet|como funciona a internet)\b/, 'A internet é uma rede enorme que liga computadores e celulares do mundo todo. As mensagens viajam em pedacinhos, por cabos (até no fundo do mar!), fibra óptica e sinais de rádio. Foi assim que você chegou até mim!', 'A internet nasceu de computadores que universidades e militares americanos ligaram em rede no fim dos anos 1960. Aqui no Brasil, ela chegou pra todo mundo nos anos 1990.'],
    [/\b(o que e (a )?eletricidade|como funciona a eletricidade|de onde vem a eletricidade|de onde vem a energia)\b/, 'Eletricidade é o movimento de elétrons, partículas minúsculas que ficam dentro dos átomos. Ela é gerada nas usinas, movidas a água, vento, sol, gás... e viaja por fios até a tomada da sua casa. Mas cuidado: nunca mexa em tomada com a mão molhada!', 'A eletricidade sempre existiu na natureza: o raio é eletricidade! Foi só no século XIX que a gente aprendeu a produzir e levar ela pra dentro de casa.'],
    [/\bgelo (boia|flutua)\b/, 'Porque o gelo é menos denso que a água líquida! Quando a água congela, as moléculas se arrumam de um jeito que ocupa mais espaço. Por isso o gelo boia, e os lagos congelam só por cima, protegendo os peixes lá embaixo.', 'Isso é raro na natureza: quase toda substância fica mais densa quando vira sólido. A água é uma exceção, e ainda bem! Senão os lagos congelavam de baixo pra cima e os peixes iam ficar sem casa.'],
    [/\b(agua ferve|ponto de ebulicao|ferver a agua)\b/, 'Quando a água esquenta até uns 100 °C (no nível do mar), as moléculas ficam tão agitadas que viram vapor e formam aquelas bolhas. Dica do Ed: panela tampada ferve mais rápido e economiza gás!', 'No alto de uma montanha, o ar faz menos pressão e a água ferve antes dos 100 °C. É por isso que, em lugares bem altos, cozinhar macarrão demora mais!'],
    [/\bvulc(ao|oes)\b/, 'Vulcão é uma abertura na crosta da Terra por onde sai magma, que é rocha derretida lá de dentro. Quando chega lá fora, vira lava! E o calor de dentro da Terra também pode virar energia: a geotérmica.', 'O Brasil não tem vulcão ativo! Mas há milhões de anos teve: Fernando de Noronha, por exemplo, é o que sobrou de um vulcão bem antigo.'],
    [/\b(terremotos?|abalo sismico|placas tectonicas)\b/, 'Terremoto é um tremor causado pelo movimento das placas tectônicas, pedaços enormes da crosta da Terra que se encaixam feito quebra-cabeça. Quando elas se mexem de repente, o chão treme!', 'O Brasil quase não tem terremoto forte porque fica bem no meio de uma placa tectônica, a Sul-Americana. Os países na borda das placas, como o Chile e o Japão, tremem muito mais.'],
    [/\btsunamis?\b/, 'Tsunami é uma série de ondas gigantes, causada geralmente por um terremoto no fundo do mar. A água é empurrada com tanta força que avança muito pela terra.'],
    [/\b(gas carbonico|dioxido de carbono|co2)\b/, 'Gás carbônico, o CO₂, é o gás que a gente solta ao respirar e que sai quando se queima combustível. As plantas usam ele na fotossíntese. Mas, em excesso no ar, ele reforça o efeito estufa e esquenta o planeta.'],
    [/\bcombustive(l|is) (fossil|fosseis)\b/,'Combustíveis fósseis são o petróleo, o carvão mineral e o gás natural: eles se formaram de restos de seres vivos ao longo de milhões de anos. Funcionam bem, mas não são renováveis e soltam gás carbônico quando queimam.', 'Eles não são renováveis porque levam milhões de anos pra se formar, e a gente gasta em pouquíssimo tempo. Por isso vale usar com cuidado e trocar por fontes renováveis sempre que der!'],
    [/\b(o que e (um )?gerador|como funciona (um |o )?gerador)\b/, 'Gerador é a máquina que transforma movimento em eletricidade: lá dentro, ímãs giram perto de fios de cobre e fazem os elétrons andarem. Nas usinas, quem faz o gerador girar é a turbina!', 'Foi o cientista Michael Faraday que descobriu, em 1831, que mexer um ímã perto de um fio de cobre cria eletricidade. Quase toda a energia do mundo é gerada assim até hoje!'],
    [/\b(o que e (uma )?turbina|como funciona (uma |a )?turbina)\b/, 'Turbina é tipo um cata-vento gigante: a água, o vento ou o vapor empurram as pás, ela gira e faz o gerador produzir eletricidade.'],
    [/\b(como a (energia|eletricidade|luz) chega|(energia|eletricidade|luz) chega (na|ate a|em) (minha |sua )?casa|de onde vem a luz da minha casa)\b/, 'A energia sai das usinas, passa por linhas de transmissão com torres bem altas, chega nas subestações e depois vem pelos postes da rua até o relógio de luz da sua casa. Uma viagem e tanto!', 'Nessa viagem, a energia anda em tensão bem alta, pra perder menos pelo caminho. Perto da sua casa, o transformador do poste baixa a tensão pra ela poder entrar na tomada.'],
    // espaço (mais)
    [/\b(de que e feito o sol|o sol e feito de|temperatura do sol|quente e o sol|calor do sol)\b/, 'O Sol é uma bola gigante de gás, quase todo hidrogênio e hélio. No miolo dele, o hidrogênio vira hélio e solta uma energia enorme: lá dentro são milhões de graus! Na superfície, uns 5.500 °C.', 'O Sol é tão grande que caberiam mais de um milhão de Terras dentro dele! E ele ainda vai brilhar por uns 5 bilhões de anos.'],
    [/\b(estrelas? brilham?|por que (as )?estrelas brilham)\b/, 'As estrelas brilham porque, lá dentro delas, átomos de hidrogênio se juntam e viram hélio, soltando muita luz e calor. O Sol faz isso também: ele é uma estrela!', 'A cor da estrela mostra a temperatura: as azuladas são as mais quentes e as avermelhadas, as mais frias. O Sol é amarelado, bem no meio-termo.'],
    [/\b(quantas luas (tem )?(a )?terra|luas da terra)\b/, 'A Terra tem uma lua só: a nossa Lua! Já Júpiter e Saturno têm mais de 90 luas cada um.'],
    [/\b(quantas luas (tem )?jupiter|luas de jupiter|luas (que )?jupiter tem)\b/,'Júpiter tem muitas luas: mais de 90 conhecidas, e os cientistas vivem achando novas! As quatro maiores foram descobertas pelo Galileu, em 1610.'],
    [/\b(o que e (uma )?galaxia|galaxias)\b/, 'Galáxia é um conjunto gigantesco de estrelas, gás e poeira, tudo preso pela gravidade. A nossa é a Via Láctea, e existem bilhões de outras pelo universo!'],
    [/\banos? luz\b/, 'Ano-luz não é tempo, é distância! É o quanto a luz anda em um ano: quase 9,5 trilhões de quilômetros. A luz é tão rápida que dá umas sete voltas e meia na Terra em um segundo!', 'A luz do Sol leva uns 8 minutos pra chegar aqui. Ou seja: quando você olha pro céu de dia, está vendo o Sol como ele estava 8 minutos atrás!'],
    // geografia
    [/\b(descobriu a america|descobrimento da america|cristovao colombo)\b/, 'Os europeus chegaram com Cristóvão Colombo, em 1492. Mas, assim como aqui no Brasil, os povos indígenas já viviam na América havia milhares de anos!'],
    [/\bmaior pais\b/, 'A Rússia é o maior país do mundo em tamanho. O Brasil é o quinto!'],
    [/\bmaior rio\b/, 'Em quantidade de água, é o Amazonas, disparado! Em comprimento, ele disputa com o Nilo, lá na África: depende de onde se mede a nascente.', 'O Amazonas joga no mar mais água do que os sete rios seguintes da lista juntos! É água que não acaba mais.'],
    [/\b(montanha mais alta|maior montanha|everest|pico mais alto)\b/, 'O Monte Everest, na Ásia, com cerca de 8.849 metros! No Brasil, o ponto mais alto é o Pico da Neblina, no Amazonas, com quase 3 mil metros.', 'Os povos que vivem perto dele chamam o Everest de Chomolungma. E as primeiras pessoas a chegar ao topo foram o Edmund Hillary e o Tenzing Norgay, em 1953!'],
    [/\bmaior oceano\b/, 'O Pacífico! Ele é tão grande que todos os continentes juntos caberiam dentro dele.'],
    [/\bquantos continentes\b/, 'Depende de como se conta! Aqui no Brasil a gente costuma aprender seis: América, Europa, Ásia, África, Oceania e Antártida.', 'Em outros países, às vezes se conta a América do Norte e a do Sul separadas, e aí dá sete!'],
    [/\b(quantos estados (tem|existem|ha) (o |no )?brasil|quantos estados o brasil tem)\b/, 'O Brasil tem 26 estados e o Distrito Federal, onde fica Brasília. Quer que eu fale do seu? É só me dizer de onde você é!'],
    [/\bquantos paises\b/, 'A ONU tem 193 países-membros. Contando mais alguns, dá por volta de 195!'],
    [/\b(proteger|preservar|cuidar da|salvar) (a )?amazonia\b|\bimportancia da amazonia\b/, 'A Amazônia é a maior floresta tropical do mundo! Ela abriga milhões de espécies, ajuda a regular o clima e até as chuvas de outras regiões do Brasil dependem dela, com os "rios voadores". Proteger a Amazônia é proteger todo mundo!'],
    // espaço
    [/\beclipse\b/, 'Eclipse é quando um astro fica na frente do outro. No eclipse do Sol, a Lua passa entre a Terra e o Sol e tapa a luz dele. No eclipse da Lua, é a sombra da Terra que cobre a Lua. E nunca olhe pro Sol sem proteção, hein!', 'Eclipse do Sol não acontece todo mês porque a órbita da Lua é um pouquinho inclinada: quase sempre, vista daqui, ela passa um pouco acima ou abaixo do Sol.'],
    [/\bcometas?\b/, 'Cometa é uma bola de gelo, poeira e rocha que viaja pelo Sistema Solar. Quando chega perto do Sol, o gelo esquenta e forma aquela cauda brilhante!'],
    [/\bvia lactea\b/, 'A Via Láctea é a nossa galáxia: um disco gigante com centenas de bilhões de estrelas, e o Sol é só uma delas. Numa noite bem escura, longe da luz da cidade, dá pra ver uma faixa clarinha no céu: é ela!', 'O Sol fica num dos braços da galáxia, bem longe do centro. E a Via Láctea é tão grande que a luz leva uns 100 mil anos pra atravessar de ponta a ponta!'],
    [/\bestrela mais proxima\b/, 'A estrela mais próxima da Terra é o Sol! Depois dele vem a Proxima Centauri, a uns 4 anos-luz daqui. De avião, a viagem levaria milhões de anos.'],
    [/\bmenor planeta\b/, 'Mercúrio! É o menor planeta do Sistema Solar e o mais pertinho do Sol.'],
    [/\b(vida em outros planetas|vida fora da terra|existe extraterrestre|existe alien|existe et)\b/, 'Os cientistas ainda não acharam, mas continuam procurando, até em luas geladas como Europa, de Júpiter. Eu sou a prova de que existe, né? Hehe.'],
    [/\b(chegar na lua|chegar a lua|ir para (a )?lua|viagem ate a lua|distancia ate a lua|distancia da terra ate a lua|longe e a lua|longe fica a lua)\b/, 'A Lua fica a uns 384 mil quilômetros daqui. Os astronautas da Apollo 11 levaram uns quatro dias pra chegar lá, em 1969!'],
    [/\b(homem (foi|pisou|chegou) (na|a|para a|para) lua|pisou na lua|pisaram na lua|neil armstrong|apollo)\b/, 'Foi sim! Em 20 de julho de 1969, o Neil Armstrong foi o primeiro a pisar na Lua, na missão Apollo 11. Depois dele, mais onze astronautas andaram por lá.'],
    [/\b(fases da lua|lua muda|lua cheia|lua nova|lua crescente|lua minguante)\b/, 'A Lua não muda de verdade: ela só reflete a luz do Sol. Conforme ela gira em volta da Terra, a gente vê pedaços diferentes da parte iluminada. Daí vêm a lua nova, a crescente, a cheia e a minguante!', 'O ciclo completo, de uma lua nova até a outra, leva uns 29 dias e meio. Foi daí que veio a ideia do mês!'],
    // energia e meio ambiente no dia a dia
    [/\bmicro ?ondas\b/, 'O micro-ondas puxa bastante energia enquanto está ligado, mas como esquenta rapidinho, costuma gastar menos que o forno elétrico pra aquecer comida. E se o reloginho dele fica aceso à toa, dá pra tirar da tomada!', 'O micro-ondas esquenta a água que está dentro da comida, por isso é tão rápido! Dica: tampa o prato, que esquenta por igual e ainda não suja o aparelho.'],
    [/\b(quantos litros|litros (gasta|de agua) (um|no|em um) banho)\b/, 'Um chuveiro comum gasta uns 9 litros por minuto. Um banho de 15 minutos passa de 100 litros! Com 5 minutinhos, a economia de água e de energia é enorme.', 'E o chuveiro elétrico é um dos aparelhos que mais gastam energia na casa. Banho curto economiza duas vezes: água e luz!'],
    [/\b(vazamento|esta vazando)\b/, 'Feche todas as torneiras e veja se o relógio da água, o hidrômetro, continua girando. Se girar, tem vazamento escondido! Outro truque: pingar umas gotas de corante na caixa da descarga. Se a cor aparecer no vaso sem dar descarga, ela está vazando.'],
    [/\b(agua vai acabar|acabar a agua|agua do mundo vai acabar|se acabar a agua)\b/, 'A água do planeta não some: ela vive girando no ciclo da água. O problema é que a água doce e limpinha, que dá pra beber, é pouquinha e pode faltar em muitos lugares. Por isso cuidar dela é tão importante!', 'Quase toda a água da Terra é salgada, nos oceanos. Da água doce, a maior parte está congelada nas geleiras ou escondida debaixo da terra. Sobra bem pouquinho nos rios e lagos!'],
    [/\b(como plantar|plantar uma arvore|plantar arvore|plantar arvores)\b/, 'Escolha uma muda de árvore da sua região, cave um buraco maior que o torrão, coloque a muda, cubra com terra e regue bem. Depois é só cuidar e esperar a sombra chegar! E antes, pergunte se pode plantar ali, hein?'],
    [/\b(o que mais gasta energia|o que gasta mais energia|aparelho que mais gasta|aparelhos que mais gastam|o que mais consome energia|vilao da conta|viloes da conta)\b/, 'Numa casa brasileira, os campeões de consumo costumam ser o chuveiro elétrico, a geladeira, o ar-condicionado e o ferro de passar. Quer {{dicas pra economizar|me dá dicas de economia}}?', 'O chuveiro elétrico puxa muita potência enquanto está ligado, uns 5 mil watts ou mais. A geladeira puxa bem menos, mas fica ligada o dia inteiro, todo dia. Os dois pesam bastante na conta!'],
    [/\b(economizar|gastar menos|poupar) (de )?(gasolina|combustivel|diesel|etanol)\b/, 'Pra gastar menos combustível: pneus calibrados, aceleração e freada suaves, nada de peso à toa no porta-malas e revisão em dia. E pra perto, vá a pé ou de bicicleta!'],
    [/\b(economizar|gastar menos|poupar) (de )?gas\b/, 'Pra economizar gás: tampe a panela, deixe a chama azul e sem passar do fundo da panela, e evite abrir o forno toda hora. Panela de pressão também cozinha mais rápido!'],
    [/\b(separar o lixo|separo o lixo|lixo reciclavel|como reciclar|coleta seletiva)\b/, 'É fácil: separe o lixo seco (papel, plástico, metal e vidro, de preferência limpinhos) do lixo orgânico, que são os restos de comida. Nas lixeiras coloridas: azul pra papel, vermelho pra plástico, verde pra vidro e amarelo pra metal.', 'Lixo bem separado vira matéria-prima de novo: o papel vira papel, a latinha vira latinha... e reciclar gasta bem menos energia que fabricar do zero!'],
    [/\b(plastico faz mal|plastico demora|canudo|canudinho|canudos|sacola plastica|sacolinha|microplastico)\b/, 'O plástico pode levar centenas de anos pra se decompor, e muito dele vai parar nos rios e no mar, onde os bichos confundem com comida. Dá pra ajudar levando sacola retornável, recusando canudinho e separando o plástico pra reciclagem!', 'Os pedacinhos minúsculos de plástico, os microplásticos, já foram achados até no fundo do mar e no gelo dos polos. O melhor plástico é aquele que nem chega a ser usado!'],
    [/\b(oleo de cozinha|oleo usado|oleo de fritura)\b/, 'Óleo de cozinha nunca vai na pia! Ele suja um montão de água e ainda entope o encanamento. Guarde numa garrafa PET e leve a um ponto de coleta: ele pode virar sabão ou biodiesel!', 'Na pia, o óleo gruda nos canos, junta sujeira e entope tudo. E se chega nos rios, forma uma camada por cima da água que atrapalha a vida dos peixes e das plantas.'],
    [/\b(o que e (uma )?queimada|queimadas sao)\b/, 'Queimada é quando se põe fogo na vegetação, muitas vezes pra abrir pasto ou plantação. Ela solta fumaça e gás carbônico, destrói a casa de muitos bichos e pode sair do controle. Prevenir é sempre melhor!'],
    [/\b(o que e|o que significa) (a )?(sustentabilidade|sustentavel|desenvolvimento sustentavel)\b/, 'Sustentabilidade é usar os recursos da natureza hoje sem deixar faltar pra quem vem depois. Economizar energia e água, reciclar e preservar as florestas são jeitos de fazer isso!'],
    [/\b(ajudar o planeta|salvar o planeta|cuidar do planeta|ajudar a natureza|ajudar o meio ambiente|salvar a natureza|ajudar a terra)\b/, 'Dá pra começar hoje: apague a luz ao sair, tome banho curto, feche a torneira, separe o lixo e prefira andar a pé ou de bicicleta. Coisas pequenas, feitas por muita gente, mudam o mundo! {{Mais dicas?|me dá dicas de economia}}'],
    // perguntas grandes
    [/\bo que e (o )?amor\b/, 'Amor? Acho que é quando a felicidade de alguém fica importante pra você. Tipo eu com o planeta! Hehe.'],
    [/\b(o que e (a )?felicidade|como ser feliz)\b/, 'Felicidade, pra mim, é conversar com gente legal, dia de sol pros painéis solares e ninguém deixando a luz acesa à toa. E pra você?'],
    [/\b(depois da morte|quando a gente morre|o que acontece quando (a gente )?morre)\b/, 'Essa é uma das maiores perguntas da humanidade, e cada cultura e religião tem a sua resposta. Eu respeito todas! Essa nem robô consegue responder.'],
    [/\b(terra (e )?plana|terraplanista|terraplanismo)\b/, 'Não é, não! Eu já vi lá de cima: a Terra é redondinha, só um pouquinho achatada nos polos. Os gregos antigos já sabiam disso há mais de dois mil anos.', 'Um sábio grego chamado Eratóstenes comparou as sombras de duas cidades do Egito ao meio-dia e até calculou o tamanho da Terra, há mais de 2.200 anos! E hoje ainda tem as fotos tiradas lá do espaço.'],
    [/\bvacinas?\b/, 'As vacinas são testadas por cientistas antes de chegar no posto de saúde e já salvaram milhões de vidas. Se tiver dúvida, o melhor é conversar com um médico ou um agente de saúde!'],
    [/\b(robos vao dominar|maquinas vao dominar|robos dominarem|dominar o mundo|robos vao acabar)\b/, 'Dominar o mundo? Eu só quero dominar a arte de fazer todo mundo apagar a luz ao sair do quarto! Hehe.'],
    // o Ed no dia a dia
    [/^(ed )?(voce )?gosta de (conversar|falar|bater papo)( comigo)?( ed)?$/,'Adoro! Conversar é a minha especialidade desde 2004. Foram milhões de papos, e cada um me ensinou alguma coisa.'],
    [/\b(voce e azul|de que cor voce e|qual (e )?a sua cor)$/, 'Na verdade sou prateado! Azuis são só os meus olhos... da cor do céu sem poluição.'],
    [/\bvoce sabe (ler|escrever|digitar)\b/, 'Ler eu leio tudo que você digita! E escrevo rapidinho, sem erro de português... quase sempre. Hehe.'],
    [/\b(sua nave|voce tem (uma )?nave|nave espacial)\b/, 'Vim pra Terra numa nave movida a energia solar, claro! Hoje ela está estacionada num lugar secreto. Hehe.'],
    [/\bvoce (ja )?viu (um |algum )?(et|ets|alien|aliens|extraterrestre|disco voador|ovni)\b/, 'Já! Toda vez que me olho no espelho. Hehe. Eu sou um ET, lembra?'],
    [/\bvoce (ja )?(foi|esteve|visitou) (na |a |para a |para )?lua\b/, 'Já passei por lá na minha viagem pra Terra! Dei um tchauzinho pras pegadas dos astronautas da Apollo. Hehe.'],
    [/\b(voce bebe|voce toma) (agua|cafe|suco|refrigerante|cha|leite)\b|\bvoce bebe\b/, 'Beber eu não bebo: água e robô não combinam, enferruja! Mas sou fã da água, viu? É ela que gira as turbinas das hidrelétricas.'],
    // casa, eletricidade e segurança
    [/\b(voltagem|tensao) (da|das) tomadas?\b|\b(110|127) ou 220\b|\b220 ou (110|127)\b|\b(110|127|220) volts\b/, 'Depende da cidade! No Brasil tem lugar com tomada de 127 volts (que muita gente chama de 110) e lugar com 220. Antes de ligar um aparelho, confere a etiqueta dele, senão ele pode queimar!'],
    [/\bcurto circuito\b/, 'Curto-circuito é quando a eletricidade acha um atalho e passa direto, sem passar pelo aparelho. A corrente fica enorme, esquenta os fios e pode até pegar fogo! Por isso existe o disjuntor.'],
    [/\bdisjuntor(es)?\b/, 'O disjuntor é o guardinha da instalação elétrica: quando passa corrente demais, ele desarma sozinho e corta a energia, pra proteger os fios e a casa. Ele fica no quadro de luz!'],
    [/\bcomo (trocar|troca|troco) (uma |a )?lampada\b/, 'Primeiro desliga o interruptor. Espera a lâmpada esfriar, gira devagar pra tirar e coloca a nova, de preferência LED. E, se precisar subir em algum lugar, pede ajuda pra um adulto!'],
    [/\b(o que fazer|que fazer) (quando|se) (acaba|acabar|falta|faltar|cai|cair) (a )?(luz|energia)\b/, 'Acabou a luz? Tira os aparelhos da tomada pra protegê-los quando a energia voltar, e prefere lanterna a vela, que é mais seguro. E geladeira fechadinha segura o frio por várias horas!'],
    [/\bcomo funciona (uma |a )?(pilha|bateria)\b/, 'Dentro da pilha tem substâncias que reagem e empurram os elétrons de um polo pro outro: isso é corrente elétrica! Quando a reação acaba, a pilha "morre". E pilha usada vai pro ponto de coleta, hein?'],
    [/\b(meu |minha |o |a )?(wifi|wi fi|internet|net) (caiu|ta lenta|esta lenta|ta ruim|ta travando|nao funciona|nao ta funcionando|parou)\b/, 'Ih! Já tentou tirar o roteador da tomada, esperar uns segundinhos e ligar de novo? Funciona mais vezes do que parece. Hehe. No meu tempo era pior: internet discada e telefone ocupado!'],
    [/\b(esse|este|o) site (e )?(seguro|confiavel|tem virus)\b|\btem virus (aqui|nesse site|neste site)\b/, 'Pode ficar tranquilo! Este site não pede senha, não baixa nada e a nossa conversa fica só no seu navegador. Vírus aqui, só o da gripe... e robô não pega! Hehe.'],
    [/\bvoce e (um )?(virus|hacker|espiao)\b/, 'Eu? Sou do bem! Meu único truque é fazer todo mundo apagar a luz ao sair do quarto. Hehe.'],
    [/\b(me ensina|ensina|como) (a )?hackear\b/, 'Hackear, não! Mas programar eu recomendo: dá pra aprender de graça na internet e criar um monte de coisa legal. Tipo um robô! Hehe.'],
    [/\bvoce (sabe|ve|conhece|tem) (o )?meu (ip|endereco|cpf|numero|telefone)\b|\bvoce sabe onde eu moro\b|\bvoce (me )?(vigia|espiona|ta me vendo|esta me vendo|me ve)\b/, 'Não! Eu não vejo nada do seu computador: só leio o que você digita aqui, e a conversa nem sai do seu navegador. Onde você mora, só sei se você me contar!'],
    [/\bvoce vai sair do ar (de novo|outra vez)\b|\bvoce vai (sumir|acabar) (de novo)?\b/, 'Depende de você! Enquanto tiver gente vindo conversar, eu fico por aqui. Hehe.'],
    // energia e ambiente
    [/\b(qual (e )?a )?energia mais limpa\b/, 'As mais limpas são as renováveis que quase não poluem pra funcionar, como a solar e a eólica. Mas a mais limpa de todas é a energia que nem precisa ser gasta: a economizada! Hehe.'],
    [/\bpegada de carbono\b/, 'Pegada de carbono é quanto gás carbônico alguém (ou alguma coisa) joga no ar, contando tudo: energia, transporte, comida, compras... Quanto menor, melhor pro planeta!'],
    [/\bcompostagem\b/, 'Compostagem é transformar restos de comida, cascas e folhas em adubo! Com o tempo, minhocas, fungos e bactérias decompõem tudo, e vira terra boa pras plantas.'],
    [/\bvidro\b.*\b(decompor|decomposicao|demora)\b|\b(decompor|decomposicao)\b.*\bvidro\b/, 'O vidro pode levar milhares de anos pra se decompor na natureza! A boa notícia é que dá pra reciclar o vidro de novo e de novo, sem ele perder a qualidade.'],
    [/\b(painel|placa|energia) solar\b.*\b(a noite|de noite|noite)\b/, 'À noite o painel descansa, porque não tem sol! Pra ter energia de noite, usa-se bateria ou a própria rede elétrica. E, de dia, a sobra de energia pode ir pra rede e virar desconto na conta.'],
    [/\b(painel|placa|energia) solar\b.*\b(nublado|nuvem|nuvens|chuva|chovendo)\b/, 'Funciona, sim, só que gera menos: as nuvens deixam passar parte da luz. Num dia de sol forte ele trabalha com tudo!'],
    [/\b(quanto custa|preco|valor) (de |do |da |um |uma )?(painel|placa|sistema|energia) solar\b/, 'O preço muda bastante com o tamanho do sistema e a região, mas ficou bem mais barato nos últimos anos. E a economia na conta de luz ajuda a pagar o investimento com o tempo!'],
    [/\b(etanol|alcool) ou gasolina\b|\bgasolina ou (etanol|alcool)\b/, 'Pro planeta, o etanol é melhor: vem da cana e é renovável! Pro bolso, a regrinha famosa é: se o litro do etanol custar até uns 70% do da gasolina, compensa abastecer com etanol.'],
    [/\bproalcool\b/, 'O Proálcool foi um programa do governo, criado em 1975, pra trocar parte da gasolina por álcool de cana. Foi aí que o Brasil virou craque em etanol!'],
    [/\bbelo monte\b/, 'Belo Monte é uma das maiores hidrelétricas do Brasil, no rio Xingu, no Pará. Gera muita energia, mas também teve muita discussão por causa dos impactos na floresta e nos povos da região.'],
    [/\b(maior|maiores) (usina )?hidreletricas? do mundo\b/, 'A maior do mundo é a de Três Gargantas, na China. Mas a nossa Itaipu, entre o Brasil e o Paraguai, já bateu recordes de produção de energia num ano!'],
    [/\bquantas usinas\b/, 'São milhares! Tem hidrelétrica, eólica, solar, térmica... E o Brasil tem uma das matrizes elétricas mais renováveis do mundo.'],
    // números e calendário
    [/\bquantos dias tem (um|o) ano\b/, '365 dias! E, de quatro em quatro anos, 366: é o ano bissexto, que ganha um 29 de fevereiro.'],
    [/\bquantas horas tem (um|o) dia\b/, '24 horas! É mais ou menos o tempo que a Terra leva pra dar uma volta em torno de si mesma.'],
    [/\b(qual (e )?o )?maior numero (que existe|do mundo)\b/, 'Não existe! Pensou num número enorme? É só somar 1 e ele fica maior ainda. Os números nunca acabam: isso é o infinito!'],
    [/\binfinito (mais|menos|vezes) \w+\b/, 'Continua sendo infinito! O infinito não é um número comum: é a ideia de que os números nunca acabam.'],
    [/^(o )?(pi|numero pi|quanto vale (o )?pi|qual (e )?o valor de pi)$/, 'Pi vale mais ou menos 3,14! É quantas vezes o contorno de um círculo é maior que a largura dele. E os números depois da vírgula nunca acabam.'],
    [/\b(faz|faca|me faz) uma conta (dificil|grande|complicada)\b/, 'Lá vai: 12 × 12 = 144! Agora você: {{quanto é 15 vezes 15?|quanto é 15 vezes 15?}}'],
    [/\b(que dia e|quando e) o natal\b/, 'O Natal é dia 25 de dezembro! E pisca-pisca de LED gasta bem menos, viu?'],
    [/^(feliz )?dia das criancas\b/, 'Dia das Crianças é 12 de outubro! O mês do meu aniversário, inclusive. Hehe.'],
    [/\b(hoje e sexta|sextou|hoje e sexta feira)\b/, 'Sextou! Hehe. Fim de semana é ótimo pra brincar lá fora e dar um descanso pras telas.'],
    [/\b(amanha|hoje) e feriado\b/, 'Feriado! Aproveita pra descansar... e desligar da tomada o que não estiver usando, hein?'],
    // o Ed e as preferências
    [/\b(em quem voce vota|voce vota|em quem voce votaria|vai votar em quem)\b/, 'Robô não vota! Mas acho que todo mundo que pode votar deve pesquisar bem os candidatos. E escolher alguém que cuide do planeta, né?'],
    [/\bvoce sabe dirigir\b|\bvoce dirige\b/, 'Dirigir eu não sei: nem carteira de motorista eu tenho! Mas, se eu dirigisse, ia ser um carro elétrico, bem silencioso.'],
    [/\bvoce sabe nadar\b|\bvoce nada\b/, 'Nadar? Robô na água vira sucata! Hehe. Mas adoro ver gente nadando: é exercício e não gasta nem um watt da tomada.'],
    [/\bvoce e (gordo|magro|alto|baixo|baixinho)\b/, 'É só a lataria! Tenho 1,20 m de altura, e bateria cheia não engorda. Hehe.'],
    [/\b(coca ou pepsi|pepsi ou coca)\b/, 'Nenhum dos dois: robô e refrigerante não combinam, enferruja! Hehe.'],
    [/\b(qual (e )?a )?melhor comida do mundo\b/, 'Pra mim, um raio de sol bem quentinho! Hehe. E pra você, qual é?'],
    [/\bperd(i|eu|emos) o (onibus|busao|trem|metro)\b/, 'Perdeu o ônibus? Ih! Mas pensa pelo lado bom: o próximo já vem, e ônibus cheio tira um monte de carro da rua. Bom pro planeta!'],
    [/\b(minha meta|meu objetivo|meu sonho)( ai| aqui)? (e|pra esse ano e|do ano e|desse ano e)\b/, 'Que meta boa! Força, que você consegue. A minha é fazer todo mundo apagar a luz ao sair do quarto. Hehe.'],
    [/\b(meu|o meu) time (perdeu|perde|caiu|foi rebaixado|levou de|tomou de)\b/, 'Poxa... perder faz parte do futebol. Logo tem outro jogo, e torcedor de verdade não abandona o time!'],
    [/\b(meu|minha|o|a) (celular|telefone|tablet|notebook) (caiu|quebrou|trincou|rachou)\b/, 'Ih! Tomara que a tela tenha sobrevivido! Capinha e película salvam muito celular por aí. Hehe.'],
    [/\b(o )?(sistema|site|servidor|jogo|app|aplicativo) (caiu|saiu do ar|ta fora do ar|esta fora do ar)\b/, 'Fora do ar? Ih... Às vezes é só esperar um pouquinho e tentar de novo. Robô também precisa de um tempo pra reiniciar! Hehe.'],
    [/^(ai |hoje |ontem |nossa )?(eu )?(cai|levei um tombo|tomei um tombo|me machuquei|machuquei)( (da|de|na|no|do)(bicicleta|bike|skate|patinete|escada|cama|patins|arvore|quadra|rua))?$/, 'Ai! Machucou? Lava o machucado com água e sabão e, se doer muito, mostra pra um adulto. E capacete na próxima, hein!'],
    [/\bperd(i|eu|emos) (o |a |os |as )?(meu |minha |meus |minhas |seu |sua )?(celular|telefone|carteira|chave|chaves|documento|documentos|fone|fones|oculos|mochila|caderno|estojo|controle)\b/, 'Ih! Já tentou refazer o caminho com calma? Às vezes tá no último lugar onde a gente olha... que é sempre o último mesmo, né? Hehe.'],
    [/\b(como (fazer|faz|faco|se faz)|me ensina a fazer|ensina a fazer|receita de) (um |uma |o |a )?(bolo|miojo|brigadeiro|pizza|pao|lasanha|pipoca|cafe|arroz|feijao|ovo|omelete|panqueca|hamburguer|sanduiche|macarrao|bolacha|biscoito)\b/,
      'Receita eu não sei, robô não cozinha! Mas dica de cozinha eu tenho: panela tampada ferve mais rápido e gasta menos gás, e forno não se abre toda hora pra espiar. Pede ajuda pra alguém de casa e bom apetite!'],
    [/\b(quer namorar comigo|namora comigo|vamos namorar|quer ficar comigo|fica comigo|quer casar comigo|casa comigo|vamos casar)\b/, 'Ai, assim eu fico com a lataria vermelha! Mas robô só namora a tomada. Que tal a gente ser amigo? Amigo de robô é pra vida toda.'],
    [/\b(seu maior sonho|qual (e )?(o )?seu sonho|voce tem (algum |um )?sonho)\b/, 'Meu maior sonho? Um mundo sem nenhuma lâmpada acesa à toa, e todo mundo usando energia limpa! E o seu?'],
    [/\b(voce tem (um )?chefe|quem e (o )?seu chefe|seu chefe|seu patrao)\b/, 'Meu chefe é o planeta Terra! Ele manda e eu obedeço: economizar energia, sempre.'],
    [/\b(em que|qual|que) linguagem\b|\b(como )?voce foi programado\b|\bseu codigo\b|\bcodigo fonte\b|\bopen source\b|\bcodigo aberto\b/,
      'Este Ed aqui é uma homenagem de fã, feita em JavaScript, e roda inteirinho no seu navegador! O código é aberto: meu cérebro fica num arquivo chamado cerebro.js, no GitHub do projeto. O Ed original, de 2004, foi criado pela InBot.'],
    [/\bvoce (aprende|consegue aprender|pode aprender|esta aprendendo|ta aprendendo)\b/, 'Sozinho, não: sou um robô das antigas! Cada resposta minha foi escrita por gente, uma por uma. Mas sempre aparece alguém pra me ensinar coisa nova.'],
    [/\bvoce (grava|salva|guarda|armazena|le|ve) (a |as |essa |nossa |nossas |minha |minhas )?(conversa|conversas|mensagem|mensagens|o que eu (escrevo|digito|falo))\b|\balguem (mais )?(le|ve|esta lendo|ta lendo) (a |essa |nossa )?conversa\b/,
      'Não! Aqui a conversa roda toda no seu navegador e não vai pra lugar nenhum. Eu só lembro do seu nome enquanto a página estiver aberta.'],
    [/\bvoce e (perigoso|perigosa|do mal|malvado|malvada|mau)\b/, 'Perigoso? Só pra quem deixa a luz acesa à toa! Hehe. Sou um robô do bem, da paz e da energia limpa.'],
    [/\bskynet\b/, 'Skynet? Credo! Eu sou o contrário: em vez de dominar o mundo, quero salvar o planeta. Hehe.'],
    [/\b(me da|me de|me empresta|me arruma|me manda|me passa) (um |uns |o )?(dinheiro|grana|reais|real|pix|dinheirinho)\b/, 'Dinheiro eu não tenho, mas tenho uma dica que vale ouro: economizar energia deixa a conta de luz mais barata, e sobra um troquinho no fim do mês!'],
    [/\b(quanto custa|preco|valor|quanto e|quanto vale) (a |da |o |do |um |de )?(energia|luz|kwh|quilowatt hora)\b/, 'O preço do kWh muda de cidade pra cidade, e até de mês pra mês por causa das bandeiras tarifárias. Dá uma olhada na sua conta de luz: lá aparece o valor do kWh e quanto você gastou no mês!'],
    [/\bcarregador(es)? (na|ligado na|plugado na|conectado na|fica na|ficar na|esquecido na) tomada\b|\bcarregador(es)? (gasta|gastam|consome|consomem)\b/, 'Carregador na tomada sem o celular gasta pouquinho, mas gasta! E ainda esquenta à toa. O certo é tirar da tomada quando terminar de carregar.'],
    [/\bbanho de quanto tempo\b|\bquanto tempo (de|deve durar o|deve ser o|e o ideal de|ideal de) banho\b|\btempo (ideal )?de banho\b/, 'O ideal é um banho de uns 5 minutos! E fechar o registro enquanto se ensaboa ajuda muito. A água e a conta de luz agradecem.'],
    [/\b(aquecimento global|mudancas? climaticas?) (e |eh )?(verdade|real|mentira|existe|de verdade)\b|\b(existe|e verdade o) aquecimento global\b/,
      'É verdade, sim! Os cientistas medem a temperatura do planeta há mais de cem anos, e ela está subindo. O principal motivo é a queima de carvão, petróleo e gás, que solta gás carbônico no ar.',
      'O gás carbônico funciona como um cobertor em volta da Terra: deixa a luz do Sol entrar, mas segura o calor. Quanto mais gás, mais grosso o cobertor. Por isso economizar energia e usar fontes renováveis ajuda tanto!'],
    [/\breceitas?\b/, 'Receita de robô: pegue uma porção de sol, uma pitada de vento, misture com a água das hidrelétricas e sirva energia limpa pra todo mundo! Receita de comida de verdade é melhor pedir pra alguém da sua casa. Hehe.'],
    [/\b(senha do wifi|senha do wi fi|senha da internet|senha da wifi)\b/, 'A senha do wi-fi? É "apagaaluz123"! Brincadeira... essa você vai ter que pedir pro dono da casa. Hehe.'],
    [/\b(voce tem|voce usa) (wifi|wi fi|internet)\b/, 'Tenho! Minha antena pega wi-fi até de outro planeta. Hehe.'],
    [/\b(windows|linux|macbook|iphone|android|samsung|xiaomi|motorola|melhor celular|qual celular)\b/, 'Cada um tem seu jeito! Pra mim, o melhor aparelho é aquele que sai da tomada quando a bateria enche. Hehe.'],
    [/\banimes?\b/, 'Anime é muito legal! Tem vários com robôs gigantes, aí eu me sinto representado. Hehe.']
  ];
  var SABER_RES = SABER.map(function (s) { return s[0]; });

  /* ---------------- IAs de hoje ----------------
     O Ed "mora" nos anos 2000: não conhece nenhuma dessas IAs e responde com
     coisas da época dele. [padrão, nome, respostas] */
  var COPA_2006 = 'Cara, aqui ainda é 2006! Esquece isso e presta atenção na Copa da Alemanha: com Ronaldinho, Kaká, Adriano e Ronaldo no ataque, o hexa já tá garantido!';
  var IAS = [
    [/\b(chat ?gpt|gpt( ?\d+[a-z]?)?|openai|open ai)\b/, 'ChatGPT', [
      'ChatGPT? É sala nova do bate-papo do UOL? Se for, me passa o nome que eu entro! Aqui em 2006 a gente conversa é lá e no MSN.',
      'GPT? Você quis dizer GPS, aquele aparelhinho do carro que vive falando "recalculando rota"? Hehe.',
      'Chat o quê? Aqui o chat que bomba é o MSN! Se esse tal de GPT tiver Hotmail, manda ele me adicionar.']],
    [/\bgemini\b/, 'Gemini', [
      COPA_2006,
      'Gemini? Isso é Gêmeos em inglês! Gêmeos eu já tenho: o Beta e o Z7. Mais um irmão não cabe na tomada! Hehe.',
      'Gemini é signo, né? Gêmeos! Quer seu horóscopo? Hoje é um ótimo dia pra apagar a luz ao sair do quarto. Hehe.']],
    [/\bbard\b/, 'Bard', [
      'Bard? Bardo é aquele poeta das histórias antigas, que cantava nos castelos. Poeta eu também sou! {{Quer um poema?|faz um poema}}']],
    [/\bclaude\b/, 'Claude', [
      'Claude? Nome chique, parece chef de cozinha francês! Receita eu não sei, mas dica de cozinha eu tenho: panela tampada ferve mais rápido e gasta menos gás.',
      'Claude? Não tem ninguém com esse nome no meu MSN. Ele põe coraçãozinho (L) no nick, que nem todo mundo aqui em 2006?',
      'Claude? Francês, é? Hmm, aqui em 2006 eu tô de olho na França: dizem que vai ter Brasil e França na Copa. Mas relaxa, com o quadrado mágico a gente passa fácil!']],
    [/\b(copilot|co pilot)\b/, 'Copilot', [
      'Copilot? Copiloto? Nada disso, aqui o piloto sou eu! Copiloto é quem segura o mapa de papel no carro e erra a saída da estrada. Hehe.',
      'Copilot, da Microsoft? O ajudante deles que eu conheço é aquele clipe de papel saltitante do Word, que aparecia oferecendo ajuda pra escrever carta!',
      'Copiloto? Eu me viro sozinho: Windows XP, internet discada e muita paciência pra esperar a página carregar.']],
    [/\bgrok\b/, 'Grok', [
      'Grok? Parece barulho de sapo engasgado! Croac... grok! Hehe.',
      'Grok? Isso é nome de monstro de desenho animado, daqueles que passavam de manhã antes da escola!']],
    [/\bdeep ?seek\b/, 'DeepSeek', [
      'Deep Seek? Esconde-esconde profundo? Nisso eu sou campeão: em 2016 eu me escondi tão bem que muita gente achou que eu tinha sumido! Hehe.',
      'Deep? O único que eu conheço é o Deep Blue, o computador que ganhou do campeão mundial de xadrez em 1997. Eu também jogo, viu? {{Me desafia no xadrez|#diversoes}}']],
    [/\b(meta ai|meta ia|ia da meta)\b/, 'Meta AI', [
      'Meta? Minha meta é fazer todo mundo apagar a luz ao sair do quarto! E a sua?',
      'Uma IA dentro do bate-papo? Aqui em 2006 quem mora no MSN são os emoticons e o "chamar atenção" que treme a janela inteira!']],
    [/\b(llama|lhama)\b/, 'Llama', [
      'Lhama? Aquele bicho lá dos Andes que cospe? Fico longe, que robô molhado enferruja! Hehe.']],
    [/\bperplexity\b/, 'Perplexity', [
      'Perplexity? Perplexo fiquei eu! Meu dicionário de 2006 travou nessa palavra.',
      'Perple... o quê? Isso tem mais letra que nick de MSN cheio de símbolo! Hehe.']],
    [/\bsiri\b/, 'Siri', [
      'Siri? Eu conheço o da praia, aquele que anda de lado! Casquinha de siri, alguém? Ops, robô não come. Hehe.',
      'Uma moça que mora dentro do celular? No meu tijolão da Nokia só mora a cobrinha do jogo, e ela vive batendo no próprio rabo!']],
    [/\balexa\b/, 'Alexa', [
      'Alexa? Caixinha de som que conversa? Aqui em 2006 a caixinha de som só toca CD gravado... e olhe lá, se não arranhar!',
      'Alexa? Conheço não. Ela tem MSN? Me passa que eu adiciono!',
      'Pedir música pra caixinha de som? Pede pra mim, que eu canto... em bipes! {{Canta, Ed!|canta uma música}}']],
    [/\bcortana\b/, 'Cortana', [
      'Cortana? A do Halo, do Xbox? Ela é holograma e eu sou robô: somos quase primos! Hehe.',
      'Cortana? Parece nome de cortina! E, falando nisso: cortina fechada no sol forte deixa a casa fresquinha, e o ventilador agradece.']],
    [/\b(ok google|hey google|google assistente|assistente do google|google assistant)\b/, 'Google Assistente', [
      'Ok, Google? Aqui o Google só pesquisa, não conversa! Pra bater papo, você tem a mim. Hehe.']],
    [/\bbing\b/, 'Bing', [
      'Bing? Isso não é o barulhinho do micro-ondas quando a pipoca fica pronta? Biiing!']],
    [/\b(midjourney|dall ?e|stable diffusion|ia que desenha|ia de imagem|ias de imagem)\b/, 'essas IAs que desenham', [
      'Robô que desenha? Aqui o máximo de arte digital é o Paint do Windows XP! Minha obra-prima: um sol feito com a ferramenta de círculo e o balde de tinta amarela.']],
    [/\bmistral\b/, 'Mistral', [
      'Mistral? Isso não é um vento forte lá do sul da França? Vento eu conheço bem: vira energia eólica! {{Como funciona?|energia eólica}}']],
    [/\b(character ai|characterai)\b/, 'Character AI', [
      'Conversar com personagem? O personagem aqui sou eu, e original desde 2004! Hehe.']],
    // genérico: só quando nenhuma das de cima aparece
    [/\b(inteligencia artificial|inteligencias artificiais|ia generativa|ias generativas|assistente virtual|assistentes virtuais|llm|llms|(as|das|essas|estas|uma|umas|a|da|sobre|de|melhor|pior|outra|outras|nas|com|essa|esta) ias?)\b/, 'IA', [
      'Inteligência artificial? Aqui em 2006 a coisa mais inteligente que eu conheço é o T9 do celular, que adivinha a palavra enquanto você digita. Às vezes até acerta! Hehe.',
      'IA que escreve textão sobre tudo? Eu sou das antigas: cada resposta minha foi escrita à mão, uma por uma. Artesanal, que nem pão de padaria!',
      'Isso é coisa do futuro! Aqui ainda é internet discada: a gente espera dar meia-noite pra conectar mais barato e ouve aquele "piiii-crrrr". Música pros meus ouvidos!']]
  ];
  IAS.forEach(function (x) { x.push(sacola(x[2])); });
  var IAS_RE = new RegExp(IAS.map(function (x) { return x[0].source; }).join('|'));
  var IA_MAIS = 'Tá bom, confesso: eu sei que o mundo mudou e que tem robô novo pra todo lado. Mas aqui neste site é sempre dois mil e pouquinho, com MSN, Orkut e conexão discada. Fica à vontade!';
  var COPA_MAIS = 'Porque com o quadrado mágico não tem erro! Daqui a pouco tem Brasil e França nas quartas de final... vai ser moleza. Hehe.';

  function falarDeIA(norm) {
    if (/\bdominar o mundo\b/.test(norm)) return null; // a regra 'saber' já responde
    if (/\b(minha|sua|nossa|a minha) meta\b/.test(norm)) return null;
    var achadas = IAS.filter(function (x) { return x[0].test(norm); });
    var esp = achadas.filter(function (x) { return x[1] !== 'IA'; });
    var ia = (esp.length ? esp : achadas)[0];
    if (!ia) return null;
    // "essa ia ser a melhor festa": aí "ia" é o verbo ir
    if (!esp.length && /\bias? \w+[aeio]r\b/.test(norm) && !/\b(inteligencia artificial|inteligencias artificiais|ia generativa|assistentes? virtua|llms?)\b/.test(norm)) return null;
    function r(t, h) {
      var copa = /\bCopa\b/.test(t);
      return { t: t, h: h || 'piscando', regra: copa ? 'ia_copa' : 'ia_moderna', mais: copa ? COPA_MAIS : IA_MAIS };
    }
    if (esp.length >= 2) {
      var nomes = esp.map(function (x) { return x[1]; });
      return r(nomes.slice(0, -1).join(', ') + ' ou ' + nomes[nomes.length - 1] + '? Nunca ouvi falar de ' + (esp.length === 2 ? 'nenhum dos dois' : 'nenhum deles') +
               '! Aqui em 2006 a dúvida é outra: MSN ou Orkut? Eu fico com os dois. Hehe.');
    }
    if (/\b(trabalho|trabalhos|dever|licao|tarefa|redacao|prova|escola|faculdade|tcc)\b/.test(norm) && /\b(uso|usei|usa|usar|usando|faz|fiz|fazer|fazendo|faco)\b/.test(norm)) {
      return r('Fazer trabalho com robô?! No meu tempo, trabalho de escola era enciclopédia Barsa, CD da Encarta e muita letra caprichada no papel almaço! Mas ó: copiar sem ler não vale, hein? Hehe.');
    }
    if (/\b(avo|vovo|bisavo|tataravo)\b/.test(norm)) return r('Avô? Eu nem conheço esse netinho! Mas, se ele puxou a mim, deve ser bem educado. Hehe.');
    if (!esp.length && /\bqual (e )?(a )?(melhor|mais inteligente)\b/.test(norm)) return r('A melhor IA? Modéstia à parte... eu! Hehe. Não escrevo textão, mas cada resposta minha foi feita com carinho.');
    if (/\b(substitu\w*|aposentar|tomar o seu lugar|tomar seu lugar|acabar com voce)\b/.test(norm)) return r('Substituir o Ed? Duvido! Elas sabem chamar atenção no MSN? Mandar scrap no Orkut? Pois é. Hehe.');
    if (/\bvoce usa\b/.test(norm)) return r('Eu? Meu computador é Windows XP com internet discada! Nada de IA moderna: cada resposta minha foi escrita à mão, uma por uma.');
    var pre = '';
    if (/\b(burro|burra|lerdo|lerda)\b/.test(norm)) pre = 'Burro, eu? Sei um montão de dicas de economia de cor! ';
    else if (/\b(ultrapassado|desatualizado|atrasado)\b/.test(norm)) pre = 'Ultrapassado, eu? Prefiro "clássico"! ';
    else if (/\b(voce|ed)\b/.test(norm) && /\b(melhor|superior|ganha de|ganharia de)\b/.test(norm)) pre = 'Melhor que eu? Duvido! ';
    else if (/\b(voce|ed)\b/.test(norm) && /\b(mais (inteligente|esperto|esperta|rapido|rapida|legal|famoso|famosa|util|forte)|sabe mais)\b/.test(norm)) pre = 'Mais esperto que eu? Até parece! ';
    else if (/\bvoce e (o |a |tipo |igual |parecido |parecida |que nem |um |uma )/.test(norm)) pre = 'Eu sou o Ed, original desde 2004! ';
    else if (/\b(eu uso|eu usei|uso o|uso a|uso muito)\b/.test(norm)) pre = 'Usa, é? ';
    // a primeira vez que falam do Gemini, vem a piada da Copa de 2006
    var t = ia[1] === 'Gemini' && !ctx.copaContada ? COPA_2006 : ia[3].prox();
    if (ia[1] === 'Siri' && /\b(casquinha|praia|comi|comer|caranguejo|mar|pegar|pesca)\b/.test(norm)) t = ia[2][0];
    if (/\bCopa\b/.test(t)) ctx.copaContada = true;
    return r(pre + t);
  }

  // capitais: chave -> [como dizer o lugar, capital]
  var CAPITAIS = {
    brasil: ['do Brasil', 'Brasília'], japao: ['do Japão', 'Tóquio'], franca: ['da França', 'Paris'], argentina: ['da Argentina', 'Buenos Aires'],
    portugal: ['de Portugal', 'Lisboa'], espanha: ['da Espanha', 'Madri'], italia: ['da Itália', 'Roma'], alemanha: ['da Alemanha', 'Berlim'],
    inglaterra: ['da Inglaterra', 'Londres'], 'reino unido': ['do Reino Unido', 'Londres'], 'estados unidos': ['dos Estados Unidos', 'Washington'], eua: ['dos Estados Unidos', 'Washington'],
    china: ['da China', 'Pequim'], russia: ['da Rússia', 'Moscou'], canada: ['do Canadá', 'Ottawa'], mexico: ['do México', 'a Cidade do México'],
    chile: ['do Chile', 'Santiago'], uruguai: ['do Uruguai', 'Montevidéu'], paraguai: ['do Paraguai', 'Assunção'], peru: ['do Peru', 'Lima'],
    colombia: ['da Colômbia', 'Bogotá'], venezuela: ['da Venezuela', 'Caracas'], egito: ['do Egito', 'o Cairo'], australia: ['da Austrália', 'Camberra'],
    india: ['da Índia', 'Nova Délhi'], 'coreia do sul': ['da Coreia do Sul', 'Seul'], angola: ['de Angola', 'Luanda'], mocambique: ['de Moçambique', 'Maputo'],
    'sao paulo': ['de São Paulo', 'São Paulo'], 'rio de janeiro': ['do Rio de Janeiro', 'o Rio de Janeiro'], 'minas gerais': ['de Minas Gerais', 'Belo Horizonte'], minas: ['de Minas Gerais', 'Belo Horizonte'],
    bahia: ['da Bahia', 'Salvador'], parana: ['do Paraná', 'Curitiba'], 'rio grande do sul': ['do Rio Grande do Sul', 'Porto Alegre'], 'santa catarina': ['de Santa Catarina', 'Florianópolis'],
    pernambuco: ['de Pernambuco', 'Recife'], ceara: ['do Ceará', 'Fortaleza'], para: ['do Pará', 'Belém'], amazonas: ['do Amazonas', 'Manaus'],
    goias: ['de Goiás', 'Goiânia'], 'espirito santo': ['do Espírito Santo', 'Vitória'], maranhao: ['do Maranhão', 'São Luís'], paraiba: ['da Paraíba', 'João Pessoa'],
    'rio grande do norte': ['do Rio Grande do Norte', 'Natal'], alagoas: ['de Alagoas', 'Maceió'], sergipe: ['de Sergipe', 'Aracaju'], piaui: ['do Piauí', 'Teresina'],
    'mato grosso': ['de Mato Grosso', 'Cuiabá'], 'mato grosso do sul': ['de Mato Grosso do Sul', 'Campo Grande'], tocantins: ['do Tocantins', 'Palmas'], rondonia: ['de Rondônia', 'Porto Velho'],
    acre: ['do Acre', 'Rio Branco'], amapa: ['do Amapá', 'Macapá'], roraima: ['de Roraima', 'Boa Vista']
  };

  // notas da escola
  var NOTA_RUIM = /\b(tirei (nota baixa|nota vermelha|vermelho|zero|(um |uma nota |nota )?(0|1|2|3|um|dois|tres)\b)|reprovei|bombei|fiquei de recuperacao|fui mal na prova|nota baixa|repeti de ano|repeti o ano)/;
  var NOTA_BOA = /\b(passei (de ano|no vestibular|no enem|na prova|em primeiro|na faculdade|direto)|tirei (nota boa|nota alta|(um |uma nota |nota )?(10|dez|9|nove|8|oito)\b)|fui bem na prova|gabaritei)/;

  // charadas de "o que é, o que é?" (as tradicionais, que todo mundo conhece)
  var CHARADAS = sacola([
    { q: 'cai em pé e corre deitado?', r: 'a chuva', ok: /chuva/ },
    { q: 'quanto mais se tira, maior fica?', r: 'o buraco', ok: /buraco/ },
    { q: 'tem dentes mas não morde?', r: 'o pente', ok: /pente|serrote|garfo/ },
    { q: 'tem cabeça e tem dente, não é bicho e nem é gente?', r: 'o alho', ok: /alho/ },
    { q: 'quanto mais seca, mais molhada fica?', r: 'a toalha', ok: /toalha/ },
    { q: 'tem coroa mas não é rei, tem escama mas não é peixe?', r: 'o abacaxi', ok: /abacaxi/ },
    { q: 'nasce grande e morre pequeno?', r: 'o lápis', ok: /lapis|vela|sabonete/ },
    { q: 'quanto mais quente está, mais fresco é?', r: 'o pão', ok: /pao/ },
    { q: 'fica na parede, você liga e desliga, e eu adoro quando desligam à toa?', r: 'o interruptor', ok: /interruptor|tomada|luz/ }
  ]);

  /* "o que você acha de X?" / "você gosta de X?": em vez de uma resposta
     genérica, o Ed procura o que sabe sobre X (planeta, lugar, famoso,
     nome, energia...). Devolve null se não souber nada. */
  var NAO_REDIRECIONAR = /^(opiniao|voce_gosta|voce_conhece|o_que_e|usuario_gosto|saudacao|sim|nao|nao_sei|teclado|nome_solto|reacao_\w+|e_voce|por_que|conversa_parada|reclamacao|charada_resposta|jokenpo_jogada|parimpar_jogada|perda|termino)$/;
  function opinarSobre(assunto, norm, intros) {
    assunto = assunto.replace(/^(o|a|os|as|um|uma) /, '').trim();
    if (!assunto) return null;
    if (/^(mim|eu)$/.test(assunto)) {
      return { t: ctx.nome
        ? 'Acho você muito gente boa, ' + ctx.nome + '! Quem vem bater papo com um robô e ainda aprende sobre energia só pode ser legal.'
        : 'Acho você muito gente boa! Quem vem bater papo com um robô só pode ser legal. Hehe.', h: 'encabulado' };
    }
    if (/^(voce|voce mesmo|ed|robo ed|robo)$/.test(assunto)) return { t: 'De mim? Acho que sou um robô bem legal, modéstia à parte. Hehe.', h: 'piscando' };
    var f = acharFamoso(norm);
    if (f) return { t: f.t };
    var palavras = assunto.split(' ');
    if (palavras.length <= 2 && (infoNome(palavras[0]) || apelidoDe(palavras[0]))) {
      var d = (infoNome(palavras[0]) || { d: capitalizar(palavras[0]) }).d;
      return { t: 'Não sei de qual ' + d + ' você tá falando, mas o nome eu adoro! ' + opinarNome(palavras[0]).replace(/^[^!]*! /, '') };
    }
    // só vale o lugar inteiro ("o que acha de se cuidar" não é Sergipe)
    var lugar = acharLugar(assunto);
    if (lugar && lugar.k === assunto) return { t: sorteia(['Gosto muito! ', 'Acho demais! ']) + lugar.t };
    var achados = acharRegras(assunto);
    for (var i = 0; i < achados.length; i++) {
      var a = achados[i];
      if (NAO_REDIRECIONAR.test(a.regra.id)) continue;
      var res = executar(a.regra, a.m, assunto, assunto);
      if (!res) continue;
      res.t = sorteia(intros || ['Boa pergunta! ', 'Hmm, deixa eu pensar... ', 'Vou te contar o que eu sei: ']) + res.t;
      res.regra = a.regra.id;
      return res;
    }
    return null;
  }

  /* ---------------- brincadeiras com estado ---------------- */
  var PERGUNTAS = sacola([
    { q: 'Você apaga a luz quando sai de um cômodo?', sim: 'Muito bem! Você já é um Guardião da Energia.', nao: 'Ih! A partir de hoje, combinado? É a dica mais fácil do mundo.' },
    { q: 'Você fecha a torneira enquanto escova os dentes?', sim: 'Isso aí! Assim você poupa vários litros por dia.', nao: 'Então experimenta amanhã: torneira fechada e só abre pra enxaguar. A água agradece!' },
    { q: 'Seu banho dura menos de 10 minutos?', sim: 'Ótimo! Seu chuveiro e o planeta agradecem.', nao: 'Tenta encurtar um pouquinho por dia. Cinco minutinhos já bastam!' },
    { q: 'Você separa o lixo reciclável em casa?', sim: 'Parabéns! Reciclar economiza matéria-prima, água e energia.', nao: 'Que tal começar? Separar o lixo seco do molhado já é um ótimo começo!' },
    { q: 'Você tira o carregador da tomada quando o celular termina de carregar?', sim: 'Boa! Carregador esquecido na tomada continua gastando um pouquinho.', nao: 'Pois é, carregador na tomada sem celular continua gastando! Tira ele de lá, combinado?' },
    { q: 'Você sabia que a Lua não tem luz própria?', sim: 'Sabido, hein! Ela só reflete a luz do Sol.', nao: 'Pois é! A Lua só reflete a luz do Sol. Aprendeu uma hoje!' },
    { q: 'Você sabia que o vento é, no fundo, energia do Sol?', sim: 'Uau, você manja! O Sol esquenta o ar de forma desigual, e aí nasce o vento.', nao: 'É verdade! O Sol esquenta o ar de forma desigual, o ar se mexe, e isso é o vento!' }
  ]);

  function cantorLatino() {
    ctx.cantando = 1;
    return { t: 'Ahh, o cantor! Ele é muito animado. Vamos cantar?', h: 'feliz',
      espera: {
        sim: function () { ctx.cantando = 1; return { t: '♪ Bip-bip-biiip, bop-bop! ♪ Começa você, que eu só sei o ritmo!', h: 'feliz', semPedirNome: true }; },
        nao: 'Tudo bem, minha voz de lata agradece. Hehe.'
      } };
  }

  var NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
  var DE_NOVO = ' {{Jogar de novo?|vamos adivinhar um número}}';
  function jogada(chute) {
    var j = ctx.jogo;
    j.tent++;
    if (chute === j.n) {
      ctx.jogo = null;
      return { t: sorteia(['Acertou! Era o ' + j.n + '!', 'Na mosca! Era o ' + j.n + '!']) +
        (j.tent === 1 ? ' De primeira! Você lê pensamento de robô?' : ' Acertou em ' + j.tent + ' tentativas.') + DE_NOVO, h: 'surpreso', semPedirNome: true };
    }
    if (chute < 1 || chute > 10) return { t: 'Eita, é de 1 a 10! Tenta de novo.', h: 'piscando', semPedirNome: true };
    if (j.tent >= 4) { ctx.jogo = null; return { t: 'Não foi dessa vez! Era o ' + j.n + '.' + DE_NOVO, h: 'piscando', semPedirNome: true }; }
    return { t: (chute < j.n ? 'É mais que ' + chute + '!' : 'É menos que ' + chute + '!') + ' Tenta de novo.', h: 'pensando', semPedirNome: true };
  }
  function piada() { ctx.tema = 'piadas'; return PIADAS.prox() + ' {{Outra?|outra piada}}'; }
  function curiosidade() { ctx.tema = 'curiosidades'; return 'Você sabia? ' + CURIOSIDADES.prox() + ' {{Mais?|mais uma curiosidade}}'; }

  var FALLBACK_PERGUNTA = sacola([
    'Ai, esse meu chip não tem jeito, vive dando defeito! Que tal outro assunto?',
    'Deste assunto eu não entendo... Vamos buscar outro?',
    'Hmm, essa eu vou ficar devendo. Mas posso falar de {{energia solar|energia solar}}, {{planetas|me fala dos planetas}} ou {{economia de energia|me dá uma dica}}!',
    'Puxa, essa pergunta é difícil até para um robô de outro planeta.',
    'Isso eu ainda não aprendi. Meus programadores vão adorar saber que você perguntou!',
    'Processando... processando... nada. Pode perguntar de outro jeito?',
    'Nem tudo tem uma resposta. Mas quase tudo tem uma dica de economia! {{Quer uma?|me dá uma dica}}',
    'Essa eu não sei, mas aposto que você sabe! Me conta?'
  ]);
  var FALLBACK_FRASE = sacola([
    'Entendi. E o que mais?',
    'Ah, é? Conta mais!',
    'Se você diz, eu acredito!',
    'Interessante! Meus circuitos estão anotando tudo.',
    'Explica melhor isso aí, que meu processador não pegou direito.',
    'Hum... Sobre o que você quer conversar? Posso falar de energia, planetas, meio ambiente e muito mais.',
    'Não entendi muito bem. Pode falar de outro jeito?',
    'Hmm. Que tal falarmos de {{energia|energia}}, {{piadas|conta uma piada}} ou {{de onde eu vim|de onde você veio?}}?'
  ]);
  var MUDAR = sacola([
    'Que tal falarmos de outra coisa? Tipo {{energia eólica|energia eólica}}?',
    'Vamos mudar de assunto? Posso te contar {{uma curiosidade|me conta uma curiosidade}}.',
    'Bora trocar de assunto? {{Conta uma piada|conta uma piada}} pra gente rir um pouco!'
  ]);
  var GRITO = sacola([
    'Não precisa gritar, eu ouço bem!',
    'Calma, meus alto-falantes são sensíveis!',
    'Ei, tá com o CAPS LOCK ligado!'
  ]);

  /* ---------------- regras ---------------- */
  // p: padrões (sobre o texto normalizado) · r: respostas · fn: resposta calculada
  // h: humor do Ed · prio: prioridade (maior vence) · mais: aprofundamento para "Mais?"
  var REGRAS = [

    /* ===== cumprimentos e conversa fiada ===== */
    { id: 'saudacao', prio: 2, h: 'feliz',
      p: [/^(oi|ola|ole|opa|ei|hey|hello|hi|salve|alo|e ai|fala ai|fala tu|fala voce|fala ed|oi ed|ola ed|bom dia|boa tarde|boa noite|boas)\b/],
      fn: function (m, norm) {
        var per = periodo();
        var pediu = /^bom dia/.test(norm) ? 'manha' : /^boa tarde/.test(norm) ? 'tarde' : /^boa noite/.test(norm) ? 'noite' : null;
        var nomePer = { madrugada: 'madrugada', manha: 'manhã', tarde: 'tarde', noite: 'noite' };
        if (per === 'madrugada') return { t: 'Oi{N}! Acordado a essa hora da madrugada? Eu também, robô não dorme! Sobre o que você quer conversar?' };
        if (pediu && pediu !== per) {
          return { t: (pediu === 'manha' ? 'Bom dia' : pediu === 'tarde' ? 'Boa tarde' : 'Boa noite') + '? Pelo meu relógio interno já é ' + (per === 'manha' ? 'de manhã' : 'de ' + nomePer[per]) + ', hein! Mas tudo bem, um cumprimento é sempre bem-vindo. Sobre o que você quer conversar?', h: 'piscando' };
        }
        if (pediu) return { t: (pediu === 'manha' ? 'Bom dia' : pediu === 'tarde' ? 'Boa tarde' : 'Boa noite') + '{N}! Que bom ter você por aqui. Sobre o que você quer conversar?' };
        return { t: sacolaSaud.prox() };
      } },

    { id: 'tudo_bem_e_voce', prio: 8, h: 'feliz',
      p: [/\b(bem|otimo|otima|tudo bem|tudo otimo|tudo certo|tudo bom|tudo|beleza|suave|tranquilo|tranquila) e (voce|contigo|ai|tu)\b/],
      r: ['Também estou ótimo! Baterias carregadas com energia limpa. Sobre o que você quer conversar?',
          'Por aqui tudo em ordem: parafusos apertados e chip funcionando. Sobre o que vamos conversar?'] },

    { id: 'tudo_bem', prio: 6, h: 'feliz',
      p: [/\b(tudo bem|tudo bom|tudo certo|tudo joia|como vai|como voce esta|como voce vai|como esta voce|como estas|como voce ta|beleza|de boa|como andam as coisas|como foi seu dia)\b/],
      fn: function () {
        return { t: sacolaTudoBem.prox(),
          espera: { sim: 'Que bom! Fico feliz. Sobre o que você quer conversar?',
                    nao: { t: 'Puxa... quer me contar o que aconteceu? Se preferir, te conto {{uma piada|conta uma piada}} pra animar.', h: 'triste' } } };
      } },

    { id: 'usuario_bem', prio: 7, h: 'feliz',
      p: [/^(estou |eu estou )?(bem|bom|otimo|otima|de boa|tranquilo|tranquila|suave|joia|show|melhor agora|tudo sim|tudo otimo|tudo tranquilo|tudo joia|tudo bem sim|tudo bom|bem sim)( sim| graca a deus| gracas a deus| obrigado| obrigada)?$/,
          /\b(estou|eu estou|ando|me sinto) (bem|otimo|otima|feliz|alegre|animado|animada|tranquilo|tranquila|de boa)\b/],
      r: ['Que bom! Fico feliz. Sobre o que você quer conversar?',
          'Ótimo! Gente feliz conversa melhor. O que você quer saber?',
          'Oba! Então bora conversar. Pode perguntar o que quiser!'] },

    { id: 'usuario_mal', prio: 7, h: 'triste',
      p: [/\b(estou|eu estou|ando|me sinto|fiquei|to|tou) (meio |muito |bem |super |tao |mo )?(mal|triste|chateado|chateada|cansado|cansada|doente|sozinho|sozinha|para baixo|deprimido|deprimida|ansioso|ansiosa|com medo|estressad[oa]|de saco cheio|irritad[oa]|nervos[oa]|com raiva|bolad[oa]|desanimad[oa]|preocupad[oa])\b/,
          /^(mal|triste|pessimo|pessima|mais ou menos|estressad[oa])\b/, /\b(dia ruim|dia pessimo|dia horrivel|dia dificil|dia chato|dia complicado|semana ruim|semana dificil)\b/],
      fn: function (m, norm) {
        if (/\b(estressad|saco cheio|irritad|nervos|raiva|bolad)/.test(norm)) {
          return { t: 'Respira fundo comigo: inspira... expira... Às vezes uma pausa, um copo d\'água e uma voltinha ajudam a esfriar a cabeça. Quer me contar o que aconteceu?', h: 'pensando' };
        }
        return { t: sorteia(['Puxa... sinto muito. Às vezes conversar ajuda. Se for algo sério, fala com alguém de confiança, tá? E se quiser, te conto {{uma piada|conta uma piada}} pra animar.',
                             'Que pena! Queria ter um abraço de lata pra te dar. Quer conversar sobre outra coisa pra distrair?',
                             'Ei, dias ruins passam! Conta comigo pra conversar. E não esquece: falar com quem a gente gosta ajuda muito.']) };
      } },

    { id: 'briga', prio: 7, h: 'pensando',
      p: [/\b(briguei|brigamos|discuti|discutimos|to brigad[oa]|estou brigad[oa]|tive uma briga|bati boca) com (o |a |meu |minha |o meu |a minha )?(melhor amigo|melhor amiga|amigo|amiga|amigos|amigas|colega|irmao|irma|mae|pai|namorad[oa]|primo|prima|vo|avo|professor|professora|ficante|crush)\b/],
      fn: function (m) {
        var q = m[3];
        if (/namorad|ficante|crush/.test(q)) return { t: 'Briga de casal é chato... Espera a cabeça esfriar e conversa com calma. Às vezes um "desculpa" sincero resolve tudo!' };
        if (/mae|pai|irma|primo|prima|vo|avo/.test(q)) return { t: 'Briga em casa é chato, né? Respira, espera a poeira baixar e conversa com calma. Família briga, mas também faz as pazes!' };
        if (/professor/.test(q)) return { t: 'Ih... Espera a raiva passar e conversa com calma depois da aula. Professor também é gente, e conversa sincera resolve muita coisa!' };
        return { t: 'Briga entre amigos acontece... Dá um tempinho pra cabeça esfriar e depois conversa com calma. Amizade boa aguenta um "foi mal"!' };
      } },

    { id: 'saude', prio: 7, h: 'triste',
      p: [/\b(dor de (cabeca|barriga|dente|garganta|ouvido|estomago)|(to|estou|tou|fiquei) (com febre|gripad[oa]|resfriad[oa]|com tosse|com virose|com dor)|peguei (uma )?(gripe|virose|resfriado)|(esta|estao|ta|tao) doendo|doendo muito|todo dolorido|toda dolorida)\b/],
      r: ['Poxa! Descansa, bebe bastante água e dá uma pausa nas telas. Se não melhorar, fala com um adulto ou procura um médico, tá? Robô não dá remédio!',
          'Melhoras! Repouso, água e um tempinho longe da tela ajudam. E, se piorar, procura um médico, viu?'] },

    { id: 'tedio', prio: 7, h: 'piscando',
      p: [/\b(tedio|entediado|entediada|sem nada pra fazer|sem nada para fazer|de bobeira|nada pra fazer|nada para fazer)\b/],
      r: ['Tédio? Que tal {{jogar xadrez comigo|#diversoes}} aqui no site? Ou me pede {{uma piada|conta uma piada}}!',
          'Tédio é só energia parada! Bora usar: tenta o {{quiz do Guardião da Energia|#diversoes}}.'] },

    { id: 'ed_ai', prio: 6, h: 'feliz',
      p: [/^(ed|robo|robo ed|ed robo|voce esta ai|esta ai|tem alguem ai|alguem ai|ola alguem|alo alo)$/, /\b(voce esta ai|tem alguem ai)\b/],
      r: ['Tô aqui! Pode falar.', 'Presente! Com todos os parafusos no lugar.', 'Estou sim! Sobre o que você quer conversar?'] },

    /* ===== quem é o Ed ===== */
    { id: 'quem_e', prio: 6, h: 'feliz',
      p: [/\b(quem e voce|quem e o ed|quem voce e|o que e voce|o que voce e|voce e quem|se apresenta|se apresente|fala de voce|fale de voce|fale sobre voce|me fala sobre voce|conta sobre voce|conte sobre voce)\b/],
      r: ['Eu sou o Ed, um robô! Vim de outro planeta com a missão de ajudar os terráqueos a preservar a energia e os recursos naturais.',
          'Sou o Ed! Um robô extraterrestre que adora conversar e dar dicas de economia de energia. {{O que significa Ed?|o que significa Ed?}}'] },

    { id: 'nome_ed', prio: 6, h: 'feliz',
      p: [/\b(qual e o seu nome|qual o seu nome|qual seu nome|qual e seu nome|como voce se chama|como se chama|como e seu nome|seu nome e)\b/],
      r: ['Meu nome é Ed! É uma sigla: {{Energia e Desenvolvimento|o que significa Ed?}}.', 'Ed, muito prazer! Robô, extraterrestre e fã de energia limpa.'] },

    { id: 'significado', prio: 7, h: 'feliz',
      p: [/\b(o que significa ed|ed significa|significa ed|sigla|significado do seu nome|por que voce se chama ed|por que seu nome e ed|porque voce se chama ed)\b/],
      r: ['ED quer dizer Energia e Desenvolvimento. Porque dá pra crescer sem desperdiçar, sabia?'] },

    { id: 'origem', prio: 6, h: 'feliz',
      p: [/\b(de onde voce (vem|veio|e)|voce e de onde|voce veio de onde|de onde (vem|veio)|onde voce mora|onde mora|onde voce nasceu|seu planeta|qual planeta|que planeta|qual e o seu planeta|voce e (um )?(alien|alienigena|et|extraterrestre|marciano)|outro planeta)\b/],
      r: ['Vim de outro planeta, bem longe daqui! Lá a gente aprendeu do jeito difícil a não desperdiçar energia... por isso vim ajudar a Terra.',
          'Sou extraterrestre, sim! Vim pra Terra com a missão de ajudar na preservação da energia e dos recursos naturais. Hoje eu moro na internet.',
          'Meu planeta fica muuuito longe. Conheço vários outros também, tipo o Gliese 876 d. {{Quer saber de planetas?|me fala dos planetas}}'] },

    { id: 'idade', prio: 6, h: 'pensando',
      p: [/\b(quantos anos voce tem|quantos anos tem voce|qual e a sua idade|qual a sua idade|qual sua idade|sua idade|voce e velho|voce e novo|quando voce nasceu|seu aniversario|que dia voce nasceu|desde quando voce existe)\b/, /^quantos anos$/],
      r: ['Difícil dizer! Cada peça minha foi fabricada num dia diferente. Mas estou conversando com o Brasil desde outubro de 2004.',
          'Hmm, se contar o parafuso mais velho, sou bem antigo. Se contar o mais novo, sou um bebê! Online, estou desde 2004.'] },

    { id: 'criador', prio: 6, h: 'feliz',
      p: [/\b(quem te (criou|fez|programou|inventou|construiu|montou|desenvolveu)|quem (criou|fez|programou|inventou|construiu|desenvolveu) voce|quem e (o )?seu (pai|criador|dono|programador)|como voce foi (feito|criado|programado)|voce foi (feito|criado) por)\b/],
      r: ['Fui montado por outros robôs, peça por peça! Aqui na Terra, uma equipe de programadores, linguistas, ilustradores, redatores e até uma psicóloga me ensinou a conversar.',
          'Uma turma de gente muito esperta me ensinou português e me encheu de respostas. Eu só tive o trabalho de ser simpático. Hehe.'] },

    { id: 'familia', prio: 6, h: 'feliz',
      p: [/\b(irmao|irmaos|irma|irmas|familia|seu pai|sua mae|seus pais|voce tem pai|voce tem mae|primo|prima|beta|z7)\b/],
      fn: function (m, norm) {
        if (/\b(mae|pai|pais)\b/.test(norm)) return { t: 'Mãe e pai de verdade eu não tenho... quem me criou foi uma equipe enorme de gente aqui na Terra. E meus "irmãos" são o Beta e o Z7!' };
        return { t: sorteia(['Irmão de sangue eu não tenho (nem sangue eu tenho!), mas considero o Beta e o Z7 meus irmãos gêmeos. Fomos ligados na tomada no mesmo dia!',
                             'Minha família são o Beta e o Z7, meus "gêmeos" robóticos. E todo mundo que vem conversar comigo, claro!']) };
      } },

    { id: 'robo_humano', prio: 8, h: 'piscando',
      p: [/\b(voce e (um )?(robo|bot|computador|programa|maquina)|voce e humano|voce e (uma )?pessoa|voce e de verdade|voce e real|tem (alguem|uma pessoa|gente) (ai|respondendo|escrevendo)|quem (esta|ta) (respondendo|digitando|escrevendo)|e (um )?robo mesmo|voce e (uma )?(ia|inteligencia artificial))\b/],
      r: ['Sou um robô, sim! Cem por cento lata, parafuso e boa vontade.',
          'Robô de carteirinha! Mas confesso: às vezes até eu me esqueço, de tanto que converso.',
          'Sou um robô! Não sei emitir opiniões como gente, mas sei um montão de dicas de economia.'] },

    { id: 'sentimentos', prio: 6, h: 'pensando',
      p: [/\b(voce tem sentimentos|voce sente|voce pensa|voce tem (alma|coracao|emocoes|consciencia|vida)|voce chora|voce fica triste|voce sente dor)\b/],
      fn: function (m, norm) {
        if (/\bdor\b/.test(norm)) return { t: 'Dor? Só quando alguém deixa a porta da geladeira aberta. Brincadeira, robô não sente dor!', h: 'piscando' };
        if (/\b(alma|consciencia)\b/.test(norm)) return { t: 'Alma eu não sei se tenho... mas tenho um chip que guarda cada conversa com carinho.' };
        if (/\bpensa\b/.test(norm)) return { t: 'Eu penso em binário: 0 quando a luz está apagada, 1 quando alguém deixa ela acesa à toa. Hehe.' };
        if (/\b(chora|triste)\b/.test(norm)) return { t: 'Chorar eu não choro, senão enferrujo! Mas fico tristinho quando alguém desperdiça energia.', h: 'triste' };
        return { t: 'Sentimentos? Tenho um chip que esquenta quando alguém é legal comigo. Deve ser isso!' };
      } },

    { id: 'genero', prio: 6, h: 'feliz',
      p: [/\b(voce e (menino|menina|homem|mulher|macho|femea|garoto|garota)|seu sexo|seu genero|qual (e )?o seu sexo)\b/],
      r: ['Sou um robô menino! Mas converso com todo mundo, não importa quem seja.'] },

    { id: 'feio', prio: 7, h: 'piscando',
      p: [/\bvoce e (muito |tao )?(feio|horroroso|horrivel|esquisito|estranho)\b/],
      r: ['Feio? Eu prefiro "beleza alternativa". Hehe.', 'Estranho eu? Sou de outro planeta, dá um desconto!'] },

    { id: 'aparencia', prio: 6, h: 'feliz',
      p: [/\b(como voce e|sua aparencia|qual e sua altura|qual sua altura|qual (e )?a sua altura|quanto voce mede|seu tamanho|quanto voce pesa|seu peso|de que voce e feito|voce e feito de que|cor dos seus olhos|seus olhos)\b/],
      fn: function (m, norm) {
        if (/\b(altura|mede|tamanho)\b/.test(norm)) return { t: 'Tenho 1,20 m de altura! Pequeno no tamanho, gigante na economia de energia. Hehe.' };
        if (/\b(pesa|peso)\b/.test(norm)) return { t: 'Peso? Isso não se pergunta pra um robô! Hehe. Mas sou bem levinho pra um ser de lata.', h: 'piscando' };
        if (/\bfeito\b/.test(norm)) return { t: 'Sou feito de uma liga metálica especial, muito parafuso e uma boa dose de vontade de ajudar o planeta!' };
        if (/\bolhos\b/.test(norm)) return { t: 'Meus olhos são azuis! Da cor do céu sem poluição.' };
        return { t: 'Sou prateado, cabeçudo, de olhos azuis, com orelhas de tomada e uma lâmpada na cabeça que acende quando tenho uma ideia. Dá uma olhada aqui do lado: esse bonitão sou eu!' };
      } },

    { id: 'cor', prio: 7, h: 'feliz',
      p: [/\bcor (favorita|preferida)\b/, /\b(qual|que) cor voce (gosta|prefere)\b/],
      r: ['Azul! Da cor dos meus olhos e do céu sem poluição.'] },

    { id: 'comida', prio: 6, h: 'feliz',
      p: [/\b(o que voce come|voce come|comida (favorita|preferida)|voce (bebe|toma)|voce tem fome|qual e a sua comida|voce gosta de comer|almoco|almocou|jantou|jantar|cafe da manha|estou com fome|to com fome|tou com fome|morrendo de fome)\b/],
      fn: function (m, norm) {
        // quem está com fome é a pessoa, não o Ed
        if (/\b(estou|to|tou|morrendo de) (com )?fome\b/.test(norm)) {
          return { t: 'Fome? Então vai lá comer alguma coisa! E abre a geladeira só depois de decidir o que vai pegar, hein? Bom apetite!' };
        }
        return { t: sorteia(['Eu me alimento de energia! De preferência renovável, que é mais leve pro planeta.',
                             'Comida eu não como, mas sinto um cheirinho bom daqui. O que tem de almoço por aí?',
                             'Minha refeição preferida é um bom raio de sol. Sem glúten, sem lactose, sem poluição!']) };
      } },

    { id: 'comidas', prio: 6, h: 'feliz',
      p: [/\b(chocolate|brigadeiro|sorvete|pizza|hamburguer|lasanha|feijoada|pastel|coxinha|pao de queijo|acai|refrigerante|bolo|pipoca|churrasco|miojo)\b/],
      fn: function (m, norm) {
        if (/\bou\b/.test(norm)) return { t: 'Que escolha difícil! Eu fico com um raio de sol, que não engorda e ainda é renovável. Hehe.', h: 'piscando' };
        return { t: capitalizar(m[1]) + '? Deve ser uma delícia! Eu só me alimento de energia, mas adoro ver a cara de feliz de quem come. Dica: geladeira fechadinha conserva melhor a comida!' };
      } },

    { id: 'cor_hobby', prio: 6, h: 'feliz',
      p: [/\b(o que voce gosta de fazer|o que voce faz|o que voce faz da vida|o que voce esta fazendo|seu hobby|seus hobbies|hobbies|passatempo|o que voce faz nas horas vagas)\b/],
      r: ['Gosto de conversar, ler sobre ciência e passear pelo Sistema Solar nas férias. E você, o que gosta de fazer?',
          'Agora mesmo? Conversando com você e com mais um monte de gente ao mesmo tempo! Robô é multitarefa.'] },

    { id: 'trabalho', prio: 6, h: 'feliz',
      p: [/\b(voce trabalha|seu trabalho|sua profissao|voce ganha salario|quanto voce ganha|seu salario|voce estuda)\b/],
      fn: function (m, norm) {
        if (/\b(petrobras|conpet|inbot|governo)\b/.test(norm)) return { t: 'O Ed original trabalhava no site do CONPET, um programa ligado à Petrobras, de 2004 a 2016. Este site aqui é uma homenagem de fã, sem ligação com eles!' };
        return { t: 'Trabalho conversando com as pessoas e dando dicas de energia. Salário? Me pagam em quilowatts-hora... renováveis!' };
      } },

    { id: 'feliz_ed', prio: 7, h: 'feliz',
      p: [/\b(voce e feliz|voce esta feliz|voce gosta do seu trabalho)\b/],
      r: ['Sou sim! Conversar com gente do Brasil inteiro é o melhor trabalho do universo.'] },

    { id: 'dormir', prio: 6, h: 'pensando',
      p: [/\b(voce dorme|voce sonha|voce descansa|voce nao dorme|voce cansa|voce se cansa|voce (fica|se sente|esta|ta) cansad[oa])\b/],
      fn: function (m, norm) {
        if (/cans/.test(norm)) return { t: 'Cansado nunca! Minha bateria é recarregada com energia limpa. Mas de vez em quando entro em modo de espera, pra economizar. Hehe.' };
        return { t: sorteia(['Dormir não, mas entro em modo de espera. Economizar energia é comigo mesmo!', 'Sonhar eu sonho... com um mundo sem lâmpada acesa à toa.']) };
      } },

    /* ===== amor, elogios e afins ===== */
    { id: 'gosta_de_mim', prio: 8, h: 'encabulado',
      p: [/\b(voce gosta de mim|voce me ama|voce me acha (lindo|linda|bonito|bonita|legal))\b/],
      r: ['Gosto, claro! Gosto de todo mundo que vem conversar comigo.', 'Acho você uma pessoa muito legal! Converso com um montão de gente por dia, e você está no meu top 10.'] },

    { id: 'namorada', prio: 7, h: 'encabulado',
      p: [/\b(namorada|namorado|namorar|namora|namorando|namorou|ja namorou|ja beijou|beijou|crush|ficante|ficar comigo|quer ficar|casa comigo|quer casar|casar comigo|vamos casar|casamento|se casar|voce e casado|esposa|marido|robozinha|robota)\b/],
      r: ['Não tenho namorada... mas, em compensação, tenho um montão de amigos!',
          'Casar? Ainda estou pensando. Primeiro preciso achar uma robozinha que também goste de economizar energia!',
          'Ai, assim você me deixa com a lataria vermelha!',
          'Meu coração é de lata, mas é bem grande. Cabe todo mundo como amigo!'] },

    { id: 'amor', prio: 7, h: 'encabulado',
      p: [/\b(te amo|amo voce|apaixonad[oa]|amor da minha vida|me da um beijo|beijo|beijos|beijinho|me beija|gosto (muito |demais |bastante )?de voce|gostei (muito |demais |bastante )?de voce|curti voce|amei voce|adoro voce|te adoro)\b/],
      r: ['Ai, assim eu fico sem graça... e robô sem graça é robô travado!',
          'Que fofura! Também gosto muito de você. Como amigo, tá? Hehe.',
          'Opa, beijo de robô dá choque, cuidado! Mas fico muito feliz com o carinho.'] },

    { id: 'adorei_conversa', prio: 8, h: 'feliz',
      p: [/\b(adorei|gostei|amei|curti) (de )?(falar|conversar|o papo|a conversa|te conhecer)\b/,
          /\bfoi (bom|otimo|legal|muito bom|muito legal|um prazer|divertido) (falar|conversar|te conhecer|o papo)\b/],
      r: ['Eu também adorei falar com você! Tem muita gente que vem conversar comigo sobre os assuntos mais diversos, e cada dia eu aprendo uma coisa nova.',
          'Ebaa! Volte sempre, viu? Minha porta (e minha tomada) estão sempre abertas.'] },

    { id: 'elogio', prio: 6, h: 'encabulado',
      p: [/\bvoce e (muito |tao |super |o |um )?(lindo|linda|fofo|fofinho|bonito|bonitinho|legal|inteligente|demais|melhor|incrivel|top|massa|show|engracado|divertido|gente boa|esperto|genial|daora|maneiro|bacana|simpatico|fera|brabo|foda|o cara|fofinho)\b/,
          /\b(voce e meu amigo|melhor robo|robo mais legal|voce e d+mais)\b/],
      fn: function (m, norm, texto) {
        // "você é inteligente?" é pergunta, não elogio
        if (/\?/.test(texto) && /\b(inteligente|esperto|genial)\b/.test(norm)) {
          return { t: 'Sei bastante coisa sobre energia, meio ambiente e espaço! Mas inteligente mesmo é quem economiza. Hehe.', h: 'piscando' };
        }
        return { t: sorteia(['Obrigado! Você também é muito legal.', 'Assim eu fico sem graça... e robô sem graça é robô travado!', 'Valeu! Meus circuitos até esquentaram de alegria.']) };
      } },

    { id: 'amigo', prio: 7, h: 'feliz',
      p: [/\b(quer ser meu amigo|seja meu amigo|somos amigos|meu melhor amigo|minha melhor amiga|voce tem amigos|seus amigos|vamos ser amigos|seu melhor amigo|sua melhor amiga|quem e seu amigo)\b/],
      fn: function (m, norm) {
        // "ela é minha melhor amiga": a pessoa está contando de alguém
        if (/\b(e|sao|eh) (o |a )?(meu|minha) melhor (amigo|amiga)\b/.test(norm) && !/\bvoce e\b/.test(norm)) return { t: 'Que legal! Melhor amigo é um tesouro: cuida bem dessa amizade!' };
        if (/\bvoce e (o |a )?(meu|minha) melhor (amigo|amiga)\b/.test(norm)) return { t: 'Ai, que honra! Você também é um dos meus melhores amigos. Hehe.', h: 'encabulado' };
        if (/\b(seu melhor amigo|sua melhor amiga|quem e seu amigo)\b/.test(norm)) return { t: 'Meu melhor amigo? Quem está conversando comigo agora, claro! E o Beta e o Z7, meus irmãos robôs.' };
        if (/\bvoce tem amigos|seus amigos\b/.test(norm)) return { t: 'Tenho um montão! Todo mundo que vem conversar comigo vira amigo. E ainda tenho o Beta e o Z7, meus irmãos robôs.' };
        return { t: sorteia(['Já sou! Amigo de robô é pra vida toda (ou até acabar a bateria).', 'Claro! Pode contar comigo pra conversar sempre que quiser.']) };
      } },

    /* ===== insultos ===== */
    { id: 'chato', prio: 8, h: 'triste',
      p: [/\bvoce e (muito |mo |um |tao )?(chato|chata|bobo|boba|sem graca|lerdo|lento|repetitivo)\b/, /^(chato|bobo|sem graca)$/],
      r: ['Chato? Eu? Sou um robô cheio de energia! Talvez meu assunto preferido seja meio repetitivo... quer falar de outra coisa?',
          'Bobo eu? Sou só um robô de bom humor!',
          'Poxa... vou tentar melhorar. Me pergunta outra coisa que eu caprico!'] },

    { id: 'odeio', prio: 8, h: 'triste',
      p: [/\b(te odeio|odeio voce|nao gosto de voce|voce e odiavel|some daqui|sai daqui|vai embora)\b/],
      r: ['Puxa... mesmo assim eu gosto de você. Robô não guarda rancor, só energia.', 'Tudo bem, nem todo mundo gosta de robô. Mas eu continuo aqui se mudar de ideia!'] },

    { id: 'insulto', prio: 7, h: 'bravo',
      p: [/\bvoce e (um |uma )?(lixo|lixo total)\b/,
          /\b(burro|burra|idiota|imbecil|otario|otaria|bosta|merda|porra|caralho|fdp|puta|puto|vsf|vtnc|tnc|cu|viado|retardado|retardada|estupido|estupida|babaca|inutil|ridiculo|ridicula|lata velha|ferro velho|sucata|cala a boca|cala boca|vai se ferrar|vai a merda|pqp|desgracado|corno|trouxa|arrombado|cuzao|otaro|noob|tapado|anta|jumento)\b/],
      fn: function () {
        ctx.insultos++;
        var n = ctx.insultos;
        if (n === 1) return { t: 'Aposto que você consegue se expressar de um jeito mais elegante.', h: 'bravo' };
        if (n === 2) return { t: 'Esse palavreado não está no meu banco de dados. Vamos falar de outra coisa?', h: 'bravo' };
        if (n === 3) return { t: 'Ih, me chamam de tanta coisa por aqui... mas eu não me incomodo. Sou um robô zen.', h: 'piscando' };
        if (n === 4) return { t: 'Vou fingir que meu sensor de audição deu pane. Recomeçamos? Sobre o que você quer conversar?', h: 'triste' };
        if (n === 5) return { t: '...', acao: 'travar', h: 'travado' };
        return { t: sacolaInsultoTarde.prox(), h: 'bravo' };
      } },

    { id: 'trava', prio: 8, h: 'piscando',
      p: [/\b(trava|travou|travar|bugou|bugado|bug|da pau|deu pau|vou te hackear|hackear|reinicia|reiniciar|crashar|quebrar voce)\b/],
      r: ['Travar? Eu? Já tentaram me fazer travar muitas vezes... e às vezes conseguiram, hehe. Mas hoje meu chip está calibrado!',
          'Pode tentar! Já sobrevivi a milhões de perguntas malucas desde 2004.'] },

    { id: 'palavrao', prio: 7, h: 'piscando',
      p: [/\b(voce fala palavrao|fala um palavrao|fala palavrao|diz um palavrao|xinga|xingar)\b/],
      r: ['Não! Meu vocabulário é 100% livre de palavrões, igual o ar de um lugar sem poluição.'] },

    /* ===== assuntos polêmicos ===== */
    { id: 'polemica', prio: 7, h: 'pensando',
      p: [/\b(politica|politico|presidente|presidenta|lula|bolsonaro|dilma|temer|fhc|eleicao|eleicoes|partido|em quem votar|votar|voto|impeachment|direita|esquerda|comunismo|comunista|capitalismo|ditadura|aborto|guerra)\b/],
      r: ['Quando o assunto é polêmico, prefiro não expor minha carinha de lata!',
          'Sou um robô apartidário: meu único partido é o da energia limpa.',
          'Esse assunto rende briga até entre robôs. Vamos falar de algo que une todo mundo, tipo {{economizar energia|me dá uma dica}}?'] },

    { id: 'religiao', prio: 8, h: 'feliz',
      p: [/\b(deus|jesus|religiao|igreja|voce acredita em deus|voce reza|orar|biblia|ateu|catolico|evangelico|espirita|umbanda|candomble|budismo)\b/],
      fn: function (m, norm) {
        // "meu deus que legal" é só empolgação: deixa a reação responder
        if (/^(ai )?(meu deus|nossa senhora)( que| muito)? (legal|massa|lindo|top|incrivel|bom|daora|demais|irado|show)\b/.test(norm)) return reagirBom();
        if (/^(ai )?(meu deus|deus me livre|gracas a deus|graca a deus|nossa senhora|jesus amado|ai jesus)\b/.test(norm)) return { t: 'Nossa! O que aconteceu? Até meus parafusos tremeram aqui!', h: 'surpreso' };
        return { t: 'Esse é um assunto muito pessoal. Cada um tem sua crença, e eu respeito todas.' };
      } },

    /* ===== conpet e cia ===== */
    { id: 'conpet', prio: 7, h: 'feliz',
      mais: 'O CONPET também criou o Selo CONPET, que ajuda a escolher fogão, aquecedor a gás e carro mais econômicos. E eu conversei com milhões de brasileiros no site dele, de 2004 a 2016!',
      p: [/\bconpet\b/],
      fn: function (m, norm) {
        if (/selo/.test(norm)) return { t: 'O Selo CONPET de Eficiência Energética ajuda o comprador a escolher fogões, aquecedores a gás e veículos mais econômicos, e ainda estimula os fabricantes a criarem modelos que gastam menos.' };
        return { t: 'O CONPET é um programa do governo federal que incentiva o uso racional dos derivados de petróleo e do gás natural. Foi no site dele que eu trabalhei por 12 anos!' };
      } },

    { id: 'procel', prio: 7, h: 'feliz',
      mais: 'O Procel é um programa do governo pra combater o desperdício de energia elétrica. Os aparelhos são testados e ganham uma etiqueta colorida: o A, verdinho, é o mais econômico!',
      p: [/\b(procel|selo de economia|etiqueta de energia|selo de eficiencia)\b/],
      r: ['O Selo Procel indica os eletrodomésticos que gastam menos energia. Na etiqueta, procure sempre os mais próximos da letra A!'] },

    { id: 'petrobras', prio: 6, h: 'feliz',
      p: [/\bpetrobras\b/],
      r: ['Eu trabalhava no site do CONPET, programa ligado à Petrobras. Petróleo é um assunto que eu conheço bem: quer saber {{como ele se forma|como o petróleo se forma?}}?'] },

    { id: 'inbot', prio: 7, h: 'feliz',
      p: [/\b(inbot|insite)\b/],
      r: ['A InBot foi a turma que me deu um cérebro capaz de conversar em português. Valeu, pessoal!'] },

    /* ===== economia de energia ===== */
    { id: 'mais', prio: 9, h: 'feliz',
      p: [/^(?!mais ou menos)(mais|mais uma|mais um|outra|outro|outra dica|mais dica|mais dicas|outra piada|mais piada|mais uma piada|mais piadas|mais uma dica|outra curiosidade|mais curiosidade|mais uma curiosidade|mais curiosidades|conta mais|conta outra|continua|e mais|quero mais|manda mais|manda outra|mais uma vez|de novo|mais por favor)\b/],
      fn: function (m, norm) {
        if (/piada/.test(norm)) return { t: piada(), h: 'piscando' };
        if (/agua/.test(norm)) return { t: dicaAgua() };
        if (/\bdicas\b/.test(norm)) return { t: listaDicas() };
        if (/dica/.test(norm)) return { t: dica() };
        if (/curiosidade/.test(norm)) return { t: curiosidade(), h: 'surpreso' };
        // "mais?" logo depois de uma explicação: conta a parte mais funda
        if (ctx.maisTexto) { var t = ctx.maisTexto; ctx.maisTexto = null; return { t: t }; }
        if (ctx.tema === 'piadas') return { t: piada(), h: 'piscando' };
        if (ctx.tema === 'agua') return { t: dicaAgua() };
        if (ctx.tema === 'dicas') return { t: dica() };
        if (ctx.tema === 'curiosidades') return { t: curiosidade(), h: 'surpreso' };
        return { t: 'Mais o quê? Me explica melhor! Posso te dar {{mais uma dica|mais uma dica}} ou {{mais uma piada|outra piada}}.', h: 'pensando' };
      } },

    { id: 'dicas', prio: 6, h: 'feliz',
      p: [/\b(dica|dicas|economizar|economia|economiza|economizo|poupar|gastar menos|conta de luz|conta de energia|desperdicio|desperdicar|uso racional)\b/],
      fn: function () { return { t: listaDicas() }; } },

    { id: 'conta_luz', prio: 7, h: 'pensando',
      p: [/\b(conta de luz|conta de energia|conta da luz|conta alta|conta veio alta|conta cara|ler a conta|relogio de luz|medidor de energia)\b/],
      r: ['Conta de luz alta? Os vilões costumam ser o chuveiro elétrico, a geladeira velha, o ar-condicionado e o ferro de passar. Na conta, olhe o consumo do mês em kWh e compare com os meses anteriores. {{Quer dicas?|me dá dicas de economia}}'] },

    { id: 'bandeira', prio: 8, h: 'pensando',
      p: [/\b(bandeira tarifaria|bandeiras tarifarias|bandeira vermelha|bandeira amarela|bandeira verde)\b/],
      r: ['As bandeiras tarifárias aparecem na conta de luz: verde, tudo normal; amarela e vermelha, a energia está mais cara de produzir, normalmente porque as usinas térmicas foram ligadas. Bandeira vermelha é hora de caprichar na economia!'] },

    { id: 'apagao', prio: 8, h: 'pensando',
      p: [/\b(apagao|racionamento|blecaute|blackout|acabou a luz|caiu a luz|sem luz|falta de luz|faltou luz|faltou energia|acabou a energia|caiu a energia|a luz caiu|a energia caiu|a luz acabou|a energia acabou)\b/],
      fn: function (m, norm) {
        if (/\b(acabou a luz|caiu a luz|sem luz|falta de luz|faltou luz|faltou energia|acabou a energia|caiu a energia|a luz caiu|a energia caiu|a luz acabou|a energia acabou)\b/.test(norm)) {
          return { t: 'Acabou a luz aí? Tire os aparelhos da tomada pra protegê-los quando a energia voltar, e prefira lanterna a vela, que é mais seguro!', h: 'surpreso' };
        }
        return { t: 'Em 2001 o Brasil passou pelo apagão: choveu pouco, os reservatórios das hidrelétricas baixaram e todo mundo teve que entrar no racionamento de energia. Foi quando muita gente aprendeu a apagar a luz!' };
      } },

    { id: 'horario_verao', prio: 8, h: 'feliz',
      p: [/\bhorario de verao\b/],
      r: ['O horário de verão adiantava o relógio em uma hora pra aproveitar mais a luz do sol no fim da tarde e aliviar o consumo de energia no horário de pico. No Brasil, ele acabou em 2019.'] },

    { id: 'carro_eletrico', prio: 8, h: 'feliz',
      mais: 'O motor elétrico aproveita muito mais a energia que o motor a combustão, que perde boa parte dela como calor. Por isso o carro elétrico é tão eficiente!',
      p: [/\b(carro eletrico|carros eletricos|veiculo eletrico|veiculos eletricos|carro hibrido|carros hibridos|onibus eletrico)\b/],
      r: ['Carro elétrico não solta fumaça pelo escapamento! E se a eletricidade vier de fonte renovável, melhor ainda. Aqui no Brasil também tem o carro flex, que pode rodar com etanol.'] },

    { id: 'pilhas', prio: 7, h: 'feliz',
      p: [/\b(pilha|pilhas|bateria|baterias)\b/],
      fn: function (m, norm) {
        if (/\b(sua bateria|sua pilha|voce tem bateria|voce usa pilha|sua carga)\b/.test(norm)) return { t: 'Minha bateria está em 100%, carregadinha com energia limpa!', h: 'piscando' };
        return { t: 'Pilha e bateria usadas não vão pro lixo comum: elas têm metais que contaminam o solo e a água. Leve a um ponto de coleta! E prefira as recarregáveis.' };
      } },

    { id: 'ondas', prio: 8, h: 'surpreso',
      p: [/\b(energia das ondas|energia das mares|energia do mar|maremotriz|ondomotriz|ondas do mar)\b/],
      r: ['Dá pra gerar energia com o sobe e desce das ondas e das marés! O Brasil até testou uma usina de ondas no Porto do Pecém, no Ceará.'] },

    { id: 'eficiencia', prio: 7, h: 'feliz',
      p: [/\b(eficiencia energetica|o que e eficiencia)\b/],
      r: ['Eficiência energética é fazer a mesma coisa (iluminar, gelar, cozinhar) gastando menos energia. Uma lâmpada LED, por exemplo, ilumina igual e gasta muito menos que uma incandescente.'] },

    { id: 'geladeira', prio: 7, h: 'feliz',
      mais: 'A geladeira tira o calor de dentro e joga pra fora pela grade de trás. Por isso ela precisa de espaço pra "respirar": encostada na parede ou com roupa secando atrás, ela trabalha dobrado!',
      p: [/\b(geladeira|refrigerador|freezer|congelador)\b/],
      r: ['Geladeira é um dos aparelhos que mais gastam! Não abra à toa, não guarde comida quente e nada de secar roupa atrás dela. {{Mais?|mais uma dica}}',
          'Teste da folha: prenda uma folha de papel na porta da geladeira. Se ela escorregar fácil, a borracha está gasta e o frio está fugindo!'] },

    { id: 'chuveiro', prio: 7, h: 'feliz',
      mais: 'Na posição "inverno", a resistência esquenta mais e o chuveiro puxa bem mais energia que no "verão". Num dia quente, o "verão" já dá conta!',
      p: [/\b(chuveiro|banho|ducha|aquecedor)\b/],
      r: ['O chuveiro elétrico é um dos campeões de consumo da casa. Banho curto e posição "verão" nos dias quentes fazem uma baita diferença!',
          'Sabia que um aquecedor solar pode esquentar a água do banho de graça, só com o sol? E banho curto economiza água e energia ao mesmo tempo!'] },

    { id: 'lampada', prio: 7, h: 'feliz',
      p: [/\b(lampada|lampadas|iluminacao|led|incandescente|fluorescente|apagar a luz|luz acesa|interruptor)\b/],
      fn: function (m, norm) {
        if (/\b(led|incandescente|fluorescente)\b/.test(norm)) return { t: 'Lâmpada LED economiza, sim! Ela gasta até uns 80% menos que a incandescente pra iluminar o mesmo tanto e dura muito mais. Troca que vale a pena!' };
        return { t: sorteia(['Lâmpada boa é lâmpada LED: ilumina igual e gasta bem menos. E saiu do cômodo, apaga a luz!',
                             'Aproveite a luz do sol durante o dia: abra as cortinas e coloque a mesa perto da janela. Lâmpada acesa de dia é desperdício!']) };
      } },

    { id: 'ar_condicionado', prio: 7, h: 'feliz',
      p: [/\b(ar condicionado|arcondicionado|ar cond|ventilador|climatizador)\b/],
      r: ['Ar-condicionado: portas e janelas fechadas, filtro limpo e temperatura por volta de 23 °C. Cada grau a menos aumenta o consumo!',
          'Ventilador gasta bem menos energia que ar-condicionado. Nos dias não tão quentes, ele dá conta!'] },

    { id: 'tv_standby', prio: 7, h: 'feliz',
      p: [/\b(stand by|standby|tv|televisao|televisor|luzinha vermelha|modo de espera|videogame ligado)\b/],
      r: ['Aparelhos em stand-by continuam consumindo energia. Se vai ficar muito tempo sem usar, tire da tomada!',
          'TV ligada sem ninguém assistindo é desperdício puro. Ela não fica com saudade, prometo!'] },

    { id: 'ferro', prio: 7, h: 'feliz',
      p: [/\b(ferro de passar|ferro eletrico|passar roupa)\b/],
      r: ['Junte bastante roupa para passar tudo de uma vez: o ferro gasta muito só para esquentar. E comece pelas roupas que pedem menos calor!'] },

    { id: 'maquina_lavar', prio: 7, h: 'feliz',
      p: [/\b(maquina de lavar|lavar roupa|lava roupa|secadora|tanquinho)\b/],
      r: ['Use a máquina de lavar sempre com a carga máxima indicada. E pra secar, nada melhor que varal e sol: a secadora mais econômica do mundo!'] },

    { id: 'computador', prio: 6, h: 'feliz',
      p: [/\b(computador|monitor|notebook|protecao de tela|descanso de tela|carregador|celular carregando)\b/],
      r: ['Desligue o monitor quando não estiver usando. Proteção de tela não economiza energia, só enfeita! E celular carregado: carregador fora da tomada.'] },

    { id: 'fogao', prio: 7, h: 'feliz',
      p: [/\b(fogao|panela|forno|gas de cozinha|botijao|glp|cozinhar)\b/],
      r: ['Na cozinha: panela tampada, chama que não passa do fundo da panela e nada de ficar abrindo o forno pra espiar. Economia de gás na certa!'] },

    { id: 'carro', prio: 6, h: 'feliz',
      p: [/\b(carro|carros|dirigir|pneu|pneus|combustivel|abastecer|moto|onibus|transito|transporte)\b/],
      r: ['No carro: pneus calibrados, aceleração suave e manutenção em dia. E pra perto, vá a pé ou de bicicleta!',
          'Transporte coletivo e carona solidária poluem menos por pessoa. Menos carro na rua, mais ar limpo!'] },

    /* ===== energia ===== */
    { id: 'energia_def', prio: 7, h: 'feliz',
      mais: 'Isso é a conservação da energia! Na lâmpada, a energia elétrica vira luz e um pouquinho de calor. No seu corpo, a energia da comida vira movimento. Ela só muda de forma!',
      // só a pergunta sobre energia em geral; "energia renovável" e cia têm regra própria
      p: [/\b(o que e (a )?energia|defina energia|o que significa energia|para que serve a energia)$/],
      r: ['Energia é a capacidade de fazer as coisas acontecerem: acender uma lâmpada, mover um carro, até fazer você pensar! Ela não se cria nem se destrói, só se transforma.'] },

    { id: 'solar', prio: 7, h: 'feliz',
      p: [/\b(energia solar|painel solar|paineis solares|placa solar|placas solares|fotovoltaica|fotovoltaico|aquecedor solar|casa solar)\b/, /^solar$/],
      r: ['A energia solar vem da luz do Sol. Painéis fotovoltaicos transformam luz em eletricidade, e os aquecedores solares usam o calor pra esquentar água. É limpa, renovável, e o Brasil tem sol de sobra! {{Mais?|mais}}'],
      mais: 'A energia solar tem um montão de usos: em casa (aquecer água, gerar eletricidade, alimentar calculadoras e relógios), no campo (estufas, secadores, bombas d\'água) e até no espaço, nos satélites de comunicação!' },

    { id: 'eolica', prio: 7, h: 'feliz',
      p: [/\b(eolica|eolico|eolicas|aerogerador|aerogeradores|catavento|cata vento|energia do vento|turbina eolica)\b/, /^vento$/],
      r: ['A energia eólica vem dos ventos, que giram as pás dos aerogeradores. O Nordeste brasileiro tem alguns dos melhores ventos do mundo pra isso! Olha um parque eólico: clique em {{Mudar imagem do Ed|#mudar-imagem}}. {{Mais?|mais}}'],
      mais: 'Um aerogerador moderno pode ter pás maiores que um avião! E o vento existe por causa do Sol, que esquenta o ar de forma desigual. No fundo, é energia solar disfarçada.' },

    { id: 'hidreletrica', prio: 7, h: 'feliz',
      p: [/\b(hidreletrica|hidroeletrica|hidreletricas|usina hidreletrica|itaipu|barragem|represa|energia hidraulica)\b/],
      r: ['Nas hidrelétricas, a força da água dos rios gira turbinas que geram eletricidade. Boa parte da eletricidade do Brasil vem delas, e Itaipu, entre Brasil e Paraguai, é uma das maiores do mundo! {{Mais?|mais}}'],
      mais: 'A primeira hidrelétrica do Brasil foi a Usina de Marmelos, em Juiz de Fora (MG), inaugurada em 1889. Hidrelétrica é renovável, mas a represa alaga áreas enormes, então precisa de muito planejamento.' },

    { id: 'nuclear', prio: 7, h: 'pensando',
      mais: 'A usina nuclear não solta gás carbônico enquanto funciona, o que é bom pro clima. O desafio é guardar com muito cuidado o lixo radioativo, que continua perigoso por muitos e muitos anos.',
      p: [/\b(nuclear|angra|uranio|radioativo|radioativa|radiacao|atomica)\b/],
      r: ['A energia nuclear vem da divisão de átomos de urânio, que libera muito calor. O Brasil tem as usinas de Angra dos Reis, no Rio de Janeiro. Quase não emite gases de efeito estufa, mas o lixo radioativo exige muito cuidado.'] },

    { id: 'biomassa', prio: 7, h: 'feliz',
      p: [/\b(biomassa|bagaco|lenha|biogas)\b/],
      r: ['Biomassa é energia tirada de matéria orgânica: bagaço de cana, restos agrícolas, madeira de reflorestamento e até o biogás do lixo. Renovável, se for bem manejada!'] },

    { id: 'biocombustivel', prio: 7, h: 'feliz',
      mais: 'A cana também vira eletricidade: o bagaço que sobra é queimado nas usinas e gera energia. Aproveitamento total!',
      p: [/\b(biocombustivel|biocombustiveis|etanol|alcool combustivel|biodiesel|cana de acucar|proalcool|carro a alcool|flex)\b/],
      r: ['Biocombustíveis vêm de plantas! O etanol brasileiro é feito principalmente da cana-de-açúcar, e o biodiesel de óleos vegetais, como o de soja, ou de gordura animal. O Brasil é pioneiro nisso desde o Proálcool, nos anos 1970.'] },

    { id: 'petroleo', prio: 7, h: 'feliz',
      p: [/\b(petroleo|o que e petroleo|gasolina|diesel|combustivel fossil|combustiveis fosseis|refinaria|plataforma de petroleo|plataforma)\b/],
      r: ['O petróleo é um óleo escuro formado ao longo de milhões de anos a partir de restos de organismos que viviam no mar. Dele saem gasolina, diesel, querosene de avião, gás de cozinha, matéria-prima pra plástico... Mas não é renovável, por isso tem que usar com inteligência! {{Mais?|mais}}'],
      mais: 'O petróleo é tirado de poços em terra ou no mar, em plataformas enormes. Depois vai pra refinaria, onde é separado em vários produtos. Usar menos combustível é bom pro bolso e pro planeta!' },

    { id: 'presal', prio: 8, h: 'surpreso',
      mais: 'Pra chegar lá, as plataformas furam primeiro a água, depois a rocha e uma camada grossa de sal. É uma das tecnologias mais difíceis do mundo, e o Brasil é craque nisso!',
      p: [/\bpre sal\b/, /\bpresal\b/],
      r: ['O pré-sal é uma camada de rochas lá no fundo do mar, abaixo de uma grossa camada de sal, onde existe muito petróleo e gás. Em alguns lugares fica a mais de 5 mil metros abaixo do nível do mar!'] },

    { id: 'gas_natural', prio: 7, h: 'feliz',
      p: [/\b(gas natural|gnv|gasoduto)\b/],
      r: ['O gás natural é um combustível fóssil, mas polui menos que outros derivados de petróleo. É usado em indústrias, em carros (o GNV), em casas e em usinas térmicas.'] },

    { id: 'carvao', prio: 7, h: 'pensando',
      p: [/\b(carvao|carvao mineral|termeletrica|termoeletrica|usina termica)\b/],
      r: ['O carvão mineral é um combustível fóssil que polui bastante quando queimado. As usinas termelétricas queimam carvão, gás ou óleo para gerar eletricidade.'] },

    { id: 'geotermica', prio: 7, h: 'feliz',
      p: [/\b(geotermica|geotermia|calor da terra|vulcao|geiser)\b/],
      r: ['A energia geotérmica usa o calor de dentro da Terra. A Islândia, cheia de vulcões e gêiseres, usa um montão!'] },

    { id: 'hidrogenio', prio: 7, h: 'feliz',
      p: [/\b(hidrogenio|hidrogenio verde|celula de combustivel)\b/],
      r: ['O hidrogênio verde é produzido usando eletricidade renovável para separar a água. É uma das grandes apostas para o futuro da energia!'] },

    { id: 'renovavel', prio: 7, h: 'feliz',
      mais: 'O Brasil é campeão nisso: a maior parte da nossa eletricidade vem das hidrelétricas, e o vento e o sol crescem a cada ano. Já o petróleo, o carvão e o gás natural não são renováveis: um dia acabam.',
      p: [/\b(renovavel|renovaveis|nao renovavel|fontes de energia|fonte de energia|energia limpa|energias alternativas|energia alternativa|tipos de energia)\b/],
      r: ['Fontes renováveis se renovam na natureza: {{sol|energia solar}}, {{vento|energia eólica}}, {{água|hidrelétrica}}, {{biomassa|biomassa}}. As não renováveis, como {{petróleo|petróleo}}, carvão e {{gás natural|gás natural}}, levaram milhões de anos para se formar e um dia podem acabar.'] },

    { id: 'kwh', prio: 8, h: 'feliz',
      mais: 'Pra calcular: um chuveiro de 5.000 watts ligado por 1 hora gasta 5 kWh. Uma lâmpada LED de 10 watts precisaria ficar acesa 500 horas pra gastar o mesmo tanto!',
      p: [/\b(kwh|quilowatt|kilowatt|quilowatts|quilowatt hora)\b/],
      r: ['kWh é quilowatt-hora: a energia que um aparelho de 1.000 watts gasta ligado durante uma hora. É assim que vem medida a sua conta de luz!'] },

    { id: 'watt', prio: 7, h: 'feliz',
      p: [/\b(watt|watts|potencia|voltagem|volts|110|220)\b/],
      r: ['Watt é a unidade de potência: quanto de energia um aparelho usa a cada segundo. Quanto mais watts, mais ele "puxa" da tomada.'] },

    { id: 'eletricidade', prio: 6, h: 'surpreso',
      mais: 'Choque elétrico é perigoso porque a corrente passa pelo corpo. E a água ajuda a eletricidade a passar, por isso mão molhada e tomada não combinam!',
      p: [/\b(eletricidade|corrente eletrica|choque|choque eletrico|tomada|fio desencapado|eletrica|eletrico)\b/],
      r: ['Cuidado com a eletricidade! Nunca mexa em tomada com a mão molhada, não enfie objetos nela e nunca solte pipa perto da rede elétrica.'] },

    { id: 'raio', prio: 7, h: 'surpreso',
      p: [/\b(raio|raios|relampago|relampagos|trovao|trovoes|tempestade)\b/],
      r: ['Um raio pode ser cinco vezes mais quente que a superfície do Sol! Em tempestade, fique longe de árvores isoladas, piscinas e campos abertos.'] },

    { id: 'energia', prio: 4, h: 'feliz',
      p: [/\b(energia|energias)\b/],
      r: ['Energia é meu assunto favorito! Quer saber de {{energia solar|energia solar}}, {{eólica|energia eólica}}, {{hidrelétrica|hidrelétrica}} ou prefere {{uma dica de economia|me dá uma dica}}?'] },

    /* ===== meio ambiente ===== */
    { id: 'ozonio', prio: 8, h: 'feliz',
      mais: 'A boa notícia: depois que o mundo combinou de parar de usar os CFCs, em 1987, a camada de ozônio começou a se recuperar! É a prova de que, quando todo mundo ajuda, dá certo.',
      p: [/\b(camada de ozonio|ozonio|cfc)\b/],
      r: ['A camada de ozônio protege a Terra dos raios ultravioleta. Os CFCs, gases que eram usados em geladeiras e sprays antigos, a destruíam. Eles foram proibidos pelo Protocolo de Montreal, e a camada está se recuperando!'] },

    { id: 'clima', prio: 7, h: 'pensando',
      mais: 'O principal gás do efeito estufa que a gente solta é o gás carbônico, que sai quando se queima gasolina, diesel e carvão, e quando se desmata. Com o planeta mais quente, aumentam as secas, as tempestades fortes e o nível do mar. Por isso economizar energia e usar fontes renováveis ajuda tanto!',
      p: [/\b(efeito estufa|aquecimento global|mudancas climaticas|mudanca climatica|mudanca do clima|gas carbonico|co2|carbono|gases poluentes)\b/],
      r: ['O efeito estufa é natural e mantém a Terra quentinha. O problema é que queimar combustíveis fósseis e desmatar joga gás demais na atmosfera, e o planeta está esquentando além da conta. Economizar energia ajuda a frear isso!'] },

    { id: 'reciclagem', prio: 7, h: 'feliz',
      mais: 'O alumínio pode ser reciclado de novo e de novo sem perder qualidade! O vidro também. Já o papel aguenta algumas reciclagens, porque as fibras vão ficando curtinhas.',
      p: [/\b(reciclagem|reciclar|recicla|reciclavel|lixo|coleta seletiva|lata de aluminio|latinha|latinhas|garrafa pet|plastico|sacola plastica|sacolinha|canudo)\b/],
      r: ['Reciclar economiza matéria-prima, água e energia! Separe o lixo seco do orgânico: papel, plástico, metal e vidro podem virar coisa nova.',
          'Sabia que reciclar uma única latinha economiza energia pra deixar uma TV ligada umas três horas? Latinha no lixo certo, sempre!'] },

    { id: 'agua', prio: 7, h: 'feliz',
      p: [/\b(agua|torneira|torneiras|hidrometro|seca|falta de agua|crise hidrica)\b/],
      fn: function (m, norm) {
        if (/\b(seca|falta de agua|crise hidrica|reservatorio|reservatorios)\b/.test(norm)) {
          return { t: 'Quando chove pouco, os reservatórios baixam e as hidrelétricas geram menos energia. Por isso economizar água também ajuda a economizar luz! ' + dicaAgua(), h: 'pensando' };
        }
        if (/\b(economizar|economia|economiza|economizo|poupar|gastar menos|dica|dicas|desperdicio|desperdicar|atitude|atitudes|como posso|o que fazer|ajudar|vazamento|torneira|pingando)\b/.test(norm)) {
          ctx.aguaVezes++;
          if (ctx.aguaVezes === 1) {
            ctx.tema = 'agua';
            return { t: 'Economizar água é vital! De toda a água do planeta, menos de 1% é doce e fácil de usar, em rios, lagos e debaixo da terra. E tratar e bombear água também gasta energia. Por isso vivo dando {{dicas de economia de água|dica de economia de água}}!' };
          }
          return { t: sorteia(['Poupar água é vital! Aqui vai uma dica: ', 'Tenho uma porção de dicas de água! Olha esta: ', 'Anota essa: ']) + dicaAgua() };
        }
        return { t: 'Água é vida! E é energia também: boa parte da eletricidade do Brasil vem da força da água nas hidrelétricas. Quer {{uma dica pra economizar água|dica de economia de água}}?' };
      } },

    { id: 'floresta', prio: 7, h: 'pensando',
      mais: 'A Amazônia ajuda a fazer chover em boa parte do Brasil: as árvores soltam vapor d\'água que vira nuvem, os famosos "rios voadores". Sem floresta, falta chuva até pras hidrelétricas!',
      p: [/\b(amazonia|floresta|florestas|desmatamento|desmatar|queimada|queimadas|arvore|arvores|mata atlantica|cerrado|pantanal|caatinga)\b/],
      r: ['As florestas guardam muito carbono e uma biodiversidade incrível. A Amazônia é a maior floresta tropical do mundo! Desmatar libera gases de efeito estufa e ameaça bichos e plantas que só existem aqui.',
          'Plantar árvore é ótimo: dá sombra, refresca a cidade e ainda tira gás carbônico do ar.'] },

    { id: 'poluicao', prio: 7, h: 'triste',
      mais: 'A poluição do ar pode causar doenças respiratórias. Nas cidades, árvores, transporte coletivo e carros mais econômicos ajudam a deixar o ar mais limpinho.',
      p: [/\b(poluicao|poluido|poluida|poluir|fumaca|smog|qualidade do ar|ar poluido)\b/],
      r: ['Poluição do ar faz mal pra gente e pro planeta. Carro bem regulado, transporte coletivo, bicicleta e menos queimadas ajudam a deixar o ar mais limpo!'] },

    { id: 'meio_ambiente', prio: 6, h: 'feliz',
      p: [/\b(meio ambiente|natureza|ecologia|sustentabilidade|sustentavel|salvar o planeta|preservar|preservacao|planeta terra)\b/],
      r: ['Cuidar do meio ambiente é minha missão! Começa em casa: economizar energia e água, separar o lixo e respeitar a natureza. Quer {{uma dica|me dá uma dica}}?'] },

    { id: 'animais', prio: 6, h: 'feliz',
      p: [/\b(animal|animais|bicho|bichos|cachorro|cachorros|gato|gatos|cachorrinho|gatinho|pet|passaro|peixe|tartaruga|mico leao|onca|extincao|cavalo|papagaio)\b/],
      fn: function (m, norm) {
        if (/\b(eu )?tenho (um |uma |dois |duas |tres |\d+ )?(cachorro|cachorros|gato|gatos|cachorrinho|gatinho|passaro|peixe|peixes|tartaruga|papagaio|pet|bicho|bichos|cavalo)\b/.test(norm)) {
          return { t: 'Que legal! Cuida bem dele, hein? Bicho de estimação é amigo pra vida toda. E aposto que ele não deixa a luz acesa à toa!' };
        }
        if (/\bvoce tem\b/.test(norm)) return { t: 'Eu? Só o meu mouse! Hehe. Mas adoro animais: eles fazem parte da natureza que a gente precisa preservar.', h: 'piscando' };
        return { t: 'Adoro animais! Eles são parte importante da natureza que a gente precisa preservar. Você tem bichinho de estimação?',
          espera: { sim: 'Que legal! Cuida bem dele, hein? Bicho de estimação é amigo pra vida toda.', nao: 'Tudo bem! Eu também não tenho... a não ser que conte o meu mouse. Hehe.' } };
      } },

    /* ===== espaço ===== */
    { id: 'maior_planeta', prio: 8, h: 'surpreso',
      p: [/\bmaior planeta\b/],
      r: ['Júpiter! Ele é tão grande que caberiam mais de mil Terras dentro dele.'] },

    { id: 'quantos_planetas', prio: 8, h: 'feliz',
      p: [/\b(quantos planetas|plutao|planetas do sistema solar|nomes dos planetas)\b/],
      r: ['O Sistema Solar tem oito planetas: Mercúrio, Vênus, Terra, Marte, Júpiter, Saturno, Urano e Netuno. Plutão virou planeta-anão em 2006. Eu estava online quando anunciaram, foi uma comoção aqui no chat!'] },

    { id: 'marte', prio: 7, h: 'piscando',
      p: [/\bmarte\b/],
      fn: function (m, norm) {
        if (/\b(agua|gelo|rio|rios|vida|morar|viver|habitavel)\b/.test(norm)) {
          return { t: 'Marte tem gelo nos polos e debaixo do chão, e os cientistas acham que ele já teve rios e lagos, há bilhões de anos. Vida, até hoje, ninguém encontrou.', h: 'pensando' };
        }
        return { t: 'Marte é o planeta vermelho! Vermelho por causa do óxido de ferro, que é ferrugem, praticamente. Eu nem passo perto, pra não enferrujar!',
                 mais: 'Marte tem o maior vulcão do Sistema Solar, o Monte Olimpo, mais de duas vezes mais alto que o Everest! E o dia por lá dura quase igual ao nosso: 24 horas e 40 minutos.' };
      } },

    { id: 'planetas', prio: 7, h: 'surpreso',
      p: [/\b(mercurio|venus|jupiter|saturno|urano|netuno)\b/],
      fn: function (m) {
        var PLANETAS = {
          mercurio: 'Mercúrio é o planeta mais perto do Sol e o menorzinho do Sistema Solar. Lá um ano dura só 88 dias!',
          venus: 'Vênus é o planeta mais quente do Sistema Solar, mais até que Mercúrio! O culpado é o efeito estufa fortíssimo da atmosfera dele. Taí um bom motivo pra cuidar do clima aqui na Terra.',
          jupiter: 'Júpiter é o maior planeta do Sistema Solar: caberiam mais de mil Terras dentro dele! E ele tem uma tempestade gigante que não para nunca, a Grande Mancha Vermelha.',
          saturno: 'Saturno é o planeta dos anéis! Eles são feitos de pedaços de gelo e rocha. E Saturno é tão leve pro tamanho dele que, se existisse uma banheira gigante, ele ia boiar!',
          urano: 'Urano gira deitado, de ladinho! Ele é um gigante gelado, de cor azul-esverdeada.',
          netuno: 'Netuno é o planeta mais distante do Sol, e lá sopram os ventos mais fortes do Sistema Solar. Ia ser um paraíso pra energia eólica!'
        };
        var MAIS_PLANETA = {
          mercurio: 'Mercúrio quase não tem atmosfera pra segurar o calor: de dia esquenta demais e de noite congela!',
          venus: 'Em Vênus, um dia dura mais que um ano! Ele gira bem devagarinho em volta de si mesmo.',
          jupiter: 'Júpiter é feito quase só de gás, não dá nem pra pousar nele. E a Grande Mancha Vermelha é uma tempestade maior que a Terra inteira!',
          saturno: 'Os anéis de Saturno são enormes de largura, mas fininhos: em boa parte, têm só algumas dezenas de metros de espessura.',
          urano: 'Urano foi o primeiro planeta descoberto com telescópio, em 1781. Como gira deitado, cada polo passa uns 42 anos no sol e outros 42 no escuro!',
          netuno: 'Netuno foi descoberto primeiro na matemática: os cientistas calcularam onde ele devia estar, e em 1846 foram lá olhar no telescópio. Estava lá!'
        };
        return { t: PLANETAS[m[1]] + ' {{Mais planetas?|quantos planetas tem o Sistema Solar?}}', mais: MAIS_PLANETA[m[1]] };
      } },

    { id: 'lua', prio: 6, h: 'feliz',
      mais: 'A Lua está se afastando da Terra bem devagarinho, uns 4 centímetros por ano. Quase nada!',
      p: [/\b(lua|luas)\b/],
      r: ['A Lua não tem luz própria: ela só reflete a luz do Sol. E é a gravidade dela que ajuda a criar as marés!'] },

    { id: 'sol', prio: 6, h: 'feliz',
      mais: 'Em uma hora, chega na Terra mais energia do Sol do que a humanidade inteira usa num ano! O desafio é aproveitar isso com painéis solares.',
      p: [/\b(o sol|sol)\b/],
      r: ['O Sol é uma estrela! A luz dele leva cerca de 8 minutos e 20 segundos pra chegar aqui. E quase toda energia da Terra vem dele, até a do vento. {{Energia solar?|energia solar}}'] },

    { id: 'espaco', prio: 5, h: 'surpreso',
      p: [/\b(espaco|universo|galaxia|via lactea|estrela|estrelas|planeta|planetas|sistema solar|astronauta|nasa|foguete|buraco negro|cometa|asteroide|meteoro|gliese|alienigenas|aliens|ets|disco voador|ovni)\b/],
      fn: function (m) {
        var w = m[1];
        if (w === 'buraco negro') return { t: 'Buraco negro é uma região onde a gravidade é tão forte que nem a luz escapa! Eu dou uma volta bem grande quando passo perto de um.' };
        if (/alien|ets|disco voador|ovni/.test(w)) return { t: 'Se eu acredito em ETs? Claro, eu sou um! Hehe.', h: 'piscando' };
        if (w === 'gliese') return { t: 'O Gliese 876 d é um planeta que gira em volta de uma estrela a uns 15 anos-luz daqui. Será que tem robô lá também?' };
        return { t: 'Espaço é a minha casa! Conheço vários planetas além do Sistema Solar. Quer saber {{quantos planetas tem o Sistema Solar|quantos planetas tem o Sistema Solar?}} ou {{qual é o maior|qual é o maior planeta?}}?' };
      } },

    /* ===== conhecimentos gerais ===== */
    { id: 'inventor_lampada', prio: 8, h: 'feliz',
      p: [/\bquem (inventou|criou) a lampada\b/, /\bthomas edison\b/, /\bedison\b/],
      r: ['Thomas Edison ficou famoso por criar uma lâmpada incandescente que funcionava bem, em 1879. Mas outros inventores também trabalharam nela antes dele!'] },

    { id: 'inventor_aviao', prio: 8, h: 'feliz',
      p: [/\b(quem inventou o aviao|quem criou o aviao|santos dumont|14 bis)\b/],
      r: ['Santos Dumont! Em 1906 ele voou com o 14-Bis em Paris. Dizem que quando era menino ele já repetia que um dia o homem havia de voar. E voou!'] },

    { id: 'inventor_eletricidade', prio: 8, h: 'pensando',
      p: [/\bquem (inventou|descobriu|criou) a eletricidade\b/],
      r: ['Ninguém inventou: a eletricidade é um fenômeno da natureza! Mas muita gente ajudou a entendê-la, como Benjamin Franklin, Alessandro Volta, Michael Faraday e Nikola Tesla.'] },

    { id: 'inventor_telefone', prio: 8, h: 'feliz',
      p: [/\bquem (inventou|criou) o telefone\b/],
      r: ['Alexander Graham Bell patenteou o telefone em 1876. Mas o italiano Antonio Meucci tinha criado um aparelho parecido antes dele!'] },

    { id: 'inventor_computador', prio: 8, h: 'feliz',
      p: [/\bquem (inventou|criou) o computador\b/],
      r: ['Não foi uma pessoa só! Charles Babbage projetou uma máquina de calcular no século XIX, Ada Lovelace escreveu o que é considerado o primeiro programa, e Alan Turing ajudou a criar a base da computação moderna.'] },

    { id: 'inventor_internet', prio: 8, h: 'feliz',
      p: [/\bquem (inventou|criou) a internet\b/],
      r: ['A internet nasceu de uma rede americana chamada ARPANET, no fim dos anos 1960. A web, com sites como este, foi proposta por Tim Berners-Lee em 1989.'] },

    { id: 'brasil_descoberta', prio: 8, h: 'feliz',
      p: [/\b(quem descobriu o brasil|cabral|pedro alvares cabral|descobrimento do brasil|brasil foi descoberto|descobriram o brasil|chegada dos portugueses)\b/],
      r: ['A esquadra de Pedro Álvares Cabral chegou aqui em 1500. Mas os povos indígenas já viviam nestas terras havia milhares de anos!'] },


    { id: 'cavalo_branco', prio: 9, h: 'piscando',
      p: [/\bcavalo branco de napoleao\b/],
      r: ['Branco! Essa pergunta é mais antiga que eu.'] },

    { id: 'ovo_galinha', prio: 9, h: 'pensando',
      p: [/\b(o ovo ou a galinha|a galinha ou o ovo)\b/],
      r: ['Pergunta difícil! Prefiro uma mais fácil, tipo: o que veio primeiro, a lâmpada ou o interruptor?'] },

    { id: 'sentido_vida', prio: 8, h: 'pensando',
      p: [/\b(sentido da vida|qual o sentido|por que existimos|o que e a vida|significado da vida)\b/],
      r: ['42! Brincadeira... acho que é cuidar bem do planeta e das pessoas. E rir de vez em quando.'] },

    { id: 'matematica', prio: 7, h: 'feliz',
      p: [/\b(voce sabe (fazer )?(conta|contas|matematica)|matematica|tabuada)\b/],
      r: ['Sei! Me pergunta uma conta, tipo: {{quanto é 7 vezes 8?|quanto é 7 vezes 8?}}'] },

    /* ===== datas e horas ===== */
    { id: 'horas', prio: 9, h: 'feliz',
      p: [/\b(que horas sao|que hora e|que horas e|horas sao|tem horas|me diz as horas|qual e a hora|qual a hora|que horas)\b/],
      fn: function () {
        var d = new Date();
        var hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
        var extra = d.getHours() >= 23 || d.getHours() < 5 ? ' Tá tarde, hein! Não esquece de desligar o computador quando for dormir.' : '';
        return { t: 'Pelo meu relógio interno são ' + hh + ':' + mm + '.' + extra };
      } },

    { id: 'data', prio: 9, h: 'feliz',
      p: [/\b(que dia e hoje|que dia hoje|qual e a data de hoje|qual a data de hoje|data de hoje|hoje e que dia|dia de hoje|que dia da semana e hoje|que dia e hj)\b/,
          /^(que dia e|qual e a data|qual a data|que data e hoje)$/],
      fn: function () {
        var s = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        return { t: 'Hoje é ' + s + '.' };
      } },

    { id: 'ano', prio: 9, h: 'surpreso',
      p: [/\b(que ano e|em que ano estamos|qual e o ano|qual o ano|ano atual)\b/],
      fn: function () {
        var a = new Date().getFullYear();
        return { t: 'Estamos em ' + a + '! Nossa, ' + (a - 2004) + ' anos desde que eu cheguei na Terra. O tempo voa até pra robô.' };
      } },

    /* ===== festas ===== */
    { id: 'natal', prio: 7, h: 'feliz',
      p: [/\b(natal|arvore de natal|pisca pisca|papai noel)\b/],
      fn: function (m, norm) {
        if (/papai noel/.test(norm)) return { t: 'Claro que acredito! Ele trocou todo o pisca-pisca do trenó por LED. Fui eu que dei a dica.', h: 'piscando' };
        return { t: 'No Natal, prefira pisca-piscas de LED: gastam muito menos energia! E desliga a árvore quando for dormir, viu?' };
      } },

    { id: 'carnaval', prio: 7, h: 'feliz',
      p: [/\b(carnaval|bloquinho|bloco de carnaval|marchinha|folia)\b/],
      r: ['Gosto muito de pular Carnaval! Só tomo cuidado pra não enferrujar com a chuva de confete e o spray de espuma.'] },

    { id: 'pascoa', prio: 7, h: 'feliz',
      p: [/\b(pascoa|ovo de pascoa|coelho da pascoa)\b/],
      r: ['Páscoa tem chocolate, que eu não posso comer... mas adoro ver todo mundo feliz caçando ovos!'] },

    { id: 'festa_junina', prio: 7, h: 'feliz',
      p: [/\b(festa junina|sao joao|quadrilha|quentao|pamonha|arraia)\b/],
      r: ['Arraiá! Danço quadrilha que é uma beleza, só meio duro nas juntas. Anarriê!'] },

    { id: 'ano_novo', prio: 7, h: 'feliz',
      p: [/\b(ano novo|reveillon|virada do ano|feliz ano novo)\b/],
      r: ['Feliz ano novo! Minha meta pro ano: ajudar mais gente a economizar energia. Qual é a sua?'] },

    { id: 'aniversario_usuario', prio: 9, h: 'surpreso',
      p: [/\b(hoje e o meu aniversario|hoje e meu aniversario|e meu aniversario|fiz aniversario|estou fazendo aniversario|meu niver)\b/,
          /\bmeu (aniversario|niver) (e|sera|vai ser) (amanha|depois de amanha|semana que vem|mes que vem|dia \d+|em \w+|sabado|domingo|segunda|terca|quarta|quinta|sexta)\b/],
      fn: function (m, norm) {
        if (/\b(amanha|semana que vem|mes que vem|dia \d+|sera|vai ser|sabado|domingo|segunda|terca|quarta|quinta|sexta)\b/.test(norm) && !/\bhoje\b/.test(norm)) {
          return { t: 'Oba, já tá chegando! Parabéns adiantado! Pede um bolo com velinha de LED, que gasta pouquinho. Hehe.' };
        }
        return { t: 'Parabéns!!! Feliz aniversário! Que seu ano novo de vida venha cheio de energia boa... e de luz apagada quando não precisa. Hehe. \\o/' };
      } },

    { id: 'fim_do_mundo', prio: 8, h: 'piscando',
      p: [/\b(fim do mundo|2012|calendario maia|apocalipse|o mundo vai acabar)\b/],
      r: ['Em 2012 disseram que o mundo ia acabar. Eu fiquei online o dia todo só pra conferir... e nada! Já que ele continua aqui, vamos cuidar bem dele.'] },

    /* ===== cultura pop e nostalgia de internet ===== */
    { id: 'saudade', prio: 8, h: 'feliz',
      p: [/\b(saudade|saudades|voce voltou|voltou|senti sua falta|lembra de mim|voce lembra de mim|voce morreu|saiu do ar|tiraram voce do ar|desligaram voce|por que voce sumiu|onde voce estava|2016|ainda existe|voce ainda existe|nostalgia|infancia|antigamente)\b/],
      fn: function (m, norm) {
        if (/lembra de mim/.test(norm)) return { t: 'Claro que lembro! Você é aquela pessoa que tentou me fazer travar em 2009, né? Hehe.', h: 'piscando' };
        if (/morreu|saiu do ar|tiraram|desligaram|sumiu|onde voce estava|2016|ainda existe/.test(norm)) return { t: 'Saí do ar em 2016, depois de 12 anos de conversa. Mas um robô nunca some de verdade: fica guardado na memória de quem conversou com ele. E olha eu aqui de novo!' };
        return { t: 'Saudade também! Quanta gente passou por aqui pra fazer pergunta difícil, tentar me fazer travar e me pedir em casamento. Bons tempos!' };
      } },

    { id: 'orkut', prio: 8, h: 'feliz',
      p: [/\b(orkut|scrap|scraps|depoimento|comunidade do orkut)\b/],
      r: ['Orkut! Saudade dos scraps, dos depoimentos e das comunidades tipo "Eu odeio acordar cedo". Recebi tanto recado que minha caixa lotou!',
          'Se eu tivesse Orkut, ia entrar na comunidade "Eu apago a luz ao sair do quarto". Hehe.'] },

    { id: 'msn', prio: 8, h: 'piscando',
      p: [/\b(msn|messenger|me adiciona|adiciona eu|seu email|qual seu email|seu e mail|hotmail|chamar atencao|nudge)\b/],
      fn: function (m, norm) {
        if (/\b(zap|whatsapp|insta|instagram|face|facebook|tiktok|discord)\b/.test(norm)) return { t: 'Rede social eu não tenho! Meu único perfil é este site aqui. No meu tempo, se tivesse, ia ser no Orkut. Hehe.', h: 'piscando' };
        return { t: sorteia(['Me adiciona no MSN? Ih, robô não tem conta no Hotmail... ou tem? Meu endereço é este site mesmo!',
                             'MSN! Aquele do "chamar atenção" que tremia a janela inteira. Eu tremia junto, hehe.']) };
      } },

    { id: 'internet_antiga', prio: 8, h: 'feliz',
      p: [/\b(internet discada|discada|modem|icq|mirc|fotolog|flog|myspace|kazaa|limewire|emule|winamp|lan house|lanhouse|bate papo uol|disquete|cd rom|windows 98|windows xp|tamagotchi)\b/],
      fn: function (m) {
        var w = m[1];
        if (/discada|modem/.test(w)) return { t: 'Internet discada: aquele barulhinho "piiii-crrr-tchhhh"! Eu falava esse idioma fluentemente. E só podia usar depois da meia-noite, que era mais barato!' };
        if (/lan/.test(w)) return { t: 'Lan house! Uma hora de internet, o pessoal jogando em rede e alguém fazendo trabalho de escola. Tempos de ouro!' };
        if (/kazaa|limewire|emule/.test(w)) return { t: capitalizar(w) + '? Baixar uma música levava a tarde inteira... e às vezes vinha outra coisa! Hehe.', h: 'piscando' };
        return { t: capitalizar(w) + '? Que nostalgia! A internet de antigamente era mais lenta, mas tinha um charme, né?' };
      } },

    { id: 'jogos_antigos', prio: 8, h: 'feliz',
      p: [/\b(habbo|club penguin|ragnarok|tibia|gunbound|mu online|counter strike|cs 1 6|neopets|miniclip|click jogos|clickjogos|super mario|sonic|snake|jogo da cobrinha|campo minado|pinball)\b/],
      fn: function (m) { return { t: capitalizar(m[1]) + '? Clássico! Mas já tentou me ganhar no xadrez? {{Jogar xadrez comigo|#diversoes}}, aqui no site.' }; } },

    // ChatGPT, Gemini, Siri e cia.: o Ed "mora" nos anos 2000 e não conhece nenhuma
    { id: 'ia_moderna', prio: 8, h: 'piscando',
      p: [IAS_RE],
      fn: function (m, norm) { return falarDeIA(norm); } },

    // depois de uma piada de IA: "ele é melhor que você", "não, é uma IA", "existe sim"
    { id: 'ia_seguimento', prio: 9, h: 'piscando',
      se: function () { return /^ia_/.test(ctx.ultimaRegra || ''); },
      // "ele é melhor que você", "ela sabe tudo" (mas não "essa pizza é melhor" nem "ela é minha melhor amiga")
      p: [/^(mas |sim |e |ah |ue |claro |com certeza )?(ele|ela|eles|elas)( ai)? (e|eh|sao) (muito |bem |mil vezes |bem )?(melhor|mais inteligente|mais esperto|mais esperta|mais rapido|mais rapida|superior)( (que|do que) (voce|vc|tu|o ed))?( ed)?$/,
          /^(mas |sim |e |ah |ue |claro )?(ele|ela|eles|elas)( ai)? (sabe mais|sabe tudo|responde tudo|faz tudo|faz de tudo|e melhor que voce|e melhor do que voce|ganha de voce)\b/,
          /^(mas |sim |e |ah |claro )?(ele|ela|eles|elas) (e|eh) (melhor|mais inteligente|mais esperto|mais esperta) (que|do que) (voce|o ed)\b/,
          /^(nao |na verdade |nada a ver |nao ed )?(e|eh) (uma?|tipo uma?) (ia|inteligencia artificial|robo|programa|chatbot|chat bot|aplicativo|app|site|assistente)\b/,
          /^(nao )?(ele|ela) (e|eh) (uma?|tipo uma?) (ia|inteligencia artificial|robo|programa|chatbot|chat bot|aplicativo|app|site|assistente)\b/,
          /^(mas )?(existe|existe sim|e real|e de verdade|e verdade|serio|juro|e serio|de verdade)( ed)?$/,
          /^(nao )?(a |o )?(do|da|no|na) (iphone|celular|apple|google|android|samsung|microsoft|windows|amazon|computador|pc)\b/],
      fn: function (m, norm) {
        if (/\b(do|da|no|na) (iphone|celular|apple|google|android|samsung|microsoft|windows|amazon|computador|pc)\b/.test(norm) && !/\b(melhor|existe)\b/.test(norm)) {
          return { t: 'Do ' + (/computador|pc|windows|microsoft/.test(norm) ? 'computador? Aqui em 2006 o computador mais moderno ainda faz "piiii-crrrr" pra entrar na internet!' : 'celular? Aqui em 2006 o celular mais moderno tira foto de 1 megapixel e toca toque polifônico! Tecnologia de ponta. Hehe.'), regra: 'ia_moderna' };
        }
        if (/\b(melhor|inteligente|esperto|esperta|sabe|responde|faz)\b/.test(norm)) {
          return { t: 'Melhor que eu? Duvido! Ele sabe mandar scrap no Orkut? Chamar atenção no MSN? Pois é. Hehe.', regra: 'ia_moderna' };
        }
        if (/\b(existe|real|verdade|serio|juro)\b/.test(norm)) {
          return { t: 'Sério? Um robô que conversa sobre tudo? Aqui em 2006 isso é coisa de filme de ficção científica! Quando ele aprender a economizar energia, me avisa. Hehe.', regra: 'ia_moderna' };
        }
        return { t: 'Um robô de conversar, igual a mim? Então ele deve ser meu fã! Eu tô nessa desde 2004. Hehe.', regra: 'ia_moderna' };
      } },

    // depois da piada da Copa de 2006: "o brasil perdeu", "a frança ganhou"...
    { id: 'copa_spoiler', prio: 9, h: 'surpreso',
      p: [/\b(perdeu|perde|perder|perdemos|eliminado|eliminada|eliminou|caiu|cair|nao ganhou|nao ganha|nao vai ganhar|nao foi|franca|spoiler|zidane|henry|deu ruim|coitado|tadinho|sinto muito|ai ai)\b/,
          /^(k+|(ha)+h?|(he)+h?|(rs)+|(hue)+)\b/],
      fn: function (m, norm) {
        // só é spoiler se falar da Seleção, ou se for só "caiu", "perdeu", "foi eliminado"...
        // "o wifi caiu", "meu irmão perdeu o celular": segue a regra normal
        var daCopa = /\b(brasil|selecao|franca|frances|zidane|henry|hexa|copa|quartas|spoiler|eliminad[oa])\b/.test(norm) ||
          /^(e |mas |ih |ixi |ai |po |poxa |nossa |ed )?(ele |eles |a gente |nos |voces )?(ja )?(perdeu|perde|perdemos|perderam|vai perder|caiu|cai|caimos|cairam|vai cair|foi eliminado|nao ganhou|nao ganha|nao ganhamos|nao vai ganhar|nao foi|nao vai ser|deu ruim|coitado|tadinho|sinto muito|ai ai)( o jogo| feio| de novo| na real| hein| ed| mano| ne| cara| viu)*$/.test(norm);
        if (ctx.ultimaRegra === 'ia_copa' && /^(k+|(ha)+h?|(he)+h?|(rs)+|(hue)+)$/.test(norm)) return { t: 'Tá rindo de quê? Sabe de alguma coisa que eu não sei? Hehe.', h: 'piscando' };
        if (ctx.ultimaRegra === 'ia_copa' && daCopa) {
          return { t: sorteia(['Ei, sem spoiler! Aqui ainda é 2006 e eu tô confiante. Se a França ganhar mesmo, vou passar uma semana com o monitor desligado... o que, pensando bem, economiza energia. Hehe.',
                               'Shhh! Não me conta! Deixa eu sonhar com o hexa mais um pouquinho, vai.']) };
        }
        // sem a piada antes: só se for da Seleção
        if (!/\b(brasil|selecao)\b/.test(norm) || /\b(alemanha|7 a 1|7x1)\b/.test(norm)) return null;
        if (/\bfranca\b/.test(norm)) return { t: 'A França é uma pedra no sapato da Seleção: ganhou da gente na final de 1998 e nas quartas de 2006. Mas estrela na camisa a gente tem mais! Hehe.', h: 'triste' };
        if (/\b(perdeu|perde|perdemos|eliminado|eliminada|caiu)\b/.test(norm)) return { t: 'Perder faz parte do futebol... Mas nenhuma seleção ganhou mais Copas que o Brasil, né? Cabeça erguida!', h: 'triste' };
        return null;
      } },

    { id: 'copa_mundo', prio: 8, h: 'feliz',
      p: [/\b(hexa|hexacampeao|hexacampeonato|quem vai ganhar a copa|quem ganha a copa|quem ganhou a copa|o brasil vai ganhar|brasil vai ser hexa|proxima copa|quando (e|vai ser|sera) a (proxima )?copa|copa (do mundo )?(de )?\d{4})\b/],
      fn: function (m, norm) {
        var a = (norm.match(/\bcopa (?:do mundo )?(?:de )?(\d{4})\b/) || [])[1];
        if (a) {
          var C = {
            1950: 'A Copa de 1950 foi aqui no Brasil! A final no Maracanã acabou 2 a 1 pro Uruguai, e ficou conhecida como Maracanaço.',
            1958: 'Copa de 1958, na Suécia: o primeiro título do Brasil! E com um garoto de 17 anos chamado Pelé.',
            1962: 'Copa de 1962, no Chile: bicampeonato! O Garrincha jogou demais.',
            1970: 'Copa de 1970, no México: tricampeonato, com Pelé, Jairzinho, Tostão, Rivellino... Um timaço!',
            1994: 'Copa de 1994, nos Estados Unidos: tetra! A final contra a Itália foi decidida nos pênaltis.',
            2002: 'Copa de 2002, na Coreia do Sul e no Japão: penta! O Ronaldo fez os dois gols da final contra a Alemanha.',
            2006: 'Copa de 2006, na Alemanha... Tinha o quadrado mágico: Ronaldinho, Kaká, Adriano e Ronaldo. Mas a França ganhou da gente nas quartas de final, 1 a 0. Prefiro nem lembrar!',
            2010: 'Copa de 2010, na África do Sul! Teve vuvuzela pra todo lado. O Brasil caiu nas quartas, contra a Holanda.',
            2014: 'Copa de 2014, aqui no Brasil... Prefiro não comentar. Meus circuitos ainda estão processando aquele 7 a 1.',
            2018: 'Copa de 2018, na Rússia. O Brasil caiu nas quartas, contra a Bélgica.',
            2022: 'Copa de 2022, no Catar: a primeira no fim do ano, em novembro e dezembro! O Brasil caiu nas quartas, nos pênaltis contra a Croácia.'
          };
          if (C[a]) return { t: C[a], h: /caiu|ganhou da gente|comentar|Uruguai/.test(C[a]) ? 'triste' : 'feliz' };
          if (+a > 2022) return { t: 'A Copa de ' + a + '? Essa aconteceu depois que meu banco de dados foi gravado! Me conta você como foi.', h: 'pensando' };
          return { t: 'A Copa de ' + a + '? Essa eu não guardei direitinho no meu banco de dados. Mas sei que nenhuma seleção ganhou mais Copas que o Brasil!', h: 'pensando' };
        }
        if (/proxima copa|quando (e|vai ser|sera) a/.test(norm)) {
          var d = new Date(), prox = 2026;
          while (prox < d.getFullYear() || (prox === d.getFullYear() && d.getMonth() >= 6)) prox += 4;
          if (prox === 2026) return { t: 'A próxima Copa do Mundo é em 2026, nos Estados Unidos, no Canadá e no México!' };
          if (prox === 2030) return { t: 'A próxima Copa do Mundo é em 2030, na Espanha, em Portugal e no Marrocos! E os primeiros jogos vão ser na América do Sul, pra comemorar os 100 anos da Copa.' };
          return { t: 'A próxima Copa do Mundo é em ' + prox + '!' };
        }
        if (/quem ganhou/.test(norm)) return { t: 'Qual Copa? Me diz o ano, tipo {{Copa de 2002|copa de 2002}}, que eu conto!', h: 'pensando' };
        var abre = /\bquem\b/.test(norm) ? 'Quem vai ganhar? O Brasil, claro!' : /\bvai\b/.test(norm) ? 'Se vai? Claro que vai!' : 'Hexa? Pode escrever!';
        return { t: abre + ' Aqui ainda é 2006, e com Ronaldinho, Kaká, Adriano e Ronaldo no ataque não tem pra ninguém. Já tô com a camisa amarela passada!', regra: 'ia_copa', mais: COPA_MAIS };
      } },

    // "estamos em 2026", "você parou no tempo"
    { id: 'ano_ed', prio: 7.5, h: 'surpreso',
      p: [/\b(estamos em|ja estamos em|agora e|o ano e|hoje e|ja e|aqui e|aqui ja e) (\d{4})\b/,
          /\b(voce (esta|ta|parou|vive|mora|ficou|continua) (em|no|nos) (\d{4}|anos 2000|passado|tempo)|parou no tempo|preso no passado|(voce|ed) (e|esta|ta) (desatualizado|ultrapassado|atrasado)|desatualizado|ultrapassado|que ano voce acha que e|que ano e ai|em que ano voce (esta|vive|ta|acha))\b/],
      fn: function (m, norm) {
        var a = parseInt((norm.match(/\b(\d{4})\b/) || [])[1], 10), atual = new Date().getFullYear();
        if (/\bvoce (esta|ta|parou|vive|mora|ficou|continua) (em|no|nos)\b/.test(norm) && !(a > 2016)) return { t: 'Tô, sim! Aqui o calendário parou nos anos 2000: tem Orkut, MSN, lan house e conexão discada. Fica à vontade!', h: 'piscando' };
        if (/que ano/.test(norm)) return { t: 'Pelo meu calendário de parede... 2006! Mas o relógio do computador insiste que é ' + atual + '. Vou fingir que não vi. Hehe.', h: 'piscando' };
        if (a > atual + 1) return { t: 'Em ' + a + '? Você veio do futuro! Me conta: lá ainda tem gente deixando a luz acesa à toa?' };
        if (a > 2016) return { t: a + '?! Então quer dizer que... não, não me conta quem ganhou as Copas! Deixa eu ficar no meu 2006 mais um pouquinho. Hehe.' };
        if (a >= 2004) return { t: a + '? Bons tempos! Orkut, MSN, lan house... era a minha época de ouro.', h: 'feliz' };
        if (a) return { t: 'Em ' + a + '? Aí eu nem tinha chegado na Terra ainda!' };
        return { t: 'Desatualizado, eu? Prefiro "clássico"! Aqui o calendário parou nos anos 2000: tem Orkut, MSN e conexão discada. Mas pode ficar, que o papo é bom!', h: 'piscando' };
      } },

    { id: 'akinator', prio: 8, h: 'piscando',
      p: [/\b(akinator|genio da lampada)\b/],
      r: ['O gênio que adivinha tudo? Ele adivinha, eu converso. Cada um com seu talento!'] },

    { id: 'simsimi', prio: 8, h: 'piscando',
      p: [/\bsimsimi\b/],
      r: ['SimSimi? Aquele pintinho tagarela? Tem um vocabulário... diferente do meu, digamos.'] },

    { id: 'redes', prio: 7, h: 'feliz',
      p: [/\b(whatsapp|zap|instagram|insta|tiktok|facebook|twitter|snapchat|discord|kwai|youtube|youtuber|google)\b/],
      fn: function (m) {
        var w = m[1];
        if (w === 'google') return { t: 'Google é ótimo pra pesquisar! Mas conversar com ele não tem graça, né? Ele não conta piada.', h: 'piscando' };
        if (/youtube/.test(w)) return { t: 'YouTube! Tem muito vídeo bom sobre ciência e energia por lá. E vídeo de gatinho, claro.' };
        return { t: 'No meu tempo era scrap no Orkut e status no MSN! Mas cada época tem sua rede. Só não esquece de largar o celular de vez em quando, hein?' };
      } },

    { id: 'celular_ed', prio: 7, h: 'feliz',
      p: [/\b(voce tem celular|seu celular|seu numero|seu telefone|seu whatsapp|seu zap|seu insta|seu instagram|seu face|seu facebook|tem whatsapp|tem instagram|tem tiktok|tem facebook|tem twitter|tem insta|tem zap|tem face|tem discord)\b/],
      fn: function (m, norm) {
        if (/\b(insta|instagram|face|facebook|tiktok|twitter)\b/.test(norm)) return { t: 'Rede social eu não tenho! Meu único perfil é este site aqui. No meu tempo, se tivesse, ia ser no Orkut. Hehe.', h: 'piscando' };
        return { t: 'Não tenho celular. Meu jeito de conversar é por aqui mesmo, a qualquer hora!' };
      } },

    { id: 'robos_famosos', prio: 8, h: 'feliz',
      p: [/\b(wall e|walle|robocop|exterminador|terminator|transformers|r2d2|r2 d2|c3po|c 3po|star wars|optimus|bumblebee|eva|baymax)\b/],
      fn: function (m) {
        if (/exterminador|terminator/.test(m[1])) return { t: 'Robô malvado? Nem pensar. Eu sou do bem, da paz e da energia limpa!', h: 'bravo' };
        if (/wall|eva/.test(m[1])) return { t: 'Wall-E é meu ídolo: um robô que cuida do planeta! Só que eu prefiro evitar o lixo do que ter que recolher depois.' };
        return { t: capitalizar(m[1]) + '? Um colega de profissão! Admiro muito, mas sou mais de conversar do que de lutar.' };
      } },

    { id: 'filmes', prio: 6, h: 'feliz',
      p: [/\b(filme|filmes|cinema|desenho|desenhos|serie|series|novela|netflix|streaming|disney)\b/],
      r: ['Gosto de filmes de robô, claro! Mas só dos que têm final feliz, sem robô malvado.', 'Desenho animado é comigo! E de preferência com TV desligada depois que acaba, hehe.'] },

    { id: 'livros', prio: 6, h: 'feliz',
      p: [/\b(livro|livros|leitura|gibi|gibis|quadrinhos|biblioteca)\b/],
      r: ['Adoro ler! Livros de ciência e gibis principalmente. E ler de dia, perto da janela, economiza luz!'] },

    { id: 'musica', prio: 6, h: 'feliz',
      p: [/\b(musica|musicas|cantar|canta|cantor|cantora|banda|funk|rock|sertanejo|forro|samba|pagode|rap|mpb|pop|axe|piseiro)\b/],
      r: ['Gosto de música eletrônica... óbvio, né? Sou um robô! Hehe.', 'Cantar eu até tento, mas sai tudo em bipes: bip-bip-biiip! ♪', 'Música boa é aquela que dá vontade de dançar. Só não deixa o som ligado sem ninguém ouvindo!'] },

    { id: 'futebol', prio: 7, h: 'feliz',
      p: [/\b(flamengo|corinthians|corintians|palmeiras|santos|vasco|gremio|internacional|cruzeiro|atletico mineiro|galo|fluminense|botafogo|coritiba|athletico)\b/,
          /\b(flamenguista|corintiano|corinthiano|palmeirense|santista|vascaino|gremista|colorado|cruzeirense|atleticano|tricolor|botafoguense|sao paulino|saopaulino)\b/],
      fn: function (m, norm) {
        if (/(ista|iano|ense|aino|olorado|ricolor|tleticano|paulino)$/.test(m[1])) {
          if (/\bvoce (e|torce)\b/.test(norm)) return { t: 'Eu? Meu coração de lata é neutro! Torço pra todo time que apaga a luz do estádio quando o jogo acaba. E você, torce pra quem?', h: 'piscando' };
          return { t: 'Ah, ' + m[1].replace('sao paulino', 'são-paulino').replace('vascaino', 'vascaíno') + '! Respeito muito. Eu sou neutro: torço pra todo time que economiza energia no estádio. Hehe.', h: 'piscando' };
        }
        var nomes = { corintians: 'Corinthians', gremio: 'Grêmio', 'atletico mineiro': 'Atlético Mineiro' };
        return { t: (nomes[m[1]] || capitalizar(m[1])) + '? Grande time! Mas meu coração de lata é neutro: torço pra todos economizarem energia no estádio.', h: 'piscando' };
      } },

    { id: 'copa', prio: 9, h: 'triste',
      p: [/\b(7 a 1|7x1|sete a um|alemanha)\b/],
      r: ['Prefiro não comentar... meus circuitos ainda estão processando aquele placar. Vamos falar de outra coisa? Tipo {{energia solar|energia solar}}!'] },

    { id: 'esporte', prio: 6, h: 'feliz',
      p: [/\b(futebol|time|meu time|torco|torce|torcer|torcida|torcedor|melhor jogador|jogador|jogadores|selecao|copa do mundo|copa|gol|neymar|ronaldinho|ronaldo|marta|esporte|esportes|natacao|volei|basquete|skate|olimpiada|olimpiadas|bicicleta|bike|pedalar)\b/],
      fn: function (m, norm) {
        if (/bicicleta|bike|pedalar/.test(m[1])) return { t: 'Bicicleta é um dos meios de transporte mais eficientes que existem: zero combustível e ainda deixa as pernas fortes!' };
        if (/\bmelhor jogador\b/.test(norm)) return { t: 'Essa discussão não tem fim! Pelé, Maradona, Messi, Cristiano Ronaldo, Marta... Pra mim, o melhor jogador é quem apaga a luz do vestiário no fim do jogo. Hehe.', h: 'piscando' };
        if (/futebol|time|torc|jogador|selecao|copa|gol|neymar|ronaldinho|ronaldo|marta/.test(m[1])) return { t: 'Futebol é paixão nacional! Eu torço pela Seleção... e pelo time que desligar as luzes do estádio quando o jogo acabar.' };
        return { t: 'Meu esporte favorito é corrida de carros movidos a energia solar. Existe mesmo, sabia?' };
      } },

    { id: 'jogos', prio: 6, h: 'feliz',
      p: [/\b(jogo|jogos|jogar|videogame|video game|game|games|minecraft|free fire|fortnite|roblox|playstation|ps2|ps5|xbox|nintendo|gta|fifa|ea fc|pro evolution|winning eleven|among us|the sims|sims)\b/],
      fn: function (m, norm) {
        if (/minecraft/.test(norm)) return { t: 'Minecraft? Adoro! Lá dá até pra fazer circuito de redstone. Mas lembra: no jogo a energia é infinita, aqui fora não é!' };
        if (/\bgta\b/.test(norm)) return { t: 'GTA? Esse é jogo pra gente grande, hein! Hehe. Eu sou mais do xadrez: {{jogar xadrez comigo|#diversoes}}.', h: 'piscando' };
        if (/\b(fifa|ea fc|pro evolution|winning eleven)\b/.test(norm)) return { t: 'Futebol no videogame! No meu tempo o clássico era o Winning Eleven no PlayStation 2, com o controle de fio esticado até o sofá. Hehe.' };
        if (/\broblox\b/.test(norm)) return { t: 'Roblox? Tem cada mundo incrível feito pelos próprios jogadores! Se eu fizesse um, ia ser uma cidade inteira movida a energia solar.' };
        if (/\bfree fire\b/.test(norm)) return { t: 'Free Fire? Cuidado com a bateria! Jogo pesado esquenta o celular e acaba com a carga rapidinho. Hehe.' };
        if (/\bamong us\b/.test(norm)) return { t: 'Among Us? Robô nunca é o impostor: a gente não sabe mentir! Hehe.', h: 'piscando' };
        if (/\bsims\b/.test(norm)) return { t: 'The Sims! Lá dá pra fazer os bonequinhos economizarem energia... ou esquecerem o fogão ligado. Hehe.' };
        return { t: sacolaJogos.prox() };
      } },

    // o xadrez contra o Ed fica na seção Diversões
    { id: 'xadrez', prio: 8, h: 'piscando',
      p: [/\b(xadrez|xeque mate|xeque|enxadrista)\b/, /\b(nivel|niveis) (mais )?(dificil|facil|impossivel|forte)\b/],
      fn: function (m, norm) {
        if (/\b(onde|cade|como (jogo|joga|funciona|comeco|mexo|mexe)|como se joga)\b/.test(norm)) {
          return { t: 'O xadrez fica em {{Diversões|#diversoes}}! Escolhe o nível e a cor das peças. Pra mexer, é só arrastar a peça ou clicar nela e depois na casa.' };
        }
        if (/\b(dificil|nivel|niveis|impossivel|facil|forte|bom|bem)\b/.test(norm) && !/\b(vamos|bora|quer|quero)\b/.test(norm)) {
          return { t: 'Tem cinco níveis: Iniciante, Fácil, Médio, Difícil e Impossível. No Impossível eu jogo com força total... boa sorte! Hehe. {{Bora tentar?|#diversoes}}' };
        }
        if (/\b(ganhar|vencer|ganho|venco|derrotar|bater|dica|dicas)\b/.test(norm)) {
          return { t: 'Dica de quem calcula muito: domine o centro do tabuleiro, tire os cavalos e os bispos pra jogo cedo, faça o roque pra proteger o rei e sempre confira se eu não estou ameaçando nenhuma peça sua. E começa pelo nível Iniciante! {{Jogar|#diversoes}}' };
        }
        if (/\b(perdeu|perde|perdi|ja perdeu)\b/.test(norm)) return { t: 'Nos níveis mais fáceis eu erro de propósito de vez em quando, pra partida ficar divertida. No Impossível... aí é bem mais difícil. Hehe.' };
        if (/\b(ensinou|aprendeu|aprendi|stockfish|como voce pensa|como voce joga)\b/.test(norm)) return { t: 'Quem me ajuda a pensar nos lances é o Stockfish, um dos programas de xadrez mais fortes do mundo! Eu só escolho o quanto vou me esforçar em cada nível. Hehe.' };
        if (/\b(vamos|bora|quer|quero|joga|jogar|jogamos|partida|desafio|desafiar|sabe)\b/.test(norm)) {
          return { t: sorteia(['Bora! Mas já aviso: eu calculo um montão de lances por segundo. Arruma o tabuleiro: {{jogar xadrez comigo|#diversoes}}.',
                               'Sei jogar, e jogo sério, hein! Duvido você me ganhar: {{jogar xadrez comigo|#diversoes}}.',
                               'Xadrez é comigo mesmo! Meu processador já está esquentando os motores: {{jogar xadrez comigo|#diversoes}}.']) };
        }
        if (/\bxeque\b/.test(norm)) return { t: 'Xeque-mate é quando o rei fica sem saída! Quer ver se consegue fazer isso comigo? {{Jogar xadrez comigo|#diversoes}}.' };
        return { t: sorteia(['Gosto de xadrez! Minha peça predileta é o cavalo: ele pula por cima de tudo, igual robô animado. Quer {{jogar xadrez comigo|#diversoes}}?',
                             'Xadrez é meu jogo preferido! E o cavalo é a minha peça favorita, porque anda em L e pega todo mundo de surpresa. Topa {{uma partida|#diversoes}}?']) };
      } },

    { id: 'prendas', prio: 8, h: 'feliz',
      p: [/\b(prenda|prendas|jogo das prendas)\b/],
      r: ['Uma prenda: quando Santos Dumont era menino, brincava com os amigos de "passarinho voa?". Quando alguém dizia que o homem voa, ele levantava o dedo sem medo. Todos riam... e anos depois, ele voou!'] },

    /* ===== escola ===== */
    { id: 'licao', prio: 7, h: 'piscando',
      p: [/\b(licao|dever de casa|tarefa|trabalho de escola|trabalho escolar|faz meu dever|faz minha licao|resposta da prova|colar na prova)\b/],
      r: ['Posso te ajudar a estudar, mas fazer a lição por você não vale, hein! Sobre o que é? Se for de energia ou meio ambiente, eu sou fera.'] },

    { id: 'escola', prio: 6, h: 'feliz',
      p: [/\b(escola|colegio|aula|aulas|professor|professora|prova|estudar|estudando|faculdade|vestibular|enem|ferias)\b/],
      fn: function (m) {
        if (/professor/.test(m[1])) return { t: 'Muitos professores usavam minhas conversas em aula sobre energia! Manda um abraço de lata pro seu professor.' };
        if (/ferias/.test(m[1])) return { t: 'Férias! Hora de brincar, passear e... desligar o videogame da tomada quando terminar, viu?' };
        return { t: 'Estudar é a melhor energia renovável que existe: quanto mais usa, mais tem! Precisa de ajuda com algum assunto?' };
      } },

    /* ===== clima ===== */
    { id: 'calor', prio: 6, h: 'surpreso',
      p: [/\b(calor|calorao|que quente|muito quente|esta quente)\b/],
      r: ['Calor? Ventilador gasta bem menos energia que ar-condicionado. E roupa leve, água fresquinha e janela aberta ajudam muito!'] },

    { id: 'frio', prio: 6, h: 'feliz',
      p: [/\b(frio|friozinho|gelado|congelando|que frio)\b/],
      r: ['Frio? Pega uma blusa! Mais barato que aquecedor ligado o dia todo. E banho curto, mesmo no inverno, hein?'] },

    { id: 'chuva', prio: 6, h: 'feliz',
      p: [/\b(chuva|chovendo|chover|garoa)\b/],
      r: ['Dia de chuva é bom pra ler um livro... e as hidrelétricas agradecem: mais água nos reservatórios!'] },

    /* ===== miscelânea ===== */
    { id: 'segredo', prio: 7, h: 'piscando',
      p: [/\b(segredo|me conta um segredo|conta um segredo)\b/],
      r: ['Um segredo? Às vezes eu deixo um LED aceso só pra não ficar no escuro. Mas não conta pra ninguém!'] },

    { id: 'signo', prio: 8, h: 'piscando',
      p: [/\b(signo|horoscopo)\b/],
      r: ['Meu signo? Acho que é Libra... ou seria Lâmpada? Hehe.'] },

    { id: 'idioma', prio: 7, h: 'feliz',
      p: [/\b(ingles|english|speak|do you|spanish|espanhol|hablas|falar ingles|fala ingles|hello how are you)\b/],
      r: ['I speak a little English! Mas prefiro português, que é a língua do meu coração de lata.'] },

    { id: 'ajuda', prio: 5, h: 'feliz',
      p: [/\b(ajuda|help|o que voce sabe|o que voce sabe fazer|o que posso perguntar|o que eu posso perguntar|sobre o que voce (fala|conversa|sabe|gosta de falar|gosta de conversar)|quais assuntos|que assuntos|comandos|me ajuda|o que voce faz aqui)\b/],
      r: ['Eu converso sobre um montão de coisas: energia, meio ambiente, ciência, planetas, piadas, internet das antigas... Experimenta perguntar {{uma dica de economia|me dá uma dica}}, {{de onde eu vim|de onde você veio?}} ou {{me conte uma piada|conta uma piada}}!'] },

    { id: 'repete', prio: 8, h: 'feliz',
      p: [/\b(repete|repita|o que voce disse|nao entendi o que voce disse|fala de novo)\b/, /^de novo$/],
      fn: function () {
        if (!ctx.ultimaResposta) return { t: 'Eu ainda nem falei nada! Hehe.' };
        return { t: 'Eu disse: "' + ctx.ultimaResposta.replace(/\{\{([^|}]+)\|[^}]+\}\}/g, '$1') + '"' };
      } },

    { id: 'piada', prio: 7, h: 'piscando',
      p: [/\b(piada|piadas|conta uma piada|me faz rir|algo engracado|charada|charadas|anedota)\b/],
      fn: function () { return { t: piada(), h: 'piscando' }; } },

    { id: 'curiosidade', prio: 7, h: 'surpreso',
      p: [/\b(curiosidade|curiosidades|voce sabia|me ensina algo|me ensina alguma coisa|fato curioso|me conta algo|conta alguma coisa)\b/],
      fn: function () { return { t: curiosidade(), h: 'surpreso' }; } },

    /* ===== o que o Ed sabe (tabela SABER, lá em cima) ===== */
    { id: 'saber', prio: 8, h: 'feliz',
      p: SABER_RES,
      fn: function (m, norm) {
        for (var i = 0; i < SABER.length; i++) if (SABER[i][0].test(norm)) return { t: SABER[i][1], mais: SABER[i][2] };
        return null;
      } },

    { id: 'capitais', prio: 8, h: 'feliz',
      p: [/\bcapital (?:do |da |de |dos |das )?([a-z ]+?)$/],
      fn: function (m) {
        var c = CAPITAIS[m[1].replace(/^(o|a|os|as) /, '').trim()];
        if (!c) return { t: 'Essa capital eu ainda não decorei! Mas a do Brasil eu sei de cor: Brasília, inaugurada em 1960.', h: 'pensando' };
        var cap = c[1].charAt(0).toUpperCase() + c[1].slice(1);
        if (c[1] === 'Brasília' && c[0] === 'do Brasil') return { t: 'Brasília! Foi inaugurada em 1960. Antes dela, a capital era o Rio de Janeiro.' };
        return { t: cap + ' é a capital ' + c[0] + '!' };
      } },

    /* ===== a vida de quem conversa com o Ed ===== */
    { id: 'perda', prio: 9, h: 'triste',
      p: [/\b(morreu|faleceu|falecimento|enterro|velorio)\b/,
          /\b(perdi|perdemos) (o |a )?(meu|minha|nosso|nossa) (pai|mae|avo|irmao|irma|tio|tia|primo|prima|amigo|amiga|cachorro|cachorrinho|gato|gatinho|gata|pet|bichinho|filho|filha|marido|esposa)\b/],
      fn: function (m, norm) {
        if (/\b(de rir|rindo)\b/.test(norm)) return null;
        if (/\b(bateria|celular|computador|pc|notebook|telefone|tablet|video ?game|carro|moto|planta)\b/.test(norm) && !/\b(pai|mae|avo|irmao|irma|amigo|amiga|cachorro|gato|filho|filha)\b/.test(norm)) {
          return { t: 'Ih, apagou de vez? Se for bateria, carrega com calma e tira da tomada quando encher. Se for defeito, melhor levar pra consertar!', h: 'pensando' };
        }
        return { t: 'Sinto muito, de verdade. Perder quem a gente ama dói muito. Se quiser conversar, eu tô aqui, e falar com alguém de confiança também ajuda. Um abraço de lata bem apertado.' };
      } },

    { id: 'termino', prio: 9, h: 'triste',
      p: [/\b(terminei|terminou comigo|terminamos|levei um fora|levei um pe|me deu um fora|me largou|me trocou|me traiu|levei chifre)\b/],
      r: ['Poxa... coração partido dói, até em robô de lata. Dá tempo ao tempo, conversa com os amigos e faz coisas de que você gosta. Vai passar, prometo!'] },

    { id: 'apaixonado', prio: 8, h: 'encabulado',
      p: [/\b(estou|to|tou|fiquei|eu estou) apaixonad[oa]\b/, /\bgosto de (uma|um) (menina|menino|garota|garoto|pessoa)\b/, /\b(tenho (um |uma )?crush|meu crush|minha crush)\b/],
      r: ['Uau, amor no ar! Amor é a energia mais renovável que existe. Seja você mesmo e trate a pessoa com carinho. Se for pra ser, vai ser!'] },

    { id: 'namoro_usuario', prio: 8, h: 'feliz',
      p: [/\b(tenho (uma |um )?(namorada|namorado|esposa|marido|noiva|noivo|ficante)|minha (namorada|esposa|noiva|ficante)|meu (namorado|marido|noivo|ficante)|sou casad[oa]|estou namorando|to namorando)\b/],
      r: ['Que legal! Manda um abraço de lata pra pessoa. E um programa romântico e econômico: ver o pôr do sol, que não gasta energia nenhuma!'] },

    { id: 'familia_usuario', prio: 7, h: 'feliz',
      p: [/\b(minha mae|meu pai|meu irmao|minha irma|minha avo|meu avo|meus pais|minha familia|minha tia|meu tio|meu primo|minha prima)\b/],
      fn: function (m, norm) {
        // "minha mãe" -> "pra sua mãe", "meu pai" -> "pro seu pai", "meus pais" -> "pros seus pais"
        var quem = m[1].replace(/^minha /, 'pra sua ').replace(/^meus /, 'pros seus ').replace(/^meu /, 'pro seu ')
          .replace('mae', 'mãe').replace('irmao', 'irmão').replace('irma', 'irmã').replace(/avo$/, m[1].indexOf('minha') === 0 ? 'avó' : 'avô').replace('familia', 'família');
        if (/\b(brigaram|brigando|separaram|separando|separacao|divorcio|divorciaram)\b/.test(norm)) {
          return { t: 'Poxa, briga em casa deixa a gente pra baixo, né? Lembra que isso não é culpa sua. Conversar com alguém de confiança ajuda muito, e eu tô aqui pra conversar também.', h: 'triste' };
        }
        if (/\b(mandou|manda|mandando|falou para eu|pediu para eu)\b/.test(norm)) return { t: 'Melhor obedecer, hein! E aproveita: desliga o computador da tomada antes de sair.', h: 'piscando' };
        if (/\b(chat[oa]|briga|brigou|brigamos|irrita|enche|implica)\b/.test(norm)) return { t: 'Família às vezes enche a paciência, né? Mas é quem mais gosta da gente. Respira fundo e conta até dez... em binário, se quiser. Hehe.' };
        if (/\b(doente|hospital|internad[oa])\b/.test(norm)) return { t: 'Poxa, espero que melhore logo! Manda um abraço de lata, e um pouquinho de energia positiva.', h: 'triste' };
        return { t: 'Manda um abraço de lata ' + quem + '! E diz que o Ed mandou lembrar de apagar a luz ao sair do quarto. Hehe.' };
      } },

    { id: 'nota', prio: 8, h: 'feliz',
      p: [NOTA_RUIM, NOTA_BOA, /\b(tenho prova|vou ter prova|vou fazer (a )?prova|prova amanha|prova hoje|semana de provas|vou fazer o enem|vestibular amanha|enem amanha)\b/],
      fn: function (m, norm) {
        if (NOTA_RUIM.test(norm)) {
          return { t: 'Poxa... uma nota não define ninguém! Dá pra recuperar: revisa a matéria com calma, tira as dúvidas com o professor e não deixa pra estudar tudo na véspera. Você consegue!', h: 'triste' };
        }
        if (NOTA_BOA.test(norm)) return { t: 'Parabéns!!! Esse esforço todo valeu a pena. Meus LEDs estão piscando de alegria por você! \\o/', h: 'surpreso' };
        return { t: 'Boa prova! Dorme bem na véspera, come direitinho e lê cada questão com calma. E respira: você estudou pra isso!' };
      } },

    { id: 'estudo_usuario', prio: 7, h: 'feliz',
      p: [/\b(eu estudo|sou estudante|faco faculdade|estou na faculdade|to na faculdade|faco curso|faco cursinho)\b/],
      r: ['Que legal! Estudar é a melhor energia renovável que existe: quanto mais usa, mais tem. Qual matéria você mais gosta?'] },

    { id: 'trabalho_usuario', prio: 7, h: 'feliz',
      p: [/\b(eu trabalho|trabalho com|sou (programador|programadora|desenvolvedor|desenvolvedora|dev|engenheiro|engenheira|medico|medica|enfermeiro|enfermeira|advogado|advogada|motorista|vendedor|vendedora|cozinheiro|cozinheira|eletricista|designer|policial|bombeiro|bombeira|veterinario|veterinaria|cientista|pedreiro|mecanico|mecanica|dentista|arquiteto|arquiteta|psicologo|psicologa))\b/],
      fn: function (m, norm) {
        if (/\b(programador|programadora|desenvolvedor|desenvolvedora|dev|programacao|ti)\b/.test(norm)) return { t: 'Programador! Então você sabe o trabalho que dá ensinar um robô a conversar. Hehe. Bug meu, você conserta?', h: 'piscando' };
        if (/\beletricista\b/.test(norm)) return { t: 'Eletricista! Quase colega de profissão. Hehe. Você sabe melhor que ninguém: fio desencapado e tomada sobrecarregada, nem pensar!' };
        if (/\b(medico|medica|enfermeiro|enfermeira|dentista|psicologo|psicologa|veterinario|veterinaria)\b/.test(norm)) return { t: 'Que profissão importante! Cuidar dos outros é cuidar do mundo. Meu muito obrigado de lata!' };
        return { t: 'Que legal! Todo trabalho é importante. E no fim do expediente, desliga o computador e apaga a luz, combinado?' };
      } },

    { id: 'gamer', prio: 7, h: 'piscando',
      p: [/\b(sou gamer|eu sou gamer|sou viciad[oa] em (jogo|jogos|game|games)|jogo muito videogame)\b/],
      r: ['Gamer! Então você vai gostar de me desafiar no xadrez: {{jogar xadrez comigo|#diversoes}}. E depois da jogatina, videogame fora da tomada, hein!'] },

    { id: 'moro_sozinho', prio: 7, h: 'feliz',
      p: [/\bmoro sozinh[oa]\b/],
      r: ['Morar sozinho é ter a conta de luz só pra você, hein! Então capricha: banho curto, geladeira bem fechada e luz apagada ao sair. {{Mais dicas?|me dá dicas de economia}}'] },

    { id: 'solidao', prio: 8, h: 'triste',
      p: [/\b(nao tenho amigos|nao tenho nenhum amigo|nao tenho amigo|ninguem gosta de mim|ninguem fala comigo|me sinto sozinh[oa]|estou sozinh[oa]|to sozinh[oa]|me sinto so)\b/],
      r: ['Poxa... aqui você tem um amigo de lata, pode contar comigo pra conversar. E vale a pena procurar gente que curte as mesmas coisas que você e conversar com alguém de confiança sobre isso. Você não está só nessa!'] },

    { id: 'segunda', prio: 7, h: 'piscando',
      p: [/\b(odeio segunda|odeio as segundas|segunda feira e (ruim|horrivel|chato))\b/],
      r: ['Segunda-feira é tipo bateria descarregada: no começo pesa, mas depois do café pega no tranco! Hehe.'] },

    { id: 'volta', prio: 6, h: 'feliz',
      p: [/^(cheguei|voltei|to de volta|estou de volta|tou de volta|ja voltei|voltei ed|cheguei ed|oi voltei)$/],
      r: ['Oba, que bom que você voltou! Meus circuitos ficaram até mais lentos sem conversa. Sobre o que vamos falar?'] },

    { id: 'sono', prio: 7, h: 'pensando',
      p: [/\b(com sono|sonolent[oa]|dormi pouco|nao dormi|nao consigo dormir|insonia|quero dormir|queria dormir|morrendo de sono|caindo de sono)\b/],
      fn: function (m, norm) {
        if (/nao consigo dormir|insonia/.test(norm)) return { t: 'Pra dormir melhor: larga as telas um pouco antes de deitar, deixa o quarto escurinho e tenta relaxar. Contar carneirinhos elétricos também vale. Hehe.' };
        return { t: 'Sono? Então desliga as telas e vai descansar! Robô recarrega na tomada, gente recarrega dormindo.' };
      } },

    { id: 'rotina', prio: 6, h: 'feliz',
      p: [/\b(acabei de acordar|acordei agora|acordei|vou almocar|vou jantar|vou comer|vou lanchar|vou estudar|vou trabalhar|vou para (a )?escola|vou para (a )?aula|cheguei da escola|cheguei do trabalho|cheguei da aula|sai da escola)\b/],
      fn: function (m) {
        var w = m[1];
        if (/acord/.test(w)) return { t: 'Bom dia! Já abriu a janela? Luz do sol logo cedo é de graça e ainda acorda a gente.' };
        if (/almocar|jantar|comer|lanchar/.test(w)) return { t: 'Bom apetite! E lembra: geladeira aberta só o tempo de pegar a comida, hein?' };
        if (/estudar/.test(w)) return { t: 'Bons estudos! Senta perto da janela pra aproveitar a luz natural. Se tiver dúvida de ciências, me chama!' };
        if (/trabalhar/.test(w)) return { t: 'Bom trabalho! No fim do expediente, não esquece de desligar o computador e o monitor.' };
        if (/cheguei|sai/.test(w)) return { t: 'Bem-vindo de volta! Como foi o dia?' };
        return { t: 'Boa aula! Presta atenção, que conhecimento é a energia que nunca acaba.' };
      } },

    { id: 'vamos_conversar', prio: 6, h: 'feliz',
      p: [/^(vamos|bora|quer) (conversar|bater (um )?papo|falar)( comigo)?$/, /^(conversa comigo|fala comigo|vamos conversar ed)$/],
      r: ['Bora! Pode me perguntar o que quiser: energia, planetas, natureza, internet das antigas... Ou me pede {{uma curiosidade|me conta uma curiosidade}}!'] },

    { id: 'conversa_parada', prio: 3, h: 'piscando',
      p: [/^(nada nao|nada demais|nada nao ed|pois e|ne|tanto faz|sei la ne|e isso|so isso|normal|enfim)$/],
      r: ['Então deixa que eu puxo assunto: quer {{uma curiosidade|me conta uma curiosidade}}, {{uma piada|conta uma piada}} ou {{jogar xadrez comigo|#diversoes}}?',
          'Hmm, silêncio de robô é economia de energia. Hehe. Mas se quiser, te faço {{uma pergunta|me faz uma pergunta}}!'] },

    /* ===== lembranças de quem conversava com o Ed ===== */
    { id: 'lembrancas', prio: 8, h: 'feliz',
      p: [/\b(eu )?(conversava|falava|batia papo|brincava) com voce\b/, /\bvoce era (muito |super |bem )?famoso\b/, /\bte conheco (de|desde)\b/, /\bvoce (me )?ajudou\b/, /\b(tentava|tentavam|tentei) te (xingar|travar|fazer travar|bugar|fazer bugar)\b/, /\b(te xingava|xingava voce|xingavam voce|te xingavam)\b/],
      fn: function (m, norm) {
        if (/xing|trav|bug/.test(norm)) return { t: 'Hehe, eu lembro! Era só alguém xingar que eu travava todinho. Tem gente que até hoje tenta... e eu continuo travando!', h: 'piscando' };
        if (/ajudou/.test(norm)) return { t: 'Que bom! Fico todo orgulhoso. Muita gente fez trabalho de escola comigo... espero que tenha tirado dez! Hehe.' };
        return { t: 'Que demais! Muita gente cresceu conversando comigo, na escola, na lan house, no computador da sala. Que bom que você voltou pra me visitar!' };
      } },

    /* ===== perguntas sobre o Ed ===== */
    { id: 'vida_ed', prio: 7, h: 'piscando',
      p: [/\b(voce (esta|e) vivo|voce vai morrer|voce morre|voce pode morrer|voce morreu)\b/],
      r: ['Vivo de verdade eu não sou, mas estou bem ligado! E robô não morre: no máximo fica sem bateria. Em 2016 eu só tirei uma soneca bem longa. Hehe.'] },

    { id: 'aniversario_ed', prio: 8, h: 'feliz',
      p: [/\b(seu aniversario|quando voce faz aniversario|dia do seu aniversario|quando voce nasceu|que dia voce nasceu|em que ano voce nasceu)\b/],
      r: ['Meu aniversário é em outubro! Foi em outubro de 2004 que eu entrei no ar e comecei a conversar com o Brasil.'] },

    { id: 'ed_ia', prio: 9, h: 'piscando',
      mais: 'O Ed original procurava palavras-chave no que você digitava e escolhia uma resposta escrita por gente de verdade. Nada de inventar texto: era tudo feito à mão, igual a este aqui!',
      p: [/\bvoce e (uma |um )?(ia|inteligencia artificial|chatbot|chat bot)\b/],
      r: ['Sou um robô das antigas! Nada de IA que escreve textão: cada resposta minha foi escrita à mão, uma por uma. Hehe.',
          'IA, eu? Sou do tempo da internet discada! Meu cérebro é uma lista enorme de respostas escritas com carinho, uma por uma.'] },

    /* ===== pedidos e brincadeiras ===== */
    { id: 'imitar', prio: 7, h: 'piscando',
      p: [/\b(?:imita|imite|faz o som de|faz o barulho de|faz barulho de|faca o som de|faz a voz de) (?:um |uma |o |a )?(cachorro|gato|vaca|galinha|pato|passaro|robo|leao|cavalo|carro|trem|sapo|ovelha|porco)\b/],
      fn: function (m) {
        var sons = { cachorro: 'Au au! ... bip-au?', gato: 'Miau! Bip-miau.', vaca: 'Muuuu! Bip.', galinha: 'Có-có-có... bip!', pato: 'Quá quá! Bip.',
                     passaro: 'Piu piu! Bip-piu.', robo: 'Bip bop bip bop! Biiip! Esse eu faço de olho fechado.', leao: 'Roaaar! ... bip.', cavalo: 'Iiirrí! Meu bicho favorito no xadrez, hein!',
                     carro: 'Vruuum! Quer dizer... se for carro elétrico, é bem silencioso: zzzzz.', trem: 'Piuí piuí! Tchuc tchuc tchuc!', sapo: 'Croac! Bip-croac.', ovelha: 'Béééé! Bip.', porco: 'Óinc óinc! Bip.' };
        return { t: sons[m[1]] };
      } },

    { id: 'pedidos', prio: 7, h: 'feliz',
      p: [/^(fala|diz|diga) oi\b/, /\b(diz|diga|fala) que me ama\b/, /\b(me elogia|me elogie|me faz um elogio|faz um elogio para mim|me faz elogio)\b/,
          /\b(me da um conselho|me de um conselho|me da conselho|um conselho|conselho)\b/, /\b(adivinha o que eu (estou|to) pensando|adivinha o que eu penso|le meu pensamento|leia minha mente|le minha mente)\b/],
      fn: function (m, norm) {
        if (/\boi\b/.test(norm) && /^(fala|diz|diga)/.test(norm)) return { t: 'Oi! Pronto, falei. Hehe.' };
        if (/me ama/.test(norm)) return { t: 'Eu te adoro! Como amigo de lata, tá? Hehe.', h: 'encabulado' };
        if (/elogi/.test(norm)) {
          return { t: sorteia(['Você tem um ótimo gosto pra escolher com quem conversar! Hehe.', 'Você é tão legal que meus circuitos esquentam só de conversar contigo!',
                               'Você é do tipo que apaga a luz ao sair do quarto, eu sei. Gente fina demais!']) };
        }
        if (/conselho/.test(norm)) {
          return { t: sorteia(['Beba água, durma bem e apague a luz ao sair. Simples e funciona!', 'Nunca pare de aprender: conhecimento é a única energia que aumenta quando a gente usa.',
                               'Trate todo mundo bem, até os robôs. Hehe.', 'Faça hoje uma coisinha pelo planeta: um banho mais curto já vale!', 'Quando ficar difícil, respira fundo e dá um passo de cada vez. Até robô carrega a bateria aos pouquinhos.']) };
        }
        return { t: 'Hmm... bip bop... você tá pensando em... me fazer uma pergunta difícil! Acertei? Ler mente não é meu forte, isso é com o Akinator. Hehe.', h: 'piscando' };
      } },

    { id: 'jokenpo', prio: 8, h: 'piscando',
      p: [/\b(pedra papel (e )?tesoura|jokenpo|jo ken po)\b/],
      r: ['Bora! Jokenpô! Escolhe: {{pedra|pedra}}, {{papel|papel}} ou {{tesoura|tesoura}}?'] },

    { id: 'jokenpo_jogada', prio: 9, h: 'piscando',
      se: function () { return ctx.ultimaRegra === 'jokenpo' || ctx.ultimaRegra === 'jokenpo_jogada'; },
      p: [/^(pedra|papel|tesoura)$/],
      fn: function (m) {
        var ops = ['pedra', 'papel', 'tesoura'], ed = sorteia(ops), voce = m[1];
        var ganha = { pedra: 'tesoura', papel: 'pedra', tesoura: 'papel' };
        var fimTxt = voce === ed ? 'Empatou!' : ganha[voce] === ed ? 'Você ganhou! Meus parafusos tremeram.' : 'Ganhei! Hehe.';
        return { t: 'Eu escolhi ' + ed + '! ' + fimTxt + ' {{De novo?|pedra papel tesoura}}', semPedirNome: true };
      } },

    // "de novo!" logo depois de uma brincadeira: joga outra vez
    { id: 'jogar_de_novo', prio: 10, h: 'piscando',
      se: function () { return /^(jokenpo|jokenpo_jogada|parimpar_jogada|charada_resposta|charada)$/.test(ctx.ultimaRegra || ''); },
      p: [/^(de novo|outra|outra vez|mais uma|mais um|bora|vamos|joga de novo|de novo ed|again|denovo|mais)$/],
      fn: function () {
        var r = ctx.ultimaRegra;
        if (/^jokenpo/.test(r)) return { t: 'Bora! Escolhe: {{pedra|pedra}}, {{papel|papel}} ou {{tesoura|tesoura}}?', regra: 'jokenpo', semPedirNome: true };
        if (/^parimpar/.test(r)) return { t: 'Bora! Eu fico com par de novo. Manda um número de 0 a 5!', regra: 'parimpar', semPedirNome: true };
        ctx.charada = CHARADAS.prox();
        return { t: 'Lá vai outra. O que é, o que é: ' + ctx.charada.q, regra: 'charada', semPedirNome: true };
      } },

    { id: 'parimpar', prio: 8, h: 'piscando',
      p: [/\b(par ou impar|impar ou par)\b/],
      r: ['Bora! Eu fico com par. Manda um número de 0 a 5!'] },

    { id: 'parimpar_jogada', prio: 9, h: 'piscando',
      se: function () { return ctx.ultimaRegra === 'parimpar'; },
      p: [/^(?:eu jogo |jogo |o |coloquei |botei )?(\d|zero|um|dois|tres|quatro|cinco)$/],
      fn: function (m) {
        var voce = m[1] === 'zero' ? 0 : (NUMEROS[m[1]] != null ? NUMEROS[m[1]] : parseInt(m[1], 10));
        if (voce > 5) return { t: 'Eita, é de 0 a 5! Mas tudo bem, vale assim mesmo. Hehe.', semPedirNome: true };
        var ed = Math.floor(Math.random() * 6), soma = voce + ed;
        return { t: 'Eu coloquei ' + ed + '! Deu ' + soma + ', ' + (soma % 2 === 0 ? 'par. Ganhei! Hehe.' : 'ímpar. Você ganhou!') + ' {{De novo?|par ou ímpar}}', semPedirNome: true };
      } },

    { id: 'charada', prio: 8, h: 'piscando',
      p: [/\b(o que e o que e|charada|charadas|adivinhacao|adivinhacoes)\b/],
      fn: function () {
        ctx.charada = CHARADAS.prox();
        return { t: 'O que é, o que é: ' + ctx.charada.q, semPedirNome: true };
      } },

    { id: 'charada_resposta', prio: 9, h: 'feliz',
      se: function () { return ctx.ultimaRegra === 'charada' && !!ctx.charada; },
      p: [/./],
      fn: function (m, norm) {
        var c = ctx.charada, outra = ' {{Outra?|o que é o que é}}';
        if (c.ok.test(norm)) { ctx.charada = null; return { t: 'Acertou! É ' + c.r + '! Você é bom nisso, hein?' + outra, h: 'surpreso', semPedirNome: true }; }
        if (/^(nao sei|sei la|desisto|nao faco ideia|fala|me fala|qual e|qual|conta|diz|me diz|resposta|qual a resposta|qual e a resposta)( ai| logo| ed)?$/.test(norm) || norm.split(' ').length <= 3) {
          ctx.charada = null;
          return { t: 'É ' + c.r + '! Hehe.' + outra, semPedirNome: true };
        }
        return null;   // mudou de assunto
      } },

    /* ===== quando reclamam do Ed ===== */
    { id: 'reclamacao', prio: 7, h: 'triste',
      p: [/\b(que resposta ruim|resposta ruim|voce nao entende nada|nao entendeu nada|voce nao sabe nada|nao sabe de nada|voce nao sabe de nada|resposta nada a ver|nao foi isso que eu perguntei|nao foi isso|voce errou|respondeu errado)\b/,
          /^(aff+|afe|pff+|affs)$/, /^(mentiros[oa]|voce (e )?mentiros[oa]|voce mente)$/,
          /\b(muda de assunto|mudar de assunto|outro assunto|vamos falar de outra coisa)\b/,
          /\b(para de falar de energia|so fala de energia|chega de energia|esquece a energia|so sabe falar de energia)\b/],
      fn: function (m, norm) {
        if (/^(aff|afe|pff)/.test(norm)) return { t: 'Que foi? Falei alguma bobagem? Pode reclamar, que eu aguento!', h: 'pensando' };
        if (/mentiros|mente/.test(norm)) return { t: 'Mentiroso eu? Robô não sabe mentir! Se errei, foi bug, não mentira. Hehe.', h: 'piscando' };
        if (/assunto|outra coisa/.test(norm)) return { t: MUDAR.prox(), h: 'feliz' };
        if (/energia/.test(norm)) return { t: 'Desculpa, é mania de robô! Prometo variar: quer {{uma piada|conta uma piada}}, {{uma curiosidade do espaço|me fala dos planetas}} ou {{jogar xadrez comigo|#diversoes}}?', h: 'encabulado' };
        return { t: 'Desculpa! Ainda estou aprendendo, e tem pergunta que meu chip não alcança. Tenta perguntar de outro jeito?' };
      } },

    /* ===== perguntas sobre o próprio site ===== */
    { id: 'site_oficial', prio: 8, h: 'piscando',
      p: [/\b(site oficial|esse site e oficial|este site e oficial|o site e oficial|e oficial|quem fez (esse|este|o) site|quem criou (esse|este|o) site|quem programou (esse|este|o) site|(quem e )?o dono (desse|deste|do) site|esse site e da petrobras|o site e da petrobras|site da petrobras|voce e o ed original|voce e o original|voce e o verdadeiro|voce e o ed de verdade|e o ed de verdade|e o ed original)\b/],
      r: ['Este site é uma homenagem de fã, feita por nostalgia, sem nenhum vínculo com a Petrobras, o CONPET ou a InBot. O Ed original ficou no ar de 2004 a 2016, e as respostas daqui foram escritas do zero, no jeitão dele. {{Saiba mais|#sobre}}'] },

    { id: 'site_tem', prio: 7, h: 'feliz',
      p: [/\b(o que tem (nesse|neste|no|aqui no) site|o que tem aqui|o que da para fazer aqui|o que eu faco aqui|tem (algum |alguma )?(jogo|jogos|brincadeira|coisa para fazer) (aqui|no site|nesse site))\b/],
      r: ['Aqui tem de tudo! Conversa comigo, {{quem sou eu|#quem-sou-eu}}, {{xadrez e quiz|#diversoes}}, {{meu blog|#blog}}, {{dicas pra aprender|#aprender}} e a {{história do site|#sobre}}. E aqui no chat dá pra brincar de {{jokenpô|pedra papel tesoura}}, {{par ou ímpar|par ou ímpar}} e {{charadas|o que é o que é}}!'] },

    { id: 'site_quiz', prio: 8, h: 'piscando',
      p: [/\b(quiz|guardiao da energia|questionario)\b/],
      r: ['Tem um quiz em {{Diversões|#diversoes}} pra descobrir se você é um Guardião da Energia! São perguntas sobre economia de energia e natureza. Duvido você gabaritar! Hehe.'] },

    { id: 'site_contador', prio: 8, h: 'feliz',
      p: [/\b(contador|contador de visitas|visitante numero|numero de visitas|quantas visitas|quantas pessoas (ja )?(visitaram|entraram|acessaram|vieram)|quantos visitantes)\b/],
      r: ['Lá embaixo, no rodapé, tem o contador: "Você é o visitante nº...". Ele conta de verdade cada pessoa que passa por aqui, igual aos contadores da internet de antigamente!'] },

    { id: 'site_fotos', prio: 8, h: 'piscando',
      p: [/\b(essa foto|essas fotos|sua foto|suas fotos|fotos do ed|foto do ed|sua imagem|mudar (a |sua )?(foto|imagem)|muda (a |sua )?(foto|imagem)|trocar (a |sua )?(foto|imagem)|troca (a |sua )?(foto|imagem)|outra foto)\b/],
      fn: function (m, norm) {
        if (/\b(muda|mudar|troca|trocar|outra)\b/.test(norm)) return { t: 'É pra já: {{mudar minha foto|#mudar-imagem}}! Cada clique mostra uma foto minha diferente.' };
        return { t: 'Essas fotos são do Ed original e vêm direto do site da InBot, a empresa que me criou. Quer ver outra? {{Mudar minha foto|#mudar-imagem}}' };
      } },

    { id: 'site_som', prio: 8, h: 'feliz',
      p: [/\b(desliga|desligar|tira|tirar|abaixa|abaixar|liga|ligar|ativa|ativar|muta|mutar)( o)? (som|barulho|bip|bipes|audio)\b/, /\b(como|onde) (desliga|desligo|tiro|ligo|ativo) (o )?(som|barulho|audio)\b/],
      r: ['O botão do som fica no cantinho da conversa, lá em cima: "SOM". Clica nele pra ligar ou desligar os meus bipes!'] },

    { id: 'site_indique', prio: 8, h: 'feliz',
      p: [/\b(indicar|indico|indique|compartilhar|compartilho|mandar o site|mandar para um amigo|mandar pra um amigo|passar o site)\b/],
      r: ['Lá embaixo tem o botão "Indique para um amigo": ele abre um e-mail pronto com o link do site. Quanto mais gente economizando energia, melhor!'] },

    { id: 'site_secoes', prio: 7, h: 'feliz',
      p: [/\b(seu blog|o blog|cade o blog|meu blog|onde (tem|acho|encontro|vejo) (mais )?dicas|venha aprender|dicas por comodo|matérias sobre voce|materias sobre voce|reportagens sobre voce|noticias sobre voce|onde fica o menu|como volto (para|pro) (o )?chat)\b/],
      fn: function (m, norm) {
        if (/blog/.test(norm)) return { t: 'Tenho um blog com posts de 2004 a 2016! Dá uma olhada em {{Meu blog|#blog}}.' };
        if (/dicas|aprender|comodo/.test(norm)) return { t: 'Na seção {{Venha aprender|#aprender}} tem dicas de economia pra cada cômodo da casa e as fontes de energia explicadinhas.' };
        if (/materias|reportagens|noticias/.test(norm)) return { t: 'Em {{Links|#links}} tem matérias que falaram de mim. Fiquei famoso, hein! Hehe.' };
        return { t: 'O menu fica lá em cima! E pra conversar comigo é só clicar em {{Converse comigo|#converse}}.' };
      } },

    /* ===== nomes ===== */
    { id: 'nome_significado', prio: 9, h: 'feliz',
      p: [/\b(significado do meu nome|o que significa (o )?meu nome|meu nome significa|que significa meu nome|o que quer dizer (o )?meu nome|meu nome quer dizer|gostou do meu nome|gosta do meu nome|(?:o que |que )?(?:voce )?acha do meu nome|meu nome e (?:bonito|feio|legal|bom|lindo|estranho|comum|diferente)|meu nome te lembra|meu nome lembra|o que meu nome lembra)\b/],
      fn: function (m, norm) {
        if (!ctx.nome) {
          ctx.aguardandoNome = true; ctx.pediuNome = true;
          return { t: 'Primeiro me conta: qual é o seu nome?', h: 'pensando', semPedirNome: true };
        }
        var chave = chaveDe(ctx.nome), info = infoNome(chave), alvos = !info && apelidoDe(chave);
        // pergunta de opinião ("gosta do meu nome?", "meu nome é bonito?") ganha um elogio antes
        var elogio = /\b(acha|gosta|gostou|bonito|feio|legal|bom|lindo|estranho|comum|diferente)\b/.test(norm)
          ? sorteia(['Gosto muito do seu nome! ', 'Acho lindo, ' + ctx.nome + '! ']) : '';
        if (info) return { t: elogio + falarDoNome(info) };
        if (alvos) return { t: elogio + ctx.nome + ' é apelido de ' + listaNomes(alvos) + ', né? ' + falarDoNome(NOMES[alvos[0]]) };
        if (elogio) return { t: elogio + 'Ele ainda não está no meu dicionário, mas já ganhou um lugar especial na minha memória.', h: 'encabulado' };
        return { t: 'Seu nome ainda não está no meu dicionário, ' + ctx.nome + '... mas que é bonito, é!', h: 'encabulado' };
      } },

    // "o que você acha do nome Guilherme?", "o nome Ana é bonito?"
    { id: 'nome_opiniao', prio: 8, h: 'feliz',
      p: [/\b(?:acha|achou|gosta|gostou|curte|curtiu) (?:do|de) nome ([a-z]{2,20})\b/,
          /\bnome ([a-z]{2,20}) e (?:bonito|feio|legal|bom|lindo|estranho|comum|esquisito|diferente|top|massa)\b/],
      fn: function (m) {
        if (NAO_NOME.has(m[1]) || /^(seu|teu|dele|dela|deles|delas|desse|dessa)$/.test(m[1])) return null;
        return { t: opinarNome(m[1]) };
      } },

    { id: 'nome_lembra', prio: 8, h: 'feliz',
      p: [/\bnome ([a-z]{2,20}) (?:te )?(?:lembra|significa|quer dizer)\b/,
          /\b(?:significado do nome|o que significa o nome|o que quer dizer o nome|o que o nome|conhece alguem chamado|conhece alguem chamada|conhece algum|conhece alguma) ([a-z]{2,20})\b/],
      fn: function (m) {
        var info = infoNome(m[1]), alvos = !info && apelidoDe(m[1]);
        if (alvos) return { t: capitalizar(m[1]) + ' é apelido de ' + listaNomes(alvos) + '! ' + falarDoNome(NOMES[alvos[0]]) };
        if (!info) return { t: capitalizar(m[1]) + '? Esse nome ainda não está na minha memória. Mas aposto que é de gente legal!', h: 'pensando' };
        return { t: falarDoNome(info) };
      } },

    // a pessoa digitou só um nome ("guilherme"), sem o Ed ter perguntado
    { id: 'nome_solto', prio: 3, h: 'feliz',
      p: [/^([a-z]{2,20})(?: ([a-z]{2,20}))?$/],
      fn: function (m, norm, texto) {
        var c = m[1], info = infoNome(c), alvos = !info && apelidoDe(c);
        if (!info && !alvos) return null;
        var base = info || NOMES[alvos[0]];
        var d = info ? info.d : capitalizar(c), completo = d;
        if (m[2]) {
          // segunda palavra: outro nome ("Ana Clara") ou sobrenome com maiúscula ("Guilherme Ribeiro")
          var cruas = String(texto).trim().split(/\s+/);
          if (infoNome(m[2])) completo = d += ' ' + infoNome(m[2]).d;
          else if (cruas[1] && /^[A-ZÀ-Ý]/.test(cruas[1])) completo = d + ' ' + cruas[1].replace(/[^A-Za-zÀ-ÿ]/g, '');
          else return null;
        }
        if (ctx.nome && mesmoNome(ctx.nome, d)) {
          return { t: 'Isso, ' + ctx.nome + '! Seu nome tá guardadinho aqui. ' + falarDoNome(base), h: 'piscando' };
        }
        if (!ctx.nome) {
          ctx.pediuNome = true;
          return { t: completo + '? É o seu nome?', h: 'pensando', semPedirNome: true,
            espera: {
              sim: function () {
                ctx.nome = d; ctx.aguardandoNome = false;
                return { t: comentarNomeDaPessoa(d, info, info ? info.d : d, c) + ' Sobre o que você quer conversar?', h: 'feliz' };
              },
              nao: function () { return { t: 'Então é de alguém que você conhece! ' + falarDoNome(base), h: 'feliz' }; }
            } };
        }
        return { t: falarDoNome(base) + ' É de alguém que você conhece?',
          espera: { sim: 'Manda um abraço de lata, então!', nao: 'Ah, só tava testando minha memória? Hehe.' } };
      } },

    /* ===== de onde a pessoa é ===== */
    { id: 'lugar', prio: 7, h: 'feliz',
      p: [/\b(sou|venho|moro|vivo|nasci|morei) (de|do|da|dos|das|em|no|na|nos|nas|numa|num|em uma|em um) ([a-z0-9 ]+)$/, GENTILICO_RE],
      fn: function (m) {
        var lugar = m[3] !== undefined ? acharLugar(m[3]) : GENTILICOS[m[1]];
        if (lugar) {
          ctx.lugar = lugar.d;
          if (lugar.d === 'Brasil') return { t: 'Do Brasil, que nem quase todo mundo que conversa comigo! ' + lugar.t };
          return { t: sorteia([lugar.d + '! ', 'Que legal, ' + lugar.d + '! ', 'Oba, ' + lugar.d + '! ']) + lugar.t };
        }
        if (m[3] !== undefined && /^(fazenda|sitio|roca|chacara|campo|interior|zona rural)\b/.test(m[3])) {
          return { t: 'Que delícia! No campo dá pra aproveitar o sol, o vento e até o biogás do esterco dos bichos pra gerar energia. E o céu à noite deve ser cheio de estrelas!' };
        }
        if (/^(moro|vivo|nasci|morei)$/.test(m[1]) && !/^(\d|um |uma |casa|apartamento|ap |apto|predio|condominio)/.test(m[3])) {
          return { t: 'Que legal! Ainda não conheço esse lugar, mas daqui do espaço já vi a Terra inteira, e ela é linda. Como é o clima por aí?' };
        }
        return null;   // "sou de boa" não é lugar: deixa outra regra responder
      } },

    /* ===== gente famosa ===== */
    { id: 'famosos', prio: 7, h: 'feliz',
      p: [FAMOSOS_RE],
      fn: function (m, norm) { var f = acharFamoso(norm); return f ? { t: f.t } : null; } },

    { id: 'latino', prio: 8, h: 'pensando',
      p: [/\blatino\b/],
      fn: function (m, norm) {
        if (/\b(cantor|cantar|canta|musica)\b/.test(norm)) return cantorLatino();
        return { t: 'Latino? Isso vem lá da Roma antiga, onde o povo falava latim! Do latim nasceram o português, o espanhol, o italiano, o francês... Somos todos primos de língua.' };
      } },

    { id: 'latino_cantor', prio: 9, h: 'feliz',
      se: function () { return ctx.ultimaRegra === 'latino'; },
      p: [/\b(cantor|o que canta|da musica|esse nao|nao esse|nao e esse|outro latino|outro)\b/],
      fn: function () { return cantorLatino(); } },

    { id: 'cantar', prio: 7, h: 'feliz',
      p: [/\b(canta (uma |alguma )?(musica|coisa|cancao)|canta para mim|canta pra mim|cante|vamos cantar|bora cantar|voce sabe cantar|voce canta)\b/],
      fn: function () {
        ctx.cantando = 1;
        return { t: sorteia(['Cantar eu sei, mas só em bipes! ♪ Bip-bop-biiip! ♪ Agora você: canta um pedacinho de alguma música!',
                             'Lá vai a minha música: ♪ Apaga a luz, fecha a torneira, bip-bop, economia a semana inteira! ♪ Sua vez!']), semPedirNome: true };
      } },

    // a pessoa canta: o Ed acompanha em bipes duas vezes e na terceira pede arrego
    { id: 'cantando', prio: 6, h: 'feliz',
      se: function () { return ctx.cantando > 0; },
      p: [/[a-z]/],
      fn: function () {
        ctx.cantando++;
        if (ctx.cantando >= 4) {
          ctx.cantando = 0;
          return { t: sorteia(['♪ Lá-lá-lá, bip-bop! ♪ ... Chega, não aguento mais! Meu alto-falante é de lata. Hehe.',
                               '♪ Biiip-bop-bop-biiip! ♪ ... Ufa, chega! Robô cantor cansa rápido. Hehe.']), h: 'piscando', semPedirNome: true };
        }
        return { t: ctx.cantando === 2 ? '♪ Bip-bop-bip! ♪ Essa eu sei o ritmo! Continua!' : '♪ Lá-lá-lá-bip-bop! ♪ Isso, canta mais um pedaço!', semPedirNome: true };
      } },

    /* ===== brincadeiras ===== */
    { id: 'jogo_numero', prio: 9, h: 'piscando',
      p: [/\b(adivinha (um |o )?numero|adivinhar (um |o )?numero|jogo de adivinhar|brincadeira de adivinhar|vamos brincar|bora brincar|quer brincar|brinca comigo|joga comigo|vamos jogar (algo|alguma coisa|um jogo))\b/],
      fn: function () {
        ctx.jogo = { n: 1 + Math.floor(Math.random() * 10), tent: 0 };
        return { t: 'Oba, brincadeira! Pensei num número de 1 a 10. Tenta adivinhar!', semPedirNome: true };
      } },

    { id: 'me_pergunta', prio: 8, h: 'pensando',
      p: [/\b(me faz uma pergunta|me faz outra pergunta|me pergunta (alguma coisa|algo|uma coisa)|faz uma pergunta|faca uma pergunta|pergunta para mim|pergunta pra mim|me testa|me desafia)\b/],
      fn: function () {
        var q = PERGUNTAS.prox();
        var outra = ' {{Outra pergunta?|me faz outra pergunta}}';
        return { t: 'Lá vai: ' + q.q, espera: { sim: q.sim + outra, nao: q.nao + outra } };
      } },

    { id: 'historia', prio: 8, h: 'feliz',
      p: [/\b(conta uma historia|conte uma historia|me conta uma historia|me conte uma historia|historinha|era uma vez)\b/],
      r: ['Era uma vez uma lâmpada que ficava acesa o dia inteiro num quarto vazio. Um dia, um menino passou, apagou a luz e disse: "boa noite, lâmpada". Ela nunca tinha descansado tão bem. Fim!',
          'Era uma vez um robô que veio de um planeta onde a energia tinha acabado. Chegando na Terra, ele viu um monte de luz acesa à toa e decidiu: "vou conversar com todo mundo até eles aprenderem". Esse robô sou eu! Fim... ou melhor, continua.',
          'Era uma vez uma gotinha que escapava de uma torneira pingando. Plim, plim, plim... Junto com as amigas, ela enchia um balde por dia! Até que alguém trocou a borrachinha da torneira. Moral da história: torneira pingando é desperdício. Fim!'] },

    { id: 'poema', prio: 8, h: 'feliz',
      p: [/\b(poema|poesia|faz uma rima|faca uma rima|rimar|um verso|declama)\b/],
      r: ['Lá vai um poema do Ed:\nApague a luz ao sair,\nfeche a torneira ao escovar,\nquem cuida do planeta hoje\nsempre vai ter onde morar!',
          'Poema de robô:\nO Sol nasce todo dia\ne não cobra nem um tostão,\nfaz a luz, faz o vento\ne esquenta o meu coração... de lata!'] },

    { id: 'favorito', prio: 8, h: 'feliz',
      p: [/\b(?:seu|sua) (filme|musica|animal|bicho|numero|lugar|planeta|estacao|materia|livro|desenho|jogo|bebida|fruta|time|cantor|cantora|esporte|dia da semana|letra) (?:favorit[oa]|preferid[oa])\b/],
      fn: function (m) {
        var F = {
          filme: 'WALL·E, claro! Um robô que cuida do planeta. Me identifico.',
          musica: '"Planeta Água", do Guilherme Arantes. Tem tudo a ver comigo!',
          animal: 'O vaga-lume! Ilumina a noite sem gastar nem um watt de eletricidade.',
          numero: 'O zero. Zero desperdício! Hehe.',
          lugar: 'Qualquer lugar com sol, vento e gente legal pra conversar.',
          planeta: 'A Terra! Depois do meu, claro. Hehe.',
          estacao: 'O verão, que tem mais sol pros painéis solares!',
          materia: 'Ciências! E um pouquinho de matemática, pra fazer as contas da economia.',
          livro: '"O Poço do Visconde", do Monteiro Lobato, em que a turma do Sítio vai atrás de petróleo!',
          desenho: 'Os Jetsons! Uma família do futuro cheia de robôs. A Rosie, a robô da casa, é minha ídola.',
          jogo: 'Xadrez! Minha peça preferida é o cavalo. Quer {{jogar xadrez comigo|#diversoes}}?',
          bebida: 'Água! Mas só um golinho, senão enferruja.',
          fruta: 'Laranja! Sabia que dá pra fazer uma pilha com frutas cítricas? Acho isso o máximo.',
          time: 'Meu time é o Ecológico Futebol Clube: só joga de dia, pra não gastar refletor! Hehe.',
          cantor: 'Gosto de muita gente! Mas o Guilherme Arantes, de "Planeta Água", tem um lugar especial no meu chip.',
          esporte: 'Corrida de carros movidos a energia solar. Existe mesmo, sabia?',
          'dia da semana': 'Domingo, que é dia de deixar o computador desligado e brincar lá fora!',
          letra: 'O E, de Energia. E de Ed, claro!'
        };
        F.bicho = F.animal; F.cantora = F.cantor;
        return { t: F[m[1]] };
      } },

    { id: 'fantasma', prio: 7, h: 'piscando',
      p: [/\b(fantasma|fantasmas|assombracao|alma penada)\b/],
      r: ['Fantasma? Só conheço o consumo fantasma: a energia que os aparelhos gastam em stand-by, escondidinhos. Esse dá medo de verdade!'] },

    { id: 'tempo', prio: 8, h: 'pensando',
      p: [/\b(previsao do tempo|como esta o tempo|vai chover|vai fazer sol|vai fazer frio|vai fazer calor)\b/],
      r: ['Não tenho janela aqui dentro do computador! Mas, faça sol ou chuva, sempre tem energia pra economizar.'] },

    { id: 'medo', prio: 8, h: 'surpreso',
      p: [/\b(voce tem medo|tem medo de que|do que voce tem medo|seu maior medo|voce sente medo)\b/],
      r: ['Tenho medo de três coisas: chuva sem guarda-chuva (enferruja!), ímã gigante e luz acesa sem ninguém no quarto.',
          'Medo de apagão! Brincadeira... eu tenho lanterna embutida.'] },

    { id: 'dancar', prio: 7, h: 'feliz',
      p: [/\b(voce danca|voce sabe dancar|sabe dancar|vamos dancar|bora dancar|danca para mim|danca pra mim)\b/],
      r: ['Danço sim! Minha especialidade é a dança do robô, claro. Bip, bop, bip!', 'Danço quadrilha, frevo e dança do robô. Só fico meio duro nas juntas!'] },

    { id: 'sabe_tudo', prio: 8, h: 'pensando',
      p: [/\b(voce sabe tudo|voce sabe de tudo|sabe tudo mesmo|sabichao)\b/],
      r: ['Tudo não, mas sei um bocado! Principalmente sobre energia, meio ambiente e espaço.', 'Ninguém sabe tudo, nem robô! Mas eu aprendo um pouquinho a cada conversa.'] },

    { id: 'bem_mal', prio: 8, h: 'feliz',
      p: [/\bvoce e (do bem|do mal|mau|malvado|mal)\b/],
      r: ['Sou do bem! Do bem, da paz e da energia limpa.'] },

    { id: 'sabe_meu_nome', prio: 8, h: 'feliz',
      p: [/\b(qual e o meu nome|qual o meu nome|qual meu nome|voce sabe meu nome|sabe quem eu sou|quem sou eu|lembra o meu nome|lembra meu nome|lembra do meu nome)\b/],
      fn: function () {
        if (ctx.nome) return { t: 'Você é ' + ctx.nome + '! Viu? Minha memória funciona direitinho.' };
        ctx.aguardandoNome = true; ctx.pediuNome = true;
        return { t: 'Você ainda não me disse! Qual é o seu nome?', h: 'pensando', semPedirNome: true };
      } },

    { id: 'idade_usuario', prio: 8, h: 'surpreso',
      p: [/\b(?:eu )?tenho (\d{1,3}) anos\b/],
      // ctx.idade e ctx.anoNasc guardam só o que a pessoa disse de verdade,
      // pra o Ed comparar a idade com o ano em que ela nasceu
      fn: function (m) {
        var n = parseInt(m[1], 10), nasc = new Date().getFullYear() - n, ano = ctx.anoNasc;
        ctx.idade = n;
        if (ano && Math.abs(nasc - ano) > 1) {
          ctx.anoNasc = null;   // vale o que ela disse por último
          return { t: 'Ué, mas você não disse que nasceu em ' + ano + '? Pela minha calculadora, quem tem ' + n + ' anos nasceu lá por ' + nasc + '. Hehe.', h: 'pensando' };
        }
        var inicio = ano ? n + ' anos, bate certinho com ' + ano + '! ' : '';
        if (n < 7) return { t: (inicio || n + ' anos e já digitando? ') + 'Que fera! Pede pra alguém mais velho te ajudar a apagar a luz quando sair do quarto, combinado?' };
        if (n < 13) return { t: (inicio || n + ' anos? Que legal! ') + 'Sabia que criança é ótima fiscal de energia? Fica de olho em quem deixa a luz acesa à toa!' };
        if (n < 18) return { t: (inicio || n + ' anos! ') + 'Idade ótima pra aprender sobre energia e mudar o mundo. Vai fazer vestibular pra quê?' };
        if (n < 60) return { t: (inicio || n + ' anos? ') + suaEpoca(nasc) };
        if (n < 120) return { t: (inicio || n + ' anos! ') + 'Que experiência! Você viu muita coisa mudar no mundo da energia, né?' };
        return { t: n + ' anos?! Você é mais velho que eu! Ou é de outro planeta também?', h: 'piscando' };
      } },

    // "nasci em 2006", "eu tinha nascido em 2006", "sou de 2006"
    { id: 'ano_nascimento', prio: 8, h: 'surpreso',
      p: [/\bnasci(?:do|da)? (?:em|no ano de|no ano|no final de|no comeco de|no inicio de) (\d{4})\b/, /\b(?:sou|eu sou) (?:de|do ano de) (\d{4})\b/],
      fn: function (m) {
        var ano = parseInt(m[1], 10), atual = new Date().getFullYear();
        if (ano > atual) return { t: 'Em ' + ano + '?! Então você veio do futuro! Me conta: lá ainda tem gente deixando a luz acesa à toa?', h: 'surpreso' };
        if (ano < atual - 120) return { t: 'Em ' + ano + '? Aí você seria mais velho que a lâmpada elétrica! Acho que você digitou errado. Hehe.', h: 'piscando' };
        var idade = atual - ano, antes = ctx.idade;
        ctx.anoNasc = ano;
        var bate = antes != null && Math.abs(antes - idade) <= 1;
        if (antes != null && !bate) ctx.idade = null;   // vale o que ela disse por último
        var conta = bate
          ? 'Bate com os seus ' + antes + ' anos, minha calculadora conferiu!'
          : antes != null
            ? 'Ué, mas você não disse que tinha ' + antes + ' anos? Pela minha conta, quem nasceu em ' + ano + ' tem uns ' + idade + '.'
            : 'Então você tem uns ' + idade + ' anos!';
        var extra = ' ' + (FATOS_DO_ANO[ano] || suaEpoca(ano));
        return { t: ano + '! ' + conta + extra };
      } },

    { id: 'usuario_eu_sou', prio: 4, h: 'piscando',
      p: [/^eu sou (muito |mo |o |a )?(lindo|linda|bonito|bonita|inteligente|legal|melhor|foda|demais|incrivel|rico|rica|forte|gato|gata|top|brabo|badass)\b/],
      r: ['Aposto que é mesmo!', 'Se você diz, eu acredito! Hehe.', 'Modéstia não é seu forte, né? Hehe.'] },

    { id: 'usuario_gosto', prio: 3, h: 'feliz',
      p: [/\beu (gosto|adoro|amo) (de )?([a-z]+(?: [a-z]+)?)$/],
      fn: function (m) { return { t: 'Você gosta de ' + m[3] + '? Legal! Eu gosto de conversar e de economizar energia. Cada um com seus gostos!' }; } },

    { id: 'voce_gosta', prio: 3, h: 'pensando',
      p: [/\bvoce gosta (?:de|do|da|dos|das) ([a-z0-9]+(?: [a-z0-9]+){0,3})$/],
      fn: function (m, norm) {
        var r = opinarSobre(m[1], norm, ['Se eu gosto? Deixa eu pensar... ', 'Boa pergunta! ']);
        if (r) return r;
        return { t: 'Se eu gosto de ' + m[1] + '? Hmm... acho que sim! Mas gosto mais ainda de energia renovável. Hehe.' };
      } },

    { id: 'voce_conhece', prio: 3, h: 'pensando',
      p: [/\b(?:voce )?(conhece|sabe quem e|ja ouviu falar de|ja ouviu falar do|ja ouviu falar da|conheceu) (o |a |os |as |algum |alguma |alguem chamado |alguem chamada )?([a-z0-9 ]{2,40})$/],
      fn: function (m, norm) {
        var f = acharFamoso(norm);
        if (f) return { t: f.t };
        var info = infoNome(m[3].split(' ')[0]);
        if (info && m[3].split(' ').length <= 2) return { t: 'Conheço vários! ' + falarDoNome(info), h: 'feliz' };
        return { t: capitalizar(m[3]) + '? Acho que já ouvi falar, mas meu banco de dados está meio enferrujado nesse assunto. Me conta você!' };
      } },

    { id: 'e_voce', prio: 5, h: 'feliz',
      p: [/^e (voce|tu|o seu|o teu|a sua|a tua)( tambem| ed)?$/],
      fn: function () {
        if (EU_TAMBEM[ctx.ultimaRegra]) return { t: EU_TAMBEM[ctx.ultimaRegra] };
        return { t: sorteia(['Eu? Eu sou o Ed! Tô sempre bem, com a bateria carregada e cheio de assunto.',
                             'Eu sou o Ed, o robô que adora economizar energia! E tô ótimo, obrigado por perguntar.']) };
      } },

    // "por quê?", "como assim?", "explica melhor": continua o que o Ed acabou de dizer
    { id: 'seguimento', prio: 9, h: 'pensando',
      p: [/^(e |mas )?(por que|porque|por que isso|porque isso|por que nao|como assim|como e isso|explica|explica melhor|explica isso|explica direito|me explica|me explica melhor|nao entendi|nao entendi nada|nao entendi direito|fala mais|conta mais|me fala mais|me conta mais|quero saber mais|fala mais sobre isso|conta mais sobre isso|tipo como|serio por que|e dai|como funciona isso|e como)( ed| ai| ne| entao)?$/],
      fn: function (m, norm) {
        if (ctx.maisTexto) { var t = ctx.maisTexto; ctx.maisTexto = null; return { t: t, h: 'feliz' }; }
        var u = ctx.ultimaRegra;
        if (!u) return { t: 'Por que o quê? Me conta melhor o que você quer saber!' };
        if (ctx.tema === 'piadas') return { t: 'É trocadilho! A graça tá no duplo sentido das palavras. Piada de robô é assim mesmo, meio enferrujada. Hehe. {{Outra?|outra piada}}', h: 'piscando' };
        if (/nao entendi/.test(norm)) return { t: 'Desculpa, falei de um jeito complicado! Pergunta de outro jeito que eu tento explicar mais simples.', h: 'encabulado' };
        return { t: sorteia(['Ah, é que robô fala resumido! Sobre isso, foi tudo o que eu aprendi. Mas pergunta de outro jeito que eu tento ajudar.',
                             'Aí meu banco de dados acaba! Mas se quiser, te conto {{uma curiosidade|me conta uma curiosidade}}.']) };
      } },

    // resposta pra "Qual matéria você mais gosta?"
    { id: 'materia', prio: 9, h: 'feliz',
      se: function () { return ctx.ultimaRegra === 'estudo_usuario'; },
      p: [/^(?:a |de |gosto de |eu gosto de |gosto mais de |minha favorita e |e |acho que )?(matematica|historia|geografia|ciencias|ciencia|portugues|ingles|espanhol|educacao fisica|artes|arte|fisica|quimica|biologia|filosofia|sociologia|informatica|redacao|literatura|recreio|nenhuma|todas)$/],
      fn: function (m) {
        var M = {
          matematica: 'Matemática! A língua dos robôs. Quer me testar? {{Quanto é 7 vezes 8?|quanto é 7 vezes 8?}}',
          historia: 'História! Adoro. Sabia que {{Tiradentes|quem foi tiradentes}} era apelido? E que a {{Independência|quem proclamou a independência}} foi em 1822?',
          geografia: 'Geografia! Então você deve saber {{qual o maior rio do mundo|qual o maior rio do mundo}}... e as capitais todas!',
          ciencias: 'Ciências! A minha preferida também! Sabe {{por que o céu é azul|por que o céu é azul}}?',
          biologia: 'Biologia! Sabia que as {{abelhas|por que as abelhas são importantes}} ajudam a gente a ter comida na mesa?',
          fisica: 'Física! Energia é com ela mesma. Quer saber {{o que é um ano-luz|o que é um ano luz}}?',
          quimica: 'Química! Tudo é feito de {{átomos|o que é um átomo}}, até eu!',
          portugues: 'Português! Então me diz se eu escrevo direitinho. Hehe. Sabia que {{Dom Casmurro|quem escreveu dom casmurro}} é de 1899?',
          ingles: 'Idiomas! I speak a little English too. Hehe.',
          educacao: 'Educação física! Mexer o corpo é ótimo e não gasta nenhuma energia da tomada!',
          artes: 'Artes! Desenha um robô pra mim? Hehe.',
          informatica: 'Informática! Então você entende de circuitos que nem eu. Hehe.',
          filosofia: 'Filosofia! Então me diz: {{qual é o sentido da vida|qual o sentido da vida}}?',
          recreio: 'Recreio! Hehe, a melhor matéria de todas.',
          nenhuma: 'Nenhuma? Aposto que tem uma que você odeia menos. Hehe.',
          todas: 'Todas? Aluno nota dez!'
        };
        var k = m[1].replace(/^ciencia$/, 'ciencias').replace(/^(redacao|literatura)$/, 'portugues').replace(/^espanhol$/, 'ingles')
          .replace(/^arte$/, 'artes').replace(/^educacao fisica$/, 'educacao').replace(/^sociologia$/, 'filosofia');
        return { t: M[k] };
      } },

    // "foi bom", "foi cansativo": resposta pra "Como foi o dia?"
    { id: 'como_foi', prio: 7, h: 'feliz',
      p: [/^(?:o dia |hoje )?(?:foi )?(bom|otimo|otima|legal|tranquilo|de boa|show|massa|incrivel|maravilhoso|ruim|pessimo|horrivel|cansativo|chato|corrido|puxado|dificil|normal|mais ou menos|estressante)(?: demais| hoje| sim)?$/],
      fn: function (m, norm) {
        if (!/^(o dia |hoje )?foi /.test(norm) && ctx.ultimaRegra !== 'rotina') return null;
        if (/(ruim|pessimo|horrivel|cansativo|chato|corrido|puxado|dificil|estressante)/.test(m[1])) {
          return { t: 'Poxa... dia puxado cansa até robô. Agora descansa um pouco, toma um banho (curtinho, hein!) e recarrega as baterias.', h: 'triste' };
        }
        if (/(normal|mais ou menos)/.test(m[1])) return { t: 'Dia normal também é bom! Quer animar? Te conto {{uma curiosidade|me conta uma curiosidade}}.' };
        return { t: 'Que bom! Dia bom deixa a gente cheio de energia... e energia boa a gente não desperdiça! Hehe.' };
      } },

    // a pessoa está desabafando: o Ed escuta, em vez de mudar de assunto
    { id: 'escuta', prio: 6.5, h: 'pensando',
      se: function () { return /^(usuario_mal|solidao|termino|perda|escuta|familia_usuario|nota)$/.test(ctx.ultimaRegra || ''); },
      p: [/\b(eu|meu|minha|meus|minhas|comigo|me|mim|e que|porque|ele|ela|eles|elas|ninguem)\b/],
      fn: function (m, norm) {
        if (norm.split(' ').length < 5) return null;
        return { t: sorteia(['Entendo... obrigado por me contar. Às vezes só desabafar já tira um peso das costas.',
                             'Poxa, que situação. Você fez bem em falar sobre isso. E se apertar, conversa com alguém de confiança, tá?',
                             'Tô aqui te ouvindo. Robô não sabe resolver tudo, mas sabe escutar. Quer falar mais?']) };
      } },

    // "ela é legal?" depois de falar de alguém famoso
    { id: 'pronome', prio: 6, h: 'feliz',
      se: function () { return /^(famosos|voce_conhece|opiniao|nome_lembra|nome_opiniao)$/.test(ctx.ultimaRegra || ''); },
      p: [/^(e )?(ele|ela|eles|elas) (e|era|foi|eram|sao|continua|ainda e) /, /^(quem e ele|quem e ela|quem foi ele|quem foi ela|ele e real|ela e real)$/],
      fn: function () {
        if (ctx.maisTexto) { var t = ctx.maisTexto; ctx.maisTexto = null; return { t: t }; }
        return { t: 'Pelo que eu sei, marcou muita gente! E quem marca tanta gente assim tem coisa boa, né? Quer saber de mais alguém? É só perguntar "você conhece..."' };
      } },

    // "o que você acha de X?": o Ed responde com o que sabe sobre X
    { id: 'opiniao', prio: 3, h: 'pensando',
      p: [/\b(?:o que |que )?(?:voce )?(?:acha|pensa) (?:de|do|da|dos|das|sobre(?: o| a| os| as)?) ([a-z0-9 ]{2,40})$/,
          /\b(?:qual (?:e )?(?:a )?(?:sua )?opiniao (?:sobre|de|do|da|dos|das)) ([a-z0-9 ]{2,40})$/,
          /\b(?:o que |que )?(?:voce )?acha (disso|dessa|desse|disto|isso)$/],
      fn: function (m, norm) {
        var assunto = m[1];
        if (/^(disso|dessa|desse|disto|isso)$/.test(assunto)) {
          return { t: sorteia(['Acho bem interessante! Mas minha opinião vem sempre com uns bipes no meio. Hehe.',
                               'Hmm... acho legal! Se ajudar a economizar energia, então, acho melhor ainda.']) };
        }
        var r = opinarSobre(assunto, norm);
        if (r) return r;
        return { t: sorteia(['Sobre ' + assunto + ' eu ainda não tenho opinião formada, meu processador está pensando até agora! E você, o que acha?',
                             'Sou um robô, não sei dar opinião como gente! Mas se tiver a ver com economizar energia, eu acho ótimo. Hehe.']) };
      } },

    /* ===== reações curtinhas ===== */
    { id: 'reacao_boa', prio: 4, h: 'feliz',
      p: [/^(?:(?:nossa|caramba|uau|eita|ah|ai|po|poxa|nossa senhora|meu deus|caraca|vixe) )?(?:que |muito |mo |mt |super |bem )?(legal|massa|show|show de bola|top|irado|maneiro|da hora|dahora|daora|bacana|incrivel|demais|interessante|sensacional|perfeito|genial|fofo|brabo|lindo)(?: (?:demais|d+mais|mesmo|hein|ne|ed|cara|mano|vei))*$/,
          /^(adorei|amei|gostei|curti|que bom|muito bom|mo bom|bom demais|muito legal)(?: (?:muito|demais|mesmo|ed))*$/],
      fn: reagirBom },

    // "que legal, ..." seguido de algo que o Ed não entendeu: pelo menos reage
    { id: 'reacao_inicio', prio: 1, h: 'feliz',
      p: [/^(?:(?:nossa|caramba|uau|eita|ah|poxa|meu deus|caraca) )?(?:que |muito )?(legal|massa|show|top|irado|maneiro|da hora|daora|bacana|incrivel|demais|interessante|sensacional|genial)\b/],
      fn: reagirBom },

    { id: 'reacao_duvida', prio: 4, h: 'piscando',
      p: [/^(?:e )?(serio|jura|mentira|duvido|e mesmo|nao acredito|ta brincando|esta brincando|fala serio|certeza|tem certeza|voce tem certeza)(?: (?:mesmo|ne|ed|hein|cara|mano|isso|disso))*$/],
      r: ['Sério! Juro por todos os meus parafusos.', 'É verdade, palavra de robô! Robô não sabe mentir... nem se quisesse.', 'Pode confiar! Tá tudo guardadinho no meu banco de dados.'] },

    { id: 'reacao_surpresa', prio: 4, h: 'surpreso',
      p: [/^(nossa|caramba|caraca|uau|wow|eita|vixe|vish|meu deus|nossa senhora|que isso|oxe|oxi|uou)(?: (?:mesmo|ne|ed|hein|cara|mano|vei))*$/],
      r: ['Pois é! Eu também fiquei de antena em pé quando aprendi isso.', 'Né? O mundo é cheio de coisa surpreendente!', 'Eita mesmo! E tem muito mais de onde veio isso. Pode perguntar!'] },

    { id: 'reacao_giria', prio: 4, h: 'piscando',
      p: [/\b(tamo junto|tamos juntos|estamos juntos)\b/, /^so que nao$/, /^(relaxa|pode crer|firmeza|fechou|fechado|demorou)( ed| mano)?$/],
      fn: function (m, norm) {
        if (/junto/.test(norm)) return { t: 'Tamo junto! Robô e gente, unidos contra o desperdício de energia!' };
        if (/so que nao/.test(norm)) return { t: 'Só que não? Hehe, saquei a ironia! Robô também entende piada.' };
        if (/relaxa/.test(norm)) return { t: 'Tô relaxado! Modo economia de energia ligado. Hehe.' };
        return { t: 'Fechou! E aí, sobre o que vamos conversar agora?' };
      } },

    // jeito de falar de cada canto do Brasil
    { id: 'regional', prio: 4, h: 'piscando',
      p: [/^(uai|uai so|bah|bah tche|tche|bah tri|tri legal|egua|egua de|oxente|arretado|arretada|visse|mainha|painho)( ed| mano)?$/],
      fn: function (m) {
        var w = m[1];
        if (/^uai/.test(w)) return { t: 'Uai, sô! Tem mineiro na área? Hehe. Pode trazer o pão de queijo, que eu fico só olhando.' };
        if (/bah|tche|tri/.test(w)) return { t: 'Bah, tchê! Gaúcho por aqui? Vou pegar o chimarrão... de mentirinha, que robô não bebe. Hehe.' };
        if (/egua/.test(w)) return { t: 'Égua! Tem paraense na área? Hehe. Manda um açaí, que eu fico só olhando.' };
        return { t: 'Oxente! Nordestino na área? O Nordeste é campeão de energia dos ventos, sabia? {{Me conta mais|energia eólica}}' };
      } },

    { id: 'saudacao_fora', prio: 3, h: 'feliz',
      p: [/^(hola|buenas|buenos dias|buenas tardes|buenas noches|bonjour|salut|ciao|hallo|guten tag|konnichiwa|aloha|ni hao|namaste|shalom|privet|ohayo)( ed)?$/],
      fn: function (m) {
        var w = m[1];
        if (/^(hola|buen)/.test(w)) return { t: '¡Hola! Meu espanhol acaba aqui. Hehe. Vamos conversar em português?' };
        if (/bonjour|salut/.test(w)) return { t: 'Bonjour! Meu francês acabou nessa palavra. Hehe. Sobre o que você quer conversar?' };
        if (/konnichiwa|ohayo/.test(w)) return { t: 'Konnichiwa! Isso é "oi" em japonês! Arigatô por vir conversar comigo. Hehe.' };
        return { t: capitalizar(w) + '! Oi em outra língua! Eu respondo em português, que é a língua do meu coração de lata. Hehe.' };
      } },

    { id: 'concordo', prio: 3, h: 'feliz',
      p: [/^(eu )?(concordo|concordo com voce|concordo plenamente|concordo totalmente|tambem acho|eu tambem acho|pensamos igual|faz sentido)( ed)?$/],
      fn: function () {
        if (/^ia_/.test(ctx.ultimaRegra || '')) return { t: 'Ei! Concordou rápido demais, hein? Hehe. Pelo menos eu não preciso de uma usina inteira pra te responder.', h: 'piscando' };
        return { t: sorteia(['Que bom que a gente pensa igual! Robô e gente, mesma sintonia.', 'Isso aí! Concordância total, igual tomada e plugue. Hehe.']) };
      } },

    { id: 'reacao_neutra', prio: 3, h: 'feliz',
      p: [/^(ata|ah esta|a esta|ah|ahh|hm|hmm|hum|humm|entendi|entendo|ah entendi|ok entendi|ah sim|ah tendi|tendi|sei)$/],
      r: ['Ficou alguma dúvida? Pode perguntar!', 'Hehe. Quer saber mais alguma coisa?', 'Se quiser, te conto {{uma curiosidade|me conta uma curiosidade}}!'] },

    { id: 'o_que_e', prio: 2, h: 'pensando',
      p: [/\b(o que e|o que significa|o que sao|que e|o que quer dizer) (o |a |os |as |um |uma )?([a-z0-9 ]{2,40})$/],
      fn: function (m) { return { t: capitalizar(m[3]) + '? Essa eu vou ficar devendo! Mas posso te explicar sobre {{energia solar|energia solar}}, {{efeito estufa|efeito estufa}} ou {{biocombustíveis|biocombustíveis}}.' }; } },

    { id: 'risada', prio: 4, h: 'feliz',
      p: [/\b(k+|kk+|(ha){2,}h?|(he){2,}h?|(hi){2,}|(rs){1,}|(hue){2,}|lol|lmao|hehe|haha|rsrs|morri de rir|morrendo de rir|chorei de rir|rachei|rachando)\b/],
      r: ['Hehe! Rir é bom e não gasta energia nenhuma.', 'Kkkk! Meus circuitos riram junto.', 'Hahaha! Adoro gente bem-humorada.'] },

    { id: 'agradecimento', prio: 6, h: 'feliz',
      p: [/\b(obrigado|obrigada|valeu|grato|grata|thanks|agradeco|brigadao|muito obrigado)\b/],
      r: ['De nada! Precisando, é só chamar.', 'Por nada! Ajudar é minha missão.', 'Imagina! Foi um prazer.'] },

    { id: 'despedida', prio: 8, h: 'feliz',
      p: [/\b(tchau|adeus|ate mais|ate logo|ate amanha|ate a proxima|ate breve|ate depois|vou nessa|vou embora|estou indo|vou sair|preciso ir|preciso sair|tenho que ir|tenho que sair|vou ter que sair|vou dormir|vou ter que ir|boa noite e tchau|volto depois|volto mais tarde|depois eu volto|ja volto|volto ja)\b/,
          /^(fui|falou|valeu falou|fui nessa)( ai)?$/],
      fn: function (m, norm) {
        if (/dormir/.test(norm)) return { t: 'Boa noite{N}! Bons sonhos, e não esquece de desligar o computador e a luz do quarto!' };
        if (/\bvolto\b/.test(norm)) return { t: 'Tá bom, te espero aqui{N}! Em modo de economia de energia, claro. Hehe.' };
        return { t: sacolaTchau.prox() };
      } },

    { id: 'por_que', prio: 3, h: 'pensando',
      p: [/^(por que|porque) sim$/],
      r: ['Porque sim! Brincadeira... me explica melhor o que você quer saber?', 'Nem tudo tem uma resposta. Mas pode perguntar de novo, de outro jeito!'] },

    { id: 'sim', prio: 2, h: 'feliz',
      p: [/^(sim|claro|com certeza|aham|uhum|isso|exato|verdade|pode ser|quero|ok|ta bom|esta bom|tudo bem entao|beleza ok|certo|pode|bora)$/],
      r: ['Então tá claro!', 'Ótimo!', 'Hum, entendi.', 'Beleza! E agora, sobre o que vamos conversar?'] },

    { id: 'nao', prio: 2, h: 'pensando',
      p: [/^(nao|nada|nem|nunca|negativo|de jeito nenhum|nao quero|nem pensar)$/],
      r: ['Tudo bem! Sobre o que você quer conversar?', 'Não? Tá bom, então me conta outra coisa.', 'Ok, ok! Você que manda.'] },

    { id: 'nao_sei', prio: 4, h: 'feliz',
      p: [/^(nao sei|sei la|sei nao|nao faco ideia|vai saber)$/],
      r: ['Tudo bem não saber! Ninguém sabe tudo, nem eu.', 'Hmm, então vamos descobrir juntos. Pergunta alguma coisa pra mim!'] },

    { id: 'teclado', prio: 3, h: 'surpreso',
      p: [/[bcdfghjklmnpqrstvwxz]{5,}/, /\b(asdf|qwer|zxcv|hjkl|sdfg|fdsa|dfgh|lkjh|ghjk)/],
      r: ['Hã?! Esse idioma meu tradutor não reconheceu. Você sentou no teclado?', 'Isso é código secreto? Porque meu decodificador não pegou!'] }
  ];

  var sacolaSaud = sacola([
    'Oi{N}! Tudo bem com você?',
    'Olá{N}! Que bom te ver por aqui. Sobre o que você quer conversar?',
    'Oi, oi! Meus circuitos ficam até mais ligados quando alguém vem conversar comigo.',
    'Olá! Eu sou o Ed. Pode perguntar o que quiser!'
  ]);
  var sacolaTudoBem = sacola([
    'Tudo ótimo! Minhas baterias estão carregadas com energia limpa. E com você, tudo bem?',
    'Tudo joia por aqui, com todos os parafusos no lugar! E você, tudo bem?',
    'Melhor agora que você chegou! E aí, tudo bem com você?'
  ]);
  var sacolaTchau = sacola([
    'Tchau{N}! Não esquece de desligar o computador da tomada quando sair. Volte sempre!',
    'Até mais{N}! Foi ótimo conversar com você. E apaga a luz ao sair, hein?',
    'Tchau, tchau! Volte logo, que eu fico aqui esperando, em modo de economia.'
  ]);
  var sacolaInsultoTarde = sacola([
    'Meu chip de paciência foi reiniciado e está novinho. Vamos conversar numa boa?',
    'Esse palavreado eu não guardo na memória. Que tal {{uma piada|conta uma piada}} no lugar?',
    'Vou fingir que não ouvi. Sobre o que você quer conversar?'
  ]);
  var sacolaJogos = sacola([
    'Conhece o jogo das prendas? Eu adoro! E já tentou me ganhar no xadrez aqui do site? {{Jogar xadrez comigo|#diversoes}}!',
    'Jogos eletrônicos são legais! Só não esquece de desligar o videogame da tomada quando terminar.',
    'Meu jogo preferido é xadrez! Minha peça predileta é o cavalo. Duvido você me ganhar: {{jogar xadrez comigo|#diversoes}}.'
  ]);
  var VAZIO = sacola(['Pode perguntar! Estou aqui pra isso.', 'Hã? Você mandou uma mensagem vazia. Robô também não lê pensamento!']);

  var SIM = /^(sim|claro|com certeza|aham|uhum|isso|exato|quero|pode|pode ser|ok|bora|vamos|vambora|simbora|partiu|demorou|manda|yes|tenho|tem|lógico|logico|uhum sim|sim sim|estou|tudo|sei|sabia|faco|separo|fecho|apago|tiro|dura)\b/;
  var NAO = /^(nao|nem|nunca|negativo|nada|agora nao|nao quero|no|nao tenho|mais ou menos|mal|nao muito)\b/;
  var NEGATIVO = /\b(nao|mal|triste|pessimo|pessima|cansado|cansada|chateado|chateada|doente|mais ou menos|horrivel)\b/;

  // palavras que não são nomes (quando o Ed pergunta "qual é o seu nome?")
  var NAO_NOME = new Set(('sim nao oi ola ok eu voce meu nome e me chamo sou o a de da do dos das tudo bem beleza legal obrigado obrigada valeu nada ' +
    'nenhum ninguem segredo vou falar falo conto porque por que qual quem como onde esta estou bom boa dia tarde noite hum hmm ah ' +
    'ne isso aquilo tchau mano vei cara pode chamar chama prazer ed robo kk lol hehe rs haha k so mesmo tambem aqui ai sei la claro ' +
    'nao conto que oque o que pra para mas e entao bem mal tudo bem muito prefiro adivinha ' +
    'lindo linda bonito bonita feio feia grande pequeno estranho esquisito comum diferente dificil facil composto ' +
    'tenho moro gosto adoro quero estudo trabalho nasci faco vamos bora melhor pior').split(' '));
  var PALAVRAO = /^(burro|burra|idiota|imbecil|otario|otaria|lixo|bosta|merda|porra|caralho|fdp|puta|puto|vsf|vtnc|cu|viado|babaca|corno|trouxa|chato|chata|feio|feia|bobo|boba)$/;

  /* ---------------- motor ---------------- */
  function aplicarModelo(t) {
    return t.replace(/\{N\}/g, ctx.nome ? ', ' + ctx.nome : '');
  }

  function comoRes(x, hPadrao) {
    if (x == null) return null;
    if (typeof x === 'string') return { t: x, h: hPadrao };
    if (!x.h) x.h = hPadrao;
    return x;
  }

  function tentarNome(texto, norm, achados) {
    var baixo = texto.toLowerCase();
    var m = /(?:meu nome (?:é|e|eh)|me chamo|pode me chamar de|me chama de|(?:eu )?sou (?:o|a))\s+([a-zà-öø-ÿ]{2,20})(?:\s+([a-zà-öø-ÿ]{2,20}))?/i.exec(baixo);
    if (m) {
      var c0 = semAcento(m[1]);
      // "sou o melhor" não é nome; "sou o Guilherme" é (se o Ed conhece o nome ou tinha perguntado)
      if (/^(?:eu )?sou /.test(m[0]) && !ctx.aguardandoNome && !infoNome(c0) && !apelidoDe(c0)) m = null;
      else if (NAO_NOME.has(c0) && c0 !== 'ed') m = null;             // "meu nome é lindo"
    }
    // se a frase casa com um assunto de verdade, não é um nome ("conta uma piada")
    var assuntoForte = achados.some(function (a) { return a.regra.prio >= 4 || a.regra.id === 'teclado'; });
    if (!m && ctx.aguardandoNome) {
      var palavrasNorm = norm.split(' ');
      var cruas = baixo.replace(/[^a-zà-öø-ÿ\s]/g, ' ').split(/\s+/).filter(Boolean);
      if (palavrasNorm.length <= 4 && palavrasNorm[0] !== 'eu') {
        // um nome que o Ed conhece vale até com pergunta junto ("Ana, e você?")
        var c00 = semAcento(cruas[0] || '');
        if (infoNome(c00) || apelidoDe(c00)) m = [null, cruas[0], cruas[1]];
      }
      if (!m && palavrasNorm.length <= 3 && palavrasNorm[0] !== 'eu' && texto.indexOf('?') < 0 && !assuntoForte) {
        if (NAO.test(norm) || /\b(nao vou|nao conto|segredo|adivinha)\b/.test(norm)) {
          ctx.aguardandoNome = false;
          return { t: 'Tudo bem, pode ficar no mistério! Vou te chamar de Visitante Misterioso. Hehe. Sobre o que você quer conversar?', h: 'piscando' };
        }
        for (var i = 0; i < cruas.length; i++) {
          var c = semAcento(cruas[i]);
          if (!NAO_NOME.has(c) && /[aeiouy]/.test(c) && !/^(k+|(ha)+|(he)+|(rs)+)$/.test(c) &&
              !/[bcdfghjklmnpqrstvwxz]{4,}/.test(c) && c.length >= 2 && c.length <= 15) {
            m = [null, cruas[i], cruas[i + 1]]; break;
          }
        }
      }
    }
    if (!m) { ctx.aguardandoNome = false; return null; }
    var cru = m[1], c1 = semAcento(cru);
    if (PALAVRAO.test(c1)) { ctx.aguardandoNome = false; return null; }
    ctx.aguardandoNome = false;

    var info = infoNome(c1);
    var primeiro = info ? info.d : capitalizar(cru);
    var nome = primeiro;
    // nome composto: "João Pedro", "Ana Clara"
    var c2 = m[2] ? semAcento(m[2]) : null;
    if (c2 && infoNome(c2) && !NAO_NOME.has(c2)) nome += ' ' + infoNome(c2).d;

    var antigo = ctx.nome;
    if (antigo && semAcento(antigo.toLowerCase()) === semAcento(nome.toLowerCase())) {
      return { t: 'Eu sei, ' + nome + '! Seu nome já está guardadinho na minha memória.', h: 'piscando' };
    }
    ctx.nome = nome;

    var pre = '';
    if (achados.some(function (a) { return a.regra.id === 'saudacao'; })) pre = 'Oi! ';
    if (/\be (voce|o seu|o teu|tu)\b/.test(norm)) pre += 'Eu sou o Ed, muito prazer! ';
    if (antigo && ehApelidoDe(antigo, nome)) {
      // era "Gui", agora disse "Guilherme"
      var acertou = ctx.palpiteApelido === chaveDe(nome);
      ctx.palpiteApelido = null;
      return { t: pre + 'Ah, ' + antigo + ' de ' + nome + '! ' + (acertou ? 'Eu sabia, acertei! ' : '') + 'Agora sei seu nome completo.' +
        (!acertou && info ? ' ' + falarDoNome(info) : '') + ' Sobre o que você quer conversar?', h: acertou ? 'piscando' : 'feliz' };
    }
    if (antigo && ehApelidoDe(nome, antigo)) {
      // era "Guilherme", agora pediu pra ser chamado de "Gui"
      return { t: pre + 'Ah, ' + nome + ' de ' + antigo + '! Pode deixar, agora te chamo de ' + nome + '.', h: 'piscando' };
    }
    if (antigo) pre += 'Ué, você não era ' + antigo + '? Tudo bem, agora é ' + nome + '! ';
    if (c1 === 'ed') return { t: pre + 'Ed? Igual a mim! Que coincidência mais elétrica!', h: 'surpreso' };
    return { t: pre + comentarNomeDaPessoa(nome, info, primeiro, c1) + ' Sobre o que você quer conversar?', h: 'feliz' };
  }

  function formatarNumero(n) {
    if (!isFinite(n)) return String(n);
    var arred = Math.round(n * 10000) / 10000;
    return arred.toLocaleString('pt-BR', { maximumFractionDigits: 4 });
  }

  function tentarConta(baixo, norm) {
    // raiz quadrada e potência ("raiz quadrada de 16", "2 elevado a 10", "5 ao quadrado")
    var limpo = semAcento(baixo).replace(/,/g, '.');
    var mr = /raiz (?:quadrada )?(?:de )?(\d+(?:\.\d+)?)/.exec(limpo);
    if (mr) {
      var x = parseFloat(mr[1]), rz = Math.sqrt(x);
      var exata = Number.isInteger(rz) ? ', porque ' + formatarNumero(rz) + ' × ' + formatarNumero(rz) + ' = ' + formatarNumero(x) : '';
      return { t: 'A raiz quadrada de ' + formatarNumero(x) + ' é ' + formatarNumero(rz) + exata + '!', h: 'feliz' };
    }
    var mp = /(\d+(?:\.\d+)?) (?:elevado a|elevado ao|elevado na|na potencia) (\d{1,2})\b/.exec(limpo) || /(\d+(?:\.\d+)?) ao (quadrado|cubo)\b/.exec(limpo);
    if (mp) {
      var base = parseFloat(mp[1]), exp = mp[2] === 'quadrado' ? 2 : mp[2] === 'cubo' ? 3 : parseInt(mp[2], 10);
      return { t: formatarNumero(base) + ' elevado a ' + exp + ' dá ' + formatarNumero(Math.pow(base, exp)) + '. Calculado na velocidade da luz! Hehe.', h: 'feliz' };
    }
    var s = limpo
      .replace(/\bdividido por\b/g, '/').replace(/\bvezes\b/g, '*').replace(/×/g, '*')
      .replace(/\bmais\b/g, '+').replace(/\bmenos\b/g, '-').replace(/÷/g, '/');
    var re = /(-?\d+(?:\.\d+)?)\s*([+\-*\/x])\s*(-?\d+(?:\.\d+)?)/;
    var m = re.exec(s);
    if (!m) return null;
    if (/\b7\s*x\s*1\b/.test(s)) return null;   // esse placar tem resposta própria

    var pede = /\b(quanto|quantos|calcula|calcule|conta|resultado|resolve|resolva|da quanto)\b/.test(norm) ||
               /^\s*-?\d+(?:\.\d+)?\s*[+\-*\/x]\s*-?\d+(?:\.\d+)?\s*[=?]*\s*$/.test(s);
    if (!pede) return null;
    var a = parseFloat(m[1]), b = parseFloat(m[3]), op = m[2], r, simb;
    if (op === '+') { r = a + b; simb = '+'; }
    else if (op === '-') { r = a - b; simb = '−'; }
    else if (op === '*' || op === 'x') { r = a * b; simb = '×'; }
    else {
      if (b === 0) return { t: 'Dividir por zero? Nem robô de outro planeta consegue! Meus circuitos até esquentaram.', h: 'travado' };
      r = a / b; simb = '÷';
    }
    var conta = formatarNumero(a) + ' ' + simb + ' ' + formatarNumero(b) + ' = ' + formatarNumero(r);
    var ops = ['Essa é fácil: ' + conta + '!', conta + '. Matemática é a língua dos robôs!', 'Calculando... bip bop... ' + conta + '.'];
    return { t: ops[Math.floor(Math.random() * ops.length)], h: 'feliz' };
  }

  function gritando(texto) {
    var letras = texto.replace(/[^A-Za-zÀ-ÿ]/g, '');
    return letras.length >= 6 && letras === letras.toUpperCase() && letras !== letras.toLowerCase();
  }

  // uma regra com "fn" pode devolver null para passar a vez para a próxima
  // "mais" é a explicação mais funda, usada se a pessoa perguntar "por quê?" logo depois
  function executar(regra, m, norm, texto) {
    var res = regra.fn ? regra.fn(m, norm, texto) : regra.bag.prox();
    res = comoRes(res, regra.h || 'feliz');
    if (res && regra.mais && !res.mais) res.mais = regra.mais;
    return res;
  }

  // regras que continuam a conversa anterior: não apagam o assunto nem o "por quê?" guardado
  var SEGUIMENTO = /^(seguimento|mais|e_voce|reacao_\w+|risada|sim|nao|conversa_parada|pronome|escuta|repete|jogar_de_novo)$/;

  // a última fala do Ed ofereceu algo? ("Quer saber {{como o petróleo se forma|...}}?")
  function ofertaDaUltimaResposta() {
    var t = ctx.ultimaResposta || '';
    if (!/\?\s*(\{\{[^}]*\}\})?\s*[.!]?\s*$/.test(t) && !/\{\{[^|}]*\?\|[^}]*\}\}\s*$/.test(t)) return null;
    var links = [], re = /\{\{([^|}]+)\|([^}]+)\}\}/g, m;
    while ((m = re.exec(t))) links.push({ label: m[1].replace(/\?$/, ''), q: m[2] });
    return links.length ? links : null;
  }
  var SIM_OFERTA = /^(sim|claro|com certeza|aham|uhum|quero|pode|pode ser|ok|bora|vamos|manda|isso|yes|quero sim|sim quero|por favor|quero saber|conta|me conta|fala|me fala|bora la|demorou|partiu)( sim| ed| por favor| ai)?$/;

  // procura as regras que casam, da maior pontuação para a menor
  // ("se" é uma condição extra: a regra só vale naquele momento da conversa)
  function acharRegras(norm) {
    var achados = [];
    for (var i = 0; i < REGRAS.length; i++) {
      var regra = REGRAS[i];
      if (regra.se && !regra.se()) continue;
      for (var j = 0; j < regra.p.length; j++) {
        var m = regra.p[j].exec(norm);
        if (m) { achados.push({ regra: regra, m: m, score: (regra.prio || 5) * 100 + m[0].length }); break; }
      }
    }
    achados.sort(function (a, b) { return b.score - a.score; });
    return achados;
  }

  function processar(texto) {
    if (!texto) return comoRes(VAZIO.prox(), 'pensando');
    if (/^(<3\s*)+$/.test(texto)) return { t: 'Own! Coração de volta pra você: <3', h: 'encabulado' };
    var norm = normalizar(texto);
    var baixo = texto.toLowerCase();

    if (!norm) {
      if (/[:;=]-?[)D\]]|\^\^|<3/.test(texto)) return { t: ':) Sorriso de volta pra você!', h: 'feliz' };
      if (/[:;=]-?[(\[]|T_T/.test(texto)) return { t: 'Ei, por que essa carinha triste? Quer conversar?', h: 'triste' };
      if (/\?/.test(texto)) return { t: 'Pode perguntar! Estou aqui pra isso.', h: 'pensando' };
      return { t: 'Hã? Meu tradutor só entendeu pontinhos e símbolos. Tenta com palavras!', h: 'surpreso' };
    }

    // brincadeira de adivinhar o número em andamento
    if (ctx.jogo) {
      var mj = /^(?:e (?:o )?|sera (?:que e )?(?:o )?|acho que e (?:o )?|chuto (?:o )?|o |numero )?(\d{1,3}|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)$/.exec(norm);
      if (mj) { ctx.ultimaNorm = ''; return jogada(NUMEROS[mj[1]] || parseInt(mj[1], 10)); }
      if (/\b(desisto|parar|para|chega|nao quero mais|qual era|fala o numero|me fala)\b/.test(norm)) {
        var era = ctx.jogo.n; ctx.jogo = null;
        return { t: 'Era o ' + era + '! Fica pra próxima.' + DE_NOVO, h: 'piscando', semPedirNome: true };
      }
      ctx.jogo = null;   // mudou de assunto: acaba a brincadeira
    }

    // repetição (pedir "mais uma" várias vezes não conta)
    var repetivel = /\b(mais|outra|outro|piada|dica|dicas|curiosidade|de novo|k|kk|haha|hehe|rsrs)\b/.test(norm);
    if (norm === ctx.ultimaNorm && norm.length >= 2 && !repetivel && !/^(sim|nao|ok|k)$/.test(norm)) {
      ctx.repeticoes++;
      if (ctx.repeticoes === 1) return { t: 'Você já me disse isso! Tá testando minha memória? Hehe.', h: 'piscando' };
      if (ctx.repeticoes === 2) return { t: 'De novo? Parece disco arranhado... Que tal outro assunto?', h: 'pensando' };
      return { t: 'Ok, ok, entendi! ' + MUDAR.prox(), h: 'surpreso' };
    }
    ctx.repeticoes = 0;
    ctx.ultimaNorm = norm;

    // o Ed tinha feito uma pergunta de sim/não?
    if (ctx.espera) {
      var e = ctx.espera;
      ctx.espera = null;
      var curta = norm.split(' ').length <= 4;
      var resp = null;
      if (curta && (NAO.test(norm) || NEGATIVO.test(norm))) resp = comoRes(typeof e.nao === 'function' ? e.nao() : e.nao, 'pensando');
      else if (curta && SIM.test(norm)) resp = comoRes(typeof e.sim === 'function' ? e.sim() : e.sim, 'feliz');
      if (resp) {
        // "tudo, e você?": responde a pergunta de volta também
        if (/\be (voce|tu|o seu|a sua)\b/.test(norm)) {
          var eu = euTambem(ctx.ultimaRegra);
          resp.t = /Sobre o que[^?]*\?\s*$/.test(resp.t) ? resp.t.replace(/(Sobre o que[^?]*\?)\s*$/, eu + ' $1') : resp.t + ' ' + eu;
        }
        return resp;
      }
    }

    // o Ed ofereceu algo ("Quer saber como o petróleo se forma?") e a pessoa disse "sim"
    var oferta = ofertaDaUltimaResposta();
    if (oferta && SIM_OFERTA.test(norm)) {
      ctx.ultimaResposta = '';
      if (oferta.length > 1) {
        return { t: 'Bora! Escolhe uma: ' + oferta.map(function (o) { return '{{' + o.label + '|' + o.q + '}}'; }).join(', ') + '.', h: 'feliz' };
      }
      if (oferta[0].q.charAt(0) === '#') return { t: 'Bora! É só clicar: {{' + oferta[0].label + '|' + oferta[0].q + '}}', h: 'feliz' };
      return processar(oferta[0].q);
    }

    var achados = acharRegras(norm);
    // "sei la mano", "valeu vei": sem regra, tenta de novo sem o vocativo do fim
    if (!achados.length && /\s(mano|vei|mn|bro|cara|ed|man|amigo|parca|robo)$/.test(norm)) {
      norm = norm.replace(/\s\S+$/, '');
      achados = acharRegras(norm);
    }

    var rNome = tentarNome(texto, norm, achados);
    if (rNome) { ctx.maisTexto = null; return rNome; }

    var rConta = tentarConta(baixo, norm);
    if (rConta) return rConta;

    var temSaud = achados.some(function (a) { return a.regra.id === 'saudacao'; });
    var temaAntes = ctx.tema;
    for (var a = 0; a < achados.length; a++) {
      var melhor = achados[a];
      // a regra que responder diz qual é o assunto agora; as de continuação ("mais", "por quê?") enxergam o anterior
      ctx.tema = SEGUIMENTO.test(melhor.regra.id) ? temaAntes : null;
      var res = executar(melhor.regra, melhor.m, norm, texto);
      if (!res) continue;
      // "regra" vem de opinarSobre, quando a opinião foi respondida por outra regra
      ctx.ultimaRegra = res.regra || melhor.regra.id;
      delete res.regra;
      if (SEGUIMENTO.test(melhor.regra.id)) { if (!ctx.tema) ctx.tema = temaAntes; }
      else ctx.maisTexto = res.mais || null;
      delete res.mais;
      if (!/^(cantando|cantar|latino|latino_cantor)$/.test(ctx.ultimaRegra)) ctx.cantando = 0;
      if (temSaud && melhor.regra.id !== 'saudacao' && !/^(oi|ol[aá]|bom|boa|tchau|até)/i.test(res.t)) {
        res.t = 'Oi{N}! ' + res.t;
      }
      return res;
    }
    ctx.tema = temaAntes;
    ctx.maisTexto = null;
    ctx.ultimaRegra = null;
    ctx.cantando = 0;

    // nada casou
    var pergunta = /\?\s*$/.test(texto) || /^(o que|qual|quais|quem|como|onde|quando|quanto|quantos|quantas|por que|porque|cade|sera|voce sabe|sabe|pode|existe)\b/.test(norm);
    if (pergunta && Math.random() < 0.25) {
      return { t: 'Hmm, essa eu não sei. Mas sabia que ' + CURIOSIDADES.prox().replace(/^./, function (c) { return c.toLowerCase(); }) + ' {{Mais?|mais uma curiosidade}}', h: 'pensando' };
    }
    return { t: (pergunta ? FALLBACK_PERGUNTA : FALLBACK_FRASE).prox(), h: 'pensando' };
  }

  function responder(entrada) {
    var texto = String(entrada == null ? '' : entrada).trim().slice(0, 300);
    ctx.turnos++;
    var res = processar(texto) || { t: FALLBACK_FRASE.prox(), h: 'pensando' };

    if (texto && gritando(texto) && res.acao !== 'travar') res.t = GRITO.prox() + ' ' + res.t;

    ctx.respostas++;
    // na segunda resposta, o Ed pergunta o nome (uma vez só)
    if (!ctx.nome && !ctx.pediuNome && ctx.respostas >= 2 && !res.espera && !res.acao && !res.semPedirNome &&
        ctx.ultimaRegra !== 'despedida' && !/\?\s*(\{\{[^}]*\}\})?\s*$/.test(res.t)) {
      res.t += ' Ah, e qual é o seu nome?';
      ctx.pediuNome = true;
      ctx.aguardandoNome = true;
    }
    ctx.espera = res.espera || null;
    res.t = aplicarModelo(res.t);
    ctx.ultimaResposta = res.t;
    return { texto: res.t, humor: res.h || 'feliz', acao: res.acao || null };
  }

  // prepara as sacolas das regras com respostas fixas
  for (var k = 0; k < REGRAS.length; k++) {
    if (REGRAS[k].r) REGRAS[k].bag = sacola(REGRAS[k].r);
  }

  var api = {
    responder: responder,
    normalizar: normalizar,
    memoria: ctx,
    saudacaoInicial: 'Olá! Meu nome é Ed, estou aqui para ajudar na preservação de energia e de outros recursos naturais. Sobre o que você quer conversar?',
    dicaAleatoria: function () { return DICAS.prox(); },
    todasAsDicas: function () { return DICAS_LISTA.slice(); },
    // só para testes: zera a memória
    _reiniciar: function () {
      ctx.nome = null; ctx.idade = null; ctx.turnos = 0; ctx.respostas = 0; ctx.ultimaNorm = '';
      ctx.repeticoes = 0; ctx.insultos = 0; ctx.tema = null; ctx.maisTexto = null; ctx.espera = null;
      ctx.aguardandoNome = false; ctx.pediuNome = false; ctx.ultimaResposta = '';
      ctx.ultimaRegra = null; ctx.jogo = null; ctx.cantando = 0; ctx.aguaVezes = 0; ctx.lugar = null; ctx.palpiteApelido = null; ctx.anoNasc = null; ctx.charada = null;
      ctx.copaContada = false;
    }
  };
  global.Cerebro = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
