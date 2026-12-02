/*
 * ============================================================
 *  EDIT THIS FILE to update the website. No coding needed:
 *  change the text between the quotes and save.
 * ============================================================
 */

window.SITE = {
  // Event time (Korea time, +09:00). The countdown uses these.
  eventStart: '2026-12-08T11:00:00+09:00',
  eventEnd: '2026-12-08T15:00:00+09:00',

  // Shown in the footer as the website's creator.
  developer: 'Gupta Aman Kumar',

  // "Get directions" button opens this map search.
  mapUrl: 'https://map.naver.com/p/search/' + encodeURIComponent('울산과학대학교 서부캠퍼스'),

  // PRICE MENU: leave the list empty [] to show "Coming soon".
  // When prices are decided, add one line per item, for example:
  //   { price: '₩1,000', name: { en: 'Cookie bag', ko: '쿠키 봉지', vi: 'Túi bánh quy', ne: 'कुकी झोला' } },
  menu: [],

  // STAMP RALLY PRIZE: change this text when the prize is decided.
  // Write it in all four languages, for example:
  //   en: 'A Christmas gift box', ko: '크리스마스 선물 상자', vi: 'Hộp quà Giáng Sinh', ne: 'क्रिसमस उपहार बाकस',
  stampPrize: {
    en: 'Revealed soon!',
    ko: '곧 공개됩니다!',
    vi: 'Sắp bật mí!',
    ne: 'छिट्टै खुलासा हुनेछ!',
  },

  // How many stamps a visitor needs for the prize draw.
  stampsNeeded: 5,
};

