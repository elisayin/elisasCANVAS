const paper = { x: 56, y: 74, w: 300, h: 226 };
const brushColor = "#392a64";
const brushSize = 5;

let brushFrame;
let ink;
let lastPoint = null;

function setup() {
  const canvas = createCanvas(400, 400);
canvas.parent("brush-sketch");

  // 笔迹层和边框中间的透明区域一样大。
  ink = createGraphics(paper.w, paper.h);
  ink.stroke(brushColor);
  ink.strokeWeight(brushSize);
  ink.strokeCap(ROUND);

  loadImage("brush-frame.png", (img) => {
    brushFrame = img;
    redraw();
  });

  noLoop();
}

function draw() {
  clear();
  noStroke();
  fill(255);
  rect(paper.x, paper.y, paper.w, paper.h);
  image(ink, paper.x, paper.y);

  if (brushFrame) image(brushFrame, 0, 0);
}

function inPaper() {
  return mouseX >= paper.x && mouseX < paper.x + paper.w &&
    mouseY >= paper.y && mouseY < paper.y + paper.h;
}

function mousePressed(event) {
  if (event.button !== 0 || !inPaper()) return;

  // 把主画布的鼠标坐标换成笔迹层自己的坐标。
  lastPoint = { x: mouseX - paper.x, y: mouseY - paper.y };
  ink.point(lastPoint.x, lastPoint.y);
  redraw();
}

function mouseDragged() {
  if (lastPoint === null) return;

  const x = mouseX - paper.x;
  const y = mouseY - paper.y;
  ink.line(lastPoint.x, lastPoint.y, x, y);
  lastPoint = { x, y };
  redraw();
}

function mouseReleased(event) {
  if (event.button === 0) lastPoint = null;
}

function doubleClicked() {
  if (!inPaper()) return;

  lastPoint = null;
  ink.clear();
  redraw();
}