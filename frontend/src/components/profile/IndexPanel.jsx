import React from "react";
import DistributionBarChart from "../DistributionBarChart.jsx";
import { nf } from "./format.js";

/** Artistas e estilos do índice da busca: o acervo inteiro, sem chamar o Spotify. */
export default function IndexPanel({ index }) {
  return (
    <>
      <header className="section-head">
        <h2>Do seu acervo indexado</h2>
        <p className="panel-sub">
          {nf.format(index.tracks)} faixas que a busca já conhece, de todas as playlists indexadas. Mostra quem e o
          quê aparece mais; a época, o andamento e a mudança do gosto só vêm com a análise completa.
        </p>
      </header>
      <div className="charts-grid">
        <DistributionBarChart
          data={index.top_artists.map((a) => ({ label: a.name, count: a.tracks }))}
          limit={12}
          title="Artistas"
          subtitle="Faixas de cada artista no índice"
          foot={null}
        />
        <DistributionBarChart
          data={index.top_tags.slice(0, 12)}
          total={index.tracks}
          limit={12}
          title="Gêneros e estilos"
          subtitle="Tags do Last.fm, do artista e da faixa juntas"
          foot={null}
        />
      </div>
    </>
  );
}
