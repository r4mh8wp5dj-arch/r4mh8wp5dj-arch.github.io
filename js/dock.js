(function () {
  var dock = document.querySelector('.dock');
  if (!dock) return;
  var badges = [].slice.call(document.querySelectorAll('.hero .appstore, .cta .appstore'));
  if (!badges.length || !('IntersectionObserver' in window)) return;
  var seen = new Map();
  function update() {
    var any = false;
    seen.forEach(function (v) { if (v) any = true; });
    dock.classList.toggle('on', !any);
    dock.inert = any;
  }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { seen.set(e.target, e.isIntersecting); });
    update();
  });
  badges.forEach(function (b) { seen.set(b, true); io.observe(b); });
  update();
})();
