# 🎯 Conjoint Analysis: Guia Interativo

**Um guia visual e interativo sobre Choice-Based Conjoint (CBC) / Discrete Choice Experiment (DCE)** — com exemplos reais de uma pesquisa sobre preferências de consumidores em apps de delivery de alimentos (N = 32).

## 📋 O que é este projeto?

Este repositório contém um **widget educacional interativo** que explica a técnica de Conjoint Analysis de forma acessível para leigos, usando dados reais de pesquisa como exemplo.

### Funcionalidades

| Seção | Descrição |
|-------|-----------|
| **O que é?** | Explicação visual da técnica, atributos e níveis |
| **Experimente** | Simulação interativa de um choice task real (6 rounds) |
| **Resultados** | Importância relativa, atrativos, repulsores e achados |
| **Métricas** | Part-Worths, Utilidade Total, Odds Ratio, p-valor, Market Share, Pseudo R² |
| **Simulador** | Monte perfis de delivery e veja o market share em tempo real |

### Dados do estudo

- **32 respondentes** avaliaram **383 choice sets**
- **5 atributos**: Taxa de entrega, Prazo, Preço vs. restaurante, Variedade, Promoções
- **3 níveis por atributo** (15 níveis no total)
- **8 de 10 coeficientes** estatisticamente significativos (p < 0,05)

## 🚀 Como usar

### Opção 1: Abrir diretamente

Abra o arquivo `index.html` no navegador.

### Opção 2: GitHub Pages

1. Faça fork deste repositório
2. Vá em Settings → Pages → Source: `main` / `/ (root)`
3. Acesse em `https://seu-usuario.github.io/conjoint-guide/`

### Opção 3: Como componente React

Copie o arquivo `conjoint_guide_widget.jsx` para seu projeto React.

```jsx
import ConjointGuide from './conjoint_guide_widget';

function App() {
  return <ConjointGuide />;
}
```

## 📊 Métricas explicadas

| Métrica | Pergunta que responde |
|---------|----------------------|
| Part-Worth Utilities | "Quanto cada nível atrai ou afasta?" |
| Utilidade Total | "Qual a nota final deste perfil?" |
| Importância Relativa | "Qual atributo pesa mais na decisão?" |
| Odds Ratio | "Quantas vezes mais provável?" |
| p-valor | "Posso confiar neste resultado?" |
| Market Share | "Quem ganharia a competição?" |
| Pseudo R² | "O modelo funciona bem?" |

## 📚 Referências

- Green, P. E., & Srinivasan, V. (1978). Conjoint analysis in consumer research. *Journal of Consumer Research*, 5(2), 103–123.
- McFadden, D. (1974). Conditional logit analysis of qualitative choice behavior.
- Orme, B. K. (2010). *Getting Started with Conjoint Analysis* (2nd ed.).
- Train, K. E. (2009). *Discrete Choice Methods with Simulation* (2nd ed.).

## 👨‍🏫 Contexto acadêmico

Material desenvolvido para fins didáticos no âmbito do PPGA/PPGP — Universidade Nove de Julho (UNINOVE).

---

*Gerado em Maio 2026*
