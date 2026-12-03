import React from "react";
import { ProfileAvatar } from "./ProfileHero.jsx";
import { facetStyles } from "./FacetGrid.jsx";
import styles from "./ProfileSkeleton.module.css";

/** A página do perfil em espera: o hero com o que a sessão já sabe e as facetas vazias. */
export default function ProfileSkeleton({ user }) {
  return (
    <div className="container" aria-busy="true">
      <section className="hero profile-hero">
        <ProfileAvatar image={user?.image} loading />
        <div className="hero-body">
          <p className="profile-kicker">Retrato do seu gosto</p>
          <h1 className="hero-title">{user?.display_name ?? "…"}</h1>
          <div className="stat-row">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="stat">
                <span className={`skeleton ${styles.stat}`} />
                <span className="skeleton skeleton-line skeleton-line-short" />
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className={facetStyles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={facetStyles.facet}>
            <span className="skeleton skeleton-line skeleton-line-short" />
            <span className={`skeleton ${styles.stat}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
