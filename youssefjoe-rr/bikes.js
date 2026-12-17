/*
  قائمة البايكات — YJ
  ---------------------------------
  - price: السعر بالألف جنيه
  - needs: (اختياري) "اللي محتاجه" لو البايك محتاج مصاريف · false لو مكتوب صريح إنه مش محتاج
  - status: "available" متاح  |  "reserved" محجوز  |  "sold" اتباع
  - الصور: ارفع صور البايك في فولدر images/bikes باسم الكود
      مثال بايك كود 52  →  52-1.jpg , 52-2.jpg , 52-3.jpg ...
    الموقع هيعرضهم لوحده، ولو مفيش صور هيظهر شكل افتراضي.
*/
const BIKES = [
  { code: 4, brand: "Kawasaki", model: "Z1000", year: 2015, type: "naked", cc: 1000, km: "8,000", location: "بنها", license: "إفراج جديد — لم يرخص", price: 585, status: "available",
    features: ["استيراد أمريكا", "فابريكا بدون أي دهانات", "سيستم شكمان Akrapovic كامل", "سكرينة ورفرف كاربون", "مرايات Bar-end", "سلايدرات + Engine Guard", "غطاء موتور وغطاء زيت", "ليد خلفي"] },

  { code: 5, brand: "Honda", model: "CBR 1000RR", year: 2012, type: "sport", cc: 1000, km: "36,000", location: "—", license: "رخصة سنة — أول ترخيص من الإفراج", price: 460, status: "available",
    features: ["الموتور ما اتحلش مسمار", "كل الصيانات معمولة — Fully loaded", "Full exhaust system", "إسكرينة Power Bronze", "شبكة حماية رادياتير Beowulf", "طقم كاوتش إنتاج جديد", "سلايدرات T-REX أمامي وخلفي", "حامل نمرة Yoshimura + النمرة الأمريكي الأصلي", "مساعد خلفي Öhlins", "بامب خلفي Pyramid"] },

  { code: 7, brand: "Honda", model: "CBR 600RR", year: 2012, type: "sport", cc: 600, km: "26,000", location: "الشرقية", license: "سارية حتى 2028 — مرور مدينة نصر", price: 295, status: "available",
    features: ["الموتور ما اتحلش — اتفتح وش الزيت للصيانة فقط", "الفيبر متغير وفيه كسور (موضح بشفافية)", "المعاينة والفحص بأي فني"] },

  { code: 8, brand: "Honda", model: "Hornet 600 Injection", year: 2007, type: "naked", cc: 600, km: "68,000", location: "الشرقية", license: "رخصة 3 سنين — مرور طوخ", price: 205, status: "available",
    features: ["الموتور ما اتحلش مسمار (وش الزيت فقط)", "الفردة الخلفي 80%", "محتاج فردة أمامي فقط"] },

  { code: 9, brand: "Honda", model: "CBR 600RR ABS", year: 2012, type: "sport", cc: 600, km: "49,000", location: "—", license: "الرخصة منتهية", price: 290, status: "available",
    features: ["فرامل ABS + فايبر ABS", "مغير زيت وفلتر من 100 كم", "صيانة كاملة معمولة", "الموتور ما اتحلش مسمار", "محتاج أولسية مساعد"] },

  { code: 11, brand: "Honda", model: "CBR 1000RR", year: 2013, type: "sport", cc: 1000, km: "29,000", location: "—", license: "—", price: 510, status: "available",
    features: ["فابريكا بالكامل", "حالل وشين صيانة فقط — الموتور ما اتحلش", "مش محتاجة جنيه مصروف"] },

  { code: 12, brand: "Honda", model: "CB650R", year: 2023, type: "naked", cc: 650, km: "24,000", location: "بورسعيد", license: "—", price: 395, status: "available",
    features: ["عداد TFT ديجيتال", "ABS + Traction Control", "Quick Shifter", "Full System Akrapovic", "Camera System", "دواسات Arashi", "Engine Guard كامل + سلايدرات", "مقابض وفرامل أوريجنال"] },

  { code: 24, brand: "Honda", model: "Steed 400", year: 1995, type: "cruiser", cc: 400, km: "—", location: "سوهاج", license: "منتهية — مرور الجيزة", price: 53, status: "available",
    features: ["محتاج عمرة", "لقطة للي فاهم وعايز يعملها على نضافة"] },

  { code: 26, brand: "Suzuki", model: "Burgman 650", year: 2006, type: "scooter", cc: 650, km: "—", location: "السويس", license: "هتتجدد سنة للمشتري", price: 150, status: "available", inspected: "20/11/2026", report: "images/reports/26.jpg",
    needs: "طقم أويل سيل مساعد + مستر واسطوانة خلفي + تيل خلفي + خرطوم زيت + جوانات + فيبر + غيار زيت وفلتر",
    features: ["السعر فيه تفاوض بسيط", "مكشوف عليه — تقرير فحص بتاريخ 20/11/2026", "الموتور ما اتحلش", "فردة قدام جديدة", "سيستم شكمان تعديل", "مرايات ضم",
      "محتاج طقم أويل سيل مساعد", "محتاج مستر خلفي + اسطوانة (ديسك) خلفي + تيل خلفي", "محتاج خرطوم مغذي زيت + بعض الجوانات",
      "بعض الكسور في الفيبر + محتاج فيبرة الفانوس الخلفي", "الضم محتاج صيانة", "محتاج غيار زيت + فلتر"] },

  { code: 28, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "53,700", location: "المنصورة", license: "3 سنين إلا 3 شهور", price: 200, status: "available",
    features: ["السعر فيه تفاوض", "الموتور ما اتحلش", "رش بسيط في التنك متعمول كويس"] },

  { code: 29, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "—", location: "الفيوم", license: "3 سنين — مرور المنوفية", price: 195, status: "available",
    features: ["الموتور ما اتحلش خالص", "العجل زيرو", "رش نضافة برة مصر"] },


  { code: 31, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "70,000", location: "الدقهلية", license: "إفراج بورسعيد", price: 195, status: "available",
    features: ["ما اتحلش أي حاجة", "مش راشة", "كتينة وشداد أصلي جديد", "بلاطة شحن جديدة", "سيستم شكمان كامل تعديل"] },

  { code: 35, brand: "Kawasaki", model: "Ninja ZX-6R", year: 2008, type: "sport", cc: 600, km: "25,000", location: "التجمع الخامس", license: "هتتجدد سنة — مرور التجمع", price: 255, status: "available",
    features: ["ستوك بالكامل + سلايدرات", "راشة كلها"] },

  { code: 39, brand: "Honda", model: "Hornet 919", year: 2002, type: "naked", cc: 900, km: "45,000", location: "إمبابة", license: "منتهية (من آخر أغسطس 2026) — مرور الجيزة", price: 190, status: "available",
    features: ["مش راشة قبل كده", "زيت Motul 7100 أصلي", "آلات جر وورق دبرياج جديد", "جادون وحامل نمر تعديل", "تنبورة خلفي جديدة", "محتاجة كتينة"] },


  { code: 41, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "61,500", location: "السويس", license: "سنة ونص — مرور السويس", price: 140, status: "available",
    features: ["وشين صيانة فقط", "فردتين جداد", "تعديلات خارجية كتير", "شكمان ستوك", "مش محتاجة جنيه مصروف"] },


  { code: 45, brand: "Honda", model: "Hornet 600 ABS", year: 2008, type: "naked", cc: 600, km: "49,000", location: "المنصورة", license: "سنة و5 شهور — مرور القاهرة", price: 240, status: "available",
    features: ["السعر فيه تفاوض", "شكمان Akrapovic", "راك + إسكرينة", "Belly Pan + Tank Side Covers + Rear Hugger", "مرايات وحامل موبايل JDR", "فردتين جداد", "وشين صيانة فقط — الموتور سليم"] },






  { code: 62, brand: "Honda", model: "Hornet 600", year: 2007, type: "naked", cc: 600, km: "26,000", location: "المنصورة", license: "3 سنين من الإفراج", price: 265, status: "available",
    features: ["من أجدد الموجود في مصر", "فابريكا بالكامل بدون عيوب", "طبقة حماية نانو جلاس (ضمان 3 سنين)", "Engine Guard + سلايدرات", "إسكرينة + لمبتين LED + مقابض تعديل"] },

  { code: 63, brand: "Honda", model: "Hornet 919", year: 2002, type: "naked", cc: 900, km: "—", location: "أسيوط", license: "رخصة سنتين", price: 185, status: "available",
    features: ["الموتور 10/10", "بطارية + زيت + فلتر + بوجيهات جديدة", "كاوتش خلفي جديد / أمامي 80%", "كل الكهربا والعداد شغالين", "راشة كلها بدون حوادث", "محتاجة طقم ديسك أمامي فقط"] },

  { code: 65, brand: "Suzuki", model: "GSX-R 600", year: 2013, type: "sport", cc: 600, km: "18,000", location: "العبور", license: "إفراج أستراليا", price: 460, status: "available",
    features: ["الفيبر أوريجنال", "ما اتحلش أي حاجة", "رش بسيط في الديل"] },

  { code: 66, brand: "Honda", model: "Hornet 600", year: 2006, type: "naked", cc: 600, km: "60,000", location: "بشتيل", license: "3 سنين — مرور الزمالك", price: 195, status: "available",
    features: ["فرد كاوتش جديد", "وش الزيت فقط", "كتينة أوريجنال جديدة", "راشة تغيير لون", "كل الصيانة معمولة"] },


  { code: 69, brand: "Suzuki", model: "Hayabusa GSX1300R", year: 2014, type: "sport", cc: 1300, km: "29,000", location: "الشيخ زايد", license: "رخصة سنتين — إفراج اليابان", price: 600, status: "available",
    features: ["Pearl Mira Red — Gen 2", "Full ABS Brembo", "Brembo levers & masters", "مساعد خلفي Öhlins", "Full titanium exhaust", "مرايات وغطاء جنزير كاربون", "Hydraulic steering damper", "حالة نادرة جدًا"] },

  { code: 70, brand: "Honda", model: "Scooter 250cc", year: 2008, type: "scooter", cc: 250, km: "—", location: "—", license: "منتهية", price: 135, status: "available",
    features: ["شكمان وفلتر تعديل", "مرايات تعديل", "كل الصيانة معمولة", "راشة — اللون الأساسي دم غزال"] },


  { code: 72, brand: "Honda", model: "Hornet 600", year: 2009, type: "naked", cc: 600, km: "39,000", location: "الخانكة", license: "3 سنين من الإفراج — مرور قويسنا", price: 345, status: "available",
    features: ["جديدة جدًا", "فابريكا بالكامل", "الموتور ما اتحلش مسمار"] },

  { code: 73, brand: "Kawasaki", model: "Ninja ZX-10R", year: 2015, type: "sport", cc: 1000, km: "18,000", location: "—", license: "Clean title", price: 690, status: "available",
    features: ["Hotbodies MGP Growler exhaust + link pipe", "Dynojet Power Commander V + Autotune", "K&N high-flow air filter", "Puig dark smoke windshield", "Carbon fiber seats", "Engine guard + axle sliders", "Michelin Power GP2", "All services done"] },

  { code: 75, brand: "Kawasaki", model: "Z1000SX", year: 2013, type: "sport", cc: 1000, km: "32,000", location: "المرج", license: "3 سنين — مرور مدينة نصر", price: 400, status: "available",
    features: ["السعر فيه تفاوض", "فابريكا بالكامل", "وش الزيت فقط + ورق دبرياج جديد", "كل السيرفس معمول"] },

  { code: 79, brand: "Honda", model: "Hornet 600", year: 2008, type: "naked", cc: 600, km: "42,000", location: "المنصورة", license: "إفراج 2026", price: 310, status: "available",
    features: ["فابريكا بالكامل", "الموتور ما اتحلش مسمار", "مش محتاجة جنيه مصروف"] },


  { code: 83, brand: "Suzuki", model: "GSX-S1000", year: 2016, type: "naked", cc: 1000, km: "37,000", location: "السويس", license: "3 سنين — مرور السويس", price: 490, status: "available",
    features: ["ستوك", "سيرفس حديث", "فابريكا بدون خدوش", "الفيبر أوريجنال"] },

  { code: 85, brand: "Honda", model: "CBR 600RR", year: 2009, type: "sport", cc: 600, km: "51,000", location: "العبور", license: "منتهية — مرور الأميرية", price: 285, status: "available",
    features: ["فيبر ABS", "وشين صيانة فقط", "كل الصيانة معمولة", "كل حاجة في البايك جديدة"] },






  { code: 92, brand: "Honda", model: "Hornet 600", year: 2007, type: "naked", cc: 600, km: "73,000", location: "السويس", license: "رخصة سنة — مرور السويس", price: 235, status: "available",
    features: ["الموتور سليم ما اتحلش أي حاجة", "فردة قدام جديدة", "كل الصيانات معمولة (زيت وفلتر)", "علبة SC Project + العلبة الأصلية موجودة", "ديل ومقابض تعديل", "راشة"] },


  { code: 101, brand: "Honda", model: "Hornet 600", year: 2005, type: "naked", cc: 600, km: "43,000", location: "—", license: "منتهية من 6 شهور", price: 220, status: "available",
    features: ["السعر فيه تفاوض", "الموتور ما اتحلش", "سيرفس كامل: زيت وفلتر + بوجيهات NGK + دورة مياه", "تعديلات كتير — وكل القطع الاستوك معاها", "رش نضافة"] },

  { code: 103, brand: "Suzuki", model: "GSR 600 (بيبي كينج)", year: 2008, type: "naked", cc: 600, km: "54,000", location: "المنصورة", license: "3 سنين — مرور المنصورة", price: 235, status: "available",
    features: ["الموتور ما اتحلش أي حاجة", "رش الفيبرة اللي تحت الكرسي فقط", "بوكس GIVI + راك", "إسكرينة + سلايدرات + تانك باد", "لسه بالنايلون على الكرسي"] },



  { code: 106, brand: "Honda", model: "Hornet 600 ABS", year: 2007, type: "naked", cc: 600, km: "75,700", location: "المهندسين", license: "رخصة 3 سنين", price: 300, status: "available",
    features: ["فابريكا بالكامل", "أول مالك بعد الإفراج", "فرامل ABS بحالة زيرو + طنابير زيرو", "كاوتش وجنزير بحالة ممتازة", "صيانة كاملة + بوجيهات NGK Laser Iridium", "شكمان تعديل أصلي", "مقابض ومرايات تعديل + حامل موبايل"] },
  { code: 111, brand: "Honda", model: "Hornet 600", year: 2002, type: "naked", cc: 600, km: "65,000 (العداد مش شغال)", location: "السويس", license: "رخصة لحد 10/2028", price: 135, status: "available", needs: "فردة أمامي + تنضيف كربراتير + أويل سيلات مساعدين", features: ["الموتور سليم ما اتفتحش", "زيت Motul جديد", "آلات جر كاملة جديدة", "علبة شكمان Akrapovič تعديل", "كاوتش خلفي 90% / أمامي 70%", "محتاجة فردة أمامي + تنضيف كربراتير + أويل سيلات مساعدين أمامي"] },
  { code: 112, brand: "Honda", model: "Hornet 600", year: 2007, type: "naked", cc: 600, km: "54,000", location: "السويس", license: "مرور السويس", price: 280, status: "available", features: ["أول مالك", "الموتور ما اتفتحش ولا مسمار", "سيستم شكمان Akrapovič جاي متعدل من بره", "ديل تعديل من بره", "كاوتش 90%", "آلات جر ممتازة"] },
  { code: 130, brand: "Zontes", model: "368G", year: 2026, type: "scooter", cc: 368, km: "9,500", location: "القاهرة", license: "رخصة سنتين", price: 210, status: "available", features: ["موديل 2026 — عداد 9,500 بس", "ما اتحلش أي حاجة", "كل الصيانات معمولة", "شكمان Akrapovič + جنوط سلك", "رش كامل (Custom Paint)"] },
  { code: 135, brand: "Honda", model: "XR125L (Off-road)", year: 2013, type: "naked", cc: 125, km: "—", location: "الخصوص", license: "منتهية من سنة وشهرين — البيع بعقد مسجل", price: 60, status: "available", needs: "جلد صباب + تظبيط بلي الفورش + المارش + تجديد الرخصة", features: ["السعر فيه تفاوض", "حالل فوق (الوش)", "محتاج جلد صباب", "محتاج تظبيط بلي الفورش", "المارش بيدور بس ساعات بيعلّق", "الرخصة منتهية ومحتاجة تجديد", "كاوتش أمامي جديد إنتاج 2025 / خلفي 90%"] },
  { code: 138, brand: "Honda", model: "CBR600RR", year: 2008, type: "sport", cc: 600, km: "—", location: "الرحاب", license: "رخصة 3 سنين", price: 305, status: "available", features: ["مش حالل حاجة — غير كاتينة وشداد صيانة", "الفايبر أصلي (ما عدا الجنب الشمال)", "الموتوسيكل مبيسخنش", "كاوتش جديد + تيل جديد", "شكمان + فلتر هوا + عداد تعديل"] },
  { code: 140, brand: "Honda", model: "Hornet 600", year: 2006, type: "naked", cc: 600, km: "32,000 (شرعي)", location: "القليوبية", license: "رخصة سنتين وشوية", price: 240, status: "available", features: ["مش راشة حاجة", "ما اتحلش أي حاجة", "عداد 32 ألف شرعي", "كاوتش خلفي زيرو", "شكمان MIVV تعديل"] },
  { code: 142, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "—", location: "المطرية — الدقهلية", license: "رخصة سنتين ونص", price: 260, status: "available", features: ["ما اتحلش مسمار", "مش راشة حاجة", "كاوتش بحالة ممتازة", "مرجيحة DPM Race"] },
  { code: 143, brand: "Honda", model: "Hornet 600", year: 2008, type: "naked", cc: 600, km: "—", location: "المطرية — الدقهلية", license: "إفراج", price: 310, status: "available", features: ["السعر فيه تفاوض", "إفراج — الجيل الجديد (2008)", "ما اتحلش مسمار", "مش راشة حاجة", "كاوتش بحالة ممتازة", "شنط GIVI جانبية + خلفية", "شكمان تعديل + حمايات موتور"] },
  { code: 152, brand: "Honda", model: "Silver Wing 400", year: 2012, type: "scooter", cc: 400, km: "25,000", location: "الإسكندرية — كليوباترا", license: "رخصة سنة", price: 235, status: "available", features: ["مش راشة ومش حالّة أي حاجة", "عداد 25 ألف", "شنطة خلفية + زجاج طويل", "مريحة للمشاوير والسفر"] },
  { code: 160, brand: "Honda", model: "Hornet 600", year: 2007, type: "naked", cc: 600, km: "37,000", location: "الجيزة", license: "إفراج", price: 295, status: "available", needs: false, features: ["مش حالل حاجة", "مش محتاجة أي مصاريف", "عداد 37 ألف", "شكمان تعديل صوته عالي", "كاوتش Pirelli + شنطة GIVI خلفية + إسكرينة"] },
  { code: 161, brand: "Honda", model: "Hornet 600", year: 2010, type: "naked", cc: 600, km: "25,000", location: "المهندسين", license: "رخصة من الإفراج", price: 330, status: "available", needs: false, features: ["فابريكا بالكامل", "عداد 25 ألف بس", "مش حالّة حاجة", "مش محتاجة أي مصاريف", "شكمان Arrow + كرسي تعديل"] },
  { code: 165, brand: "Honda", model: "CBR600 F4i", year: 2003, type: "sport", cc: 600, km: "17,000 (شرعي)", location: "سوهاج", license: "3 سنين — من وش الإفراج", price: 205, status: "available", features: ["عداد 17 ألف شرعي", "سيرفيس كامل + بطارية جديدة", "كاوتش أمامي وخلفي إنتاج 2024 — زيرو", "رش اللون الأبيض (مثبت في الرخصة)"] },
  { code: 171, brand: "Honda", model: "CBR1000RR Fireblade", year: 2008, type: "sport", cc: 1000, km: "40,000", location: "المنصورة", license: "سنتين وكسور — مرور المنصورة", price: 340, status: "available", needs: false, features: ["الموتور ما اتحلش مسمار غير وش وستاندر صيانة", "آلات جر جديدة + كل السيرفيس معمول", "مش محتاجة أي مصاريف", "ABS — الفايبر حالته 80%", "توب ورفرف كاربون + علبة SC Project", "كاوتشات زيرو + مرايات ومقابض تعديل + فوانيس LED"] },
  { code: 177, brand: "Honda", model: "Hornet 600", year: 2008, type: "naked", cc: 600, km: "39,000", location: "الإسكندرية", license: "سنتين و3 شهور (على الشباك)", price: 240, status: "available", needs: "فردة كاوتش قدام + باغة فانوس خلفي", features: ["مش حالّة حاجة غير وش كهربا للصيانة", "عداد 39 ألف", "محتاجة: فردة كاوتش قدام + باغة فانوس خلفي", "كرسي تعديل + استيكر جنوط"] },
  { code: 180, brand: "Honda", model: "VTX 1300 (Bobber)", year: 2005, type: "cruiser", cc: 1300, km: "61,000", location: "6 أكتوبر", license: "رخصة سنة", price: 300, status: "available", needs: "فردة كاوتش", features: ["متعدلة بالكامل بوبر ستايل", "مش حالّة حاجة", "محتاجة فردة كاوتش — وتمنها هيتخصم من السعر"] },
  { code: 199, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "—", location: "—", license: "رخصة سنة", price: 140, status: "available", features: ["آلات جر جديدة لسه راكبة + كتينة زيرو", "الموتور صوته ناعم — معمول شمايز ستاندر بس", "كاوتش أمامي 95% وخلفي 75%", "علبة SC تعديل صوتها حلو + هوايات تعديل"] },
  { code: 200, brand: "Honda", model: "Hornet 600 ABS", year: 2007, type: "naked", cc: 600, km: "22,500", location: "شبرا الخيمة", license: "أول رخصة من الإفراج", price: 345, status: "available", features: ["فرامل ABS (Combined ABS من المصنع)", "فابريكا بالكامل — مش حالّة أي حاجة", "عداد 22,500 كم بس", "لونها الأصلي أزرق — عليها رابينج أحمر يتشال عادي"] },
  { code: 218, brand: "Honda", model: "Hornet 600", year: 2004, type: "naked", cc: 600, km: "49,000", location: "التجمع", license: "منتهية", price: 140, status: "available", features: ["السعر فيه تفاوض", "الموتور سحبه قوي — حالة ستاندر", "مغيرة سبيكة", "رش كامل", "ملحوظات في فايبر الديل (موضحة في الصور)"] },
  { code: 223, brand: "Honda", model: "Hornet 600", year: 2008, type: "naked", cc: 600, km: "50,000", location: "شبرا مصر", license: "سنتين ونص", price: 275, status: "available", needs: false, features: ["مش محتاجة جنيه مصروف — كل الصيانات معمولة", "الموتور فابريكا — مش حالل غير وش زيت", "الكارتير اتشرخ من تحت واتلحم (موضّح بصراحة)", "طبقة ورنيش + جاردات موتور GB Racing + سلايدرز", "علبة تيتانيوم تعديل + مقابض وكلبسات تعديل"] },
  { code: 225, brand: "Kawasaki", model: "Z1000", year: 2006, type: "naked", cc: 1000, km: "53,000", location: "الزاوية الحمراء", license: "منتهية", price: 225, status: "available", needs: false, features: ["مش حالّة حاجة", "مش محتاجة أي مصاريف", "شكمان Akrapovič تعديل (4 مخارج)", "إنجين جارد + سلايدرز + مرايات وزجاج تعديل"] },
  { code: 313, brand: "Honda", model: "Hornet 600", year: 2008, type: "naked", cc: 600, km: "38,000", location: "الجيزة", license: "3 سنين", price: 300, status: "available", needs: "خدوش في التانك", features: ["مش حالّة حاجة ومش راشّة", "علبة Akrapovič أصلي (وارد إيطاليا) + علبة البيئة + العلبة الستوك", "لمبتين LED + إشارات تعديل", "مقبض تانك للراكب اللي ورا + سلايدرات", "مرايات تعديل (والستوك معاها)", "خدوش في التانك (موضحة في الصور) — اسأل على المصاريف"] },
  { code: 312, brand: "Kawasaki", model: "Z650", year: 2020, type: "naked", cc: 650, km: "27,000", location: "الشيخ زايد", license: "إفراج", price: 510, status: "available", needs: false, features: ["كل القطع أوريجينال — مفيش قطعة صيني", "مش محتاج مسمار — صيانات كاملة", "سيستم شكمان MIVV كامل", "كاوتش خلفي CST 180 جديد + آلات جر جديدة", "فانوس خلفي ZX-6R + مقابض فرامل ودبرياج تعديل", "مقابض تسخين + رفرف أمامي كاربون", "الفيبر 85% · كاوتش أمامي 90%"] },
  { code: 318, brand: "Honda", model: "Hornet 600", year: 2002, type: "naked", cc: 600, km: "—", location: "السويس", license: "5 شهور — مرور القاهرة", price: 115, status: "available", needs: false, features: ["الموتور عامل عَمرة — نضيف أوي", "مش محتاجة جنيه مصروف — كل الصيانات معمولة", "علبة شكمان MIVV", "كوفر رادياتير + سلايدرات + مقابض تعديل"] },
  { code: 320, brand: "Honda", model: "Hornet 600", year: 2006, type: "naked", cc: 600, km: "40,000", location: "رأس سدر — جنوب سيناء", license: "—", price: 240, status: "available", features: ["ما اتحلّش مسمار", "رش نضافة", "علبة شكمان MIVV + فلتر K&N"] },
  { code: 322, brand: "Honda", model: "CBR600 F4i", year: 2001, type: "sport", cc: 600, km: "—", location: "الأقصر", license: "سارية — متجددة سنة", price: 175, status: "available", inspected: "6/12/2026", report: "images/reports/322.jpg", needs: false, features: ["السعر فيه تفاوض بسيط", "مكشوف عليه — تقرير فحص فني شامل بتاريخ 6/12/2026", "ضغط الموتور 95% — والموتور شغال بشكل ممتاز", "متسرفز: زيت + فلتر + تنضيف البوابة والرشاشات + بوجيهات", "كل المشاكل اتحلت حسب التقرير", "ما اتحلّش حاجة", "رش الجانبين والتوب نضافة", "كاوتش أمامي 90% وخلفي 85%", "علبة شكمان تعديل + فرش كرسي تعديل"] },
  { code: 326, brand: "Honda", model: "Steed 400", year: 1990, type: "cruiser", cc: 400, km: "—", location: "سوهاج", license: "منتهية — مرور القاهرة", price: 132, status: "available", features: ["الموتور ما اتحلّش مسمار", "متعدلة شكل هارلي — رش نضافة", "سيرفيس كامل + بطارية وبوجيهات جديدة", "كاوتش أمامي وخلفي جديد زيرو", "دورة المية شغالة"] },
  { code: 331, brand: "Honda", model: "CBR600 F4i Sport", year: 2001, type: "sport", cc: 600, km: "38,000", location: "قنا", license: "رخصة 3 سنين", price: 210, status: "available", features: ["السعر فيه تفاوض", "حالة الفيبر 95%", "سيرفيس كامل: فلتر هوا أصلي + فلتر زيت K&N + بوجيهات + جنزير وترس جديد", "ليد بالكامل + إسكرينة ومقابض ومرايات تعديل", "شكمان Akrapovič"] },
  { code: 330, brand: "Honda", model: "Hornet 600", year: 2006, type: "naked", cc: 600, km: "46,000", location: "مصر الجديدة", license: "سنة — مرور شبرا", price: 200, status: "available", needs: false, features: ["ستوك بالكامل — ما اتحلّش حاجة", "عليه طبقة حماية فابريكا بالكامل", "مش محتاج أي مصاريف"] },
  { code: 358, brand: "Honda", model: "CBR600RR", year: 2007, type: "sport", cc: 600, km: "—", location: "15 مايو — حلوان", license: "3 سنين من الإفراج — مرور الفيوم", price: 380, status: "available", features: ["السعر فيه تفاوض", "ما اتحلّش مسمار", "الفيبر كله أورجينال — فيه مرمة بسيطة في التوب", "رخصة 3 سنين من الإفراج"] },
  { code: 374, brand: "Honda", model: "CBR600 F4i Sport", year: 2001, type: "sport", cc: 600, km: "50,700", location: "المعمورة — الإسكندرية", license: "سنة ونص — مرور إسكندرية (طوسون)", price: 210, status: "available", needs: false, features: ["السعر فيه تفاوض بسيط", "الموتور حرير — ما اتحلّش غير وش الكهربا للصيانة", "صيانة كاملة — مش محتاج ولا جنيه", "فيبر أصلي متدهن جديد — 95% (خربوش أو اتنين في الديل)", "كاوتش خلفي جديد + أمامي 90%", "فوانيس أمامي وخلفي معدلة + العلبة الأصلي معاه"] },
  { code: 382, brand: "BMW", model: "R1200 RT", year: 2005, type: "touring", cc: 1200, km: "10,000", location: "فيصل — الجيزة", license: "—", price: 460, status: "available", features: ["ممشى 10,000 كم بس", "فرامل ABS", "موتور Boxer — حقن إلكتروني Injection", "زجاج أمامي كهربا بيعلى وينزل", "حماية موتور + حماية شنط"] },
  { code: 383, brand: "Suzuki", model: "B-King 1300", year: 2008, type: "naked", cc: 1300, km: "35,000", location: "فيصل — الجيزة", license: "—", price: 510, status: "available", needs: "فردة كاوتش خلفي", features: ["ما اتحلّش أي حاجة", "رش جنب واحد بس", "مش محتاج غير فردة كاوتش خلفي", "موتور هايابوسا 1300 — شكمانين تحت الديل"] },
  { code: 384, brand: "Honda", model: "CBR600RR", year: 2006, type: "sport", cc: 600, km: "62,700", location: "الشروق", license: "لحد شهر 12 — مرور إسكندرية", price: 255, status: "available", features: ["أساسيات سليمة — شاسيه فابريكا", "الموتور ما اتحلّش غير وش الكهربا للصيانة", "فيبر أورجينال — مرشوش أجزاء", "شكمان تعديل + اسلايدرات + مرايات وفرامل تعديل"] },
  { code: 386, brand: "Honda", model: "Hornet 600", year: 2006, type: "naked", cc: 600, km: "32,700", location: "إمبابة — الجيزة", license: "أول رخصة من الإفراج (إفراج 6/2026)", price: 220, status: "available", needs: false, features: ["السعر فيه تفاوض", "ما اتحلّش مسمار", "فابريكا — من غير جرام بوية", "السيرفيس كله معمول — مش محتاج جنيه", "كاوتش أمامي وخلفي بحالة كويسة"] },
  { code: 390, brand: "Honda", model: "VTX 1300", year: 2006, type: "cruiser", cc: 1300, km: "45,000", location: "الدقهلية", license: "3 سنين — مرور دمياط", price: 320, status: "available", needs: false, features: ["السعر فيه تفاوض", "مش محتاج جنيه مصروف — مغير ورق دبرياج بس", "بات وينج + شنط + باك رست + دوسات خلفية تعديل", "إنجن جارد Butterfly + فوجات + فانوس تعديل", "شكمان Vance & Hines", "مقابض تعديل + حامل موبايل"] },
  { code: 408, brand: "Kawasaki", model: "Z1000 ABS", year: 2017, type: "naked", cc: 1000, km: "13,500", location: "الهرم — الجيزة", license: "3 سنين — إفراج 7/2025", price: 650, status: "available", features: ["السعر فيه تفاوض", "بحالة الزيرو — فابريكا بالكامل: ما اتحلّش ولا اترش", "فرامل Brembo + ABS", "هيدر كامل تعديل + علبتين Akrapovič", "مساعد خلفي غاز Öhlins", "كاربون مائي: كاب + وش موتور + كساحة", "مقابض + مرايات + إنجن جارد + اسلايدرات + فانوس خلفي تعديل"] },
  { code: 425, brand: "Honda", model: "Hornet 600 ABS", year: 2007, type: "naked", cc: 600, km: "41,950", location: "حدائق الأهرام", license: "3 سنين — فاضل سنتين وشهر — مرور العجوزة", price: 270, status: "available", needs: false, features: ["فابريكا بالكامل — مرشوش الرفرف بس", "لسه عامل سيرفيس كامل — مش محتاج جنيه", "الموتور ما اتحلّش غير وشوش الصيانة", "فرامل ABS", "شكمان تعديل + اسلايدرات"] },
  { code: 426, brand: "Suzuki", model: "GSX-R1000", year: 2014, type: "sport", cc: 1000, km: "30,800", location: "المقطم", license: "سنة و7 شهور (لحد 6/2028) — مرور الجيزة", price: 430, status: "available", inspected: "30/11/2026", report: "images/reports/426.jpg", needs: "جنزير + بوجيهات + مرايات + كونتاكت + إصلاح آثار حادث", features: ["السعر فيه تفاوض", "مكشوف عليه — تقرير فحص كامل بتاريخ 30/11/2026", "ضغط الموتور: 200 / 180 / 175 / 183", "الموتور ما اتحلّش غير وشين الصيانة", "Tuned + ECU Flash + شكمان Arrow", "فيبر ABS — ألوان MotoGP + كاوتش 2025", "آثار حادث (موضحة في التقرير): الفانوس الأمامي، وش الزيت، وشاسيه الديل الخلفي مش مستقيم", "لحام في: الرادياتير، التنك، ودن الكرسي، فيشة طرمبة البنزين", "المساعد الأمامي مخبوط عند الأويل سيل + قواعد الـ Air Box مكسورة", "محتاج: جنزير (25%) وشده، بوجيهات، مرايات، كونتاكت — والكنترول (ECU) Locked"] },
  { code: 427, brand: "Honda", model: "CBR1000RR Fireblade", year: 2005, type: "sport", cc: 1000, km: "35,000", location: "شربين — الدقهلية", license: "سنتين — مرور القاهرة", price: 310, status: "available", features: ["السعر فيه تفاوض", "الموتور فابريكا — ما اتحلّش غير وش الزيت", "كاوتش أمامي وخلفي زيرو + متسرفز ومغير زيت (ماشي 250 كم بس)", "تعديلات: مرايات + إسكرينة + علبة شكمان", "الفيبر أصلي ما اترشّش — فيه مرمة في الديل والتوب وخدش في الجنب اليمين (موضح)"] },
  { code: 429, brand: "Honda", model: "CBR600RR", year: 2008, type: "sport", cc: 600, km: "—", location: "الشروق", license: "لحد آخر 2027", price: 380, status: "available", features: ["ما اتحلّش مسمار — فابريكا بالكامل بالفيبر الأورجينال", "سيستم Arrow أورجينال + Tune & Flash (كراكلز وباك فاير)", "فلتر هوا K&N + إضاءة LED", "كاوتش إنتاج حديث", "إسكرينة + مقابض أورجينال تعديل + اسلايدرات"] },
  { code: 434, brand: "Honda", model: "CBR1000RR Fireblade", year: 2006, type: "sport", cc: 1000, km: "40,000", location: "الشيخ زايد", license: "إفراج — من غير رخصة", price: 420, status: "available", needs: false, features: ["السعر فيه تفاوض", "ما اتحلّش حاجة — مش محتاج مصاريف", "الفيبر أورجينال — مرشوش الرفرف الأمامي بس", "نص سيستم + Block Off", "اسلايدرات + استيكر"] },
  { code: 441, brand: "Honda", model: "Varadero 1000 ABS", year: 2009, type: "touring", cc: 1000, km: "39,000", location: "بورسعيد", license: "3 سنين", price: 360, status: "available", needs: false, features: ["ما اتحلّش حاجة — مش محتاج مصاريف", "فرامل ABS", "تعديلات كتير: شنطة خلفية + شنط جانبية + إنجن جارد", "كشافات ضباب إضافية + حماية فانوس + هاند جارد + إسكرينة طويلة"] },
  { code: 448, brand: "Honda", model: "CBR900RR Fireblade (919)", year: 1999, type: "sport", cc: 900, km: "52,000", location: "مصر الجديدة", license: "رخصة سنتين", price: 210, status: "available", needs: "فردة كاوتش خلفي + مساعد خلفي", features: ["السعر فيه تفاوض", "ما اتحلّش حاجة ومش مرشوش", "محتاج: فردة كاوتش خلفي + مساعد خلفي"] },
  { code: 449, brand: "Honda", model: "CBR600RR", year: 2003, type: "sport", cc: 600, km: "36,000", location: "المنصورة", license: "إفراج — لم يرخص", price: 300, status: "available", needs: "فردة كاوتش خلفي (الحالية 70%)", features: ["ما اتحلّش أي حاجة — فابريكا بالكامل", "الفيبر أورجينال", "Power Commander + شكمان تعديل من الهيدر", "مقابض ومرايات وإكستنشن تعديل + اسلايدرات + تعديلات تانية", "ممكن تحتاج فردة خلفي (الحالية 70%)"] },
  { code: 455, brand: "Honda", model: "CB1000R", year: 2008, type: "naked", cc: 998, km: "48,000", location: "الجيزة — المنيب", license: "3 سنين", price: 320, status: "available", needs: false, features: ["ما اتحلّش أي حاجة — فابريكا", "مش محتاج مصاريف — السيرفس كله لسه معمول", "رخصة 3 سنين", "اسلايدرات + مقابض وفرامل تعديل"] },
  { code: 459, brand: "Honda", model: "CBR600 F4i", year: 2001, type: "sport", cc: 600, km: "52,000", location: "6 أكتوبر", license: "رخصة سنة", price: 230, status: "available", needs: false, features: ["ما اتحلّش أي حاجة", "متسرفز بالكامل: زيت + فلتر + بوجيهات + تنضيف طرمبة البنزين والرشاشات", "مش محتاج ولا جنيه مصاريف", "اسلايدرات جديدة + مقابض + إضاءة قوية جدًا"] },
  { code: 460, brand: "Kawasaki", model: "Z1000", year: 2018, type: "naked", cc: 1000, km: "21,000", location: "الماظة", license: "إفراج — لم يرخص", price: 640, status: "available", needs: false, features: ["ما اتحلّش أي حاجة", "إفراج جمركي (استرليني)", "مش محتاج ولا جنيه مصاريف", "شكمان Akrapovič + الشكمان الأصلي معاه", "اسلايدرات", "جزء صغير (حوالي شبر) في الموتور من تحت كان فيه حكّة واترشّ رش بسيط جدًا"] },
  { code: 465, brand: "Honda", model: "Shadow 750 Aero", year: 2008, type: "cruiser", cc: 750, km: "26,000", location: "الشيخ زايد", license: "رخصة سنة — إفراج جديد ومترخص من شهر", price: 275, status: "available", needs: false, features: ["فابريكا بالكامل — ما اتحلّش أي حاجة", "جميع الصيانات معمولة: زيت + فلتر + تيل أمامي وخلفي", "طقم كاوتش جديد إنتاج السنة — ما مشيش 100 كم", "حالة ممتازة ومش محتاج أي مصروف", "شنط جانبية أصلية + مسند ظهر للراكب والسواق", "مقابض تعديل + إسكرينة أمامية"] },
  { code: 467, brand: "Honda", model: "CB650F", year: 2014, type: "naked", cc: 650, km: "47,500", location: "بورسعيد", license: "رخصة سنة", price: 320, status: "available", needs: false, features: ["ما اتحلّش أي حاجة — الموتور ناشف ما بيعرقش", "فابريكا بالكامل ما عدا حتة فيبر حوالين العداد مرشوشة", "مش محتاج مصاريف — لسه مغيّر زيت Motul 7100 + فلتر", "اسلايدرات أصلية", "إسكرينة + حاملين شنط أمامي وخلفي (الشنط معاه)"] },
  { code: 479, brand: "Honda", model: "VTX 1800", year: 2002, type: "cruiser", cc: 1800, km: "43,000", location: "مدينة نصر", license: "رخصة سنتين", price: 440, status: "available", needs: false, features: ["ما اتحلّش أي حاجة", "مش محتاج مصاريف", "كراسي Mustang + 2 باك رست (الخلفي متحرك) + باك فير", "Power Commander + Hyper Charger + شكمان Bub تعديل + عداد تعديل", "مساعدين تعديل + إسكرينة + مقابض تعديل"] },
  { code: 480, brand: "Honda", model: "Hornet 600", year: 2003, type: "naked", cc: 600, km: "41,000", location: "السويس", license: "رخصة 3 سنين", price: 160, status: "available", needs: "فردة كاوتش ورا", features: ["السعر فيه تفاوض", "اتحلّ وشّين صيانة بس — مش عَمرة موتور", "الفيبر كامل ومش متكسّر — البايك مرشوش كله ما عدا التانك", "شكمان SC Project شورت تعديل"] },
  { code: 469, brand: "Honda", model: "CBR600RR", year: 2008, type: "sport", cc: 600, km: "49,000", location: "المنصورة", license: "رخصة سنتين", price: 235, status: "available", needs: false, features: ["اتحلّ ترس الفتيس", "الفيبر ABS أصلي ومش مرشوش", "مش محتاج مصاريف", "شكمان تعديل + وينجات + هاند جارد", "سيتر + مساكة تنك + إسكين حماية"] },
  { code: 498, brand: "Vigorey", model: "VR 300", year: 2027, type: "naked", cc: 300, km: "2,300", location: "الهرم", license: "إفراج جديد — لم يرخص", price: 77, status: "available", needs: false, features: ["ما اتحلّش أي حاجة — المكنة زيرو", "مش محتاج مصاريف", "اللون الأحمر مش متوفر جديد", "سكين كامل + جادون مسطرة كاربون فايبر تعديل", "صدادات كاربون فايبر + سلايدرات ياباني أورجينال بلون المكنة"] },
  { code: 499, brand: "Keeway", model: "RKV 250", year: 2026, type: "naked", cc: 250, km: "6,500", location: "مدينة نصر", license: "إفراج جديد — لم يرخص", price: 67, status: "available", needs: false, features: ["ما اتحلّش أي حاجة", "مش محتاج مصاريف", "موديل 2026 — 6,500 كم بس"] },
  { code: 500, brand: "Suzuki", model: "GSR 600", year: 2010, type: "naked", cc: 600, km: "52,000", location: "الإسكندرية — الأزاريطة", license: "رخصة 3 سنين", price: 220, status: "available", needs: "كابل بنزين", features: ["ما اتحلّش أي حاجة", "ملاحظات بسيطة في الفيبر", "محتاج كابل بنزين", "فيه لحام في سنادة الرجل", "كل الصيانات الدورية لسه معمولة", "هاف سيستم SC Project MotoGP", "سلايدرات Evotech + هاند جارد + مرايات H3", "كرسي معمول + مقابض دايموند + بادز تانك وجنبين", "ليد أمامي + إشولارات خلفية + دواسات خلفي + زعبوط"] },
  { code: 501, brand: "Honda", model: "Hornet 919", year: 2003, type: "naked", cc: 919, km: "56,000", location: "المعادي", license: "رخصة منتهية", price: 185, status: "available", needs: false, features: ["ما اتحلّش أي حاجة", "سيرفس كامل — مش محتاج مصاريف", "طقم جر لسه متركّب + كاوتش أمامي جديد + بلي أمامي جديد", "بطارية جديدة + طقم بوجيهات جديد", "شكمان تعديل — البايك مرشوش كله"] },
  { code: 527, brand: "Honda", model: "CBR600RR", year: 2004, type: "sport", cc: 600, km: "50,000", location: "بنها — القليوبية", license: "أول رخصة من الإفراج — سنتين", price: 230, status: "available", needs: false, features: ["العداد بالميل: 31,000 ميل شرعي (حوالي 50,000 كم)", "ستوك بالكامل — الشاسيه من غير أي ملحوظة", "الفيبر الأورجينال من غير أي لحامات — التوب بس مرشوش", "اتحلّ وش الكهربا ووش التكهات للصيانة بس — الموتور ناعم حرير", "لسه مغيّر زيت Motul 7100 + فلتر زيت + فلتر هوا", "علبة شكمان تعديل + Welcome Light"] },
];
if (typeof module !== "undefined") module.exports = { BIKES };
