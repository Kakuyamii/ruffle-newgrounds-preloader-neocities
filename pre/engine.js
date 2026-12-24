(function () {
  var canvas = document.getElementById("stage"), ctx = canvas.getContext("2d");
  enhanceContext(ctx);
  var born = {}, tick = 0, mainFrame = 0, start = Date.now(), hits = [], over = null, progress = 0;

  function cx(c) { return new cxform(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7]); }
  function layer(from) {
    var c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
    var x = c.getContext("2d"); enhanceContext(x); x.applyTransforms(from._matrix); return x;
  }
  function paste(to, x, mode) {
    var m = to._matrix; to.save(); to.setTransform(1, 0, 0, 1, 0, 0);
    to.globalCompositeOperation = mode; to.drawImage(x.canvas, 0, 0); to.restore(); to._matrix = m;
  }
  function list(g, items, color, key) {
    for (var i = 0; i < items.length; i++) {
      var o = items[i][1];
      if (!o.k) { item(g, o, color, key + "/" + items[i][0]); continue; }
      var mask = layer(g), body = layer(g), end = o.k;          // masked group
      item(mask, o, cx([0, 0, 0, 255, 256, 256, 256, 256]), key + "/m"); // Flash masks ignore alpha
      while (i + 1 < items.length && items[i + 1][0] <= end) {
        i++; item(body, items[i][1], color, key + "/" + items[i][0]);
      }
      paste(body, mask, "destination-in"); paste(g, body, "source-over");
    }
  }
  function item(g, o, color, key) {
    var m = (o.m || [1, 0, 0, 1, 0, 0]).slice(), id = o.id;
    if (o.n === "bar") { m[0] *= progress; m[1] *= progress; }
    if (o.c) color = color.merge(cx(o.c));
    g.save(); g.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    if (SHAPES[id]) SHAPES[id](g, color, 0, o.r || 0, tick);
    else if (DATA.buttons[id]) button(g, id, color, key);
    else if (DATA.sprites[id]) {
      var frames = DATA.sprites[id], f;
      if (id === DATA.main) f = mainFrame;
      else {
        var k = key + ":" + id;
        if (!(k in born)) born[k] = tick;
        f = tick - born[k];
        f = id in DATA.stops ? Math.min(f, DATA.stops[id]) : f % frames.length;
      }
      list(g, frames[f], color, key);
    }
    g.restore();
  }
  function button(g, id, color, key) {
    var records = DATA.buttons[id];
    function state(bit) { return records.filter(function (r) { return r.s & bit; })
      .sort(function (a, b) { return a.d - b.d; }).map(function (r) { return [r.d, r]; }); }
    // Measure the hit area by drawing it off screen and finding its pixels
    var probe = layer(g); list(probe, state(8), color, key + "/h");
    hits.push({ id: id, ctx: probe });
    list(g, state(over === id ? 2 : 1), color, key);
  }
  function draw() {
    hits = [];
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save(); ctx.transform(canvas.width / 640 / 20, 0, 0, canvas.height / 360 / 20, 0, 0); // transform, not scale: masks copy it
    list(ctx, DATA.root, cx([0, 0, 0, 0, 256, 256, 256, 256]), "root");
    ctx.restore();
  }
  function buttonAt(e) {
    var r = canvas.getBoundingClientRect();
    var x = (e.clientX - r.left) * canvas.width / r.width, y = (e.clientY - r.top) * canvas.height / r.height;
    for (var i = hits.length - 1; i >= 0; i--)
      if (hits[i].ctx.getImageData(x, y, 1, 1).data[3] > 0) return hits[i].id;
    return null;
  }
  canvas.addEventListener("mousemove", function (e) {
    over = buttonAt(e); canvas.style.cursor = over === null ? "default" : "pointer";
  });
  canvas.addEventListener("click", function (e) {
    var id = buttonAt(e);
    if (id === null) return;
    if (id === DATA.play) window.parent.postMessage("closePreloader", "*");
    else window.open("http://www.newgrounds.com", "_blank");
  });
  function step() {
    tick++;
    progress = Math.min(1, (Date.now() - start) / DATA.wait);
    if (progress === 1 && mainFrame < DATA.sprites[DATA.main].length - 1) mainFrame++;
    draw();
  }
  step(); setInterval(step, 1000 / 30);
})();
