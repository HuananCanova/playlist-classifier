import React from "react";
import { blockText, nf } from "./format.js";

/*
 * Quanto do acervo o retrato já cobre, e o botão para analisar o resto.
 * Os estilos (.coverage-*, .profile-coverage) ficam globais: a busca e o
 * painel de enriquecimento usam as mesmas peças.
 */
export default function ProfileCoverage({ coverage, progress, blocked, starting, onBuild }) {
  const { playlists_total, playlists_ready, tracks_total, tracks_ready, playlists_stale, pending_playlists, estimated_calls } =
    coverage;
  const done = playlists_total > 0 && pending_playlists === 0;
  const share = tracks_total ? (tracks_ready / tracks_total) * 100 : 100;
  // Mesma conta do backend: ~2 s de pausa por playlist e teto de 60 por hora.
  const minutes = Math.max(1, Math.ceil((pending_playlists * 2.5) / 60));
  const eta = pending_playlists > 60 ? `mais de ${Math.floor(pending_playlists / 60)} h` : `~${minutes} min`;

  if (playlists_total === 0 && !progress.running) {
    return blocked ? (
      <div className="coverage profile-coverage">
        <p className="coverage-errors">
          O Spotify suspendeu o acesso deste app por {blockText(blocked)}. Nenhuma chamada sai até lá; o que aparece
          abaixo vem do índice da busca.
        </p>
      </div>
    ) : null;
  }

  return (
    <div className="coverage profile-coverage">
      <div className="coverage-top">
        <span className="coverage-label">
          {done ? (
            <>
              O retrato usa <b>todas as {nf.format(playlists_total)}</b> playlists com faixas.
            </>
          ) : (
            <>
              O retrato usa <b>{nf.format(playlists_ready)}</b> de <b>{nf.format(playlists_total)}</b> playlists (
              {nf.format(tracks_ready)} de {nf.format(tracks_total)} faixas)
              {playlists_stale > 0 && <>, {playlists_stale} com dados de antes da última mudança</>}.
            </>
          )}
        </span>
        {progress.running ? (
          <span className="btn btn-ghost btn-sm" aria-disabled="true">
            Analisando
          </span>
        ) : (
          pending_playlists > 0 &&
          !blocked && (
            <button
              className="btn btn-sm"
              onClick={onBuild}
              disabled={starting}
              title="Lê do Spotify só as playlists que faltam ou mudaram, uma por vez"
            >
              Analisar {pending_playlists === 1 ? "a que falta" : `as ${nf.format(pending_playlists)} que faltam`}
            </button>
          )
        )}
      </div>

      {!done && (
        <span className="coverage-bar" aria-hidden="true">
          <span className="coverage-bar-fill" style={{ width: `${share}%` }} />
        </span>
      )}

      {!progress.running && !blocked && pending_playlists > 0 && (
        <p className="coverage-note">
          Custa ~{nf.format(estimated_calls)} chamadas ao Spotify e leva {eta}: uma playlist por vez, com pausas, para
          não esbarrar no limite de novo. Você pode sair da página; a análise continua.
        </p>
      )}

      {progress.running && (
        <div className="coverage-running" role="status">
          <span className="typing-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          {progress.waiting_seconds ? (
            <span>
              Pausa de {progress.waiting_seconds > 90 ? `${Math.round(progress.waiting_seconds / 60)} min` : `${Math.round(progress.waiting_seconds)} s`}{" "}
              para respeitar o limite…
            </span>
          ) : progress.waiting_turn ? (
            // O limite do Spotify é do app inteiro: outra conta está lendo agora.
            <span>
              {progress.done} de {progress.total} — na fila, outra análise está usando o Spotify agora…
            </span>
          ) : (
            <>
              <span>
                {progress.done} de {progress.total}
              </span>
              {progress.current && <span className="coverage-current">{progress.current}</span>}
            </>
          )}
        </div>
      )}

      {blocked && (
        <p className="coverage-errors">
          O Spotify suspendeu o acesso deste app por {blockText(blocked)}. Nenhuma chamada sai até lá; o que já foi
          analisado continua no painel.
        </p>
      )}
      {progress.errors.length > 0 && !progress.running && (
        <p className="coverage-errors">
          {progress.errors.length} {progress.errors.length === 1 ? "playlist falhou" : "playlists falharam"}:{" "}
          {progress.errors.slice(0, 3).join("; ")}
        </p>
      )}
    </div>
  );
}
