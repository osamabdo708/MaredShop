// MaredShop's own terms and privacy policy (the marketplace, not a store).
// Each store keeps its own returns / privacy / terms on its store pages.

export type MarketPolicyKey = "terms" | "privacy";

export type PolicySection = { heading: string; paragraphs?: string[]; list?: string[] };

export type MarketPolicy = {
  title: string;
  intro: string;
  sections: PolicySection[];
};

export const MARKET_POLICY_UPDATED = "2026-11-30";

const ar: Record<MarketPolicyKey, MarketPolicy> = {
  terms: {
    title: "الشروط والأحكام",
    intro:
      "توضح هذه الشروط طريقة استخدام ماردشوب والعلاقة بينك وبين ماردشوب والمتاجر المعروضة فيه. باستخدامك للموقع فإنك توافق عليها.",
    sections: [
      {
        heading: "ما هو ماردشوب",
        paragraphs: [
          "ماردشوب سوق إلكتروني يجمع عدداً من المتاجر المستقلة المسجلة على منصة مارد في مكان واحد، ويتيح لك تصفح منتجاتها وإضافتها إلى سلة واحدة.",
          "ماردشوب ليس البائع. كل منتج يُباع من المتجر الظاهر اسمه وشعاره على صفحة المنتج، وهذا المتجر هو المسؤول عن المنتج وسعره ووصفه وتوفره وتوصيله.",
        ],
      },
      {
        heading: "الطلبات",
        list: [
          "يمكن أن تحتوي سلتك على منتجات من عدة متاجر، لكن كل متجر يُرسل له طلب منفصل وتُتم طلبه وحده.",
          "عند إتمام الطلب يصل اسمك ورقم هاتفك وعنوانك وتفاصيل الطلب إلى المتجر المعني ليتواصل معك ويجهّز الطلب.",
          "قد يطلب المتجر تأكيد رقم هاتفك برمز يصلك عبر واتساب قبل قبول الطلب.",
          "يحق للمتجر قبول الطلب أو رفضه أو التواصل معك لتعديله، مثلاً إذا نفدت الكمية أو كان هناك خطأ واضح في السعر.",
          "يصلك رقم الطلب بعد إرساله. أي متابعة للطلب تكون مع المتجر مباشرة.",
        ],
      },
      {
        heading: "الأسعار والعروض",
        list: [
          "الأسعار بالشيكل (₪) ويحددها كل متجر، وقد تتغير دون إشعار مسبق قبل إتمام الطلب.",
          "العروض والخصومات والباقات والهدايا خاصة بكل متجر، وتُطبَّق على منتجات ذلك المتجر فقط حسب شروط العرض ومدته.",
          "يظهر في السلة ما وفّرته من العروض والخصومات، والسعر النهائي هو المعروض عند إتمام الطلب.",
          "رسوم التوصيل وحدّ التوصيل المجاني يحددهما كل متجر وتظهر عند إتمام الطلب.",
        ],
      },
      {
        heading: "الدفع",
        list: [
          "طرق الدفع المتاحة يحددها كل متجر، وتشمل غالباً الدفع عند الاستلام.",
          "إذا فعّل المتجر الدفع الإلكتروني، يتم الدفع عبر مزوّد دفع خارجي آمن، ولا يحتفظ ماردشوب ببيانات بطاقتك.",
        ],
      },
      {
        heading: "التوصيل والاستبدال والاسترجاع",
        paragraphs: [
          "التوصيل ومدته، والاستبدال والاسترجاع، تخضع لسياسات كل متجر المنشورة على صفحة المتجر. ننصحك بقراءتها قبل الطلب، وللاستفسار تواصل مع المتجر عبر واتساب أو تيليجرام من صفحته.",
        ],
      },
      {
        heading: "استخدام الموقع",
        list: [
          "تلتزم باستخدام الموقع لأغراض مشروعة وبإدخال بيانات صحيحة عند الطلب.",
          "يُمنع إرسال طلبات وهمية أو إساءة استخدام العروض أو محاولة الإضرار بالموقع أو بالمتاجر.",
          "الشعارات والصور والمحتوى ملك لأصحابها من المتاجر أو لماردشوب، ولا يجوز نسخها لأغراض تجارية دون إذن.",
        ],
      },
      {
        heading: "المسؤولية",
        paragraphs: [
          "نعمل على أن يكون الموقع متاحاً ودقيقاً، لكن المعلومات عن المنتجات يقدمها كل متجر، ولا يتحمل ماردشوب مسؤولية أي خلاف بينك وبين المتجر بخصوص المنتج أو الطلب. ومع ذلك يسعدنا مساعدتك في التواصل مع المتجر.",
          "يمكننا إخفاء أي متجر أو منتج من ماردشوب في أي وقت.",
        ],
      },
      {
        heading: "تعديل الشروط",
        paragraphs: [
          "قد نحدّث هذه الشروط من وقت لآخر، ويظهر تاريخ آخر تحديث أعلى الصفحة. استمرارك في استخدام الموقع بعد التحديث يعني موافقتك عليه.",
        ],
      },
    ],
  },
  privacy: {
    title: "سياسة الخصوصية",
    intro:
      "نحترم خصوصيتك. توضح هذه السياسة ما البيانات التي نتعامل معها في ماردشوب، ولماذا، ومع من تُشارك.",
    sections: [
      {
        heading: "البيانات التي تُجمع",
        list: [
          "بيانات الطلب: الاسم، ورقم الهاتف، والعنوان، والملاحظات، والمنتجات المطلوبة، وطريقة التوصيل والدفع.",
          "رقم الهاتف لإرسال رمز التحقق عبر واتساب، إن طلبه المتجر.",
          "لا نطلب إنشاء حساب ولا كلمة مرور.",
        ],
      },
      {
        heading: "كيف تُستخدم",
        list: [
          "لإيصال طلبك إلى المتجر الذي اخترته ليتواصل معك ويجهّزه ويوصله.",
          "للتحقق من رقم هاتفك ومنع الطلبات الوهمية.",
          "لتحسين الموقع وحمايته.",
          "لا نبيع بياناتك ولا نستخدمها لرسائل تسويقية من ماردشوب.",
        ],
      },
      {
        heading: "مع من تُشارك",
        list: [
          "المتجر الذي طلبت منه فقط: يحصل كل متجر على بيانات طلبه هو، ولا يرى طلباتك من المتاجر الأخرى.",
          "منصة مارد التي تعمل عليها المتاجر وتُحفظ فيها الطلبات.",
          "مزوّد الدفع الإلكتروني عند الدفع بالبطاقة، وهو من يعالج بيانات البطاقة مباشرة.",
          "واتساب لإرسال رمز التحقق.",
          "الجهات الرسمية إذا طلب القانون ذلك.",
        ],
      },
      {
        heading: "ما يُحفظ على جهازك",
        list: [
          "محتوى سلتك، لتبقى عند عودتك للموقع.",
          "اسمك ورقم هاتفك وعنوانك من آخر طلب، لتعبئة نموذج الطلب تلقائياً في المرة القادمة.",
          "رمز التحقق المؤقت لرقم هاتفك لمدة قصيرة (نحو 30 دقيقة) خلال الجلسة.",
          "ملف تعريف (كوكي) للغة التي اخترتها.",
          "يمكنك حذف هذه البيانات في أي وقت بمسح بيانات الموقع من متصفحك، أو بإفراغ السلة.",
        ],
      },
      {
        heading: "حماية البيانات",
        paragraphs: [
          "يعمل الموقع عبر اتصال مشفّر (HTTPS)، ولا نحفظ بيانات البطاقات. ومع ذلك لا يوجد نظام على الإنترنت آمن بالكامل، لذا ننصح بعدم مشاركة معلومات حساسة غير لازمة في ملاحظات الطلب.",
        ],
      },
      {
        heading: "حقوقك",
        list: [
          "يمكنك طلب الاطلاع على بيانات طلباتك أو تصحيحها أو حذفها بالتواصل مع المتجر الذي طلبت منه.",
          "لكل متجر سياسة خصوصية خاصة به منشورة على صفحته، وتُطبّق على تعاملك معه.",
        ],
      },
      {
        heading: "تحديث السياسة",
        paragraphs: [
          "قد نحدّث هذه السياسة من وقت لآخر، ويظهر تاريخ آخر تحديث أعلى الصفحة.",
        ],
      },
    ],
  },
};

