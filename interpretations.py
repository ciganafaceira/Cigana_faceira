"""Motor de interpretação astrológica em linguagem simples para leigos (Cigana Faceira)."""

import json
from pathlib import Path
from typing import Any

from herbs_engine import evaluate_herbal_prescriptions
from forecasts_2027 import build_forecast_2027

TEXTS_PATH = Path(__file__).resolve().parent / "texts_pt.json"


def _load_texts() -> dict[str, Any]:
    return json.loads(TEXTS_PATH.read_text(encoding="utf-8"))


def _gender_terms(genero: str) -> dict[str, str]:
    g = (genero or "N").upper()
    if g == "F":
        return {"nascide": "nascida", "artigo": "a", "conectade": "conectada", "segure": "segura"}
    if g == "M":
        return {"nascide": "nascido", "artigo": "o", "conectade": "conectado", "segure": "seguro"}
    return {"nascide": "pessoa nascida", "artigo": "a pessoa", "conectade": "conectada", "segure": "segura"}


def _sign_pt(raw_sign: str | None, texts: dict[str, Any]) -> str:
    if not raw_sign:
        return "Desconhecido"
    return texts["sign_pt"].get(raw_sign, raw_sign)


def _format_deg(pos: float) -> str:
    deg = int(pos)
    minutes = int(round((pos - deg) * 60))
    if minutes == 60:
        deg += 1
        minutes = 0
    return f"{deg}°{minutes:02d}'"


def _interpret_planet(
    point: Any,
    meta: dict[str, str],
    texts: dict[str, Any],
    hora_desconhecida: bool,
) -> dict[str, Any]:
    sign_pt = _sign_pt(point.sign, texts)
    traits = texts["sign_traits"].get(sign_pt, {})
    deg_str = _format_deg(point.position)
    motion_pt = "Retrógrado" if getattr(point, "retrograde", False) else "Direto"
    estilo = traits.get("estilo", "de forma própria")

    if hora_desconhecida:
        casa_label = "Casa omitida (hora desconhecida)"
        texto = f"Em {sign_pt} ({deg_str}), {meta['nome']} se expressa {estilo}."
    else:
        house_raw = (point.house or "").replace("_", " ")
        house_info = texts["house_meanings"].get(
            house_raw, {"num": "-", "tema": house_raw, "desc": "área específica da vida"}
        )
        casa_label = f"Casa {house_info['num']} — {house_info['tema']}"
        texto = (
            f"Em {sign_pt} ({deg_str}), {meta['nome']} se expressa {estilo}. "
            f"Na Casa {house_info['num']} ({house_info['tema']}), essa energia se manifesta principalmente "
            f"em assuntos ligados a {house_info['desc']}."
        )

    return {
        "id": point.name,
        "nome": meta["nome"],
        "papel": meta["papel"],
        "pergunta": meta["pergunta"],
        "signo": sign_pt,
        "grau": deg_str,
        "casa": casa_label,
        "movimento": motion_pt,
        "texto": texto,
    }


def _build_elements_summary(weighted_pcts: dict[str, int]) -> dict[str, Any]:
    items = [
        {"nome": "Fogo", "pct": weighted_pcts["Fogo"], "cor": "#ef4444", "desc": "Ação, entusiasmo, iniciativa e coragem."},
        {"nome": "Terra", "pct": weighted_pcts["Terra"], "cor": "#22c55e", "desc": "Praticidade, estabilidade, foco e realização."},
        {"nome": "Ar", "pct": weighted_pcts["Ar"], "cor": "#38bdf8", "desc": "Raciocínio, comunicação, ideias e sociabilidade."},
        {"nome": "Água", "pct": weighted_pcts["Água"], "cor": "#6366f1", "desc": "Emoção, intuição, empatia e profundidade."},
    ]
    dominant = max(items, key=lambda x: x["pct"])
    return {
        "items": items,
        "dominante": dominant["nome"],
        "texto": (
            f"Seu elemento predominante (com pesos por relevância) é {dominant['nome']} ({dominant['pct']}%). "
            f"Na prática, isso reforça características ligadas a: {dominant['desc'].lower()}"
        ),
    }


