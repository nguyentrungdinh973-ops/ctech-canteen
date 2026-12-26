/* ============================================================
   CTECH CANTEEN — Catalog Data, VR360 Campus Locations,
   Real Drinks from Coffee Shop & Cake, Delivery Pricing & Seed
   ============================================================ */

const CANTEEN_PHOTOS = {
  hero: 'assets/canteen/img_0369.jpg',
  kitchen: 'assets/canteen/img_0358.jpg',
  coffee: 'assets/canteen/img_0359.jpg',
  hall: 'assets/canteen/img_0366.jpg',
  lobby: 'assets/canteen/img_0361.jpg'
};

/* Campus buildings & rooms synced with ctech-vr360/data.js */
const CTECH_BUILDINGS = [
  {
    id: 'N01',
    name: 'Tòa N01 · Hội trường, Tuyển sinh, CNTT',
    short: 'Tòa N01',
    floors: ['Tầng 1', 'Tầng 2', 'Tầng 3'],
    roomHints: [
      'Sảnh chính N01',
      'Phòng Công tác HSSV & Tuyển sinh',
      'Hội trường lớn N01',
      'Phòng thực hành máy (CNTT)',
      'Phòng Tiếng Nhật lớn',
      'Phòng Tiếng Nhật bé'
    ]
  },
  {
    id: 'N02',
    name: 'Tòa N02 · Xưởng Ô tô, Điện & Ký túc xá',
    short: 'Tòa N02',
    floors: ['Tầng 1', 'Tầng 2', 'Tầng 3 (KTX)'],
    roomHints: [
      'Xưởng thực hành Ô tô',
      'Phòng thực hành Điện (Tầng 2)',
      'Sân cầu lông trong nhà N02',
      'Hành lang tầng 3 Ký túc xá',
      'Phòng ở Ký túc xá (ghi số phòng)'
    ]
  },
  {
    id: 'N03',
    name: 'Tòa N03 · Sắc đẹp, Điều dưỡng, Đồ họa',
    short: 'Tòa N03',
    floors: ['Tầng 1', 'Tầng 2', 'Tầng 3'],
    roomHints: [
      'P.101 - Thực hành Điều dưỡng',
      'P.102 - Thực hành Trang điểm',
      'P.103 - Thực hành Spa / Da mặt',
      'P.105 - Trưng bày Thiết kế đồ họa',
      'Sảnh tầng 2 N03',
      'Phòng học lớn N03'
    ]
  },
  {
    id: 'N04',
    name: 'Tòa N04 · Ngoại ngữ, Chế biến, Y tế',
    short: 'Tòa N04',
    floors: ['Tầng 1', 'Tầng 2', 'Tầng 3'],
    roomHints: [
      'P.101 - Phòng Y tế',
      'P.106 - Thực hành Chế biến món ăn',
      'Trung tâm Ngoại ngữ (Tầng 2)',
      'Phòng học Tiếng Hán',
      'Phòng thực hành Thiết kế đồ họa N04'
    ]
  },
  {
    id: 'N05',
    name: 'Tòa N05 · Căng tin (T1), Hiệu bộ (T2), Thư viện (T4)',
    short: 'Tòa N05',
    floors: ['Tầng 1 (Căng tin)', 'Tầng 2 (Hiệu bộ)', 'Tầng 4 (Thư viện)'],
    roomHints: [
      'Ban Giám hiệu / Văn phòng Khoa',
      'Phòng Kế toán (Tầng 2)',
      'Phòng Đào tạo / Giáo viên (Tầng 2)',
      'Thư viện CTECH (Tầng 4)',
      'Phòng họp Thư viện (Tầng 4)'
    ]
  },
  {
    id: 'SQUARE',
    name: 'Quảng trường Hoa Sen CTECH',
    short: 'Quảng trường',
    floors: ['Khu ngoài trời'],
    roomHints: ['Giữa sân lớn CTECH', 'Trung tâm Quảng trường Hoa Sen', 'Khu vòm hoa giữa 2 tòa']
  },
  {
    id: 'SPORTS',
    name: 'Khu Thể chất & Sân bóng đá',
    short: 'Sân bóng',
    floors: ['Khu ngoài trời'],
    roomHints: ['Sân bóng đá cỏ nhân tạo', 'Khu khán đài xem đá bóng', 'Lối vào sân bóng']
  }
];

