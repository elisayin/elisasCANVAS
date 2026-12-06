(() => {
  const mount = document.getElementById("brush-sketch");
  if (!mount) return;

  const board = { w: 640, h: 960 };
  const smallPaper = { x: 22, y: 184, w: 130, h: 142 };
  const largePaper = { x: 56, y: 216, w: 528, h: 344 };
  const paperCorner = 42;
  const secondsToMaxDrift = 90;
  const scoreGridSize = 64;

  // 有自己的素描图时，放进 images/studies/。
  // 图片还没放进去时，会显示内置的几何体。
  const studies = [
    {
      file: "images/studies/study-01.jpg",
      paths: [
        [[23, 34], [52, 21], [79, 36], [79, 67], [51, 82], [23, 65], [23, 34]],
        [[23, 34], [51, 49], [79, 36]],
        [[51, 49], [51, 82]],
        [[55, 54], [75, 44]], [[55, 62], [75, 52]], [[55, 70], [75, 60]]
      ]
    },
    {
      file: "images/studies/study-02.jpg",
      paths: [
        [[29, 25], [42, 18], [58, 18], [72, 25], [82, 38], [84, 52],
         [79, 66], [69, 77], [54, 83], [40, 81], [27, 74], [18, 61],
         [16, 48], [20, 35], [29, 25]],
        [[27, 72], [40, 75], [55, 71], [69, 62], [80, 49]],
        [[34, 77], [49, 77], [64, 71], [76, 62]]
      ]
    },
    {
      file: "images/studies/study-03.jpg",
      paths: [
        [[29, 32], [32, 25], [42, 20], [57, 19], [69, 23], [75, 30],
         [71, 37], [60, 41], [45, 41], [34, 38], [29, 32]],
        [[29, 32], [29, 70], [35, 76], [48, 80], [61, 79],
         [71, 75], [75, 69], [75, 30]],
        [[64, 43], [64, 75]], [[68, 41], [68, 74]], [[72, 39], [72, 71]]
      ]
    },
    {
      file: "images/studies/study-04.jpg",
      paths: [
        [[49, 17], [20, 69], [25, 75], [38, 80], [55, 82],
         [71, 78], [80, 71], [49, 17]],
        [[21, 69], [34, 65], [51, 64], [67, 66], [80, 71]],
        [[52, 29], [65, 64]], [[54, 40], [69, 65]], [[57, 52], [73, 67]]
      ]
    },
    {
      file: "images/studies/study-05.jpg",
      paths: [
        [[49, 18], [16, 66], [52, 82], [83, 66], [49, 18], [52, 82]],
        [[53, 35], [67, 74]], [[57, 39], [71, 72]],
        [[61, 44], [75, 70]], [[65, 50], [78, 68]]
      ]
    }
  ];

  const easel = new Image();
  const ink = document.createElement("canvas");
  ink.width = largePaper.w;
  ink.height = largePaper.h;
  const pencil = ink.getContext("2d");

  Object.assign(mount.style, {
    width: "100%",
    maxWidth: "640px",
    margin: "2rem auto",
    padding: "0",
    border: "0",
    background: "transparent",
    boxShadow: "none"
  });

  const stage = document.createElement("div");
  stage.style.position = "relative";

  // 整张小纸都是按钮。按钮有可读名称，但纸上没有文字。
  const rollButton = document.createElement("button");
  rollButton.type = "button";
  rollButton.setAttribute("aria-label", "Roll a study");
  Object.assign(rollButton.style, {
    position: "absolute",
    left: `${smallPaper.x / board.w * 100}%`,
    top: `${smallPaper.y / board.h * 100}%`,
    width: `${smallPaper.w / board.w * 100}%`,
    height: `${smallPaper.h / board.h * 100}%`,
    margin: "0",
    padding: "0",
    background: "transparent",
    border: "0",
    cursor: "pointer",
    zIndex: "2"
  });

  const commentsButton = document.createElement("button");
  commentsButton.type = "button";
  commentsButton.textContent = "Comments?";
  commentsButton.disabled = true;
  Object.assign(commentsButton.style, {
    position: "absolute",
    left: `${536 / board.w * 100}%`,
    top: `${591 / board.h * 100}%`,
    transform: "translate(-100%, -100%)",
    margin: "0",
    padding: "0.06em 0.55em",
    whiteSpace: "nowrap",
    fontSize: "clamp(12px, 2.5vw, 20px)",
    color: "#322a21",
    background: "#f3e9d6",
    border: "1px solid #796a58",
    cursor: "pointer",
    zIndex: "2"
  });

  const status = document.createElement("p");
  status.setAttribute("role", "status");
  status.textContent = "Click the small sheet to roll a study.";
  status.style.margin = "0.35em 0 0";
  status.style.fontSize = "clamp(1.15rem, 2vw, 1.5rem)";

  mount.append(stage, status);

  let previewIndex = 0;
  let selectedStudy = null;
  let activeStroke = null;
  let firstStrokeTime = null;
  let movementIndex = 0;
  let inkLength = 0;

  function drawReference(ctx, study, x, y, w, h) {
    if (study.image) {
      const scale = Math.min(w / study.image.width, h / study.image.height);
      const imageWidth = study.image.width * scale;
      const imageHeight = study.image.height * scale;

      ctx.drawImage(
        study.image,
        x + (w - imageWidth) / 2,
        y + (h - imageHeight) / 2,
        imageWidth,
        imageHeight
      );
      return;
    }

    const side = Math.min(w, h);
    ctx.save();
    ctx.translate(x + (w - side) / 2, y + (h - side) / 2);
    ctx.scale(side / 100, side / 100);
    ctx.strokeStyle = "#514b44";
    ctx.lineWidth = 0.95;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (const [start, ...points] of study.paths) {
      ctx.beginPath();
      ctx.moveTo(...start);
      for (const point of points) ctx.lineTo(...point);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawStudySheet(ctx) {
    const { x, y, w, h } = smallPaper;

    ctx.save();
    ctx.shadowColor = "#38291955";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = "#f5eddd";
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    const clipX = x + w / 2 - 31;
    const metal = ctx.createLinearGradient(0, y - 12, 0, y + 9);
    metal.addColorStop(0, "#504d45");
    metal.addColorStop(0.44, "#b5b1a7");
    metal.addColorStop(1, "#5f5b52");

    ctx.fillStyle = metal;
    ctx.fillRect(clipX, y - 12, 62, 21);
    ctx.fillStyle = "#d8d2c5";
    ctx.fillRect(clipX + 9, y - 7, 44, 2);

    drawReference(
      ctx,
      selectedStudy ?? studies[previewIndex],
      x + 8,
      y + 12,
      w - 16,
      h - 24
    );
  }

  function renderBoard(ctx) {
    ctx.clearRect(0, 0, board.w, board.h);

    if (easel.naturalWidth) {
      const imageWidth = 620;
      const imageHeight = imageWidth * easel.naturalHeight / easel.naturalWidth;
      ctx.drawImage(easel, 10, 64, imageWidth, imageHeight);
    }

    // 四角内收，避免笔迹盖住蓝胶带。
    const { x, y, w, h } = largePaper;
    const c = paperCorner;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + c, y);
    ctx.lineTo(x + w - c, y);
    ctx.lineTo(x + w, y + c);
    ctx.lineTo(x + w, y + h - c);
    ctx.lineTo(x + w - c, y + h);
    ctx.lineTo(x + c, y + h);
    ctx.lineTo(x, y + h - c);
    ctx.lineTo(x, y + c);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(ink, x, y);
    ctx.restore();

    drawStudySheet(ctx);
  }

  function clearDrawing() {
    pencil.clearRect(0, 0, ink.width, ink.height);
    activeStroke = null;
    firstStrokeTime = null;
    movementIndex = 0;
    inkLength = 0;
    status.textContent = "Copy the study. Double-click the large sheet to start over.";
  }

  function makeScoreGrid(source, cutoff) {
    const grid = document.createElement("canvas");
    grid.width = scoreGridSize;
    grid.height = scoreGridSize;
    const ctx = grid.getContext("2d");

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, grid.width, grid.height);
    ctx.drawImage(source, 0, 0, grid.width, grid.height);

    const pixels = ctx.getImageData(0, 0, grid.width, grid.height).data;
    const darkness = [];

    for (let i = 0; i < pixels.length; i += 4) {
      darkness.push(255 - (
        0.2126 * pixels[i] +
        0.7152 * pixels[i + 1] +
        0.0722 * pixels[i + 2]
      ));
    }

    const sorted = [...darkness].sort((a, b) => a - b);
    const background = sorted[Math.floor(sorted.length * 0.17)];
    const contrast = Math.max(
      20,
      sorted[Math.floor(sorted.length * 0.96)] - background
    );

    return darkness.map((value) => {
      const strength = (value - background) / contrast;
      return strength > cutoff ? Math.min(1, strength) : 0;
    });
  }

  function measureOverlap(source, target) {
    const size = scoreGridSize;
    let total = 0;
    let overlap = 0;

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const weight = source[y * size + x];
        if (!weight) continue;

        total += weight;
        let best = 0;

        for (let dy = -2; dy <= 2; dy += 1) {
          for (let dx = -2; dx <= 2; dx += 1) {
            const tx = x + dx;
            const ty = y + dy;
            if (tx < 0 || tx >= size || ty < 0 || ty >= size) continue;
            if (target[ty * size + tx]) {
              best = Math.max(best, 1 - Math.hypot(dx, dy) * 0.23);
            }
          }
        }

        overlap += weight * best;
      }
    }

    return total ? overlap / total : 0;
  }

  function getSimilarity() {
    const reference = document.createElement("canvas");
    reference.width = ink.width;
    reference.height = ink.height;

    drawReference(
      reference.getContext("2d"),
      selectedStudy,
      0, 0, reference.width, reference.height
    );

    const expected = makeScoreGrid(reference, 0.27);
    const actual = makeScoreGrid(ink, 0.21);
    const precision = measureOverlap(actual, expected);
    const coverage = measureOverlap(expected, actual);

    if (!precision || !coverage) return 0;
    return Math.round(100 * 2 * precision * coverage / (precision + coverage));
  }

  new p5((p) => {
    p.setup = () => {
      p.pixelDensity(1);
      const canvas = p.createCanvas(board.w, board.h).elt;

      Object.assign(canvas.style, {
        display: "block",
        width: "100%",
        height: "auto",
        margin: "0",
        filter: "none",
        touchAction: "none",
        cursor: "crosshair"
      });

      canvas.setAttribute("aria-label", "Drawing board");
      stage.append(canvas, rollButton, commentsButton);
      p.noLoop();

      easel.onload = () => p.redraw();
      easel.src = "images/canvas.png";

      for (const study of studies) {
        const image = new Image();
        image.onload = () => {
          study.image = image;
          if (!selectedStudy) p.redraw();
        };
        image.src = study.file;
      }

      rollButton.addEventListener("click", () => {
        const nextIndex = studies.length > 1
          ? (previewIndex + 1 + Math.floor(Math.random() * (studies.length - 1))) %
            studies.length
          : 0;

        selectedStudy = null;
        activeStroke = null;
        rollButton.disabled = true;
        commentsButton.disabled = true;

        const spin = setInterval(() => {
          previewIndex = (previewIndex + 1) % studies.length;
          p.redraw();
        }, 85);

        setTimeout(() => {
          clearInterval(spin);
          previewIndex = nextIndex;
          selectedStudy = { ...studies[previewIndex] };
          clearDrawing();
          rollButton.disabled = false;
          commentsButton.disabled = false;
          p.redraw();
        }, 580);
      });

      commentsButton.addEventListener("click", () => {
        if (inkLength < 12) {
          status.textContent = "Make a few marks on the large sheet first.";
          return;
        }

        const score = getSimilarity();
        const comment = score >= 68
          ? "Nice try, but not good enough."
          : "How about putting in some effort?";

        status.textContent = `${score}% · ${comment}`;
      });

      function paperPoint(event) {
        const bounds = canvas.getBoundingClientRect();

        return {
          x: (event.clientX - bounds.left) * board.w / bounds.width - largePaper.x,
          y: (event.clientY - bounds.top) * board.h / bounds.height - largePaper.y
        };
      }

      function onPaper({ x, y }) {
        const { w, h } = largePaper;
        if (x < 0 || x >= w || y < 0 || y >= h) return false;

        const edgeX = Math.min(x, w - x);
        const edgeY = Math.min(y, h - y);
        if (edgeX + edgeY < paperCorner) return false;

        const boardX = x + largePaper.x;
        const boardY = y + largePaper.y;

        const onStudy =
          boardX >= smallPaper.x && boardX < smallPaper.x + smallPaper.w &&
          boardY >= smallPaper.y && boardY < smallPaper.y + smallPaper.h;

        return !onStudy;
      }

      function distort(point) {
        const elapsed = (performance.now() - firstStrokeTime) / 1000;
        const strength = Math.min(1, elapsed / secondsToMaxDrift) ** 1.3;
        const time = elapsed * 0.39;
        const movement = movementIndex * 0.31;
        movementIndex += 1;

        return {
          x: point.x + strength * (
            42 * Math.sin(time) + 22 * (p.noise(movement) - 0.5)
          ),
          y: point.y + strength * (
            34 * Math.cos(time * 0.81) + 24 * (p.noise(movement + 170) - 0.5)
          )
        };
      }

      canvas.addEventListener("pointerdown", (event) => {
        if (!selectedStudy || activeStroke || event.button !== 0) return;

        const point = paperPoint(event);
        if (!onPaper(point)) return;

        activeStroke = { id: event.pointerId, input: point, output: null };
        canvas.setPointerCapture(event.pointerId);
      });

      canvas.addEventListener("pointermove", (event) => {
        if (!activeStroke || event.pointerId !== activeStroke.id) return;

        const point = paperPoint(event);
        const previous = activeStroke.input;
        const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
        if (distance < 0.6) return;

        activeStroke.input = point;

        if (!onPaper(point)) {
          activeStroke.output = null;
          return;
        }

        if (firstStrokeTime === null) firstStrokeTime = performance.now();

        if (onPaper(previous)) {
          const start = activeStroke.output ?? distort(previous);
          const end = distort(point);

          pencil.strokeStyle = "rgba(52, 46, 41, 0.85)";
          pencil.lineWidth = 2.8;
          pencil.lineCap = "round";
          pencil.beginPath();
          pencil.moveTo(start.x, start.y);
          pencil.lineTo(end.x, end.y);
          pencil.stroke();

          inkLength += distance;
          activeStroke.output = end;
          p.redraw();
        } else {
          activeStroke.output = distort(point);
        }
      });

      function releaseStroke(event) {
        if (event.pointerId === activeStroke?.id) activeStroke = null;
      }

      canvas.addEventListener("pointerup", releaseStroke);
      canvas.addEventListener("pointercancel", releaseStroke);
      canvas.addEventListener("lostpointercapture", releaseStroke);

      canvas.addEventListener("dblclick", (event) => {
        if (!selectedStudy || !onPaper(paperPoint(event))) return;
        clearDrawing();
        p.redraw();
      });
    };

    p.draw = () => renderBoard(p.drawingContext);
  }, stage);
})();