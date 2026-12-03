# Diretrizes de Refatoração, Auditoria e Evolução: Gerador de Mapa Astral

**Contexto:** Este documento atua como guia de atualização sobre a base de código **já existente** neste projeto.  
**Instrução para o Agente (Antigravity):** Analise a arquitetura atual do repositório, **preserve** o fluxo funcional que já está operando e aplique **apenas** as correções de precisão, melhorias de produto e novas regras de negócio descritas abaixo.

**Marca / Cliente:** Cigana Faceira (Thaina Linno — Terapias Holísticas & Banhos de Ervas)

---

## 1. Auditoria e Correções no Motor Existente (Core Fix)

Antes de adicionar novas funcionalidades, verifique os seguintes pontos críticos na implementação atual e corrija caso estejam ausentes ou simplificados:

### 1.1. Precisão de Fuso Horário Histórico (Correção Crítica)
* **O que verificar:** Como o código atual converte a data/hora local de nascimento para UTC. Se estiver usando um offset fixo (ex: `UTC-3` fixo para o Brasil), **corrija**.
* **Ação:** Garantir que a conversão utilize o banco histórico IANA (`tzdata` / `zoneinfo` / `pytz` / `luxon`) cruzando **coordenadas geográficas + data + hora**. O cálculo deve respeitar as regras históricas de Horário de Verão (DST) vigentes na cidade e ano exatos do nascimento (especialmente no Brasil entre 1931 e 2019).

### 1.2. Efemérides e Sistema de Casas
* **O que verificar:** A biblioteca utilizada para o cálculo planetário.
* **Ação:** Garantir o uso de efemérides astronômicas reais (ex: `Swiss Ephemeris` / `pyswisseph` ou biblioteca astronômica equivalente validada), operando no **Zodíaco Tropical** e sistema de casas **Placidus** (com fallback automático para *Whole Sign* ou *Porphyry* em latitudes extremas > 66°).

### 1.3. Tratamento de Hora Desconhecida & Flexão de Gênero
* **Hora Desconhecida:** Adicionar/garantir suporte para flag `hora_desconhecida: boolean`. Quando `true`, calcular os planetas para `12:00` (meio-dia) e **omitir** Ascendente e Casas Astrológicas do output, inserindo nota explicativa ao cliente.
* **Flexão de Gênero:** Garantir que o campo `sexo` / `genero` (`F`, `M`, `N`) já existente nos inputs seja propagado para a camada de texto, ajustando a concordância gramatical das interpretações (ex: *"nascida"*, *"nascido"*, *"pessoa nascida"*).

---

## 2. Novas Regras de Negócio (Evolução do Produto)

Complementar o gerador atual para suportar a operação comercial da **Cigana Faceira**:

### 2.1. Modalidades de Geração (Tiers)
Adicionar parâmetro de configuração `tipo_mapa` (`mini` | `completo`) na geração do relatório:
* **Modo `mini` (Isca Digital / Ticket Baixo):** Processa e exibe apenas **Sol, Lua e Ascendente** + 1 recomendação resumida de banho de ervas.
* **Modo `completo` (Produto Principal):** Mantém o mapa completo (todos os planetas, casas, nodos, aspectos) e adiciona o módulo completo de **Prescrição Energética**.

### 2.2. Motor de Recomendação Holística (Cross-Sell de Banhos de Ervas)
Criar um módulo desacoplado (com regras externas em `config_ervas.json`) que avalia o resultado calculado do mapa e injeta uma seção personalizada ao final do relatório.

**Lógica de Cálculo de Elementos:**
Atribuir pesos aos posicionamentos já calculados:
* Sol, Lua, Ascendente = **Peso 3**
* Mercúrio, Vênus, Marte = **Peso 2**
* Júpiter, Saturno, Urano, Netuno, Plutão = **Peso 1**

