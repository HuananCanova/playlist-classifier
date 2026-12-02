import React, { useEffect, useId, useRef } from "react";
import { prefersReducedMotion } from "../charts/chartKit.js";

const SAMPLES = 72;

// Cores das cristas: verde em repouso, puxando para violeta (--chart-2) nas
// encostas e âmbar (--chart-5, clareado) no pico conforme `energy` sobe.
const GREEN = [0x1e, 0xd7, 0x60]; // --green
const PALE = [0xb8, 0xf5, 0xcd]; // --green-pale
const VIOLET = [0x90, 0x85, 0xe9]; // --chart-2
const AMBER = [0xf0, 0xb4, 0x4c]; // --chart-5 clareado para ler em fundo escuro
const TINT_MAX = 0.65;

const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;

/**
 * Relevo de linhas de onda — várias formas de onda empilhadas em perspectiva,
 * cada uma encobrindo a de trás, formando uma superfície que respira devagar.
 *
 * É decorativo (aria-hidden). Anima escrevendo o atributo `d` direto no DOM,
 * sem re-render do React; para quando a aba some ou quando o sistema pede
 * menos movimento, e aí desenha um único quadro parado.
 *
 * - `drift`: quanto o pico de cada camada passeia para os lados (fração da
 *   largura). 0 mantém o relevo simétrico em torno do centro.
 * - `energy` (0–1): amplitude um pouco maior e cristas tingidas de
 *   violeta/âmbar. Lido por ref, então mudar o valor não reinicia a animação; o
 *   quadro segue o alvo suavemente.
 */
export default function SoundRibbon({
  lines = 30,
  width = 1000,
  height = 420,
  className = "",
  speed = 1,
  drift = 0.16,
  energy = 0,
}) {
  const pathsRef = useRef([]);
  const svgRef = useRef(null);
  const stopsRef = useRef({});
  const energyRef = useRef(energy);
  energyRef.current = energy;
  const uid = useId().replace(/:/g, "");

  useEffect(() => {
    const paths = pathsRef.current;
    const gap = (height * 0.62) / lines;
    const top = height * 0.3;
    let shown = energyRef.current; // valor exibido, persegue o alvo
    let lastTint = -1;

    function paintStops(e) {
      const k = Math.round(e * TINT_MAX * 100) / 100;
      if (k === lastTint) return;
      lastTint = k;
      const { side1, mid, side2 } = stopsRef.current;
      side1?.setAttribute("stop-color", mix(GREEN, VIOLET, k));
      side2?.setAttribute("stop-color", mix(GREEN, VIOLET, k));
      mid?.setAttribute("stop-color", mix(PALE, AMBER, k));
    }

    function frame(t) {
      shown += (energyRef.current - shown) * 0.08;
      const gain = 1 + 0.22 * shown;
      paintStops(shown);
      for (let j = 0; j < lines; j++) {
        const depth = j / (lines - 1); // 0 = fundo, 1 = frente
        const base = top + j * gap;
        // O relevo é mais alto no meio das camadas, como um monte visto de lado.
        const envelope = Math.sin(Math.PI * (0.15 + depth * 0.8));
        const center = 0.5 + drift * Math.sin(t * 0.00011 * speed + depth * 2.2);
        let d = "";
        for (let s = 0; s <= SAMPLES; s++) {
          const u = s / SAMPLES;
          const bump = Math.exp(-(((u - center) / 0.2) ** 2));
          const ripple =
            0.55 +
            0.3 * Math.sin(u * 17 + t * 0.0009 * speed + j * 0.45) +
            0.15 * Math.sin(u * 41 - t * 0.0014 * speed + j * 0.8);
          const y = base - bump * envelope * height * 0.36 * ripple * gain;
          d += `${s === 0 ? "M" : "L"}${(u * width).toFixed(1)},${y.toFixed(1)}`;
        }
        const el = paths[j];
        if (!el?.fill || !el?.line) continue;
        el.fill.setAttribute("d", `${d}L${width},${height}L0,${height}Z`);
        el.line.setAttribute("d", d);
      }
    }

    if (prefersReducedMotion()) {
      // Sem movimento contínuo, mas a cor ainda acompanha o progresso — redesenha
      // um quadro parado a cada meio segundo.
      shown = energyRef.current;
      frame(4000);
      const id = setInterval(() => {
        shown = energyRef.current;
        frame(4000);
      }, 500);
      return () => clearInterval(id);
    }

    let raf = 0;
    let last = 0;
    let visible = true;
    const obs = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    if (svgRef.current) obs.observe(svgRef.current);

    const loop = (t) => {
      // ~30 quadros por segundo bastam para um movimento tão lento.
      if (visible && !document.hidden && t - last > 33) {
        frame(t);
        last = t;
      }
      raf = requestAnimationFrame(loop);
    };
    frame(0);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, [lines, width, height, speed, drift]);

  const stop = (name) => (el) => {
    stopsRef.current[name] = el;
  };

  return (
    <svg
      ref={svgRef}
      className={`ribbon ${className}`}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* userSpaceOnUse: o degradê é medido no SVG inteiro, não na caixa de
            cada linha, então o centro da cor é o centro da malha. */}
        <linearGradient id={`stroke-${uid}`} gradientUnits="userSpaceOnUse" x1="0" x2={width} y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--green-dark)" }} stopOpacity="0" />
          <stop ref={stop("side1")} offset="0.3" stopColor={mix(GREEN, VIOLET, 0)} />
          <stop ref={stop("mid")} offset="0.5" stopColor={mix(PALE, AMBER, 0)} />
          <stop ref={stop("side2")} offset="0.7" stopColor={mix(GREEN, VIOLET, 0)} />
          <stop offset="1" style={{ stopColor: "var(--green-dark)" }} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`glow-${uid}`} cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" style={{ stopColor: "var(--green-deep)" }} stopOpacity="0.5" />
          <stop offset="1" style={{ stopColor: "var(--green-deep)" }} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={width / 2} cy={height * 0.62} rx={width * 0.42} ry={height * 0.4} fill={`url(#glow-${uid})`} />
      {Array.from({ length: lines }).map((_, j) => {
        const depth = j / (lines - 1);
        return (
          <g key={j}>
            <path
              ref={(el) => {
                pathsRef.current[j] = { ...(pathsRef.current[j] || {}), fill: el };
              }}
              className="ribbon-occlude"
            />
            <path
              ref={(el) => {
                pathsRef.current[j] = { ...(pathsRef.current[j] || {}), line: el };
              }}
              fill="none"
              stroke={`url(#stroke-${uid})`}
              strokeWidth={0.8 + depth * 1.1}
              strokeOpacity={0.25 + depth * 0.75}
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