def _build_aspects(
    aspects: list[Any],
    texts: dict[str, Any],
    hora_desconhecida: bool,
    limit: int = 8,
) -> list[dict[str, Any]]:
    aspect_pt = texts["aspect_pt"]
    point_name_pt = texts["point_name_pt"]

    filtered = []
    for a in aspects:
        if a.aspect not in aspect_pt:
            continue
        if hora_desconhecida and (
            a.p1_name in {"Ascendant", "Medium_Coeli"}
            or a.p2_name in {"Ascendant", "Medium_Coeli"}
        ):
            continue
        filtered.append(a)

    filtered.sort(key=lambda a: abs(a.orbit))
    result = []
    for asp in filtered[:limit]:
        info = aspect_pt[asp.aspect]
        p1 = point_name_pt.get(asp.p1_name, asp.p1_name)
        p2 = point_name_pt.get(asp.p2_name, asp.p2_name)
        result.append(
            {
                "titulo": f"{p1} em {info['nome']} com {p2}",
                "natureza": info["natureza"],
                "cor": info["cor"],
                "orbe": f"{abs(asp.orbit):.2f}°",
                "explicacao": info["explicacao"],
            }
        )
    return result


def _build_therapist_notes(
    subject: Any,
    planets: list[dict[str, Any]],
    aspects: list[dict[str, Any]],
    elements: dict[str, Any],
    prescriptions: list[dict[str, Any]],
    texts: dict[str, Any],
    hora_desconhecida: bool,
) -> dict[str, Any]:
    """Gera a 'Cola da Terapeuta' com 3 a 5 pontos críticos do mapa para atendimento."""
    points: list[str] = []

    moon_sign = _sign_pt(subject.moon.sign, texts)
    if hora_desconhecida:
        points.append(f"Lua em {moon_sign} — acolher necessidades emocionais ligadas ao signo (hora desconhecida, casa lunar omitida).")
    else:
        moon_house = (subject.moon.house or "").replace("_", " ")
        m_num = texts["house_meanings"].get(moon_house, {}).get("num", "-")
        points.append(f"Lua em {moon_sign} na Casa {m_num} — ponto-chave emocional para acolher na escuta.")

    for pl in planets:
        if pl["movimento"] == "Retrógrado" and pl["id"] in {"Mercury", "Venus", "Mars", "Saturn"}:
            points.append(f"{pl['nome']} retrógrado em {pl['signo']} — trabalhar expressão interna desse tema ({pl['papel'].lower()}).")

    for asp in aspects:
        if asp["cor"] == "challenge":
            points.append(f"Aspecto tenso: {asp['titulo']} (orbe {asp['orbe']}) — {asp['natureza'].lower()}.")
            if len(points) >= 4:
                break

    if not hora_desconhecida:
        for pl in planets:
            if "Casa 12" in pl["casa"] or "Casa 8" in pl["casa"]:
                if pl["id"] in {"Sun", "Moon", "Venus", "Mars"}:
                    points.append(f"{pl['nome']} na {pl['casa'].split(' — ')[0]} — tema profundo/inconsciente que pede cuidado energético.")
                    break

    dom_item = max(elements["items"], key=lambda x: x["pct"])
    min_item = min(elements["items"], key=lambda x: x["pct"])
    points.append(f"Balanço de elementos: excesso/força em {dom_item['nome']} ({dom_item['pct']}%) e menor presença de {min_item['nome']} ({min_item['pct']}%).")

    if prescriptions:
        points.append(f"Foco de ervas sugerido: {prescriptions[0]['indicacao']} ({', '.join(prescriptions[0]['ervas'])}).")

    selected = points[:5]
    markdown = "\n".join(f"- {p}" for p in selected)
    return {
        "pontos": selected,
        "markdown": markdown,
    }


