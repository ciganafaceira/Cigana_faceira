"""Script para cálculo de mapa astral natal offline usando Kerykeion."""

from pathlib import Path
from kerykeion import (
    AstrologicalSubjectFactory,
    ChartDataFactory,
    ChartDrawer,
    to_context,
)


def main() -> None:
    """Calcula o mapa astral natal, exporta o SVG e imprime o relatório via context serializer."""
    subject = AstrologicalSubjectFactory.from_birth_data(
        name="Mapa Natal - Uruguaiana",
        year=1984,
        month=3,
        day=12,
        hour=9,
        minute=0,
        city="Uruguaiana",
        nation="BR",
        lat=-29.7547,
        lng=-57.0883,
        tz_str="America/Sao_Paulo",
        online=False,
    )

    chart_data = ChartDataFactory.create_natal_chart_data(subject)

    output_dir = Path(__file__).resolve().parent
    drawer = ChartDrawer(chart_data)
    drawer.save_svg(output_path=output_dir, filename="mapa_astral")

    report = to_context(chart_data)
    print(report)
    print(f"\nMandala SVG salva em: {output_dir / 'mapa_astral.svg'}")


if __name__ == "__main__":
    main()
