import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Lightbulb,
  Puzzle,
  RotateCcw,
  Share2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Entry, WordRef } from "../atlas/types";
import { useAtlas, useEntry } from "../atlas/context";
import { hashSeed, shuffle, splitHighlight, splitPair } from "../lib/text";
import { cue } from "../lib/sound";
import { formatInterval, isMastered } from "../store/srs";
import { isKnown, toggleBookmark, toggleKnown, useStore } from "../store/store";
import { CoreImageToy, hasCoreToy, OppositeSlider } from "./CoreImageLab";
import { Illustration } from "./Illustration";
import { Speak } from "./Speak";
import { shareWord } from "./share";
import { toast } from "./Toast";
import { openWord } from "../lib/router";
import { InteractiveSentence } from "./WordLookup";

const DEFAULT_TITLE = "词源 · CORE 850";
const OGDEN_CAT_NAMES: Record<string, string> = {
  OP: "OP 操作词",
  PT: "PT 可画事物",
  GT: "GT 一般事物",
  QG: "QG 一般性质",
  QO: "QO 对立性质",
};

export function Highlight({ text, word }: { text: string; word: string }) {
  const parts = splitHighlight(text, word);
  if (!parts) return <>{text}</>;
  return (
    <>
      {parts[0]}
      <mark>{parts[1]}</mark>
      {parts[2]}
    </>
  );
}

export function Pronounce({
  entry,
  refw,
}: {
  entry: Entry;
  refw: WordRef | Entry;
}) {
  const atlas = useAtlas();
  const accent = useStore((s) => s.settings.accent);
  const hasUkAudio = Boolean(atlas.audio(refw, "uk"));
  const hasUsAudio = Boolean(atlas.audio(refw, "us"));
  const both = (entry.uk && entry.us && entry.uk !== entry.us) || (hasUkAudio && hasUsAudio);
  const items: ["uk" | "us", string, string][] = both
    ? [
        ["uk", "英", entry.uk || entry.us],
        ["us", "美", entry.us || entry.uk],
      ]
    : [[accent, accent === "uk" ? "英" : "美", entry.uk || entry.us]];
  if (!both && items[0][2] === "") return null;
  return (
    <div className="pron">
      {(accent === "us" ? [...items].reverse() : items).map(
        ([acc, label, ipa]) => (
          <Speak
            key={acc}
            url={atlas.audio(refw, acc)}
            text={entry.w}
            accent={acc}
            size="sm"
            label={
              <>
                <em>{label}</em>
                <span className="ipa">{ipa}</span>
              </>
            }
          />
        ),
      )}
    </div>
  );
}

