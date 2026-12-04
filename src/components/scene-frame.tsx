/* eslint-disable @next/next/no-img-element */
"use client";

import { ArrowLeftIcon, ArrowRightIcon, SparkIcon } from "./icons";
import { APP_NAME } from "@/lib/brand";
import { useLanguage } from "./language-provider";
import type { Scene } from "@/lib/flipbook";

type SceneFrameProps = {
  scene: Scene;
  index: number;
  total: number;
  loading: boolean;
  disabled?: boolean;
  canGoBack: boolean;
  canGoForward: boolean;
  onHotspot: (label: string) => void;
  onPrevious: () => void;
  onNext: () => void;
};

export function SceneFrame({
  scene,
  index,
  total,
  loading,
  disabled = false,
  canGoBack,
  canGoForward,
  onHotspot,
  onPrevious,
  onNext,
}: SceneFrameProps) {
  const { t } = useLanguage();

  return (
    <section className="scene-frame" aria-label={t("interactiveIllustration", { title: scene.title })}>
      <div className="scene-frame__toolbar">
        <div className="window-dots" aria-hidden="true"><span /><span /><span /></div>
        <div className="scene-frame__address">{APP_NAME} / {scene.topic.toLowerCase().replace(/\s+/g, "-").slice(0, 46)}</div>
        <div className="scene-frame__count">{String(index + 1).padStart(2, "0")} <span>/ {String(total).padStart(2, "0")}</span></div>
      </div>

      <div className="scene-frame__canvas">
        <img src={scene.imageUrl} alt={scene.caption} className="scene-frame__image" />
        <div className="scene-frame__vignette" />

        {scene.hotspots.map((hotspot, hotspotIndex) => (
          <button
            key={`${hotspot.label}-${hotspotIndex}`}
            className="hotspot"
            style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
            onClick={() => onHotspot(hotspot.label)}
            disabled={loading || disabled}
            aria-label={t("exploreHotspot", { label: hotspot.label })}
          >
            <span className="hotspot__dot">{hotspotIndex + 1}</span>
            <span className="hotspot__label">{hotspot.label}<ArrowRightIcon /></span>
          </button>
        ))}

        <div className="scene-frame__caption">
          <span className="scene-frame__chapter">{t("scene")} {String(index + 1).padStart(2, "0")}</span>
          <h1>{scene.title}</h1>
          <p>{scene.caption}</p>
        </div>

        <div className="scene-frame__nav">
          <button onClick={onPrevious} disabled={!canGoBack || loading || disabled} aria-label={t("previousScene")}>
            <ArrowLeftIcon />
          </button>
          <button onClick={onNext} disabled={!canGoForward || loading || disabled} aria-label={t("nextScene")}>
            <ArrowRightIcon />
          </button>
        </div>

        {loading && (
          <div className="generation-overlay" role="status" aria-live="polite">
            <div className="generation-overlay__orb"><SparkIcon /></div>
            <span>{t("followingThread")}</span>
            <h2>{t("creatingNextScene")}</h2>
            <p>{t("goodDiscoveries")}</p>
            <div className="generation-progress"><span /></div>
          </div>
        )}
      </div>
    </section>
  );
}
