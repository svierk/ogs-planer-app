import DefaultTheme from 'vitepress/theme-without-fonts';
import { useData, withBase } from 'vitepress';
import { defineComponent, h } from 'vue';
import AppWindow from './components/AppWindow.vue';
import ImageZoom from './components/ImageZoom.vue';
import './custom.css';

/** The picture at the top of the landing page (`hero.image` in docs/index.md) in a window. */
const HeroImage = defineComponent(() => {
  const { frontmatter } = useData();
  return () => {
    const { src, alt } = frontmatter.value.hero.image;
    return h(AppWindow, null, () => h('img', { src: withBase(src), alt }));
  };
});

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'home-hero-image': () => h(HeroImage),
      // The screenshots of a page open in a zoomable overlay (ImageZoom.vue).
      'layout-bottom': () => h(ImageZoom),
    }),
  enhanceApp({ app }) {
    app.component('AppWindow', AppWindow);
  },
};
