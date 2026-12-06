(() => {
  const mount = document.getElementById("brush-sketch");
  if (!mount) return;

  // 把自己的图片放进 images/studies/。
  // 图片还没上传时，会自动显示下面的几何体范例。
  const studies = [
    { name: "Cube", file: "images/studies/study-01.jpg" },
    { name: "Sphere", file: "images/studies/study-02.jpg" },
    { name: "Cylinder", file: "images/studies/study-03.jpg" },
    { name: "Cone", file: "images/studies/study-04.jpg" },
    { name: "Pyramid", file: "images/studies/study-05.jpg" }
  ];

  const board = { w: 640, h: 960 };
  const smallPaper = { x: 22, y: 184, w: 130, h: 142 };
  const largePaper = { x: 204, y: 239, w: 319, h: 283 };

const easel = new Image();

  // 从第一笔开始计时，多少秒后达到最大抖动。
  const secondsToMaxDrift = 90;
  const scoreGridSize = 64;

  const ink = document.createElement("canvas");
  ink.width = largePaper.w;
  ink.height = largePaper.h;
  const pencil = ink.getContext("2d");

  const style = document.createElement("style");
  style.textContent = `
    #try-to-copy:has(.copy-board) {
      max-width: 640px;
    }

    #brush-sketch:has(.copy-board) {
      width: 100%;
      padding: 0;
      border: 0;
      background: transparent;
      box-shadow: none;
    }

    #brush-sketch .copy-board {
      position: relative;
      color: #322a21;
      font: 600 clamp(12px, 2.1vw, 22px)/1.15 "Kalam", "Caveat", cursive;
    }

    #brush-sketch .copy-board canvas {
      display: block;
      width: 100% !important;
      height: auto !important;
      filter: none;
      touch-action: none;
      cursor: crosshair;
    }

    #brush-sketch .copy-board button {
      position: absolute;
      margin: 0;
      color: inherit;
      font: inherit;
      border: 1px solid #796a58;
      background: #f3e9d6;
      cursor: pointer;
    }

    #brush-sketch .copy-board button:disabled {
      opacity: 0.7;
      cursor: default;
    }

    #brush-sketch .copy-board .copy-study {
      left: 63.125%;
      top: 23.96%;
      width: 20.31%;
      height: 14.79%;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      padding: 0 2% 1.3%;
      border-color: transparent;
      background: transparent;
    }

    #brush-sketch .copy-study span {
      display: none;
}
    }

    #brush-sketch .copy-board .copy-comments {
  inset: auto 19.5% 42.9% auto;
  padding: 0.06em 0.55em;
  white-space: nowrap;
}

        #brush-sketch .copy-status {
      margin: 0.35em 0 0;
      font-size: clamp(1.15rem, 2vw, 1.5rem);;
      font-weight: 700;
      line-height: 1.15;
    }
  `;
  mount.append(style);
  mount.append(style);

  const stage = document.createElement("div");
  stage.className = "copy-board";

  const rollButton = document.createElement("button");
  rollButton.type = "button";
  rollButton.setAttribute("aria-label", "Roll a study");
  rollButton.className = "copy-study";

  const rollLabel = document.createElement("span");
  rollLabel.textContent = "Roll a study";
  rollButton.append(rollLabel);

  const commentsButton = document.createElement("button");
  commentsButton.type = "button";
  commentsButton.className = "copy-comments";
  commentsButton.textContent = "Comments?";
  commentsButton.disabled = true;

  stage.style.position = "relative";

Object.assign(rollButton.style, {
  position: "absolute",
  inset: `${smallPaper.y / board.h * 100}% auto auto ${smallPaper.x / board.w * 100}%`,
  width: `${smallPaper.w / board.w * 100}%`,
  height: `${smallPaper.h / board.h * 100}%`
});

rollLabel.hidden = true;
rollButton.setAttribute("aria-label", "Roll a study");

Object.assign(commentsButton.style, {
  position: "absolute",
  inset: `${591 / board.h * 100}% auto auto ${536 / board.w * 100}%`,
  transform: "translate(-100%, -100%)",
  whiteSpace: "nowrap",
  margin: "0",
  zIndex: "2"
});
  const status = document.createElement("p");
  status.className = "copy-status";
  status.setAttribute("role", "status");
  status.textContent = "Click the small sheet to roll a study.";

  mount.append(stage, status);

  let previewIndex = 0;
  let selectedStudy = null;
  let firstStrokeTime = null;
  let activeStroke = null;
  let movementIndex = 0;
  let inkLength = 0;

  function drawPath(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);

    for (const point of points.slice(1)) {
      ctx.lineTo(...point);
    }

    ctx.stroke();
  }

  function drawFallback(ctx, index) {
    switch (index) {
      case 0:
        drawPath(ctx, [
          [23, 34], [52, 21], [79, 36], [79, 67],
          [51, 82], [23, 65], [23, 34], [51, 49],
          [79, 36]
        ]);
        drawPath(ctx, [[51, 49], [51, 82]]);
        for (let y = 53; y <= 74; y += 7) {
          drawPath(ctx, [[55, y], [75, y - 10]]);
        }
        break;

      case 1:
        ctx.beginPath();
        ctx.arc(50, 50, 32, 0, Math.PI * 2);
        ctx.stroke();
        for (let y = 0; y < 3; y += 1) {
          const inset = y * 5;
          ctx.beginPath();
          ctx.moveTo(25 + inset, 68 + y * 4);
          ctx.quadraticCurveTo(52, 85, 78 - inset, 52 + y * 8);
          ctx.stroke();
        }
        break;

      case 2:
        ctx.beginPath();
        ctx.ellipse(50, 29, 22, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(28, 29);
        ctx.lineTo(28, 69);
        ctx.bezierCurveTo(28, 83, 72, 83, 72, 69);
        ctx.lineTo(72, 29);
        ctx.stroke();
        for (let x = 61; x <= 69; x += 4) {
          drawPath(ctx, [[x, 41], [x, 75]]);
        }
        break;

      case 3:
        ctx.beginPath();
        ctx.moveTo(50, 18);
        ctx.lineTo(21, 69);
        ctx.bezierCurveTo(11, 84, 89, 84, 79, 69);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(21, 69);
        ctx.quadraticCurveTo(50, 62, 79, 69);
        ctx.stroke();
        drawPath(ctx, [[53, 32], [66, 66]]);
        drawPath(ctx, [[55, 44], [63, 68]]);
        break;

      case 4:
        drawPath(ctx, [
          [49, 18], [16, 66], [52, 82], [83, 66],
          [49, 18], [52, 82]
        ]);
        for (let x = 54; x <= 66; x += 4) {
          drawPath(ctx, [[x, 33 + (x - 54) * 2], [x + 11, 77 - (x - 54)]]);
        }
        break;
    }
  }

  function drawReference(ctx, study, index, x, y, w, h) {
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
    drawFallback(ctx, index);
    ctx.restore();
  }

  function drawPaper(ctx, paper, color) {
    ctx.save();
    ctx.shadowColor = "#38291969";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = color;
    ctx.fillRect(paper.x, paper.y, paper.w, paper.h);
    ctx.restore();

    const clipX = paper.x + paper.w / 2 - 31;
    const metal = ctx.createLinearGradient(0, paper.y - 12, 0, paper.y + 12);
    metal.addColorStop(0, "#504d45");
    metal.addColorStop(0.44, "#b5b1a7");
    metal.addColorStop(1, "#5f5b52");

    ctx.fillStyle = metal;
    ctx.fillRect(clipX, paper.y - 12, 62, 21);
    ctx.fillStyle = "#d8d2c5";
    ctx.fillRect(clipX + 9, paper.y - 7, 44, 2);
  }

    function renderBoard(ctx) {
  ctx.clearRect(0, 0, board.w, board.h);

  // 先画画架，按原图比例等比放大。
  if (easel.naturalWidth) {
    const imageWidth = 620;
    const imageHeight = imageWidth * easel.naturalHeight / easel.naturalWidth;
    ctx.drawImage(easel, 10, 64, imageWidth, imageHeight);
  }

  // 再把独立的小纸夹到画板左上角。
  drawPaper(ctx, smallPaper, "#f5eddd");

  const previewWidth = smallPaper.w - 16;
  const previewHeight = smallPaper.h - 48;

  drawReference(
    ctx,
    selectedStudy ?? studies[previewIndex],
    previewIndex,
    smallPaper.x + 8,
    smallPaper.y + 10,
    previewWidth,
    previewHeight
  );

  // 笔迹叠在原图白纸上，位于小纸右边。
  ctx.drawImage(ink, largePaper.x, largePaper.y);
}

  function clearDrawing() {
    pencil.clearRect(0, 0, ink.width, ink.height);
    firstStrokeTime = null;
    activeStroke = null;
    movementIndex = 0;
    inkLength = 0;
    status.textContent =
      `Copy the study onto the large sheet. Double-click the sheet to start over.`;
  }

  function makeScoreGrid(source, isReference) {
    const grid = document.createElement("canvas");
    grid.width = scoreGridSize;
    grid.height = scoreGridSize;
    const ctx = grid.getContext("2d");

    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, grid.width, grid.height);
    ctx.drawImage(source, 0, 0, grid.width, grid.height);

    const pixels = ctx.getImageData(0, 0, grid.width, grid.height).data;
    const values = [];

    for (let i = 0; i < pixels.length; i += 4) {
      values.push(255 - (
        0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
      ));
    }

    const sorted = [...values].sort((a, b) => a - b);
    const background = sorted[Math.floor(sorted.length * 0.17)];
    const contrast = Math.max(
      20,
      sorted[Math.floor(sorted.length * 0.96)] - background
    );
    const cutoff = isReference ? 0.27 : 0.21;

    return values.map((value) => {
      const strength = (value - background) / contrast;
      return strength > cutoff ? Math.min(1, strength) : 0;
    });
  }

  function measureOverlap(source, target) {
    const size = scoreGridSize;
    let total = 0;
    let overlap = 0;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const weight = source[y * size + x];
        if (!weight) continue;

        total += weight;
        let bestMatch = 0;

        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const tx = x + dx;
            const ty = y + dy;
            if (tx < 0 || ty < 0 || tx >= size || ty >= size) continue;

            if (target[ty * size + tx]) {
              const match = 1 - Math.hypot(dx, dy) * 0.23;
              bestMatch = Math.max(bestMatch, match);
            }
          }
        }

        overlap += weight * bestMatch;
      }
    }

    return total ? overlap / total : 0;
  }

  function getSimilarity() {
    const reference = document.createElement("canvas");
    reference.width = largePaper.w;
    reference.height = largePaper.h;

    drawReference(
      reference.getContext("2d"),
      selectedStudy,
      previewIndex,
      0, 0, reference.width, reference.height
    );

    const expected = makeScoreGrid(reference, true);
    const actual = makeScoreGrid(ink, false);
    const precision = measureOverlap(actual, expected);
    const coverage = measureOverlap(expected, actual);

    if (!precision || !coverage) return 0;
    return Math.round(100 * (2 * precision * coverage) / (precision + coverage));
  }

  new p5((p) => {
    p.setup = () => {
      p.pixelDensity(1);
      const canvas = p.createCanvas(board.w, board.h).elt;
      canvas.setAttribute("aria-label", "Drawing board with two sheets of paper");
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
        const previousIndex = previewIndex;
        const nextIndex = studies.length > 1
          ? (previousIndex + 1 + Math.floor(Math.random() * (studies.length - 1))) %
            studies.length
          : 0;

        selectedStudy = null;
        activeStroke = null;
        rollButton.disabled = true;
        commentsButton.disabled = true;
        rollLabel.textContent = "Rolling…";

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
          rollLabel.textContent = "Roll another study";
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

status.textContent = `${score}% · ${comment}`
            

        status.textContent = `Similarity ${score}% · ${comment}`;
      });

      function paperPoint(event) {
        const bounds = canvas.getBoundingClientRect();

        return {
          x: (event.clientX - bounds.left) * board.w / bounds.width - largePaper.x,
          y: (event.clientY - bounds.top) * board.h / bounds.height - largePaper.y
        };
      }

      function onPaper(point) {
        return point.x >= 0 && point.x < largePaper.w &&
          point.y >= 0 && point.y < largePaper.h;
      }

      function distort(point) {
        const elapsed = (performance.now() - firstStrokeTime) / 1000;
        const strength = Math.min(1, elapsed / secondsToMaxDrift) ** 1.3;
        const time = elapsed * 0.39;
        const movement = movementIndex * 0.31;
        movementIndex++;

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
        if (event.pointerId !== activeStroke?.id) return;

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
        const output = distort(point);

        if (onPaper(previous)) {
          const start = activeStroke.output ?? distort(previous);
          pencil.strokeStyle = "rgba(52, 46, 41, 0.85)";
          pencil.lineWidth = 2.8;
          pencil.lineCap = "round";
          drawPath(pencil, [[start.x, start.y], [output.x, output.y]]);
          inkLength += distance;
          p.redraw();
        }

        activeStroke.output = output;
      });

      function releaseStroke(event) {
        if (event.pointerId === activeStroke?.id) activeStroke = null;
      }

      canvas.addEventListener("pointerup", releaseStroke);
      canvas.addEventListener("pointercancel", releaseStroke);
      canvas.addEventListener("lostpointercapture", releaseStroke);

      canvas.addEventListener("dblclick", (event) => {
        if (selectedStudy && onPaper(paperPoint(event))) {
          clearDrawing();
          p.redraw();
        }
      });
    };

    p.draw = () => renderBoard(p.drawingContext);
  }, stage);
})();