"""Motor de Previsão Personalizada para 2027 (Saúde, Amor, Trabalho e Propósito)."""

from typing import Any

SIGN_PT: dict[str, str] = {
    "Ari": "Áries", "Aries": "Áries",
    "Tau": "Touro", "Taurus": "Touro",
    "Gem": "Gêmeos", "Gemini": "Gêmeos",
    "Can": "Câncer", "Cancer": "Câncer",
    "Leo": "Leão",
    "Vir": "Virgem", "Virgo": "Virgem",
    "Lib": "Libra", "Libra": "Libra",
    "Sco": "Escorpião", "Scorpio": "Escorpião",
    "Sag": "Sagitário", "Sagittarius": "Sagitário",
    "Cap": "Capricórnio", "Capricorn": "Capricórnio",
    "Aqu": "Aquário", "Aquarius": "Aquário",
    "Pis": "Peixes", "Pisces": "Peixes",
}

SIGN_ELEMENT: dict[str, str] = {
    "Áries": "Fogo", "Leão": "Fogo", "Sagitário": "Fogo",
    "Touro": "Terra", "Virgem": "Terra", "Capricórnio": "Terra",
    "Gêmeos": "Ar", "Libra": "Ar", "Aquário": "Ar",
    "Câncer": "Água", "Escorpião": "Água", "Peixes": "Água",
}

PROFECTION_THEMES: dict[int, tuple[str, str]] = {
    1: ("Casa 1 — Identidade e Recomeços", "Ano de renovação pessoal, visibilidade e decisões sobre quem você quer ser."),
    2: ("Casa 2 — Finanças e Autovalor", "Foco em renda, organização financeira, talentos práticos e segurança material."),
    3: ("Casa 3 — Comunicação e Aprendizado", "Movimento em estudos, cursos, trocas, contratos curtos e novos contatos."),
    4: ("Casa 4 — Lar, Família e Raízes", "Atenção à casa, família, base emocional e fortalecimento do seu porto seguro."),
    5: ("Casa 5 — Criatividade, Prazer e Amor", "Ano fértil para romances, hobbies, expressão pessoal e alegria de viver."),
    6: ("Casa 6 — Rotina, Trabalho e Saúde", "Chamado para cuidar do corpo, ajustar hábitos diários e organizar o trabalho."),
    7: ("Casa 7 — Parcerias e Relacionamentos", "Foco em vínculos afetivos, casamento, sócios e acordos importantes."),
    8: ("Casa 8 — Transformação e Renascimento", "Ciclo de desapegos profundos, cura emocional e revisão de recursos compartilhados."),
    9: ("Casa 9 — Expansão, Viagens e Fé", "Horizontes abertos para viagens, estudos superiores, espiritualidade e propósito."),
    10: ("Casa 10 — Carreira e Reconhecimento", "Ano de protagonismo profissional, metas de longo prazo e colheita pública."),
    11: ("Casa 11 — Projetos Futuros e Redes", "Novas conexões, amizades alinhadas, projetos coletivos e sonhos de futuro."),
    12: ("Casa 12 — Introspecção e Cura Interior", "Ano de fechamento de ciclos, espiritualidade, descanso e limpeza energética."),
}


def _sign_pt(raw: str | None) -> str:
    return SIGN_PT.get(raw or "", raw or "Desconhecido")


def _house_sign(subject: Any, house_attr: str) -> str:
    house_obj = getattr(subject, house_attr, None)
    return _sign_pt(getattr(house_obj, "sign", None)) if house_obj else "Desconhecido"


