import { codeMapHTML } from "./code-map";

/** legal-tech page markup, ported from the approved prototype (work-legal.html); rendered on the server. */
export function legalMarkup({ whatsappHref, year }: { whatsappHref: string | null; year: number }): string {
  return `
<div class="progress" aria-hidden="true"><i id="prog"></i></div>
<header class="hdr">
  <a class="brand" href="/" aria-label="حلول أونلاين — الرئيسية">
    <svg viewBox="270 270 505 510" aria-hidden="true"><polygon points="291,292 570,292 505,423 402,423 402,482 291,482" fill="#f4ece2"/><polygon points="622,292 753,292 505,761 372,761" fill="#ff5a1f"/><polygon points="616,292 624,292 376,761 368,761" fill="#7a2c10"/></svg>
    <span>حلول أونلاين</span>
  </a>
  <nav class="nav">
    <a class="on" href="/#act-work">الشغل</a>
    <a href="/#act-stack">العدّة</a>
    <a href="/lab">المعمل</a>
    <a href="/about">عننا</a>
    <a href="/#act-start">تواصل</a>
  </nav>
  <div class="hdr-cta"><a class="pill" href="/start">ابدأ مشروعك</a></div>
</header>

<main>
<!-- 1. hero -->
<section class="w-hero" aria-label="منصة قانونية بتفهم الأنظمة">
  <canvas id="field" aria-hidden="true"></canvas>
  ${codeMapHTML("legal-tech")}
  <div class="w-hero-ui">
    <a class="back" href="/#act-work"><span aria-hidden="true">→</span> كل الشغل</a>
    <p class="eyebrow">سيستمات على المقاس · ذكاء اصطناعي — السعودية</p>
    <h1><span class="ln"><span>منصة قانونية</span></span> <span class="ln"><span><em>بتفهم الأنظمة.</em></span></span></h1>
    <p class="lede">منصة للمكاتب والمحامين والشركات والأفراد: القضايا والجلسات والمستندات والفواتير في مكان واحد. ومعاها مكتبة أنظمة سعودية متوصّلة ببعضها، ومساعد بيجاوب من النص نفسه.</p>
    <div class="fact"><b>+40,000</b><span>مادة نظامية في مكتبة المنصة، متوصّلة ببعضها</span></div>
    <div class="lock">اسم العميل مخفي، والشغل حقيقي.</div>
  </div>
  <div class="hint" aria-hidden="true"><i></i></div>
</section>

<!-- 2. the problem -->
<section class="w-sec" aria-label="المشكلة">
  <div class="k rv">المشكلة</div>
  <p class="big rv">المحامي بيقضي في البحث وقت أكتر من الشغل نفسه: مادة في نظام، اتعدّلت بقرار، وفيه مبدأ قضائي بيفسّرها، <em>وكل ده في أماكن مختلفة.</em> وفي نفس الوقت، القضايا والمواعيد والفواتير متوزعة بين الورق والإيميل والواتساب.</p>
</section>

<!-- 3. signature scene -->
<section class="w-scene" id="scene" aria-label="سؤال بيمشي في المكتبة">
  <div class="lib-wrap"><canvas id="lib" aria-hidden="true"></canvas><div id="libTags" aria-hidden="true"></div></div>
  <div class="lib-q"><i aria-hidden="true"></i><span id="libQ"></span><b class="caret" aria-hidden="true"></b></div>
  <div class="lib-ans" id="libAns">
    <span class="lbl">الإجابة</span>
    <p>أيوه. خلال فترة التجربة أي طرف يقدر ينهي العقد، إلا لو العقد مدّي الحق ده لطرف واحد بس.</p>
    <div class="refs"><span>مادة من نظام العمل</span><span>مبدأ قضائي</span></div>
    <small>ولو طلعت إجابة من غير مرجع، الرصيد بيرجعلك.</small>
  </div>
  <div class="scene-head">
    <span class="k">المشهد</span>
    <h2>سؤال بيمشي في المكتبة.</h2>
    <ol class="steps" id="steps">
      <li><b>١</b><span>بتسأل بلغتك العادية.</span></li>
      <li><b>٢</b><span>المنصة بتدوّر بالمعنى، مش بالكلمة بس.<small>المواد القريبة من سؤالك في المعنى بتنوّر.</small></span></li>
      <li><b>٣</b><span>وبعدين بتمشي ورا الروابط.<small>المادة دي اتعدّلت بإيه؟ مين فسّرها؟ وفيه حكم استند عليها؟</small></span></li>
      <li><b>٤</b><span>والإجابة بتطلع ومعاها المرجع.<small>المادة اللي اعتمدت عليها، عشان ترجعلها بنفسك.</small></span></li>
    </ol>
  </div>
  <span class="scene-tag">مثال للتوضيح</span>
  <div class="scene-bar" aria-hidden="true"><i></i></div>
</section>

<!-- 4. what it does -->
<section class="w-sec" aria-label="بيعمل إيه">
  <div class="k rv">بيعمل إيه</div>
  <h2 class="rv">مكتبة ومساعد ومكتب كامل، <em>في منصة واحدة.</em></h2>
  <div class="feat-grid rv-list">
    <div class="feat"><div class="ic">01</div><h3>المكتبة</h3><p>أنظمة ولوايح، وأوامر وتعاميم، ومبادئ قضائية، وكتب فقه. أكتر من 40 ألف مادة و18 ألف مبدأ، متوصّلين ببعض: مين بيعدّل مين، ومين بيفسّر مين.</p></div>
    <div class="feat"><div class="ic">02</div><h3>المساعد</h3><ul><li>سؤال وجواب</li><li>شرح أي مادة</li><li>تلخيص ملف القضية</li><li>صياغة عقود ومذكرات وآراء قانونية</li><li>مراجعة العقود</li><li>توقّع دفوع الطرف التاني</li></ul></div>
    <div class="feat"><div class="ic">03</div><h3>إدارة المكتب</h3><ul><li>القضايا على لوحة</li><li>الجلسات والمواعيد النهائية</li><li>المهام</li><li>خزنة المستندات</li><li>ورق المكتب الرسمي</li><li>الفروع والفرق</li></ul></div>
    <div class="feat"><div class="ic">04</div><h3>الفلوس</h3><p>الأتعاب والفواتير والإيصالات والكوبونات، والدفع بالبطاقة وApple Pay.</p></div>
    <div class="feat"><div class="ic">05</div><h3>للعملا</h3><ul><li>حجز استشارة</li><li>طلب خدمة</li><li>دليل محامين حسب المدينة</li><li>بوابة عميل لكل مكتب</li></ul></div>
    <div class="feat"><div class="ic">06</div><h3>المحاكم</h3><p>إضافة للمتصفح بتسحب القضايا من بوابة المحاكم الحكومية، وتحطها في ملفات المكتب.</p></div>
  </div>
</section>

<!-- 5. under the hood -->
<section class="w-sec" aria-label="تحت الغطا">
  <div class="k rv">تحت الغطا</div>
  <h2 class="rv">مشروع كبير، <em>متعدّ صح.</em></h2>
  <div class="hood-nums rv-list">
    <div><b data-count="400" data-pre="+">+400</b><span>صفحة</span></div>
    <div><b data-count="475">475</b><span>API</span></div>
    <div><b data-count="250" data-pre="+">+250</b><span>جدول في قاعدة البيانات</span></div>
  </div>
  <div class="chips rv"><span>بحث بالمعنى</span><span>جراف روابط بين النصوص</span><span>Postgres و pgvector</span><span>Gemini، وتقدر تشتغل بـ Claude</span><span>دفع أونلاين</span></div>
  <p class="hood-note rv">الأرقام دي من الكود اللي اتكتب بس، من غير التستات والتوثيق وملفات المكتبة نفسها.</p>
</section>

<!-- 6. next -->
<section class="w-sec w-next" aria-label="المشروع اللي بعده">
  <a class="next-link rv" href="/work/salon-os"><small>المشروع اللي بعده</small><b>صالون بيحجز لوحده&nbsp;←</b><span>مواقع · سيستمات — السعودية</span></a>
  <div class="btns rv"><a class="btn p" href="/start">ابدأ مشروعك <span aria-hidden="true">←</span></a>${whatsappHref ? `<a class="btn g" href="${whatsappHref}" target="_blank" rel="noopener">كلّمنا واتساب</a>` : ''}</div>
</section>
</main>

<footer>
  <div>© ${year} حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.</div>
  <nav><a href="/#act-work">الشغل</a><a href="/lab">المعمل</a><a href="/about">عننا</a><a href="/start">ابدأ</a><a href="/privacy">الخصوصية</a><a href="/terms">الشروط</a></nav>
</footer>
`;
}
