import { workPageHTML } from "./work-shell";

/** Line drawings for the example products. */
const ICON: Record<string, string> = {
  watch: '<rect x="7" y="6" width="10" height="12" rx="3"/><path d="M9 6V3h6v3M9 18v3h6v-3"/>',
  buds: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  holder: '<rect x="8" y="3" width="8" height="13" rx="2"/><path d="M5 8v5M19 8v5M12 16v5M9 21h6"/>',
  bank: '<rect x="6" y="4" width="12" height="17" rx="2.5"/><path d="M10 2h4M12.5 8.5l-2.5 4h4l-2.5 4"/>',
  ring: '<circle cx="12" cy="10" r="6"/><circle cx="12" cy="10" r="3"/><path d="M12 16v5M9 21h6"/>',
  charger: '<circle cx="12" cy="12" r="8"/><path d="M13 7l-3 5h4l-3 5"/>',
};
const img = (k: string) => `<span class="ds-img" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[k]}</svg></span>`;
const TILES: [string, string, string][] = [
  ["watch", "ساعة ذكية", "٤٢"],
  ["buds", "سماعة بلوتوث", "٣١"],
  ["holder", "حامل جوال", "١٢"],
  ["bank", "باور بانك", "٣٨"],
  ["ring", "إضاءة تصوير", "٢٦"],
  ["charger", "شاحن مغناطيسي", "١٩"],
];

/** The scene's stage: three panels on a conveyor, and the product that travels across them. */
const STAGE = `<div class="sc-stage ds-stage" id="stage">
    <div class="ds-track" id="dsTrack">
      <div class="ds-pan">
        <div class="ds-ph"><b>منتجات المورّدين</b><span class="ds-tabs"><i class="on">AliExpress</i><i>CJ</i></span></div>
        <div class="ds-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg><span id="dsQ" data-q="إكسسوارات جوال">إكسسوارات جوال</span><i class="caret"></i></div>
        <div class="ds-grid" id="dsGrid">${TILES.map(([k, n, c]) => `<div class="ds-tile">${img(k)}<b>${n}</b><small>${c} ر.س</small></div>`).join("")}</div>
        <div class="ds-ship" id="dsShip">الشحن للسعودية <b>١٨ ر.س</b></div>
      </div>
      <div class="ds-pan">
        <div class="ds-ph"><b>التسعير</b><span>قبل النشر</span></div>
        <div class="ds-slot" id="dsSlot">${img("watch")}<div><b>ساعة ذكية</b><small>من AliExpress</small></div></div>
        <dl class="ds-cost"><div><dt>التكلفة</dt><dd>٤٢ ر.س</dd></div><div><dt>الشحن</dt><dd>١٨ ر.س</dd></div></dl>
        <div class="ds-price"><div><small>سعر البيع</small><b id="dsPrice">١٢٩ ر.س</b></div><div class="ds-rng"><i id="dsFill"></i><i class="knob" id="dsKnob"></i></div></div>
        <div class="ds-profit" id="dsProfitBox"><small>مكسبك في القطعة</small><b id="dsProfit">٦٩ ر.س</b></div>
        <p class="ds-f">المكسب = سعر البيع − (التكلفة + الشحن)</p>
        <div class="ds-btn" id="dsGo">انشر في متجرك</div>
      </div>
      <div class="ds-pan">
        <div class="ds-ph"><b>متجرك</b><span class="ds-tabs"><i class="on">سلة</i><i>زد</i></span></div>
        <div class="ds-item" id="dsItem">${img("watch")}<div><b>ساعة ذكية</b><small>١٢٩ ر.س</small><span class="ds-var" id="dsVar"><i>أسود</i><i>فضي</i><i>٤ صور</i></span></div><em class="ds-badge">اتنشر ✓</em></div>
        <div class="ds-row">${img("buds")}<b>سماعة بلوتوث</b><small>٨٩ ر.س</small></div>
        <div class="ds-row">${img("bank")}<b>باور بانك</b><small>٩٩ ر.س</small></div>
        <p class="ds-sync" id="dsSync">وأي تعديل في السعر أو التفاصيل بيوصل المتجر.</p>
        <div class="ds-ord" id="dsOrd"><small class="k">طلب جديد من سلة</small><b>ساعة ذكية × ١</b><span class="ds-sum">١٢٩ ر.س</span><em class="ds-st">جديد</em><small class="ok" id="dsOk">✓ جاي من سلة فعلاً، ومش متكرر</small><small class="gain" id="dsGain">مكسبك فيه: ٦٩ ر.س</small></div>
      </div>
    </div>
    <div class="ds-fly" id="dsFly" aria-hidden="true">${img("watch")}<b>ساعة ذكية</b></div>
  </div>`;

