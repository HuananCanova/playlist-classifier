import React from "react";
import { motion } from "motion/react";
import { SPRING } from "./motion.jsx";

/**
 * Tooltip HTML posicionado sobre um gráfico SVG. Fica dentro do contêiner do
 * gráfico e troca de lado perto da borda direita em vez de vazar da tela.
 *
 * Uma âncora invisível segue o ponto numa mola: de uma faixa para a vizinha o
 * tooltip desliza em vez de pular. O cartão dentro dela cuida do lado e da
 * entrada (CSS), para a mola não brigar com o deslocamento do lado.
 */
export default function ChartTooltip({ x, y, width, children, visible = true }) {
  if (!visible) return null;
  const flip = x > width - 220;
  return (
    <motion.div
      className="viz-tooltip-anchor"
      initial={{ x, y }}
      animate={{ x, y }}
      transition={SPRING}
      role="presentation"
    >
      <div className={`viz-tooltip${flip ? " viz-tooltip-flip" : ""}`}>{children}</div>
    </motion.div>
  );
}
