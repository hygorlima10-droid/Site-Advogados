/* Animações. Tudo respeita "reduzir movimento" do aparelho. */
(function (root) {
  'use strict';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.Motion = { reduced };
})(window);
