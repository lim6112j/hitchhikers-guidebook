"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { APP_NAME } from "@/lib/brand";
import { isScene, isSceneExchange, type Scene } from "@/lib/flipbook";
import { translateError } from "@/lib/i18n";
import { addSceneExchange, appendScene, journeyContext, moveTo, type Journey } from "@/lib/journey";
import { sceneToQAContext, sceneToQAHistory, type SceneExchange } from "@/lib/scene-qa";
import { clearJourney, loadJourney, saveJourney } from "@/lib/storage";
import { LandingPage } from "./landing-page";
import { useLanguage } from "./language-provider";
import { Reader } from "./reader";

export function FlipbookApp() {
  const { locale, t } = useLanguage();
  const [journey, setJourney] = useState<Journey | null>(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const loadingRef = useRef(false);
  const askingRef = useRef(false);
  const autoStarted = useRef(false);

  useEffect(() => {
    let active = true;
    void loadJourney().then((saved) => {
      if (!active) return;
      setJourney(saved);
      setHydrated(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    void (async () => {
      const saved = journey ? await saveJourney(journey) : await clearJourney();
      setStorageUnavailable(!saved);
    })();
  }, [hydrated, journey]);

  const generate = useCallback(async (
    rawTopic: string,
    options?: { context?: string[]; replace?: boolean },
  ) => {
    const topic = rawTopic.trim();
    if (!topic || loadingRef.current || askingRef.current) return;

    loadingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          context: options?.context ?? journeyContext(journey),
          locale,
        }),
      });
      const payload = (await response.json()) as { scene?: unknown; error?: unknown };
      if (!response.ok || !isScene(payload.scene)) {
        throw new Error(
          typeof payload.error === "string" ? payload.error : "The scene could not be created. Please try again.",
        );
      }
      setJourney((current) => appendScene(options?.replace ? null : current, payload.scene as Scene));
      setPrompt("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong. Please try again.");
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }, [journey, locale]);

  const askQuestion = useCallback(async (rawQuestion: string): Promise<boolean> => {
    const question = rawQuestion.trim();
    if (!question || !journey || loadingRef.current || askingRef.current) return false;
    const scene = journey.scenes[journey.activeIndex];

    askingRef.current = true;
    setAsking(true);
    setAskError(null);

    try {
      const response = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scene: sceneToQAContext(scene),
          question,
          history: sceneToQAHistory(scene),
          locale,
        }),
      });
      const payload = (await response.json()) as { exchange?: unknown; error?: unknown };
      if (!response.ok || !isSceneExchange(payload.exchange)) {
        throw new Error(
          typeof payload.error === "string"
            ? payload.error
            : "Something went wrong while answering your question.",
        );
      }
      setJourney((current) =>
        current ? addSceneExchange(current, scene.id, payload.exchange as SceneExchange) : current,
      );
      return true;
    } catch (caught) {
      setAskError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong while answering your question.",
      );
      return false;
    } finally {
      askingRef.current = false;
      setAsking(false);
    }
  }, [journey, locale]);

  useEffect(() => {
    if (!hydrated || autoStarted.current) return;
    const topic = new URLSearchParams(window.location.search).get("topic");
    if (!topic) return;
    autoStarted.current = true;

    if (journey && !window.confirm(t("confirmSharedTopic"))) {
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }

    const timeout = window.setTimeout(
      () => void generate(topic, { context: [], replace: Boolean(journey) }),
      0,
    );
    return () => window.clearTimeout(timeout);
  }, [generate, hydrated, journey, t]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!journey || loading || asking) return;
      const target = event.target as HTMLElement | null;
      if (target?.matches("input, textarea, [contenteditable='true']")) return;
      if (event.key === "ArrowLeft" && journey.activeIndex > 0) {
        setJourney((current) => current ? moveTo(current, current.activeIndex - 1) : current);
      }
      if (event.key === "ArrowRight" && journey.activeIndex < journey.scenes.length - 1) {
        setJourney((current) => current ? moveTo(current, current.activeIndex + 1) : current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [journey, loading, asking]);

  const newJourney = () => {
    if (loading || asking) return;
    if (journey && !window.confirm(t("confirmNewJourney"))) return;
    setJourney(null);
    setPrompt("");
    setError(null);
    setAskError(null);
    window.history.replaceState({}, "", window.location.pathname);
  };

  const download = () => {
    if (!journey) return;
    const scene = journey.scenes[journey.activeIndex];
    const link = document.createElement("a");
    link.href = scene.imageUrl;
    link.download = `${scene.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || APP_NAME}.png`;
    link.click();
  };

  const share = async (): Promise<boolean> => {
    if (!journey) return false;
    const scene = journey.scenes[journey.activeIndex];
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("topic", scene.topic);
    try {
      await navigator.clipboard.writeText(url.toString());
      return true;
    } catch {
      window.prompt(t("copyTopicLink"), url.toString());
      return false;
    }
  };

  if (!hydrated) {
    return (
      <div className="app-loading" role="status">
        <span className="app-loading__mark">ㄱ</span>
        <p>{t("loading")}</p>
      </div>
    );
  }

  if (!journey) {
    return (
      <LandingPage
        prompt={prompt}
        onPromptChange={setPrompt}
        onGenerate={(topic) => void generate(topic)}
        loading={loading}
        error={error ? translateError(locale, error) : null}
        storageWarning={storageUnavailable ? t("storageWarning") : null}
        onDismissError={() => setError(null)}
      />
    );
  }

  const scene = journey.scenes[journey.activeIndex];
  return (
    <Reader
      journey={journey}
      scene={scene}
      prompt={prompt}
      loading={loading}
      asking={asking}
      error={error ? translateError(locale, error) : null}
      askError={askError ? translateError(locale, askError) : null}
      storageWarning={storageUnavailable ? t("storageWarning") : null}
      onPromptChange={setPrompt}
      onGenerate={(topic) => void generate(topic)}
      onAsk={askQuestion}
      onHotspot={(label) => void generate(label)}
      onSelect={(index) => setJourney((current) => current ? moveTo(current, index) : current)}
      onNewJourney={newJourney}
      onDownload={download}
      onShare={share}
      onDismissError={() => setError(null)}
      onDismissAskError={() => setAskError(null)}
    />
  );
}
