import { codeMapHTML } from "./code-map";

/** salon-os page markup, ported from the approved prototype (work-salon.html); rendered on the server. */
export function salonMarkup({ whatsappHref, year }: { whatsappHref: string | null; year: number }): string {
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
<section class="w-hero" aria-label="صالون بيحجز لوحده">
  <canvas id="field" aria-hidden="true"></canvas>
  ${codeMapHTML("salon-os")}
  <div class="w-hero-ui">
    <a class="back" href="/#act-work"><span aria-hidden="true">→</span> كل الشغل</a>
    <p class="eyebrow">مواقع · سيستمات — السعودية</p>
    <h1><span class="ln"><span>صالون</span></span> <span class="ln"><span><em>بيحجز لوحده.</em></span></span></h1>
    <p class="lede">موقع العميلة بتحجز منه وتدفع العربون، ومساعد على الواتساب والإنستجرام بيحجز في نفس المواعيد، ولوحة واحدة للصالون بكل فروعه.</p>
    <div class="fact"><b>3</b><span>طرق للحجز: الموقع والواتساب والإنستجرام، وكلها على جدول مواعيد واحد</span></div>
    <div class="lock">اسم العميل مخفي، والشغل حقيقي.</div>
  </div>
  <div class="hint" aria-hidden="true"><i></i></div>
</section>

<!-- 2. the problem -->
<section class="w-sec" aria-label="المشكلة">
  <div class="k rv">المشكلة</div>
  <p class="big rv">الحجوزات كانت على الواتساب والدفتر: <em>رسايل بتتنسي، ومعاد بيتحجز مرتين،</em> وعميلة بتحجز ومبتجيش.</p>
</section>

<!-- 3. signature scene -->
<section class="w-scene" id="scene" aria-label="تلات طرق، جدول واحد">
  <div class="sal-stage" id="stage">
    <div class="sal-src">
      <div class="src" data-src="site"><i class="dot site"></i>الموقع</div>
      <div class="src" data-src="wa"><i class="dot wa"></i>واتساب</div>
      <div class="src" data-src="ig"><i class="dot ig"></i>إنستجرام</div>
    </div>
    <div class="sal-lane" id="lane" aria-hidden="true"></div>
    <div class="sal-board" id="board">
      <div class="sal-bar"><b>جدول المواعيد · بكرة</b><span id="salStat"></span></div>
      <div class="sal-grid" id="grid"></div>
    </div>
  </div>
  <div class="scene-head">
    <span class="k">المشهد</span>
    <h2>تلات طرق، جدول واحد.</h2>
    <ol class="steps" id="steps">
      <li><b>١</b><span>العميلة بتحجز من المكان اللي يريحها.<small>الموقع، أو الواتساب، أو الإنستجرام. وحتى بفويس نوت.</small></span></li>
      <li><b>٢</b><span>كله بيقع في جدول واحد، فمفيش معاد بيتحجز مرتين.<small>ولو المعاد اتاخد، المساعد بيعرض المواعيد الفاضية.</small></span></li>
      <li><b>٣</b><span>الحجز بيستنى العربون عشر دقايق.<small>لو اتدفع الحجز بيتأكد على الواتساب، ولو لأ المعاد بيرجع متاح.</small></span></li>
      <li><b>٤</b><span>والصالون شايف كل ده من لوحة واحدة.</span></li>
    </ol>
  </div>
  <span class="scene-tag">مثال للتوضيح</span>
  <div class="scene-bar" aria-hidden="true"><i></i></div>
</section>

<!-- 4. what it does -->
<section class="w-sec" aria-label="بيعمل إيه">
  <div class="k rv">بيعمل إيه</div>
  <h2 class="rv">موقع ومساعد ولوحة، <em>على جدول واحد.</em></h2>
  <div class="feat-grid rv-list">
    <div class="feat"><div class="ic">01</div><h3>الموقع</h3><ul><li>الخدمات والمنتجات والمعرض والفروع</li><li>حجز بمواعيد متاحة لحظياً</li><li>حجز جماعي لأكتر من شخص</li><li>عربون بالبطاقة أو Apple Pay</li><li>متجر وسلة وحساب للعميلة</li></ul></div>
    <div class="feat"><div class="ic">02</div><h3>المساعد</h3><ul><li>بيرد على الواتساب والإنستجرام</li><li>بيشوف المواعيد الفاضية، ويعرض الفروع والموظفات</li><li>بيحجز أو يدوّر على حجز قديم</li><li>بيفهم الفويس نوت</li></ul></div>
    <div class="feat"><div class="ic">03</div><h3>اللوحة</h3><ul><li>الجدول والحجوزات اليدوية</li><li>الطلبات</li><li>العملا، مع تصدير</li><li>الموظفات ومواعيدهم وإجازاتهم</li><li>الفروع والخدمات والعروض</li><li>تعديل صفحات الموقع</li></ul></div>
    <div class="feat"><div class="ic">04</div><h3>صندوق رسايل واحد</h3><p>كل القنوات في مكان واحد، وأي موظفة تقدر توقف البوت مع عميلة وتكمل هي.</p></div>
    <div class="feat"><div class="ic">05</div><h3>تأكيد على الواتساب</h3><p>أول ما الحجز يتم، العميلة بتوصلها رسالة فيها الخدمة والموظفة والمعاد وكود الحجز، واللي اتدفع واللي باقي.</p></div>
  </div>
</section>

<!-- 5. under the hood -->
<section class="w-sec" aria-label="تحت الغطا">
  <div class="k rv">تحت الغطا</div>
  <h2 class="rv">موقع ولوحة وبوت، <em>على قاعدة واحدة.</em></h2>
  <div class="hood-nums rv-list">
    <div><b data-count="41">41</b><span>صفحة: 19 للموقع و22 للوحة</span></div>
    <div><b data-count="49">49</b><span>API</span></div>
    <div><b data-count="24">24</b><span>جدول في قاعدة البيانات</span></div>
  </div>
  <div class="chips rv"><span>دفع بالريال عبر Paymob</span><span>n8n</span><span>نموذج ذكاء اصطناعي للمحادثة</span><span>ونموذج تاني بيفهم الفويس</span></div>
  <p class="hood-note rv">الأرقام دي من الكود اللي اتكتب بس، من غير التستات والتوثيق والمكتبات الخارجية.</p>
</section>

<!-- 6. next -->
<section class="w-sec w-next" aria-label="المشروع اللي بعده">
  <a class="next-link rv" href="/work/legal-tech"><small>المشروع اللي بعده</small><b>منصة قانونية بتفهم الأنظمة&nbsp;←</b><span>سيستمات على المقاس · ذكاء اصطناعي — السعودية</span></a>
  <div class="btns rv"><a class="btn p" href="/start">ابدأ مشروعك <span aria-hidden="true">←</span></a>${whatsappHref ? `<a class="btn g" href="${whatsappHref}" target="_blank" rel="noopener">كلّمنا واتساب</a>` : ''}</div>
</section>
</main>

<footer>
  <div>© ${year} حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.</div>
  <nav><a href="/#act-work">الشغل</a><a href="/lab">المعمل</a><a href="/about">عننا</a><a href="/start">ابدأ</a><a href="/privacy">الخصوصية</a><a href="/terms">الشروط</a></nav>
</footer>
`;
}
