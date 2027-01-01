<template>
  <Transition name="fade">
    <Loading v-if="loading" />
  </Transition>
  <Background />
  <div class="page" :class="{ ready: !loading, 'panel-return': returning, hidden: loading }">
    <main class="container">
      <section class="col">
        <div
          class="logo-row rise"
          style="--d: 0.05s"
          role="button"
          tabindex="0"
          @click="enterPanel($event)"
          @keydown.enter="enterPanel($event)"
        >
          <LogoBadge :size="58" />
          <h1 class="site-name">
            <span class="sn-main">{{ siteNameParts[0] }}</span
            ><span v-if="siteNameParts[1]" class="sn-suffix">{{ siteNameParts[1] }}</span>
          </h1>
        </div>
        <GreetCard v-if="homeCards.greet" class="rise" style="--d: 0.18s" />
        <AnnouncementCard v-if="homeCards.announce" class="rise" style="--d: 0.3s" />
      </section>
      <section class="right-col rise" style="--d: 0.12s">
        <div class="bento">
          <Hitokoto v-if="homeCards.hitokoto" />
          <ClockCard v-if="homeCards.clock" />
          <WeatherCard v-if="homeCards.weather" />
        </div>
        <SiteLinks v-if="homeCards.siteLinks" />
      </section>
    </main>
    <Footer class="rise" style="--d: 0.55s" />
  </div>
  <!-- 时长显式给：面板本体不做过渡（一动背景就跟着动），
       动画全在面板内部（卡片错峰浮起/沉下），靠 class 钩子触发，所以要让 Vue
       把 enter/leave-active 保留足够久 -->
  <!-- 首次打开才挂载，之后只切显示：面板一卸载，里面的音乐卡就跟着销毁、<audio> 停播，
       所以改成「挂载一次后常驻」。display:none 期间浏览器不渲染，没有额外绘制开销。
       进/离场动画用自定义的 anim-in / anim-out 类驱动，不走 Vue 的 <Transition>——
       v-if + v-show + Transition 三者叠加时离场会偶发卡住，面板点返回关不掉。 -->
  <MorePanel
    v-if="panelBuilt"
    :class="panelAnim ? 'anim-' + panelAnim : ''"
    :style="{ display: showMore ? '' : 'none' }"
    @close="closePanel"
  />
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted, defineAsyncComponent } from "vue";
import { siteConfig } from "@/config";
import { applyTilt } from "@/utils/tilt";
import { firework, tip } from "@/utils/fx";
import { initCursor } from "@/utils/cursor";
import Loading from "@/components/Loading.vue";
import Background from "@/components/Background.vue";
import LogoBadge from "@/components/LogoBadge.vue";
import GreetCard from "@/components/GreetCard.vue";
import AnnouncementCard from "@/components/AnnouncementCard.vue";
// 二级面板按需加载，避免音乐、资讯等非首屏模块进入首页主包。
const MorePanel = defineAsyncComponent({
  loader: () => import("@/components/MorePanel.vue"),
  loadingComponent: Loading,
  delay: 160,
  timeout: 15000,
});
import Hitokoto from "@/components/Hitokoto.vue";
import ClockCard from "@/components/ClockCard.vue";
import WeatherCard from "@/components/WeatherCard.vue";
import SiteLinks from "@/components/SiteLinks.vue";
import Footer from "@/components/Footer.vue";

// 站名拆成「主名 + 后缀」两段渲染：主名大字、后缀小一号（`.top` 这种 TLD），
// 配上手写体就是导航站常见的那种艺术字观感
const siteNameParts = computed(() => {
  const n = String(siteConfig.siteName || "").trim();
  const i = n.indexOf(".");
  return i > 0 ? [n.slice(0, i), n.slice(i)] : [n, ""];
});

const loading = ref(true);
// 二级「探索更多」面板开关
const showMore = ref(false);
// 面板是否已经挂载过：第一次打开才建 DOM，之后常驻（切显示），保证里面的音乐卡不被销毁
const panelBuilt = ref(false);
// 返回一级时给主页内容补一次浮起动画（见样式里的 .panel-return）
const returning = ref(false);
let returnTimer = null;
// 主页卡片开关（siteConfig.homeCards，缺省视为开启）
const homeCards = {
  greet: siteConfig.homeCards?.greet !== false,
  announce: siteConfig.homeCards?.announce !== false,
  hitokoto: siteConfig.homeCards?.hitokoto !== false,
  clock: siteConfig.homeCards?.clock !== false,
  weather: siteConfig.homeCards?.weather !== false,
  siteLinks: siteConfig.homeCards?.siteLinks !== false,
};

