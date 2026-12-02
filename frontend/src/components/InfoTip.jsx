import React, { useEffect, useId, useRef, useState } from "react";

/**
 * Um "i" discreto ao lado de um título, com a nota de método num balão. Para
 * tirar do rodapé o texto que explica como ler o gráfico sem perdê-lo.
 *
 * Abre com o mouse por cima, com o foco do teclado e com um toque (onde não há
 * hover); fecha ao sair, com Esc ou com um toque fora. O texto fica sempre no
 * DOM e ligado ao botão por aria-describedby, então o leitor de tela o lê ao
 * focar, aberto ou não.
 */
export default function InfoTip({ label = "Como ler este gráfico", children }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (!ref.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className="info-tip" ref={ref} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        className="info-tip-btn"
        aria-label={label}
        aria-describedby={id}
        aria-expanded={open}
        // Abrir, não alternar: o clique do mouse chega depois do foco, que já abriu.
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <circle cx="7" cy="7" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="7" cy="4.1" r="0.85" fill="currentColor" />
          <path d="M7 6.2v4.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      </button>
      <span role="tooltip" id={id} className={`info-tip-pop${open ? " is-open" : ""}`}>
        {children}
      </span>
    </span>
  );
}
