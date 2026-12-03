import React, { useMemo } from "react";
import ColumnChart from "../ColumnChart.jsx";
import DistributionBarChart from "../DistributionBarChart.jsx";
import { NEUTRAL, SERIES } from "../../charts/chartKit.js";
import FacetGrid from "./FacetGrid.jsx";
import TastePanel from "./TastePanel.jsx";
import DecadePanel from "./DecadePanel.jsx";
import DeepCuts from "./DeepCuts.jsx";
import PlaylistTable from "./PlaylistTable.jsx";
import { nf } from "./format.js";

// A mesma ordem de séries do backend (TASTE_SERIES) e da linha do gosto: o
// gênero que é verde no gráfico continua verde na barra, na página inteira.
const TASTE_SERIES = 5;

/** O painel completo do perfil, quando já existe ao menos uma playlist analisada. */
export default function ProfileDashboard({ stats, coverage }) {
  const { library: lib, top_genres, top_artists, top_tags, decades, taste_timeline, popularity_bands, deep_cuts, playlists } =
    stats;

  // A cor segue o gênero, não a posição na lista: o mesmo gênero é a mesma cor
  // na linha do gosto e nas barras. Fora do topo, o cinza neutro — são muitos
  // para ter nome de cor, e inventar uma sétima quebraria a paleta.
  const genreColor = useMemo(() => {
    const map = new Map(top_genres.slice(0, TASTE_SERIES).map((g, i) => [g.label, SERIES[i]]));
    return (label) => map.get(label) ?? NEUTRAL;
  }, [top_genres]);

  // Cada tag fina leva a cor do gênero pai (o backend manda `genre`, resolvido
  // pela taxonomia): "hard rock" é verde se rock é a linha verde do gosto. Pai
  // fora dos cinco da linha, ou tag sem pai, fica no cinza neutro.
  const tagColor = useMemo(() => {
    const parent = new Map(top_tags.map((t) => [t.label, t.genre]));
    return (label) => {
      const genre = parent.get(label);
      return genre ? genreColor(genre) : NEUTRAL;
    };
  }, [top_tags, genreColor]);

  const popularityData = useMemo(
    () =>
      popularity_bands.map((b) => ({
        key: b.label,
        label: b.label,
        tooltip: `${b.label} (${b.from}–${b.to - 1} de 100)`,
        count: b.count,
      })),
    [popularity_bands],
  );

  const timelineYears = taste_timeline?.years ?? [];

  return (
    <>
      <FacetGrid stats={stats} genreColor={genreColor} />

      <div className="charts-grid">
        <DistributionBarChart
          // O backend manda só o topo; um "outros" aqui somaria só o resto desse topo.
          data={top_genres.slice(0, 10)}
          total={lib.unique_tracks}
          limit={10}
          title="Do que seu gosto é feito"
          subtitle={`Gêneros dos artistas no Last.fm, sobre ${nf.format(lib.unique_tracks)} faixas únicas`}
          colorFor={genreColor}
          shareOf="do acervo"
          foot={
            lib.tracks_with_genre < lib.unique_tracks
              ? `${nf.format(lib.unique_tracks - lib.tracks_with_genre)} faixas ficaram sem gênero. Uma faixa pode ter vários gêneros.`
              : "Uma faixa pode ter vários gêneros, então a soma passa de 100%."
          }
        />
        <DistributionBarChart
          data={top_artists.map((a) => ({ label: a.name, count: a.tracks, playlists: a.playlists }))}
          limit={12}
          title="Os nomes que se repetem"
          subtitle="Faixas únicas de cada artista nas suas playlists"
          detailFor={(r) => `em ${r.playlists} ${r.playlists === 1 ? "playlist" : "playlists"}`}
          foot={null}
        />
      </div>

      {timelineYears.length >= 2 && <TastePanel timeline={taste_timeline} />}

      <div className={top_tags.length > 0 ? "charts-grid" : undefined}>
        <DecadePanel decades={decades} oldestTrack={lib.oldest_track} />
        {top_tags.length > 0 && (
          <DistributionBarChart
            data={top_tags.slice(0, 10)}
            total={lib.unique_tracks}
            limit={10}
            title="O gosto em detalhe"
            subtitle="Tags das próprias faixas que não aparecem entre os gêneros"
            shareOf="do acervo"
            colorFor={tagColor}
            hrefFor={(r) => (r.subgenre ? `/subgenero/${encodeURIComponent(r.subgenre)}` : null)}
            thin
            foot="Cada tag tem a cor do seu gênero na linha do gosto; cinza quando o gênero fica fora dela."
          />
        )}
      </div>

      {popularityData.length > 0 && (
        <section className="panel">
          <header className="panel-head">
            <h3>Entre o hit e o garimpo</h3>
            <p className="panel-sub">
              Quantas faixas suas caem em cada nível de popularidade no Spotify, das desconhecidas às que todo mundo
              ouve.
            </p>
          </header>
          <ColumnChart data={popularityData} ariaLabel="Faixas por nível de popularidade no Spotify" />
        </section>
      )}

      {deep_cuts.length > 0 && <DeepCuts tracks={deep_cuts} />}

      <PlaylistTable rows={playlists} partial={coverage.playlists_ready < coverage.playlists_total} />
    </>
  );
}
