"use client";

import Image from "next/image";
import Link from "next/link";
import { APP_NAME } from "@/lib/brand";
import { ArrowUpRightIcon, BookIcon, MouseIcon, SparkIcon } from "./icons";
import { LanguageToggle } from "./language-toggle";
import { useLanguage } from "./language-provider";
import { PromptComposer } from "./prompt-composer";

type LandingPageProps = {
  prompt: string;
  onPromptChange: (value: string) => void;
  onGenerate: (topic: string) => void;
  loading: boolean;
  error: string | null;
  storageWarning: string | null;
  onDismissError: () => void;
};

export function LandingPage({
  prompt,
  onPromptChange,
  onGenerate,
  loading,
  error,
  storageWarning,
  onDismissError,
}: LandingPageProps) {
  const { t } = useLanguage();
  const examples = [
    {
      topic: t("forestTopic"),
      image: "/images/forest.jpg",
      tag: t("forestTag"),
      note: t("forestNote"),
    },
    {
      topic: t("mountainsTopic"),
      image: "/images/mountains.jpg",
      tag: t("mountainsTag"),
      note: t("mountainsNote"),
    },
    {
      topic: t("desertTopic"),
      image: "/images/desert.jpg",
      tag: t("desertTag"),
      note: t("desertNote"),
    },
  ];

  return (
    <div className="landing">
      <header className="site-header">
        <Link className="brand" href="/" aria-label={t("homeAria")}>
          <span className="brand__mark"><BookIcon /></span>
          <span className="brand__name">{APP_NAME}</span>
        </Link>
        <nav className="site-header__nav" aria-label={t("mainNavigation")}>
          <LanguageToggle />
          <a href="#how-it-works">{t("howItWorks")}</a>
          <a href="#start">{t("startExploring")} <ArrowUpRightIcon /></a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero__copy">
            <div className="eyebrow"><span /> {t("heroEyebrow")}</div>
            <h1>{t("heroTitleTop")}<br /><em>{t("heroTitleAccent")}</em></h1>
            <p className="hero__lede">{t("heroDescription")}</p>
            <div id="start" className="hero__composer">
              <PromptComposer
                value={prompt}
                onChange={onPromptChange}
                onSubmit={() => onGenerate(prompt)}
                loading={loading}
              />
              {error && (
                <div className="error-banner" role="alert">
                  <span>{error}</span>
                  <button onClick={onDismissError} aria-label={t("dismissError")}>×</button>
                </div>
              )}
              {storageWarning && (
                <div className="error-banner" role="status">
                  <span>{storageWarning}</span>
                </div>
              )}
            </div>
            <div className="hero__proof">
              <div className="avatar-stack" aria-hidden="true">
                <span>JK</span><span>AL</span><span>MR</span>
              </div>
              <p><strong>{t("proofTitle")}</strong><br />{t("proofBody")}</p>
            </div>
          </div>

          <div className="hero__visual" aria-label={t("previewAria")}>
            <div className="preview-note preview-note--top">
              <MouseIcon /> {t("clickAnything")}
            </div>
            <div className="preview-window">
              <div className="preview-window__bar">
                <span /><span /><span />
                <div>{APP_NAME} / the-living-world</div>
              </div>
              <div className="preview-window__scene">
                <Image
                  src="/images/forest.jpg"
                  alt={t("forestAlt")}
                  fill
                  priority
                  sizes="(max-width: 900px) 90vw, 48vw"
                />
                <span className="preview-hotspot preview-hotspot--one" aria-hidden="true">
                  <span>1</span><b>{t("canopy")}</b>
                </span>
                <span className="preview-hotspot preview-hotspot--two" aria-hidden="true">
                  <span>2</span><b>{t("hiddenStreams")}</b>
                </span>
                <span className="preview-hotspot preview-hotspot--three" aria-hidden="true">
                  <span>3</span><b>{t("forestFloor")}</b>
                </span>
                <div className="preview-window__caption">
                  <span>01</span>
                  <div><strong>{t("livingForest")}</strong><small>{t("worldWithinWorld")}</small></div>
                </div>
              </div>
            </div>
            <div className="preview-card">
              <Image src="/images/mountains.jpg" alt={t("mountainAlt")} fill sizes="180px" />
              <div><small>{t("nextDiscovery")}</small><strong>{t("whyPeaksTouchClouds")}</strong></div>
              <ArrowUpRightIcon />
            </div>
            <div className="preview-orbit" aria-hidden="true"><SparkIcon /></div>
          </div>
        </section>

        <section className="examples" aria-labelledby="examples-title">
          <div className="section-heading">
            <div>
              <span className="eyebrow"><span /> {t("examplesEyebrow")}</span>
              <h2 id="examples-title">{t("examplesTitleTop")}<br />{t("examplesTitleBottom")}</h2>
            </div>
            <p>{t("examplesDescription")}</p>
          </div>
          <div className="example-grid">
            {examples.map((example, index) => (
              <button
                key={example.topic}
                className="example-card"
                onClick={() => onGenerate(example.topic)}
                disabled={loading}
              >
                <div className="example-card__image">
                  <Image src={example.image} alt="" fill sizes="(max-width: 700px) 90vw, 30vw" />
                  <span className="example-card__tag">{example.tag}</span>
                  <span className="example-card__index">0{index + 1}</span>
                </div>
                <div className="example-card__body">
                  <div><small>{example.note}</small><h3>{example.topic}</h3></div>
                  <span className="example-card__arrow"><ArrowUpRightIcon /></span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="how-it-works">
          <div className="how-it-works__intro">
            <span className="eyebrow"><span /> {t("howItWorks")}</span>
            <h2>{t("howTitleTop")}<br /><em>{t("howTitleAccent")}</em></h2>
          </div>
          <div className="steps">
            <article><span>01</span><h3>{t("stepOneTitle")}</h3><p>{t("stepOneBody")}</p></article>
            <article><span>02</span><h3>{t("stepTwoTitle")}</h3><p>{t("stepTwoBody")}</p></article>
            <article><span>03</span><h3>{t("stepThreeTitle")}</h3><p>{t("stepThreeBody")}</p></article>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <Link className="brand" href="/"><span className="brand__mark"><BookIcon /></span><span className="brand__name">{APP_NAME}</span></Link>
        <p>{t("footerTagline")}</p>
        <span>{t("madeWithCuriosity")} · {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
