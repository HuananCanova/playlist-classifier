import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import SubgenreList from "../components/SubgenreList.jsx";
import ProfileHero from "../components/profile/ProfileHero.jsx";
import ProfileCoverage from "../components/profile/ProfileCoverage.jsx";
import ProfileDashboard from "../components/profile/ProfileDashboard.jsx";
import IndexPanel from "../components/profile/IndexPanel.jsx";
import ProfileSkeleton from "../components/profile/ProfileSkeleton.jsx";
import { blockText } from "../components/profile/format.js";

/*
 * O perfil é um retrato do gosto, não um relatório da biblioteca. Cada peça
 * desta página responde "o que essa pessoa ouve?" — gênero, época, artistas,
 * o quanto o gosto é concentrado, onde ele cai entre o hit e o garimpo, em que
 * andamento, e como tudo isso mudou. Número que não responde a isso (faixa
 * explícita, faixa repetida em duas playlists) não entra: é fato do acervo, e
 * ocupa o lugar de algo que diria alguma coisa sobre a pessoa.
 */

// Enquanto a varredura roda, o painel se atualiza neste ritmo. Cada consulta é
// barata no backend (lê resumos em disco), então dá para ser frequente.
const POLL_MS = 2500;

export default function Profile() {
  const { user: sessionUser } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [starting, setStarting] = useState(false);
  const timer = useRef(null);
  const alive = useRef(true);
  const lastDone = useRef(null);

  const load = useCallback(async () => {
    try {
      const next = await api.getProfile();
      if (!alive.current) return null;
      setData(next);
      setError(null);
      return next;
    } catch (e) {
      if (!alive.current) return null;
      setError({
        // 404 aqui quase sempre é um backend antigo ainda rodando, sem a rota nova.
        message:
          e.status === 404
            ? "O backend não conhece a rota do perfil. Reinicie o backend para carregar a versão nova."
            : e.message || "Não foi possível carregar o perfil.",
        retryAfter: e.retryAfter,
      });
      return null;
    }
  }, []);

  // Enquanto a varredura roda, consulta só o progresso (barato) e recarrega o
  // painel quando uma playlist nova termina. Para sozinho no fim.
  const poll = useCallback(async () => {
    clearTimeout(timer.current);
    let progress;
    try {
      progress = await api.getProfileBuild();
    } catch {
      return;
    }
    if (!alive.current) return;
    if (progress.done !== lastDone.current || !progress.running) {
      lastDone.current = progress.done;
      await load();
    } else {
      setData((d) => (d ? { ...d, build: progress } : d));
    }
    if (alive.current && progress.running) {
      timer.current = setTimeout(poll, POLL_MS);
    }
  }, [load]);

  const build = useCallback(async () => {
    setStarting(true);
    try {
      await api.buildProfile();
    } catch {
      // Sem varredura, o painel ainda mostra o que já existe.
    } finally {
      if (alive.current) setStarting(false);
    }
    lastDone.current = null;
    poll();
  }, [poll]);

  useEffect(() => {
    alive.current = true;
    // Abrir o perfil só lê o que já existe — nenhuma varredura começa sozinha.
    // Se uma já estiver rodando (iniciada pela busca, por exemplo), acompanha.
    load().then((d) => {
      if (d?.build?.running) poll();
    });
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, [load, poll]);

  if (error && !data) {
    return (
      <div className="container">
        <div className="error-banner" role="alert">
          <span>{error.message}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => load()}>
            Tentar de novo
          </button>
        </div>
      </div>
    );
  }

  if (!data) return <ProfileSkeleton user={sessionUser} />;

  const { user, overview, coverage, stats, index, build: progress } = data;
  // `|| null` importa: com 0 segundos, `{blocked && …}` imprimiria um "0" solto na página.
  const blocked = progress.running ? null : progress.blocked_seconds || data.spotify_blocked_seconds || null;
  const name = user.display_name || sessionUser?.display_name || "Você";
  const image = user.image || sessionUser?.image;
  const partial = coverage.playlists_ready < coverage.playlists_total;

  return (
    <div className="container page-enter">
      <ProfileHero name={name} image={image} stats={stats} index={index} overview={overview} partial={partial} />

      <ProfileCoverage coverage={coverage} progress={progress} blocked={blocked} starting={starting} onBuild={build} />

      {stats && <ProfileDashboard stats={stats} coverage={coverage} />}

      <SubgenreList />

      {index && (partial || !stats) && <IndexPanel index={index} />}

      {!stats && !index && (
        <div className="empty-state">
          <h2>{progress.running ? "Montando seu retrato" : blocked ? "O Spotify pausou o acesso" : "Nada para mostrar ainda"}</h2>
          <p>
            {progress.running
              ? "O painel aparece aqui assim que a primeira playlist terminar."
              : blocked
                ? `O Spotify suspendeu o acesso deste app por ${blockText(blocked)}. Volte depois desse horário.`
                : overview.playlists === 0
                  ? "Crie uma playlist no Spotify para ver seu retrato."
                  : "Use o botão acima para analisar suas playlists."}
          </p>
        </div>
      )}
    </div>
  );
}
