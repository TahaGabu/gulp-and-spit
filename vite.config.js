// One classic deferred bundle also allows opening the exported HTML from disk.
export default {
  base: './',
  build: {
    target: 'es2020',
    modulePreload: false,
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        format: 'iife',
        codeSplitting: false
      }
    }
  },
  plugins: [{
    name: 'offline-entry',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html.replace('type="module" crossorigin', 'defer').replace('rel="stylesheet" crossorigin', 'rel="stylesheet"');
      }
    }
  }]
};
