import React, { useId } from "react";
import { SERIES } from "../../charts/chartKit.js";
import styles from "./BrandMark.module.css";

/*
 * A marca do Playlist Classifier em dois tamanhos, desenhada com as cores de
 * SERIES (verde, violeta, âmbar) para o logo e os gráficos serem uma coisa só.
 * O ícone oficial é public/favicon.svg (aba do navegador e navbar); o ícone de
 * app é public/app-icon.svg. Só o herói é desenhado aqui, por ser grande demais
 * para o favicon e ter ondas cheias em vez de traços.
 */

const GREEN = "#1ed760"; // o verde da marca (--green); SERIES[0] é o mesmo tom escurecido para gráfico
const [, VIOLET, , , AMBER] = SERIES;

/** Marca pequena, para a navbar: o próprio favicon, para os dois nunca divergirem. */
export function BrandMark({ size = 26, className = "" }) {
  return <img className={className} src="/favicon.svg" width={size} height={size} alt="" aria-hidden="true" />;
}

// Ondas cheias do hero, na grade de 200: cada uma fecha embaixo e o círculo
// interno recorta. A ordem é a do desenho — a violeta baixa fica na frente.
const HERO_WAVES = [
  { color: GREEN, opacity: 0.95, d: "M30 135C42 120 52 112 62 122C70 100 78 62 88 62C98 62 104 104 116 130C124 146 136 150 172 150V172H30Z" },
  { color: VIOLET, opacity: 0.9, d: "M88 140C102 128 110 84 122 84C134 84 138 120 150 130C158 136 166 138 172 138V172H88Z" },
  { color: AMBER, opacity: 0.9, d: "M106 142C120 126 130 106 142 106C154 106 160 122 172 128V172H106Z" },
  { color: VIOLET, opacity: 0.6, d: "M30 148C44 136 56 126 70 128C84 130 92 148 106 150C120 152 128 142 140 140C152 138 164 146 172 152V172H30Z" },
];

/**
 * Marca grande, para heróis (login, estados vazios): anéis com brilho em volta
 * de ondas translúcidas que se sobrepõem, como as camadas do blend de gêneros.
 * Estática de propósito — nos gráficos só a música mexe as coisas.
 */
export function BrandHero({ size = 120, className = "" }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      className={`${styles.hero} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <circle cx="100" cy="100" r="66" />
        </clipPath>
        {HERO_WAVES.map((w, i) => (
          <linearGradient key={i} id={`${id}-w${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.3" stopColor={w.color} stopOpacity={w.opacity} />
            <stop offset="1" stopColor={w.color} stopOpacity="0" />
          </linearGradient>
        ))}
        <filter id={`${id}-glow`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g fill="none" stroke={GREEN} strokeLinecap="round" filter={`url(#${id}-glow)`}>
        <circle cx="100" cy="100" r="88" strokeWidth="8" pathLength="100" strokeDasharray="84 16" transform="rotate(-20 100 100)" />
        <circle cx="100" cy="100" r="74" strokeWidth="5" pathLength="100" strokeDasharray="76 24" transform="rotate(150 100 100)" opacity="0.8" />
      </g>

      <g clipPath={`url(#${id}-clip)`}>
        {HERO_WAVES.map((w, i) => (
          <path key={i} className={styles.wave} d={w.d} fill={`url(#${id}-w${i})`} />
        ))}
      </g>
    </svg>
  );
}
