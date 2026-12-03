import React from "react";
import { POPULARITY, TEMPO, VARIETY, dateFmt, effective, hours, nf, reading, topDecadeOf } from "./format.js";
import styles from "./ProfileHero.module.css";

/**
 * O retrato em uma frase, montado dos mesmos números dos cartões abaixo.
 *
 * É a primeira coisa que se lê na página, e a única que tenta dizer o conjunto
 * — os gráficos detalham, ela resume. Cada pedaço some sozinho quando o dado
 * que o sustenta não existe, então a frase encolhe em vez de inventar.
 */
function signature({ library: lib, top_genres, decades }) {
  const chunks = [];
  const key = (text) => <b key={`${chunks.length}-${text}`}>{text}</b>;

  if (top_genres.length === 0) return null;

  chunks.push("Um gosto ", key(reading(VARIETY, lib.genre_diversity)[2]), ", ancorado em ", key(top_genres[0].label));
  if (top_genres[1]) chunks.push(" e ", key(top_genres[1].label));

  const topDecade = topDecadeOf(decades);
  if (topDecade) chunks.push(", com o centro de gravidade nos ", key(`anos ${topDecade.decade}`));

  if (lib.avg_popularity != null) chunks.push(", ", key(reading(POPULARITY, lib.avg_popularity)[2]));
  if (lib.avg_bpm != null) chunks.push(", em andamento ", key(reading(TEMPO, lib.avg_bpm)[2]));

  chunks.push(".");
  return chunks;
}

export function Stat({ value, label }) {
  return (
    <div className="stat">
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

/** Avatar redondo do hero; sem foto, a inicial do nome (ou o bloco de espera). */
export function ProfileAvatar({ image, name, loading = false }) {
  if (image) return <img className={`hero-art ${styles.avatar}`} src={image} alt="" />;
  if (loading) return <div className={`hero-art ${styles.avatar} skeleton`} />;
  return (
    <div className={`hero-art ${styles.avatar} ${styles.avatarEmpty}`} aria-hidden="true">
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

export default function ProfileHero({ name, image, stats, index, overview, partial }) {
  const portrait = stats && signature(stats);

  return (
    <section className="hero profile-hero">
      {image && <div className="hero-backdrop" style={{ backgroundImage: `url(${image})` }} aria-hidden="true" />}
      <ProfileAvatar image={image} name={name} />
      <div className="hero-body">
        <p className="profile-kicker">Retrato do seu gosto</p>
        <h1 className="hero-title">{name}</h1>

        {portrait ? (
          <p className={styles.signature}>{portrait}</p>
        ) : (
          <p className="hero-meta">O retrato aparece aqui assim que suas playlists forem analisadas.</p>
        )}

        {stats?.library.first_added && (
          <p className={styles.since}>
            Ouvindo e montando playlists desde {dateFmt.format(new Date(stats.library.first_added))}.
          </p>
        )}

        <div className="stat-row">
          {stats && <Stat value={nf.format(stats.library.unique_tracks)} label="faixas no acervo" />}
          {(stats || index) && (
            <Stat
              value={nf.format(Math.max(stats?.library.unique_artists ?? 0, index?.unique_artists ?? 0))}
              label="artistas"
            />
          )}
          {stats && stats.top_genres.length > 0 && (
            <Stat value={effective(stats.library.genre_diversity)} label="gêneros efetivos" />
          )}
          {stats && !partial && <Stat value={hours(stats.library.total_duration_ms)} label="de música" />}
          {!stats && overview.playlists > 0 && <Stat value={nf.format(overview.playlists)} label="playlists" />}
        </div>
      </div>
    </section>
  );
}