const CAMPUS_DELIVERY_FEE = 3000;

/* Exact GPS coordinates of CTECH Campus — 60 QL1A, Thường Tín, Hà Nội */
const CTECH_COORDS = {
  lat: 20.89133,
  lng: 105.85844,
  label: 'CTECH Canteen · Tòa N05 (60 QL1A, Thường Tín, Hà Nội)'
};

/* Transparent distance-based outside shipping formula */
const OUTSIDE_SHIP_CONFIG = {
  baseKm: 1,         // first 1 km
  baseFee: 10000,    // 10.000đ for first 1 km
  perExtraKm: 5000,  // +5.000đ per additional km
  roadFactor: 1.25   // approximate driving distance vs straight line
};

function calcOutsideShipFee(distanceKm) {
  const km = Math.max(0.1, Number(distanceKm) || 0);
  if (km <= OUTSIDE_SHIP_CONFIG.baseKm) return OUTSIDE_SHIP_CONFIG.baseFee;
  const extra = (km - OUTSIDE_SHIP_CONFIG.baseKm) * OUTSIDE_SHIP_CONFIG.perExtraKm;
  return Math.round((OUTSIDE_SHIP_CONFIG.baseFee + extra) / 1000) * 1000;
}

/* Fallback presets only if GPS & map cannot be used */
const OUTSIDE_SHIP_TIERS = [
  { id: 'd1', km: 0.8, label: 'Dưới 1 km (~0.8 km)', fee: 10000 },
  { id: 'd2', km: 1.5, label: 'Khoảng 1.5 km (TT. Thường Tín)', fee: 13000 },
  { id: 'd3', km: 3.0, label: 'Khoảng 3 km', fee: 20000 },
  { id: 'd4', km: 5.0, label: 'Khoảng 5 km', fee: 30000 },
  { id: 'd5', km: 7.0, label: 'Khoảng 7 km', fee: 40000 }
];

const STALLS = [
  { id: 'all', name: 'Tất cả quầy' },
  { id: 'q1', name: 'Quầy Bếp Cơm & Mặn', short: 'Quầy Cơm' },
  { id: 'q2', name: 'Quầy Bún & Phở nóng', short: 'Quầy Bún/Phở' },
  { id: 'q3', name: 'Quầy Bánh mì & Ăn vặt', short: 'Quầy Ăn vặt' },
  { id: 'q4', name: 'Coffee Shop & Cake', short: 'Coffee & Cake' }
];

const CATEGORIES = [
  { id: 'all', name: 'Tất cả' },
  { id: 'today', name: 'Thực đơn hôm nay' },
  { id: 'com-bun', name: 'Cơm & Bún' },
  { id: 'banh-mi', name: 'Bánh mì & Xôi' },
  { id: 'an-vat', name: 'Ăn vặt' },
  { id: 'do-uong', name: 'Đồ uống & Bánh' },
  { id: 'chay', name: 'Món chay' }
];

const PICKUP_SLOTS = [
  { id: 'now', label: 'Giao / Nhận ngay (~10 phút)' },
  { id: '09:15', label: 'Ra chơi sáng (09:15)' },
  { id: '11:30', label: 'Giờ trưa ca 1 (11:30)' },
  { id: '12:15', label: 'Giờ trưa ca 2 (12:15)' },
  { id: '15:00', label: 'Ra chơi chiều (15:00)' }
];

const PROMO_CODES = {
  CTECH10: { type: 'percent', value: 10, max: 15000, desc: 'Giảm 10% (tối đa 15.000đ)' },
  SINHVIEN10: { type: 'percent', value: 10, max: 15000, desc: 'Giảm 10% (tối đa 15.000đ)' },
  CANTEEN5K: { type: 'fixed', value: 5000, minOrder: 25000, desc: 'Giảm 5.000đ cho đơn từ 25.000đ' }
};

