/**
 * Motor astronômico 100% client-side usando astronomy-engine + Intl IANA tzdata.
 */
(function (global) {
  const SIGNS = [
    "Áries", "Touro", "Gêmeos", "Câncer", "Leão", "Virgem",
    "Libra", "Escorpião", "Sagitário", "Capricórnio", "Aquário", "Peixes"
  ];

  const SIGN_EN = [
    "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
    "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"
  ];

  const HOUSE_EN_NAMES = [
    "First House", "Second House", "Third House", "Fourth House",
    "Fifth House", "Sixth House", "Seventh House", "Eighth House",
    "Ninth House", "Tenth House", "Eleventh House", "Twelfth House"
  ];

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  function norm360(deg) {
    let d = deg % 360;
    if (d < 0) d += 360;
    return d;
  }

  /**
   * Converte data/hora local de uma timezone IANA histórica para Date UTC.
   */
  function localToUtcDate(year, month, day, hour, minute, tzStr) {
    const targetUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
    let guess = new Date(targetUtc);

    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: tzStr || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });

    for (let i = 0; i < 3; i++) {
      const parts = {};
      for (const p of fmt.formatToParts(guess)) {
        if (p.type !== "literal") parts[p.type] = parseInt(p.value, 10);
      }
      const h = parts.hour === 24 ? 0 : parts.hour;
      const shownUtc = Date.UTC(parts.year, parts.month - 1, parts.day, h, parts.minute, parts.second || 0);
      const diff = targetUtc - shownUtc;
      if (diff === 0) break;
      guess = new Date(guess.getTime() + diff);
    }
    return guess;
  }

  function getLongitude(bodyName, date) {
    if (bodyName === "Sun") {
      return norm360(Astronomy.SunPosition(date).elon);
    }
    if (bodyName === "Moon") {
      return norm360(Astronomy.EclipticGeoMoon(date).lon);
    }
    const vec = Astronomy.GeoVector(Astronomy.Body[bodyName], date, true);
    return norm360(Astronomy.Ecliptic(vec).elon);
  }

  function isRetrograde(bodyName, date) {
    if (bodyName === "Sun" || bodyName === "Moon") return false;
    const d2 = new Date(date.getTime() + 3600 * 1000);
    const l1 = getLongitude(bodyName, date);
    const l2 = getLongitude(bodyName, d2);
    let diff = l2 - l1;
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    return diff < 0;
  }

  function calcObliquityDeg(date) {
    const jd = date.getTime() / 86400000 + 2440587.5;
    const t = (jd - 2451545.0) / 36525.0;
    return 23.4392911 - 0.013004167 * t;
  }

  function calcAscAndMC(date, latDeg, lngDeg) {
    const gmstHours = Astronomy.SiderealTime(date);
    const ramcDeg = norm360(gmstHours * 15 + lngDeg);
    const ramc = ramcDeg * DEG2RAD;
    const eps = calcObliquityDeg(date) * DEG2RAD;
    const lat = latDeg * DEG2RAD;

    const mcRad = Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps));
    const mc = norm360(mcRad * RAD2DEG);

    const ascRad = Math.atan2(
      Math.cos(ramc),
      -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat) * Math.sin(eps))
    );
    const asc = norm360(ascRad * RAD2DEG);

    return { ramcDeg, epsDeg: eps * RAD2DEG, asc, mc };
  }

  function placidusCusp(ramcDeg, epsDeg, latDeg, factor, isAboveHorizon) {
    const eps = epsDeg * DEG2RAD;
    const lat = latDeg * DEG2RAD;
    let ra = norm360(ramcDeg + (isAboveHorizon ? factor * 90 : factor * 90 + 180));

    for (let i = 0; i < 20; i++) {
      const raRad = ra * DEG2RAD;
      const decl = Math.asin(Math.sin(eps) * Math.sin(Math.atan2(Math.sin(raRad), Math.cos(raRad) * Math.cos(eps))));
      const adArg = Math.max(-0.9999, Math.min(0.9999, Math.tan(decl) * Math.tan(lat)));
      const ad = Math.asin(adArg) * RAD2DEG;
      const newRa = isAboveHorizon
        ? norm360(ramcDeg + factor * (90 + ad))
        : norm360(ramcDeg + 180 - factor * (90 - ad));
      if (Math.abs(newRa - ra) < 1e-5) {
        ra = newRa;
        break;
      }
      ra = newRa;
    }

    const r = ra * DEG2RAD;
    const lon = Math.atan2(Math.sin(r), Math.cos(r) * Math.cos(eps)) * RAD2DEG;
    return norm360(lon);
  }

  function calcHouses(date, latDeg, lngDeg) {
    const { ramcDeg, epsDeg, asc, mc } = calcAscAndMC(date, latDeg, lngDeg);
    if (Math.abs(latDeg) > 66.0) {
      const firstSignStart = Math.floor(asc / 30) * 30;
      const cusps = [];
      for (let i = 0; i < 12; i++) {
        cusps.push(norm360(firstSignStart + i * 30));
      }
      return { system: "Whole Sign (latitude extrema)", cusps, asc, mc };
    }

    const h1 = asc;
    const h10 = mc;
    const h11 = placidusCusp(ramcDeg, epsDeg, latDeg, 1 / 3, true);
    const h12 = placidusCusp(ramcDeg, epsDeg, latDeg, 2 / 3, true);
    const h2 = placidusCusp(ramcDeg, epsDeg, latDeg, 2 / 3, false);
    const h3 = placidusCusp(ramcDeg, epsDeg, latDeg, 1 / 3, false);

    const cusps = [
      h1, h2, h3,
      norm360(h10 + 180),
      norm360(h11 + 180),
      norm360(h12 + 180),
      norm360(h1 + 180),
      norm360(h2 + 180),
      norm360(h3 + 180),
      h10, h11, h12
    ];
    return { system: "Placidus", cusps, asc, mc };
  }

  function findHouseIndex(lon, cusps) {
    for (let i = 0; i < 12; i++) {
      const start = cusps[i];
      const end = cusps[(i + 1) % 12];
      if (start < end) {
        if (lon >= start && lon < end) return i;
      } else {
        if (lon >= start || lon < end) return i;
      }
    }
    return 0;
  }

  function makePoint(name, absPos, retrograde, cusps) {
    const signIdx = Math.floor(absPos / 30) % 12;
    const posInSign = absPos % 30;
    const hIdx = findHouseIndex(absPos, cusps);
    return {
      name,
      absPos,
      sign: SIGN_EN[signIdx],
      signPt: SIGNS[signIdx],
      position: posInSign,
      retrograde,
      house: HOUSE_EN_NAMES[hIdx],
      houseNum: hIdx + 1
    };
  }

  function computeAspects(points) {
    const defs = [
      { type: "conjunction", angle: 0, maxOrb: 6.0 },
      { type: "opposition", angle: 180, maxOrb: 6.0 },
      { type: "trine", angle: 120, maxOrb: 6.0 },
      { type: "square", angle: 90, maxOrb: 6.0 },
      { type: "sextile", angle: 60, maxOrb: 5.0 }
    ];
    const results = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const p1 = points[i];
        const p2 = points[j];
        let diff = Math.abs(p1.absPos - p2.absPos);
        if (diff > 180) diff = 360 - diff;
        for (const def of defs) {
          const orb = Math.abs(diff - def.angle);
          if (orb <= def.maxOrb) {
            results.push({
              p1_name: p1.name,
              p2_name: p2.name,
              aspect: def.type,
              angle: def.angle,
              orbit: orb
            });
            break;
          }
        }
      }
    }
    results.sort((a, b) => a.orbit - b.orbit);
    return results;
  }

  function calculateChart(params) {
    const [year, month, day] = params.birth_date.split("-").map(Number);
    const timeStr = params.hora_desconhecida ? "12:00" : (params.birth_time || "12:00");
    const [hour, minute] = timeStr.split(":").map(Number);

    const utcDate = localToUtcDate(year, month, day, hour, minute, params.tz_str);
    const houses = calcHouses(utcDate, params.lat, params.lng);

    const planetNames = [
      "Sun", "Moon", "Mercury", "Venus", "Mars",
      "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"
    ];

    const planetsMap = {};
    const allPoints = [];

    for (const pName of planetNames) {
      const lon = getLongitude(pName, utcDate);
      const retro = isRetrograde(pName, utcDate);
      const pt = makePoint(pName, lon, retro, houses.cusps);
      planetsMap[pName] = pt;
      allPoints.push(pt);
    }

    const ascPt = makePoint("Ascendant", houses.asc, false, houses.cusps);
    const mcPt = makePoint("Medium_Coeli", houses.mc, false, houses.cusps);
    if (!params.hora_desconhecida) {
      allPoints.push(ascPt, mcPt);
    }

    const aspects = computeAspects(allPoints);

    const houseCusps = houses.cusps.map((deg, idx) => {
      const sIdx = Math.floor(deg / 30) % 12;
      return {
        num: idx + 1,
        absPos: deg,
        sign: SIGN_EN[sIdx],
        signPt: SIGNS[sIdx],
        position: deg % 30
      };
    });

    return {
      year, month, day, hour, minute,
      utcIso: utcDate.toISOString(),
      housesSystem: houses.system,
      planetsMap,
      ascendant: ascPt,
      mediumCoeli: mcPt,
      houseCusps,
      aspects
    };
  }

  global.CiganaAstrology = {
    calculateChart,
    SIGNS,
    SIGN_EN
  };
})(window);
