import React, { useEffect, useRef } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import { usePlayer } from "../PlayerContext.jsx";

/*
 * Movimento comum a todos os gráficos. A regra: a entrada conta a história do
 * dado (a linha percorre a playlist, a coluna sobe do zero), a troca de dado
 * desliza em vez de pular, e nada se mexe sozinho a não ser a música tocando.
 * Com "reduzir movimento" ligado, tudo chega pronto.
 */

// Mesma curva de --ease-out em index.css.
export const EASE = [0.2, 0.7, 0.2, 1];

// Mola para posições (mira, pontos, tooltip): chega rápido, sem quicar demais.
export const SPRING = { type: "spring", stiffness: 260, damping: 28, mass: 0.8 };

// Troca de forma de um caminho — mola em `d` faria a curva passar do ponto.
export const MORPH = { duration: 0.6, ease: EASE };

/*
 * Passagem de tela de espera para conteúdo, para usar dentro de um
 * <AnimatePresence mode="wait" custom={{ quick, reduced }}>: a saída da espera
 * termina antes de o conteúdo entrar, então os dois nunca se sobrepõem.
 *
 * `custom` chega às variantes na hora da saída (o filho que sai guarda as props
 * antigas, então é por aqui que dá para mudar a saída de última hora):
 *   quick    os dados chegaram na hora (cache): sai sem encenar nada
 *   reduced  "reduzir movimento": só opacidade, sem escala nem desfoque
 *
 * HANDOFF_HOLD é a pausa com a espera completa na tela ("Pronto") antes de sair.
 */
export const HANDOFF_HOLD = 0.22;

export const waitVariants = {
  hidden: { opacity: 0 },
  // filter explícito: a saída interpola de blur(0px), não de "none".
  shown: { opacity: 1, filter: "blur(0px)", transition: { duration: 0.3, ease: EASE } },
  exit: ({ quick = false, reduced = false } = {}) =>
    quick
      ? { opacity: 0, transition: { duration: 0 } }
      : reduced
        ? { opacity: 0, transition: { duration: 0.25, ease: EASE, delay: HANDOFF_HOLD } }
        : {
            opacity: 0,
            scale: 0.96,
            y: -6,
            filter: "blur(4px)",
            transition: { duration: 0.48, ease: EASE, delay: HANDOFF_HOLD },
          },
};

// Mesma entrada do antigo .page-enter (index.css), agora encadeada à saída da espera.
export const pageVariants = {
  hidden: { opacity: 0, y: 10 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.2, ease: EASE } },
};

/** Transição que vira instantânea com "reduzir movimento". */
export function useChartTransition(transition = SPRING) {
  return useReducedMotion() ? { duration: 0 } : transition;
}

/**
 * Caminho que se desenha da esquerda para a direita quando `shown` vira true e,
 * depois, desliza para a nova forma quando `d` muda. Só funciona como morfose
 * se as duas formas tiverem o mesmo número de pontos — senão troca de vez.
 */
export function DrawPath({ d, shown, delay = 0, duration = 1.6, ...rest }) {
  const reduced = useReducedMotion();
  return (
    <motion.path
      {...rest}
      initial={{ d, pathLength: reduced ? 1 : 0 }}
      animate={{ d, pathLength: shown ? 1 : 0 }}
      transition={
        reduced
          ? { duration: 0 }
          : { d: MORPH, pathLength: { duration, ease: EASE, delay: shown ? delay : 0 } }
      }
    />
  );
}

/** Caminho que só desliza para a nova forma quando `d` muda. */
export function TweenPath({ d, ...rest }) {
  const transition = useChartTransition(MORPH);
  return <motion.path {...rest} initial={false} animate={{ d }} transition={transition} />;
}

/** Número que conta do zero até `value` quando `start` vira true. */
export function CountUp({ value, start = true, format = (v) => Math.round(v).toLocaleString("pt-BR"), duration = 1.1 }) {
  const ref = useRef(null);
  const from = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!start) {
      el.textContent = format(0);
      return;
    }
    if (reduced) {
      el.textContent = format(value);
      from.current = value;
      return;
    }
    const controls = animate(from.current, value, {
      duration,
      ease: EASE,
      onUpdate: (v) => {
        el.textContent = format(v);
      },
    });
    from.current = value;
    return () => controls.stop();
    // `format` costuma ser uma função nova a cada render; o valor é o que importa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, start, reduced, duration]);

  return <span ref={ref}>{format(start ? value : 0)}</span>;
}

/**
 * CountUp para textos já formatados ("85%", "8,5%", "128"): conta a parte
 * numérica e mantém o resto. Texto sem número aparece como está.
 */
export function CountUpText({ text, start = true }) {
  const m = /^(\d+(?:[.,]\d+)?)(.*)$/.exec(String(text));
  if (!m) return <>{text}</>;
  const decimals = m[1].includes(",") || m[1].includes(".") ? m[1].split(/[.,]/)[1].length : 0;
  const value = parseFloat(m[1].replace(",", "."));
  const suffix = m[2];
  const format = (v) =>
    `${v.toLocaleString("pt-BR", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;
  return <CountUp value={value} start={start} format={format} />;
}

/**
 * Faz o gráfico respirar com a prévia que está tocando. A cada quadro lê o
 * AnalyserNode do player e escreve em variáveis CSS do elemento:
 *   --pulse  energia geral (0–1)    --low  graves    --mid  médios    --high  agudos
 * Escreve em CSS, não em estado: o React não renderiza de novo a cada quadro.
 * Fica parado (tudo em 0) sem música, com a aba escondida ou com "reduzir
 * movimento". `active` deixa o gráfico ligar só quando a faixa dele toca.
 */
export function useAudioPulse(ref, active = true) {
  const { analyserRef, playing } = usePlayer();
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reset = () => {
      for (const v of ["--pulse", "--low", "--mid", "--high"]) el.style.setProperty(v, "0");
    };
    if (!active || !playing || reduced) {
      reset();
      return;
    }

    let raf = 0;
    let freq = null;
    // Médias móveis: o analisador já suaviza, mas um pouco mais tira o tremido.
    const level = { pulse: 0, low: 0, mid: 0, high: 0 };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const analyser = analyserRef.current;
      if (!analyser || document.hidden) return;
      if (!freq || freq.length !== analyser.frequencyBinCount) freq = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(freq);

      const binHz = analyser.context.sampleRate / 2 / freq.length;
      const band = (lo, hi) => {
        const a = Math.max(0, Math.floor(lo / binHz));
        const b = Math.min(freq.length, Math.ceil(hi / binHz));
        let sum = 0;
        for (let i = a; i < b; i++) sum += freq[i];
        return b > a ? sum / (b - a) / 255 : 0;
      };
      // Mesmas fronteiras das bandas em audioAnalysis: 250 Hz e 4 kHz.
      const next = { low: band(20, 250), mid: band(250, 4000), high: band(4000, 16000) };
      next.pulse = next.low * 0.55 + next.mid * 0.35 + next.high * 0.1;

      for (const k of Object.keys(level)) {
        level[k] += (next[k] - level[k]) * 0.35;
        el.style.setProperty(`--${k}`, level[k].toFixed(3));
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      reset();
    };
  }, [ref, active, playing, reduced, analyserRef]);
}