def build_forecast_2027(
    subject: Any,
    *,
    hora_desconhecida: bool = False,
    tipo_mapa: str = "completo",
) -> dict[str, Any]:
    """Gera previsões personalizadas para 2027 (Saúde, Amor, Trabalho e Propósito)."""
    sun_sign = _sign_pt(subject.sun.sign)
    moon_sign = _sign_pt(subject.moon.sign)
    venus_sign = _sign_pt(subject.venus.sign)
    mars_sign = _sign_pt(subject.mars.sign)

    sun_elem = SIGN_ELEMENT.get(sun_sign, "Água")
    venus_elem = SIGN_ELEMENT.get(venus_sign, "Ar")

    age_2027 = max(0, 2027 - int(subject.year))
    prof_house_num = (age_2027 % 12) + 1
    prof_title, prof_desc = PROFECTION_THEMES[prof_house_num]

    # 1. Saúde & Bem-Estar
    if hora_desconhecida:
        saude_base = f"Com a Lua em {moon_sign} e Marte em {mars_sign}"
    else:
        casa6_sign = _house_sign(subject, "sixth_house")
        saude_base = f"Com a Casa 6 (Saúde e Rotina) em {casa6_sign} e Lua em {moon_sign}"

    if sun_elem in ("Água", "Ar"):
        saude_dica = (
            "Saturno em Áries ao longo de 2027 pede atenção à qualidade do sono, controle da ansiedade "
            "e pausas reais para não absorver sobrecargas emocionais ou mentais. No 2º semestre, Júpiter em Virgem "
            "favorece muito exames preventivos, ajuste alimentar e criação de uma rotina mais saudável."
        )
    else:
        saude_dica = (
            "Saturno em Áries ao longo de 2027 pede ritmo sustentável: evite exigir demais do corpo de uma vez só "
            "e cuide de tensão muscular, cabeça e descanso. A partir de julho, Júpiter em Virgem ajuda a consolidar "
            "hábitos práticos de exercício e bem-estar."
        )

    # 2. Amor & Relacionamentos
    if hora_desconhecida:
        amor_base = f"Sua Vênus em {venus_sign} ({venus_elem}) mostra como você busca afeto"
    else:
        casa7_sign = _house_sign(subject, "seventh_house")
        amor_base = f"Com Vênus em {venus_sign} e Casa 7 (Parcerias) em {casa7_sign}"

    if venus_elem in ("Fogo", "Ar"):
        amor_dica = (
            "No 1º semestre de 2027, Júpiter em Leão favorece encontros, romance, espontaneidade e brilho nas relações. "
            "No 2º semestre (Júpiter em Virgem), o clima pede mais diálogo claro, gestos concretos de cuidado e "
            "alinhamento sobre planos do dia a dia. Saturno em Áries cobra relações mais maduras e sem jogos."
        )
    else:
        amor_dica = (
            "O 1º semestre com Júpiter em Leão convida você a se expressar mais no amor e valorizar a própria autoestima. "
            "A partir de julho, Júpiter em Virgem traz estabilidade, conversas sinceras e construção sólida para casais "
            "ou novos vínculos com propósito real."
        )

    # 3. Trabalho, Carreira & Dinheiro
    if hora_desconhecida:
        trab_base = f"Com Sol em {sun_sign} e Júpiter natal em {_sign_pt(subject.jupiter.sign)}"
    else:
        casa10_sign = _house_sign(subject, "tenth_house")
        casa2_sign = _house_sign(subject, "second_house")
        trab_base = f"Com Meio do Céu em {casa10_sign} e Casa 2 (Finanças) em {casa2_sign}"

    trab_dica = (
        "Em 2027, o 1º semestre (Júpiter em Leão) favorece visibilidade, projetos criativos e coragem para se posicionar. "
        "No 2º semestre (Júpiter em Virgem), o dinheiro e os resultados vêm pela organização, aperfeiçoamento técnico "
        "e atenção aos detalhes. Saturno em Áries pede disciplina para iniciar novos ciclos profissionais sem pressa."
    )

    # 4. Propósito, Espiritualidade & Virada de 2027
    if hora_desconhecida:
        prop_base = (
            f"Em 2027 você completa {age_2027} anos. Com o Nodo Norte e Plutão em Aquário e Netuno em Áries"
        )
    else:
        prop_base = (
            f"Em 2027 você entra no ciclo anual da {prof_title} ({age_2027} anos). {prof_desc}"
        )

    prop_dica = (
        "O céu de 2027 (Plutão e Nodo Norte em Aquário) pede desapego de padrões antigos e mais autenticidade nas suas "
        "escolhas. Excelente ano para fortalecer sua intuição, cuidar do campo energético com regularidade e "
        "alinhar decisões práticas ao que realmente faz sentido para a sua alma."
    )

    cards = [
        {
            "area": "Saúde & Vitalidade",
            "icone": "🌿",
            "destaque": "Rotina, energia física e equilíbrio emocional",
            "texto": f"{saude_base}. {saude_dica}",
        },
        {
            "area": "Amor & Relacionamentos",
            "icone": "💞",
            "destaque": "Afetos, parcerias e magnetismo pessoal",
            "texto": f"{amor_base}. {amor_dica}",
        },
        {
            "area": "Trabalho & Prosperidade",
            "icone": "✨",
            "destaque": "Carreira, finanças e oportunidades",
            "texto": f"{trab_base}. {trab_dica}",
        },
        {
            "area": "Propósito & Espiritualidade",
            "icone": "🌙",
            "destaque": prof_title if not hora_desconhecida else "Transformação e Caminho Pessoal em 2027",
            "texto": f"{prop_base.rstrip('.')}. {prop_dica}",
        },
    ]

    if tipo_mapa == "mini":
        cards = [
            {
                "area": "Tendência Geral para 2027",
                "icone": "✨",
                "destaque": "Visão resumida (Saúde, Amor e Trabalho)",
                "texto": (
                    f"Em 2027, Júpiter passa por Leão (1º semestre) e Virgem (2º semestre), enquanto Saturno segue em Áries: "
                    f"o ano começa pedindo coragem e expressão pessoal e amadurece com foco em organização, saúde e resultados concretos. "
                    f"Para {sun_sign} com Lua em {moon_sign}, será um ciclo importante para cuidar da energia e construir vínculos mais verdadeiros."
                ),
            }
        ]

    return {
        "ano": 2027,
        "resumo_ceu": (
            "Panorama astronômico de 2027: Júpiter em Leão (1º semestre) e Virgem (2º semestre), "
            "Saturno e Netuno em Áries, Urano em Gêmeos e Plutão em Aquário."
        ),
        "cards": cards,
    }
