import React from "react";
import { pct } from "../../charts/chartKit.js";
import { LOYALTY, POPULARITY, TEMPO, VARIETY, effective, nf, reading, topDecadeOf } from "./format.js";
import styles from "./FacetGrid.module.css";

export { styles as facetStyles };

/**
 * Uma faceta do gosto: o rótulo do eixo, a leitura em palavras e o número que
 * a sustenta. O valor grande é uma frase, não um número solto — "garimpo
 * fundo" diz mais que "23 de 100", e o número fica logo abaixo para quem quiser.
 */
function Facet({ kicker, value, sub, hint, spectrum, swatch }) {
  return (
    <div className={styles.facet} title={hint}>
      <span className={styles.kicker}>{kicker}</span>
      <span className={styles.value}>
        {swatch && <span className={`viz-swatch ${styles.swatch}`} style={{ background: swatch }} aria-hidden="true" />}
        {value}
      </span>
      {spectrum && (
        <span className={styles.spectrum} aria-hidden="true">
          <span className={styles.spectrumTrack}>
            <span className={styles.spectrumDot} style={{ left: `${Math.max(0, Math.min(1, spectrum.value)) * 100}%` }} />
          </span>
          <span className={styles.spectrumEnds}>
            <span>{spectrum.ends[0]}</span>
            <span>{spectrum.ends[1]}</span>
          </span>
        </span>
      )}
      {sub && <span className={styles.sub}>{sub}</span>}
    </div>
  );
}

/** Os seis eixos do gosto, um cartão cada. `genreColor` é o mapa de cor da página. */
export default function FacetGrid({ stats, genreColor }) {
  const { library: lib, top_genres, decades } = stats;
  const topGenre = top_genres[0];
  const topDecade = topDecadeOf(decades);
  const decadeTotal = decades.reduce((s, d) => s + d.count, 0);

  return (
    <section className={styles.grid} aria-label="As facetas do seu gosto">
      {topGenre && (
        <Facet
          kicker="Gênero dominante"
          value={topGenre.label}
          sub={`${pct(topGenre.count, lib.unique_tracks)} das faixas do acervo`}
          swatch={genreColor(topGenre.label)}
        />
      )}
      <Facet
        kicker="Variedade"
        value={`${effective(lib.genre_diversity)} gêneros`}
        sub={reading(VARIETY, lib.genre_diversity)[1]}
        hint="Número efetivo de gêneros: quantos gêneros igualmente frequentes dariam a mesma variedade."
      />
      {topDecade && (
        <Facet
          kicker="Época"
          value={`Anos ${topDecade.decade}`}
          sub={`${pct(topDecade.count, decadeTotal)} das faixas com data${lib.median_release_year ? `; metade é de ${lib.median_release_year} ou antes` : ""}`}
        />
      )}
      <Facet
        kicker="Fidelidade"
        value={`${effective(lib.artist_diversity)} artistas`}
        sub={reading(LOYALTY, lib.artist_diversity)[1]}
        hint="Número efetivo de artistas: quantos artistas igualmente presentes dariam o mesmo espalhamento."
      />
      {lib.avg_popularity != null && (
        <Facet
          kicker="No radar"
          value={`${Math.round(lib.avg_popularity)} de 100`}
          sub={`${reading(POPULARITY, lib.avg_popularity)[1]}, em ${nf.format(lib.popularity_known)} faixas`}
          spectrum={{ value: lib.avg_popularity / 100, ends: ["garimpo", "hit"] }}
          hint="Popularidade média das suas faixas no Spotify, de 0 a 100."
        />
      )}
      {lib.avg_bpm != null && (
        <Facet
          kicker="Andamento"
          value={`${Math.round(lib.avg_bpm)} BPM`}
          sub={`${reading(TEMPO, lib.avg_bpm)[1]}, em ${nf.format(lib.bpm_known)} faixas com BPM conhecido`}
          spectrum={{ value: (lib.avg_bpm - 60) / 120, ends: ["60", "180"] }}
          hint="O BPM vem do Deezer e só existe para as playlists que você já abriu ou que a busca indexou."
        />
      )}
    </section>
  );
}