// 面板进/离场的动画类：进场 620ms 让卡片错峰浮起，离场 380ms 淡出 + 卡片沉下
const panelAnim = ref("");
let panelAnimTimer = null;

function setPanelAnim(name, ms) {
  clearTimeout(panelAnimTimer);
  panelAnim.value = name;
  panelAnimTimer = setTimeout(() => (panelAnim.value = ""), ms);
}

function closePanel() {
  setPanelAnim("out", 380);
  showMore.value = false;
}

// 点击进入面板：在鼠标位置放一朵小烟花 + 冒一句提示（文案见 config.panelTips）
const panelTips = Array.isArray(siteConfig.panelTips) ? siteConfig.panelTips.filter(Boolean) : [];
let panelTipIdx = 0;

function enterPanel(ev) {
  // 键盘触发时没有坐标，就用入口元素中心
  let x = ev && typeof ev.clientX === "number" ? ev.clientX : null;
  let y = ev && typeof ev.clientY === "number" ? ev.clientY : null;
  if (x === null) {
    const el = ev && ev.currentTarget;
    const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
    if (r) {
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }
  }
  firework(x, y);
  if (panelTips.length) {
    tip(x, y, panelTips[panelTipIdx++ % panelTips.length]);
  }
  setPanelAnim("in", 620);
  showMore.value = true;
}

// 面板打开时锁定背景滚动；关闭时给主页补一次"浮起"接住二级卡片的依次沉下
watch(showMore, (v) => {
  document.body.style.overflow = v ? "hidden" : "";
  if (v) panelBuilt.value = true;
  if (!v) {
    returning.value = true;
    clearTimeout(returnTimer);
    returnTimer = setTimeout(() => (returning.value = false), 520);
  }
});

onMounted(() => {
  // 历史遗留：早期版本把视图/全屏状态存在本地（刷新后停留原界面），现已去掉，顺手清掉这些键
  try {
    ["zlion_view", "zlion_scroll", "zlion_fs", "zlion_fs_view"].forEach((k) => localStorage.removeItem(k));
  } catch {
    // 忽略
  }
  document.title = siteConfig.pageTitle;
  // 配置了自定义 logo 时，favicon 同步替换
  if (siteConfig.logo) {
    const fav = document.querySelector("link[rel='icon']");
    if (fav) fav.href = siteConfig.logo;
  }

  // 首屏以极光背景作为即时兜底，不再等待远程壁纸；壁纸在后台加载并平滑渐入。
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    loading.value = false;
    nextTick(() => applyTilt());
  };
  const bgReady = new Promise((res) =>
    window.addEventListener("bg-ready", res, { once: true })
  );
  const minWait = new Promise((res) => setTimeout(res, 360));
  const timeout = new Promise((res) => setTimeout(res, 1100));
  // 壁纸快速就绪时仍保持轻微开场停顿；网络较慢时最多等待 1.1 秒。
  Promise.race([Promise.all([bgReady, minWait]), timeout]).then(start);

  // 自定义光标 + 鼠标涟漪
  if (siteConfig.clickEffect) {
    initCursor();
  }
});

onUnmounted(() => clearTimeout(returnTimer));
</script>

<style scoped>
.page {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 1;
  /* 进场动画的 26px 下移位移会把页脚推出视口、闪出一条滚动条（动画结束消失引起页面右移）；
     clip 就地裁掉这点溢出，滚动条不再出现 */
  overflow: clip;
}

/* 加载期间隐藏主页内容：加载层透明透出底部壁纸，不能让主页卡片一并露出。
   用 visibility 而非 display/opacity——不影响 ready 后 rise 动画的 backward 填充 */
.page.hidden {
  visibility: hidden;
}

.container {
  flex: 1;
  width: 100%;
  max-width: 1360px;
  margin: 0 auto;
  padding: clamp(28px, 4.2vw, 56px) clamp(20px, 3.5vw, 44px) 24px;
  display: grid;
  /* 左列固定最大宽、右列吃满余量：右列（天气/站点）获得更多空间，左列信息密度更稳 */
  grid-template-columns: minmax(0, 0.88fr) minmax(0, 1.12fr);
  gap: clamp(28px, 4vw, 52px);
  /* 视口富余时整体垂直居中，内容超高时自动退化为顶对齐（避免裁顶） */
  align-content: center;
  align-content: safe center;
}

