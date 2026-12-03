/**
 * Gerador vetorial da Mandala Astrológica em SVG (100% em português).
 */
(function (global) {
  const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
  const SIGN_ELEM_COLORS = [
    "#d97757", "#4a6b5d", "#5b86a6", "#64699c",
    "#d97757", "#4a6b5d", "#5b86a6", "#64699c",
    "#d97757", "#4a6b5d", "#5b86a6", "#64699c"
  ];

  const PLANET_GLYPHS = {
    Sun: "☉",
    Moon: "☽",
    Mercury: "☿",
    Venus: "♀",
    Mars: "♂",
    Jupiter: "♃",
    Saturn: "♄",
    Uranus: "♅",
    Neptune: "♆",
    Pluto: "♇",
    Ascendant: "Asc",
    Medium_Coeli: "MC"
  };

  const PLANET_PT = {
    Sun: "Sol",
    Moon: "Lua",
    Mercury: "Mercúrio",
    Venus: "Vênus",
    Mars: "Marte",
    Jupiter: "Júpiter",
    Saturn: "Saturno",
    Uranus: "Urano",
    Neptune: "Netuno",
    Pluto: "Plutão"
  };

  const ASPECT_COLORS = {
    conjunction: "#b48a44",
    trine: "#3f7d58",
    sextile: "#587b9c",
    square: "#c26a3d",
    opposition: "#b91c1c"
  };

  function polar(cx, cy, r, angleDeg) {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy - r * Math.sin(rad)
    };
  }

  function formatDeg(pos) {
    let d = Math.floor(pos);
    let m = Math.round((pos - d) * 60);
    if (m === 60) { d += 1; m = 0; }
    return `${d}°${String(m).padStart(2, "0")}'`;
  }

  function buildMandalaSvg(chart, meta, horaDesconhecida) {
    const W = 860;
    const H = 560;
    const cx = 285;
    const cy = 285;

    const rOuter = 242;
    const rSignInner = 202;
    const rHouseInner = 112;
    const rPlanet = 158;
    const rAspect = 108;

    // Orientação padrão astrológica: Ascendente à esquerda (180° no círculo SVG)
    const refAngle = horaDesconhecida ? 0 : chart.ascendant.absPos;
    const toSvgAngle = (absLon) => (180 + (absLon - refAngle));

    let out = [];
    out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="font-family: 'Nunito', sans-serif; background:#ffffff;">`);

    // Fundo suave do círculo
    out.push(`<circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="#fcfaf6" stroke="#b48a44" stroke-width="2" />`);
    out.push(`<circle cx="${cx}" cy="${cy}" r="${rSignInner}" fill="#ffffff" stroke="#d9cbb5" stroke-width="1.5" />`);
    out.push(`<circle cx="${cx}" cy="${cy}" r="${rHouseInner}" fill="#fbf8f3" stroke="#d9cbb5" stroke-width="1.2" />`);

    // Setores dos 12 signos
    for (let i = 0; i < 12; i++) {
      const a1 = toSvgAngle(i * 30);
      const a2 = toSvgAngle((i + 1) * 30);
      const p1o = polar(cx, cy, rOuter, a1);
      const p1i = polar(cx, cy, rSignInner, a1);
      const p2o = polar(cx, cy, rOuter, a2);
      const p2i = polar(cx, cy, rSignInner, a2);
      const color = SIGN_ELEM_COLORS[i];

      out.push(
        `<path d="M ${p1i.x.toFixed(1)} ${p1i.y.toFixed(1)} L ${p1o.x.toFixed(1)} ${p1o.y.toFixed(1)} ` +
        `A ${rOuter} ${rOuter} 0 0 0 ${p2o.x.toFixed(1)} ${p2o.y.toFixed(1)} ` +
        `L ${p2i.x.toFixed(1)} ${p2i.y.toFixed(1)} ` +
        `A ${rSignInner} ${rSignInner} 0 0 1 ${p1i.x.toFixed(1)} ${p1i.y.toFixed(1)} Z" ` +
        `fill="${color}" fill-opacity="0.12" stroke="#d9cbb5" stroke-width="1" />`
      );

      const mid = polar(cx, cy, (rOuter + rSignInner) / 2, a1 + 15);
      out.push(
        `<text x="${mid.x.toFixed(1)}" y="${mid.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" ` +
        `font-size="18" fill="${color}" font-weight="700">${SIGN_GLYPHS[i]}</text>`
      );
    }

    // Linhas das 12 Casas (omitidas visualmente se hora desconhecida)
    if (!horaDesconhecida) {
      for (let i = 0; i < 12; i++) {
        const cuspDeg = chart.houseCusps[i].absPos;
        const nextDeg = chart.houseCusps[(i + 1) % 12].absPos;
        let span = nextDeg - cuspDeg;
        if (span < 0) span += 360;
        const a = toSvgAngle(cuspDeg);
        const pIn = polar(cx, cy, rHouseInner, a);
        const pOut = polar(cx, cy, rSignInner, a);
        const isAxis = i === 0 || i === 3 || i === 6 || i === 9;
        out.push(
          `<line x1="${pIn.x.toFixed(1)}" y1="${pIn.y.toFixed(1)}" x2="${pOut.x.toFixed(1)}" y2="${pOut.y.toFixed(1)}" ` +
          `stroke="${isAxis ? "#4a6b5d" : "#d4c7b4"}" stroke-width="${isAxis ? "2" : "1"}" />`
        );

        const numPos = polar(cx, cy, rHouseInner + 14, toSvgAngle(cuspDeg + span / 2));
        out.push(
          `<text x="${numPos.x.toFixed(1)}" y="${numPos.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" ` +
          `font-size="10" fill="#786963" font-weight="700">${i + 1}</text>`
        );
      }

      // Marcadores Asc e MC
      const ascPos = polar(cx, cy, rOuter + 14, toSvgAngle(chart.ascendant.absPos));
      out.push(`<text class="ascendant" x="${ascPos.x.toFixed(1)}" y="${ascPos.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="#4a6b5d">Asc</text>`);
      const mcPos = polar(cx, cy, rOuter + 14, toSvgAngle(chart.mediumCoeli.absPos));
      out.push(`<text class="medium_coeli" x="${mcPos.x.toFixed(1)}" y="${mcPos.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="11" font-weight="700" fill="#4a6b5d">MC</text>`);
    }

    // Linhas de aspectos no centro
    for (const asp of chart.aspects) {
      const p1 = chart.planetsMap[asp.p1_name];
      const p2 = chart.planetsMap[asp.p2_name];
      if (!p1 || !p2) continue;
      const c1 = polar(cx, cy, rAspect, toSvgAngle(p1.absPos));
      const c2 = polar(cx, cy, rAspect, toSvgAngle(p2.absPos));
      const col = ASPECT_COLORS[asp.aspect] || "#94a3b8";
      out.push(
        `<line x1="${c1.x.toFixed(1)}" y1="${c1.y.toFixed(1)}" x2="${c2.x.toFixed(1)}" y2="${c2.y.toFixed(1)}" ` +
        `stroke="${col}" stroke-width="1.2" stroke-opacity="0.72" />`
      );
    }

    // Planetas na roda (com pequeno afastamento se estiverem muito próximos)
    const placed = Object.values(chart.planetsMap).sort((a, b) => a.absPos - b.absPos);
    const adjustedAngles = [];
    for (let i = 0; i < placed.length; i++) {
      let ang = toSvgAngle(placed[i].absPos);
      if (i > 0 && Math.abs(ang - adjustedAngles[i - 1]) < 9) {
        ang = adjustedAngles[i - 1] + 9;
      }
      adjustedAngles.push(ang);
      const pt = placed[i];
      const pos = polar(cx, cy, rPlanet, ang);
      const tickIn = polar(cx, cy, rSignInner - 6, toSvgAngle(pt.absPos));
      const tickOut = polar(cx, cy, rSignInner, toSvgAngle(pt.absPos));
      out.push(`<line x1="${tickIn.x.toFixed(1)}" y1="${tickIn.y.toFixed(1)}" x2="${tickOut.x.toFixed(1)}" y2="${tickOut.y.toFixed(1)}" stroke="#4a6b5d" stroke-width="1.3" />`);
      out.push(
        `<g class="${pt.name.toLowerCase()}" style="cursor:pointer;">` +
        `<circle cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" r="12" fill="#ffffff" stroke="#b48a44" stroke-width="1.2" />` +
        `<text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="middle" dominant-baseline="central" font-size="13" fill="#3a2e2c" font-weight="700">${PLANET_GLYPHS[pt.name]}</text>` +
        `</g>`
      );
    }

    // Painel lateral em português
    const tx = 565;
    out.push(`<text x="${tx}" y="38" font-size="16" font-weight="700" fill="#4a6b5d">${meta.name} — Mapa Natal</text>`);
    out.push(`<text x="${tx}" y="58" font-size="11" fill="#786963">${meta.birth_date} • ${meta.birth_time} • ${meta.city}</text>`);
    out.push(`<line x1="${tx}" y1="68" x2="${W - 20}" y2="68" stroke="#e6dac6" stroke-width="1" />`);

    out.push(`<text x="${tx}" y="88" font-size="12" font-weight="700" fill="#8f6a2b">Posições dos Planetas</text>`);
    let y = 108;
    for (const pt of Object.values(chart.planetsMap)) {
      const retroTag = pt.retrograde ? " (R)" : "";
      const houseTag = horaDesconhecida ? "" : ` • Casa ${pt.houseNum}`;
      out.push(
        `<g class="${pt.name.toLowerCase()}">` +
        `<text x="${tx}" y="${y}" font-size="11" font-weight="700" fill="#3a2e2c">${PLANET_PT[pt.name]}</text>` +
        `<text x="${tx + 72}" y="${y}" font-size="11" fill="#5c4b46">${pt.signPt} ${formatDeg(pt.position)}${retroTag}${houseTag}</text>` +
        `</g>`
      );
      y += 20;
    }

    if (!horaDesconhecida) {
      y += 10;
      out.push(`<text x="${tx}" y="${y}" font-size="12" font-weight="700" fill="#8f6a2b">Eixos Principais</text>`);
      y += 20;
      out.push(`<text class="ascendant" x="${tx}" y="${y}" font-size="11" fill="#3a2e2c"><tspan font-weight="700">Ascendente:</tspan> ${chart.ascendant.signPt} ${formatDeg(chart.ascendant.position)}</text>`);
      y += 18;
      out.push(`<text class="medium_coeli" x="${tx}" y="${y}" font-size="11" fill="#3a2e2c"><tspan font-weight="700">Meio do Céu:</tspan> ${chart.mediumCoeli.signPt} ${formatDeg(chart.mediumCoeli.position)}</text>`);
      y += 24;
      out.push(`<text x="${tx}" y="${y}" font-size="11" fill="#786963">Sistema de Casas: ${chart.housesSystem}</text>`);
    } else {
      y += 14;
      out.push(`<text x="${tx}" y="${y}" font-size="11" fill="#8f6a2b">Hora desconhecida: Ascendente e Casas omitidos.</text>`);
    }

    out.push(`<text x="${tx}" y="528" font-size="10" fill="#8f6a2b" font-weight="700">Cigana Faceira — Thayná Lino • Terapia Holística</text>`);
    out.push(`</svg>`);
    return out.join("");
  }

  global.CiganaMandala = {
    buildMandalaSvg,
    formatDeg
  };
})(window);