/** dropship page markup; rendered on the server. */
export function dropshipMarkup(o: { whatsappHref: string | null; year: number }): string {
  return workPageHTML(
    {
      slug: "dropship",
      h1: ["متجر بيبيع", "من غير مخزن."],
      lede: "منصة للتجار على سلة وزد: بيدوّروا في منتجات AliExpress وCJ، ويحطوا مكسبهم، والمنتج ينزل في متجرهم بضغطة. وطلبات سلة بتوصل لوحة واحدة.",
      problem: "التاجر عايز يبيع من غير ما يشيل مخزون، <em>بس كل منتج من المورّد بيتنقل لمتجره بإيده:</em> الصور والخيارات والسعر، وحساب المكسب على الورقة.",
      scene: {
        label: "من المورّد لمتجرك، بضغطة",
        title: "من المورّد لمتجرك، بضغطة.",
        stage: STAGE,
        steps: [
          ["التاجر بيدوّر في منتجات AliExpress وCJ.", "التكلفة بالريال، ومعاها الشحن."],
          ["بيحط سعر البيع، ويشوف مكسبه قبل ما ينشر.", "المكسب = سعر البيع − (التكلفة + الشحن)."],
          ["ضغطة، والمنتج ينزل في متجره على سلة أو زد.", "بصوره وخياراته وسعره. وأي تعديل بعد كده بيوصل المتجر."],
          ["ولما حد يشتري من سلة، الطلب بيوصل اللوحة.", "بحالته، وبعد ما يتأكد إنه جاي من سلة فعلاً."],
        ],
      },
      does: {
        title: "من المورّد للمتجر، <em>من لوحة واحدة.</em>",
        feats: [
          ["ربط المتجر", "سلة بضغطة، وزد بضغطة أو بكود. وكل تاجر شايف متجره وبياناته هو بس."],
          ["المنتجات", ["منتجات من AliExpress وCJ", "التكلفة بالريال، ومعاها الشحن", "قوايم منتجات مختارة بتجهّزها الإدارة"]],
          ["التسعير", "التاجر بيحط مكسبه، والسعر والمكسب بيتحسبوا قدامه قبل ما ينشر."],
          ["النشر", ["المنتج بينزل بصوره وخياراته وسعره", "على سلة أو زد", "وأي تعديل بعدها بيوصل المتجر"]],
          ["الطلبات", "طلبات سلة بتوصل اللوحة لوحدها بحالتها. وكل طلب بيتأكد إنه جاي من سلة فعلاً، ومبيتسجلش مرتين."],
          ["المحفظة والإدارة", ["التاجر بيشحن محفظته بتحويل بنكي ويرفع الإيصال", "الإدارة بتراجع التحويل وتأكده", "ولوحة للتجار والقوايم والتحويلات"]],
        ],
      },
      hood: {
        title: "منصة لكذا تاجر، <em>وكل واحد في حاله.</em>",
        nums: [
          [25, "صفحة"],
          [51, "API"],
          [29, "جدول في قاعدة البيانات"],
        ],
        note: "الأرقام دي من الكود اللي اتكتب بس، من غير التستات والتوثيق والمكتبات الخارجية.",
      },
    },
    o,
  );
}