.col {
  display: flex;
  flex-direction: column;
  gap: 26px;
}

/* 左列卡片统一高度 */
.col > .glass {
  min-height: 170px;
}

.logo-row {
  display: flex;
  align-items: center;
  gap: 16px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

/* 二级面板过渡：面板本体不做任何动画。
   它自带一张壁纸层，面板一动背景就整块跟着平移，非常假（上一版整屏滑动就是这么丑的）；
   而面板背景与一级是同一张壁纸，所以"瞬间出现/消失"在视觉上本来就是无缝的。
   真正的动效交给面板内部的卡片（依次浮起 / 反向沉下，见 MorePanel），
   以及下面的"返回一级时主页内容轻轻浮起"。 */

/* 从二级返回一级：二级卡片是依次沉下去的，主页若直接硬切出现会很生硬，
   让主页内容轻轻浮起一次接住。对 .container 整体做位移——只改 transform，
   不会像 opacity 那样压住卡片的 backdrop-filter（这是本项目反复踩过的坑）。 */
.page.panel-return .container {
  animation: page-return 0.42s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}

@keyframes page-return {
  from {
    transform: translateY(14px);
  }
  to {
    transform: none;
  }
}

.site-name {
  font-size: clamp(1.8rem, 3vw, 2.6rem);
  /* 手写体没有粗体字重，font-weight 交给浏览器合成会糊，这里用 normal */
  font-weight: 400;
  font-family: "Pacifico", system-ui, sans-serif;
  letter-spacing: 0.5px;
  background: linear-gradient(120deg, #fff 30%, #a5b4fc 70%, #67e8f9);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* 后缀（.top 之类）小一号，与主名拉开层次 */
.site-name .sn-suffix {
  font-size: 0.62em;
  letter-spacing: 0;
}

/* 右列：一言/时间 等宽，天气长卡横跨整行，下面是网站列表 */
.right-col {
  display: flex;
  flex-direction: column;
  gap: 26px;
}

.bento {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  grid-auto-rows: minmax(164px, auto);
}

.bento > .glass {
  height: 100%;
}

.bento .weather {
  grid-column: span 2;
}

/* 载入页揭开后触发上滑进场 + 渐显。位移+透明度同时做：
   透明度动画会让 Chromium 暂停 backdrop-filter 渲染，卡片可能"先透底后模糊"，
   但渐显能显著柔化揭开瞬时的出现感，且卡片处于进场位移中，视觉缺陷不明显。
   曲线换 spring 族（先快后柔），配合 22px 位移比原来的 26px 更轻盈。
   注意从 opacity 0 渐变：.page.hidden（visibility:hidden）揭开时 backward 填充
   正好从透明 + 位移开始，与载入层淡出衔接成一次完整的渐显。 */
.page.ready .rise {
  animation: rise 0.9s cubic-bezier(0.16, 1, 0.3, 1) var(--d, 0s) backwards;
}

@keyframes rise {
  from {
    transform: translateY(22px);
    opacity: 0;
  }
  to {
    transform: none;
    opacity: 1;
  }
}

@media (max-width: 980px) {
  .container {
    /* minmax(0,…) 同桌面：防 nowrap 长句的 min-content 撑爆轨道致横向溢出 */
    grid-template-columns: minmax(0, 1fr);
    gap: 24px;
    padding: 28px 18px 16px;
    align-content: start;
  }

  .col,
  .right-col {
    min-width: 0;
  }

  .col > .glass {
    min-height: 0;
  }

  .bento {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: minmax(128px, auto);
  }

  /* 天气卡移动端改为内容自适应高度，容纳纵向堆叠的曲线 */
  .bento .weather {
    grid-column: auto;
    height: auto;
    min-height: 0;
  }
}

@media (max-width: 520px) {
  .container {
    gap: 22px;
    padding: 24px 14px 12px;
  }

  .col,
  .right-col {
    gap: 18px;
  }

  .logo-row {
    gap: 13px;
  }

  .logo-row :deep(svg),
  .logo-row :deep(.logo-img) {
    width: 50px;
    height: 50px;
  }

  .bento {
    gap: 12px;
  }

  .footer {
    padding: 18px 12px;
    font-size: 0.72rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .page.ready .rise {
    animation: none;
  }
}</style>
