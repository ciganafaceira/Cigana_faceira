"""Servidor FastAPI para geração e interpretação de Mapa Astral Natal."""

import os
from pathlib import Path
from typing import Literal, Optional

import requests
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from timezonefinder import TimezoneFinder
from kerykeion import AstrologicalSubjectFactory, ChartDataFactory, ChartDrawer

from interpretations import build_interpretation, translate_svg_to_pt

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
IMG_DIR = BASE_DIR / "img"
THERAPIST_PIN = os.environ.get("CIGANA_PIN", "thaina2026")

app = FastAPI(title="Mapa Astral Descomplicado", version="1.0.0")
tf = TimezoneFinder()

FALLBACK_CITIES = [
    {"name": "Uruguaiana", "admin1": "Rio Grande do Sul", "country": "Brasil", "country_code": "BR", "lat": -29.7547, "lng": -57.0883, "tz": "America/Sao_Paulo"},
    {"name": "Porto Alegre", "admin1": "Rio Grande do Sul", "country": "Brasil", "country_code": "BR", "lat": -30.0346, "lng": -51.2177, "tz": "America/Sao_Paulo"},
    {"name": "São Paulo", "admin1": "São Paulo", "country": "Brasil", "country_code": "BR", "lat": -23.5505, "lng": -46.6333, "tz": "America/Sao_Paulo"},
    {"name": "Rio de Janeiro", "admin1": "Rio de Janeiro", "country": "Brasil", "country_code": "BR", "lat": -22.9068, "lng": -43.1729, "tz": "America/Sao_Paulo"},
    {"name": "Brasília", "admin1": "Distrito Federal", "country": "Brasil", "country_code": "BR", "lat": -15.7975, "lng": -47.8919, "tz": "America/Sao_Paulo"},
    {"name": "Belo Horizonte", "admin1": "Minas Gerais", "country": "Brasil", "country_code": "BR", "lat": -19.9167, "lng": -43.9345, "tz": "America/Sao_Paulo"},
    {"name": "Curitiba", "admin1": "Paraná", "country": "Brasil", "country_code": "BR", "lat": -25.4284, "lng": -49.2733, "tz": "America/Sao_Paulo"},
    {"name": "Florianópolis", "admin1": "Santa Catarina", "country": "Brasil", "country_code": "BR", "lat": -27.5954, "lng": -48.5480, "tz": "America/Sao_Paulo"},
    {"name": "Salvador", "admin1": "Bahia", "country": "Brasil", "country_code": "BR", "lat": -12.9714, "lng": -38.5014, "tz": "America/Bahia"},
    {"name": "Fortaleza", "admin1": "Ceará", "country": "Brasil", "country_code": "BR", "lat": -3.7319, "lng": -38.5267, "tz": "America/Fortaleza"},
    {"name": "Recife", "admin1": "Pernambuco", "country": "Brasil", "country_code": "BR", "lat": -8.0476, "lng": -34.8770, "tz": "America/Recife"},
    {"name": "Manaus", "admin1": "Amazonas", "country": "Brasil", "country_code": "BR", "lat": -3.1190, "lng": -60.0217, "tz": "America/Manaus"},
    {"name": "Lisboa", "admin1": "Lisboa", "country": "Portugal", "country_code": "PT", "lat": 38.7223, "lng": -9.1393, "tz": "Europe/Lisbon"},
    {"name": "Buenos Aires", "admin1": "Buenos Aires", "country": "Argentina", "country_code": "AR", "lat": -34.6037, "lng": -58.3816, "tz": "America/Argentina/Buenos_Aires"},
]


class ChartRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    birth_date: str = Field(..., pattern=r"^\d{4}-\d{2}-\d{2}$")
    birth_time: Optional[str] = Field(default="12:00", pattern=r"^\d{2}:\d{2}$")
    hora_desconhecida: bool = False
    genero: Literal["F", "M", "N"] = "N"
    tipo_mapa: Literal["mini", "completo"] = "completo"
    city: str = Field(..., min_length=1, max_length=120)
    nation: str = Field(default="BR", max_length=10)
    lat: float
    lng: float
    tz_str: Optional[str] = None