window.I18N = {
  en: {
    meta: {
      title: 'UC Christmas Market · Dec 8 · Ulsan College',
      description: 'Cookies, crafts, cocoa and a Mystery Santa. Tuesday, December 8, 11:00–15:00, 2nd-floor Auditorium, Ulsan College.',
    },
    skip: 'Skip to content',
    brand: 'UC Christmas Market',
    langLabel: 'Choose language',
    hero: {
      kicker: 'UC Foreign Students present',
      title1: 'Christmas',
      title2: 'Market',
      tagline: 'Cookies, crafts, cocoa — and a Mystery Santa.',
    },
    info: {
      dateLabel: 'Date',
      date: 'Tuesday, December 8',
      timeLabel: 'Time',
      time: '11:00 – 15:00',
      placeLabel: 'Place',
      place: '2nd-floor Auditorium, Ulsan College',
    },
    countdown: {
      title: 'The market opens in',
      days: 'Days',
      hours: 'Hours',
      minutes: 'Minutes',
      seconds: 'Seconds',
      live: 'The market is open now — come on in!',
      over: 'Thank you for coming! See you next Christmas.',
    },
    cta: {
      calendar: 'Add to calendar',
      map: 'Get directions',
      share: 'Share',
    },
    santa: {
      kicker: 'Meet our',
      title: 'Mystery Santa',
      text: "Who's behind the beard? Nobody knows! Take a photo with Santa and get it printed or made into a Christmas card.",
      button: 'Who is Santa?',
      figure: 'Mystery Santa: a Santa hat and beard with a question mark instead of a face',
      hints: [
        "Nice try! You'll have to come and see.",
        "Even the elves don't know.",
        'Hint: he says “Ho ho ho!”',
        'The answer arrives on December 8.',
      ],
    },
    act: {
      title: 'At the market',
      cookie: { title: 'Cookie decorating', desc: 'Decorate your own Christmas cookies.' },
      choc: { title: 'Chocolate making', desc: 'Try making your own chocolates.' },
      craft: { title: 'Cards & crafts', desc: 'Make a card or your own Christmas souvenir.' },
      wish: { title: 'Wish tree', desc: 'Hang your own Christmas greeting.' },
      cocoa: { title: 'Hot chocolate & snacks', desc: 'Marshmallow dipping, hot snacks and candy canes.' },
      deals: { title: 'Set deals', desc: 'One price, lots of treats.' },
      photo: {
        title: 'Photo printing',
        desc: 'Print any photo! Add frames, names, messages or make it a Christmas card. Printed on the spot and yours to take home.',
      },
    },
    menu: {
      title: 'Price menu',
      soon: 'Coming soon',
      soonText: "We're still cooking up the prices. Check back here before the market!",
    },
    stamp: {
      title: 'Stamp Rally 🎄',
      intro: 'Play your way around the market, fill your card and win a prize.',
      howTitle: 'How it works',
      steps: [
        'Get your free stamp card at the entrance.',
        'Try the activities and collect a stamp at each table (7 tables).',
        'Collect at least 5 stamps to enter the prize draw.',
        'Show your card at the prize table to get your draw ticket.',
      ],
      tablesTitle: 'The 7 stamp tables',
      tables: {
        cookie: 'Cookie decorating',
        choc: 'Chocolate making',
        card: 'Card making',
        craft: 'Craft building',
        wish: 'Wish tree',
        souvenir: 'DIY souvenirs',
        santa: 'Santa photos & prints',
      },
      prizeLabel: 'Prize',
      preview: 'Preview: tap the stamps to see how your card fills up. Real stamps are given at each table.',
      count: '{n} / 7 stamps',
      need: '{k} more to enter the draw',
      done: "That's enough for the prize draw!",
      reset: 'Clear card',
    },
    footer: {
      greeting: 'Merry Christmas',
      hosted: 'Hosted by UC Foreign Students · Global Business & International Studies, Ulsan College',
      madeBy: 'Website by',
    },
    toast: {
      copied: 'Link copied!',
      calendar: 'Calendar file downloaded.',
    },
    ics: { title: 'UC Christmas Market' },
  },

  ko: {
    meta: {
      title: 'UC 크리스마스 마켓 · 12월 8일 · 울산과학대학교',
      description: '쿠키, 공예, 핫초코 그리고 미스터리 산타. 12월 8일 (화) 11:00–15:00, 울산과학대학교 2층 강당.',
    },
    skip: '본문으로 건너뛰기',
    brand: 'UC 크리스마스 마켓',
    langLabel: '언어 선택',
    hero: {
      kicker: 'UC 외국인 유학생 주최',
      title1: '크리스마스',
      title2: '마켓',
      tagline: '쿠키, 공예, 핫초코 — 그리고 미스터리 산타!',
    },
    info: {
      dateLabel: '날짜',
      date: '12월 8일 (화)',
      timeLabel: '시간',
      time: '11:00 – 15:00',
      placeLabel: '장소',
      place: '울산과학대학교 2층 강당',
    },
    countdown: {
      title: '마켓 오픈까지',
      days: '일',
      hours: '시간',
      minutes: '분',
      seconds: '초',
      live: '지금 마켓이 열려 있어요 — 어서 오세요!',
      over: '와 주셔서 감사합니다! 내년 크리스마스에 만나요.',
    },
    cta: {
      calendar: '캘린더에 추가',
      map: '길 찾기',
      share: '공유하기',
    },
    santa: {
      kicker: '만나 보세요',
      title: '미스터리 산타',
      text: '수염 뒤에 숨은 산타는 누구일까요? 아무도 몰라요! 산타와 함께 사진을 찍고, 인화하거나 크리스마스 카드로 만들어 가세요.',
      button: '산타는 누구일까?',
      figure: '미스터리 산타: 얼굴 대신 물음표가 있는 산타 모자와 수염',
      hints: [
        '아쉽지만 비밀이에요! 직접 와서 확인하세요.',
        '요정들도 몰라요.',
        '힌트: “호호호!” 하고 웃어요.',
        '정답은 12월 8일에 공개!',
      ],
    },
    act: {
      title: '마켓에서 즐길 거리',
      cookie: { title: '쿠키 꾸미기', desc: '나만의 크리스마스 쿠키를 꾸며 보세요.' },
      choc: { title: '초콜릿 만들기', desc: '직접 초콜릿을 만들어 보세요.' },
      craft: { title: '카드 & 공예', desc: '카드나 나만의 크리스마스 기념품을 만들어 보세요.' },
      wish: { title: '소원 나무', desc: '나만의 크리스마스 인사를 걸어 보세요.' },
      cocoa: { title: '핫초코 & 간식', desc: '마시멜로 디핑, 따뜻한 간식, 캔디케인.' },
      deals: { title: '세트 할인', desc: '한 가격에 다양한 간식을!' },
      photo: {
        title: '사진 인화',
        desc: '어떤 사진이든 인화해 드려요! 프레임, 이름, 메시지를 넣거나 크리스마스 카드로 만들어 보세요. 현장에서 바로 인화해 가져가실 수 있어요.',
      },
    },
    menu: {
      title: '가격표',
      soon: '곧 공개됩니다',
      soonText: '가격을 열심히 준비하고 있어요. 마켓 전에 여기서 확인하세요!',
    },
    stamp: {
      title: '스탬프 랠리 🎄',
      intro: '마켓을 즐기며 카드를 채우고 경품에 도전하세요.',
      howTitle: '참여 방법',
      steps: [
        '입구에서 무료 스탬프 카드를 받으세요.',
        '체험을 즐기고 각 테이블에서 스탬프를 받으세요 (테이블 7곳).',
        '스탬프를 5개 이상 모으면 경품 추첨에 참여할 수 있어요.',
        '경품 테이블에서 카드를 보여 주고 추첨권을 받으세요.',
      ],
      tablesTitle: '스탬프 테이블 7곳',
      tables: {
        cookie: '쿠키 꾸미기',
        choc: '초콜릿 만들기',
        card: '카드 만들기',
        craft: '공예 만들기',
        wish: '소원 나무',
        souvenir: 'DIY 기념품',
        santa: '산타 사진 & 인화',
      },
      prizeLabel: '경품',
      preview: '미리 보기: 스탬프를 눌러 카드가 채워지는 모습을 확인해 보세요. 실제 스탬프는 각 테이블에서 받아요.',
      count: '스탬프 {n} / 7',
      need: '{k}개 더 모으면 추첨 참여!',
      done: '경품 추첨에 참여할 수 있어요!',
      reset: '카드 비우기',
    },
    footer: {
      greeting: '메리 크리스마스',
      hosted: '주최: 울산과학대학교 외국인 유학생 (글로벌 비즈니스 · 국제학)',
      madeBy: '웹사이트 제작',
    },
    toast: {
      copied: '링크가 복사되었어요!',
      calendar: '캘린더 파일을 받았어요.',
    },
    ics: { title: 'UC 크리스마스 마켓' },
  },

  vi: {
    meta: {
      title: 'Chợ Giáng Sinh UC · 08/12 · Ulsan College',
      description: 'Bánh quy, thủ công, ca cao nóng và Ông già Noel bí ẩn. Thứ Ba, 08/12, 11:00–15:00, Hội trường tầng 2, Ulsan College.',
    },
    skip: 'Bỏ qua đến nội dung',
    brand: 'Chợ Giáng Sinh UC',
    langLabel: 'Chọn ngôn ngữ',
    hero: {
      kicker: 'Sinh viên quốc tế UC giới thiệu',
      title1: 'Chợ',
      title2: 'Giáng Sinh',
      tagline: 'Bánh quy, thủ công, ca cao nóng — và Ông già Noel bí ẩn!',
    },
    info: {
      dateLabel: 'Ngày',
      date: 'Thứ Ba, 08/12',
      timeLabel: 'Thời gian',
      time: '11:00 – 15:00',
      placeLabel: 'Địa điểm',
      place: 'Hội trường tầng 2, Ulsan College',
    },
    countdown: {
      title: 'Chợ mở cửa sau',
      days: 'Ngày',
      hours: 'Giờ',
      minutes: 'Phút',
      seconds: 'Giây',
      live: 'Chợ đang mở — mời bạn ghé chơi!',
      over: 'Cảm ơn bạn đã đến! Hẹn gặp lại Giáng Sinh năm sau.',
    },
    cta: {
      calendar: 'Thêm vào lịch',
      map: 'Chỉ đường',
      share: 'Chia sẻ',
    },
    santa: {
      kicker: 'Hãy gặp',
      title: 'Ông già Noel bí ẩn',
      text: 'Ai đứng sau bộ râu trắng? Không ai biết cả! Chụp ảnh cùng Ông già Noel, rồi in ảnh hoặc làm thành thiệp Giáng Sinh.',
      button: 'Ông già Noel là ai?',
      figure: 'Ông già Noel bí ẩn: mũ và râu với dấu chấm hỏi thay cho khuôn mặt',
      hints: [
        'Còn lâu mới đoán được! Hãy đến xem nhé.',
        'Ngay cả các chú lùn cũng không biết.',
        'Gợi ý: ông hay cười “Ho ho ho!”',
        'Câu trả lời sẽ có vào ngày 08/12.',
      ],
    },
    act: {
      title: 'Có gì tại chợ',
      cookie: { title: 'Trang trí bánh quy', desc: 'Tự tay trang trí bánh quy Giáng Sinh.' },
      choc: { title: 'Làm sô-cô-la', desc: 'Thử tự làm sô-cô-la của riêng bạn.' },
      craft: { title: 'Thiệp & thủ công', desc: 'Làm thiệp hoặc quà lưu niệm Giáng Sinh.' },
      wish: { title: 'Cây điều ước', desc: 'Treo lời chúc Giáng Sinh của bạn.' },
      cocoa: { title: 'Ca cao nóng & đồ ăn', desc: 'Nhúng kẹo dẻo, đồ ăn nóng và kẹo gậy.' },
      deals: { title: 'Combo ưu đãi', desc: 'Một giá, nhiều món ngon.' },
      photo: {
        title: 'In ảnh',
        desc: 'In bất kỳ bức ảnh nào! Thêm khung, tên, lời nhắn hoặc làm thành thiệp Giáng Sinh. In ngay tại chỗ để bạn mang về.',
      },
    },
    menu: {
      title: 'Bảng giá',
      soon: 'Sắp ra mắt',
      soonText: 'Chúng mình đang chuẩn bị bảng giá. Hãy quay lại đây trước ngày diễn ra chợ nhé!',
    },
    stamp: {
      title: 'Hành trình đóng dấu 🎄',
      intro: 'Vui chơi khắp chợ, đóng đầy thẻ và rinh quà.',
      howTitle: 'Cách tham gia',
      steps: [
        'Nhận thẻ đóng dấu miễn phí ở lối vào.',
        'Tham gia các hoạt động và nhận một con dấu ở mỗi bàn (7 bàn).',
        'Thu thập ít nhất 5 con dấu để tham gia bốc thăm trúng thưởng.',
        'Đưa thẻ tại bàn giải thưởng để nhận phiếu bốc thăm.',
      ],
      tablesTitle: '7 bàn đóng dấu',
      tables: {
        cookie: 'Trang trí bánh quy',
        choc: 'Làm sô-cô-la',
        card: 'Làm thiệp',
        craft: 'Làm đồ thủ công',
        wish: 'Cây điều ước',
        souvenir: 'Quà lưu niệm tự làm',
        santa: 'Chụp & in ảnh cùng Ông già Noel',
      },
      prizeLabel: 'Giải thưởng',
      preview: 'Xem thử: chạm vào các con dấu để xem thẻ được đóng đầy thế nào. Con dấu thật được đóng tại mỗi bàn.',
      count: '{n} / 7 con dấu',
      need: 'Thêm {k} con dấu nữa để bốc thăm',
      done: 'Đủ điều kiện bốc thăm rồi!',
      reset: 'Xóa thẻ',
    },
    footer: {
      greeting: 'Giáng Sinh vui vẻ',
      hosted: 'Tổ chức bởi sinh viên quốc tế UC · Kinh doanh Toàn cầu & Nghiên cứu Quốc tế, Ulsan College',
      madeBy: 'Website được thực hiện bởi',
    },
    toast: {
      copied: 'Đã sao chép liên kết!',
      calendar: 'Đã tải tệp lịch.',
    },
    ics: { title: 'Chợ Giáng Sinh UC' },
  },

  ne: {
    meta: {
      title: 'UC क्रिसमस बजार · डिसेम्बर ८ · उल्सान कलेज',
      description: 'कुकी, हस्तकला, हट चकलेट र रहस्यमय सान्ता। मंगलबार, डिसेम्बर ८, ११:००–१५:००, दोस्रो तल्लाको सभाहल, उल्सान कलेज।',
    },
    skip: 'सामग्रीमा जानुहोस्',
    brand: 'UC क्रिसमस बजार',
    langLabel: 'भाषा छान्नुहोस्',
    hero: {
      kicker: 'UC विदेशी विद्यार्थीहरूको प्रस्तुति',
      title1: 'क्रिसमस',
      title2: 'बजार',
      tagline: 'कुकी, हस्तकला, हट चकलेट — र रहस्यमय सान्ता!',
    },
    info: {
      dateLabel: 'मिति',
      date: 'मंगलबार, डिसेम्बर ८',
      timeLabel: 'समय',
      time: '११:०० – १५:००',
      placeLabel: 'स्थान',
      place: 'दोस्रो तल्लाको सभाहल, उल्सान कलेज',
    },
    countdown: {
      title: 'बजार खुल्न बाँकी',
      days: 'दिन',
      hours: 'घण्टा',
      minutes: 'मिनेट',
      seconds: 'सेकेन्ड',
      live: 'बजार अहिले खुला छ — आउनुहोस्!',
      over: 'आउनुभएकोमा धन्यवाद! अर्को क्रिसमसमा भेटौँला।',
    },
    cta: {
      calendar: 'क्यालेन्डरमा थप्नुहोस्',
      map: 'बाटो हेर्नुहोस्',
      share: 'सेयर गर्नुहोस्',
    },
    santa: {
      kicker: 'भेट्नुहोस्',
      title: 'रहस्यमय सान्ता',
      text: 'दाह्रीपछाडि को लुकेका छन्? कसैलाई थाहा छैन! सान्तासँग फोटो खिच्नुहोस्, अनि प्रिन्ट गर्नुहोस् वा क्रिसमस कार्ड बनाउनुहोस्।',
      button: 'सान्ता को हुन्?',
      figure: 'रहस्यमय सान्ता: अनुहारको ठाउँमा प्रश्नचिह्न भएको टोपी र दाह्री',
      hints: [
        'राम्रो प्रयास! आफैं आएर हेर्नुहोस्।',
        'एल्फहरूलाई पनि थाहा छैन।',
        'संकेत: उनी “हो हो हो!” भन्छन्।',
        'उत्तर डिसेम्बर ८ मा थाहा हुनेछ।',
      ],
    },
    act: {
      title: 'बजारमा के-के छ',
      cookie: { title: 'कुकी सजावट', desc: 'आफ्नै क्रिसमस कुकी सजाउनुहोस्।' },
      choc: { title: 'चकलेट बनाउने', desc: 'आफैं चकलेट बनाएर हेर्नुहोस्।' },
      craft: { title: 'कार्ड र हस्तकला', desc: 'कार्ड वा क्रिसमस सम्झनाको चिनो बनाउनुहोस्।' },
      wish: { title: 'इच्छा रूख', desc: 'आफ्नो क्रिसमस शुभकामना झुन्ड्याउनुहोस्।' },
      cocoa: { title: 'हट चकलेट र खाजा', desc: 'मार्शमेलो डिपिङ, तातो खाजा र क्यान्डी केन।' },
      deals: { title: 'सेट अफर', desc: 'एउटै मूल्यमा धेरै मिठाइ।' },
      photo: {
        title: 'फोटो प्रिन्ट',
        desc: 'जुनसुकै फोटो प्रिन्ट गर्नुहोस्! फ्रेम, नाम, सन्देश थप्नुहोस् वा क्रिसमस कार्ड बनाउनुहोस्। त्यहीँ प्रिन्ट हुन्छ, अनि घर लैजान पाउनुहुन्छ।',
      },
    },
    menu: {
      title: 'मूल्य सूची',
      soon: 'छिट्टै आउँदैछ',
      soonText: 'मूल्य तयार हुँदैछ। बजार अघि यहाँ फेरि हेर्नुहोस्!',
    },
    stamp: {
      title: 'स्ट्याम्प र्‍याली 🎄',
      intro: 'बजार घुम्दै कार्ड भर्नुहोस् र पुरस्कार जित्नुहोस्।',
      howTitle: 'कसरी भाग लिने',
      steps: [
        'प्रवेशद्वारमा निःशुल्क स्ट्याम्प कार्ड लिनुहोस्।',
        'गतिविधिहरूमा भाग लिनुहोस् र हरेक टेबलमा एउटा स्ट्याम्प लिनुहोस् (७ टेबल)।',
        'पुरस्कार गोलाप्रथामा सहभागी हुन कम्तीमा ५ वटा स्ट्याम्प जम्मा गर्नुहोस्।',
        'गोलाप्रथाको टिकट लिन पुरस्कार टेबलमा आफ्नो कार्ड देखाउनुहोस्।',
      ],
      tablesTitle: '७ स्ट्याम्प टेबल',
      tables: {
        cookie: 'कुकी सजावट',
        choc: 'चकलेट बनाउने',
        card: 'कार्ड बनाउने',
        craft: 'हस्तकला निर्माण',
        wish: 'इच्छा रूख',
        souvenir: 'DIY सम्झनाको चिनो',
        santa: 'सान्तासँग फोटो र प्रिन्ट',
      },
      prizeLabel: 'पुरस्कार',
      preview: 'पूर्वावलोकन: कार्ड कसरी भरिन्छ हेर्न स्ट्याम्पहरूमा थिच्नुहोस्। वास्तविक स्ट्याम्प हरेक टेबलमा दिइन्छ।',
      count: '{n} / 7 स्ट्याम्प',
      need: 'गोलाप्रथाका लागि अझै {k} वटा',
      done: 'गोलाप्रथाका लागि पुग्यो!',
      reset: 'कार्ड खाली गर्नुहोस्',
    },
    footer: {
      greeting: 'मेरी क्रिसमस',
      hosted: 'आयोजक: UC विदेशी विद्यार्थीहरू · ग्लोबल बिजनेस तथा अन्तर्राष्ट्रिय अध्ययन, उल्सान कलेज',
      madeBy: 'वेबसाइट निर्माण:',
    },
    toast: {
      copied: 'लिङ्क कपी भयो!',
      calendar: 'क्यालेन्डर फाइल डाउनलोड भयो।',
    },
    ics: { title: 'UC क्रिसमस बजार' },
  },
};
