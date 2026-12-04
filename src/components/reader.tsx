"use client";

import { useState } from "react";
import type { Journey } from "@/lib/journey";
import type { Scene } from "@/lib/flipbook";
import { BookIcon, CheckIcon, CloseIcon, DownloadIcon, LinkIcon, PlusIcon } from "./icons";
import { JourneyRail } from "./journey-rail";
import { LanguageToggle } from "./language-toggle";
import { useLanguage } from "./language-provider";
import { PromptComposer } from "./prompt-composer";
import { SceneFrame } from "./scene-frame";

type ReaderProps = {
  journey: Journey;
  scene: Scene;
  prompt: string;
  loading: boolean;
  error: string | null;
  storageWarning: string | null;
  onPromptChange: (value: string) => void;
  onGenerate: (topic: string) => void;
  onHotspot: (label: string) => void;
  onSelect: (index: number) => void;
  onNewJourney: () => void;
  onDownload: () => void;
  onShare: () => Promise<boolean>;
  onDismissError: () => void;
};

export function Reader({
  journey,
  scene,
  prompt,
  loading,
  error,
  storageWarning,
  onPromptChange,
  onGenerate,
  onHotspot,
  onSelect,
  onNewJourney,
  onDownload,
  onShare,
  onDismissError,
}: ReaderProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const copiedToClipboard = await onShare();
    if (!copiedToClipboard) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="reader">
      <header className="reader-header">
        <button className="brand brand--button" onClick={onNewJourney} aria-label={t("newJourneyAria")}>
          <span className="brand__mark"><BookIcon /></span>
          <span>그림책</span>
        </button>
        <div className="reader-header__journey">
          <span>{t("exploring")}</span>
          <strong>{journey.title}</strong>
        </div>
        <div className="reader-header__actions">
          <LanguageToggle />
          <button className="icon-button" onClick={share} aria-label={t("copyLink")} title={t("copyLink")}>
            {copied ? <CheckIcon /> : <LinkIcon />}
          </button>
          <button className="icon-button" onClick={onDownload} aria-label={t("downloadIllustration")} title={t("downloadIllustration")}>
            <DownloadIcon />
          </button>
          <button className="new-button" onClick={onNewJourney} disabled={loading}>
            <PlusIcon /> <span>{t("newJourney")}</span>
          </button>
        </div>
      </header>

      <main className="reader-main">
        <div className="reader-grid">
          <SceneFrame
            scene={scene}
            index={journey.activeIndex}
            total={journey.scenes.length}
            loading={loading}
            canGoBack={journey.activeIndex > 0}
            canGoForward={journey.activeIndex < journey.scenes.length - 1}
            onHotspot={onHotspot}
            onPrevious={() => onSelect(journey.activeIndex - 1)}
            onNext={() => onSelect(journey.activeIndex + 1)}
          />

          <aside className="reader-sidebar">
            <div className="reader-sidebar__intro">
              <span className="mini-label">{t("keepWandering")}</span>
              <h2>{t("whereNext")}</h2>
              <p>{t("whereNextDescription")}</p>
            </div>

            {error && (
              <div className="error-banner error-banner--reader" role="alert">
                <span>{error}</span>
                <button onClick={onDismissError} aria-label={t("dismissError")}><CloseIcon /></button>
              </div>
            )}
            {storageWarning && (
              <div className="error-banner error-banner--reader" role="status">
                <span>{storageWarning}</span>
              </div>
            )}

            <div className="thread-list">
              {scene.hotspots.map((hotspot, index) => (
                <button key={`${hotspot.label}-${index}`} onClick={() => onHotspot(hotspot.label)} disabled={loading}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{hotspot.label}</strong>
                  <span className="thread-list__arrow">↗</span>
                </button>
              ))}
            </div>

            <div className="reader-sidebar__composer">
              <span className="mini-label">{t("orMakeYourOwnTurn")}</span>
              <PromptComposer
                value={prompt}
                onChange={onPromptChange}
                onSubmit={() => onGenerate(prompt)}
                loading={loading}
                compact
              />
            </div>
          </aside>
        </div>

        <JourneyRail journey={journey} onSelect={onSelect} disabled={loading} />
      </main>

      <footer className="reader-footer">
        <p>{t("everyClick")}</p>
        <span>{t("keyboardHint")}</span>
      </footer>
    </div>
  );
}
