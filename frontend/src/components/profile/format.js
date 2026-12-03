/*
 * Formatação e leituras do perfil, compartilhadas pelas seções da página.
 */

export const nf = new Intl.NumberFormat("pt-BR");
export const dateFmt = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });

export function hours(ms) {
  const h = ms / 3_600_000;
  return h >= 10 ? `${nf.format(Math.round(h))} h` : `${h.toFixed(1).replace(".", ",")} h`;
}

export function decimal(v) {
  return v.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

// Número efetivo (gêneros, artistas) dito como quantidade: "196,3 artistas"
// sugere uma precisão que a medida não tem, e ninguém tem 0,3 de artista.
export function effective(v) {
  return `≈${nf.format(Math.max(1, Math.round(v)))}`;
}

// "~18 h" / "~25 min", e o horário em que libera.
export function blockText(seconds) {
  const until = new Date(Date.now() + seconds * 1000);
  const span = seconds >= 5400 ? `~${Math.round(seconds / 3600)} h` : `~${Math.max(1, Math.ceil(seconds / 60))} min`;
  const at = until.toLocaleString("pt-BR", {
    weekday: until.toDateString() === new Date().toDateString() ? undefined : "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${span} (até ${at})`;
}

// ── as leituras: o número vira uma frase sobre a pessoa ──────────────────────
//
// Cada escala tem duas formas do mesmo juízo: a frase, que é o que o cartão
// mostra abaixo do número, e a palavra, curta o bastante para caber grifada no
// meio do retrato. Escrever as duas à mão evita o grifo de meia linha que sai
// de encurtar a frase na marra.

export const VARIETY = [
  [12, "Um gosto que não cabe numa prateleira", "muito eclético"],
  [7, "Eclético, com vários centros", "eclético"],
  [4, "Variado, em torno de alguns estilos", "variado"],
  [0, "Focado em poucos estilos", "focado"],
];

export const POPULARITY = [
  [65, "Quase tudo que você ouve, muita gente ouve", "bem mainstream"],
  [45, "Mais conhecido do que obscuro", "mais pop que obscuro"],
  [25, "Entre o hit e o garimpo", "entre o hit e o garimpo"],
  [0, "Garimpo fundo, longe das paradas", "de garimpo fundo"],
];

export const LOYALTY = [
  [120, "Você raramente volta ao mesmo artista"],
  [40, "Muita gente diferente, poucos favoritos fixos"],
  [15, "Um punhado de artistas sustenta o acervo"],
  [0, "Você volta sempre aos mesmos"],
];

export const TEMPO = [
  [160, "Frenético", "frenético"],
  [135, "Acelerado", "acelerado"],
  [115, "Dançante", "dançante"],
  [90, "Moderado", "moderado"],
  [0, "Lento", "lento"],
];

/** A primeira linha cujo piso o valor alcança. As tabelas vêm do maior ao menor. */
export function reading(table, value) {
  return table.find(([floor]) => value >= floor) ?? table[table.length - 1];
}

/** A década com mais faixas, ou null sem décadas. */
export function topDecadeOf(decades) {
  return decades.reduce((a, b) => (b.count > (a?.count ?? -1) ? b : a), null);
}
