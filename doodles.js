(() => {
  const canvas = document.getElementById("page-doodles");
  const context = canvas.getContext("2d");
  const colors = [
    "#d64545", "#e77c30", "#d8ad25", "#499951",
    "#219ca4", "#426cc4", "#894eb5", "#222222"
  ];
  const strokes = [];
  let activeStroke = null;
  let renderPending = false;

  function render() {
    renderPending = false;

    const scale = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }

    context.resetTransform();
    context.clearRect(0, 0, width, height);
    context.setTransform(
      scale, 0, 0, scale,
      -window.scrollX * scale, -window.scrollY * scale
    );
    context.lineWidth = 2;
    context.lineCap = "round";
    context.lineJoin = "round";

    for (const { points, color } of strokes) {
      if (points.length < 2) continue;
      context.strokeStyle = color;
      context.beginPath();
      context.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length; index++) {
        context.lineTo(points[index].x, points[index].y);
      }
      context.stroke();
    }
  }

  function requestRender() {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(render);
  }

  function finishStroke() {
    if (activeStroke?.points.length === 1) strokes.pop();
    activeStroke = null;
  }

  window.addEventListener("pointerdown", (event) => {
    if (
      activeStroke ||
      event.button !== 0 ||
      event.pointerType === "touch" ||
      event.target.closest("#brush-sketch, a, button, input, textarea, select, [contenteditable]")
    ) return;

    activeStroke = {
      pointerId: event.pointerId,
      color: colors[strokes.length % colors.length],
      points: [{ x: event.pageX, y: event.pageY }]
    };
    strokes.push(activeStroke);
  });

  window.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activeStroke?.pointerId) return;
    activeStroke.points.push({ x: event.pageX, y: event.pageY });
    requestRender();
  });

  for (const eventName of ["pointerup", "pointercancel"]) {
    window.addEventListener(eventName, (event) => {
      if (event.pointerId === activeStroke?.pointerId) finishStroke();
    });
  }

  window.addEventListener("blur", finishStroke);
  window.addEventListener("scroll", requestRender, { passive: true });
  window.addEventListener("resize", requestRender);

  for (const eventName of ["selectstart", "dragstart"]) {
    document.addEventListener(eventName, (event) => {
      if (activeStroke) event.preventDefault();
    });
  }

  requestRender();
})();