def build_interpretation(
    subject: Any,
    chart_data: Any,
    *,
    hora_desconhecida: bool = False,
    genero: str = "N",
    tipo_mapa: str = "completo",
) -> dict[str, Any]:
    """Gera interpretação completa e acessível para leigos a partir do mapa calculado."""
    texts = _load_texts()
    g = _gender_terms(genero)

    sun_sign = _sign_pt(subject.sun.sign, texts)
    moon_sign = _sign_pt(subject.moon.sign, texts)
    asc_sign = _sign_pt(subject.ascendant.sign, texts)
    mc_sign = _sign_pt(subject.medium_coeli.sign, texts)

    sun_house = texts["house_meanings"].get((subject.sun.house or "").replace("_", " "), {})
    moon_house = texts["house_meanings"].get((subject.moon.house or "").replace("_", " "), {})

    sol_casa_txt = (
        "Sem hora exata de nascimento, não calculamos a Casa do Sol."
        if hora_desconhecida
        else (
            f"Como o Sol está na Casa {sun_house.get('num', '-')}, você tende a brilhar e buscar realização "
            f"através de {sun_house.get('desc', 'sua trajetória pessoal')}."
        )
    )
    lua_casa_txt = (
        "Sem hora exata de nascimento, não calculamos a Casa da Lua (e a posição lunar pode variar algumas horas ao longo do dia)."
        if hora_desconhecida
        else (
            f"Na Casa {moon_house.get('num', '-')}, seu lado emocional se conecta fortemente com "
            f"{moon_house.get('desc', 'sua vida íntima')}."
        )
    )

    pillars = [
        {
            "titulo": "Sol — Sua Essência",
            "signo": sun_sign,
            "grau": _format_deg(subject.sun.position),
            "casa": "Hora desconhecida" if hora_desconhecida else f"Casa {sun_house.get('num', '-')} ({sun_house.get('tema', '')})",
            "texto": f"{texts['sign_traits'].get(sun_sign, {}).get('sol', '')} {sol_casa_txt}",
        },
        {
            "titulo": "Lua — Suas Emoções",
            "signo": moon_sign,
            "grau": _format_deg(subject.moon.position),
            "casa": "Hora desconhecida" if hora_desconhecida else f"Casa {moon_house.get('num', '-')} ({moon_house.get('tema', '')})",
            "texto": f"{texts['sign_traits'].get(moon_sign, {}).get('lua', '')} {lua_casa_txt}",
        },
    ]

    if not hora_desconhecida:
        pillars.append(
            {
                "titulo": "Ascendente — Primeira Impressão",
                "signo": asc_sign,
                "grau": _format_deg(subject.ascendant.position),
                "casa": "Início da Casa 1",
                "texto": (
                    f"{texts['sign_traits'].get(asc_sign, {}).get('asc', '')} "
                    "Para quem não conhece astrologia: o Ascendente é como o seu 'cartão de visitas' natural — "
                    "o jeito espontâneo como você reage antes mesmo de pensar."
                ),
            }
        )
        if tipo_mapa == "completo":
            pillars.append(
                {
                    "titulo": "Meio do Céu — Carreira e Propósito",
                    "signo": mc_sign,
                    "grau": _format_deg(subject.medium_coeli.position),
                    "casa": "Início da Casa 10",
                    "texto": (
                        f"Seu Meio do Céu em {mc_sign} mostra que, na vida profissional e na forma como quer ser "
                        f"reconhecido(a), você tende a buscar um caminho {texts['sign_traits'].get(mc_sign, {}).get('resumo', '')}."
                    ),
                }
            )

    herbal = evaluate_herbal_prescriptions(
        subject,
        chart_data,
        hora_desconhecida=hora_desconhecida,
        tipo_mapa=tipo_mapa,
    )
    forecast_2027 = build_forecast_2027(
        subject,
        hora_desconhecida=hora_desconhecida,
        tipo_mapa=tipo_mapa,
    )
    elements = _build_elements_summary(herbal["elementos_ponderados"])

    planet_attrs = [
        ("sun", "Sun"), ("moon", "Moon"), ("mercury", "Mercury"),
        ("venus", "Venus"), ("mars", "Mars"), ("jupiter", "Jupiter"),
        ("saturn", "Saturn"), ("uranus", "Uranus"), ("neptune", "Neptune"), ("pluto", "Pluto"),
    ]
    planets = (
        [
            _interpret_planet(getattr(subject, attr), texts["planet_info"][key], texts, hora_desconhecida)
            for attr, key in planet_attrs
            if getattr(subject, attr, None) is not None
        ]
        if tipo_mapa == "completo"
        else []
    )

    aspects = (
        _build_aspects(chart_data.aspects, texts, hora_desconhecida)
        if tipo_mapa == "completo"
        else []
    )

    therapist_notes = (
        _build_therapist_notes(
            subject,
            planets,
            aspects,
            elements,
            herbal["prescricoes"],
            texts,
            hora_desconhecida,
        )
        if tipo_mapa == "completo"
        else None
    )

    nota_hora = (
        "Observação importante: Como o horário exato de nascimento não foi informado, os cálculos foram feitos para 12:00 (meio-dia). "
        "Por esse motivo, o Ascendente, o Meio do Céu e as Casas Astrológicas foram omitidos, pois dependem da hora e minuto exatos."
        if hora_desconhecida
        else None
    )

    saudacao_genero = f"Leitura preparada para {subject.name}, {g['nascide']} sob o Sol em {sun_sign} e Lua em {moon_sign}."

    asc_share = f"\n⬆️ Ascendente em {asc_sign} ({_format_deg(subject.ascendant.position)})" if not hora_desconhecida else ""
    mc_share = f"\n🎯 Meio do Céu em {mc_sign}" if (not hora_desconhecida and tipo_mapa == "completo") else ""
    bath_share = f"\n🌿 Banho indicado: {herbal['prescricoes'][0]['indicacao']}" if herbal["prescricoes"] else ""

    share_text = (
        f"✨ Mapa Astral Cigana Faceira — {subject.name}\n"
        f"🌞 Sol em {sun_sign} ({_format_deg(subject.sun.position)})\n"
        f"🌙 Lua em {moon_sign} ({_format_deg(subject.moon.position)})"
        f"{asc_share}{mc_share}"
        f"\n🔥💧🌬️🌱 Elemento dominante: {elements['dominante']}"
        f"{bath_share}"
    )

    return {
        "tipo_mapa": tipo_mapa,
        "hora_desconhecida": hora_desconhecida,
        "genero": genero,
        "saudacao_genero": saudacao_genero,
        "nota_hora_desconhecida": nota_hora,
        "pillars": pillars,
        "planets": planets,
        "elements": elements,
        "aspects": aspects,
        "prescricoes_ervas": herbal["prescricoes"],
        "previsao_2027": forecast_2027,
        "therapist_notes": therapist_notes,
        "share_text": share_text,
    }