export function EntryView({
  entry,
  mode = "detail",
  eager = true,
}: {
  entry: Entry;
  mode?: "detail" | "intro" | "reveal";
  eager?: boolean;
}) {
  const atlas = useAtlas();
  const ref = atlas.byId.get(entry.id);
  const card = useStore((s) => s.progress.cards[entry.id]);
  const saved = useStore((s) => s.progress.bookmarks.includes(entry.id));
  const known = useStore((s) => isKnown(s.progress, entry.id));
  const accent = useStore((s) => s.settings.accent);
  const sfx = useStore((s) => s.settings.sfx);
  const firstZh = entry.senses[0]?.zh ?? "";

  // Interactive visual stage mode: painting | toy | curtain
  const toyAvailable = hasCoreToy(entry.id);
  const pairId = useMemo(() => {
    for (const a of entry.ant) {
      const hit = atlas.byWord.get(a.trim().toLowerCase());
      if (hit && hit.id !== entry.id && atlas.img(hit)) return hit.id;
    }
    return null;
  }, [atlas, entry.ant, entry.id]);
  const pairRef = pairId ? atlas.byId.get(pairId) : undefined;
  const { entry: pairEntry } = useEntry(pairId);

  const [visualMode, setVisualMode] = useState<"art" | "toy" | "curtain">("art");
  // Interactive synonym nuance switcher (null = headword, string = synonym word)
  const [focusSyn, setFocusSyn] = useState<string | null>(null);
  // Inline sentence tile builder toggle (in detail mode)
  const [tileOpen, setTileOpen] = useState(false);

  useEffect(() => {
    setVisualMode("art");
    setFocusSyn(null);
    setTileOpen(false);
  }, [entry.id]);

  useEffect(() => {
    if (mode !== "detail" || typeof document === "undefined") return;
    document.title = firstZh
      ? `${entry.w} (${firstZh}) · 词源 CORE 850`
      : `${entry.w} · 词源 CORE 850`;
    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [mode, entry.w, firstZh]);

  const topicIdx = atlas.topics.findIndex((t) => t[0] === entry.topic);
  const topic = atlas.topics[topicIdx];
  const exUrls = [atlas.audio(entry, "ex"), atlas.audio(entry, "ex2")];
  const lookupRelation = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    const hit =
      atlas.byWord.get(clean) ??
      atlas.byWord.get(
        raw
          .replace(/\s*\(.*\)\s*$/, "")
          .trim()
          .toLowerCase(),
      );
    return { label: raw, id: hit && hit.id !== entry.id ? hit.id : undefined };
  };
  const famLinks = entry.fam.map(lookupRelation);
  const synLinks = entry.syn.map(lookupRelation);
  const antLinks = entry.ant.map(lookupRelation);
  const status = known
    ? "已标熟"
    : card
      ? isMastered(card)
        ? "已掌握"
        : "学习中"
      : null;

  const handleToggleKnown = () => {
    const next = !known;
    toggleKnown(entry.id);
    toast(
      next
        ? `已标熟「${entry.w}」，后续学习将跳过`
        : `已取消「${entry.w}」标熟`,
      next ? "ok" : "info",
    );
  };

  return (
    <article className={`entry entry-${mode}`}>
      <div className="entry-art">
        {(toyAvailable || pairRef) && (
          <div className="stage-mode-bar" role="tablist" aria-label="画面互动模式">
            <button
              type="button"
              role="tab"
              aria-selected={visualMode === "art"}
              className={visualMode === "art" ? "is-on" : ""}
              onClick={() => setVisualMode("art")}
            >
              🎨 水彩原图
            </button>
            {toyAvailable && (
              <button
                type="button"
                role="tab"
                aria-selected={visualMode === "toy"}
                className={visualMode === "toy" ? "is-on" : ""}
                onClick={() => setVisualMode("toy")}
              >
                ✋ 动手玩意象
              </button>
            )}
            {pairRef && (
              <button
                type="button"
                role="tab"
                aria-selected={visualMode === "curtain"}
                className={visualMode === "curtain" ? "is-on" : ""}
                onClick={() => setVisualMode("curtain")}
              >
                ↔ 双图拉幕 ({pairRef.word})
              </button>
            )}
          </div>
        )}

        {visualMode === "toy" && toyAvailable ? (
          <CoreImageToy entry={entry} />
        ) : visualMode === "curtain" && pairRef ? (
          <OppositeSlider entry={entry} pairRef={pairRef} pairEntry={pairEntry ?? undefined} />
        ) : (
          <Illustration
            src={atlas.img(entry)}
            word={entry.w}
            topic={topicIdx}
            eager={eager}
            alt={`${entry.w} 插画`}
          />
        )}

        {visualMode === "art" && entry.sceneDesc && (
          <p className="entry-scene-note">
            {entry.setting && <strong>{entry.setting} · </strong>}
            {entry.sceneDesc}
          </p>
        )}
        {entry.tip && (
          <aside className="core-image-hero" aria-label="核心意象">
            <div className="core-image-badge">
              <Lightbulb size={15} strokeWidth={2.2} />
              <span>核心意象 · CORE IMAGE</span>
            </div>
            <p className="core-image-text">{entry.tip}</p>
          </aside>
        )}
      </div>
      <div className="entry-body">
        <header className="entry-head">
          <div className="entry-tags">
            <span className={`chip chip-level lv-${entry.cefr}`}>
              {OGDEN_CAT_NAMES[entry.cefr] ?? entry.cefr}
            </span>
            {topic && <span className="chip">{topic[1]}</span>}
            {entry.setting && entry.setting !== topic?.[1] && (
              <span className="chip">{entry.setting}</span>
            )}
            {status && (
              <span
                className={`chip chip-status ${
                  status === "已标熟"
                    ? "is-known"
                    : status === "已掌握"
                      ? "is-done"
                      : ""
                }`}
              >
                {status}
              </span>
            )}
          </div>
          {mode === "detail" && (
            <div className="entry-actions">
              <button
                type="button"
                className={`icon-btn known-btn ${known ? "is-on" : ""}`}
                onClick={handleToggleKnown}
                aria-pressed={known}
                aria-label={known ? "取消标熟" : "标记为早就认识（跳过学习）"}
                title={known ? "取消标熟" : "标记为早就认识（跳过学习）"}
              >
                <CheckCircle2 size={19} />
              </button>
              <button
                type="button"
                className={`icon-btn ${saved ? "is-on" : ""}`}
                onClick={() => toggleBookmark(entry.id)}
                aria-pressed={saved}
                aria-label={saved ? "取消收藏" : "收藏"}
                title={saved ? "取消收藏" : "收藏"}
              >
                {saved ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => shareWord(atlas, entry)}
                aria-label="生成分享卡片"
                title="生成分享卡片"
              >
                <Share2 size={19} />
              </button>
            </div>
          )}
        </header>
        {ref && (
          <p className="specimen">
            № {String(entry.num ?? ref.order + 1).padStart(4, "0")}
            <i />
            Ogden 850
          </p>
        )}
        <h2 className="headword" lang="en">
          {entry.w}
        </h2>
        <Pronounce entry={entry} refw={ref ?? entry} />

        <ol className="senses">
          {entry.senses.map((s, i) => (
            <li key={i}>
              <span className="pos">{s.pos}</span>
              <span className="zh">{s.zh}</span>
              {s.en && (
                <span className="en" lang="en">
                  {s.en}
                </span>
              )}
            </li>
          ))}
        </ol>

        {entry.ex.length > 0 && (
          <section className="block">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
              <h3 className="eyebrow" style={{ margin: 0 }}>例句</h3>
              {mode === "detail" && entry.ex[0].en.trim().split(/\s+/).length >= 3 && (
                <button
                  type="button"
                  className={`chip-btn ${tileOpen ? "is-on" : ""}`}
                  style={{ height: 28, padding: "0 10px", fontSize: 12 }}
                  onClick={() => setTileOpen((v) => !v)}
                >
                  <Puzzle size={13} style={{ marginRight: 4 }} />
                  {tileOpen ? "收起拼句" : "拼句小试"}
                </button>
              )}
            </div>
            {tileOpen && mode === "detail" ? (
              <InlineTileBuilder sentence={entry.ex[0].en} zh={entry.ex[0].zh} sfx={sfx} />
            ) : (
              <ul className="examples">
                {entry.ex.map((x, i) => (
                  <li key={i}>
                    {entry.ex.length > 1 && (
                      <span className={`ex-tag ${i ? "is-ielts" : ""}`}>
                        {i ? "进阶语境" : "日常"}
                      </span>
                    )}
                    <p className="ex-en" lang="en">
                      {mode === "detail" ? (
                        <InteractiveSentence
                          text={x.en}
                          word={entry.w}
                          entryId={entry.id}
                        />
                      ) : (
                        <Highlight text={x.en} word={entry.w} />
                      )}
                      <Speak
                        url={exUrls[i] ?? null}
                        text={x.en}
                        accent={i === 1 && exUrls[1] ? "us" : accent}
                        size="sm"
                        className="ex-speak"
                      />
                    </p>
                    <p className="ex-zh">{x.zh}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {entry.col.length > 0 && (
          <section className="block">
            <h3 className="eyebrow">常用搭配</h3>
            <ul className="collocations">
              {entry.col.map((c) => {
                const { en, zh } = splitPair(c);
                return (
                  <li key={c}>
                    <span lang="en">{en}</span>
                    {zh && <small>{zh}</small>}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {(famLinks.length > 0 ||
          (!entry.synDetails?.length && synLinks.length > 0) ||
          antLinks.length > 0) && (
          <section className="block relations">
            {famLinks.length > 0 && (
              <div>
                <h3 className="eyebrow">词族</h3>
                <p>
                  {famLinks.map((f) =>
                    f.id && mode === "detail" ? (
                      <button
                        type="button"
                        key={f.label}
                        className="link"
                        onClick={() => openWord(f.id!)}
                      >
                        {f.label}
                      </button>
                    ) : (
                      <span key={f.label}>{f.label}</span>
                    ),
                  )}
                </p>
              </div>
            )}
            {!entry.synDetails?.length && synLinks.length > 0 && (
              <div>
                <h3 className="eyebrow">近义</h3>
                <p>
                  {synLinks.map((s) =>
                    s.id && mode === "detail" ? (
                      <button
                        type="button"
                        key={s.label}
                        className="link"
                        onClick={() => openWord(s.id!)}
                      >
                        {s.label}
                      </button>
                    ) : (
                      <span key={s.label}>{s.label}</span>
                    ),
                  )}
                </p>
              </div>
            )}
            {antLinks.length > 0 && (
              <div>
                <h3 className="eyebrow">反义对照</h3>
                <p>
                  {antLinks.map((a) =>
                    a.id && mode === "detail" ? (
                      <button
                        type="button"
                        key={a.label}
                        className="link"
                        onClick={() => openWord(a.id!)}
                      >
                        {a.label}
                      </button>
                    ) : (
                      <span key={a.label}>{a.label}</span>
                    ),
                  )}
                </p>
              </div>
            )}
          </section>
        )}

        {entry.note && <p className="usage-note">义项核验：{entry.note}</p>}

        {mode === "detail" && card && (
          <p className="memory-note">
            {card.due <= Date.now()
              ? "现在可以复习"
              : `下次复习 ${formatInterval(card.due - Date.now())}后`}{" "}
            · 记忆稳定度 {card.s < 1 ? "<1" : Math.round(card.s)} 天 · 已复习{" "}
            {card.reps} 次
          </p>
        )}
      </div>

      {entry.synDetails && entry.synDetails.length > 0 && (
        <section className="entry-footer-band syn-detail-block">
          <div className="syn-detail-bar">
            <h3 className="eyebrow">换个词会怎样？近义词互动辨析</h3>
            <div className="nuance-pills" role="tablist" aria-label="切换近义词对比">
              <button
                type="button"
                role="tab"
                aria-selected={focusSyn === null}
                className={`nuance-pill ${focusSyn === null ? "is-on" : ""}`}
                onClick={() => setFocusSyn(null)}
              >
                主词 · {entry.w}
              </button>
              {entry.synDetails.map((sd) => (
                <button
                  key={sd.word}
                  type="button"
                  role="tab"
                  aria-selected={focusSyn === sd.word}
                  className={`nuance-pill ${focusSyn === sd.word ? "is-on" : ""}`}
                  onClick={() => setFocusSyn(sd.word)}
                >
                  {sd.word}
                </button>
              ))}
            </div>
          </div>

          {(() => {
            const activeSd = focusSyn ? entry.synDetails.find((x) => x.word === focusSyn) : null;
            return (
              <div className="nuance-spotlight">
                {activeSd ? (
                  <>
                    <div>
                      <span className="nuance-tag is-alt">换成 {activeSd.word}</span>
                      <strong>{activeSd.def}</strong> — {activeSd.vs}
                      {activeSd.use && (
                        <span className="nuance-eg" lang="en">
                          “{activeSd.use}”
                        </span>
                      )}
                    </div>
                    {activeSd.use && <Speak url={null} text={activeSd.use} accent={accent} size="sm" />}
                  </>
                ) : (
                  <>
                    <div>
                      <span className="nuance-tag">主词焦点 · {entry.w}</span>
                      <strong>{entry.senses[0]?.zh}</strong> — {entry.tip}
                    </div>
                    {entry.ex[0] && <Speak url={exUrls[0] ?? null} text={entry.ex[0].en} accent={accent} size="sm" />}
                  </>
                )}
              </div>
            );
          })()}

          <div className="syn-detail-grid">
            {entry.synDetails.map((sd) => {
              const hit = lookupRelation(sd.word);
              const isFocused = focusSyn === sd.word;
              return (
                <div
                  key={sd.word}
                  className={`syn-detail-card ${isFocused ? "is-focused" : ""}`}
                  onClick={() => setFocusSyn(isFocused ? null : sd.word)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setFocusSyn(isFocused ? null : sd.word);
                    }
                  }}
                >
                  <div className="syn-detail-head">
                    {hit.id && mode === "detail" ? (
                      <button
                        type="button"
                        className="syn-detail-word link"
                        onClick={(e) => {
                          e.stopPropagation();
                          openWord(hit.id!);
                        }}
                      >
                        {sd.word}
                      </button>
                    ) : (
                      <span className="syn-detail-word" lang="en">
                        {sd.word}
                      </span>
                    )}
                    <span onClick={(e) => e.stopPropagation()}>
                      <Speak url={null} text={sd.word} accent={accent} size="sm" />
                    </span>
                  </div>
                  {sd.def && <p className="syn-detail-def">{sd.def}</p>}
                  {sd.vs && (
                    <p className="syn-detail-vs">
                      <b>辨析：</b>
                      {sd.vs}
                    </p>
                  )}
                  {sd.use && (
                    <p className="syn-detail-use" lang="en">
                      <span>“{sd.use}”</span>
                      <span onClick={(e) => e.stopPropagation()}>
                        <Speak url={null} text={sd.use} accent={accent} size="sm" />
                      </span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}

function InlineTileBuilder({ sentence, zh, sfx }: { sentence: string; zh: string; sfx: boolean }) {
  const tokens = useMemo(() => sentence.trim().split(/\s+/), [sentence]);
  const bank = useMemo(
    () => shuffle(tokens.map((t, i) => ({ id: i, text: t })), hashSeed(sentence)),
    [tokens, sentence],
  );
  const [picked, setPicked] = useState<number[]>([]);
  const [status, setStatus] = useState<"idle" | "ok" | "wrong">("idle");

  const add = (id: number) => {
    if (picked.includes(id)) return;
    setPicked((p) => [...p, id]);
    setStatus("idle");
  };
  const remove = (id: number) => {
    setPicked((p) => p.filter((x) => x !== id));
    setStatus("idle");
  };
  const check = () => {
    const built = picked.map((id) => tokens[id]).join(" ");
    const ok = built.toLowerCase() === tokens.join(" ").toLowerCase();
    setStatus(ok ? "ok" : "wrong");
    if (sfx) void cue(ok ? "correct" : "wrong");
  };

  return (
    <div className="inline-tile-box">
      <p className="inline-tile-zh">{zh}</p>
      <div className={`tile-tray ${status === "ok" ? "is-ok" : status === "wrong" ? "is-wrong" : ""}`}>
        {picked.length === 0 ? (
          <span className="tile-placeholder">点下方英文词块，按顺序拼出原版例句…</span>
        ) : (
          picked.map((id) => (
            <button key={id} type="button" className="word-tile is-placed" onClick={() => remove(id)}>
              {tokens[id]}
            </button>
          ))
        )}
      </div>
      <div className="tile-bank">
        {bank.map((t) => {
          const used = picked.includes(t.id);
          return (
            <button
              key={t.id}
              type="button"
              className={`word-tile ${used ? "is-used" : ""}`}
              disabled={used}
              onClick={() => add(t.id)}
            >
              {t.text}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 10 }}>
        <button
          type="button"
          className="btn btn-primary"
          style={{ height: 34, padding: "0 14px", fontSize: 13 }}
          disabled={picked.length !== tokens.length}
          onClick={check}
        >
          检查句序
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          style={{ height: 34, padding: "0 12px", fontSize: 12.5 }}
          onClick={() => {
            setPicked([]);
            setStatus("idle");
          }}
        >
          <RotateCcw size={13} /> 重置
        </button>
        {status === "ok" && <span style={{ fontSize: 13, fontWeight: 700, color: "var(--sage-ink)" }}>✓ 拼对了！</span>}
        {status === "wrong" && <span style={{ fontSize: 13, fontWeight: 700, color: "var(--terra)" }}>顺序还差一点，再试试！</span>}
      </div>
    </div>
  );
}
