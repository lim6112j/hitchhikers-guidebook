"use client";

import type { Journey } from "@/lib/journey";
import { ArrowUpRightIcon } from "./icons";
import { useLanguage } from "./language-provider";

type JourneyRailProps = {
  journey: Journey;
  onSelect: (index: number) => void;
  disabled: boolean;
};

export function JourneyRail({ journey, onSelect, disabled }: JourneyRailProps) {
  const { t } = useLanguage();

  return (
    <section className="journey-rail" aria-labelledby="journey-title">
      <div className="journey-rail__heading">
        <div>
          <span className="mini-label">{t("yourPath")}</span>
          <h2 id="journey-title">{t("journeySoFar")}</h2>
        </div>
        <span>{t(journey.scenes.length === 1 ? "sceneCountOne" : "sceneCountMany", { count: journey.scenes.length })}</span>
      </div>
      <div className="journey-rail__scenes">
        {journey.scenes.map((scene, index) => (
          <button
            key={scene.id}
            className={`journey-card ${index === journey.activeIndex ? "is-active" : ""}`}
            onClick={() => onSelect(index)}
            disabled={disabled}
            aria-current={index === journey.activeIndex ? "step" : undefined}
          >
            <div className="journey-card__image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={scene.imageUrl} alt="" />
              <span>{String(index + 1).padStart(2, "0")}</span>
            </div>
            <div className="journey-card__text">
              <small>{index === journey.activeIndex ? t("youAreHere") : t("sceneNumber", { number: String(index + 1).padStart(2, "0") })}</small>
              <strong>{scene.title}</strong>
            </div>
            <ArrowUpRightIcon />
          </button>
        ))}
      </div>
    </section>
  );
}
