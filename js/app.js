/* =========================================================================
   LIMBUS 인격/E.G.O 추출기 · 로직
   (데이터는 data.js, 스타일은 css/style.css)
   ========================================================================= */
const $ = (s)=>document.querySelector(s);
const grid          = $("#grid");
const extractBtn    = $("#extractBtn");
const multiBtn      = $("#multiBtn");
const randomBtn     = $("#randomBtn");
const hint          = $("#hint");
const selectScreen  = $("#selectScreen");
const extractScreen = $("#extractScreen");
const extractCard   = $("#extractCard");
const extractWho    = $("#extractWho");
const windowEl      = $("#window");
const idImg         = $("#idImg");
const idName        = $("#idName");
const rollState     = $("#rollState");
const backBtn       = $("#backBtn");
const againBtn      = $("#againBtn");
const idGrade       = $("#idGrade");
const tabIdentity   = $("#tabIdentity");
const tabEgo        = $("#tabEgo");
const mastTitle     = $("#mastTitle");
const mastSub       = $("#mastSub");
const extractKind   = $("#extractKind");
const selLabel      = $("#selLabel");
const countRange    = $("#countRange");
const countNum      = $("#countNum");
const countMinus    = $("#countMinus");
const countPlus     = $("#countPlus");
const resultGrid    = $("#resultGrid");
const multiHead     = $("#multiHead");
const multiKind     = $("#multiKind");
const multiProgress = $("#multiProgress");

let selectedSet = new Set(); // 선택된 수감자 인덱스들 (다중 선택)
let spinning = false;
let currentSource = null;   // 현재 추출 풀:  {type:'sinners', sinners:[...]} or  {type:'all'}
let currentMode = "single"; // 'single' | 'multi'
let activeTab = "identity"; // 'identity' | 'ego'
let drawCount = 3;          // 다중 추출 개수 (1~12)

/* E.G.O 등급 색 (ZAYIN, TETH, HE, WAW, ALEPH) */
const GRADE_COLORS =  {
  ZAYIN: "#54c25a",  // 자인
  TETH:  "#3a9fd6",  // 테스
  HE:    "#e6c63c",  // 헤
  WAW:   "#b95fd6",  // 바브
  ALEPH: "#e0423f",  // 알레프
};
function gradeColor(g) { return GRADE_COLORS[(g||"").toUpperCase()] || "var(--gold)"; }

/* 수감자 대표 색 (Limbus Company 시그니처 컬러 + 어두운 배경에서 잘 보이게 보정) */
const SINNER_COLORS =  {
  yisang:    "#d4e1e8",  // 이상
  faust:     "#ffb1b4",  // 파우스트
  don:       "#ffef23",  // 돈키호테
  ryoshu:    "#cf0000",  // 료슈
  meursault: "#293b95",  // 뫼르소
  honglu:    "#5bffde",  // 홍루
  heathcliff:"#4e3076",  // 히스클리프
  ishmael:   "#ff9500",  // 이스마엘
  rodion:    "#820000",  // 로쟈
  sinclair:  "#8b9c15",  // 싱클레어
  outis:     "#325339",  // 오티스
  gregor:    "#69350b",  // 그레고르
};
function sinnerColor(s) { return (s && SINNER_COLORS[s.key]) || "var(--bone)"; }

/* 글자색 밝기(0 ~ 1) */
function hexLum(hex) {
  const c = (hex||"").replace("#","");
  if(c.length < 6) return 0.85;
  const r = parseInt(c.slice(0,2),16)/255,
        g = parseInt(c.slice(2,4),16)/255,
        b = parseInt(c.slice(4,6),16)/255;
  return 0.2126*r + 0.7152*g + 0.0722*b;
}

/* 작은 글자도 또렷하게: 어두운 색엔 밝은 테두리, 밝은 색엔 어두운 테두리 */
function outlineColor(color) {
  return hexLum(color) < 0.5 ? "rgba(245,245,245,.92)" : "rgba(0,0,0,.85)";
}


