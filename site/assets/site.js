/* =========================================================
   오늘도자동 자료모음 — 공통 스크립트 (assets/site.js, 바닐라 JS)
   - 화면에 해당 부품이 있을 때만 동작해요. 부품이 없으면 그냥 지나가요.
   - 기존 서버의 내부 이동 틀(data-daily-runtime / window.dailyNav)이 body를 바꾼 뒤에는
     window.siteInit() 을 다시 불러 주면 아래 기능이 새 화면에 다시 붙어요. (이식가이드 4장)
   - 공개 시각·공개 여부 판단은 서버가 해요. 이 파일은 화면 동작만 담당해요.
   ========================================================= */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* 화면낭독기 안내 (role=status 영역 하나를 같이 씀) */
  function announce(msg) {
    var s = $('#live-status');
    if (!s) return;
    s.textContent = '';
    setTimeout(function () { s.textContent = msg; }, 30);
  }

  /* 1. 노래 버튼 — 기본 꺼짐, 자동 재생 없음
     작업본에는 음원 파일이 없어요. 버튼 상태(aria-pressed)와 이름만 바꿔요.
     [이식 연결 지점] 기존 #daily-persist 안의 audio(.song-dock)와 연결:
       - 켜기: audio.play() / 끄기: audio.pause()
       - localStorage 'daily-song-off' 기억은 기존 그대로 유지
       - <audio preload="none"> 로 바꿔 첫 방문 2.3MB 절약
       - 첫 방문 자동 재생 코드는 넣지 않음 (WCAG 1.4.2) */
  function initSong() {
    var docks = $$('.song-dock');
    if (!docks.length) return;
    function render(on) {
      docks.forEach(function (b) {
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        if (b.classList.contains('icon-btn')) {
          b.setAttribute('aria-label', on ? '노래 끄기 (지금 켜짐)' : '노래 켜기 (지금 꺼짐)');
          b.title = on ? '노래 끄기' : '노래 켜기';
        }
        var label = $('[data-song-label]', b);
        if (label) label.textContent = on ? '오늘도자동 노래 끄기' : '오늘도자동 노래 켜기';
      });
    }
    docks.forEach(function (b) {
      if (b.dataset.bound) return;
      b.dataset.bound = '1';
      b.addEventListener('click', function () {
        var on = b.getAttribute('aria-pressed') !== 'true';
        render(on);
        /* TODO(이식): 여기서 기존 audio 재생/정지 호출 */
        announce(on ? '노래를 켰어요.' : '노래를 껐어요.');
      });
    });
  }

  /* 2. 상단 검색 아이콘 — 홈은 첫 화면 검색창으로, 다른 페이지는 검색 칸을 펼침 */
  function initSearch() {
    var btn = $('#search-toggle');
    if (!btn || btn.dataset.bound) return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', function () {
      var heroQ = $('#q');
      if (heroQ) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(function () { heroQ.focus({ preventScroll: true }); }, 250);
        return;
      }
      var panel = $('#head-search');
      if (!panel) return;
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) $('input', panel).focus();
    });
  }

  /* 3. 복사 버튼 — 클립보드 실패 시 대체 복사 + 안내문 */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function initCopy() {
    $$('[data-copy]').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function () {
        var target = document.getElementById(btn.getAttribute('data-copy'));
        if (!target) return;
        var text = target.innerText.replace(/\s+$/, '');
        var label = $('span', btn);
        function done(ok) {
          btn.classList.toggle('is-done', ok);
          if (label) label.textContent = ok ? '복사했어요' : '직접 선택해 복사해 주세요';
          announce(ok ? '복사했어요. AI 대화창에 붙여 넣으세요.' : '복사하지 못했어요. 글자를 길게 눌러 직접 복사해 주세요.');
          setTimeout(function () { btn.classList.remove('is-done'); if (label) label.textContent = '복사'; }, 2200);
        }
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
        } else {
          done(fallbackCopy(text));
        }
      });
    });
  }

  /* 4. 펼침 카드 — 쓰레드 목록은 한 번에 하나만 열림(기존 동작 유지)
     [이식 연결 지점] 기존 서버는 펼칠 때 data-src(/practice-part/...) 조각을 불러와 넣어요.
     그 불러오기 함수는 기존 것을 그대로 쓰고, 이 파일에서는 '하나만 열림'만 담당해요. */
  function initFolds() {
    $$('[data-fold-group]').forEach(function (group) {
      if (group.dataset.bound) return;
      group.dataset.bound = '1';
      var single = group.getAttribute('data-fold-group') === 'single';
      $$('details', group).forEach(function (d) {
        d.addEventListener('toggle', function () {
          if (single && d.open) $$('details[open]', group).forEach(function (o) { if (o !== d) o.open = false; });
        });
      });
    });
    /* 주소 끝 #아이디 가 펼침 카드면 열어 줌 (홈 → 인스타 자료 바로 가기) */
    if (location.hash.length > 1) {
      var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (t && t.tagName === 'DETAILS') t.open = true;
    }
  }

  /* 5. 추천 도구 분야 필터 — 버튼(aria-pressed), 기존 기능 유지 */
  function initRepoFilter() {
    var bar = $('[data-repo-filter]');
    if (!bar || bar.dataset.bound) return;
    bar.dataset.bound = '1';
    var cards = $$('[data-cat]');
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b) return;
      var f = b.getAttribute('data-filter');
      $$('button[data-filter]', bar).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      var n = 0;
      cards.forEach(function (c) {
        var show = f === 'all' || c.getAttribute('data-cat') === f;
        c.hidden = !show; if (show) n++;
      });
      announce(n + '개 저장소를 보여 드려요.');
    });
  }

  /* 6. 보관함 필터·검색 — 정적 작업본용 '예시 동작'
     실제 서버는 /archive?type=&topic=&q=&page= 로 전체 자료를 찾아요(주소 규칙 그대로).
     작업본에서는 1쪽에 있는 자료만 화면에서 걸러 보여 줘요. 링크·폼은 JS 없이도 서버 주소로 동작해요. */
  function initArchive() {
    var root = $('[data-archive]');
    if (!root || root.dataset.bound) return;
    root.dataset.bound = '1';
    var items = $$('[data-archive-item]', root);
    var count = $('[data-archive-count]', root);
    var resetBtn = $('[data-archive-reset]', root);
    var form = $('form', root);
    var input = $('input[name="q"]', root);
    var empty = $('[data-archive-empty]', root);
    var state = { type: '', topic: '', q: '' };

    function readUrl() {
      var p = new URLSearchParams(location.search);
      state.type = p.get('type') || ''; state.topic = p.get('topic') || ''; state.q = p.get('q') || '';
    }
    function writeUrl() {
      var p = new URLSearchParams();
      if (state.type) p.set('type', state.type);
      if (state.topic) p.set('topic', state.topic);
      if (state.q) p.set('q', state.q);
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    }
    function apply(say) {
      var q = state.q.trim().toLowerCase(), n = 0;
      items.forEach(function (it) {
        var ok = (!state.type || it.getAttribute('data-type') === state.type) &&
          (!state.topic || (' ' + it.getAttribute('data-topic') + ' ').indexOf(' ' + state.topic + ' ') > -1) &&
          (!q || it.textContent.toLowerCase().indexOf(q) > -1);
        it.hidden = !ok; if (ok) n++;
      });
      $$('[data-set]', root).forEach(function (a) {
        var key = a.getAttribute('data-set'), val = a.getAttribute('data-val');
        a.setAttribute('aria-current', state[key] === val ? 'true' : 'false');
      });
      if (input && document.activeElement !== input) input.value = state.q;
      var filtered = state.type || state.topic || state.q;
      if (count) count.textContent = filtered ? ('이 쪽 ' + items.length + '개 중 ' + n + '개') : ('이 쪽 ' + items.length + '개');
      if (resetBtn) resetBtn.hidden = !filtered;
      if (empty) empty.hidden = n !== 0;
      if (say) announce(n + '개 자료를 찾았어요.');
    }
    root.addEventListener('click', function (e) {
      var a = e.target.closest('[data-set]');
      if (!a) return;
      e.preventDefault();
      state[a.getAttribute('data-set')] = a.getAttribute('data-val');
      writeUrl(); apply(true);
    });
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault(); state.q = input.value; writeUrl(); apply(true);
    });
    if (resetBtn) resetBtn.addEventListener('click', function () {
      state = { type: '', topic: '', q: '' }; writeUrl(); apply(true); input.focus();
    });
    readUrl(); apply(false);
  }

  /* 7. 홈 시간표의 '해' 위치 (데스크톱 가로 시간표에서만, 장식)
     상태(공개됨/다음/예정)는 서버가 그린 class 그대로 사용 */
  function initSun() {
    var tl = $('[data-timeline]');
    if (!tl) return;
    var rail = $('.rail', tl), fill = $('.rail-fill', tl);
    var now = +tl.getAttribute('data-now-min');
    var slots = $$('.slot', tl);
    var mins = slots.map(function (s) { var p = s.getAttribute('data-time').split(':'); return +p[0] * 60 + (+p[1]); });
    function place() {
      if (!rail || getComputedStyle(rail).display === 'none') return;
      var base = tl.getBoundingClientRect().left, rb = rail.getBoundingClientRect();
      var t = slots.map(function (s) { return $('time', s).getBoundingClientRect(); });
      var last = slots.length - 1, x;
      if (now <= mins[0]) x = t[0].left - base - 14;
      else if (now >= mins[last]) x = t[last].right - base + 6;
      else for (var i = 0; i < last; i++) {
        if (now < mins[i + 1]) {
          var f = (now - mins[i]) / (mins[i + 1] - mins[i]), a = t[i].right - base + 6, b = t[i + 1].left - base - 14;
          x = a + (b - a) * f; break;
        }
      }
      tl.style.setProperty('--sun-x', x + 'px');
      fill.style.width = Math.max(0, x - (rb.left - base)) + 'px';
    }
    place();
    window.addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  }

  /* 8. 스크롤 등장 — transform만 사용 (opacity 안 씀), 움직임 줄이기 설정 존중 */
  function initReveal() {
    var els = $$('.rv:not(.in)');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach(function (e) { e.classList.add('in'); }); return;
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) {
      if (e.getBoundingClientRect().top < innerHeight) e.classList.add('in'); else io.observe(e);
    });
  }

  function siteInit() {
    document.documentElement.classList.add('js');
    initSong(); initSearch(); initCopy(); initFolds(); initRepoFilter(); initArchive(); initSun(); initReveal();
  }
  window.siteInit = siteInit;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', siteInit);
  else siteInit();
})();