def translate_svg_to_pt(svg: str) -> str:
    """Traduz os rótulos em inglês da mandala SVG gerada pelo Kerykeion para português."""
    replacements = [
        ("Location:", "Local:"),
        ("Elements:", "Elementos:"),
        ("Qualities:", "Qualidades:"),
        (">Fire ", ">Fogo "),
        (">Earth ", ">Terra "),
        (">Air ", ">Ar "),
        (">Water ", ">Água "),
        (">Fixed ", ">Fixo "),
        (">Mutable ", ">Mutável "),
        (">Cusp ", ">Casa "),
        ("Zodiac: Tropical", "Zodíaco: Tropical"),
        ("Zodiac: Sidereal", "Zodíaco: Sideral"),
        ("Domification:", "Casas:"),
        ("Perspective: Apparent Geocentric", "Perspectiva: Geocêntrica"),
        ("Diurnality: Diurnal", "Período: Diurno"),
        ("Diurnality: Nocturnal", "Período: Noturno"),
        ("Day of Week: Monday", "Dia: Segunda-feira"),
        ("Day of Week: Tuesday", "Dia: Terça-feira"),
        ("Day of Week: Wednesday", "Dia: Quarta-feira"),
        ("Day of Week: Thursday", "Dia: Quinta-feira"),
        ("Day of Week: Friday", "Dia: Sexta-feira"),
        ("Day of Week: Saturday", "Dia: Sábado"),
        ("Day of Week: Sunday", "Dia: Domingo"),
        ("Lunar phase: New Moon", "Fase lunar: Lua Nova"),
        ("Lunar phase: Waxing Crescent", "Fase lunar: Crescente"),
        ("Lunar phase: First Quarter", "Fase lunar: Quarto Crescente"),
        ("Lunar phase: Waxing Gibbous", "Fase lunar: Gibosa Crescente"),
        ("Lunar phase: Full Moon", "Fase lunar: Lua Cheia"),
        ("Lunar phase: Waning Gibbous", "Fase lunar: Gibosa Minguante"),
        ("Lunar phase: Last Quarter", "Fase lunar: Quarto Minguante"),
        ("Lunar phase: Third Quarter", "Fase lunar: Quarto Minguante"),
        ("Lunar phase: Waning Crescent", "Fase lunar: Minguante"),
        ('" North<', '" Norte<'),
        ('" South<', '" Sul<'),
        ('" East<', '" Leste<'),
        ('" West<', '" Oeste<'),
        (">Sun<", ">Sol<"),
        (">Moon<", ">Lua<"),
        (">Mercury<", ">Mercúrio<"),
        (">Venus<", ">Vênus<"),
        (">Mars<", ">Marte<"),
        (">Jupiter<", ">Júpiter<"),
        (">Saturn<", ">Saturno<"),
        (">Uranus<", ">Urano<"),
        (">Neptune<", ">Netuno<"),
        (">Pluto<", ">Plutão<"),
        (">Chiron<", ">Quíron<"),
        (">N. Node (T)<", ">Nodo N.<"),
        (">S. Node (T)<", ">Nodo S.<"),
        (">N. Node (M)<", ">Nodo N.<"),
        (">S. Node (M)<", ">Nodo S.<"),
        (">Mc<", ">MC<"),
    ]
    for old, new in replacements:
        svg = svg.replace(old, new)
    return svg
