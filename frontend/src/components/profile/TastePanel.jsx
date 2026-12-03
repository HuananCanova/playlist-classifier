import React from "react";
import InfoTip from "../InfoTip.jsx";
import TasteTimeline from "../../charts/TasteTimeline.jsx";
import styles from "./TastePanel.module.css";

/** Como o gosto mudou ano a ano: a linha do gosto com a nota de método. */
export default function TastePanel({ timeline }) {
  return (
    <section className="panel panel-flow">
      <header className="panel-head">
        <h3 className={styles.titleTip}>
          Como seu gosto mudou
          <InfoTip label="Como estes números são contados">
            Aqui conta cada vez que uma faixa entrou numa playlist, e só as que têm data. Uma faixa com vários
            desses gêneros é repartida entre eles, por isso os números não batem com os de “Do que seu gosto é
            feito”.
          </InfoTip>
        </h3>
        <p className="panel-sub">
          As faixas que entraram nas suas playlists a cada ano. Cada linha é um dos gêneros que você mais escolhe; a
          coluna ao fundo é o total do ano. Passe o mouse para ver o ano; clique na legenda para isolar um gênero.
        </p>
      </header>
      <TasteTimeline genres={timeline.genres} years={timeline.years} />
    </section>
  );
}
