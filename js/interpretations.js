/**
 * Motor de interpretação, banhos de ervas, previsões 2027 e cola da terapeuta (100% JS).
 */
(function (global) {
  let cachedTexts = null;
  let cachedErvas = null;

  const SIGN_ELEMENT = {
    "Áries": "Fogo", "Leão": "Fogo", "Sagitário": "Fogo",
    "Touro": "Terra", "Virgem": "Terra", "Capricórnio": "Terra",
    "Gêmeos": "Ar", "Libra": "Ar", "Aquário": "Ar",
    "Câncer": "Água", "Escorpião": "Água", "Peixes": "Água"
  };

  const TENSE_ASPECTS = new Set(["square", "opposition"]);
  const HARD_ASPECTS = new Set(["square", "opposition", "conjunction"]);

  const PROFECTION_THEMES = {
    1: ["Casa 1 — Identidade e Recomeços", "Ano de renovação pessoal, visibilidade e decisões sobre quem você quer ser."],
    2: ["Casa 2 — Finanças e Autovalor", "Foco em renda, organização financeira, talentos práticos e segurança material."],
    3: ["Casa 3 — Comunicação e Aprendizado", "Movimento em estudos, cursos, trocas, contratos curtos e novos contatos."],
    4: ["Casa 4 — Lar, Família e Raízes", "Atenção à casa, família, base emocional e fortalecimento do seu porto seguro."],
    5: ["Casa 5 — Criatividade, Prazer e Amor", "Ano fértil para romances, hobbies, expressão pessoal e alegria de viver."],
    6: ["Casa 6 — Rotina, Trabalho e Saúde", "Chamado para cuidar do corpo, ajustar hábitos diários e organizar o trabalho."],
    7: ["Casa 7 — Parcerias e Relacionamentos", "Foco em vínculos afetivos, casamento, sócios e acordos importantes."],
    8: ["Casa 8 — Transformação e Renascimento", "Ciclo de desapegos profundos, cura emocional e revisão de recursos compartilhados."],
    9: ["Casa 9 — Expansão, Viagens e Fé", "Horizontes abertos para viagens, estudos superiores, espiritualidade e propósito."],
    10: ["Casa 10 — Carreira e Reconhecimento", "Ano de protagonismo profissional, metas de longo prazo e colheita pública."],
    11: ["Casa 11 — Projetos Futuros e Redes", "Novas conexões, amizades alinhadas, projetos coletivos e sonhos de futuro."],
    12: ["Casa 12 — Introspecção e Cura Interior", "Ano de fechamento de ciclos, espiritualidade, descanso e limpeza energética."]
  };

  async function loadConfigs() {
    if (!cachedTexts) {
      const r = await fetch("./texts_pt.json");
      cachedTexts = await r.json();
    }
    if (!cachedErvas) {
      const r = await fetch("./config_ervas.json");
      cachedErvas = await r.json();
    }
    return { texts: cachedTexts, ervas: cachedErvas };
  }

  function genderTerms(genero) {
    const g = (genero || "N").toUpperCase();
    if (g === "F") return { nascide: "nascida", reconhece: "reconhecida" };
    if (g === "M") return { nascide: "nascido", reconhece: "reconhecido" };
    return { nascide: "pessoa nascida", reconhece: "reconhecido(a)" };
  }

  function computeWeightedElements(chart, ervasConfig, horaDesconhecida) {
    const weights = ervasConfig.pesos_elementos;
    const totals = { Fogo: 0, Terra: 0, Ar: 0, Água: 0 };

    for (const [key, pt] of Object.entries(chart.planetsMap)) {
      const elem = SIGN_ELEMENT[pt.signPt];
      if (elem) totals[elem] += weights[key] || 1;
    }
    if (!horaDesconhecida) {
      const ascElem = SIGN_ELEMENT[chart.ascendant.signPt];
      if (ascElem) totals[ascElem] += weights.Ascendant || 3;
    }

    const totalSum = Object.values(totals).reduce((a, b) => a + b, 0) || 1;
    const pcts = {};
    for (const [k, v] of Object.entries(totals)) {
      pcts[k] = Math.round((v / totalSum) * 100);
    }
    return pcts;
  }

  function hasAspect(aspects, pA, targets, allowedTypes) {
    for (const asp of aspects) {
      if (!allowedTypes.has(asp.aspect)) continue;
      if (asp.p1_name === pA && targets.has(asp.p2_name)) return true;
      if (asp.p2_name === pA && targets.has(asp.p1_name)) return true;
    }
    return false;
  }

  function evaluateHerbs(chart, ervasConfig, horaDesconhecida, tipoMapa) {
    const elemPcts = computeWeightedElements(chart, ervasConfig, horaDesconhecida);
    const aspects = chart.aspects;
    const saturnTargets = new Set(horaDesconhecida ? ["Sun"] : ["Sun", "Ascendant"]);

    let hasHouse7Challenge = false;
    if (!horaDesconhecida) {
      for (const pt of Object.values(chart.planetsMap)) {
        if (pt.houseNum === 7) {
          if (pt.name === "Saturn" || pt.name === "Pluto" || aspects.some((a) => TENSE_ASPECTS.has(a.aspect) && (a.p1_name === pt.name || a.p2_name === pt.name))) {
            hasHouse7Challenge = true;
            break;
          }
        }
      }
    }

    const triggers = {
      excesso_fogo_marte: elemPcts.Fogo >= 40 || hasAspect(aspects, "Mars", new Set(["Sun", "Moon"]), HARD_ASPECTS),
      falta_fogo_saturno: elemPcts.Fogo <= 10 || hasAspect(aspects, "Saturn", saturnTargets, HARD_ASPECTS),
      excesso_agua_netuno_lua: elemPcts["Água"] >= 40 || hasAspect(aspects, "Neptune", new Set(["Moon"]), HARD_ASPECTS) || hasAspect(aspects, "Moon", new Set(["Saturn", "Pluto", "Mars"]), TENSE_ASPECTS),
      falta_terra: elemPcts.Terra <= 10,
      venus_casa7_tenso: hasAspect(aspects, "Venus", new Set(["Saturn", "Mars", "Pluto", "Uranus", "Neptune", "Moon", "Sun"]), TENSE_ASPECTS) || hasHouse7Challenge
    };

    let matched = ervasConfig.regras.filter((r) => triggers[r.id]);
    if (matched.length === 0) matched = [ervasConfig.fallback_equilibrio];
    if (tipoMapa === "mini") matched = matched.slice(0, 1);

    return { elemPcts, prescricoes: matched };
  }

  function buildForecast2027(chart, horaDesconhecida, tipoMapa) {
    const sunSign = chart.planetsMap.Sun.signPt;
    const moonSign = chart.planetsMap.Moon.signPt;
    const venusSign = chart.planetsMap.Venus.signPt;
    const marsSign = chart.planetsMap.Mars.signPt;
    const jupSign = chart.planetsMap.Jupiter.signPt;

    const sunElem = SIGN_ELEMENT[sunSign] || "Água";
    const venusElem = SIGN_ELEMENT[venusSign] || "Ar";

    const age2027 = Math.max(0, 2027 - chart.year);
    const profNum = (age2027 % 12) + 1;
    const [profTitle, profDesc] = PROFECTION_THEMES[profNum];

    const casa6Sign = chart.houseCusps[5].signPt;
    const casa7Sign = chart.houseCusps[6].signPt;
    const casa10Sign = chart.houseCusps[9].signPt;
    const casa2Sign = chart.houseCusps[1].signPt;

    const saudeBase = horaDesconhecida
      ? `Com a Lua em ${moonSign} e Marte em ${marsSign}`
      : `Com a Casa 6 (Saúde e Rotina) em ${casa6Sign} e Lua em ${moonSign}`;

    const saudeDica = (sunElem === "Água" || sunElem === "Ar")
      ? "Saturno em Áries ao longo de 2027 pede atenção à qualidade do sono, controle da ansiedade e pausas reais para não absorver sobrecargas emocionais ou mentais. No 2º semestre, Júpiter em Virgem favorece muito exames preventivos, ajuste alimentar e criação de uma rotina mais saudável."
      : "Saturno em Áries ao longo de 2027 pede ritmo sustentável: evite exigir demais do corpo de uma vez só e cuide de tensão muscular, cabeça e descanso. A partir de julho, Júpiter em Virgem ajuda a consolidar hábitos práticos de exercício e bem-estar.";

    const amorBase = horaDesconhecida
      ? `Sua Vênus em ${venusSign} (${venusElem}) mostra como você busca afeto`
      : `Com Vênus em ${venusSign} e Casa 7 (Parcerias) em ${casa7Sign}`;

    const amorDica = (venusElem === "Fogo" || venusElem === "Ar")
      ? "No 1º semestre de 2027, Júpiter em Leão favorece encontros, romance, espontaneidade e brilho nas relações. No 2º semestre (Júpiter em Virgem), o clima pede mais diálogo claro, gestos concretos de cuidado e alinhamento sobre planos do dia a dia. Saturno em Áries cobra relações mais maduras e sem jogos."
      : "O 1º semestre com Júpiter em Leão convida você a se expressar mais no amor e valorizar a própria autoestima. A partir de julho, Júpiter em Virgem traz estabilidade, conversas sinceras e construção sólida para casais ou novos vínculos com propósito real.";

    const trabBase = horaDesconhecida
      ? `Com Sol em ${sunSign} e Júpiter natal em ${jupSign}`
      : `Com Meio do Céu em ${casa10Sign} e Casa 2 (Finanças) em ${casa2Sign}`;

    const trabDica = "Em 2027, o 1º semestre (Júpiter em Leão) favorece visibilidade, projetos criativos e coragem para se posicionar. No 2º semestre (Júpiter em Virgem), o dinheiro e os resultados vêm pela organização, aperfeiçoamento técnico e atenção aos detalhes. Saturno em Áries pede disciplina para iniciar novos ciclos profissionais sem pressa.";

    const propBase = horaDesconhecida
      ? `Em 2027 você completa ${age2027} anos. Com o Nodo Norte e Plutão em Aquário e Netuno em Áries`
      : `Em 2027 você entra no ciclo anual da ${profTitle} (${age2027} anos). ${profDesc}`;

    const propDica = "O céu de 2027 (Plutão e Nodo Norte em Aquário) pede desapego de padrões antigos e mais autenticidade nas suas escolhas. Excelente ano para fortalecer sua intuição, cuidar do campo energético com regularidade e alinhar decisões práticas ao que realmente faz sentido para a sua alma.";

    let cards = [
      { area: "Saúde & Vitalidade", icone: "🌿", destaque: "Rotina, energia física e equilíbrio emocional", texto: `${saudeBase}. ${saudeDica}` },
      { area: "Amor & Relacionamentos", icone: "💞", destaque: "Afetos, parcerias e magnetismo pessoal", texto: `${amorBase}. ${amorDica}` },
      { area: "Trabalho & Prosperidade", icone: "✨", destaque: "Carreira, finanças e oportunidades", texto: `${trabBase}. ${trabDica}` },
      { area: "Propósito & Espiritualidade", icone: "🌙", destaque: horaDesconhecida ? "Transformação e Caminho Pessoal em 2027" : profTitle, texto: `${propBase.replace(/\.+$/, "")}. ${propDica}` }
    ];

    if (tipoMapa === "mini") {
      cards = [{
        area: "Tendência Geral para 2027",
        icone: "✨",
        destaque: "Visão resumida (Saúde, Amor e Trabalho)",
        texto: `Em 2027, Júpiter passa por Leão (1º semestre) e Virgem (2º semestre), enquanto Saturno segue em Áries: o ano começa pedindo coragem e expressão pessoal e amadurece com foco em organização, saúde e resultados concretos. Para ${sunSign} com Lua em ${moonSign}, será um ciclo importante para cuidar da energia e construir vínculos mais verdadeiros.`
      }];
    }

    return {
      ano: 2027,
      resumo_ceu: "Panorama astronômico de 2027: Júpiter em Leão (1º semestre) e Virgem (2º semestre), Saturno e Netuno em Áries, Urano em Gêmeos e Plutão em Aquário.",
      cards
    };
  }

  async function buildFullReport(params, chart) {
    const { texts, ervas } = await loadConfigs();
    const { formatDeg, buildMandalaSvg } = global.CiganaMandala;

    const horaDesconhecida = Boolean(params.hora_desconhecida);
    const tipoMapa = params.tipo_mapa || "completo";
    const g = genderTerms(params.genero);

    const sun = chart.planetsMap.Sun;
    const moon = chart.planetsMap.Moon;
    const asc = chart.ascendant;
    const mc = chart.mediumCoeli;

    const sunHouse = texts.house_meanings[sun.house] || {};
    const moonHouse = texts.house_meanings[moon.house] || {};

    const pillars = [
      {
        titulo: "Sol — Sua Essência",
        signo: sun.signPt,
        grau: formatDeg(sun.position),
        casa: horaDesconhecida ? "Hora desconhecida" : `Casa ${sunHouse.num} (${sunHouse.tema})`,
        texto: `${texts.sign_traits[sun.signPt]?.sol || ""} ` + (
          horaDesconhecida
            ? "Sem hora exata de nascimento, não calculamos a Casa do Sol."
            : `Como o Sol está na Casa ${sunHouse.num}, você tende a brilhar e buscar realização através de ${sunHouse.desc}.`
        )
      },
      {
        titulo: "Lua — Suas Emoções",
        signo: moon.signPt,
        grau: formatDeg(moon.position),
        casa: horaDesconhecida ? "Hora desconhecida" : `Casa ${moonHouse.num} (${moonHouse.tema})`,
        texto: `${texts.sign_traits[moon.signPt]?.lua || ""} ` + (
          horaDesconhecida
            ? "Sem hora exata de nascimento, não calculamos a Casa da Lua (e a posição lunar pode variar algumas horas ao longo do dia)."
            : `Na Casa ${moonHouse.num}, seu lado emocional se conecta fortemente com ${moonHouse.desc}.`
        )
      }
    ];

    if (!horaDesconhecida) {
      pillars.push({
        titulo: "Ascendente — Primeira Impressão",
        signo: asc.signPt,
        grau: formatDeg(asc.position),
        casa: "Início da Casa 1",
        texto: `${texts.sign_traits[asc.signPt]?.asc || ""} Para quem não conhece astrologia: o Ascendente é como o seu 'cartão de visitas' natural — o jeito espontâneo como você reage antes mesmo de pensar.`
      });
      if (tipoMapa === "completo") {
        pillars.push({
          titulo: "Meio do Céu — Carreira e Propósito",
          signo: mc.signPt,
          grau: formatDeg(mc.position),
          casa: "Início da Casa 10",
          texto: `Seu Meio do Céu em ${mc.signPt} mostra que, na vida profissional e na forma como quer ser ${g.reconhece}, você tende a buscar um caminho ${texts.sign_traits[mc.signPt]?.resumo || ""}.`
        });
      }
    }

    const herbal = evaluateHerbs(chart, ervas, horaDesconhecida, tipoMapa);
    const items = [
      { nome: "Fogo", pct: herbal.elemPcts.Fogo, cor: "#ef4444", desc: "Ação, entusiasmo, iniciativa e coragem." },
      { nome: "Terra", pct: herbal.elemPcts.Terra, cor: "#22c55e", desc: "Praticidade, estabilidade, foco e realização." },
      { nome: "Ar", pct: herbal.elemPcts.Ar, cor: "#38bdf8", desc: "Raciocínio, comunicação, ideias e sociabilidade." },
      { nome: "Água", pct: herbal.elemPcts["Água"], cor: "#6366f1", desc: "Emoção, intuição, empatia e profundidade." }
    ];
    const dominant = items.reduce((a, b) => (b.pct > a.pct ? b : a));
    const elements = {
      items,
      dominante: dominant.nome,
      texto: `Seu elemento predominante (com pesos por relevância) é ${dominant.nome} (${dominant.pct}%). Na prática, isso reforça características ligadas a: ${dominant.desc.toLowerCase()}`
    };

    const planets = tipoMapa === "completo"
      ? Object.values(chart.planetsMap).map((pt) => {
          const info = texts.planet_info[pt.name];
          const estilo = texts.sign_traits[pt.signPt]?.estilo || "de forma própria";
          const hInfo = texts.house_meanings[pt.house] || {};
          return {
            id: pt.name,
            nome: info.nome,
            papel: info.papel,
            pergunta: info.pergunta,
            signo: pt.signPt,
            grau: formatDeg(pt.position),
            casa: horaDesconhecida ? "Casa omitida (hora desconhecida)" : `Casa ${hInfo.num} — ${hInfo.tema}`,
            movimento: pt.retrograde ? "Retrógrado" : "Direto",
            texto: horaDesconhecida
              ? `Em ${pt.signPt} (${formatDeg(pt.position)}), ${info.nome} se expressa ${estilo}.`
              : `Em ${pt.signPt} (${formatDeg(pt.position)}), ${info.nome} se expressa ${estilo}. Na Casa ${hInfo.num} (${hInfo.tema}), essa energia se manifesta principalmente em assuntos ligados a ${hInfo.desc}.`
          };
        })
      : [];

    const aspects = tipoMapa === "completo"
      ? chart.aspects.slice(0, 8).map((asp) => {
          const aInfo = texts.aspect_pt[asp.aspect];
          const p1 = texts.point_name_pt[asp.p1_name] || asp.p1_name;
          const p2 = texts.point_name_pt[asp.p2_name] || asp.p2_name;
          return {
            titulo: `${p1} em ${aInfo.nome} com ${p2}`,
            natureza: aInfo.natureza,
            cor: aInfo.cor,
            orbe: `${asp.orbit.toFixed(2)}°`,
            explicacao: aInfo.explicacao
          };
        })
      : [];

    const forecast2027 = buildForecast2027(chart, horaDesconhecida, tipoMapa);

    let therapistNotes = null;
    if (tipoMapa === "completo") {
      const pts = [];
      pts.push(
        horaDesconhecida
          ? `Lua em ${moon.signPt} — acolher necessidades emocionais ligadas ao signo (hora desconhecida, casa lunar omitida).`
          : `Lua em ${moon.signPt} na Casa ${moon.houseNum} — ponto-chave emocional para acolher na escuta.`
      );
      for (const pl of planets) {
        if (pl.movimento === "Retrógrado" && ["Mercury", "Venus", "Mars", "Saturn"].includes(pl.id)) {
          pts.push(`${pl.nome} retrógrado em ${pl.signo} — trabalhar expressão interna desse tema (${pl.papel.toLowerCase()}).`);
        }
      }
      for (const asp of aspects) {
        if (asp.cor === "challenge") {
          pts.push(`Aspecto tenso: ${asp.titulo} (orbe ${asp.orbe}) — ${asp.natureza.toLowerCase()}.`);
          if (pts.length >= 4) break;
        }
      }
      const minItem = items.reduce((a, b) => (b.pct < a.pct ? b : a));
      pts.push(`Balanço de elementos: força em ${dominant.nome} (${dominant.pct}%) e menor presença de ${minItem.nome} (${minItem.pct}%).`);
      if (herbal.prescricoes.length > 0) {
        pts.push(`Foco de ervas sugerido: ${herbal.prescricoes[0].indicacao} (${herbal.prescricoes[0].ervas.join(", ")}).`);
      }
      const selected = pts.slice(0, 5);
      therapistNotes = {
        pontos: selected,
        markdown: selected.map((p) => `- ${p}`).join("\n")
      };
    }

    const meta = {
      name: params.name.trim(),
      birth_date: `${String(chart.day).padStart(2, "0")}/${String(chart.month).padStart(2, "0")}/${chart.year}`,
      birth_time: horaDesconhecida ? "Hora desconhecida (12:00)" : `${String(chart.hour).padStart(2, "0")}:${String(chart.minute).padStart(2, "0")}`,
      city: params.city.trim(),
      tz: params.tz_str,
      houses_system: chart.housesSystem
    };

    const svg = buildMandalaSvg(chart, meta, horaDesconhecida);

    const ascShare = horaDesconhecida ? "" : `\n⬆️ Ascendente em ${asc.signPt} (${formatDeg(asc.position)})`;
    const mcShare = (!horaDesconhecida && tipoMapa === "completo") ? `\n🎯 Meio do Céu em ${mc.signPt}` : "";
    const bathShare = herbal.prescricoes[0] ? `\n🌿 Banho indicado: ${herbal.prescricoes[0].indicacao}` : "";

    return {
      meta,
      svg,
      tipo_mapa: tipoMapa,
      hora_desconhecida: horaDesconhecida,
      saudacao_genero: `Leitura preparada para ${meta.name}, ${g.nascide} sob o Sol em ${sun.signPt} e Lua em ${moon.signPt}.`,
      nota_hora_desconhecida: horaDesconhecida
        ? "Observação importante: Como o horário exato de nascimento não foi informado, os cálculos foram feitos para 12:00 (meio-dia). Por esse motivo, o Ascendente, o Meio do Céu e as Casas Astrológicas foram omitidos, pois dependem da hora e minuto exatos."
        : null,
      pillars,
      elements,
      planets,
      aspects,
      previsao_2027: forecast2027,
      prescricoes_ervas: herbal.prescricoes,
      therapist_notes: therapistNotes,
      share_text: `✨ Mapa Astral Cigana Faceira — ${meta.name}\n🌞 Sol em ${sun.signPt} (${formatDeg(sun.position)})\n🌙 Lua em ${moon.signPt} (${formatDeg(moon.position)})${ascShare}${mcShare}\n🔥💧🌬️🌱 Elemento dominante: ${elements.dominante}${bathShare}`
    };
  }

  global.CiganaInterpretations = {
    buildFullReport
  };
})(window);
