import { ArrowUpRight, Database, Github, Heart } from "lucide-react";
import { useAtlas } from "../atlas/context";
import { REPO_URL } from "../config";

const BASE = import.meta.env.BASE_URL;

export function About() {
  const atlas = useAtlas();
  return (
    <div className="page about">
      <header className="about-hero">
        <img src={`${BASE}atlas/img/come.webp`} alt="" style={{ borderRadius: "var(--r)", aspectRatio: "3 / 2", objectFit: "cover" }} />
        <div>
          <p className="eyebrow">关于 词源 · CORE 850</p>
          <h1 className="display">一词一画，学透基础 850 词。</h1>
          <p className="lede">
            结合 C.K. Ogden 1930 年基础英语 850 词体系与原创水彩场景。完整收录全部 {atlas.count.toLocaleString()} 词，每词配备原图水彩画、核心意象、英美及例句离线发音、原版例句与近义词深度辨析，底层采用 FSRS 间隔复习与主动回忆闯关。
          </p>
          <p className="lede">
            开源底座致谢 <a href={REPO_URL} target="_blank" rel="noreferrer">词光 Word Atlas (MIT)</a>，原词卡与近义词辨析内容致谢 <a href="https://ogden.munch.love/" target="_blank" rel="noreferrer">虎小象 · Ogden’s Basic English</a>。
          </p>
          <div className="about-actions">
            <a className="btn btn-primary" href="https://ogden.munch.love/" target="_blank" rel="noreferrer">
              <Database size={18} /> 虎小象 Ogden 原站
            </a>
            <a className="btn btn-ghost" href={REPO_URL} target="_blank" rel="noreferrer">
              <Github size={18} /> 词光 Word Atlas 开源仓库
            </a>
          </div>
        </div>
      </header>

      <div className="about-grid">
        <section className="panel">
          <h3 className="eyebrow">为什么记得住</h3>
          <ul className="feature-list">
            <li>
              <b>先看见。</b>每个词都有一幅画，画的就是第一句例句里发生的事。
            </li>
            <li>
              <b>再想起。</b>选义、看图补句、听音辨词、拼写，从认得走到会写。
            </li>
            <li>
              <b>刚好在快忘时重逢。</b>FSRS 是新版 Anki 用的开源记忆算法，只在你快要遗忘时安排复习。
            </li>
            <li>
              <b>分数诚实。</b>只算第一次作答。答错的词会换个题型再见一面，但不会抬高正确率。
            </li>
            <li>
              <b>进度只属于你。</b>没有账号，没有服务器，数据存在你的浏览器里，随时能导出。
            </li>
          </ul>
        </section>

        <section className="panel">
          <h3 className="eyebrow">快捷键</h3>
          <dl className="keys">
            <div>
              <dt>
                <kbd>⌘</kbd>
                <kbd>K</kbd> 或 <kbd>/</kbd>
              </dt>
              <dd>搜索任何词</dd>
            </div>
            <div>
              <dt>
                <kbd>1</kbd>–<kbd>4</kbd>
              </dt>
              <dd>选择答案</dd>
            </div>
            <div>
              <dt>
                <kbd>Enter</kbd>
              </dt>
              <dd>确认 / 继续</dd>
            </div>
            <div>
              <dt>
                <kbd>←</kbd> <kbd>→</kbd>
              </dt>
              <dd>词卡里切换上一个、下一个</dd>
            </div>
            <div>
              <dt>
                <kbd>Esc</kbd>
              </dt>
              <dd>关闭弹窗</dd>
            </div>
          </dl>
        </section>

        <section className="panel">
          <h3 className="eyebrow">内容从哪里来</h3>
          <p className="muted">
            全部 850 词原词卡、核心意象、原版例句与近义词深度辨析来自虎小象（ogden.munch.love）；全部 850 幅 3:2 家庭手绘水彩插画来自本机静态复核定稿原图（未重新生图）；英音、美音与原版例句音频均为离线神经网络语音合成。
          </p>
          <p className="muted">本应用仅供家庭私人学习使用，不公开发布，也不收集或上传任何数据。</p>
        </section>

        <section className="panel">
          <h3 className="eyebrow">给开发者</h3>
          <p className="muted">
            <code>data/word-atlas.json</code> 和 <code>.csv</code> 是完整词库；<code>public/atlas</code> 里是网页用的分块数据、插画和音频。拿去做 Anki 牌组、背词小程序、浏览器插件，或者 AI 应用的评测集，署名即可。
          </p>
          <a className="link" href={`${REPO_URL}#readme`} target="_blank" rel="noreferrer">
            阅读文档 <ArrowUpRight size={14} />
          </a>
        </section>
      </div>
      <p className="colophon">
        <Heart size={14} /> 做给每一个在背单词的人。
      </p>
    </div>
  );
}
