import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import SoundRibbon from "./SoundRibbon.jsx";
import { EASE } from "../charts/motion.jsx";

// As etapas na ordem em que o backend trabalha. O backend não manda progresso,
// então a etapa segue a barra estimada: `from` é o ponto da barra (0–100) em
// que ela começa.
const STEPS = [
  { from: 0, label: "Buscando faixas no Spotify" },
  { from: 22, label: "Analisando tags no Last.fm" },
  { from: 58, label: "Calculando subgêneros" },
  { from: 82, label: "Montando os gráficos" },
];

// Frases de bastidor, com alguma licença editorial — o texto secundário.
const PHRASES = [
  "Contando as faixas nos dedos…",
  "Consultando a comunidade faixa por faixa…",
  "Separando rock de rock progressivo (tarefa delicada)…",
  "Discutindo se isso aqui é indie mesmo…",
  "Fingindo saber a diferença entre house e deep house…",
  "Traduzindo “vibe” para taxonomia musical…",
  "Empilhando subgêneros que ninguém pediu…",
  "Julgando seu gosto musical — com carinho…",
  "Procurando aquela faixa que você não assume que ouve…",
  "Só mais um pouquinho, o Last.fm está pensando…",
];

const PHRASE_MS = 3200;
const TICK_MS = 200;
// A barra andando (um passo a cada tique) e a barra fechando em 100% no fim.
const CREEP = { duration: 0.25, ease: "easeOut" };
const CLOSE = { duration: 0.38, ease: EASE };
// Se a análise chegar antes disso (veio do cache), não há o que encenar.
const INSTANT_MS = 450;

/**
 * Tela de espera da análise. `done` vira true quando os dados chegaram; o
 * loader fecha a barra em 100%, mostra "Pronto" e, quando a barra termina de
 * fechar, chama `onFinished(quick)`. A saída em si é da página, com
 * `waitVariants` (charts/motion.jsx) num AnimatePresence — `quick` diz que os
 * dados vieram na hora e a saída deve ser seca.
 */
export default function AnalysisLoader({ done = false, onFinished }) {
  const [phrase, setPhrase] = useState(0);
  const [progress, setProgress] = useState(6);
  const [finished, setFinished] = useState(false);
  const started = useRef(Date.now());
  const rootRef = useRef(null);
  const reported = useRef(false);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const report = (quick) => {
    if (reported.current) return;
    reported.current = true;
    finishedRef.current?.(quick);
  };

  // Centraliza na viewport, não no espaço que sobra: mede quanto da tela fica
  // acima do loader (navbar, link de voltar) e devolve o mesmo embaixo.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      el.style.setProperty("--loader-offset", `${Math.round(top)}px`);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => setPhrase((p) => (p + 1) % PHRASES.length), PHRASE_MS);
    return () => clearInterval(id);
  }, [finished]);

  useEffect(() => {
    if (finished) return;
    const id = setInterval(() => {
      const elapsed = (Date.now() - started.current) / 1000;
      // Aproximação assintótica — rápida no começo, nunca chega a 100%.
      // Para antes do fim: a barra só fecha quando os dados chegam de fato.
      setProgress(Math.min(94, 100 * (1 - Math.exp(-elapsed / 6))));
    }, TICK_MS);
    return () => clearInterval(id);
  }, [finished]);

  useEffect(() => {
    if (!done || finished) return;
    if (Date.now() - started.current < INSTANT_MS) {
      report(true);
      return;
    }
    setProgress(100);
    setFinished(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  const stepIndex = finished ? STEPS.length - 1 : STEPS.findLastIndex((s) => progress >= s.from);
  const stepLabel = finished ? "Pronto" : STEPS[stepIndex].label;

  return (
    <div ref={rootRef} className={`analysis-loader${finished ? " is-finished" : ""}`}>
      <div className="loader-stage">
        <SoundRibbon
          className="loader-ribbon"
          lines={18}
          height={300}
          speed={2.2}
          drift={0.035}
          energy={progress / 100}
        />

        <div className="loader-step" aria-live="polite">
          <span className="loader-step-count">
            {finished ? "Análise concluída" : `Etapa ${stepIndex + 1} de ${STEPS.length}`}
          </span>
          <span className="loader-step-label" key={stepLabel}>
            {stepLabel}
          </span>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          aria-valuetext={`${stepLabel} — ${Math.round(progress)}%`}
          aria-label="Progresso da análise"
        >
          {/* A barra fechando é o gatilho da saída: só quando ela chega a 100%
              a página começa a trocar de tela. */}
          <motion.div
            className="progress-fill"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={finished ? CLOSE : CREEP}
            onAnimationComplete={() => finished && report(false)}
          />
          {/* Marcas onde cada etapa começa. */}
          {STEPS.slice(1).map((s) => (
            <span
              key={s.from}
              className={`progress-tick${progress >= s.from ? " is-passed" : ""}`}
              style={{ left: `${s.from}%` }}
              aria-hidden="true"
            />
          ))}
        </div>

        <p className="loader-phrase muted" key={finished ? "done" : phrase}>
          {finished ? "Abrindo sua playlist…" : PHRASES[phrase]}
        </p>
        <p className="loader-hint">
          Playlists grandes levam alguns segundos. Depois disso a análise fica guardada e abre
          na hora.
        </p>
      </div>
    </div>
  );
}
