"use strict";

const rail = document.querySelector("#timeline-rail");
const entries = [...rail.querySelectorAll(".timeline-entry")];
const controls = document.querySelector(".timeline-controls");
const earlier = controls.querySelector('[data-step="-1"]');
const later = controls.querySelector('[data-step="1"]');
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const edgeTolerance = 2;
let active = -1;
let drag = null;
let suppressClick = false;

function maxScroll() {
  return rail.scrollWidth - rail.clientWidth;
}

function stops() {
  const firstLeft = entries[0].offsetLeft;
  const end = maxScroll();
  return entries.map(entry => Math.min(entry.offsetLeft - firstLeft, end));
}

function nearestIndex(positions) {
  return positions.reduce((nearest, position, index) =>
    Math.abs(position - rail.scrollLeft) < Math.abs(positions[nearest] - rail.scrollLeft) ? index : nearest, 0);
}

function highlight(index) {
  if (active === index) return;
  entries[active]?.removeAttribute("data-current");
  entries[index].setAttribute("data-current", "");
  active = index;
}

function sync() {
  const positions = stops();
  earlier.disabled = rail.scrollLeft <= edgeTolerance;
  later.disabled = rail.scrollLeft >= maxScroll() - edgeTolerance;

  // A few cards can share the final scroll position when multiple cards fit.
  if (active < 0 || Math.abs(positions[active] - rail.scrollLeft) > edgeTolerance) {
    highlight(nearestIndex(positions));
  }
}

function scrollToEntry(index, positions = stops()) {
  highlight(index);
  rail.scrollTo({
    left: positions[index],
    behavior: reducedMotion.matches ? "auto" : "smooth"
  });
}

function move(direction) {
  const positions = stops();
  const index = direction > 0
    ? positions.findIndex(position => position > rail.scrollLeft + edgeTolerance)
    : positions.findLastIndex(position => position < rail.scrollLeft - edgeTolerance);
  if (index >= 0) scrollToEntry(index, positions);
}

earlier.addEventListener("click", () => move(-1));
later.addEventListener("click", () => move(1));
rail.addEventListener("scroll", sync, { passive: true });
new ResizeObserver(sync).observe(rail);
rail.addEventListener("keydown", event => {
  if (event.target !== rail) return;
  const directions = { ArrowLeft: -1, ArrowRight: 1 };
  const direction = directions[event.key];
  if (direction === undefined) return;
  event.preventDefault();
  move(direction);
});

rail.addEventListener("pointerdown", event => {
  suppressClick = false;
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  drag = { id: event.pointerId, x: event.clientX, scrollLeft: rail.scrollLeft, moved: false };
});
rail.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId || !(event.buttons & 1)) return;
  const distance = event.clientX - drag.x;
  if (!drag.moved) {
    if (Math.abs(distance) < 7) return;
    drag.moved = true;
    rail.setPointerCapture(event.pointerId);
    rail.dataset.dragging = "";
  }
  event.preventDefault();
  rail.scrollLeft = drag.scrollLeft - distance;
});
function finishDrag(event) {
  if (drag?.id !== event.pointerId) return;
  if (drag.moved) {
    suppressClick = true;
    const positions = stops();
    const index = nearestIndex(positions);
    delete rail.dataset.dragging;
    scrollToEntry(index, positions);
  }
  drag = null;
}
rail.addEventListener("pointerup", finishDrag);
rail.addEventListener("pointercancel", finishDrag);
rail.addEventListener("lostpointercapture", finishDrag);
rail.addEventListener("dragstart", event => event.preventDefault());
rail.addEventListener("click", event => {
  if (!suppressClick || event.detail === 0) return;
  event.preventDefault();
  event.stopPropagation();
  suppressClick = false;
}, true);

entries.forEach((entry, index) => {
  const dot = entry.querySelector(".timeline-dot");
  dot.addEventListener("click", () => scrollToEntry(index));
  dot.hidden = false;
});
controls.hidden = false;
rail.dataset.enhanced = "";
sync();
