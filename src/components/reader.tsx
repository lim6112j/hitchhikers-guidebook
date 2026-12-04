"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { APP_NAME } from "@/lib/brand";
import type { Journey } from "@/lib/journey";
import type { Scene } from "@/lib/flipbook";
import { BookIcon, CheckIcon, CloseIcon, DownloadIcon, LinkIcon, PlusIcon } from "./icons";
import { JourneyRail } from "./journey-rail";
import { LanguageToggle } from "./language-toggle";
import { useLanguage } from "./language-provider";
import { PromptComposer } from "./prompt-composer";
import { SceneFrame } from "./scene-frame";
import { SceneQAPanel } from "./scene-qa-panel";

type ReaderProps = {
  journey: Journey;
  scene: Scene;
  prompt: string;
  loading: boolean;
  asking: boolean;
  error: string | null;
  askError: string | null;
  storageWarning: string | null;
  onPromptChange: (value: string) => void;
  onGenerate: (topic: string) => void;
  onAsk: (question: string) => Promise<boolean>;
  onHotspot: (label: string) => void;
  onSelect: (index: number) => void;
  onNewJourney: () => void;
  onDownload: () => void;
  onShare: () => Promise<boolean>;
  onDismissError: () => void;
  onDismissAskError: () => void;
};

export function Reader({
  journey,
  scene,
  prompt,
  loading,
  asking,
  error,
  askError,
  storageWarning,
  onPromptChange,
  onGenerate,
  onAsk,
  onHotspot,
  onSelect,
  onNewJourney,
  onDownload,
  onShare,
  onDismissError,
  onDismissAskError,
}: ReaderProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"explore" | "ask">("explore");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const focusTab = (tab: "explore" | "ask") => {
    setActiveTab(tab);
    tabRefs.current[tab === "explore" ? 0 : 1]?.focus();
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    let next: "explore" | "ask" | null = null;
    if (event.key === "ArrowRight") next = "ask";
    if (event.key === "ArrowLeft") next = "explore";
    if (event.key === "Home") next = "explore";
    if (event.key === "End") next = "ask";
    if (!next) return;
    event.preventDefault();
    focusTab(next);
  };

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
          <span className="brand__name">{APP_NAME}</span>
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
          <button className="new-button" onClick={onNewJourney} disabled={loading || asking}>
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
            disabled={asking}
            canGoBack={journey.activeIndex > 0}
            canGoForward={journey.activeIndex < journey.scenes.length - 1}
            onHotspot={onHotspot}
            onPrevious={() => onSelect(journey.activeIndex - 1)}
            onNext={() => onSelect(journey.activeIndex + 1)}
          />

          <aside className="reader-sidebar">
            <div className="reader-sidebar__tabs" role="tablist" aria-label={t("readerPanels")}>
              <button
                id="explore-tab"
                type="button"
                role="tab"
                aria-selected={activeTab === "explore"}
                aria-controls="explore-panel"
                tabIndex={activeTab === "explore" ? 0 : -1}
                className={activeTab === "explore" ? "is-active" : ""}
                onClick={() => setActiveTab("explore")}
                onKeyDown={onTabKeyDown}
                ref={(node) => { tabRefs.current[0] = node; }}
              >
                {t("exploreTab")}
              </button>
              <button
                id="ask-tab"
                type="button"
                role="tab"
                aria-selected={activeTab === "ask"}
                aria-controls="ask-panel"
                tabIndex={activeTab === "ask" ? 0 : -1}
                className={activeTab === "ask" ? "is-active" : ""}
                onClick={() => setActiveTab("ask")}
                onKeyDown={onTabKeyDown}
                ref={(node) => { tabRefs.current[1] = node; }}
              >
                {t("askTab")}
              </button>
            </div>

            {storageWarning && (
              <div className="error-banner error-banner--reader" role="status">
                <span>{storageWarning}</span>
              </div>
            )}

            <div
              id="explore-panel"
              className="reader-sidebar__panel"
              role="tabpanel"
              aria-labelledby="explore-tab"
              hidden={activeTab !== "explore"}
            >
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

              <div className="thread-list">
                {scene.hotspots.map((hotspot, index) => (
                  <button key={`${hotspot.label}-${index}`} onClick={() => onHotspot(hotspot.label)} disabled={loading || asking}>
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
                  disabled={asking}
                  compact
                />
              </div>
            </div>

            <div
              id="ask-panel"
              role="tabpanel"
              aria-labelledby="ask-tab"
              hidden={activeTab !== "ask"}
            >
              <SceneQAPanel
                key={scene.id}
                scene={scene}
                asking={asking}
                error={askError}
                onAsk={onAsk}
                onExplore={(topic) => {
                  setActiveTab("explore");
                  onGenerate(topic);
                }}
                onDismissError={onDismissAskError}
              />
            </div>
          </aside>
        </div>

        <JourneyRail journey={journey} onSelect={onSelect} disabled={loading || asking} />
      </main>

      <footer className="reader-footer">
        <p>{t("everyClick")}</p>
        <span>{t("keyboardHint")}</span>
      </footer>
    </div>
  );
}
