<!--
  Shows a screenshot or the video in a window with a title bar, like the app on the desktop.
  Screenshots in Markdown get it with `![…](…){.window}` (config.mts). It consists of spans,
  because Markdown images are inside a paragraph.
-->
<template>
  <span class="app-window">
    <span class="app-window-bar" aria-hidden="true">
      <span class="app-window-dots"><i /><i /><i /></span>
      OGS Planer
    </span>
    <slot />
  </span>
</template>

<style scoped>
/* The app has no dark mode, so its window looks the same on light and dark pages. */
.app-window {
  display: block;
  overflow: hidden;
  border: 1px solid #cbd0d8;
  border-radius: 8px;
  background: #fff;
}

.app-window-bar {
  display: flex;
  position: relative;
  align-items: center;
  justify-content: center;
  height: 32px;
  border-bottom: 1px solid #d9dde3;
  background: #eceef1;
  color: #4b5563;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
}

.app-window-dots {
  display: flex;
  position: absolute;
  left: 12px;
  gap: 6px;
}

.app-window-dots i {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

/* The colors of the window buttons on macOS */
.app-window-dots i:nth-child(1) {
  background: #ff5f57;
}

.app-window-dots i:nth-child(2) {
  background: #febc2e;
}

.app-window-dots i:nth-child(3) {
  background: #28c840;
}

.app-window :slotted(img),
.app-window :slotted(video) {
  display: block;
  width: 100%;
  max-width: none;
  height: auto;
  margin: 0;
  border: 0;
  border-radius: 0;
}

/* The window cuts off everything outside, so the focus ring is inside. */
.app-window :slotted(img:focus-visible) {
  outline-offset: -2px;
}
</style>
