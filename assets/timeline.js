"use strict";

const rail = document.querySelector("#timeline-rail");
const line = rail.querySelector(".timeline-line");
const controls = document.querySelector(".timeline-controls");
const earlier = controls.querySelector('[data-scroll="-1"]');
const later = controls.querySelector('[data-scroll="1"]');
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let drag = null;
let suppressClick = false;

function syncControls() {
  earlier.disabled = rail.scrollLeft <= 2;
  later.disabled = rail.scrollLeft >= rail.scrollWidth - rail.clientWidth - 2;
}

function browse(direction) {
  rail.scrollBy({
    left: direction * Math.round(rail.clientWidth * .68),
    behavior: reducedMotion.matches ? "auto" : "smooth"
  });
}

earlier.addEventListener("click", () => browse(-1));
later.addEventListener("click", () => browse(1));
rail.addEventListener("scroll", syncControls, { passive: true });
new ResizeObserver(syncControls).observe(rail);
rail.addEventListener("keydown", event => {
  if (event.target !== rail) return;
  const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (direction === undefined) return;
  event.preventDefault();
  browse(direction);
});

rail.addEventListener("pointerdown", event => {
  suppressClick = false;
  if (event.pointerType !== "mouse" || event.button !== 0) return;
  drag = { id: event.pointerId, start: event.clientX, scrollLeft: rail.scrollLeft, moved: false };
});
rail.addEventListener("pointermove", event => {
  if (drag?.id !== event.pointerId || !(event.buttons & 1)) return;
  const distance = event.clientX - drag.start;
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
    delete rail.dataset.dragging;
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

function lightUp(link) {
  const node = link.querySelector(".milestone-node").getBoundingClientRect();
  const offset = node.left - line.getBoundingClientRect().left + node.width / 2;
  line.style.setProperty("--glow-x", offset + "px");
  line.dataset.hot = "";
}

const milestones = [...line.querySelectorAll(".milestone")];
milestones.forEach(link => {
  link.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse" && !drag?.moved) lightUp(link);
  });
  link.addEventListener("focus", () => lightUp(link));
});
line.addEventListener("pointerleave", () => { delete line.dataset.hot; });
line.addEventListener("focusout", event => {
  if (!line.contains(event.relatedTarget)) delete line.dataset.hot;
});

controls.hidden = false;
syncControls();
