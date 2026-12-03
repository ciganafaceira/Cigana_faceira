# Cigana Faceira — Estúdio Holístico & Gerador de Mapa Astral

Aplicação web leve e acolhedora desenvolvida para **Thayná Lino (Cigana Faceira — Terapias Holísticas & Banhos de Ervas)** gerar mapas astrais personalizados em linguagem acessível, com mandala vetorial em português, prescrição energética de banhos de ervas, previsões para 2027 e cola executiva para atendimento.

- **Versão publicada (GitHub Pages — 100% JavaScript):** https://andersonrgs.github.io/Cigana_faceira/

---

## Principais Funcionalidades

- **Cálculo Astronômico Real no Navegador (100% Client-Side):**
  - Efemérides tropicais via `astronomy-engine` (`js/astronomy.browser.min.js`).
  - Conversão histórica de fuso horário (respeitando Horário de Verão antigo via `Intl.DateTimeFormat` IANA).
  - Cálculo de Ascendente, Meio do Céu, sistema de casas **Placidus** (com fallback automático para **Whole Sign** em latitudes extremas `|lat| > 66°`) e aspectos principais (`js/astrology.js`).
- **Mandala Astrológica Interativa em SVG (`js/mandala.js`):**
  - Totalmente em português, com tooltips ao passar o cursor sobre planetas/eixos/casas e modal de ampliação com zoom (`+`, `-`, `100%`).
- **Tratamento de Hora Desconhecida & Flexão de Gênero:**
  - Quando a cliente não sabe a hora exata, calcula os astros para `12:00`, omite Ascendente, Meio do Céu e Casas e exibe nota explicativa.
  - Concordância gramatical ajustável (`Feminino`, `Masculino` ou `Neutro`).
- **Duas Modalidades de Relatório (`Mini` e `Completo`):**
  - **Mini:** Sol, Lua, Ascendente + tendência resumida de 2027 + 1 banho de ervas indicado (ideal como porta de entrada).
  - **Completo:** Mapa completo + Planetas e Casas + Aspectos + Previsões detalhadas para 2027 + Prescrição completa de banhos de ervas + Cola da Terapeuta.
- **Motor de Prescrição de Banhos de Ervas (`config_ervas.json`):**
  - Calcula elementos com pesos (Sol/Lua/Ascendente = 3, Mercúrio/Vênus/Marte = 2, demais = 1) e avalia gatilhos condicionais para indicar banhos específicos com ervas e modo de preparo.
- **Previsões Personalizadas para 2027:**
  - Saúde & Vitalidade, Amor & Relacionamentos, Trabalho & Prosperidade, e Propósito & Espiritualidade (cruzando trânsitos de 2027 com Profeção Anual e mapa natal).
- **Cola da Terapeuta (Uso Interno):**
  - Resumo executivo de 3 a 5 pontos críticos do mapa (oculto na impressão/PDF da cliente) para facilitar áudios e atendimentos ao vivo.
- **Exportação & Compartilhamento:**
  - Exportar **PDF** formatado com identidade visual *Cigana Faceira*, baixar **SVG**, compartilhar via **WhatsApp**, **E-mail** ou copiar resumo.

---

## Estrutura do Projeto

```text
.
├── index.html                  # Aplicação principal (100% estática para GitHub Pages)
├── .nojekyll                   # Desativa Jekyll no GitHub Pages
├── js/
│   ├── astronomy.browser.min.js # Biblioteca astronômica client-side
│   ├── astrology.js            # Fusos históricos, efemérides, casas e aspectos
│   ├── mandala.js              # Gerador da mandala vetorial SVG em português
│   └── interpretations.js      # Textos, banhos de ervas, previsões 2027 e cola
├── texts_pt.json               # Textos interpretativos externalizados (português)
├── config_ervas.json           # Regras, pesos e receitas dos banhos de ervas
├── img/                        # Logotipos e artes da marca Cigana Faceira
├── app.py                      # Backend opcional em FastAPI + Kerykeion (Python)
├── interpretations.py          # Motor Python equivalente (opcional)
├── herbs_engine.py             # Motor de ervas Python (opcional)
├── forecasts_2027.py           # Previsões 2027 Python (opcional)
├── static/index.html           # Interface para uso com o backend FastAPI
└── requirements.txt            # Dependências Python (caso rode com FastAPI)
```

---

## Como Personalizar

- **Textos das interpretações:** edite `texts_pt.json`.
- **Receitas e gatilhos dos banhos de ervas:** edite `config_ervas.json`.
- **Chave de acesso da terapeuta:**
  - Na versão estática (`index.html`), a chave padrão é `thayna2026` (validada via hash SHA-256 em `PIN_HASH`).
  - Na versão Python (`app.py`), defina a variável de ambiente `CIGANA_PIN`.

## Execução Local (Opcional)

Para rodar a versão estática localmente:

```bash
python3 -m http.server 8091 --bind 127.0.0.1
```

Ou, para rodar a versão com backend Python (`FastAPI` + `kerykeion`):

```bash
pip install -r requirements.txt
uvicorn app:app --host 127.0.0.1 --port 8090
```
