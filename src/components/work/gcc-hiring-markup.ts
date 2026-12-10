import { workPageHTML } from "./work-shell";

/** The scene's stage: the seeker's side (CV, choice, tracking page) beside the directory of HR inboxes. */
const STAGE = `<div class="sc-stage gh-stage" id="stage">
    <div class="gh-side">
      <div class="gh-card gh-cv" id="ghCv">
        <div class="gh-file"><i>PDF</i><b>CV.pdf</b><span>اترفع</span></div>
        <div class="gh-doc" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span class="gh-beam" id="ghBeam"></span></div>
        <dl class="gh-x" id="ghX">
          <div><dt>الاسم</dt><dd>أحمد سمير</dd></div>
          <div><dt>المسمى</dt><dd>محاسب أول</dd></div>
          <div><dt>الخبرة</dt><dd>٦ سنين</dd></div>
          <div><dt>المهارات</dt><dd>SAP · Excel</dd></div>
        </dl>
        <div class="gh-ats"><svg viewBox="0 0 46 46" aria-hidden="true"><circle class="bg" cx="23" cy="23" r="19"/><circle class="fg" id="ghRing" cx="23" cy="23" r="19"/></svg><b id="ghAts">٨٢</b><span>درجة ATS<br>للسي في</span></div>
      </div>
      <div class="gh-card gh-pick" id="ghPick">
        <small class="lbl">الدول</small>
        <div class="gh-chips" id="ghChips"><span>الإمارات</span><span>السعودية</span><span>قطر</span><span>الكويت</span></div>
        <small class="lbl">الباقة</small>
        <div class="gh-pk" id="ghPk"><span>١٠٠</span><span>٣٠٠</span><span>٥٠٠</span></div>
        <span class="gh-pk-u">شركة</span>
        <div class="gh-ex" id="ghEx"><i></i>استبعد الشركة اللي أنا شغال فيها</div>
        <div class="gh-pay" id="ghPay"><span class="a">ادفع مرة واحدة</span><span class="b">✓ اتدفع، والإرسال بدأ</span></div>
      </div>
      <div class="gh-card gh-track" id="ghTrack">
        <div class="gh-th"><b>صفحة التتبّع</b><span><i></i>بتتحدّث لوحدها</span></div>
        <div class="gh-bar"><i id="ghBar"></i></div>
        <div class="gh-nums"><div><b id="ghSent">٣٠٠</b><small>اتبعت من ٣٠٠</small></div><div><b id="ghOpen">٠</b><small>اتفتح</small></div></div>
        <ul class="gh-rows" id="ghRows">
          <li><span>hr@•••••.ae</span><em>اتبعت</em></li>
          <li><span>careers@•••••.sa</span><em>اتبعت</em></li>
          <li><span>jobs@•••••.ae</span><em>اتبعت</em></li>
        </ul>
        <div class="gh-csv" id="ghCsv">تنزيل التقرير (CSV)</div>
      </div>
    </div>
    <div class="gh-field" id="ghField"><canvas id="ghCanvas" aria-hidden="true"></canvas><span class="gh-dir" id="ghDir"></span></div>
  </div>`;

/** gcc-hiring page markup; rendered on the server. */
export function gccMarkup(o: { whatsappHref: string | null; year: number }): string {
  return workPageHTML(
    {
      slug: "gcc-hiring",
      h1: ["سي في واحد،", "لحد 500 شركة."],
      lede: "اللي بيدوّر على شغل في الخليج بيرفع السي في ويدفع مرة واحدة، والسي في بيوصل لإيميلات التوظيف في الشركات اللي تناسبه، وهو متابع من صفحة تتبّع. وجنبه بورد وظايف بيتحدّث لوحده.",
      problem: "اللي بيدوّر على شغل في الخليج بيبعت السي في لشركة شركة، <em>ومش عارف مين وصله ومين فتحه،</em> ولا عنده إيميلات التوظيف أصلاً.",
      scene: {
        label: "رفع واحد، ودفع واحد، ومئات الإيميلات",
        title: "رفع واحد، ودفع واحد، ومئات الإيميلات.",
        stage: STAGE,
        steps: [
          ["الباحث بيرفع السي في، والموقع بيقرا اللي فيه.", "الاسم والمسمى والخبرة والمهارات، ودرجة ATS."],
          ["بيختار الدول والباقة، ويدفع مرة واحدة.", "100 أو 300 أو 500 شركة. ويقدر يستبعد الشركة اللي شغال فيها."],
          ["السي في بيتبعت لإيميلات التوظيف، واحد ورا التاني.", "شركات نفس المجال الأول. واللي هيرد، رده بيروح للباحث على طول."],
          ["وهو متابع اللي اتبعت واللي اتفتح من صفحة التتبّع.", "وينزّل تقرير بكل ده."],
          ["وبورد الوظايف بيكبّر الدليل لوحده.", "كل 4 ساعات وظايف جديدة، وإيميلات التوظيف اللي فيها بتدخل الدليل."],
        ],
      },
      does: {
        title: "موقع وتتبّع وبورد وظايف، <em>بيشتغلوا لوحدهم.</em>",
        feats: [
          ["الموقع", ["رفع السي في وقراءته، ودرجة ATS", "صفحة لكل دولة بعملتها", "بالعربي والإنجليزي", "دفع أونلاين وكوبونات", "شات دعم بيرد على الأسئلة"]],
          ["الإرسال", "السي في بيوصل لإيميل التوظيف في كل شركة ومعاه خطاب تقديم، والرد بيروح للباحث على طول. والإرسال موزّع على أكتر من حساب، ولو وقف بيكمل من مكانه."],
          ["التتبّع", ["اتبعت كام واتفتح كام، أول بأول", "قايمة بالشركات اللي وصلها", "تقرير ينزّله", "ولو ضيّع اللينك، يرجعله على إيميله"]],
          ["بورد الوظايف", "بيتحدّث لوحده كل 4 ساعات من غير وظايف مكررة، والشركات تقدر تنزّل وظايفها بنفسها. وكل وظيفة بتطلع فيديو قصير بيتنشر على فيسبوك وإنستجرام."],
          ["لوحة الإدارة", ["الحملات والعملا", "دليل الشركات، واستيراد بيفحص الإيميلات", "مراجعة الوظايف", "الأسعار والعروض والكوبونات", "حسابات الإرسال"]],
        ],
      },
      hood: {
        title: "موقع ولوحة ومسارات أتمتة، <em>على قاعدة واحدة.</em>",
        nums: [
          [15, "صفحة، منهم 13 للزوار"],
          [52, "API"],
          [8, "جداول في قاعدة البيانات"],
        ],
        note: "الأرقام دي من الكود اللي اتكتب بس، من غير التستات والتوثيق والمكتبات الخارجية.",
      },
    },
    o,
  );
}