const OPTION_SETS = {
  rice: [
    {
      key: 'portion',
      title: 'Khẩu phần',
      type: 'single',
      required: true,
      choices: [
        { label: 'Phần tiêu chuẩn', price: 0, default: true },
        { label: 'Phần lớn (thêm cơm & đồ ăn)', price: 8000 }
      ]
    },
    {
      key: 'toppings',
      title: 'Topping gọi thêm',
      type: 'multi',
      required: false,
      choices: [
        { label: 'Trứng ốp la', price: 6000 },
        { label: 'Chả lụa / Chả trứng', price: 7000 },
        { label: 'Thêm cơm trắng', price: 5000 },
        { label: 'Chén canh rong biển', price: 5000 }
      ]
    }
  ],
  noodle: [
    {
      key: 'portion',
      title: 'Chọn tô',
      type: 'single',
      required: true,
      choices: [
        { label: 'Tô thường', price: 0, default: true },
        { label: 'Tô đặc biệt (thêm thịt)', price: 10000 }
      ]
    },
    {
      key: 'toppings',
      title: 'Ăn kèm thêm',
      type: 'multi',
      required: false,
      choices: [
        { label: 'Quẩy giòn (2 cái)', price: 5000 },
        { label: 'Trứng chần', price: 6000 },
        { label: 'Thêm bún / bánh phở', price: 5000 }
      ]
    }
  ],
  banhmi: [
    {
      key: 'style',
      title: 'Độ cay',
      type: 'single',
      required: true,
      choices: [
        { label: 'Không cay', price: 0 },
        { label: 'Ít cay vừa ăn', price: 0, default: true },
        { label: 'Cay nhiều', price: 0 }
      ]
    },
    {
      key: 'toppings',
      title: 'Nhân thêm',
      type: 'multi',
      required: false,
      choices: [
        { label: 'Thêm trứng ốp la', price: 6000 },
        { label: 'Thêm chả lụa', price: 6000 },
        { label: 'Thêm phô mai lát', price: 5000 }
      ]
    }
  ],
  snack: [
    {
      key: 'portion',
      title: 'Kích cỡ',
      type: 'single',
      required: true,
      choices: [
        { label: 'Phần vừa', price: 0, default: true },
        { label: 'Phần nhóm (gấp rưỡi)', price: 10000 }
      ]
    },
    {
      key: 'sauce',
      title: 'Gia vị / Sốt',
      type: 'single',
      required: true,
      choices: [
        { label: 'Sốt cay ngọt vừa', price: 0, default: true },
        { label: 'Không cay', price: 0 },
        { label: 'Thêm tương ớt & mayonnaise', price: 2000 }
      ]
    }
  ],
  drink: [
    {
      key: 'temp',
      title: 'Nhiệt độ',
      type: 'single',
      required: true,
      choices: [
        { label: 'Đá lạnh', price: 0, default: true },
        { label: 'Nóng ấm', price: 0 }
      ]
    },
    {
      key: 'sugar',
      title: 'Mức đường',
      type: 'single',
      required: true,
      choices: [
        { label: '100% đường', price: 0 },
        { label: '70% đường (vừa uống)', price: 0, default: true },
        { label: '50% đường', price: 0 },
        { label: 'Ít / không đường', price: 0 }
      ]
    },
    {
      key: 'toppings',
      title: 'Topping thêm',
      type: 'multi',
      required: false,
      choices: [
        { label: 'Trân châu đen', price: 5000 },
        { label: 'Thạch trái cây', price: 5000 },
        { label: 'Kem muối', price: 6000 }
      ]
    }
  ]
};

function todayISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

