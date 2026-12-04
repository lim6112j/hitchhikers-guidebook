"use client";

import { useState, type FormEvent } from "react";
import type { Scene } from "@/lib/flipbook";
import { ArrowRightIcon, CloseIcon, SparkIcon } from "./icons";
import { useLanguage } from "./language-provider";

type SceneQAPanelProps = {
  scene: Scene;
  asking: boolean;
  error: string | null;
  onAsk: (question: string) => Promise<boolean>;
  onExplore: (topic: string) => void;
  onDismissError: () => void;
};

export function SceneQAPanel({
  scene,
  asking,
  error,
  onAsk,
  onExplore,
  onDismissError,
}: SceneQAPanelProps) {
  const { t } = useLanguage();
  const [question, setQuestion] = useState("");
  const exchanges = scene.qa ?? [];
  const suggestions = [
    t("suggestedQuestionOne"),
    t("suggestedQuestionTwo"),
    t("suggestedQuestionThree"),
  ];

  const submit = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || asking) return;
    const saved = await onAsk(trimmed);
    if (saved) setQuestion("");
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit(question);
  };

  return (
    <div className="qa-panel">
      <div className="qa-panel__intro">
        <span className="mini-label">{t("askTab")}</span>
        <h2>{t("askTitle")}</h2>
        <p>{t("askDescription")}</p>
      </div>

      {error && (
        <div className="error-banner error-banner--reader" role="alert">
          <span>{error}</span>
          <button onClick={onDismissError} aria-label={t("dismissError")}><CloseIcon /></button>
        </div>
      )}

      <div className="qa-panel__conversation">
        {exchanges.length === 0 ? (
          <div className="qa-empty">
            <SparkIcon />
            <p>{t("questionEmpty")}</p>
            <div className="qa-suggestions">
              <span>{t("suggestedQuestions")}</span>
              {suggestions.map((suggestion) => (
                <button key={suggestion} type="button" onClick={() => void submit(suggestion)} disabled={asking}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          exchanges.map((exchange) => (
            <article key={exchange.id} className="qa-exchange">
              <div className="qa-exchange__question">
                <span>{t("questionMarker")}</span>
                <p>{exchange.question}</p>
              </div>
              <div className="qa-exchange__answer">
                <span>{t("answerMarker")}</span>
                <p>{exchange.answer}</p>
              </div>
              {exchange.followUps.length > 0 && (
                <div className="qa-followups">
                  <span>{t("followUp")}</span>
                  {exchange.followUps.map((followUp, index) => (
                    <button key={`${followUp}-${index}`} type="button" onClick={() => void submit(followUp)} disabled={asking}>
                      {followUp}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="qa-explore"
                onClick={() => onExplore(exchange.suggestedTopic)}
                disabled={asking}
              >
                {t("exploreAsNewScene")} <ArrowRightIcon />
              </button>
            </article>
          ))
        )}
        {asking && (
          <div className="qa-answering" role="status">
            <SparkIcon />
            <span>{t("askingQuestion")}</span>
          </div>
        )}
      </div>

      <form className="qa-composer" onSubmit={onSubmit}>
        <label htmlFor="scene-question" className="sr-only">{t("questionPlaceholder")}</label>
        <textarea
          id="scene-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={t("questionPlaceholder")}
          maxLength={300}
          rows={2}
          disabled={asking}
        />
        <button type="submit" disabled={asking || !question.trim()}>
          {t("sendQuestion")} <ArrowRightIcon />
        </button>
      </form>
      <p className="qa-panel__note">{t("questionStay")}</p>
    </div>
  );
}
