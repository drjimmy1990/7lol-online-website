/* Project panels for the journey's work act. The server renders this markup so crawlers and
 * no-JS readers get every project and its link; the script rebuilds the same markup on boot.
 */
export const CATS = { systems: 'سيستمات على المقاس', sites: 'مواقع', ai: 'ذكاء اصطناعي', bots: 'أتمتة' };

/** Featured projects (src/data/projects.ts) to the panel list, with intro and outro panels. */
export function workItems(work) {
  return [{ intro: true }].concat(work.map((p) => ({
    key: p.slug, client: p.hasClient, cat: p.category, sec: p.sector, title: p.title,
    prob: p.problem, built: p.built, fact: p.fact, code: p.code, st: p.statusLabel, page: p.hasPage ? '/work/' + p.slug : null,
  })), [{ outro: true }]);
}

export function panelsHTML(WORK) {
  return WORK.map((w, j) => {
    if (w.intro) return `<div class="panel intro"><div class="ix">02 — الشغل</div><h2>الأسامي مستخبية.<br><em>الشغل لأ.</em></h2><p>سيستمات على المقاس ومواقع وتطبيقات وذكاء اصطناعي، لعملا في مصر والسعودية والإمارات. مش هنكتب أسامي حد، بس هتشوف كل مشروع بيعمل إيه. والنقط اللي بتترسم وراه دي خريطة الكود بتاعه.</p></div>`;
    if (w.outro) return `<div class="panel outro"><h2 class="cats">${Object.values(CATS).map((v) => `<span>${v}</span>`).join(' <i>·</i> ')}</h2><p>وكلهم بيقولوا نفس الكلمة.</p></div>`;
    return `<div class="panel"><div class="ix cat">${CATS[w.cat]}</div><div class="tags"><span class="sec">${w.sec}</span>${w.st ? `<span class="st">${w.st}</span>` : ''}</div><h3>${w.title}</h3><dl><div><dt>المشكلة</dt><dd>${w.prob}</dd></div><div><dt>اللي بنيناه</dt><dd>${w.built}</dd></div></dl>${w.page ? `<a class="go" href="${w.page}">شوف المشروع <span aria-hidden="true">←</span></a>` : ''}${w.client ? `<div class="lock">اسم العميل مخفي، والشغل حقيقي.</div>` : ''}</div>`;
  }).join('');
}