/* =========================================================================
   이미지 경로 규칙
   - data.js 의 img 에는 "파일 이름만" 적음.
   - 인격:  images/<key>/identity/<파일>
   - E.G.O: images/<key>/ego/<파일>
   - 엠블럼: images/<key>/<파일>
   - "http..." 또는 "/" 로 시작하면 그 주소를 그대로 사용함.
   ========================================================================= */
const IMG_BASE = "images";
function isAbsolute(f) { return /^https?:\/\//i.test(f) || f.startsWith("/"); }
function curFolder() { return activeTab === "ego" ? "ego" : "identity"; }

function imgSrc(sinner, item) {
  if(!item || !item.img || !item.img.trim()) return null;
  const f = item.img.trim();
  return isAbsolute(f) ? f : `${IMG_BASE}/${sinner.key}/${curFolder()}/${f}`;
}
function emblemSrc(sinner) {
  if(!sinner.emblem || !sinner.emblem.trim()) return null;
  const f = sinner.emblem.trim();
  return isAbsolute(f) ? f : `${IMG_BASE}/${sinner.key}/${f}`;
}

/* 현재 탭에 맞는 그 수감자의 목록(인격 배열 또는 E.G.O 딕셔너리 값) */
function listFor(s) {
  return activeTab === "ego" ? (EGO_BY_SINNER[s.key] || []) : s.identities;
}
function unitLabel() { return activeTab === "ego" ? "E.G.O" : "인격"; }
function initial(name) { return `<span>${(name||"?").trim().charAt(0)}</span>`; }

/* =========================================================================
   수감자 그리드
   ========================================================================= */
const countEls = [];
SINNERS.forEach((s, i)=> {
  const el = document.createElement("div");
  el.className = "sinner";
  el.tabIndex = 0;
  el.setAttribute("role","option");
  el.dataset.index = i;
  el.style.setProperty("--sc", s.color);

  const em = emblemSrc(s);
  const emblemInner = em ? `<img src="${em}" alt="${s.name}">` : initial(s.name);

  el.innerHTML = `
    <div class="emblem" style="--sc:${s.color}">${emblemInner}</div>
    <div class="name">${s.name}</div>
    <div class="cnt">${s.identities.length} 인격</div>`;

  countEls.push(el.querySelector(".cnt"));
  el.addEventListener("click", ()=>toggleSelect(i));
  el.addEventListener("keydown",(e)=> { if(e.key==="Enter"||e.key===" ") { e.preventDefault(); toggleSelect(i);} });
  grid.appendChild(el);
});

function refreshCounts() {
  SINNERS.forEach((s,i)=> { countEls[i].textContent = `${listFor(s).length} ${unitLabel()}`; });
}

/* 다중 선택: 클릭하면 토글 */
function toggleSelect(i) {
  if(selectedSet.has(i)) selectedSet.delete(i); else selectedSet.add(i);
  syncSelection();
}
function syncSelection() {
  [...grid.children].forEach((c,idx)=> {
    const on = selectedSet.has(idx);
    c.classList.toggle("selected", on);
    c.setAttribute("aria-selected", on ? "true":"false");
  });
  const n = selectedSet.size;
  extractBtn.disabled = n === 0;
  multiBtn.disabled   = n === 0;
  if(n === 0) {
    hint.textContent = "수감자를 선택하세요 (여러 명 가능) · 추출/다중 추출, 또는 전체 랜덤";
  }else {
    const names = [...selectedSet].map(idx=>SINNERS[idx].name).join(", ");
    hint.textContent = `${n}명 선택됨 — ${names}`;
  }
}
function selectedSinners() { return [...selectedSet].map(idx=>SINNERS[idx]); }

/* =========================================================================
   추출 풀 / 화면 전환
   ========================================================================= */
function buildPool(source) {
  const pool = [];
  const add = (s)=> {
    const list = listFor(s).length ? listFor(s) : [ { name:s.name }];
    list.forEach(id=> pool.push( { id, sinner:s }));
  };
  if(source.type === "all") { SINNERS.forEach(add); }
  else if(source.type === "sinners") { source.sinners.forEach(add); }
  else  { add(source.sinner); }
  return pool;
}

function layoutTop(el) {
  let y = 0;
  while(el) { y += el.offsetTop; el = el.offsetParent; }
  return y;
}
let focusEl = extractCard; // 화면 중앙 정렬 기준 (모드에 따라 달라짐)
function centerextract(smooth=true) {
  requestAnimationFrame(()=> {
    const TOP_GAP = 24;
    const h = focusEl.offsetHeight;
    const margin = Math.max(TOP_GAP, (window.innerHeight - h) / 2);
    const target = layoutTop(focusEl) - margin;
    window.scrollTo( { top:Math.max(0, target), behavior: smooth ? "smooth" : "auto" });
  });
}
window.addEventListener("resize", ()=> {
  if(extractScreen.classList.contains("show")) centerextract(false);
});

/* 화면 전환. mode: 'single'(큰 카드 1개) | 'multi'(칸 슬롯 N개) */
function startextract(source, mode) {
  currentSource = source;
  currentMode = mode;
  selectScreen.classList.add("fade");
  setTimeout(()=> {
    selectScreen.classList.add("hidden");
    selectScreen.classList.remove("fade");
    extractScreen.classList.add("show");
    extractScreen.classList.toggle("mode-multi", mode === "multi");
    extractScreen.classList.toggle("mode-single", mode === "single");

    const kind = activeTab === "ego" ? "E.G.O" : "Identity";
    extractKind.textContent = kind;
    multiKind.textContent  = kind;

    // 이전 추출 흔적 제거
    idImg.innerHTML = "";
    idName.textContent = "";  idName.classList.remove("in");  idName.style.color = "";
    idGrade.textContent = ""; idGrade.classList.remove("in"); idGrade.style.color = "";
    extractWho.style.color = "";
    windowEl.classList.remove("landed", "spinning");
    rollState.textContent = "추출 중…";
    resultGrid.innerHTML = "";

    if(mode === "multi") {
      focusEl = resultGrid;
      runMulti();
      centerextract();
    }else {
      focusEl = extractCard;
      extractWho.textContent = source.type === "all" ? "전체 랜덤" : selectedSinners().map(s=>s.name).join(", ");
      centerextract();
      extractCard.classList.remove("drop");
      void extractCard.offsetWidth;
      extractCard.classList.add("drop");
      setTimeout(runSingle, 540);
    }
  }, 270);
}

/* =========================================================================
   추출 개수 컨트롤 (1 ~ 12, +/- 버튼 · 슬라이더) — 다중 추출에만 적용
   ========================================================================= */
function setCount(v) {
  drawCount = Math.min(12, Math.max(1, v|0));
  countRange.value = drawCount;
  countNum.textContent = drawCount;
}
countMinus.addEventListener("click", ()=> setCount(drawCount - 1));
countPlus .addEventListener("click", ()=> setCount(drawCount + 1));
countRange.addEventListener("input", ()=> setCount(parseInt(countRange.value, 10)));
setCount(3);
syncSelection();

extractBtn.addEventListener("click", ()=> {
  if(selectedSet.size === 0) return;
  startextract( { type:"sinners", sinners:selectedSinners() }, "single");
});
multiBtn.addEventListener("click", ()=> {
  if(selectedSet.size === 0) return;
  startextract( { type:"sinners", sinners:selectedSinners() }, "multi");
});
randomBtn.addEventListener("click", ()=> {
  startextract( { type:"all" }, "single");
});

/* 배열에서 중복 없이 n개를 뽑는다 (Fisher–Yates) */
function sampleUnique(arr, n) {
  const a = arr.slice();
  for(let i=a.length-1; i>0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

/* =========================================================================
   단일 추출 — 큰 카드 슬롯이 한 번 돌고 멈춤.
   ========================================================================= */
let singlePool = [];
function runSingle() {
  if(spinning || !currentSource) return;
  spinning = true;
  againBtn.disabled = true; backBtn.disabled = true;
  singlePool = buildPool(currentSource);
  const target = singlePool[Math.floor(Math.random()*singlePool.length)];
  spinBig(target, ()=> { spinning = false; againBtn.disabled = false; backBtn.disabled = false; });
}

function spinBig(target, done) {
  idName.classList.remove("in");
  idGrade.classList.remove("in");
  extractWho.style.color = "";
  rollState.textContent = "추출 중…";
  windowEl.classList.remove("landed");
  windowEl.classList.add("spinning");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduce || singlePool.length === 1) { paint(target); landBig(target, done); return; }

  const TICKS = 26;
  let i = 0;
  (function frame() {
    const t = i/(TICKS-1);
    if(i === TICKS-1) { paint(target); landBig(target, done); return; }
    paint(singlePool[Math.floor(Math.random()*singlePool.length)]); // 매 틱 랜덤
    i++;
    setTimeout(frame, 40 + 430 * Math.pow(t, 2.7));
  })();
}

function paint(entry) {
  const item = entry.id, sinner = entry.sinner;
  extractWho.textContent = sinner.name;
  idImg.style.setProperty("--ic", sinner.color);
  const src = imgSrc(sinner, item);
  const ph  = (item.name||"?").charAt(0);
  if(src) {
    idImg.innerHTML = `<img src="${src}" alt="${item.name}"
      onerror="this.parentNode.innerHTML='<div class=&quot;ph&quot;>${ph}</div>'">`;
  }else {
    idImg.innerHTML = `<div class="ph">${ph}</div>`;
  }
}

function landBig(entry, done) {
  windowEl.classList.remove("spinning");
  windowEl.classList.add("landed");
  rollState.textContent = "추출 완료";
  idName.textContent = entry.id.name;

  // 이름을 수감자 대표 색으로 색칠 + E.G.O 는 뒤에 등급이 붙음.
  const col = sinnerColor(entry.sinner);
  idName.style.color = col;
  idName.style.setProperty("--ol", outlineColor(col)); // 색 밝기에 맞춘 테두리
  extractWho.style.color = col;
  idName.classList.add("in");
  if(entry.id.grade) {
    idGrade.textContent = entry.id.grade;
    idGrade.style.color = gradeColor(entry.id.grade);
    idGrade.classList.add("in");
  }else {
    idGrade.textContent = "";
    idGrade.style.color = "";
    idGrade.classList.remove("in");
  }
  if(done) done();
}

/* =========================================================================
   다중 추출 — N개의 칸이 동시에 돌다가, 왼쪽부터 차례로 멈춤.
   ========================================================================= */
let multiPool = [];
function runMulti() {
  if(spinning || !currentSource) return;
  spinning = true;
  againBtn.disabled = true; backBtn.disabled = true;

  multiPool = buildPool(currentSource);
  const n = Math.min(drawCount, multiPool.length); // 중복 없이 → 풀 크기로 제한
  const targets = sampleUnique(multiPool, n);
  const randEntry = ()=> multiPool[Math.floor(Math.random()*multiPool.length)];

  // 개수가 적으면 칸을 크게, 많으면 작게 (1개 ≈ 190px → 12개 ≈ 78px)
  const cellSize = Math.round(190 - (n - 1) * (190 - 78) / 11);
  resultGrid.style.setProperty("--cell", cellSize + "px");

  // 줄마다 칸 수가 고르게 떨어지도록 한 줄 칸 수를 정함.
  const GAP  = 12;
  const rows = Math.max(1, Math.floor(Math.sqrt(n)));
  const cols = Math.ceil(n / rows);
  resultGrid.style.width = (cols*cellSize + (cols-1)*GAP) + "px";

  resultGrid.innerHTML = "";
  const cells = targets.map(()=> {
    const cell = document.createElement("div");
    cell.className = "result-cell spinning";
    cell.innerHTML = `<div class="rc-img"></div><div class="rc-name"></div>`;
    resultGrid.appendChild(cell);
    paintCell(cell.querySelector(".rc-img"), randEntry());
    return cell;
  });

  multiProgress.textContent = `0 / ${n}`;

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPINUP = reduce ? 0   : 850;   // 다 같이 도는 시간
  const STEP   = reduce ? 140 : 430;   // 시간 간격을 두고 추출이 완료됨.

  // 멈추기 전까지 모든 칸을 빠르게 굴림.
  const timers = cells.map((cell)=> {
    if(reduce) return null;
    return setInterval(()=> paintCell(cell.querySelector(".rc-img"), randEntry()), 85);
  });

  cells.forEach((cell, idx)=> {
    setTimeout(()=> {
      if(timers[idx]) clearInterval(timers[idx]);
      landCell(cell, targets[idx]);
      multiProgress.textContent = `${idx+1} / ${n}`;
      if(idx === n-1) { spinning = false; againBtn.disabled = false; backBtn.disabled = false; }
    }, SPINUP + idx*STEP);
  });
}

function paintCell(imgEl, entry) {
  imgEl.style.setProperty("--ic", entry.sinner.color);
  const src = imgSrc(entry.sinner, entry.id);
  const ph  = (entry.id.name||"?").charAt(0);
  imgEl.innerHTML = src
    ? `<img src="${src}" alt="${entry.id.name}" onerror="this.parentNode.innerHTML='<div class=&quot;ph&quot;>${ph}</div>'">`
    : `<div class="ph">${ph}</div>`;
}

function landCell(cell, entry, done) {
  paintCell(cell.querySelector(".rc-img"), entry);
  cell.classList.remove("spinning");
  cell.classList.add("landed");
  const nameEl = cell.querySelector(".rc-name");
  nameEl.textContent = entry.id.name;

  // 이름을 수감자 대표 색으로 색칠 + E.G.O 는 뒤에 등급이 붙음.
  const col = sinnerColor(entry.sinner);
  nameEl.style.color = col;
  nameEl.style.setProperty("--ol", outlineColor(col)); // 색 밝기에 맞춘 테두리색
  if(entry.id.grade) {
    nameEl.appendChild(document.createTextNode(" · "));
    const tag = document.createElement("span");
    tag.className = "grade-tag";
    tag.textContent = entry.id.grade;
    tag.style.color = gradeColor(entry.id.grade);
    nameEl.appendChild(tag);
  }
  nameEl.classList.add("in");
  if(done) done();
}

againBtn.addEventListener("click", ()=> {
  if(spinning) return;
  if(currentMode === "multi") { runMulti(); centerextract(); }
  else  { runSingle(); centerextract(); }
});

backBtn.addEventListener("click", ()=> {
  if(spinning) return;
  extractScreen.classList.remove("show");
  selectScreen.classList.remove("hidden");
});

/* =========================================================================
   탭 전환 (인격 / E.G.O)
   ========================================================================= */
function setTab(tab) {
  if(spinning) return;
  activeTab = tab;
  const isEgo = tab === "ego";

  tabIdentity.classList.toggle("active", !isEgo);
  tabEgo.classList.toggle("active", isEgo);
  tabIdentity.setAttribute("aria-selected", String(!isEgo));
  tabEgo.setAttribute("aria-selected", String(isEgo));

  mastTitle.textContent = isEgo ? "E.G.O 추출" : "인격 추출";
  mastSub.textContent   = isEgo ? "E.G.O\u00A0\u00A0Extraction" : "Identity\u00A0\u00A0Extraction";
  selLabel.textContent  = isEgo ? "수감자 선택 · Select a Sinner (E.G.O)" : "수감자 선택 · Select a Sinner";

  refreshCounts();
  selectedSet.clear();
  syncSelection();
  extractScreen.classList.remove("show");
  selectScreen.classList.remove("hidden");
}
tabIdentity.addEventListener("click", ()=> setTab("identity"));
tabEgo.addEventListener("click", ()=> setTab("ego"));