const INITIAL_DISHES = [
  /* ===== MÓN ĂN CĂNG TIN ===== */
  {
    id: 'd1',
    name: 'Cơm tấm sườn bì chả',
    group: 'food',
    category: 'com-bun',
    stall: 'q1',
    price: 35000,
    prepTime: 5,
    rating: 4.9,
    orders: 245,
    art: 'com-tam',
    optionSet: 'rice',
    badges: [{ text: 'Bán chạy', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Sườn nướng mật ong, bì thính, chả trứng hấp kèm mỡ hành và đồ chua tươi ngon mỗi trưa.'
  },
  {
    id: 'd2',
    name: 'Cơm gà xối mỡ giòn',
    group: 'food',
    category: 'com-bun',
    stall: 'q1',
    price: 38000,
    prepTime: 6,
    rating: 4.8,
    orders: 198,
    art: 'com-ga',
    optionSet: 'rice',
    badges: [{ text: 'Hôm nay', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Đùi gà chiên giòn rụm, cơm rang tỏi vàng tơi ăn kèm dưa leo và nước tương tỏi ớt.'
  },
  {
    id: 'd3',
    name: 'Phở bò tái nạm',
    group: 'food',
    category: 'com-bun',
    stall: 'q2',
    price: 38000,
    prepTime: 4,
    rating: 4.9,
    orders: 212,
    art: 'pho-bo',
    optionSet: 'noodle',
    badges: [{ text: 'Món nóng', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Nước dùng hầm xương bò thanh ngọt, thịt bò tái mềm, bánh phở dai nhẹ thơm hành ngò.'
  },
  {
    id: 'd4',
    name: 'Bún bò Huế đặc biệt',
    group: 'food',
    category: 'com-bun',
    stall: 'q2',
    price: 40000,
    prepTime: 5,
    rating: 4.7,
    orders: 164,
    art: 'bun-bo',
    optionSet: 'noodle',
    badges: [{ text: 'Cay nhẹ', type: 'spicy' }],
    isDailySpecial: false,
    inStock: true,
    desc: 'Nước lèo sả ớt đậm đà, bắp bò thái lát, chả cua và rau sống trụng sạch.'
  },
  {
    id: 'd5',
    name: 'Bánh mì thịt nướng đặc biệt',
    group: 'food',
    category: 'banh-mi',
    stall: 'q3',
    price: 22000,
    prepTime: 3,
    rating: 4.8,
    orders: 289,
    art: 'banh-mi',
    optionSet: 'banhmi',
    badges: [{ text: 'Nhanh nhất', type: 'new' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Bánh mì nóng giòn kẹp thịt nướng sả, pate béo, đồ chua giòn và rau ngò tươi.'
  },
  {
    id: 'd6',
    name: 'Xôi mặn chả lụa lạp xưởng',
    group: 'food',
    category: 'banh-mi',
    stall: 'q3',
    price: 20000,
    prepTime: 2,
    rating: 4.7,
    orders: 175,
    art: 'xoi-man',
    optionSet: 'banhmi',
    badges: [{ text: 'Bữa sáng', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Xôi nếp dẻo thơm mỡ hành, chà bông, lạp xưởng, chả lụa và trứng cút.'
  },
  {
    id: 'd7',
    name: 'Gà rán sốt cay ngọt',
    group: 'food',
    category: 'an-vat',
    stall: 'q3',
    price: 28000,
    prepTime: 5,
    rating: 4.9,
    orders: 230,
    art: 'ga-ran',
    optionSet: 'snack',
    badges: [{ text: 'Mới', type: 'new' }, { text: 'Cay', type: 'spicy' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Gà viên giòn phủ sốt cay ngọt kiểu Hàn, rắc mè rang và hành lá.'
  },
  {
    id: 'd8',
    name: 'Bánh tráng trộn sa tế',
    group: 'food',
    category: 'an-vat',
    stall: 'q3',
    price: 18000,
    prepTime: 3,
    rating: 4.6,
    orders: 192,
    art: 'banh-trang',
    optionSet: 'snack',
    badges: [{ text: 'Ăn vặt', type: 'spicy' }],
    isDailySpecial: false,
    inStock: true,
    desc: 'Bánh tráng dẻo trộn xoài xanh, khô bò, trứng cút, rau răm, đậu phộng rang.'
  },
  {
    id: 'd9',
    name: 'Cơm chay thập cẩm đậu hũ',
    group: 'food',
    category: 'chay',
    stall: 'q1',
    price: 30000,
    prepTime: 4,
    rating: 4.8,
    orders: 118,
    art: 'com-chay',
    optionSet: 'rice',
    badges: [{ text: 'Món chay', type: 'veg' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Đậu hũ kho nấm đông cô đậm vị, cải thìa xào tỏi chay kèm chén canh rau củ.'
  },

  /* ===== ĐỒ UỐNG THỰC TẾ — COFFEE SHOP & CAKE (CTECH CANTEEN) ===== */
  {
    id: 'dr1',
    name: 'Trà thái',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 11000,
    prepTime: 2,
    rating: 4.9,
    orders: 340,
    art: 'tra-thai',
    optionSet: 'drink',
    badges: [{ text: 'Giá sinh viên', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Trà thái đỏ mát lạnh, béo thơm nhẹ vị sữa — món bán chạy nhất quầy Coffee Shop & Cake.'
  },
  {
    id: 'dr2',
    name: 'Trà chanh',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 11000,
    prepTime: 2,
    rating: 4.8,
    orders: 318,
    art: 'tra-chanh',
    optionSet: 'drink',
    badges: [{ text: 'Giải nhiệt', type: 'veg' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Trà chanh tươi thanh mát, chua ngọt hài hòa cực hợp giờ ra chơi.'
  },
  {
    id: 'dr3',
    name: 'Sữa nhài nóng',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 22000,
    prepTime: 3,
    rating: 4.8,
    orders: 142,
    art: 'sua-dau',
    optionSet: 'drink',
    badges: [{ text: 'Đồ nóng', type: 'new' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Trà hoa nhài ủ thơm nhẹ hòa cùng sữa béo ấm áp, dễ chịu cho buổi sáng.'
  },
  {
    id: 'dr4',
    name: 'Sữa thái xanh nóng',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 22000,
    prepTime: 3,
    rating: 4.7,
    orders: 128,
    art: 'sua-dau',
    optionSet: 'drink',
    badges: [{ text: 'Đồ nóng', type: 'veg' }],
    isDailySpecial: false,
    inStock: true,
    desc: 'Hương trà thái xanh thơm dịu pha sữa nóng sánh mịn.'
  },
  {
    id: 'dr5',
    name: 'Cacao Cafe',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 27000,
    prepTime: 3,
    rating: 4.9,
    orders: 186,
    art: 'cafe',
    optionSet: 'drink',
    badges: [{ text: 'Yêu thích', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Sự kết hợp đậm đà giữa cà phê rang mộc và bột cacao nguyên chất.'
  },
  {
    id: 'dr6',
    name: 'Cacao muối nóng',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 27000,
    prepTime: 3,
    rating: 4.9,
    orders: 175,
    art: 'ca-cao',
    optionSet: 'drink',
    badges: [{ text: 'Bán chạy', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Cacao nóng phủ lớp kem muối mặn ngọt béo ngậy rất cuốn.'
  },
  {
    id: 'dr7',
    name: 'Caffe hạnh nhân',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 27000,
    prepTime: 3,
    rating: 4.8,
    orders: 134,
    art: 'cafe',
    optionSet: 'drink',
    badges: [{ text: 'Thơm béo', type: 'new' }],
    isDailySpecial: false,
    inStock: true,
    desc: 'Cà phê thơm quyện vị bùi béo của siro hạnh nhân rang.'
  },
  {
    id: 'dr8',
    name: 'Sữa chua mứt vải',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 27000,
    prepTime: 2,
    rating: 4.8,
    orders: 156,
    art: 'tra-dao',
    optionSet: 'drink',
    badges: [{ text: 'Tươi mát', type: 'new' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Sữa chua đánh mịn kết hợp mứt vải thơm ngọt thanh.'
  },
  {
    id: 'dr9',
    name: 'Sữa chua matcha',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 27000,
    prepTime: 2,
    rating: 4.8,
    orders: 149,
    art: 'sua-dau',
    optionSet: 'drink',
    badges: [{ text: 'Đẹp da', type: 'veg' }],
    isDailySpecial: false,
    inStock: true,
    desc: 'Sữa chua chua dịu hòa quyện bột matcha xanh mát đậm vị.'
  },
  {
    id: 'dr10',
    name: 'Sữa tươi trân châu',
    group: 'drink',
    category: 'do-uong',
    stall: 'q4',
    price: 27000,
    prepTime: 2,
    rating: 4.9,
    orders: 265,
    art: 'tra-sua',
    optionSet: 'drink',
    badges: [{ text: 'Bán chạy', type: 'hot' }],
    isDailySpecial: true,
    inStock: true,
    desc: 'Sữa tươi thanh mát kèm trân châu đường đen dẻo mềm nấu mới mỗi ngày.'
  }
];

const COMBOS = [
  {
    id: 'cb1',
    name: 'Combo Ra Chơi Tiết Kiệm',
    desc: 'Bánh mì thịt nướng + Trà chanh / Trà thái',
    price: 29000,
    originalPrice: 33000,
    art: 'banh-mi',
    stall: 'q3',
    prepTime: 4,
    itemsLabel: '1× Bánh mì thịt nướng, 1× Trà thái'
  },
  {
    id: 'cb2',
    name: 'Combo Bữa Trưa CTECH',
    desc: 'Cơm tấm sườn bì chả + Trà thái mát lạnh',
    price: 42000,
    originalPrice: 46000,
    art: 'com-tam',
    stall: 'q1',
    prepTime: 5,
    itemsLabel: '1× Cơm tấm sườn bì chả, 1× Trà thái'
  },
  {
    id: 'cb3',
    name: 'Combo Tỉnh Táo Giờ Học',
    desc: 'Xôi mặn chả lụa + Cacao Cafe đậm vị',
    price: 42000,
    originalPrice: 47000,
    art: 'cafe',
    stall: 'q4',
    prepTime: 4,
    itemsLabel: '1× Xôi mặn chả lụa, 1× Cacao Cafe'
  }
];

function createSeedOrders() {
  const now = Date.now();
  const day = 86400000;
  return [
    {
      code: 'CT-4812',
      createdAt: now - 14 * 60 * 1000,
      userId: 'u_customer',
      customerName: 'Trần Hoàng Nam',
      customerEmail: 'khachhang@gmail.com',
      customerPhone: '0900000003',
      customerCode: '2210348',
      deliveryMode: 'campus',
      building: 'N01',
      floor: 'Tầng 2',
      room: 'Phòng thực hành máy (CNTT)',
      outsideAddress: '',
      shipTierLabel: '',
      pickupSlot: 'Ra chơi sáng (09:15)',
      paymentMethod: 'vietqr',
      note: 'Để riêng nước mắm',
      status: 'preparing',
      items: [
        { dishId: 'd1', name: 'Cơm tấm sườn bì chả', group: 'food', qty: 1, unitPrice: 41000, summary: 'Phần tiêu chuẩn · +Trứng ốp la', art: 'com-tam' },
        { dishId: 'dr1', name: 'Trà thái', group: 'drink', qty: 1, unitPrice: 11000, summary: 'Đá lạnh · 70% đường', art: 'tra-thai' }
      ],
      subtotal: 52000,
      discount: 5200,
      promoCode: 'CTECH10',
      deliveryFee: 3000,
      total: 49800
    },
    {
      code: 'CT-4815',
      createdAt: now - 5 * 60 * 1000,
      userId: 'u_guest_sample',
      customerName: 'Lê Bảo Trâm',
      customerEmail: 'baotram@gmail.com',
      customerPhone: '0912345678',
      customerCode: '2310892',
      deliveryMode: 'outside',
      building: '',
      floor: '',
      room: '',
      outsideAddress: 'Số 28 Ngõ 12, TT. Thường Tín, Hà Nội',
      shipTierLabel: '1 km – 2 km (TT. Thường Tín)',
      pickupSlot: 'Giờ trưa ca 1 (11:30)',
      paymentMethod: 'cash',
      note: 'Gọi trước khi tới cổng ngõ',
      status: 'pending',
      items: [
        { dishId: 'd3', name: 'Phở bò tái nạm', group: 'food', qty: 1, unitPrice: 38000, summary: 'Tô thường', art: 'pho-bo' },
        { dishId: 'dr6', name: 'Cacao muối nóng', group: 'drink', qty: 1, unitPrice: 27000, summary: 'Nóng ấm · 70% đường', art: 'ca-cao' }
      ],
      subtotal: 65000,
      discount: 0,
      promoCode: '',
      deliveryFee: 15000,
      total: 80000
    },
    /* Historical completed orders for rich Admin revenue analytics */
    {
      code: 'CT-4790',
      createdAt: now - 1 * day - 3600000,
      userId: 'u_customer',
      customerName: 'Trần Hoàng Nam',
      customerEmail: 'khachhang@gmail.com',
      customerPhone: '0900000003',
      customerCode: '2210348',
      deliveryMode: 'campus',
      building: 'N03',
      floor: 'Tầng 1',
      room: 'P.105 - Trưng bày Thiết kế đồ họa',
      outsideAddress: '',
      shipTierLabel: '',
      pickupSlot: 'Giờ trưa ca 1 (11:30)',
      paymentMethod: 'vietqr',
      note: '',
      status: 'completed',
      reviewed: true,
      items: [
        { dishId: 'd2', name: 'Cơm gà xối mỡ giòn', group: 'food', qty: 2, unitPrice: 38000, summary: 'Phần tiêu chuẩn', art: 'com-ga' },
        { dishId: 'dr10', name: 'Sữa tươi trân châu', group: 'drink', qty: 2, unitPrice: 27000, summary: 'Đá lạnh · 70% đường', art: 'tra-sua' }
      ],
      subtotal: 130000,
      discount: 13000,
      promoCode: 'CTECH10',
      deliveryFee: 3000,
      total: 120000
    },
    {
      code: 'CT-4765',
      createdAt: now - 2 * day - 7200000,
      userId: 'u_guest_2',
      customerName: 'Phạm Minh Tuấn',
      customerEmail: 'minhtuan@gmail.com',
      customerPhone: '0977112233',
      customerCode: '2210551',
      deliveryMode: 'pickup',
      building: 'N05',
      floor: 'Tầng 1 (Căng tin)',
      room: 'Nhận tại quầy',
      outsideAddress: '',
      shipTierLabel: '',
      pickupSlot: 'Ra chơi sáng (09:15)',
      paymentMethod: 'wallet',
      note: '',
      status: 'completed',
      items: [
        { dishId: 'd5', name: 'Bánh mì thịt nướng đặc biệt', group: 'food', qty: 3, unitPrice: 22000, summary: 'Ít cay vừa ăn', art: 'banh-mi' },
        { dishId: 'dr2', name: 'Trà chanh', group: 'drink', qty: 3, unitPrice: 11000, summary: 'Đá lạnh · 70% đường', art: 'tra-chanh' }
      ],
      subtotal: 99000,
      discount: 5000,
      promoCode: 'CANTEEN5K',
      deliveryFee: 0,
      total: 94000
    },
    {
      code: 'CT-4740',
      createdAt: now - 3 * day - 5400000,
      userId: 'u_guest_3',
      customerName: 'Đỗ Lan Hương',
      customerEmail: 'lanhuong@gmail.com',
      customerPhone: '0933445566',
      customerCode: '2310112',
      deliveryMode: 'campus',
      building: 'N04',
      floor: 'Tầng 2',
      room: 'Trung tâm Ngoại ngữ (Tầng 2)',
      outsideAddress: '',
      shipTierLabel: '',
      pickupSlot: 'Giờ trưa ca 2 (12:15)',
      paymentMethod: 'vietqr',
      note: '',
      status: 'completed',
      items: [
        { dishId: 'd7', name: 'Gà rán sốt cay ngọt', group: 'food', qty: 2, unitPrice: 28000, summary: 'Phần vừa', art: 'ga-ran' },
        { dishId: 'dr8', name: 'Sữa chua mứt vải', group: 'drink', qty: 1, unitPrice: 27000, summary: 'Đá lạnh', art: 'tra-dao' },
        { dishId: 'dr5', name: 'Cacao Cafe', group: 'drink', qty: 1, unitPrice: 27000, summary: 'Đá lạnh', art: 'cafe' }
      ],
      subtotal: 110000,
      discount: 0,
      promoCode: '',
      deliveryFee: 3000,
      total: 113000
    },
    {
      code: 'CT-4711',
      createdAt: now - 4 * day - 3600000,
      userId: 'u_guest_4',
      customerName: 'Vũ Đức Anh',
      customerEmail: 'ducanh@gmail.com',
      customerPhone: '0966778899',
      customerCode: '2210777',
      deliveryMode: 'outside',
      building: '',
      floor: '',
      room: '',
      outsideAddress: 'Gần cây xăng Thường Tín, QL1A',
      shipTierLabel: 'Dưới 1 km (quanh số 60 QL1A)',
      pickupSlot: 'Ra chơi chiều (15:00)',
      paymentMethod: 'cash',
      note: '',
      status: 'completed',
      items: [
        { dishId: 'd1', name: 'Cơm tấm sườn bì chả', group: 'food', qty: 2, unitPrice: 35000, summary: 'Phần tiêu chuẩn', art: 'com-tam' },
        { dishId: 'dr1', name: 'Trà thái', group: 'drink', qty: 2, unitPrice: 11000, summary: 'Đá lạnh', art: 'tra-thai' }
      ],
      subtotal: 92000,
      discount: 0,
      promoCode: '',
      deliveryFee: 10000,
      total: 102000
    }
  ];
}

function createSeedReviews() {
  const now = Date.now();
  const day = 86400000;
  return [
    {
      id: 'rv1',
      userId: 'u_customer',
      userName: 'Trần Hoàng Nam',
      dishId: 'd1',
      dishName: 'Cơm tấm sườn bì chả',
      orderCode: 'CT-4790',
      rating: 5,
      comment: 'Sườn nướng thơm, ship tới tận phòng thực hành CNTT ở tòa N01 rất nhanh và đồ ăn vẫn còn nóng hổi!',
      createdAt: now - 1 * day
    },
    {
      id: 'rv2',
      userId: 'u_guest_2',
      userName: 'Phạm Minh Tuấn',
      dishId: 'dr1',
      dishName: 'Trà thái',
      orderCode: 'CT-4765',
      rating: 5,
      comment: 'Trà thái chỉ 11k mà ngon chuẩn vị, không bị ngọt gắt. Mình ngày nào học ở N03 cũng gọi!',
      createdAt: now - 2 * day
    },
    {
      id: 'rv3',
      userId: 'u_guest_3',
      userName: 'Đỗ Lan Hương',
      dishId: 'dr6',
      dishName: 'Cacao muối nóng',
      orderCode: 'CT-4740',
      rating: 5,
      comment: 'Trời se lạnh uống cacao muối nóng ở quầy Coffee Shop & Cake quá đỉnh luôn. Lớp kem muối béo mặn vừa vặn.',
      createdAt: now - 3 * day
    },
    {
      id: 'rv4',
      userId: 'u_guest_4',
      userName: 'Vũ Đức Anh',
      dishId: 'd5',
      dishName: 'Bánh mì thịt nướng đặc biệt',
      orderCode: 'CT-4711',
      rating: 4,
      comment: 'Bánh mì giòn, đầy nhân. Giao ra ngoài trường ngay đường QL1A tầm 15 phút là nhận được.',
      createdAt: now - 4 * day
    }
  ];
}
