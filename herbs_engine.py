"""Motor de recomendação holística (banhos de ervas) desacoplado via config_ervas.json."""

import json
from pathlib import Path
from typing import Any

CONFIG_PATH = Path(__file__).resolve().parent / "config_ervas.json"

SIGN_ELEMENT: dict[str, str] = {
    "Ari": "Fogo", "Aries": "Fogo", "Leo": "Fogo", "Sag": "Fogo", "Sagittarius": "Fogo",
    "Tau": "Terra", "Taurus": "Terra", "Vir": "Terra", "Virgo": "Terra", "Cap": "Terra", "Capricorn": "Terra",
    "Gem": "Ar", "Gemini": "Ar", "Lib": "Ar", "Libra": "Ar", "Aqu": "Ar", "Aquarius": "Ar",
    "Can": "Água", "Cancer": "Água", "Sco": "Água", "Scorpio": "Água", "Pis": "Água", "Pisces": "Água",
}

TENSE_ASPECTS = {"square", "opposition"}
HARD_ASPECTS = {"square", "opposition", "conjunction"}


def _load_config() -> dict[str, Any]:
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def compute_weighted_elements(subject: Any, hora_desconhecida: bool = False) -> dict[str, int]:
    """Calcula percentuais ponderados dos elementos com base nos pesos do config_ervas.json."""
    config = _load_config()
    weights: dict[str, int] = config["pesos_elementos"]

    attr_map = {
        "Sun": "sun",
        "Moon": "moon",
        "Ascendant": "ascendant",
        "Mercury": "mercury",
        "Venus": "venus",
        "Mars": "mars",
        "Jupiter": "jupiter",
        "Saturn": "saturn",
        "Uranus": "uranus",
        "Neptune": "neptune",
        "Pluto": "pluto",
    }

    totals = {"Fogo": 0, "Terra": 0, "Ar": 0, "Água": 0}
    for key, attr in attr_map.items():
        if hora_desconhecida and key == "Ascendant":
            continue
        point = getattr(subject, attr, None)
        if point is None or not getattr(point, "sign", None):
            continue
        elem = SIGN_ELEMENT.get(point.sign)
        if elem:
            totals[elem] += weights.get(key, 1)

    grand_total = sum(totals.values()) or 1
    return {elem: round((val / grand_total) * 100) for elem, val in totals.items()}


def _has_aspect(aspects: list[Any], p_a: str, targets: set[str], allowed_types: set[str]) -> bool:
    for asp in aspects:
        if asp.aspect not in allowed_types:
            continue
        pair = {asp.p1_name, asp.p2_name}
        if p_a in pair and any(t in pair for t in targets if t != p_a):
            return True
    return False


def evaluate_herbal_prescriptions(
    subject: Any,
    chart_data: Any,
    hora_desconhecida: bool = False,
    tipo_mapa: str = "completo",
) -> dict[str, Any]:
    """Avalia os gatilhos do mapa e retorna prescrições energéticas de banhos de ervas."""
    config = _load_config()
    elem_pcts = compute_weighted_elements(subject, hora_desconhecida=hora_desconhecida)

    aspects = [
        a for a in chart_data.aspects
        if not (hora_desconhecida and (a.p1_name == "Ascendant" or a.p2_name == "Ascendant" or a.p1_name == "Medium_Coeli" or a.p2_name == "Medium_Coeli"))
    ]

    saturn_targets = {"Sun"} if hora_desconhecida else {"Sun", "Ascendant"}

    has_house7_challenge = False
    if not hora_desconhecida:
        for attr in ("venus", "mars", "saturn", "pluto", "uranus", "neptune", "moon"):
            pt = getattr(subject, attr, None)
            if pt and (pt.house or "").replace("_", " ") == "Seventh House":
                if attr in ("saturn", "pluto") or _has_aspect(aspects, pt.name, {a.p1_name for a in aspects} | {a.p2_name for a in aspects}, TENSE_ASPECTS):
                    has_house7_challenge = True
                    break

    triggers_matched = {
        "excesso_fogo_marte": elem_pcts["Fogo"] >= 40 or _has_aspect(aspects, "Mars", {"Sun", "Moon"}, HARD_ASPECTS),
        "falta_fogo_saturno": elem_pcts["Fogo"] <= 10 or _has_aspect(aspects, "Saturn", saturn_targets, HARD_ASPECTS),
        "excesso_agua_netuno_lua": elem_pcts["Água"] >= 40 or _has_aspect(aspects, "Neptune", {"Moon"}, HARD_ASPECTS) or _has_aspect(aspects, "Moon", {"Saturn", "Pluto", "Mars"}, TENSE_ASPECTS),
        "falta_terra": elem_pcts["Terra"] <= 10,
        "venus_casa7_tenso": _has_aspect(aspects, "Venus", {"Saturn", "Mars", "Pluto", "Uranus", "Neptune", "Moon", "Sun"}, TENSE_ASPECTS) or has_house7_challenge,
    }

    matched_rules = [rule for rule in config["regras"] if triggers_matched.get(rule["id"], False)]
    if not matched_rules:
        matched_rules = [config["fallback_equilibrio"]]

    if tipo_mapa == "mini":
        matched_rules = matched_rules[:1]

    return {
        "elementos_ponderados": elem_pcts,
        "prescricoes": matched_rules,
    }
