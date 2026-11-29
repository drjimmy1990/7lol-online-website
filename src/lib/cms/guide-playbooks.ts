export interface PlaybookBody {
  ar: string;
  en: string;
  readTimeAr: string;
  readTimeEn: string;
}

/**
 * Comprehensive, practitioner-grade Arabic + English playbooks for the 6 cornerstone guides.
 * Each guide includes architecture breakdowns, code patterns, comparison tables, production
 * checklists, and a structured FAQ section automatically parsed into FAQPage JSON-LD.
 */
export const GUIDE_PLAYBOOKS: Record<string, PlaybookBody> = {
  "whatsapp-ai-bot-egyptian-arabic-blueprint": {
    readTimeAr: "8 دقائق قراءة",
    readTimeEn: "8 min read",
    ar: `## لماذا تفشل بوتات القوائم الرقمية مع العميل المصري؟

أكثر من 80% من العملاء في مصر والخليج يفضلون طلب المنتجات أو حجز المواعيد عبر واتساب بدلاً من تنزيل تطبيق جديد أو تعبئة استمارة ويب طويلة. لكن المشكلة أن أغلب الشركات ما زالت تعتمد على بوتات القوائم التقليدية الجامدة: «اضغط 1 للمنيو، اضغط 2 للفروع، اضغط 3 للشكاوى».

العميل الحقيقي لا يتعامل بهذه الطريقة. هو يكتب رسالة واحدة طبيعية بالعامية المصرية مثل: *«مساء الخير، عايز اتنين وجبة كريسبي سبايسي وواحد بطاطس كبير وبيبسي دايت، التوصيل مدينة نصر شارع عباس العقاد»*. البوت التقليدي يعجز تماماً أمام هذه الرسالة ويعيد إرسال القائمة من جديد، فيغلق العميل المحادثة ويذهب للمنافس.

في المقابل، الوكيل الذكي المبني بمعمارية **Tool-Calling** يستقبل الجملة الطبيعية، يفهم الأصناف والكميات والإضافات والمنطقة في أقل من ثانيتين، ثم يستدعي واجهة برمجية (API) حقيقية لحساب الفاتورة وتأكيد العنوان وإرسال الطلب مباشرة للمطبخ أو الـ CRM.

## القاعدة الذهبية في الهندسة: الذكاء الاصطناعي يفهم، والكود الحتمي يحسب

أخطر خطأ نراه في مشاريع البوتات الهواة هو وضع قائمة الأسعار داخل الـ System Prompt وترك نموذج اللغة يجمع الفاتورة بنفسه أو يخمن رسوم التوصيل. هذا التصميم يؤدي حتماً إلى أخطاء مالية (هلوسة أسعار) ويصبح كابوساً كلما تغير سعر صنف واحد.

في معمارية **حلول أونلاين (7lol.online)**، نفصل المسؤوليات بشكل صارم:

1. **طبقة فهم اللغة (LLM Intent & Entity Router):** دورها الوحيد فهم لهجة العميل، استخراج أسماء الأصناف أو الاستفسارات، واختيار الأداة البرمجية المناسبة.
2. **طبقة الأدوات الحتمية (Deterministic Server Tools):** دوال TypeScript متصلة مباشرة بقاعدة بيانات PostgreSQL للبحث في المخزون الحي، حساب الضرائب والخصومات، وتحديد رسوم التوصيل حسب المنطقة.
3. **طبقة إدارة الحالة (Conversation State Machine):** تحفظ سلة الطلبات الحالية للعميل في قاعدة البيانات (\`draft\` → \`awaiting_address\` → \`confirmed\`) بحيث لا ينسى البوت التفاصيل حتى لو أرسل العميل تعديلاً بعد 10 دقائق.

\`\`\`typescript
// order-tools.ts — Deterministic pricing executed strictly on the server
export async function calculateOrderTotal(
  items: { sku: string; qty: number; notes?: string }[],
  zoneId: string,
) {
  const catalog = await db.products.findMany({
    where: { sku: { in: items.map((i) => i.sku) }, isActive: true },
  });
  const zone = await db.deliveryZones.findUniqueOrThrow({
    where: { id: zoneId },
  });

  const lineItems = items.map((item) => {
    const product = catalog.find((p) => p.sku === item.sku);
    if (!product) throw new Error(\`SKU_NOT_FOUND:\${item.sku}\`);
    return {
      sku: product.sku,
      nameAr: product.nameAr,
      qty: item.qty,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * item.qty,
    };
  });

  const subtotal = lineItems.reduce((sum, l) => sum + l.lineTotalCents, 0);
  return {
    lineItems,
    subtotalCents: subtotal,
    deliveryFeeCents: zone.feeCents,
    grandTotalCents: subtotal + zone.feeCents,
  };
}
\`\`\`

> نتيجة هذا الفصل الصارم: صفر أخطاء حسابية، وأي تعديل سعر أو نفاد صنف في لوحة التحكم ينعكس فوراً في محادثات واتساب بدون تعديل حرف واحد في البرومبت.

## مقارنة عملية: بوت القوائم التقليدي مقابل وكيل Tool-Calling

| المعيار | بوت القوائم التقليدي (اضغط 1، 2) | وكيل ذكي بـ Tool-Calling (7lol.online) |
| --- | --- | --- |
| فهم العامية المصرية والأخطاء الإملائية | غير مدعوم — ينكسر فوراً | فهم طبيعي للهجة المصرية والعربية والإنجليزية |
| دقة الفاتورة والمخزون | يدوية أو ثابتة | حتمية 100% من قاعدة البيانات الحية |
| تعديل الطلب قبل التأكيد | يضطر العميل للبدء من الصفر | تعديل طبيعي: «شيل البطاطس وزود صوص شيدر» |
| التكامل مع المطبخ / الـ CRM | إرسال رسالة نصية فقط | Webhook فوري يطبع التذكرة ويسجل الطلب |
| التحويل لموظف بشري | معقد أو غير موجود | تحويل تلقائي مع ملخص المحادثة عند الشكاوى |

## التعامل مع الرسائل الصوتية والصور وحالات الطوارئ

في السوق المصري تحديداً، نسبة كبيرة من العملاء يرسلون **رسائل صوتية (Voice Notes)** أو **صور إيصالات إنستاباي / فودافون كاش**. لذلك نُصمم خط المعالجة ليغطي 4 مسارات متكاملة:

- **تحويل الصوت لنص (Speech-to-Text):** تفريغ فوري للرسالة الصوتية باللهجة المصرية وتمرير النص لنفس محرك الأدوات.
- **مراجعة إيصالات التحويل:** استخراج رقم المرجع والمبلغ وربطه بالطلب مع إرسال تنبيه للمشرف للموافقة بنقرة واحدة.
- **حارس التسليم البشري (Human Handoff):** إذا رصد البوت نبرة غضب، شكوى متكررة، أو طلباً خارج النطاق، يُوقف الرد الآلي فوراً ويفتح التذكرة لموظف خدمة العملاء مع ملخص كامل للمحادثة.
- **حماية ضد التكرار (Webhook Idempotency):** تخزين \`message_id\` الخاص بـ WhatsApp Cloud API لمنع تنفيذ نفس الطلب مرتين عند إعادة إرسال الـ Webhook.

## قائمة فحص الإطلاق الإنتاجي

- ربط رسمي عبر **WhatsApp Cloud API** (تجنباً للحظر العشوائي للحسابات غير الرسمية).
- تحديد مهلة زمنية (Timeout) ورسالة بديلة واضحة عند بطء أي خدمة خارجية.
- اختبار البوت على 50 محادثة مصرية حقيقية (تغييرات طلب، إلغاء، عناوين ناقصة، أسئلة خارج المنيو) قبل فتحه للجمهور.
- تسجيل كل استدعاء أداة (Tool Trace) لقياس معدل التحويل ومتوسط وقت الرد يومياً.

## الأسئلة الشائعة

### هل بوت واتساب بالذكاء الاصطناعي يعمل عبر API رسمي أم أرقام غير رسمية؟
نعتمد بشكل أساسي على **WhatsApp Cloud API الرسمي من Meta** لضمان استقرار الرقم، عدم التعرض للحظر، ودعم القوالب المعتمدة وإشعارات حالة الطلبات بشكل قانوني ومستدام.

### كيف أضمن أن البوت لن يذكر سعراً خطأ للعميل؟
البوت ممنوع تماماً من حساب الأسعار ذهنياً. كل سعر أو رسوم توصيل تُجلب وتُحسب عبر دالة سيرفر متصلة بقاعدة بيانات النظام، ويقتصر دور الذكاء الاصطناعي على عرض النتيجة النهائية بصياغة ودودة وواضحة.

### كم يستغرق بناء وربط البوت مع سيستم المطعم أو المتجر؟
لبوت مبيعات وطلبات متصل بكتالوجك ولوحة تحكم واضحة مع ربط WhatsApp Cloud API، تتراوح مدة التنفيذ عادةً بين 2 إلى 4 أسابيع شاملة الاختبار على سيناريوهات واقعية وتدريب فريق التشغيل.
`,
    en: `## Why 'Press 1 / Press 2' WhatsApp Bots Lose Real Buyers

Across Egypt and the wider MENA market, over 80% of retail, food, and service inquiries happen directly on WhatsApp. Yet most businesses still deploy brittle menu-tree bots that force customers through seven sequential prompts before they can place a single order.

Real buyers do not type menu numbers. They send one natural message in Egyptian Arabic or mixed English: *"Hey, I need two spicy crispy meals, large fries, and a diet cola delivered to Abbas El-Akkad, Nasr City."* A rule-based decision tree immediately breaks and loops back to the main menu, driving buyers straight to a faster competitor.

A production **Tool-Calling AI Agent** handles that message in under two seconds: it parses items, quantities, modifiers, and delivery zone, queries your live database through deterministic server tools, confirms the exact invoice, and dispatches a structured ticket straight into your POS or CRM.

## The Golden Architecture Rule: AI Understands, Deterministic Code Calculates

The single most dangerous mistake in amateur AI bots is pasting product prices into a system prompt and asking the language model to sum totals. LLMs are probabilistic language engines—not accounting calculators. Hardcoding prices inside prompts creates hallucinated totals and turns every price update into a maintenance risk.

At **7lol.online**, we enforce strict separation of concerns across three layers:

1. **Intent & Entity Layer (LLM Router):** Interprets Egyptian Arabic, Modern Standard Arabic, or English phrasing, handles typos and mid-chat edits, and selects which typed server tool to invoke.
2. **Deterministic Tool Layer (Server Functions):** Strongly typed TypeScript functions backed by PostgreSQL that check live stock, calculate exact taxes/discounts, and resolve delivery fees per zone.
3. **Persistent State Machine:** Stores the buyer's active cart and status (\`draft\` → \`awaiting_address\` → \`confirmed\`) in PostgreSQL so conversations stay coherent even across multi-hour pauses.

\`\`\`typescript
// order-tools.ts — Deterministic pricing executed strictly on the server
export async function calculateOrderTotal(
  items: { sku: string; qty: number; notes?: string }[],
  zoneId: string,
) {
  const catalog = await db.products.findMany({
    where: { sku: { in: items.map((i) => i.sku) }, isActive: true },
  });
  const zone = await db.deliveryZones.findUniqueOrThrow({
    where: { id: zoneId },
  });

  const lineItems = items.map((item) => {
    const product = catalog.find((p) => p.sku === item.sku);
    if (!product) throw new Error(\`SKU_NOT_FOUND:\${item.sku}\`);
    return {
      sku: product.sku,
      nameEn: product.nameEn,
      qty: item.qty,
      unitPriceCents: product.priceCents,
      lineTotalCents: product.priceCents * item.qty,
    };
  });

  const subtotal = lineItems.reduce((sum, l) => sum + l.lineTotalCents, 0);
  return {
    lineItems,
    subtotalCents: subtotal,
    deliveryFeeCents: zone.feeCents,
    grandTotalCents: subtotal + zone.feeCents,
  };
}
\`\`\`

> Result: zero arithmetic errors, and updating any product price or out-of-stock flag in your admin dashboard takes effect inside WhatsApp immediately without touching a single prompt.

## Practical Comparison: Menu-Tree Bot vs. Tool-Calling AI Agent

| Capability | Legacy Menu-Tree Bot | Tool-Calling AI Agent (7lol.online) |
| --- | --- | --- |
| Egyptian Arabic & mixed-language input | Breaks immediately | Native understanding of dialect, typos & English |
| Invoice & stock accuracy | Static or manually synced | 100% deterministic from live PostgreSQL |
| Mid-order modifications | Forces user to restart | Natural edits ("drop the fries, add cheddar") |
| POS / Kitchen / CRM dispatch | Plain text notification | Signed webhook creating real orders & tickets |
| Escalation to human staff | Missing or clunky | Automatic handoff with concise conversation summary |

## Handling Voice Notes, Payment Receipts, and Edge Cases

Real WhatsApp commerce in MENA requires going beyond plain text:

- **Voice Note Transcription:** Customers routinely send 15-second Arabic voice notes instead of typing. Our webhook pipeline downloads the OGG audio, runs low-latency Arabic speech-to-text, and passes the transcript straight into the same tool router.
- **Transfer Receipt Verification:** When customers send screenshots of InstaPay or mobile-wallet transfers, structured extraction logs the reference number and amount for 1-click staff verification.
- **Human-in-the-Loop Guardrails:** Whenever frustration, refund disputes, or out-of-scope requests appear, the bot pauses automation cleanly and notifies a human operator with a full summary.
- **Webhook Idempotency:** Every incoming Meta \`message_id\` is deduplicated in Redis/PostgreSQL so network retries never create duplicate orders.

## Production Launch Checklist

- Connect exclusively via the official **Meta WhatsApp Cloud API** to eliminate account-ban risk.
- Define strict tool timeouts and graceful fallback messaging when upstream APIs slow down.
- Benchmark the agent against 50 realistic Egyptian Arabic & English conversations (item swaps, cancellations, ambiguous addresses) before public rollout.
- Log every tool invocation, p95 latency, and conversion funnel stage in your operations dashboard.

## Frequently Asked Questions

### Does the bot run on the official WhatsApp Cloud API?
Yes. We build directly on Meta's official **WhatsApp Cloud API** so your business number remains compliant, avoids unofficial-client bans, and supports approved order-status templates.

### How do you prevent the AI from quoting wrong prices or unavailable items?
The LLM never computes totals or memorizes prices. Every lookup and calculation happens inside deterministic server tools connected to your live database, and the model only formats the verified output.

### How long does it take to launch a production WhatsApp AI order bot?
A complete production build integrated with your catalog, order dashboard, and official WhatsApp Cloud API typically takes 2 to 4 weeks including real-world dialect evaluation and staff onboarding.
`,
  },

  "custom-system-vs-saas-spreadsheets": {
    readTimeAr: "7 دقائق قراءة",
    readTimeEn: "7 min read",
    ar: `## متى يكون الاشتراك الشهري الجاهز كافياً، ومتى يتحول إلى عبء مكلف؟

من أكثر القرارات الحساسة التي يواجهها صاحب المطعم أو المتجر أو العيادة أو شركة الخدمات في مصر والشرق الأوسط: **هل أستمر في استخدام شيتات الإكسل وأدوات SaaS الجاهزة، أم أستثمر في بناء سيستم مخصص (Custom System) على مقاس شغلي؟**

الإجابة الصادقة تبدأ بالأرقام لا بالتسويق. إذا كان لديك فريق من شخصين و5 طلبات يومياً، فشراء سيستم مخصص في اليوم الأول قرار سابق لأوانه. ابدأ بأبسط أداة لتثبيت نموذج العمل أولاً. لكن هناك **نقطة تحول تشغيلية واضحة** تتحول بعدها الأدوات الجاهزة إلى نزيف يومي للوقت والأرباح.

## 5 علامات مؤكدة أن شغلك تجاوز مرحلة الإكسل والأنظمة الجاهزة

1. **النسخ اليدوي المتكرر بين 3 أدوات يومياً:** الموظف ينقل الطلب من واتساب إلى شيت إكسل، ثم يعيد كتابته على برنامج الفواتير، ثم يرسله للدليفري على جروب آخر. كل نقطة نقل يدوي تعني خطأ محتملاً وتأخيراً يراه العميل.
2. **غياب الصلاحيات الدقيقة وعزل البيانات (RBAC):** في شيتات الإكسل أو الأدوات البسيطة، إما أن يرى الموظف إجمالي إيراداتك وقائمة عملائك كاملة، أو تعجز عن إعطائه صلاحية تنفيذ عمله اليومي بسرعة.
3. **تصاعد اشتراكات الدولار لكل مستخدم وفرع:** الأدوات العالمية التي تبدأ بـ 39 دولاراً شهرياً تقفز سريعاً إلى 400–900 دولار شهرياً بمجرد إضافة 10 موظفين، وربط API، وميزة تعدد الفروع.
4. **ضعف دعم العربية (RTL) والعمل المحلي:** فواتير مقلوبة، تقارير لا تفهم طرق الدفع المحلية (إنستاباي، فودافون كاش، الدفع عند الاستلام)، أو عدم وجود ربط مباشر مع واتساب.
5. **عدم امتلاكك لبياناتك أو الكود:** إذا قررت المنصة الجاهزة رفع السعر أو إيقاف ميزة أساسية، يصبح نشاطك بالكامل رهينة لقرارها.

## جدول المقارنة الهندسية والمالية (على مدار 24 شهراً)

| البعد التشغيلي | شيتات إكسل + أدوات منفصلة | اشتراك SaaS جاهز | نظام مخصص (7lol.online) |
| --- | --- | --- | --- |
| التكلفة بعد 24 شهراً (فريق 10 أفراد) | وقت ضائع وأخطاء غير مرئية | اشتراكات متصاعدة بالدولار لكل موظف | استثمار مرة واحدة + استضافة منخفضة ثابتة |
| مطابقة دورة العمل الحقيقية | تتطلب حلولاً ترقيعية يومياً | تجبر فريقك على تغيير طريقة عمله | مصمم حرفياً حول دورة عملك وميزتك التنافسية |
| صلاحيات الموظفين وعزل الأرقام | شبه معدومة | محدودة حسب الباقة الأعلى سعراً | RBAC كامل + عزل بيانات وسجل تدقيق |
| الربط مع واتساب وبوتات AI | يدوي بالكامل | مدفوع ومحدود بقوالب جامدة | ربط أصلي لحظي بالـ API و n8n |
| ملكية الكود وقاعدة البيانات | ملفات متفرقة | ملك المنصة المؤجِّرة | ملكية 100% كاملة لشركتك |

## كيف نبني السيستم المخصص بدون تعطيل شغلك اليومي؟

أكبر مخاوف أصحاب الأعمال من البرمجة المخصصة هو الخوف من مشروع يستغرق 9 أشهر ولا ينتهي أبداً. لذلك نعتمد في **حلول أونلاين** منهجية **النواة التشغيلية المرحلية (Phased Core Rollout)**:

- **المرحلة الأولى (الأسابيع 1–4 · النواة الأساسية):** بناء أهم حلقة مالية وتشغيلية فقط (الطلبات، المخزون/المواعيد، الفواتير، صلاحيات الإدارة والموظفين) وإطلاقها للاستخدام الفعلي مع تدريب الفريق.
- **المرحلة الثانية (الأسابيع 5–8 · الأتمتة والتوسع):** ربط بوت واتساب، إشعارات الدليفري أو العملاء، وتقارير الأرباح اليومية والتشغيل متعدد الفروع.
- **المرحلة الثالثة (حسب النمو الفعلي):** تطبيق موبايل للعملاء أو الموظفين الميدانيين، وتحليلات ذكية مبنية على بيانات التشغيل الحقيقية التي جمعها النظام.

\`\`\`text
القاعدة الذهبية للتسليم المرحلي:
لا تبنِ 40 شاشة في الإصدار الأول. ابنِ الـ 6 شاشات التي تتحكم في 90% من إيراداتك اليومية،
أطلقها في الميدان، ثم طوّر الوحدات التالية بناءً على أرقام حقيقية.
\`\`\`

> المبدأ الهندسي: السيستم الجيد يختصر خطوات فريقك من 8 نقرات إلى نقرتين ويمنحك رؤية فورية لصافي أرباحك وحالة كل فرع من هاتفك.

## الأسئلة الشائعة

### هل أمتلك الكود وقاعدة البيانات بالكامل بعد انتهاء التطوير؟
نعم، 100%. يُسلَّم النظام في مستودع Git خاص بشركتك مع قاعدة بيانات PostgreSQL مستقلة على سيرفرك أو السحابة التي تختارها، بدون أي تقييد أو احتكار (Vendor Lock-in).

### هل يمكن نقل بياناتنا الحالية من الإكسل أو النظام القديم إلى السيستم الجديد؟
بالتأكيد. نكتب سكربتات استيراد وتدقيق آلية (Data Migration Scripts) لتنظيف بيانات العملاء والمنتجات والأرصدة الحالية ونقلها بأمان قبل يوم الإطلاق.

### ماذا لو احتجت إضافة فروع جديدة أو مميزات مستقبلية بعد الإطلاق؟
لأننا نبني النظام بمعمارية نظيفة معيارية (Next.js + TypeScript + PostgreSQL)، يمكن إضافة فرع جديد في دقائق وتطوير وحدات جديدة على نفس القاعدة بدون إعادة بناء من الصفر.
`,
    en: `## When Off-the-Shelf SaaS Is Enough — And When It Becomes an Operational Tax

Every growing restaurant chain, clinic, law office, distributor, or e-commerce operator eventually hits the same strategic fork: **should we keep patching spreadsheets and monthly SaaS subscriptions together, or invest in a custom-built operating system tailored to our business?**

An honest answer starts with unit economics, not sales hype. If you have two team members processing five orders a day, stick with simple off-the-shelf tools until your business model stabilizes. Once transaction volume, branches, and staff roles grow, however, generic software quietly turns into your most expensive bottleneck.

## 5 Clear Inflection Points Where Custom Software Pays for Itself

1. **Daily Copy-Paste Across 3+ Disconnected Tools:** Staff copy WhatsApp orders into Google Sheets, re-type them into an invoicing app, and message couriers manually in another chat group. Every manual handoff creates order errors and slow fulfillment.
2. **Broken Permission Boundaries (RBAC):** Spreadsheets and entry-level SaaS expose full customer lists and gross margins to junior staff—or lock essential operational controls behind expensive enterprise tiers.
3. **Compounding Per-Seat USD Subscriptions:** A SaaS stack that starts at \$39/month balloons to \$400–\$900/month once you add 10 seats, API webhooks, and multi-branch reporting.
4. **Poor Arabic RTL & Local Payment Support:** Reversed PDF receipts, clunky Arabic search, and missing support for regional realities like InstaPay, cash-on-delivery reconciliation, and WhatsApp notifications.
5. **Zero Ownership of Your Core Asset:** When a third-party SaaS hikes prices or deprecates a workflow your team depends on, your business has zero leverage.

## 24-Month Engineering & Cost Matrix

| Operational Dimension | Spreadsheets + Ad-Hoc Tools | Off-the-Shelf SaaS | Custom Business OS (7lol.online) |
| --- | --- | --- | --- |
| 24-Month Total Cost (10 Staff) | Hidden labor waste & leakage | Escalating USD per-seat tiers | One-time build + predictable low hosting |
| Fit With Your Real Workflow | Daily manual workarounds | Forces team into rigid templates | Engineered directly around your edge |
| Staff Permissions & Isolation | Effectively none | Gated to top enterprise plans | Full RBAC, row isolation & audit logs |
| WhatsApp & AI Automation | Manual copy-paste | Restricted or costly add-ons | Native real-time API & n8n integration |
| Code & Data Ownership | Scattered local files | Locked to SaaS vendor | 100% owned by your company |

## Phased Rollout Without Disrupting Daily Operations

The biggest risk founders fear with custom development is a nine-month monolith that ships late. At **7lol.online**, we eliminate that risk using a **Phased Core Rollout**:

- **Phase 1 (Weeks 1–4 · Operational Core):** Ship the exact 6–8 screens controlling 90% of daily revenue—order/case intake, live status boards, invoicing, and strict owner vs. staff RBAC—paired with hands-on staff training.
- **Phase 2 (Weeks 5–8 · Automation & Branches):** Connect WhatsApp AI ordering, automated client alerts, multi-branch settlement, and real-time profit dashboards.
- **Phase 3 (Data-Driven Expansion):** Add native mobile apps for customers or field teams and AI analytics backed by clean operational history.

\`\`\`text
Phased Delivery Principle:
Never build 40 speculative screens for V1. Ship the operational core fast,
validate it under live branch load, and expand strictly around real bottlenecks.
\`\`\`

> Engineering Principle: great software compresses an 8-click daily routine into 2 clicks and gives owners real-time financial visibility from their phone.

## Frequently Asked Questions

### Do we own 100% of the source code and database?
Yes. Every custom system is delivered into your private Git repository with your own PostgreSQL database and zero vendor lock-in.

### Can you migrate our existing spreadsheets and customer records safely?
Yes. We write automated validation and migration scripts that deduplicate and import your catalog, clients, and opening balances prior to cutover.

### How easy is it to add new branches or modules after launch?
Because we architect systems cleanly on modular Next.js, TypeScript, and PostgreSQL schemas, onboarding a new branch takes minutes and new modules attach cleanly without rewrites.
`,
  },

  "sync-mobile-web-pos-realtime": {
    readTimeAr: "9 دقائق قراءة",
    readTimeEn: "9 min read",
    ar: `## التحدي الحقيقي: ثلاث واجهات وحقيقة مخزون واحدة

عندما يبيع نشاطك التجاري عبر **متجر ويب**، و**تطبيق موبايل (iOS و Android)**، و**كاشير فرع (POS)** في الوقت نفسه، تظهر أخطر مشكلة في الأنظمة الموزعة خلال أول أسبوع تشغيل حقيقي: **تضارب المخزون (Overselling) والطلبات المكررة**.

تخيّل هذا السيناريو الشائع: بقيت قطعة واحدة فقط من منتج مطلوب. يضغط عميل على «تأكيد الطلب» من تطبيق الموبايل على شبكة 4G ضعيفة، وفي الثانية نفسها يمرّر الكاشير نفس القطعة على الباركود داخل الفرع. إذا كانت الواجهات تعتمد على قراءة الرصيد أولاً (\`SELECT\`) ثم خصمه في استعلام منفصل (\`UPDATE\`)، فسيتم بيع القطعة مرتين!

الحل الهندسي النظيف لا يتطلب تعقيداً خرافياً، بل يعتمد على **أربع قواعد صارمة** توحّد الحقيقة بين كل الشاشات في أقل من 300 مللي ثانية.

## 1. مصدر حقيقة واحد + خصم مخزون ذري (Atomic SQL Updates)

يجب أن تتحدث كل الواجهات (الويب، تطبيق الموبايل، شاشة الكاشير، وبوت واتساب) إلى طبقة API واحدة تفرض قواعد الأعمال داخل معاملة قاعدة بيانات ذرية في PostgreSQL. بدلاً من نمط «اقرأ ثم عدّل» الضعيف أمام التزامن، ننفذ شرط الكمية داخل جملة الـ \`UPDATE\` نفسها:

\`\`\`sql
-- atomic-order.sql — Zero overselling even under concurrent checkouts
BEGIN;

UPDATE inventory_items
SET stock_qty = stock_qty - $1,
    updated_at = NOW()
WHERE branch_id = $2
  AND sku = $3
  AND stock_qty >= $1
RETURNING sku, stock_qty;

-- If 0 rows are returned, roll back immediately and return 409 Conflict.
COMMIT;
\`\`\`

هذه الجملة البسيطة تضمن على مستوى محرك قاعدة البيانات نفسه أن عملية واحدة فقط تستطيع حجز القطعة الأخيرة، بينما يتلقى الطلب المتزامن الآخر رداً نظيفاً (\`409 OUT_OF_STOCK\`) بدون أي أرقام سالبة في المخزون.

## 2. مفاتيح عدم التكرار (Idempotency Keys) لشبكات الموبايل

على شبكات الموبايل الحقيقية في مصر، كثيراً ما يصل الطلب إلى السيرفر وينجح فعلاً، لكن الاتصال ينقطع قبل وصول الرد للهاتف، فيضغط المستخدم على «تأكيد» مرة ثانية أو يعيد التطبيق المحاولة تلقائياً.

لمنع تسجيل طلبين أو خصم البطاقة مرتين، يُولّد التطبيق مفتاح \`Idempotency-Key\` (UUID v4) فريداً لكل محاولة شراء قبل الإرسال، ويحفظه السيرفر في جدول مؤشر (\`UNIQUE\`) مع نتيجة الاستجابة:

\`\`\`typescript
// idempotent-checkout.ts
export async function createOrderIdempotent(idempotencyKey: string, payload: OrderInput) {
  const existing = await db.orders.findUnique({ where: { idempotencyKey } });
  if (existing) return existing; // Safe replay without double-charging

  return db.transaction(async (tx) => {
    await decrementInventoryAtomically(tx, payload.branchId, payload.items);
    const order = await tx.orders.create({ data: { ...payload, idempotencyKey } });
    await tx.outboxEvents.create({
      data: { type: "order.created", payload: { orderId: order.id, branchId: order.branchId } },
    });
    return order;
  });
}
\`\`\`

## 3. البث اللحظي للشاشات بدون إنهاك السيرفر (SSE / WebSockets vs Polling)

بعض الأنظمة تبرمج شاشة المطبخ والكاشير على إرسال طلب HTTP كل ثانيتين (\`setInterval\`) للاستعلام عن الطلبات الجديدة. مع 5 فروع و20 شاشة، يتحول هذا إلى آلاف الاستعلامات الفارغة في الدقيقة.

| آلية التزامن | زمن الوصول | استهلاك السيرفر وبطارية الموبايل | الاستخدام الأمثل |
| --- | --- | --- | --- |
| Polling كل 2 ثانية | 1–2 ثانية | مرتفع جداً (استعلامات فارغة مستمرة) | لا يُنصح به في الإنتاج |
| Server-Sent Events (SSE) | < 250ms | منخفض جداً — اتصال HTTP واحد | شاشات المطبخ، لوحة الإدارة، حالة الطلب |
| WebSockets ثنائي الاتجاه | < 150ms | منخفض مع إدارة إعادة الاتصال | الشات اللحظي، تتبع مناديب التوصيل الحي |
| Push Notifications (FCM / APNs) | 0.5–2 ثانية | مثالي للخلفية | تنبيه تطبيق التاجر أو العميل عند غلق التطبيق |

## 4. نمط Transactional Outbox لضمان وصول الإشعارات

لاحظ في الكود السابق أننا سجلنا الحدث في جدول \`outboxEvents\` داخل **نفس المعاملة** مع إنشاء الطلب. السبب: إذا أنشأت الطلب ثم تعطّل السيرفر قبل إرسال إشعار المطبخ أو رسالة واتساب، لن يضيع الحدث أبداً؛ لأن عاملاً خلفياً (Worker) يلتقط كل حدث غير مُرسل ويعيد محاولته حتى يصل بنجاح.

> القاعدة الذهبية: لا تجعل نجاح عملية الدفع أو تسجيل الطلب متوقفاً على سرعة رد خدمة إشعارات خارجية. احفظ الطلب والحدث ذرياً في قاعدة البيانات، وادفع الإشعارات فوراً عبر Outbox Worker.

## الأسئلة الشائعة

### هل يحتاج تطبيق الموبايل إلى قاعدة بيانات منفصلة عن الموقع؟
لا. أفضل معمارية هي **قاعدة بيانات مركزية واحدة** (PostgreSQL) مع طبقة API موحدة تخدم موقع Next.js وتطبيق الموبايل وشاشة الكاشير معاً، مع تخزين مؤقت خفيف على الموبايل لتحسين السرعة وتجربة التصفح.

### ماذا يحدث لو انقطع الإنترنت مؤقتاً في فرع المطعم أو المتجر؟
نُصمم شاشة الكاشير وتطبيق التشغيل بدعم طابور محلي (Offline Queue) مع مفاتيح Idempotency، بحيث يستمر العمل وتُزامَن الفواتير تلقائياً بمجرد عودة الاتصال بدون تكرار.

### هل يمكن استخدام نفس النظام لـ Android و iOS والويب معاً؟
نعم، توحيد الـ Backend API والعقود البيانية (TypeScript + Zod) يسمح بمشاركة نفس المنطق بين الويب و Android و iOS بتكلفة صيانة أقل وأخطاء شبه معدومة.
`,
    en: `## The Core Challenge: Three Surfaces, One Inventory Truth

The moment your business accepts orders simultaneously across a **web storefront**, an **iOS/Android mobile app**, and an **in-store POS**, naive CRUD architectures fail in the first busy weekend. Two failure modes dominate: **overselling the last unit** and **duplicate orders on flaky mobile networks**.

Picture a classic rush-hour collision: one unit remains in stock. A mobile shopper taps *Confirm Order* over spotty 4G at the exact millisecond a cashier scans the same SKU in-store. If your backend reads \`stock_qty\` in one query and decrements it in a second query, both checkouts succeed and inventory drops to \`-1\`.

Solving this cleanly does not require over-engineered microservices—it requires **four disciplined backend guarantees** keeping every screen synchronized under 300ms.

## 1. Single Source of Truth + Atomic SQL Inventory Locks

Every surface—Next.js storefront, mobile app, POS terminal, and WhatsApp bot—must call one transactional API backed by PostgreSQL. Instead of read-then-write logic, enforce the stock invariant atomically inside the \`UPDATE\` clause itself:

\`\`\`sql
-- atomic-order.sql — Zero overselling under concurrent checkouts
BEGIN;

UPDATE inventory_items
SET stock_qty = stock_qty - $1,
    updated_at = NOW()
WHERE branch_id = $2
  AND sku = $3
  AND stock_qty >= $1
RETURNING sku, stock_qty;

-- 0 returned rows means another checkout claimed the last unit -> rollback + 409 Conflict.
COMMIT;
\`\`\`

PostgreSQL's row-level locking guarantees strictly one transaction claims the final item while the competing request receives a deterministic \`409 OUT_OF_STOCK\` response.

## 2. Idempotency Keys for Unreliable Cellular Networks

On real mobile networks, requests often succeed on the server while the HTTP response drops mid-flight. The shopper taps *Submit* again—or the app retries automatically—creating duplicate charges.

Every checkout screen should generate a unique UUID \`Idempotency-Key\` per attempt and store it under a \`UNIQUE\` constraint on the server:

\`\`\`typescript
// idempotent-checkout.ts
export async function createOrderIdempotent(idempotencyKey: string, payload: OrderInput) {
  const existing = await db.orders.findUnique({ where: { idempotencyKey } });
  if (existing) return existing; // Safe replay — never double-charges

  return db.transaction(async (tx) => {
    await decrementInventoryAtomically(tx, payload.branchId, payload.items);
    const order = await tx.orders.create({ data: { ...payload, idempotencyKey } });
    await tx.outboxEvents.create({
      data: { type: "order.created", payload: { orderId: order.id, branchId: order.branchId } },
    });
    return order;
  });
}
\`\`\`

## 3. Real-Time Push vs. Expensive Polling

Polling an API every two seconds across 20 kitchen screens and dozens of merchant phones wastes CPU and drains mobile batteries. Match each transport to its workload:

| Transport Mechanism | Delivery Latency | Server & Battery Cost | Best Fit |
| --- | --- | --- | --- |
| 2-Second HTTP Polling | 1–2 seconds | High (constant empty queries) | Avoid in production |
| Server-Sent Events (SSE) | < 250ms | Very low — single HTTP stream | Kitchen Kanban, admin dashboards, order status |
| Bidirectional WebSockets | < 150ms | Low with heartbeat reconnect | Live chat, real-time courier GPS tracking |
| Push Notifications (FCM / APNs) | 0.5–2 seconds | Ideal for background apps | Merchant alerts & customer delivery updates |

## 4. Transactional Outbox for Guaranteed Event Delivery

Writing \`outboxEvents\` inside the **exact same database transaction** as the order guarantees zero dropped notifications. Even if a printer service or WhatsApp webhook goes down for five minutes, a lightweight background worker retries outbox events cleanly until acknowledged.

> Architectural Rule: never let a slow third-party notification API block checkout confirmation. Commit the order and its outbox event atomically, then fan out real-time updates asynchronously.

## Frequently Asked Questions

### Should the mobile app and website share one database?
Yes. A unified PostgreSQL database behind one typed API layer is the cleanest way to keep inventory, pricing, loyalty points, and order history 100% consistent across web, mobile, and POS.

### What happens if an in-store branch loses internet temporarily?
We design POS terminals with a local offline queue backed by idempotency keys so cashiers keep printing receipts and tickets sync automatically once connectivity returns.

### Can one backend power Next.js web, Android, and iOS together?
Yes. Sharing TypeScript + Zod API contracts across web and mobile drastically cuts maintenance overhead and eliminates cross-platform business-logic drift.
`,
  },

  "production-rag-tool-calling-architecture": {
    readTimeAr: "10 دقائق قراءة",
    readTimeEn: "10 min read",
    ar: `## لماذا تنهار 80% من تجارب الـ RAG خلال الأسبوع الأول من الإطلاق؟

بناء نموذج تجريبي (Demo) يقرأ ملف PDF ويجيب على 3 أسئلة يستغرق أقل من ساعة. لكن تشغيل نظام **RAG (Retrieval-Augmented Generation)** حقيقي داخل شركة محاماة، مركز طبي، أو متجر فيه 12,000 منتج يواجه واقعاً مختلفاً تماماً: استفسارات عربية مليئة بالمرادفات والأخطاء الإملائية، أكواد منتجات دقيقة، ومستندات تُحدَّث أسبوعياً.

السبب الرئيسي لانهيار النماذج السطحية هو الاعتقاد أن تقسيم النص كل 500 حرف ورميه داخل Vector Database يكفي. في الواقع، **البحث المتجهي وحده يخطئ بشدة** عند البحث عن رقم قانون محدد، كود SKU، أو مصطلح طبي أو تجاري دقيق.

## 1. البحث الهجين (Hybrid Retrieval: BM25 + pgvector) وإعادة الترتيب

في الأنظمة الإنتاجية التي نبنيها في **حلول أونلاين**، ندمج بين **البحث النصي الكامل (BM25 / PostgreSQL Full-Text)** لالتقاط الأرقام والأكواد والمصطلحات الدقيقة، وبين **البحث الدلالي المتجهي (pgvector)** لفهم المعنى والسياق العربي، ثم ندمج النتائج بخوارزمية **Reciprocal Rank Fusion (RRF)**:

\`\`\`sql
-- hybrid-search.sql — Combining PostgreSQL full-text + pgvector with RRF
WITH semantic AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> $1::vector) AS r
  FROM knowledge_chunks
  WHERE tenant_id = $2
  LIMIT 25
),
lexical AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY ts_rank_cd(tsv, plainto_tsquery('simple', $3)) DESC) AS r
  FROM knowledge_chunks
  WHERE tenant_id = $2 AND tsv @@ plainto_tsquery('simple', $3)
  LIMIT 25
)
SELECT c.id, c.source_title, c.content,
       COALESCE(1.0 / (60 + s.r), 0) + COALESCE(1.0 / (60 + l.r), 0) AS rrf_score
FROM knowledge_chunks c
LEFT JOIN semantic s ON c.id = s.id
LEFT JOIN lexical l ON c.id = l.id
WHERE s.id IS NOT NULL OR l.id IS NOT NULL
ORDER BY rrf_score DESC
LIMIT 6;
\`\`\`

## 2. التقسيم الدلالي الواعي بالبنية (Structure-Aware Chunking)

قصّ المستندات بشكل أعمى كل 500 كلمة يقطع الجداول إلى نصفين ويفصل الشرط القانوني عن استثنائه. لذلك نحافظ على:
- تقسيم حسب العناوين والفقرات المنطقية (Markdown / Section-Aware) مع إرفاق مسار العنوان الأب (\`Document > Section > Subsection\`) في بداية كل جزء.
- حفظ الجداول كاملة أو تحويل كل صف فيها إلى جملة مكتفية ذاتياً.
- إضافة البيانات الوصفية (\`tenant_id\`, \`updated_at\`, \`access_role\`) لفلترة الصلاحيات **قبل** وصول النص للنموذج اللغوي.

## 3. القضاء على الهلوسة: التحقق بالمخطط (Zod) ورفض التخمين

الوكيل الموثوق يجب أن يعرف متى يقول: *«هذه المعلومة غير موجودة في المستندات المعتمدة — هل تود تحويل السؤال للمختص؟»*. نطبق ذلك عبر 3 ضوابط إلزامية:

| طبقة الحماية | ماذا تمنع؟ | كيف تُنفّذ تقنياً؟ |
| --- | --- | --- |
| Citation-Grounded Prompt + Schema | الإجابات المخترعة بدون دليل | إلزام النموذج بإرجاع \`chunkIds[]\` ومستوى ثقة \`confidence\` |
| Strict Tool-Call Validation (Zod) | تمرير معاملات خطأ للـ API | فحص كل مدخل قبل التنفيذ + رسائل تصحيح ذاتي للنموذج |
| Confidence Abstention Threshold | التخمين عند ضعف نتائج البحث | إذا كان أعلى \`rrf_score\` أقل من الحد، يتوقف عن الإجابة ويحوّل |
| Automated Golden Eval Set | تدهور الدقة بعد تعديل البرومبت | 60–100 سؤال عربي/إنجليزي حقيقي تُشغَّل آلياً قبل كل نشر |

## 4. مراقبة التكلفة والسرعة والاسترداد الذاتي (Observability & Fallbacks)

في الإنتاج، أي مزود نماذج ذكاء اصطناعي قد يبطؤ فجأة أو يعيد خطأ \`429 Rate Limit\`. لذلك نحيط كل استدعاء بمراقبة شاملة تسجّل:
- زمن استجابة الاسترجاع (\`retrieval_ms\`) مقابل زمن التوليد (\`llm_ms\`).
- التحويل التلقائي (Fallback Router) إلى نموذج احتياطي أسرع عند تجاوز المهلة.
- سجل تتبع كامل (Trace ID) يربط كل إجابة بالمستندات المسترجعة وتكلفة التوكنز بدقة.

> خلاصة هندسية: 70% من جودة أي نظام RAG تأتي من نظافة البيانات والبحث الهجين وعزل الصلاحيات، وليس من تغيير اسم النموذج اللغوي كل أسبوع.

## الأسئلة الشائعة

### هل تخرج مستندات شركتنا السرية لتدريب نماذج الذكاء الاصطناعي العامة؟
لا. نستخدم واجهات API مؤسسية (Enterprise Zero-Retention) أو نماذج مستضافة خاصاً مع عزل تام للبيانات داخل قاعدة بياناتك (\`tenant_id\` + RLS)، فلا تُستخدم بياناتك في أي تدريب خارجي.

### لماذا تفضلون PostgreSQL + pgvector بدلاً من قواعد Vector منفصلة؟
لأن وجود المتجهات بجانب بيانات العملاء والصلاحيات في قاعدة واحدة يمنحك معاملات ذرية، فلترة RBAC دقيقة بدون تضارب مزامنة، وتكلفة استضافة وبنية تحتية أبسط بكثير.

### كيف نقيس تحسّن دقة الوكيل بشكل موضوعي؟
نبني مجموعة اختبارات معيارية (Golden Evaluation Set) من أسئلة عملائك الفعلية وإجاباتها المعتمدة، ونقيس دقة الاسترجاع (Recall@5) ونسبة الهلوسة (Faithfulness) آلياً مع كل تحديث.
`,
    en: `## Why 80% of RAG Prototypes Collapse in Week One of Production

Spinning up a weekend demo that ingests one PDF and answers three cherry-picked questions takes an hour. Operating a real **Retrieval-Augmented Generation (RAG)** agent inside a law firm, medical center, or 12,000-SKU catalog is a completely different discipline: Arabic dialect queries with typos, exact product codes, strict access roles, and policies that change weekly.

Most prototypes fail because teams split text blindly every 500 characters and rely exclusively on dense vector embeddings. Pure vector search regularly misses exact SKU codes, article numbers, proper nouns, and legal clause identifiers.

## 1. Hybrid Retrieval (BM25 + pgvector) With Reciprocal Rank Fusion

Production knowledge systems at **7lol.online** pair **PostgreSQL Full-Text Search** (exact keyword and code matching) with **pgvector semantic similarity** (Arabic & English conceptual meaning), merged cleanly using **Reciprocal Rank Fusion (RRF)**:

\`\`\`sql
-- hybrid-search.sql — PostgreSQL Full-Text + pgvector merged via RRF
WITH semantic AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY embedding <=> $1::vector) AS r
  FROM knowledge_chunks
  WHERE tenant_id = $2
  LIMIT 25
),
lexical AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY ts_rank_cd(tsv, plainto_tsquery('simple', $3)) DESC) AS r
  FROM knowledge_chunks
  WHERE tenant_id = $2 AND tsv @@ plainto_tsquery('simple', $3)
  LIMIT 25
)
SELECT c.id, c.source_title, c.content,
       COALESCE(1.0 / (60 + s.r), 0) + COALESCE(1.0 / (60 + l.r), 0) AS rrf_score
FROM knowledge_chunks c
LEFT JOIN semantic s ON c.id = s.id
LEFT JOIN lexical l ON c.id = l.id
WHERE s.id IS NOT NULL OR l.id IS NOT NULL
ORDER BY rrf_score DESC
LIMIT 6;
\`\`\`

## 2. Structure-Aware Chunking & Pre-Retrieval Permission Filtering

Blind fixed-length chunking slices pricing tables in half and separates policy rules from their exceptions. Instead, we preserve document structure:
- Split on semantic headings and prepend hierarchical breadcrumbs (\`Policy > Returns > Exceptions\`) to every chunk.
- Keep tables intact or serialize rows into self-contained natural statements.
- Enforce \`tenant_id\` and \`access_role\` filters **inside SQL before retrieval** so unauthorized chunks never enter the model's context window.

## 3. Eliminating Hallucinations Through Schemas & Abstention

A trustworthy business agent knows when to say: *"This detail is not present in our verified documentation—let me route you to a specialist."* We enforce four guardrails:

| Guardrail Layer | Failure Prevented | Production Implementation |
| --- | --- | --- |
| Citation-Grounded Output | Unsupported fabricated claims | Structured JSON requiring \`chunkIds[]\` + \`confidence\` |
| Strict Zod Tool Validation | Malformed API calls | Validate all tool args pre-execution with self-correcting errors |
| Confidence Abstention Gate | Guessing on weak retrieval | Abort generation & escalate if top RRF score falls below threshold |
| Automated Golden Eval Set | Silent prompt regressions | 60–100 real AR/EN test cases run in CI before every deploy |

## 4. Latency Telemetry, Retries, and Model Fallbacks

Upstream LLM providers inevitably experience latency spikes and \`429\` throttling. Every production agent needs:
- Separate tracking of \`retrieval_ms\`, \`tool_ms\`, and \`llm_ms\` per trace.
- Automatic model-fallback routing when primary inference exceeds strict latency budgets.
- Token-cost attribution per tenant or workflow so unit economics remain predictable at scale.

> Engineering Takeaway: 70% of RAG accuracy comes from clean document chunking, hybrid retrieval, and strict permission filtering—not chasing a new model release every week.

## Frequently Asked Questions

### Are our confidential company documents used to train public AI models?
No. We deploy over zero-data-retention enterprise APIs or private hosting with strict tenant isolation inside your own database, ensuring proprietary records are never shared or trained on.

### Why use PostgreSQL + pgvector instead of a separate vector database?
Keeping embeddings alongside relational records and RBAC tables eliminates cross-database sync bugs, guarantees atomic updates when policies change, and dramatically reduces operational complexity.

### How do you measure whether an AI agent is actually improving?
We maintain a Golden Evaluation Set of real customer queries and verified answers, automatically scoring Retrieval Recall@5, citation faithfulness, and p95 latency on every release.
`,
  },

  "rbac-and-data-isolation-for-multi-branch-systems": {
    readTimeAr: "8 دقائق قراءة",
    readTimeEn: "8 min read",
    ar: `## لماذا لا يكفي إخفاء الأزرار في الواجهة الأمامية لحماية نظامك؟

أخطر ثغرة أمنية نكتشفها عند مراجعة أنظمة المطاعم والعيادات ومكاتب المحاماة والشركات متعددة الفروع هي **الأمان السطحي في الواجهة (UI-Only Security)**: يقوم المطور بإخفاء رابط «تقارير الأرباح» عن الكاشير في القائمة الجانبية، لكن نقطة الـ API الخلفية (\`/api/reports/revenue\`) تظل مفتوحة لأي شخص يملك جلسة دخول صالحة!

أو الأسوأ: مدير فرع «المعادي» يستطيع تغيير رقم \`branchId=2\` في رابط المتصفح إلى \`branchId=1\` فيشاهد مبيعات وعملاء فرع «التجمع» بالكامل. هذا النوع من الثغرات (المعروف بـ **IDOR / Broken Object Level Authorization**) يدمّر الثقة ويعرّض بياناتك للتسريب.

## المعمارية الصحيحة: عزل ثلاثي الطبقات (Defense in Depth)

في الأنظمة الإنتاجية التي نبنيها في **حلول أونلاين**، لا نثق أبداً بالواجهة الأمامية وحدها. نطبق العزل على 3 طبقات متتالية:

1. **الطبقة الأولى — جلسات موقّعة بصلاحيات صريحة:** كل مستخدم يرتبط بدور محدد (\`owner\`, \`branch_manager\`, \`cashier\`, \`specialist\`, \`client\`) وقائمة الفروع المسموح له بالوصول إليها داخل قاعدة البيانات (وليس في الحقول القادمة من المتصفح).
2. **الطبقة الثانية — حراس الصلاحيات على مستوى كل API (Server Policy Guards):** كل Route Handler يفحص الصلاحية (\`can(actor, "reports:read", branchId)\`) قبل تنفيذ أي استعلام.
3. **الطبقة الثالثة — عزل الصفوف داخل PostgreSQL (Row-Level Security - RLS):** حتى لو نسي مطور إضافة شرط \`WHERE branch_id = ...\` في استعلام ما، يمنع محرك PostgreSQL نفسه تسريب صف واحد من فرع آخر!

\`\`\`sql
-- rls-multi-branch.sql — Enforcing branch isolation at the database engine level
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY branch_isolation_policy ON orders
  USING (
    current_setting('app.user_role', true) = 'owner'
    OR branch_id = current_setting('app.branch_id', true)::uuid
  );
\`\`\`

## مصفوفة الصلاحيات الموصى بها للأنظمة متعددة الفروع

| الصلاحية / المورد | المالك (Owner) | مدير الفرع | الكاشير / الموظف | بوابة العميل |
| --- | :---: | :---: | :---: | :---: |
| إنشاء ومتابعة طلبات الفرع | جميع الفروع | فرعه فقط | فرعه فقط | طلباته فقط |
| تعديل الأسعار أو حذف فواتير | مسموح + سجل تدقيق | غير مسموح (أو بموافقة) | غير مسموح | غير مسموح |
| تقارير صافي الأرباح والتكاليف | جميع الفروع | مبيعات فرعه بدون هامش | غير مسموح | غير مسموح |
| تصدير قاعدة بيانات العملاء | مسموح + سجل تدقيق | غير مسموح | غير مسموح | غير مسموح |
| إدارة حسابات الموظفين والأدوار | كامل | قراءة فريقه فقط | غير مسموح | غير مسموح |

## سجل التدقيق غير القابل للتعديل (Immutable Audit Log)

الصلاحيات وحدها لا تكفي بدون مساءلة. كل عملية حساسة — مثل إلغاء فاتورة بعد طباعتها، منح خصم استثنائي، تعديل رصيد مخزون، أو تحميل ملف عميل — تُسجَّل تلقائياً في جدول \`audit_logs\` يتضمن:
- معرّف الموظف (\`actor_id\`) والفرع وعنوان IP والوقت الدقيق.
- القيمة قبل التعديل (\`before_json\`) والقيمة بعد التعديل (\`after_json\`).
- منع التعديل أو الحذف على جدول التدقيق نفسه لحماية نزاهة المراجعة المالية.

\`\`\`typescript
// auth-guard.ts — Never trust branchId from request body blindly
export function assertBranchAccess(actor: SessionActor, targetBranchId: string) {
  if (actor.role === "owner") return;
  if (!actor.allowedBranchIds.includes(targetBranchId)) {
    throw new ForbiddenError("CROSS_BRANCH_ACCESS_DENIED");
  }
}
\`\`\`

> قاعدة ذهبية: عامل كل طلب قادم من المتصفح أو تطبيق الموبايل كطلب غير موثوق، وافرض عزل الفروع والبيانات داخل السيرفر وقاعدة البيانات معاً.

## الأسئلة الشائعة

### هل يؤثر تفعيل Row-Level Security في PostgreSQL على سرعة النظام؟
عند إنشاء الفهارس المركّبة الصحيحة (\`INDEX ON orders (branch_id, created_at DESC)\`)، يصبح تأثير RLS شبه معدوم (أقل من 1 مللي ثانية) مقابل حماية جذرية ضد تسرب البيانات.

### كيف تمنعون موظفاً سابقاً من الاستمرار في دخول النظام؟
نربط الجلسات بآلية إبطال فورية (Session Revocation + Token Version)؛ بمجرد تعطيل حساب الموظف من لوحة المالك تُغلق كل جلساته على الويب والموبايل خلال ثوانٍ.

### هل يمكن فصل بوابة العملاء عن لوحة الإدارة تماماً؟
نعم، نفصل بوابة العميل (مثل متابعة القضايا في مكتب محاماة أو نتائج التحاليل في عيادة) بمسارات وصلاحيات مستقلة تماماً عن لوحة الموظفين والإدارة العليا.
`,
    en: `## Why Hiding Sidebar Buttons Is Not Real Security

The single most common vulnerability we uncover when auditing multi-branch restaurant POS tools, medical clinics, and legal firm portals is **UI-only security**: developers hide the *Revenue Reports* tab from a cashier's sidebar, yet the underlying API endpoint (\`/api/reports/revenue\`) still returns full profit figures to any logged-in session.

Worse still is cross-branch leakage (**IDOR / Broken Object Level Authorization**): a manager at Branch B changes \`branchId=2\` to \`branchId=1\` in the request URL and instantly downloads Branch A's customer phone numbers and daily cash totals.

## Defense in Depth: Three-Layer Isolation Architecture

At **7lol.online**, we never rely on frontend visibility checks. Multi-branch isolation is enforced across three independent layers:

1. **Layer 1 — Signed Server Sessions With Authoritative Scope:** User roles (\`owner\`, \`branch_manager\`, \`cashier\`, \`specialist\`, \`client\`) and \`allowedBranchIds[]\` are resolved strictly server-side—never trusted from client payloads.
2. **Layer 2 — Explicit API Policy Guards:** Every route handler executes a typed permission check (\`can(actor, "reports:read", branchId)\`) before touching business services.
3. **Layer 3 — PostgreSQL Row-Level Security (RLS):** Even if a future developer forgets a \`WHERE branch_id = ...\` predicate, PostgreSQL itself blocks cross-branch rows at the engine level.

\`\`\`sql
-- rls-multi-branch.sql — Enforcing branch isolation inside PostgreSQL
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY branch_isolation_policy ON orders
  USING (
    current_setting('app.user_role', true) = 'owner'
    OR branch_id = current_setting('app.branch_id', true)::uuid
  );
\`\`\`

## Recommended Multi-Branch RBAC Matrix

| Resource / Action | Owner | Branch Manager | Cashier / Staff | Client Portal |
| --- | :---: | :---: | :---: | :---: |
| Create & manage orders/cases | All branches | Own branch only | Own branch only | Own records only |
| Edit prices or void invoices | Allowed + audited | Restricted / approval | Denied | Denied |
| Net profit & cost reports | All branches | Branch sales only | Denied | Denied |
| Bulk customer CSV export | Allowed + audited | Denied | Denied | Denied |
| Manage staff accounts & roles | Full control | View own team | Denied | Denied |

## Immutable Financial & Operational Audit Trails

Permissions prevent unauthorized actions; audit trails deter internal abuse. Every sensitive event—voiding a printed receipt, applying a manual discount, adjusting stock, or exporting records—appends an immutable entry to \`audit_logs\` capturing \`actor_id\`, \`branch_id\`, timestamp, \`before_json\`, and \`after_json\`.

\`\`\`typescript
// auth-guard.ts — Always authorize branch scope server-side
export function assertBranchAccess(actor: SessionActor, targetBranchId: string) {
  if (actor.role === "owner") return;
  if (!actor.allowedBranchIds.includes(targetBranchId)) {
    throw new ForbiddenError("CROSS_BRANCH_ACCESS_DENIED");
  }
}
\`\`\`

> Security Principle: treat every browser and mobile request as untrusted input, and enforce tenant/branch boundaries in both application guards and PostgreSQL RLS.

## Frequently Asked Questions

### Does PostgreSQL Row-Level Security slow down queries?
With proper composite indexes such as \`(branch_id, created_at DESC)\`, RLS overhead stays under 1ms while providing database-enforced protection against accidental data leaks.

### How quickly can we lock out a departing employee?
Deactivating a staff account increments their session version and revokes active tokens immediately across web dashboards and mobile apps within seconds.

### Can client portals live on the same platform safely?
Yes. Client-facing portals (such as legal case timelines or patient appointment records) run under dedicated role policies and row-level filters completely isolated from internal staff data.
`,
  },

  "automating-orders-invoices-n8n-webhooks": {
    readTimeAr: "8 دقائق قراءة",
    readTimeEn: "8 min read",
    ar: `## كيف تحوّل كل طلب أو عميل جديد إلى سلسلة تشغيل أوتوماتيكية بدون تدخل يدوي؟

أغلب الشركات الناجحة تخسر ساعات يومياً في مهام متكررة بعد استلام الطلب أو استمارة العميل: إنشاء فاتورة PDF، إرسال رسالة تأكيد على واتساب، تسجيل البيانات في Google Sheets أو الـ CRM، وتنبيه مسؤول المبيعات أو المطبخ.

أداة **n8n** المستضافة ذاتياً (Self-Hosted) مع **Webhooks الموقّعة رقمياً** تمنحك محرك أتمتة خارقاً بدون اشتراكات Zapier الباهظة التي تحاسبك على كل مهمة صغيرة. لكن الفرق بين أتمتة «تعمل يوماً وتتعطل أسبوعاً» وبين أتمتة إنتاجية يكمن في **4 تفاصيل هندسية حاسمة**.

## 1. توقيع الـ Webhooks رقمياً بـ HMAC-SHA256

لا تترك رابط Webhook مفتوحاً بدون تحقق؛ لأن أي شخص يعثر على الرابط يمكنه إرسال طلبات وهمية تصدر فواتير مزيفة. في أنظمة **7lol.online** (ومنها نموذج \`/start\` داخل هذا الموقع نفسه)، نوقّع جسم الرسالة بمفتاح سري مشترك (\`HMAC-SHA256\`) ونرسل التوقيع في ترويسة \`x-7lol-signature\`:

\`\`\`typescript
// signed-webhook.ts — Sending tamper-proof events to n8n
import crypto from "crypto";

export async function dispatchSignedWebhook(url: string, secret: string, event: unknown) {
  const body = JSON.stringify(event);
  const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-7lol-signature": \`sha256=\${signature}\`,
      "x-event-id": crypto.randomUUID(),
    },
    body,
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(\`WEBHOOK_DELIVERY_FAILED:\${response.status}\`);
  }
}
\`\`\`

وعند استقبال الطلب داخل n8n، يتحقق أول Node من تطابق التوقيع باستخدام مقارنة ثابتة الزمن قبل تنفيذ أي خطوة تالية.

## 2. فصل زمن الاستجابة + إعادة المحاولة الذكية (Retry & Dead-Letter Queue)

إذا ربطت زر «إرسال الطلب» مباشرة بـ 5 خطوات داخل n8n (توليد PDF + رفع الملف + إرسال واتساب + تحديث CRM)، فسينتظر العميل 12 ثانية أمام شاشة تحميل، وإذا تعطل API واحد سيفشل الطلب كله!

الحل الاحترافي:
- يرجع مسار Webhook في n8n رد \`202 Accepted\` فوراً خلال أقل من 50 مللي ثانية بعد حفظ الحمولة.
- تُنفذ الخطوات في الخلفية مع سياسة **Exponential Backoff** (إعادة المحاولة بعد 10 ثوانٍ، ثم دقيقة، ثم 5 دقائق).
- إذا استمر الفشل بعد 3 محاولات، تُحول العملية تلقائياً إلى **مسار إنذار (Error Workflow)** يرسل تنبيهاً فورياً على تليجرام أو واتساب الإدارة برقم الطلب وسبب الخطأ، فلا يضيع عميل واحد في صمت.

## مقارنة: n8n المستضاف ذاتياً مقابل Zapier / Make للأعمال النامية

| المعيار | Zapier / Make السحابي | n8n Self-Hosted (معمارية 7lol.online) |
| --- | --- | --- |
| التكلفة عند 50,000 عملية شهرياً | 150–400 دولار شهرياً | ثابتة على VPS (~10–20 دولار شهرياً) |
| خصوصية بيانات العملاء والفواتير | تمر عبر خوادم خارجية متعددة | تبقى 100% داخل سيرفرك الخاص |
| كود مخصص (TypeScript / Python) | محدود في الباقات العليا | كامل وحر داخل كل Workflow |
| الربط المباشر بقاعدة PostgreSQL | بطيء أو مقيّد | اتصال مباشر سريع داخل نفس الشبكة الخاصة |

## 3. أمثلة واقعية لمسارات أتمتة ترفع أرباحك فوراً

- **مسار الطلبات والفواتير:** طلب جديد ← توليد فاتورة عربية/إنجليزية PDF ← إرسالها للعميل على واتساب ← تسجيل القيد المحاسبي.
- **مسار تأهيل العملاء (Lead Routing):** ملء استمارة \`/start\` ← حفظ في قاعدة البيانات ← إشعار فوري للمبيعات بملخص العميل ← متابعة تلقائية لطيفة بعد 24 ساعة إذا لم يتم الرد.
- **مسار النشر والمحتوى:** تجهيز مقال أو ريل جديد ← رفع الصور كـ WebP عبر \`/api/admin/media\` ← نشر المقال عبر \`/api/admin/posts\` ← جدولة المنشورات على فيسبوك وإنستغرام تلقائياً.

> القاعدة الذهبية: أتمت كل خطوة تتكرر أكثر من 10 مرات أسبوعياً، بشرط وجود توقيع أمني (HMAC)، عدم تكرار (Idempotency)، ومسار تنبيه عند الأعطال.

## الأسئلة الشائعة

### هل تشغيل n8n على سيرفر خاص آمن وسهل الصيانة؟
نعم، عند نشره عبر Docker Compose خلف Caddy/Nginx بـ HTTPS مع نسخ احتياطي يومي لقاعدة بيانات المسارات وتحديثات منتظمة، يعمل باستقرار عالٍ وبتكلفة ثابتة منخفضة.

### ماذا لو أرسل النظام نفس الحدث مرتين بالخطأ؟
نستخدم معرّف الحدث الفريد (\`event_id\` أو \`order_id\`) للتحقق قبل إنشاء الفاتورة أو إرسال رسالة واتساب، بحيث لا يتلقى العميل رسالتين مكررتين أبداً.

### هل يمكن ربط n8n بالنظام المخصص الذي تبنيه حلول أونلاين؟
بالتأكيد. نصمم كل أنظمتنا ومواقعنا (مثل هذا الموقع تماماً) بنقاط Webhook موقّعة و API Keys جاهزة للربط الفوري مع n8n بدون أي تعديلات لاحقة.
`,
    en: `## Turning Every New Order or Lead Into a Zero-Touch Pipeline

Growing businesses lose hours every day to repetitive post-checkout chores: generating Arabic/English PDF invoices, sending WhatsApp confirmations, updating spreadsheets or CRMs, and pinging dispatch or sales staff.

Self-hosted **n8n** paired with **HMAC-signed webhooks** delivers enterprise-grade workflow automation at a fraction of Zapier's per-task pricing. Yet the difference between fragile workflows that break silently and rock-solid production pipelines comes down to **four engineering habits**.

## 1. Authenticate Every Webhook With HMAC-SHA256 Signatures

Never expose an unsigned webhook URL—anyone who guesses or logs it can trigger fake invoices or spam customers. In **7lol.online** architectures (including the live \`/start\` lead endpoint in this codebase), every outbound event is signed with a shared secret in the \`x-7lol-signature\` header:

\`\`\`typescript
// signed-webhook.ts — Tamper-proof event dispatch to n8n
import crypto from "crypto";

export async function dispatchSignedWebhook(url: string, secret: string, event: unknown) {
  const body = JSON.stringify(event);
  const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-7lol-signature": \`sha256=\${signature}\`,
      "x-event-id": crypto.randomUUID(),
    },
    body,
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    throw new Error(\`WEBHOOK_DELIVERY_FAILED:\${response.status}\`);
  }
}
\`\`\`

The first node inside n8n verifies the HMAC digest using constant-time comparison before touching billing or messaging nodes.

## 2. Asynchronous Ack + Exponential Retries + Error Alerts

If your checkout button waits synchronously for five downstream steps (PDF generation + cloud upload + WhatsApp send + CRM sync), buyers stare at a 12-second spinner and a single transient API hiccup fails the entire order.

Instead:
- Acknowledge incoming webhooks immediately (\`202 Accepted\` in < 50ms) once persisted.
- Configure **Exponential Backoff retries** (10s → 60s → 5m) on flaky external APIs.
- Wire every workflow to a dedicated **Error Workflow** that immediately alerts your team on Telegram or WhatsApp with the order ID and stack trace—zero silent failures.

## Comparison: Self-Hosted n8n vs. Cloud Automation Platforms

| Dimension | Zapier / Make Cloud | Self-Hosted n8n (7lol.online Stack) |
| --- | --- | --- |
| Cost at 50,000 tasks / month | \$150–\$400 / month | Flat VPS cost (~\$10–\$20 / month) |
| Customer & invoice privacy | Routed through third-party clouds | Stays 100% on your private server |
| Custom TypeScript / Python logic | Restricted to higher tiers | Unlimited native Code nodes |
| Direct PostgreSQL integration | Rate-limited external connectors | Sub-millisecond private-network SQL |

## 3. Three High-ROI Workflows to Automate First

- **Order-to-Invoice Dispatch:** New order → render bilingual PDF invoice → send via WhatsApp Cloud API → post accounting entry.
- **Instant Lead Qualification:** \`/start\` brief submitted → saved to PostgreSQL → instant sales summary alert → polite 24-hour follow-up if status remains \`new\`.
- **Content & Social Publishing:** Upload screenshots to \`/api/admin/media\` (auto-WebP) → publish bilingual guide via \`/api/admin/posts\` → schedule social posts automatically.

> Automation Rule: automate every workflow repeated more than 10 times a week—always backed by HMAC signatures, idempotent event IDs, and active error alerting.

## Frequently Asked Questions

### Is self-hosted n8n reliable and secure for production workloads?
Yes. Deployed with Docker Compose behind HTTPS (Caddy/Nginx) with automated daily PostgreSQL backups and scoped credentials, self-hosted n8n runs reliably for pennies per day.

### How do you stop duplicate WhatsApp messages if a webhook retries?
Every workflow checks the unique \`event_id\` or \`order_id\` against a deduplication table before emitting customer messages or invoices, ensuring strictly-once delivery.

### Can n8n connect directly to custom systems built by 7lol.online?
Yes. Every custom platform we engineer ships with signed outbound webhooks and scoped API keys designed from day one for clean n8n integration.
`,
  },
};
