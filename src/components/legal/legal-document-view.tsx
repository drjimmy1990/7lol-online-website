import Link from "next/link";
import type { LocaleCode } from "@/lib/i18n/types";
import { CONTACT_EMAIL, localeHref } from "@/lib/seo/config";

export function LegalDocumentView({
  locale,
  kind,
}: {
  locale: LocaleCode;
  kind: "privacy" | "terms";
}) {
  const isAr = locale === "ar";
  const dir = isAr ? "rtl" : "ltr";

  const content =
    kind === "privacy"
      ? isAr
        ? {
            kicker: "الخصوصية وحماية البيانات",
            title: "سياسة الخصوصية — حلول أونلاين (7lol.online)",
            updated: "آخر تحديث: ديسمبر 2026",
            sections: [
              {
                h: "1. البيانات التي نجمعها",
                p: "نجمع البيانات التي تُدخلها بنفسك عبر نموذج تحديد نطاق المشروع (/start)، مثل الاسم، رقم الهاتف أو البريد الإلكتروني، مجال العمل، والوصف المختصر لمشروعك. وعبر نافذة «اسألني» في الموقع نحفظ سؤالك أو رسائلك، واسمك، ورقمك على واتساب، وبريدك الإلكتروني إن أضفته، في قاعدة بيانات الموقع، لتصل إلى محمد جمال فيرد عليك بنفسه. والرسائل الصوتية التي تتركها عبر «كلّمنا» تُحفظ على خادم الموقع، ولا يستمع إليها إلا محمد جمال. وإذا تحدثت مع المساعد الصوتي في «كلّمنا»، يمر الحديث عبر مزوّد ذكاء اصطناعي (ElevenLabs) ليرد عليك؛ لا يُحفظ صوت المكالمة لديه، ويُحذف نصها لديه بعد 30 يوماً، ونحتفظ نحن بملخصها ونصها لنتابع طلبك. وإذا كلّمت محمد جمال مباشرة من «كلّمنا»، يمر الصوت بين متصفحك ومتصفحه، وقد يمر عبر خادم ترحيل (Cloudflare) لتصل المكالمة، ولا تُسجَّل. لا نبيع بياناتك لأي طرف ثالث ولا نستخدم أدوات تتبع إعلانية متطفلة.",
              },
              {
                h: "2. إحصاءات الزيارات",
                p: "نستخدم Google Analytics لنعرف عدد الزوار، ومن أين جاؤوا، والصفحات التي فتحوها، وهل تواصلوا معنا. تضع هذه الخدمة ملفات تعريف ارتباط (Cookies) في متصفحك، ويصل إلى Google نوع جهازك ومتصفحك وموقعك التقريبي. لا نرسل إليها اسمك ولا رقمك ولا بريدك ولا ما تكتبه لنا، وخصائص الإعلانات فيها متوقفة عندنا.",
              },
              {
                h: "3. كيف نستخدم بياناتك",
                p: "تُستخدم بياناتك حصرياً للتواصل معك بخصوص طلبك التقني، إعداد عرض فني وتقدير مبدئي، أو الرد على استفساراتك الهندسية. يمكن حفظ الطلبات داخل قاعدة بيانات الاستوديو المحمية لمتابعة حالة المشروع.",
              },
              {
                h: "4. أمان البيانات والاحتفاظ بها",
                p: "تُحمى جميع الاتصالات بتشفير HTTPS وتقتصر صلاحية الاطلاع على طلبات المشاريع على فريق هندسة حلول أونلاين المصرح له فقط. يمكنك في أي وقت طلب نسخة من بياناتك أو حذفها نهائياً عبر مراسلتنا.",
              },
              {
                h: "5. التواصل بخصوص الخصوصية",
                p: `لأي طلب حذف أو تعديل بيانات، تواصل معنا مباشرة على البريد الإلكتروني ${CONTACT_EMAIL}.`,
              },
            ],
          }
        : {
            kicker: "PRIVACY & DATA PROTECTION",
            title: "Privacy Policy — 7lol.online",
            updated: "Last updated: December 2026",
            sections: [
              {
                h: "1. Information We Collect",
                p: "We collect the details you submit yourself through the project scoping form (/start), including your name, phone number or email address, project category, and notes. Through the «Ask me» chat on the site, we also keep your question or messages, your name, your WhatsApp number, and your email if you add one, in the site's database, so Mohamed Gamal can reply to you himself. Voice messages you leave through «كلّمنا» (Call us) are stored on the site's server, and only Mohamed Gamal listens to them. If you talk to the voice assistant in «كلّمنا», the conversation passes through an AI provider (ElevenLabs) so it can answer you; the provider doesn't keep the call's audio and deletes its text after 30 days, and we keep the summary and text to follow up on your request. If you call Mohamed Gamal directly from «كلّمنا», the audio goes between your browser and his, and may pass through a relay server (Cloudflare) so the call connects; it isn't recorded. We never sell client information or run intrusive cross-site ad trackers.",
              },
              {
                h: "2. Visit Statistics",
                p: "We use Google Analytics to learn how many people visit, where they came from, which pages they opened, and whether they got in touch. It places cookies in your browser, and Google receives your device type, browser and approximate location. We never send it your name, number, email or anything you write to us, and its advertising features are switched off here.",
              },
              {
                h: "3. How We Use Information",
                p: "Submitted project briefs are used strictly to review your technical requirements, prepare an architecture roadmap or proposal, and communicate with you directly about your requested build.",
              },
              {
                h: "4. Security & Data Retention",
                p: "All submissions are transmitted over HTTPS and stored inside access-controlled studio storage restricted to authorized 7lol.online engineers. You may request export or permanent deletion of your submitted inquiry at any time.",
              },
              {
                h: "5. Privacy Requests",
                p: `For any privacy or data deletion request, email ${CONTACT_EMAIL} directly.`,
              },
            ],
          }
      : isAr
        ? {
            kicker: "الشروط والأحكام",
            title: "شروط استخدام الموقع والخدمات — حلول أونلاين",
            updated: "آخر تحديث: نوفمبر 2026",
            sections: [
              {
                h: "1. نطاق المعلومات والشروحات",
                p: "جميع الشروحات الهندسية والأكواد التوضيحية المنشورة في صفحة الشروحات (/lab) مقدمة لأغراض تعليمية ومعمارية مجانية. يُنصح دائماً بمراجعة متطلبات الأمان والتشغيل الخاصة بنظامك قبل النسخ المباشر للإنتاج.",
              },
              {
                h: "2. اتفاقيات التطوير المخصص وملكية الكود",
                p: "تخضع مشاريع تطوير المواقع، تطبيقات الموبايل، أنظمة الإدارة، وبوتات الذكاء الاصطناعي لعقد نطاق وتسليم مستقل يحدد المراحل والتكلفة والجدول الزمني. بعد سداد مستحقات المشروع، تنتقل ملكية الكود المخصص وقاعدة البيانات بالكامل للعميل.",
              },
              {
                h: "3. النماذج التفاعلية وأمثلة الأنظمة",
                p: "الواجهات التفاعلية المعروضة على الموقع تمثل قدرات الاستوديو الهندسية بأمثلة توضيحية مجهولة الهوية (White-Label) حفاظاً على سرية بيانات عملائنا.",
              },
              {
                h: "4. التواصل",
                p: `للاستفسار حول الشروط أو العقود التقنية، راسلنا على ${CONTACT_EMAIL}.`,
              },
            ],
          }
        : {
            kicker: "TERMS OF SERVICE",
            title: "Terms of Service — 7lol.online",
            updated: "Last updated: November 2026",
            sections: [
              {
                h: "1. Technical Guides & Code Examples",
                p: "All tutorials, architecture blueprints, and code snippets published under /lab are provided for educational and architectural reference. Always review security, compliance, and load requirements for your own production environment.",
              },
              {
                h: "2. Custom Engineering Engagements & IP Ownership",
                p: "All client builds (websites, mobile apps, business systems, and AI bots) are governed by a written scope and milestone agreement. Upon final milestone completion, full ownership of custom source code and database assets transfers to the client.",
              },
              {
                h: "3. White-Label Interactive Showcases",
                p: "Interactive sandboxes and solution case studies showcased on 7lol.online use anonymized white-label data to protect the confidentiality of client businesses.",
              },
              {
                h: "4. Contact",
                p: `For questions regarding these terms or project contracts, contact ${CONTACT_EMAIL}.`,
              },
            ],
          };

  return (
    <section dir={dir} className="w-full bg-background py-14 text-foreground sm:py-20">
      <div className="mx-auto max-w-3xl space-y-8 px-6">
        <header className="space-y-2.5 border-b border-border pb-6">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {content.kicker}
          </p>
          <h1 className="font-title text-3xl text-foreground sm:text-4xl">
            {content.title}
          </h1>
          <p className="font-mono text-xs text-muted-foreground">{content.updated}</p>
        </header>

        <div className="space-y-6">
          {content.sections.map((sec) => (
            <div key={sec.h} className="space-y-2 rounded-xl border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-foreground">{sec.h}</h2>
              <p className="text-sm leading-7 text-muted-foreground">{sec.p}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <a
            href={localeHref("/", locale)}
            className="inline-flex h-10 items-center rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground hover:bg-accent"
          >
            {isAr ? "العودة للرئيسية" : "Back to Home"}
          </a>
          <Link
            href={localeHref("/start", locale)}
            className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            {isAr ? "ابدأ مشروعك" : "Scope a Project"}
          </Link>
        </div>
      </div>
    </section>
  );
}
