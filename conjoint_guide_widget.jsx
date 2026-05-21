import { useState, useEffect, useRef, useCallback } from "react";

// ── DATA ────────────────────────────────────────────────────
const ATTRIBUTES = [
  { id: "custo", name: "Taxa de Entrega", icon: "🛵", levels: ["Grátis", "R$ 4,99", "R$ 9,99"] },
  { id: "prazo", name: "Prazo de Entrega", icon: "⏱️", levels: ["Até 20 min", "20 a 40 min", "Mais de 40 min"] },
  { id: "preco", name: "Preço vs. Restaurante", icon: "💰", levels: ["Mesmo preço", "+10% mais caro", "+20% mais caro"] },
  { id: "variedade", name: "Variedade", icon: "🍽️", levels: ["Poucas opções", "Quantidade moderada", "Muitas opções"] },
  { id: "beneficios", name: "Promoções", icon: "🎟️", levels: ["Sem promoções", "Cupons ocasionais", "Cupons frequentes"] },
];

const PW = {
  custo:      [0, -0.0716, -0.9339],
  prazo:      [0, -0.6516, -0.9193],
  preco:      [0, +0.0205, -0.8044],
  variedade:  [0, +0.5424, +0.8394],
  beneficios: [0, +0.7110, +1.1591],
};

const IMPORTANCE = [
  { attr: "Promoções e Cupons", pct: 24.8, color: "#c0451e" },
  { attr: "Custo de Entrega", pct: 20.0, color: "#2d5a8e" },
  { attr: "Prazo de Entrega", pct: 19.7, color: "#6b5b8a" },
  { attr: "Variedade", pct: 17.9, color: "#1a6b52" },
  { attr: "Preço vs. Restaurante", pct: 17.6, color: "#c9a84c" },
];

const ODDS = [
  { level: "Cupons frequentes", or: 3.19, ref: "vs. sem promoções", dir: "up" },
  { level: "Muitas opções", or: 2.31, ref: "vs. poucas opções", dir: "up" },
  { level: "Cupons ocasionais", or: 2.04, ref: "vs. sem promoções", dir: "up" },
  { level: "Qtd. moderada", or: 1.72, ref: "vs. poucas opções", dir: "up" },
  { level: "R$ 4,99", or: 0.93, ref: "vs. grátis", dir: "ns", p: 0.687 },
  { level: "+10% mais caro", or: 1.02, ref: "vs. mesmo preço", dir: "ns", p: 0.910 },
  { level: "Prazo 20-40 min", or: 0.52, ref: "vs. até 20 min", dir: "down" },
  { level: "+20% mais caro", or: 0.45, ref: "vs. mesmo preço", dir: "down" },
  { level: "Prazo >40 min", or: 0.40, ref: "vs. até 20 min", dir: "down" },
  { level: "Custo R$ 9,99", or: 0.39, ref: "vs. grátis", dir: "down" },
];

function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function generatePair(varyAttr = null) {
  const a = {}, b = {};
  ATTRIBUTES.forEach(attr => {
    const li = randInt(0, 2);
    a[attr.id] = li;
    b[attr.id] = li;
  });
  // Vary one or two attributes
  const toVary = varyAttr != null ? [varyAttr] : [randInt(0, 4)];
  if (varyAttr == null && Math.random() > 0.4) {
    let second = randInt(0, 4);
    while (second === toVary[0]) second = randInt(0, 4);
    toVary.push(second);
  }
  toVary.forEach(vi => {
    const attr = ATTRIBUTES[vi];
    let newLevel = randInt(0, 2);
    while (newLevel === a[attr.id]) newLevel = randInt(0, 2);
    b[attr.id] = newLevel;
  });
  return { a, b, varied: toVary.map(i => ATTRIBUTES[i].id) };
}

function computeUtility(profile) {
  return ATTRIBUTES.reduce((sum, attr) => sum + PW[attr.id][profile[attr.id]], 0);
}

function logitShare(utilities) {
  const exps = utilities.map(u => Math.exp(u));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / total);
}

// ── STYLES ──────────────────────────────────────────────────
const font = "'Outfit', 'DM Sans', sans-serif";
const fontSerif = "'Playfair Display', Georgia, serif";

const S = {
  page: { fontFamily: font, color: "#2b1810", maxWidth: 780, margin: "0 auto", padding: "0 0 2rem" },
  // Nav
  nav: { display: "flex", gap: 4, overflowX: "auto", padding: "0 0 1rem", borderBottom: "1px solid rgba(0,0,0,.06)", marginBottom: "1.5rem", position: "sticky", top: 0, background: "var(--background, #faf8f4)", zIndex: 10, WebkitOverflowScrolling: "touch" },
  navBtn: (active) => ({ padding: "8px 16px", fontSize: 13, fontWeight: active ? 600 : 400, fontFamily: font, color: active ? "#c0451e" : "#8a8475", background: active ? "rgba(192,69,30,.08)" : "transparent", border: "none", borderRadius: 20, cursor: "pointer", whiteSpace: "nowrap", transition: "all .2s" }),
  // Section
  secTitle: { fontFamily: fontSerif, fontSize: 26, fontWeight: 700, marginBottom: 6, lineHeight: 1.2 },
  secDesc: { fontSize: 14, color: "#8a8475", marginBottom: 20, lineHeight: 1.6 },
  body: { fontSize: 14.5, color: "#4a473f", lineHeight: 1.7, marginBottom: 14 },
  // Card
  card: (accent) => ({ background: "#fff", border: "1px solid #e8e3da", borderRadius: 14, padding: "20px 22px", position: "relative", overflow: "hidden", borderTop: `3px solid ${accent || "#e8e3da"}` }),
  // Profile card for demo
  profile: (selected, isWinner) => ({
    flex: 1, padding: "20px 18px", borderRadius: 14, cursor: "pointer", transition: "all .25s",
    border: selected ? "2px solid #c0451e" : "2px solid #e8e3da",
    background: selected ? "rgba(192,69,30,.04)" : "#fff",
    transform: selected ? "scale(1.02)" : "scale(1)",
    boxShadow: selected ? "0 4px 20px rgba(192,69,30,.12)" : "0 1px 4px rgba(0,0,0,.04)",
  }),
  // Chip
  chip: (color) => ({ display: "inline-block", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, background: color + "18", color }),
  // Stat
  stat: { background: "rgba(0,0,0,.03)", borderRadius: 10, padding: "12px 16px", textAlign: "center" },
  statNum: { fontFamily: fontSerif, fontSize: 24, fontWeight: 700 },
  statLabel: { fontSize: 11, color: "#8a8475", marginTop: 2, textTransform: "uppercase", letterSpacing: 1 },
};