**Gatilhos Condicionais (Exemplos para popular `config_ervas.json`):**
1. **Excesso de Fogo ($\ge 40\%$) ou Marte tenso com Sol/Lua:**
   * *Diagnóstico:* Agitação mental, impulsividade, desgaste energético.
   * *Indicação:* Banho Calmante e Refrescante (Camomila, Erva-Cidreira, Lavanda e Pétalas de Rosa Branca).
2. **Falta de Fogo ($\le 10\%$) ou Saturno tenso com Sol/Ascendente:**
   * *Diagnóstico:* Baixa vitalidade, desânimo, bloqueio de iniciativa.
   * *Indicação:* Banho de Vitalidade e Abertura (Alecrim, Canela em pau, Manjericão e Casca de Laranja).
3. **Excesso de Água ($\ge 40\%$) ou Netuno/Lua em aspectos tensos:**
   * *Diagnóstico:* Absorção energética excessiva, hipersensibilidade, oscilação emocional.
   * *Indicação:* Banho de Limpeza e Proteção Áurica (Arruda, Guiné, Sal Grosso do pescoço para baixo + Boldo para equilíbrio).
4. **Falta de Terra ($\le 10\%$):**
   * *Diagnóstico:* Dispersão, dificuldade de aterramento e materialização financeira.
   * *Indicação:* Banho de Aterramento e Prosperidade (Louro, Cravo-da-Índia, Sálvia e Folha de Manga).
5. **Aspectos tensos envolvendo Vênus ou Casa 7:**
   * *Diagnóstico:* Bloqueios afetivos ou desafios nos relacionamentos.
   * *Indicação:* Banho de Amor-Próprio e Magnetismo (Hibisco, Pétalas de Rosa Vermelha/Rosa, Jasmim e Mel).

---

## 3. Aperfeiçoamentos de Output e Experiência (UX)

Complementar a camada de apresentação atual com os seguintes entregáveis:

1. **Identidade Visual & Branding (Output Cliente):**
   * Atualizar cabeçalhos, rodapés e capa do relatório gerado com a assinatura **Cigana Faceira — Thaina Linno**.
   * Inserir no final do documento um bloco de **Call to Action (CTA)** com link dinâmico para WhatsApp, convidando o cliente a agendar uma consulta de Baralho Cigano ou encomendar o kit de ervas recomendado.
2. **Gráfico da Mandala Astrológica (Caso ainda não exista):**
   * Se o projeto atual gerar apenas texto/tabelas, implementar renderização vetorial (SVG) da mandala zodiacal com posicionamento dos planetas e linhas de aspectos para embutir no relatório.
3. **Modo "Cola da Terapeuta" (Output Interno para a Thaina):**
   * Ao gerar um mapa completo, gerar paralelamente um resumo executivo curto (em Markdown ou JSON) destacando os **3 a 5 pontos mais críticos do mapa** (ex: *"Lua em Escorpião na Casa 12 — acolher questões emocionais profundas"*; *"Vênus retrógrada — trabalhar autoestima"*). Isso servirá de guia rápido para quando a Thaina gravar áudios ou fizer atendimentos ao vivo.
4. **Externalização de Textos:**
   * Caso os textos interpretativos estejam *hardcoded* dentro da lógica de cálculo, extrair para arquivos estruturados (`.json` ou `.yaml`) para facilitar revisão de tom de voz e manutenção futura sem risco de quebrar o motor matemático.

---

## 4. Plano de Execução Sugerido para o Agente

1. **Mapear** os arquivos atuais do projeto e listar o que já atende aos requisitos acima e o que precisa ser corrigido.
2. **Aplicar correções** no motor de cálculo (fuso horário histórico, tratamento de hora desconhecida e flexão de gênero).
3. **Implementar** o arquivo `config_ervas.json` e a lógica de diagnóstico energético.
4. **Atualizar** o gerador de saída (PDF/HTML) com o branding *Cigana Faceira*, a seção de banhos de ervas e o resumo interno da terapeuta.