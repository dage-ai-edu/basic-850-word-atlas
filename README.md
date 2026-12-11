# 词源 · CORE 850 (`basic-850-word-atlas`)

一词一画，用 850 个最核心的基础英语原点词搭建英语表达的底层世界。

在线访问：**https://dage-ai-edu.github.io/basic-850-word-atlas/**

## 特色内容

- **850 个核心基础词全覆盖**：按 Ogden 基础英语五大词类（`OP 100` 操作词、`PT 200` 可画事物、`GT 400` 一般事物、`QG 100` 一般性质、`QO 50` 对立性质）与 10 大生活场景星群整理。
- **850 幅 3:2 原创水彩场景图**：每词配一幅紧扣原版例句的完整水彩画，不裁切构图。
- **2,550 条离线神经网络音频**：每词均提供英音（UK）、美音（US）与原版例句朗读。
- **核心意象互动实验**：
  - **143 组对立词「双图拉幕」**：左右拖动滑块直观对比 `winter ↔ summer`、`bright ↔ dark`、`come ↔ go` 等反义意象。
  - **10 个高互动意象沙盒**：动手体验 `come / go / across / between / put / keep / balance / make / drop / clock`。
  - **850 词「换个词会怎样？」近义词辨析台**与**拼句小试**。
- **科学记忆闭环**：FSRS 间隔复习算法 + 四图寻宝 + 看图补句 + 拼句闯关 + 听音拼写 + 打字工坊 + 850 颗星 WebGL2 词汇星图。

## 开源致谢

- 底层应用架构基于 [词光 Word Atlas](https://github.com/designfuchen/word-atlas)（MIT License）。
- 850 词原词卡、核心意象与近义词深度辨析来源 [虎小象 · Ogden’s Basic English](https://ogden.munch.love/)。

## 本地开发与构建

```bash
npm ci
npm run dev
# 子路径构建（GitHub Pages）
ATLAS_BASE=/basic-850-word-atlas/ npm run build
```