// ── SECTIONS ────────────────────────────────────────────────
const SECTIONS = [
  { id: "intro", label: "O que é?" },
  { id: "demo", label: "Experimente" },
  { id: "results", label: "Resultados" },
  { id: "metrics", label: "Métricas" },
  { id: "simulator", label: "Simulador" },
];

// ── MAIN COMPONENT ──────────────────────────────────────────
export default function ConjointGuide() {
  const [section, setSection] = useState("intro");
  const [demoRound, setDemoRound] = useState(0);
  const [demoPair, setDemoPair] = useState(() => generatePair(0));
  const [demoChoice, setDemoChoice] = useState(null);
  const [demoHistory, setDemoHistory] = useState([]);
  const [demoVaryIdx, setDemoVaryIdx] = useState(0);
  const [showDemoResult, setShowDemoResult] = useState(false);
  const [metricTab, setMetricTab] = useState("pw");
  const [simProfile, setSimProfile] = useState([0, 0, 0, 2, 2]);
  const [simCompetitor, setSimCompetitor] = useState([2, 2, 2, 0, 0]);
  const topRef = useRef(null);

  // Scroll to top on section change
  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [section]);

  // Demo: advance round
  const advanceDemo = useCallback(() => {
    if (demoChoice == null) return;
    const newHistory = [...demoHistory, { pair: demoPair, choice: demoChoice, round: demoRound + 1 }];
    setDemoHistory(newHistory);
    if (demoRound >= 5) {
      setShowDemoResult(true);
      return;
    }
    const nextVary = (demoVaryIdx + 1) % 5;
    setDemoVaryIdx(nextVary);
    setDemoPair(generatePair(nextVary));
    setDemoChoice(null);
    setDemoRound(r => r + 1);
  }, [demoChoice, demoHistory, demoPair, demoRound, demoVaryIdx]);

  const resetDemo = () => {
    setDemoRound(0);
    setDemoHistory([]);
    setDemoChoice(null);
    setShowDemoResult(false);
    setDemoVaryIdx(0);
    setDemoPair(generatePair(0));
  };

  // Simulator utilities
  const simU = computeUtility(ATTRIBUTES.reduce((o, a, i) => ({ ...o, [a.id]: simProfile[i] }), {}));
  const compU = computeUtility(ATTRIBUTES.reduce((o, a, i) => ({ ...o, [a.id]: simCompetitor[i] }), {}));
  const [simShare, compShare] = logitShare([simU, compU]).map(s => (s * 100));

  // ── RENDER SECTIONS ─────────────────────────────────────
  const renderIntro = () => (
    <div>
      {/* Hero */}
      <div style={{ background: "linear-gradient(135deg, #2b1810 0%, #4a2a1a 100%)", borderRadius: 18, padding: "36px 32px", color: "#faf8f4", marginBottom: 24, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: -30, right: -30, width: 140, height: 140, borderRadius: "50%", background: "rgba(192,69,30,.2)" }} />
        <div style={{ position: "absolute", bottom: -20, left: -20, width: 100, height: 100, borderRadius: "50%", background: "rgba(201,168,76,.1)" }} />
        <div style={{ fontSize: 11, letterSpacing: 3, textTransform: "uppercase", color: "#c9a84c", marginBottom: 12, fontWeight: 600 }}>Guia interativo</div>
        <h1 style={{ fontFamily: fontSerif, fontSize: "clamp(24px, 5vw, 34px)", fontWeight: 700, lineHeight: 1.15, marginBottom: 12 }}>
          Conjoint Analysis:<br/>o raio-X das <span style={{ color: "#c0451e", fontStyle: "italic" }}>decisões</span>
        </h1>
        <p style={{ fontSize: 14, color: "rgba(250,248,244,.7)", maxWidth: 500, lineHeight: 1.6 }}>
          Como descobrir o que realmente importa para o consumidor quando ele escolhe um app de delivery — mesmo que ele não saiba dizer.
        </p>
        <div style={{ display: "flex", gap: 16, marginTop: 20, flexWrap: "wrap" }}>
          {[["32","Respondentes"],["383","Escolhas"],["5","Atributos"],["8/10","Significativos"]].map(([n,l]) => (
            <div key={l} style={S.stat}>
              <div style={{ ...S.statNum, color: "#1a6b52" }}>{n}</div>
              <div style={S.statLabel}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Explanation */}
      <h2 style={S.secTitle}>O problema das perguntas diretas</h2>
      <p style={S.body}>
        Se você perguntar a um consumidor <em>"O que é mais importante: entrega rápida, preço baixo ou muitas opções?"</em>, ele provavelmente dirá <strong>"tudo!"</strong>. Perguntas diretas não funcionam porque as pessoas não conseguem decompor conscientemente o peso de cada fator na sua própria decisão.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, margin: "20px 0" }}>
        <div style={{ ...S.card("#c0451e"), background: "#fef0ed" }}>
          <div style={{ fontSize: 20, marginBottom: 6 }}>❌</div>
          <div style={{ fontFamily: fontSerif, fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Pergunta direta</div>
          <p style={{ fontSize: 13, color: "#5a574f" }}>"O que importa mais?"<br/>→ "Tudo é importante!"<br/>→ Sem utilidade prática.</p>
        </div>
        <div style={{ ...S.card("#1a6b52"), background: "#e8f5ef" }}>
          <div style={{ fontSize: 20, marginBottom: 6 }}>✅</div>
          <div style={{ fontFamily: fontSerif, fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Conjoint (escolha)</div>
          <p style={{ fontSize: 13, color: "#5a574f" }}>"Qual destes dois você prefere?"<br/>→ Comportamento observado<br/>→ Dados quantificáveis!</p>
        </div>
      </div>

      <h2 style={S.secTitle}>A solução: Conjoint Analysis</h2>
      <p style={S.body}>
        A <strong>Choice-Based Conjoint (CBC)</strong> — também chamada de <strong>Discrete Choice Experiment</strong> — mostra pares de opções lado a lado e pede que a pessoa escolha. Cada opção combina <strong>diferentes níveis de atributos</strong>. Repetimos isso várias vezes. A estatística, então, decompõe as escolhas e revela o peso real de cada fator.
      </p>
      <p style={S.body}>
        O nome "Conjoint" vem de <em>"consider jointly"</em>: o consumidor avalia o pacote inteiro, não atributo por atributo. A técnica desmonta esse pacote e mostra a contribuição de cada peça.
      </p>

      {/* Attributes overview */}
      <div style={{ ...S.card("#c9a84c"), marginTop: 20 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", color: "#c9a84c", marginBottom: 12 }}>Nosso estudo: 5 atributos × 3 níveis</div>
        {ATTRIBUTES.map(attr => (
          <div key={attr.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(0,0,0,.04)" }}>
            <span style={{ fontSize: 20, width: 32 }}>{attr.icon}</span>
            <span style={{ fontSize: 13, fontWeight: 600, width: 130 }}>{attr.name}</span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {attr.levels.map((lev, li) => (
                <span key={li} style={{ fontSize: 12, padding: "3px 10px", borderRadius: 16, background: li === 0 ? "rgba(26,107,82,.08)" : li === 2 ? "rgba(192,69,30,.08)" : "rgba(0,0,0,.04)", color: li === 0 ? "#1a6b52" : li === 2 ? "#c0451e" : "#6b6560" }}>{lev}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: 24 }}>
        <button onClick={() => setSection("demo")} style={{ padding: "12px 32px", fontSize: 15, fontWeight: 600, fontFamily: font, color: "#fff", background: "#c0451e", border: "none", borderRadius: 30, cursor: "pointer" }}>
          Experimente você mesmo →
        </button>
      </div>
    </div>
  );

  // ── DEMO ──────────────────────────────────────────────
  const renderDemo = () => {
    if (showDemoResult) {
      return (
        <div>
          <h2 style={S.secTitle}>Suas 6 escolhas foram registradas!</h2>
          <p style={S.body}>Numa pesquisa real, cada respondente faz 18 escolhas. Com 32 respondentes, temos 383 choice sets. O modelo estatístico (regressão logística condicional) analisa TODAS as escolhas de TODOS os respondentes e decompõe os "pacotes" nos pesos individuais de cada atributo.</p>

          <div style={{ ...S.card("#1a6b52"), marginBottom: 20 }}>
            <div style={{ fontFamily: fontSerif, fontSize: 16, fontWeight: 700, marginBottom: 10 }}>O que acontece nos bastidores?</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12 }}>
              {["1. Codifica cada nível como 0 ou 1 (dummy coding)", "2. Roda regressão logística nas 766 observações", "3. Estima a 'utilidade' de cada nível", "4. Calcula importância, odds ratios e market share"].map((s, i) => (
                <div key={i} style={{ background: "rgba(26,107,82,.06)", borderRadius: 10, padding: "12px 14px", fontSize: 12.5, color: "#3a352d" }}>{s}</div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={resetDemo} style={{ padding: "10px 24px", fontSize: 13, fontFamily: font, color: "#8a8475", background: "rgba(0,0,0,.04)", border: "1px solid #e0dbd2", borderRadius: 24, cursor: "pointer" }}>Refazer demo</button>
            <button onClick={() => setSection("results")} style={{ padding: "10px 24px", fontSize: 13, fontWeight: 600, fontFamily: font, color: "#fff", background: "#c0451e", border: "none", borderRadius: 24, cursor: "pointer" }}>Ver os resultados reais →</button>
          </div>
        </div>
      );
    }

    const profileA = demoPair.a;
    const profileB = demoPair.b;
    const varied = demoPair.varied;

    const renderProfile = (profile, label, choiceVal) => (
      <div style={S.profile(demoChoice === choiceVal)} onClick={() => setDemoChoice(choiceVal)}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#8a8475", marginBottom: 12, textAlign: "center" }}>{label}</div>
        {ATTRIBUTES.map(attr => {
          const levelIdx = profile[attr.id];
          const isVaried = varied.includes(attr.id);
          return (
            <div key={attr.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: "1px solid rgba(0,0,0,.04)", background: isVaried ? "rgba(192,69,30,.04)" : "transparent", margin: isVaried ? "0 -8px" : 0, padding: isVaried ? "7px 8px" : "7px 0", borderRadius: isVaried ? 6 : 0 }}>
              <span style={{ fontSize: 16, width: 24 }}>{attr.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: "#8a8475" }}>{attr.name}</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: isVaried ? "#c0451e" : "#3a352d" }}>{attr.levels[levelIdx]}</div>
              </div>
              {isVaried && <span style={{ fontSize: 10, color: "#c0451e", fontWeight: 700 }}>◀ diferente</span>}
            </div>
          );
        })}
        <div style={{ textAlign: "center", marginTop: 14 }}>
          <div style={{ display: "inline-block", padding: "8px 24px", borderRadius: 24, fontSize: 13, fontWeight: 600, background: demoChoice === choiceVal ? "#c0451e" : "rgba(0,0,0,.06)", color: demoChoice === choiceVal ? "#fff" : "#8a8475", transition: "all .2s" }}>
            {demoChoice === choiceVal ? "✓ Escolhido" : "Escolher este"}
          </div>
        </div>
      </div>
    );

    return (
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h2 style={{ ...S.secTitle, marginBottom: 4 }}>Qual delivery você prefere?</h2>
            <p style={{ fontSize: 13, color: "#8a8475" }}>Compare as opções e escolha a que te atrai mais. Observe as diferenças destacadas em vermelho.</p>
          </div>
          <div style={{ ...S.stat, minWidth: 70 }}>
            <div style={S.statNum}>{demoRound + 1}/6</div>
            <div style={S.statLabel}>Round</div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ height: 4, background: "rgba(0,0,0,.06)", borderRadius: 2, marginBottom: 20, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${((demoRound) / 6) * 100}%`, background: "#c0451e", borderRadius: 2, transition: "width .3s" }} />
        </div>

        {/* Choice cards */}
        <div style={{ display: "flex", gap: 14 }}>
          {renderProfile(profileA, "Opção A", "A")}
          <div style={{ display: "flex", alignItems: "center", fontSize: 18, fontWeight: 700, color: "#c9a84c" }}>VS</div>
          {renderProfile(profileB, "Opção B", "B")}
        </div>

        {/* Advance button */}
        <div style={{ textAlign: "center", marginTop: 20 }}>
          <button onClick={advanceDemo} disabled={demoChoice == null}
            style={{ padding: "12px 32px", fontSize: 14, fontWeight: 600, fontFamily: font, color: "#fff", background: demoChoice ? "#1a6b52" : "#ccc", border: "none", borderRadius: 30, cursor: demoChoice ? "pointer" : "default", opacity: demoChoice ? 1 : 0.5, transition: "all .2s" }}>
            {demoRound >= 5 ? "Ver resultado →" : "Próximo par →"}
          </button>
        </div>

        {/* Explanation */}
        <div style={{ ...S.card("#c9a84c"), marginTop: 20 }}>
          <div style={{ fontSize: 13, color: "#4a473f", lineHeight: 1.65 }}>
            <strong style={{ color: "#c9a84c" }}>O que está acontecendo?</strong> Cada par varia em 1 ou 2 atributos (destacados em vermelho). Ao escolher, você revela qual combinação de fatores pesa mais. Em 18 escolhas por pessoa (× 32 pessoas), o modelo estatístico detecta o peso de cada fator com confiança.
          </div>
        </div>
      </div>
    );
  };

  // ── RESULTS ───────────────────────────────────────────
  const renderResults = () => (
    <div>
      <h2 style={S.secTitle}>O que os dados revelaram</h2>
      <p style={S.body}>Depois de analisar 383 escolhas de 32 respondentes, o modelo estimou a contribuição de cada fator. Aqui está o que descobrimos sobre o que os consumidores valorizam em apps de delivery:</p>

      {/* Importance */}
      <div style={{ ...S.card("#c9a84c"), marginBottom: 20 }}>
        <div style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 700, marginBottom: 14 }}>Importância relativa de cada fator</div>
        {IMPORTANCE.map((imp, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 600, width: 140, textAlign: "right", color: "#4a473f" }}>{imp.attr}</span>
            <div style={{ flex: 1, height: 28, background: "rgba(0,0,0,.04)", borderRadius: 6, overflow: "hidden", position: "relative" }}>
              <div style={{ width: `${imp.pct * 3.3}%`, height: "100%", background: imp.color, borderRadius: 6, transition: "width 1s ease", display: "flex", alignItems: "center", paddingLeft: 8 }}>
                <span style={{ fontSize: 10, color: "#fff", fontWeight: 600 }}>{imp.pct > 20 ? imp.attr : ""}</span>
              </div>
            </div>
            <span style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, color: imp.color, width: 55, textAlign: "right" }}>{imp.pct}%</span>
          </div>
        ))}
        <p style={{ fontSize: 12.5, color: "#8a8475", marginTop: 10, lineHeight: 1.5 }}>
          <strong>Leitura:</strong> A distribuição é equilibrada (17-25%). Promoções lidera, mas todos os fatores importam. Os 3 primeiros (promoções + custo + prazo) somam 65% — dinheiro e tempo dominam a decisão.
        </p>
      </div>

      {/* Top attractors and detractors */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={S.card("#1a6b52")}>
          <div style={S.chip("#1a6b52")}>ATRATIVOS</div>
          <div style={{ marginTop: 12 }}>
            {ODDS.filter(o => o.dir === "up").map((o, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(0,0,0,.04)" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{o.level}</div>
                  <div style={{ fontSize: 11, color: "#8a8475" }}>{o.ref}</div>
                </div>
                <div style={{ fontFamily: fontSerif, fontSize: 20, fontWeight: 700, color: "#1a6b52" }}>{o.or.toFixed(1)}×</div>
              </div>
            ))}
          </div>
        </div>
        <div style={S.card("#c0451e")}>
          <div style={S.chip("#c0451e")}>REPULSORES</div>
          <div style={{ marginTop: 12 }}>
            {ODDS.filter(o => o.dir === "down").map((o, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid rgba(0,0,0,.04)" }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{o.level}</div>
                  <div style={{ fontSize: 11, color: "#8a8475" }}>{o.ref}</div>
                </div>
                <div style={{ fontFamily: fontSerif, fontSize: 20, fontWeight: 700, color: "#c0451e" }}>÷{(1/o.or).toFixed(1)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Surprises */}
      <div style={{ ...S.card("#c9a84c"), marginTop: 20 }}>
        <div style={{ fontFamily: fontSerif, fontSize: 17, fontWeight: 700, marginBottom: 10 }}>Achados que surpreendem</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {[
            ["R$ 4,99 de taxa? Tanto faz.", "Estatisticamente igual a grátis (p = 0,69). A rejeição é ao preço alto."],
            ["+10% mais caro? Ninguém nota.", "Sem efeito (p = 0,91). Acima de 20%, forte rejeição."],
            ["Promoção > Rapidez", "Cupons (25%) pesam mais que velocidade (20%). Preferem economizar $."],
            ["Variedade importa", "Muitas opções dobram a chance (OR = 2,3). Catálogo diverso atrai."],
          ].map(([t, d], i) => (
            <div key={i} style={{ background: "rgba(201,168,76,.06)", borderRadius: 10, padding: "14px 16px", borderLeft: "3px solid #c9a84c" }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#3a352d", marginBottom: 4 }}>{t}</div>
              <div style={{ fontSize: 12, color: "#6b6560", lineHeight: 1.5 }}>{d}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ textAlign: "center", marginTop: 24 }}>
        <button onClick={() => setSection("metrics")} style={{ padding: "12px 32px", fontSize: 14, fontWeight: 600, fontFamily: font, color: "#fff", background: "#2d5a8e", border: "none", borderRadius: 30, cursor: "pointer" }}>
          Entender cada métrica →
        </button>
      </div>
    </div>
  );

  // ── METRICS ───────────────────────────────────────────
  const metricTabs = [
    { id: "pw", label: "Part-Worths" },
    { id: "utility", label: "Utilidade Total" },
    { id: "or", label: "Odds Ratio" },
    { id: "pval", label: "p-valor" },
    { id: "share", label: "Market Share" },
    { id: "r2", label: "Pseudo R²" },
  ];

  const renderMetrics = () => (
    <div>
      <h2 style={S.secTitle}>As métricas explicadas</h2>
      <p style={S.body}>Cada métrica responde a uma pergunta diferente. Clique nas abas para explorar:</p>

      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginBottom: 16 }}>
        {metricTabs.map(t => (
          <button key={t.id} onClick={() => setMetricTab(t.id)} style={S.navBtn(metricTab === t.id)}>{t.label}</button>
        ))}
      </div>

      {metricTab === "pw" && (
        <div style={S.card("#1a6b52")}>
          <div style={S.chip("#1a6b52")}>MÉTRICA CENTRAL</div>
          <h3 style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, marginTop: 8, marginBottom: 8 }}>Part-Worth Utilities — "Pontos de desejo"</h3>
          <p style={{ fontSize: 14, color: "#4a473f", lineHeight: 1.65, marginBottom: 12 }}>Um número que mostra o quanto cada nível de atributo contribui para a atratividade. <strong>Positivo atrai</strong>, <strong>negativo afasta</strong>, <strong>referência = 0</strong> (ponto de partida).</p>

          <div style={{ background: "#f3ede4", borderRadius: 10, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#6b5b8a", marginBottom: 6 }}>💡 Analogia</div>
            <p style={{ fontSize: 13, color: "#4a473f" }}>Pense como um <strong>placar de atratividade</strong>. "Cupons frequentes" adiciona +1,16 pontos. "R$ 9,99" subtrai −0,93. A soma de todos os pontos dá a nota final do perfil.</p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ borderBottom: "2px solid rgba(0,0,0,.1)" }}>
                  <th style={{ textAlign: "left", padding: "8px 6px", fontSize: 11, color: "#8a8475" }}>Atributo</th>
                  <th style={{ textAlign: "left", padding: "8px 6px", fontSize: 11, color: "#8a8475" }}>Nível</th>
                  <th style={{ textAlign: "right", padding: "8px 6px", fontSize: 11, color: "#8a8475" }}>Utilidade</th>
                  <th style={{ textAlign: "center", padding: "8px 6px", fontSize: 11, color: "#8a8475" }}>Sig.</th>
                </tr>
              </thead>
              <tbody>
                {ATTRIBUTES.flatMap(attr =>
                  attr.levels.map((lev, li) => {
                    const pw = PW[attr.id][li];
                    const isRef = li === 0;
                    const sig = isRef ? "ref" : Math.abs(pw) > 0.5 ? "***" : Math.abs(pw) > 0.3 ? "**" : Math.abs(pw) < 0.1 ? "ns" : "*";
                    return (
                      <tr key={`${attr.id}-${li}`} style={{ borderBottom: "1px solid rgba(0,0,0,.04)", background: li % 2 === 0 ? "rgba(0,0,0,.01)" : "transparent" }}>
                        <td style={{ padding: "6px", fontWeight: li === 0 ? 600 : 400 }}>{li === 0 ? `${attr.icon} ${attr.name}` : ""}</td>
                        <td style={{ padding: "6px" }}>{lev}{isRef ? " (ref.)" : ""}</td>
                        <td style={{ padding: "6px", textAlign: "right", fontFamily: fontSerif, fontSize: 14, fontWeight: 600, color: isRef ? "#8a8475" : pw > 0 ? "#1a6b52" : pw < 0 ? "#c0451e" : "#8a8475" }}>
                          {isRef ? "0" : (pw >= 0 ? "+" : "") + pw.toFixed(4)}
                        </td>
                        <td style={{ padding: "6px", textAlign: "center", fontSize: 11, fontWeight: 600, color: sig === "ns" ? "#8a8475" : "#3a352d" }}>{sig}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {metricTab === "utility" && (
        <div style={S.card("#2d5a8e")}>
          <div style={S.chip("#2d5a8e")}>MÉTRICA DERIVADA</div>
          <h3 style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, marginTop: 8, marginBottom: 8 }}>Utilidade Total — "A nota final do perfil"</h3>
          <p style={{ fontSize: 14, color: "#4a473f", lineHeight: 1.65, marginBottom: 12 }}>É a <strong>soma de todas as utilidades parciais</strong>. Quanto maior, mais atrativo o perfil. É como somar os "pontos de desejo" de cada atributo para ter a nota final.</p>

          <div style={{ background: "#2b1810", borderRadius: 10, padding: "14px 20px", textAlign: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 10, letterSpacing: 2, color: "rgba(250,248,244,.4)", textTransform: "uppercase" }}>Fórmula</div>
            <div style={{ fontFamily: fontSerif, fontSize: 16, color: "#faf8f4", marginTop: 4 }}>U<sub>total</sub> = U<sub>custo</sub> + U<sub>prazo</sub> + U<sub>preço</sub> + U<sub>variedade</sub> + U<sub>benefícios</sub></div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            {[
              { name: "Premium", items: ["0", "0", "0", "+0,84", "+1,16"], total: "+2,00", share: "80,3%", col: "#1a6b52", bg: "#e8f5ef" },
              { name: "Intermediário", items: ["−0,07", "−0,65", "+0,02", "+0,54", "+0,71"], total: "+0,55", share: "18,9%", col: "#c9a84c", bg: "#fef9ef" },
              { name: "Econômico", items: ["−0,93", "−0,92", "−0,80", "0", "0"], total: "−2,66", share: "0,8%", col: "#c0451e", bg: "#fef0ed" },
            ].map(sc => (
              <div key={sc.name} style={{ background: sc.bg, borderRadius: 10, padding: "14px 12px", borderTop: `3px solid ${sc.col}` }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: sc.col, textAlign: "center", letterSpacing: 1, marginBottom: 8 }}>{sc.name.toUpperCase()}</div>
                {["Custo","Prazo","Preço","Variedade","Benefícios"].map((lb, j) => (
                  <div key={lb} style={{ display: "flex", justifyContent: "space-between", fontSize: 11, padding: "2px 0" }}>
                    <span style={{ color: "#8a8475" }}>{lb}</span>
                    <span style={{ fontFamily: fontSerif, fontWeight: 600, color: sc.col }}>{sc.items[j]}</span>
                  </div>
                ))}
                <div style={{ borderTop: `1px solid ${sc.col}33`, marginTop: 8, paddingTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontFamily: fontSerif, fontSize: 16, fontWeight: 700, color: sc.col }}>Σ = {sc.total}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: sc.col }}>→ {sc.share}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {metricTab === "or" && (
        <div style={S.card("#c0451e")}>
          <div style={S.chip("#c0451e")}>EFEITO PRÁTICO</div>
          <h3 style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, marginTop: 8, marginBottom: 8 }}>Odds Ratio — "Quantas vezes mais provável?"</h3>
          <p style={{ fontSize: 14, color: "#4a473f", lineHeight: 1.65, marginBottom: 12 }}>O <strong>multiplicador de chance</strong>. OR {'>'} 1 = aumenta a chance. OR {'<'} 1 = diminui. OR = 1 = sem efeito. É o exponencial do coeficiente: OR = e<sup>β</sup>.</p>

          <div style={{ background: "#f3ede4", borderRadius: 10, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#6b5b8a", marginBottom: 6 }}>🎲 Analogia</div>
            <p style={{ fontSize: 13, color: "#4a473f" }}>Se numa corrida com cavalos iguais cada um teria 50% de chance, um cavalo com OR = 3,19 teria vantagem de 3,19 para 1. "Para cada vez que alguém escolhe 'sem promoções', 3,19 vezes escolhem 'cupons frequentes'."</p>
          </div>

          {ODDS.map((o, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 8, marginBottom: 4, background: o.dir === "up" ? "rgba(26,107,82,.04)" : o.dir === "down" ? "rgba(192,69,30,.04)" : "rgba(0,0,0,.02)" }}>
              <span style={{ fontSize: 16 }}>{o.dir === "up" ? "🟢" : o.dir === "down" ? "🔴" : "⚪"}</span>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{o.level}</span>
              <span style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, color: o.dir === "up" ? "#1a6b52" : o.dir === "down" ? "#c0451e" : "#8a8475" }}>
                {o.dir === "up" ? `${o.or.toFixed(1)}×` : o.dir === "down" ? `÷${(1/o.or).toFixed(1)}` : `${o.or.toFixed(2)} (ns)`}
              </span>
            </div>
          ))}
        </div>
      )}

      {metricTab === "pval" && (
        <div style={S.card("#6b5b8a")}>
          <div style={S.chip("#6b5b8a")}>CONFIANÇA</div>
          <h3 style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, marginTop: 8, marginBottom: 8 }}>p-valor — "Posso confiar neste resultado?"</h3>
          <p style={{ fontSize: 14, color: "#4a473f", lineHeight: 1.65, marginBottom: 12 }}>Responde: <em>"qual a chance de eu estar vendo um efeito que não existe?"</em>. Se p {'<'} 0,05 (menos de 5% de chance de erro), o efeito é <strong>real</strong>.</p>

          <div style={{ background: "#f3ede4", borderRadius: 10, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#6b5b8a", marginBottom: 6 }}>🔍 Analogia</div>
            <p style={{ fontSize: 13, color: "#4a473f" }}>Imagine que você jogou um dado e tirou 6 cinco vezes seguidas. O p-valor pergunta: "qual a chance disso com um dado honesto?". Se é menos de 5%, o dado é viciado — o efeito é real.</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 16 }}>
            {[
              { sig: "***", desc: "p < 0,001", meaning: "Certeza altíssima", col: "#1a6b52" },
              { sig: "**", desc: "p < 0,01", meaning: "Muito confiável", col: "#2d5a8e" },
              { sig: "*", desc: "p < 0,05", meaning: "Confiável", col: "#c9a84c" },
              { sig: "ns", desc: "p > 0,05", meaning: "Não significativo", col: "#8a8475" },
            ].map(s => (
              <div key={s.sig} style={{ textAlign: "center", padding: "12px 8px", borderRadius: 10, borderTop: `3px solid ${s.col}`, background: "#fff" }}>
                <div style={{ fontFamily: fontSerif, fontSize: 20, fontWeight: 700, color: s.col }}>{s.sig}</div>
                <div style={{ fontSize: 10, color: "#8a8475" }}>{s.desc}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#4a473f", marginTop: 4 }}>{s.meaning}</div>
              </div>
            ))}
          </div>

          <p style={{ fontSize: 13, color: "#4a473f", lineHeight: 1.6 }}><strong>No nosso estudo:</strong> 8 dos 10 coeficientes são significativos. Os 2 não significativos (R$ 4,99 com p = 0,687 e +10% com p = 0,910) são informação <em>valiosa</em>: diferenças moderadas de custo e preço <strong>não afetam a escolha</strong>.</p>
        </div>
      )}

      {metricTab === "share" && (
        <div style={S.card("#8b5e3c")}>
          <div style={S.chip("#8b5e3c")}>CENÁRIOS</div>
          <h3 style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, marginTop: 8, marginBottom: 8 }}>Market Share — "Quem ganharia a competição?"</h3>
          <p style={{ fontSize: 14, color: "#4a473f", lineHeight: 1.65, marginBottom: 12 }}>Previsão de quanto cada perfil capturaria se competissem entre si. Usa a <strong>regra logit</strong>: Share = e<sup>U</sup> ÷ Σe<sup>U</sup>. Permite <strong>testar cenários antes de gastar dinheiro</strong>.</p>

          <p style={{ fontSize: 13, color: "#4a473f", lineHeight: 1.6 }}><strong>Por que a diferença é tão grande?</strong> A função exponencial amplifica: +2,00 → e² ≈ 7,4 mas −2,66 → e⁻²·⁶⁶ ≈ 0,07. Uma diferença "pequena" de 4,66 pontos de utilidade gera dominância de 80% vs. 0,8%. Experimente no <strong>Simulador</strong>!</p>

          <div style={{ textAlign: "center", marginTop: 16 }}>
            <button onClick={() => setSection("simulator")} style={{ padding: "10px 24px", fontSize: 13, fontWeight: 600, fontFamily: font, color: "#fff", background: "#8b5e3c", border: "none", borderRadius: 24, cursor: "pointer" }}>Ir para o Simulador →</button>
          </div>
        </div>
      )}

      {metricTab === "r2" && (
        <div style={S.card("#0f8b8d")}>
          <div style={S.chip("#0f8b8d")}>AJUSTE</div>
          <h3 style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, marginTop: 8, marginBottom: 8 }}>Pseudo R² — "O modelo funciona?"</h3>
          <p style={{ fontSize: 14, color: "#4a473f", lineHeight: 1.65, marginBottom: 12 }}>Mede o quanto o modelo explica as escolhas vs. chute aleatório (50/50). Em modelos de escolha, <strong>0,10 a 0,40 é bom</strong>. Nosso valor: <strong>0,1214</strong>.</p>

          <div style={{ background: "#f3ede4", borderRadius: 10, padding: "14px 16px", marginBottom: 14 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#0f8b8d", marginBottom: 6 }}>⚖️ Analogia</div>
            <p style={{ fontSize: 13, color: "#4a473f" }}>O LL é a nota da prova. AIC e BIC são a nota ajustada pela dificuldade — se dois alunos tiraram a mesma nota, quem usou menos questões foi mais eficiente. AIC e BIC premiam modelos que explicam bem <em>com menos variáveis</em>.</p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
            {[["Pseudo R²", "0,1214", "0,10–0,40 = bom"], ["AIC", "953,03", "Menor = melhor"], ["BIC", "999,44", "Penaliza complexidade"]].map(([t, v, d]) => (
              <div key={t} style={{ background: "rgba(15,139,141,.06)", borderRadius: 10, padding: "14px", textAlign: "center" }}>
                <div style={{ fontSize: 11, color: "#8a8475", fontWeight: 600 }}>{t}</div>
                <div style={{ fontFamily: fontSerif, fontSize: 22, fontWeight: 700, color: "#0f8b8d" }}>{v}</div>
                <div style={{ fontSize: 11, color: "#6b6560" }}>{d}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // ── SIMULATOR ─────────────────────────────────────────
  const renderSimulator = () => (
    <div>
      <h2 style={S.secTitle}>Simulador de Market Share</h2>
      <p style={S.body}>Monte dois perfis de delivery e veja quem ganha a competição. Ajuste os atributos e observe como cada mudança impacta o market share em tempo real.</p>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {[{ label: "Seu App", profile: simProfile, setProfile: setSimProfile, color: "#1a6b52", share: simShare, u: simU },
          { label: "Concorrente", profile: simCompetitor, setProfile: setSimCompetitor, color: "#c0451e", share: compShare, u: compU }].map(({ label, profile, setProfile, color, share, u }) => (
          <div key={label} style={{ ...S.card(color) }}>
            <div style={{ fontFamily: fontSerif, fontSize: 16, fontWeight: 700, marginBottom: 12, color }}>{label}</div>
            {ATTRIBUTES.map((attr, ai) => (
              <div key={attr.id} style={{ marginBottom: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#8a8475", marginBottom: 4 }}>{attr.icon} {attr.name}</div>
                <div style={{ display: "flex", gap: 4 }}>
                  {attr.levels.map((lev, li) => (
                    <button key={li} onClick={() => {
                      const np = [...profile];
                      np[ai] = li;
                      setProfile(np);
                    }}
                    style={{ flex: 1, padding: "6px 4px", fontSize: 11, fontFamily: font, fontWeight: profile[ai] === li ? 600 : 400, color: profile[ai] === li ? "#fff" : "#6b6560", background: profile[ai] === li ? color : "rgba(0,0,0,.04)", border: "none", borderRadius: 6, cursor: "pointer", transition: "all .15s" }}>
                      {lev}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div style={{ borderTop: "1px solid rgba(0,0,0,.06)", paddingTop: 12, marginTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 11, color: "#8a8475" }}>Utilidade Total</div>
                <div style={{ fontFamily: fontSerif, fontSize: 18, fontWeight: 700, color }}>{u >= 0 ? "+" : ""}{u.toFixed(2)}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, color: "#8a8475" }}>Market Share</div>
                <div style={{ fontFamily: fontSerif, fontSize: 28, fontWeight: 700, color }}>{share.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Visual share bar */}
      <div style={{ marginTop: 16, borderRadius: 10, overflow: "hidden", display: "flex", height: 44 }}>
        <div style={{ width: `${simShare}%`, background: "#1a6b52", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 14, fontWeight: 700, fontFamily: fontSerif, transition: "width .4s ease", minWidth: simShare > 5 ? "auto" : 30 }}>
          {simShare.toFixed(0)}%
        </div>
        <div style={{ width: `${compShare}%`, background: "#c0451e", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 14, fontWeight: 700, fontFamily: fontSerif, transition: "width .4s ease", minWidth: compShare > 5 ? "auto" : 30 }}>
          {compShare.toFixed(0)}%
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#8a8475", marginTop: 4 }}>
        <span>Seu App</span>
        <span>Concorrente</span>
      </div>

      {/* Tips */}
      <div style={{ ...S.card("#c9a84c"), marginTop: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#c9a84c", marginBottom: 8 }}>💡 Experimente</div>
        <div style={{ fontSize: 13, color: "#4a473f", lineHeight: 1.65 }}>
          Mude "Sem promoções" para "Cupons frequentes" e veja o market share pular. Depois troque "Grátis" por "R$ 9,99" e observe a queda. O simulador calcula em tempo real usando a fórmula logit com os coeficientes reais da pesquisa.
        </div>
      </div>
    </div>
  );

  // ── MAIN RENDER ───────────────────────────────────────
  return (
    <div style={S.page}>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&display=swap" rel="stylesheet" />
      <div ref={topRef} />
      <div style={S.nav}>
        {SECTIONS.map(sec => (
          <button key={sec.id} onClick={() => setSection(sec.id)} style={S.navBtn(section === sec.id)}>
            {sec.label}
          </button>
        ))}
      </div>
      {section === "intro" && renderIntro()}
      {section === "demo" && renderDemo()}
      {section === "results" && renderResults()}
      {section === "metrics" && renderMetrics()}
      {section === "simulator" && renderSimulator()}

      <div style={{ textAlign: "center", marginTop: 30, fontSize: 11, color: "#8a8475" }}>
        Choice-Based Conjoint Analysis · McFadden (1974) · Dados: N=32, Março 2026
      </div>
    </div>
  );
}