class AuthRequest(BaseModel):
    pin: str


@app.post("/api/auth")
def verify_pin(payload: AuthRequest) -> JSONResponse:
    if payload.pin.strip() != THERAPIST_PIN:
        raise HTTPException(status_code=401, detail="Chave de acesso incorreta.")
    return JSONResponse({"ok": True, "therapist": "Thaina Linno"})


@app.get("/")
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/geocode")
def geocode(q: str = Query(..., min_length=2, max_length=100)) -> JSONResponse:
    query = q.strip()
    results = []

    try:
        resp = requests.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": query, "count": 6, "language": "pt", "format": "json"},
            timeout=5,
        )
        if resp.ok:
            data = resp.json()
            for item in data.get("results", []):
                lat = float(item["latitude"])
                lng = float(item["longitude"])
                tz = item.get("timezone") or tf.timezone_at(lat=lat, lng=lng) or "UTC"
                results.append(
                    {
                        "name": item.get("name", ""),
                        "admin1": item.get("admin1", ""),
                        "country": item.get("country", ""),
                        "country_code": item.get("country_code", ""),
                        "lat": round(lat, 4),
                        "lng": round(lng, 4),
                        "tz": tz,
                    }
                )
    except requests.RequestException:
        pass

    if not results:
        q_lower = query.lower()
        results = [
            c
            for c in FALLBACK_CITIES
            if q_lower in c["name"].lower() or q_lower in c["admin1"].lower()
        ][:6]

    return JSONResponse({"results": results})


@app.post("/api/chart")
def generate_chart(payload: ChartRequest) -> JSONResponse:
    effective_time = "12:00" if payload.hora_desconhecida or not payload.birth_time else payload.birth_time
    try:
        year, month, day = (int(part) for part in payload.birth_date.split("-"))
        hour, minute = (int(part) for part in effective_time.split(":"))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="Data ou horário inválido.") from exc

    tz_str = payload.tz_str or tf.timezone_at(lat=payload.lat, lng=payload.lng) or "UTC"
    houses_system = "W" if abs(payload.lat) > 66.0 else "P"

    try:
        subject = AstrologicalSubjectFactory.from_birth_data(
            name=payload.name.strip(),
            year=year,
            month=month,
            day=day,
            hour=hour,
            minute=minute,
            city=payload.city.strip(),
            nation=payload.nation.strip() or "BR",
            lat=payload.lat,
            lng=payload.lng,
            tz_str=tz_str,
            houses_system_identifier=houses_system,
            online=False,
        )
        chart_data = ChartDataFactory.create_natal_chart_data(subject)
        raw_svg = ChartDrawer(
            chart_data,
            custom_title=f"{payload.name.strip()} — Mapa Natal (Cigana Faceira)",
        ).generate_svg_string(minify=True)
        svg_content = translate_svg_to_pt(raw_svg)
        interpretation = build_interpretation(
            subject,
            chart_data,
            hora_desconhecida=payload.hora_desconhecida,
            genero=payload.genero,
            tipo_mapa=payload.tipo_mapa,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Erro ao calcular mapa: {exc}") from exc

    return JSONResponse(
        {
            "meta": {
                "name": payload.name.strip(),
                "birth_date": f"{day:02d}/{month:02d}/{year}",
                "birth_time": "Hora desconhecida (12:00)" if payload.hora_desconhecida else f"{hour:02d}:{minute:02d}",
                "city": payload.city.strip(),
                "nation": payload.nation.strip(),
                "lat": payload.lat,
                "lng": payload.lng,
                "tz": tz_str,
                "houses_system": "Whole Sign (latitude extrema)" if houses_system == "W" else "Placidus",
            },
            "svg": svg_content,
            **interpretation,
        }
    )


if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
if IMG_DIR.exists():
    app.mount("/img", StaticFiles(directory=IMG_DIR), name="img")