const en: Record<MarketPolicyKey, MarketPolicy> = {
  terms: {
    title: "Terms & Conditions",
    intro:
      "These terms explain how MaredShop works and the relationship between you, MaredShop and the stores listed on it. By using the site you agree to them.",
    sections: [
      {
        heading: "What MaredShop is",
        paragraphs: [
          "MaredShop is an online marketplace that brings together independent stores registered on the Mared platform, so you can browse their products and add them to one cart.",
          "MaredShop is not the seller. Each product is sold by the store whose name and logo appear on the product page, and that store is responsible for the product, its price, description, availability and delivery.",
        ],
      },
      {
        heading: "Orders",
        list: [
          "Your cart can hold products from several stores, but each store gets its own separate order, checked out on its own.",
          "When you place an order, your name, phone number, address and the order details are sent to that store so it can contact you and prepare the order.",
          "A store may ask you to confirm your phone number with a code sent over WhatsApp before accepting the order.",
          "The store may accept or decline an order, or contact you to change it — for example if an item is out of stock or a price is clearly wrong.",
          "You receive an order number after sending the order. Follow-up on the order is with the store directly.",
        ],
      },
      {
        heading: "Prices and offers",
        list: [
          "Prices are in Israeli shekels (₪), set by each store, and may change without notice before you place the order.",
          "Offers, discounts, bundles and gifts belong to each store and apply to that store's products only, under the offer's terms and dates.",
          "The cart shows what you saved with offers and discounts; the final price is the one shown at checkout.",
          "Delivery fees and any free-delivery threshold are set by each store and shown at checkout.",
        ],
      },
      {
        heading: "Payment",
        list: [
          "Each store chooses its payment methods; cash on delivery is usually available.",
          "If a store offers card payment, it goes through a secure external payment provider. MaredShop does not store your card details.",
        ],
      },
      {
        heading: "Delivery, exchanges and returns",
        paragraphs: [
          "Delivery times, exchanges and returns follow each store's own policies, published on the store's page. Please read them before ordering, and contact the store on WhatsApp or Telegram from its page with any question.",
        ],
      },
      {
        heading: "Using the site",
        list: [
          "Use the site for lawful purposes and enter correct details when ordering.",
          "Fake orders, abusing offers, or trying to harm the site or the stores are not allowed.",
          "Logos, images and content belong to the stores or to MaredShop and may not be copied for commercial use without permission.",
        ],
      },
      {
        heading: "Responsibility",
        paragraphs: [
          "We work to keep the site available and accurate, but product information comes from each store, and MaredShop is not responsible for disputes between you and a store about a product or order. We're still happy to help you reach the store.",
          "We may hide any store or product from MaredShop at any time.",
        ],
      },
      {
        heading: "Changes to these terms",
        paragraphs: [
          "We may update these terms from time to time; the last-updated date is shown at the top of the page. Using the site after an update means you accept it.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    intro:
      "We respect your privacy. This policy explains what data MaredShop handles, why, and who it is shared with.",
    sections: [
      {
        heading: "Data we collect",
        list: [
          "Order details: name, phone number, address, notes, the products ordered, and the delivery and payment method.",
          "Your phone number to send a WhatsApp verification code, if the store requires one.",
          "We don't ask you to create an account or a password.",
        ],
      },
      {
        heading: "How it is used",
        list: [
          "To deliver your order to the store you chose, so it can contact you, prepare and deliver it.",
          "To verify your phone number and prevent fake orders.",
          "To improve and protect the site.",
          "We don't sell your data or use it for MaredShop marketing messages.",
        ],
      },
      {
        heading: "Who it is shared with",
        list: [
          "Only the store you ordered from: each store gets its own orders and can't see your orders from other stores.",
          "The Mared platform that the stores run on, where orders are stored.",
          "The online payment provider when you pay by card; it processes the card details directly.",
          "WhatsApp, to send the verification code.",
          "Authorities, when the law requires it.",
        ],
      },
      {
        heading: "What is saved on your device",
        list: [
          "Your cart, so it is still there when you come back.",
          "Your name, phone and address from your last order, to fill in the checkout form next time.",
          "A temporary phone-verification token for a short time (about 30 minutes) during your visit.",
          "A cookie with the language you chose.",
          "You can remove this at any time by clearing the site's data in your browser, or by emptying the cart.",
        ],
      },
      {
        heading: "Keeping data safe",
        paragraphs: [
          "The site uses an encrypted connection (HTTPS) and does not store card details. No system on the internet is completely secure, so please don't put unnecessary sensitive information in order notes.",
        ],
      },
      {
        heading: "Your rights",
        list: [
          "To see, correct or delete the details of your orders, contact the store you ordered from.",
          "Each store has its own privacy policy on its page, which applies to your dealings with it.",
        ],
      },
      {
        heading: "Changes to this policy",
        paragraphs: ["We may update this policy from time to time; the last-updated date is shown at the top of the page."],
      },
    ],
  },
};

const he: Record<MarketPolicyKey, MarketPolicy> = {
  terms: {
    title: "תנאי שימוש",
    intro:
      "התנאים האלה מסבירים איך מארדשופ פועל ומה היחסים בינך, מארדשופ והחנויות המוצגות בו. השימוש באתר מהווה הסכמה להם.",
    sections: [
      {
        heading: "מה זה מארדשופ",
        paragraphs: [
          "מארדשופ הוא שוק מקוון שמאגד חנויות עצמאיות הרשומות בפלטפורמת מארד, כך שאפשר לעיין במוצרים שלהן ולהוסיף אותם לסל אחד.",
          "מארדשופ אינו המוכר. כל מוצר נמכר על ידי החנות שהשם והלוגו שלה מופיעים בעמוד המוצר, והיא האחראית למוצר, למחיר, לתיאור, לזמינות ולמשלוח.",
        ],
      },
      {
        heading: "הזמנות",
        list: [
          "הסל יכול לכלול מוצרים מכמה חנויות, אבל כל חנות מקבלת הזמנה נפרדת שמושלמת בנפרד.",
          "בעת ההזמנה, השם, מספר הטלפון, הכתובת ופרטי ההזמנה נשלחים לחנות הרלוונטית כדי שתיצור קשר ותכין את ההזמנה.",
          "חנות עשויה לבקש אימות של מספר הטלפון באמצעות קוד שנשלח בוואטסאפ לפני אישור ההזמנה.",
          "החנות רשאית לאשר או לדחות הזמנה, או ליצור קשר כדי לשנות אותה — למשל אם פריט אזל או שיש טעות ברורה במחיר.",
          "לאחר השליחה מתקבל מספר הזמנה. המעקב אחר ההזמנה הוא מול החנות ישירות.",
        ],
      },
      {
        heading: "מחירים ומבצעים",
        list: [
          "המחירים בשקלים (₪), נקבעים על ידי כל חנות ועשויים להשתנות ללא הודעה מוקדמת לפני ביצוע ההזמנה.",
          "מבצעים, הנחות, חבילות ומתנות שייכים לכל חנות וחלים רק על מוצרי אותה חנות, לפי תנאי המבצע ומועדיו.",
          "הסל מציג כמה חסכתם במבצעים ובהנחות; המחיר הסופי הוא זה שמוצג בעת השלמת ההזמנה.",
          "דמי המשלוח וסף המשלוח החינם נקבעים על ידי כל חנות ומוצגים בעת השלמת ההזמנה.",
        ],
      },
      {
        heading: "תשלום",
        list: [
          "כל חנות קובעת את אמצעי התשלום שלה; בדרך כלל אפשר לשלם במזומן בעת המסירה.",
          "אם חנות מציעה תשלום בכרטיס אשראי, הוא מתבצע דרך ספק תשלומים חיצוני ומאובטח. מארדשופ אינו שומר את פרטי הכרטיס.",
        ],
      },
      {
        heading: "משלוח, החלפות והחזרות",
        paragraphs: [
          "זמני משלוח, החלפות והחזרות כפופים למדיניות של כל חנות, המפורסמת בעמוד החנות. מומלץ לקרוא אותה לפני ההזמנה, ולכל שאלה לפנות לחנות בוואטסאפ או בטלגרם מהעמוד שלה.",
        ],
      },
      {
        heading: "שימוש באתר",
        list: [
          "יש להשתמש באתר למטרות חוקיות בלבד ולמסור פרטים נכונים בעת ההזמנה.",
          "אסור לבצע הזמנות פיקטיביות, לנצל לרעה מבצעים או לנסות לפגוע באתר או בחנויות.",
          "הלוגואים, התמונות והתוכן שייכים לחנויות או ל-מארדשופ, ואין להעתיק אותם לשימוש מסחרי ללא רשות.",
        ],
      },
      {
        heading: "אחריות",
        paragraphs: [
          "אנחנו פועלים כדי שהאתר יהיה זמין ומדויק, אבל המידע על המוצרים מגיע מכל חנות, ו-מארדשופ אינו אחראי למחלוקות בינך לבין חנות בנוגע למוצר או להזמנה. עם זאת, נשמח לעזור לך ליצור קשר עם החנות.",
          "אנחנו רשאים להסתיר כל חנות או מוצר מ-מארדשופ בכל עת.",
        ],
      },
      {
        heading: "שינויים בתנאים",
        paragraphs: [
          "ייתכן שנעדכן את התנאים מעת לעת; תאריך העדכון האחרון מוצג בראש העמוד. המשך השימוש באתר לאחר העדכון מהווה הסכמה לו.",
        ],
      },
    ],
  },
  privacy: {
    title: "מדיניות פרטיות",
    intro: "אנחנו מכבדים את הפרטיות שלך. המדיניות הזו מסבירה איזה מידע מארדשופ מטפל בו, למה, ועם מי הוא משותף.",
    sections: [
      {
        heading: "המידע שנאסף",
        list: [
          "פרטי הזמנה: שם, מספר טלפון, כתובת, הערות, המוצרים שהוזמנו ושיטת המשלוח והתשלום.",
          "מספר הטלפון לשליחת קוד אימות בוואטסאפ, אם החנות דורשת זאת.",
          "אנחנו לא מבקשים לפתוח חשבון או ליצור סיסמה.",
        ],
      },
      {
        heading: "איך משתמשים בו",
        list: [
          "כדי להעביר את ההזמנה לחנות שבחרת, שתיצור איתך קשר, תכין ותשלח אותה.",
          "כדי לאמת את מספר הטלפון ולמנוע הזמנות פיקטיביות.",
          "כדי לשפר את האתר ולהגן עליו.",
          "אנחנו לא מוכרים את המידע שלך ולא משתמשים בו להודעות שיווקיות של מארדשופ.",
        ],
      },
      {
        heading: "עם מי הוא משותף",
        list: [
          "רק החנות שהזמנת ממנה: כל חנות מקבלת את ההזמנות שלה בלבד ואינה רואה הזמנות שלך מחנויות אחרות.",
          "פלטפורמת מארד שעליה פועלות החנויות ושבה נשמרות ההזמנות.",
          "ספק התשלומים המקוון בתשלום בכרטיס, שמעבד את פרטי הכרטיס ישירות.",
          "וואטסאפ, לשליחת קוד האימות.",
          "רשויות, כאשר החוק מחייב זאת.",
        ],
      },
      {
        heading: "מה נשמר במכשיר שלך",
        list: [
          "הסל שלך, כדי שיישאר כשתחזור לאתר.",
          "השם, הטלפון והכתובת מההזמנה האחרונה, למילוי אוטומטי של טופס ההזמנה בפעם הבאה.",
          "אסימון אימות טלפון זמני לזמן קצר (כ-30 דקות) במהלך הביקור.",
          "עוגייה (Cookie) עם השפה שבחרת.",
          "אפשר למחוק את כל אלה בכל עת על ידי ניקוי נתוני האתר בדפדפן או ריקון הסל.",
        ],
      },
      {
        heading: "שמירה על המידע",
        paragraphs: [
          "האתר פועל בחיבור מוצפן (HTTPS) ואינו שומר פרטי כרטיסי אשראי. אין מערכת באינטרנט שמאובטחת לחלוטין, ולכן מומלץ לא לכתוב בהערות ההזמנה מידע רגיש שאינו נחוץ.",
        ],
      },
      {
        heading: "הזכויות שלך",
        list: [
          "כדי לעיין בפרטי ההזמנות שלך, לתקן או למחוק אותם, יש לפנות לחנות שהזמנת ממנה.",
          "לכל חנות יש מדיניות פרטיות משלה בעמוד שלה, החלה על ההתקשרות איתה.",
        ],
      },
      {
        heading: "שינויים במדיניות",
        paragraphs: ["ייתכן שנעדכן את המדיניות מעת לעת; תאריך העדכון האחרון מוצג בראש העמוד."],
      },
    ],
  },
};

export function getMarketPolicy(key: MarketPolicyKey, locale: string): MarketPolicy {
  return (locale === "en" ? en : locale === "he" ? he : ar)[key];
}
