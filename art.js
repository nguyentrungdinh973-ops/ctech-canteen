/* ============================================================
   CANTEEN SỐ — Bespoke Editorial Food Artwork & VietQR Renderer
   Zero external image dependencies — crisp at any screen DPI
   ============================================================ */

function renderHeroArt() {
  return `
  <svg viewBox="0 0 420 340" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="hglow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFD4A3" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#FFD4A3" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="tableGrad" x1="0" y1="220" x2="420" y2="340" gradientUnits="userSpaceOnUse">
        <stop stop-color="#D99B66"/>
        <stop offset="1" stop-color="#A8693B"/>
      </linearGradient>
    </defs>
    <!-- Ambient Glow -->
    <circle cx="210" cy="175" r="155" fill="url(#hglow)"/>

    <!-- Tray / Table Surface -->
    <rect x="24" y="218" width="372" height="104" rx="28" fill="url(#tableGrad)" opacity="0.96"/>
    <rect x="34" y="226" width="352" height="88" rx="22" fill="#E8B480" opacity="0.28"/>

    <!-- Tall Peach Iced Tea (Right Back) -->
    <g transform="translate(278 48)">
      <ellipse cx="44" cy="196" rx="34" ry="9" fill="#5D3117" opacity="0.28"/>
      <path d="M16 44L23 190C23.5 196 28 200 34 200H54C60 200 64.5 196 65 190L72 44H16Z" fill="#FF9E44" opacity="0.92"/>
      <path d="M16 44L23 190C23.5 196 28 200 34 200H45V44H16Z" fill="#FFD185" opacity="0.4"/>
      <path fill="none" d="M16 44L23 190C23.5 196 28 200 34 200H54C60 200 64.5 196 65 190L72 44H16Z" stroke="#FFF6EB" stroke-width="2.5" opacity="0.8"/>
      <!-- Dome lid -->
      <path d="M14 44C14 26 27 16 44 16C61 16 74 26 74 44H14Z" fill="#FFF8F0" fill-opacity="0.38" stroke="#FFF8F0" stroke-width="2"/>
      <!-- Straw -->
      <path fill="none" d="M47 42L56 2" stroke="#2D7A4D" stroke-width="6" stroke-linecap="round"/>
      <!-- Ice & Peach Slices -->
      <rect x="27" y="92" width="17" height="17" rx="4" transform="rotate(-14 27 92)" fill="#FFF5E8" opacity="0.72"/>
      <rect x="44" y="120" width="18" height="18" rx="4" transform="rotate(18 44 120)" fill="#FFF5E8" opacity="0.72"/>
      <circle cx="38" cy="150" r="14" fill="#F2741F"/>
      <circle cx="38" cy="150" r="11" fill="#FFB347"/>
      <path fill="none" d="M51 74C58 65 66 72 62 84" stroke="#E05A2B" stroke-width="6" stroke-linecap="round"/>
      <!-- Lemongrass -->
      <path fill="none" d="M29 180L36 46" stroke="#85C76F" stroke-width="4" stroke-linecap="round"/>
      <ellipse cx="44" cy="10" rx="5" ry="2" fill="#FFF"/>
    </g>

    <!-- Steaming Pho Bowl (Center Back) -->
    <g transform="translate(86 88)">
      <ellipse cx="102" cy="162" rx="82" ry="18" fill="#4A2511" opacity="0.32"/>
      <!-- Steam wisps -->
      <path fill="none" d="M68 38C64 26 74 18 70 4" stroke="#FFE9D1" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/>
      <path fill="none" d="M102 32C98 18 110 12 105 -2" stroke="#FFE9D1" stroke-width="3.2" stroke-linecap="round" opacity="0.8"/>
      <path fill="none" d="M134 38C130 26 140 20 136 8" stroke="#FFE9D1" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
      <!-- Bowl Outer -->
      <path d="M12 72C12 130 50 162 102 162C154 162 192 130 192 72H12Z" fill="#FFF8F0"/>
      <path fill="none" d="M18 96C26 132 58 156 102 156C146 156 178 132 186 96" stroke="#E85D2A" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
      <ellipse cx="102" cy="72" rx="90" ry="26" fill="#E9DFD3"/>
      <!-- Rich Broth -->
      <ellipse cx="102" cy="73" rx="81" ry="21" fill="#C97C36"/>
      <ellipse cx="102" cy="74" rx="74" ry="17" fill="#DD974B"/>
      <!-- Noodles -->
      <path fill="none" d="M46 74C64 64 90 80 112 71C130 63 148 76 160 72" stroke="#FFF4D9" stroke-width="5" stroke-linecap="round"/>
      <path fill="none" d="M54 80C76 70 98 86 122 76C140 69 152 79 158 76" stroke="#FFF4D9" stroke-width="4" stroke-linecap="round"/>
      <!-- Beef slices -->
      <ellipse cx="78" cy="70" rx="18" ry="8" transform="rotate(-10 78 70)" fill="#8E4836"/>
      <ellipse cx="122" cy="69" rx="19" ry="8" transform="rotate(8 122 69)" fill="#A1533E"/>
      <ellipse cx="104" cy="78" rx="15" ry="6" fill="#7D3E2D"/>
      <!-- Herbs & Lime -->
      <circle cx="88" cy="67" r="4" fill="#3B9B56"/>
      <circle cx="96" cy="65" r="3.5" fill="#4BB566"/>
      <circle cx="114" cy="74" r="3.5" fill="#3B9B56"/>
      <circle cx="144" cy="75" r="4" fill="#D93D2B"/>
      <circle cx="62" cy="75" r="3.5" fill="#D93D2B"/>
      <!-- Chopsticks -->
      <path fill="none" d="M126 52L206 10" stroke="#5A331C" stroke-width="5" stroke-linecap="round"/>
      <path fill="none" d="M135 58L212 20" stroke="#754325" stroke-width="4.5" stroke-linecap="round"/>
    </g>

    <!-- Front Left Banh Mi Plate -->
    <g transform="translate(36 202)">
      <ellipse cx="96" cy="86" rx="82" ry="18" fill="#5D3117" opacity="0.28"/>
      <ellipse cx="96" cy="68" rx="82" ry="26" fill="#FFF8F0"/>
      <ellipse cx="96" cy="67" rx="68" ry="19" fill="#EFE4D6"/>
      <!-- Banh Mi Roll -->
      <path d="M32 62C30 40 56 26 96 26C136 26 162 40 160 62C158 76 134 82 96 82C58 82 34 76 32 62Z" fill="#DF9642"/>
      <path d="M40 58C42 44 62 34 96 34C130 34 150 44 152 58" fill="#F2B866"/>
      <!-- Score marks -->
      <path fill="none" d="M62 36L52 46" stroke="#BA6D20" stroke-width="3" stroke-linecap="round"/>
      <path fill="none" d="M92 33L84 44" stroke="#BA6D20" stroke-width="3" stroke-linecap="round"/>
      <path fill="none" d="M124 35L116 45" stroke="#BA6D20" stroke-width="3" stroke-linecap="round"/>
      <!-- Fillings peeking out -->
      <path fill="none" d="M42 63C66 56 126 56 150 63" stroke="#7F3F26" stroke-width="6" stroke-linecap="round"/>
      <path fill="none" d="M46 66C70 60 122 60 146 66" stroke="#47A85C" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 5"/>
      <path fill="none" d="M56 67C74 63 114 63 136 67" stroke="#F47B3B" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="8 8"/>
    </g>

    <!-- Front Right Floating Card Badge -->
    <g transform="translate(216 230)">
      <rect width="192" height="58" rx="16" fill="#FFFBF6" opacity="0.98"/>
      <circle cx="28" cy="29" r="15" fill="#E6F4EC"/>
      <path fill="none" d="M22 29L26 33L34 25" stroke="#237A4B" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="51" y="25" fill="#1F1A17" font-family="Be Vietnam Pro, sans-serif" font-size="11.5" font-weight="800">Đặt xong sau 30s</text>
      <text x="51" y="41" fill="#6E6259" font-family="Be Vietnam Pro, sans-serif" font-size="10" font-weight="500">Khỏi xếp hàng giờ nghỉ</text>
    </g>
  </svg>`;
}

function renderDishArt(artKey) {
  const scenes = {
    'com-tam': `
      <rect width="320" height="240" fill="#FDECE1"/>
      <circle cx="275" cy="40" r="64" fill="#F9D5BE" opacity="0.7"/>
      <circle cx="40" cy="215" r="56" fill="#F7DFC2" opacity="0.7"/>
      <ellipse cx="160" cy="144" rx="112" ry="62" fill="#D9B7A2" opacity="0.4"/>
      <ellipse cx="160" cy="134" rx="108" ry="60" fill="#FFFBF6"/>
      <ellipse cx="160" cy="132" rx="92" ry="49" fill="#F2E7D8"/>
      <!-- Broken Rice Mound -->
      <ellipse cx="145" cy="126" rx="48" ry="30" fill="#FFFDF9"/>
      <ellipse cx="140" cy="120" rx="38" ry="22" fill="#F7F1E6"/>
      <!-- Green Scallion Oil -->
      <circle cx="136" cy="116" r="3.5" fill="#3B9B56"/>
      <circle cx="146" cy="122" r="3" fill="#4BB566"/>
      <circle cx="128" cy="124" r="2.8" fill="#3B9B56"/>
      <!-- Grilled Pork Chop -->
      <path d="M128 118C130 92 162 82 194 90C220 96 232 118 220 138C210 156 176 158 152 146C136 138 126 130 128 118Z" fill="#9E4A24"/>
      <path d="M138 118C142 98 166 90 192 96C212 100 220 116 210 132C202 144 176 146 156 138C142 132 136 126 138 118Z" fill="#BD612F"/>
      <path fill="none" d="M150 104L204 118M146 118L198 132M158 132L186 140" stroke="#753314" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
      <!-- Sunny Fried Egg -->
      <path d="M88 122C80 112 92 96 108 98C122 100 132 110 128 122C126 132 112 136 100 134C92 132 92 126 88 122Z" fill="#FFFFFF"/>
      <circle cx="109" cy="116" r="11" fill="#F5A623"/>
      <circle cx="105" cy="112" r="3.5" fill="#FFE29E"/>
      <!-- Cha Trung -->
      <rect x="122" y="144" width="38" height="22" rx="6" transform="rotate(-8 122 144)" fill="#F3BA4E"/>
      <rect x="122" y="144" width="38" height="7" rx="3.5" transform="rotate(-8 122 144)" fill="#E09422"/>
      <!-- Cucumber & Tomato -->
      <circle cx="98" cy="152" r="11" fill="#4BA85B"/>
      <circle cx="98" cy="152" r="7.5" fill="#BCE8BE"/>
      <circle cx="116" cy="160" r="11" fill="#E34B35"/>
      <circle cx="116" cy="160" r="7" fill="#F77965"/>
      <!-- Pickled Carrot -->
      <path fill="none" d="M180 156C192 150 202 154 206 162" stroke="#F47B2B" stroke-width="4" stroke-linecap="round"/>
      <path fill="none" d="M174 162C188 158 196 162 200 168" stroke="#FFF2E0" stroke-width="3.5" stroke-linecap="round"/>
      <!-- Fish Sauce Dip Bowl -->
      <circle cx="256" cy="184" r="24" fill="#FFFBF6"/>
      <circle cx="256" cy="184" r="17" fill="#D97324"/>
      <circle cx="251" cy="180" r="2.5" fill="#E33B2B"/>
      <circle cx="261" cy="186" r="2.2" fill="#FFF3D6"/>
    `,
    'com-ga': `
      <rect width="320" height="240" fill="#FFF1DA"/>
      <circle cx="52" cy="48" r="60" fill="#FBE0B4" opacity="0.7"/>
      <circle cx="278" cy="196" r="56" fill="#F5D3A0" opacity="0.65"/>
      <ellipse cx="160" cy="144" rx="112" ry="62" fill="#D8BA92" opacity="0.4"/>
      <ellipse cx="160" cy="134" rx="108" ry="60" fill="#FFFBF6"/>
      <ellipse cx="160" cy="132" rx="92" ry="49" fill="#F5EBDC"/>
      <!-- Golden Garlic Rice -->
      <ellipse cx="122" cy="132" rx="46" ry="30" fill="#F3C45B"/>
      <ellipse cx="118" cy="126" rx="36" ry="22" fill="#FBD87D"/>
      <circle cx="112" cy="118" r="2.5" fill="#FFFFFF" opacity="0.65"/>
      <circle cx="128" cy="124" r="2" fill="#FFFFFF" opacity="0.65"/>
      <!-- Crispy Fried Chicken Thigh -->
      <path d="M148 118C152 94 182 82 212 94C236 104 242 132 222 148C204 162 170 158 154 142C146 134 146 126 148 118Z" fill="#C46A1B"/>
      <path d="M158 116C162 98 186 90 210 100C228 108 232 128 216 140C202 150 176 148 162 134Z" fill="#E08729"/>
      <path fill="none" d="M154 144L138 162" stroke="#F7ECE0" stroke-width="10" stroke-linecap="round"/>
      <!-- Crispy highlights -->
      <circle cx="182" cy="108" r="5" fill="#F4B254"/>
      <circle cx="204" cy="118" r="6" fill="#F4B254"/>
      <circle cx="192" cy="134" r="4.5" fill="#F4B254"/>
      <!-- Lettuce & Cucumber & Tomato -->
      <path d="M84 152C76 142 90 132 100 142C110 134 122 144 114 154C104 162 92 162 84 152Z" fill="#47A85C"/>
      <circle cx="118" cy="164" r="11" fill="#4BA85B"/>
      <circle cx="118" cy="164" r="7.5" fill="#C3ECC5"/>
      <circle cx="138" cy="168" r="10.5" fill="#E34B35"/>
      <circle cx="138" cy="168" r="6.8" fill="#F88371"/>
      <!-- Soy Dip -->
      <circle cx="258" cy="182" r="22" fill="#FFFBF6"/>
      <circle cx="258" cy="182" r="15" fill="#5E3019"/>
      <circle cx="254" cy="179" r="2.2" fill="#E84A2F"/>
    `,
    'pho-bo': `
      <rect width="320" height="240" fill="#E8F2EB"/>
      <circle cx="272" cy="48" r="60" fill="#D0E6D7" opacity="0.8"/>
      <circle cx="48" cy="200" r="52" fill="#DCE9DF" opacity="0.8"/>
      <!-- Bowl Shadow -->
      <ellipse cx="160" cy="142" rx="94" ry="70" fill="#6F8C78" opacity="0.28"/>
      <!-- White Ceramic Bowl (Top-down) -->
      <circle cx="160" cy="126" r="88" fill="#FFFDF9"/>
      <circle cx="160" cy="126" r="82" fill="none" stroke="#E85D2A" stroke-width="3.5" opacity="0.7"/>
      <!-- Aromatic Broth -->
      <circle cx="160" cy="126" r="74" fill="#CE8439"/>
      <circle cx="160" cy="126" r="66" fill="#DE9A4B"/>
      <!-- Noodles swirl -->
      <path fill="none" d="M108 118C128 96 168 100 198 116C212 124 202 150 176 154C144 160 118 148 114 132" stroke="#FFF6E2" stroke-width="7" stroke-linecap="round"/>
      <path fill="none" d="M122 136C140 120 172 118 190 134" stroke="#FFF6E2" stroke-width="5.5" stroke-linecap="round"/>
      <path fill="none" d="M124 112C146 128 174 110 190 120" stroke="#FFF6E2" stroke-width="5" stroke-linecap="round"/>
      <!-- Tender Beef Slices -->
      <ellipse cx="132" cy="108" rx="22" ry="12" transform="rotate(-18 132 108)" fill="#8F4334"/>
      <ellipse cx="184" cy="106" rx="20" ry="11" transform="rotate(15 184 106)" fill="#A3513E"/>
      <ellipse cx="136" cy="148" rx="19" ry="10" transform="rotate(10 136 148)" fill="#7E392B"/>
      <!-- Green Onions, Herbs & Chili -->
      <circle cx="158" cy="122" r="5" fill="#2E964E"/>
      <circle cx="168" cy="116" r="4.5" fill="#46B868"/>
      <circle cx="152" cy="130" r="4" fill="#46B868"/>
      <circle cx="176" cy="134" r="4.5" fill="#2E964E"/>
      <circle cx="118" cy="128" r="4" fill="#FFFFFF" opacity="0.8"/>
      <circle cx="194" cy="142" r="4.5" fill="#D93829"/>
      <circle cx="144" cy="116" r="3.5" fill="#D93829"/>
      <!-- Lime Wedge on side -->
      <path d="M244 172C258 164 274 174 268 190C258 198 242 188 244 172Z" fill="#5CB85C"/>
      <path d="M249 175C258 170 268 177 264 186" fill="#C9F0A1"/>
    `,
    'bun-bo': `
      <rect width="320" height="240" fill="#FDE8E2"/>
      <circle cx="52" cy="54" r="58" fill="#F9CDC0" opacity="0.7"/>
      <circle cx="272" cy="200" r="56" fill="#F7D2C6" opacity="0.7"/>
      <ellipse cx="160" cy="142" rx="94" ry="70" fill="#BA7B69" opacity="0.25"/>
      <!-- Bowl -->
      <circle cx="160" cy="126" r="88" fill="#FFFDF9"/>
      <circle cx="160" cy="126" r="81" fill="none" stroke="#C6362F" stroke-width="3.5" opacity="0.65"/>
      <!-- Rich Red-Orange Lemongrass Broth -->
      <circle cx="160" cy="126" r="74" fill="#C94B26"/>
      <circle cx="160" cy="126" r="65" fill="#E0622F"/>
      <!-- Oil shimmer -->
      <circle cx="122" cy="96" r="5" fill="#FFA45B" opacity="0.6"/>
      <circle cx="198" cy="150" r="4" fill="#FFA45B" opacity="0.6"/>
      <!-- Thick Bun Noodles -->
      <path d="M110 124C132 104 176 106 202 126C212 134 198 156 168 158C136 160 112 146 110 124Z" fill="#FFF8EE" opacity="0.9"/>
      <path fill="none" d="M118 128C144 114 174 118 194 134" stroke="#E0622F" stroke-width="4" opacity="0.4"/>
      <!-- Beef Shank & Pork Ham -->
      <ellipse cx="132" cy="112" rx="22" ry="12" transform="rotate(-12 132 112)" fill="#7A3628"/>
      <circle cx="186" cy="114" r="16" fill="#F2DFCF"/>
      <circle cx="186" cy="114" r="13" fill="#E6C8B0"/>
      <circle cx="152" cy="148" r="14" fill="#D9783E"/>
      <!-- Herbs & Purple Cabbage -->
      <path fill="none" d="M114 146C124 140 134 148 128 156" stroke="#9B4D8C" stroke-width="4" stroke-linecap="round"/>
      <circle cx="158" cy="118" r="5" fill="#2E964E"/>
      <circle cx="166" cy="126" r="4.5" fill="#46B868"/>
      <circle cx="144" cy="128" r="4" fill="#3AA85A"/>
      <circle cx="174" cy="142" r="4" fill="#9E1F1A"/>
      <!-- Chopsticks -->
      <path fill="none" d="M196 90L292 26" stroke="#5A331C" stroke-width="5.5" stroke-linecap="round"/>
      <path fill="none" d="M206 100L298 40" stroke="#754325" stroke-width="5" stroke-linecap="round"/>
    `,
    'banh-mi': `
      <rect width="320" height="240" fill="#FDF2E1"/>
      <circle cx="270" cy="48" r="62" fill="#F9DFBA" opacity="0.7"/>
      <circle cx="48" cy="196" r="56" fill="#F7E4C8" opacity="0.8"/>
      <!-- Kraft Paper Wrapper -->
      <path d="M74 176L110 100L248 100L212 192H74Z" fill="#DFC098" opacity="0.55" transform="rotate(-8 160 140)"/>
      <!-- Shadow -->
      <ellipse cx="160" cy="166" rx="108" ry="26" fill="#C49A6C" opacity="0.28"/>
      <!-- Crispy Baguette Back -->
      <path d="M46 130C46 86 92 66 160 66C228 66 274 86 274 130C274 156 232 168 160 168C88 168 46 156 46 130Z" fill="#CE8032"/>
      <!-- Golden Crust Top -->
      <path d="M56 122C60 88 102 72 160 72C218 72 260 88 264 122C264 132 232 136 160 136C88 136 56 132 56 122Z" fill="#ECA94F"/>
      <!-- Crust Slash Marks -->
      <path fill="none" d="M100 78L82 98" stroke="#B76A20" stroke-width="5" stroke-linecap="round"/>
      <path fill="none" d="M148 74L132 95" stroke="#B76A20" stroke-width="5" stroke-linecap="round"/>
      <path fill="none" d="M196 76L180 96" stroke="#B76A20" stroke-width="5" stroke-linecap="round"/>
      <path fill="none" d="M236 86L222 104" stroke="#B76A20" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Rich Fillings Layer -->
      <path fill="none" d="M56 132C94 120 226 120 264 132" stroke="#7A3820" stroke-width="11" stroke-linecap="round"/>
      <path fill="none" d="M62 136C98 126 222 126 258 136" stroke="#42A657" stroke-width="9" stroke-linecap="round" stroke-dasharray="16 8"/>
      <path fill="none" d="M74 139C110 131 210 131 246 139" stroke="#F47A2C" stroke-width="5.5" stroke-linecap="round" stroke-dasharray="14 14"/>
      <path fill="none" d="M84 141C118 135 204 135 236 141" stroke="#FFF4DB" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 18"/>
      <!-- Chili pops -->
      <circle cx="118" cy="136" r="4" fill="#D93226"/>
      <circle cx="186" cy="137" r="4" fill="#D93226"/>
      <!-- Bottom bread lip -->
      <path d="M54 144C90 156 230 156 266 144C264 162 224 170 160 170C96 170 56 162 54 144Z" fill="#DF9642"/>
    `,
    'xoi-man': `
      <rect width="320" height="240" fill="#ECF4E6"/>
      <circle cx="268" cy="52" r="58" fill="#D4E8C6" opacity="0.75"/>
      <ellipse cx="160" cy="148" rx="92" ry="62" fill="#7D966F" opacity="0.25"/>
      <!-- Kraft Bowl + Banana Leaf -->
      <circle cx="160" cy="126" r="82" fill="#C99E6B"/>
      <circle cx="160" cy="126" r="73" fill="#46964B"/>
      <circle cx="160" cy="126" r="64" fill="#5CB25D"/>
      <!-- Sticky Rice -->
      <circle cx="160" cy="126" r="58" fill="#FFF8E8"/>
      <!-- Fried shallots scatter -->
      <ellipse cx="130" cy="112" rx="6" ry="3" transform="rotate(22 130 112)" fill="#A8621E"/>
      <ellipse cx="182" cy="146" rx="6" ry="3" transform="rotate(-15 182 146)" fill="#A8621E"/>
      <!-- Lap Xuong (Chinese Sausage) -->
      <ellipse cx="134" cy="108" rx="16" ry="11" transform="rotate(-24 134 108)" fill="#C43B2E"/>
      <ellipse cx="152" cy="96" rx="15" ry="10" transform="rotate(-14 152 96)" fill="#D6493B"/>
      <!-- Cha Lua slices -->
      <path d="M168 92C194 94 208 112 200 130L166 122Z" fill="#EFE2D0"/>
      <path fill="none" d="M174 102C190 104 198 114 194 124" stroke="#DCC5A8" stroke-width="2.5"/>
      <!-- Pork Floss (Cha Bong) -->
      <circle cx="134" cy="142" r="24" fill="#D99438"/>
      <circle cx="128" cy="136" r="14" fill="#E8AC52"/>
      <!-- Quail Eggs -->
      <ellipse cx="172" cy="150" rx="13" ry="10" fill="#FFFFFF"/>
      <ellipse cx="192" cy="140" rx="12" ry="9" fill="#FFF7EB"/>
      <!-- Scallion Oil -->
      <circle cx="156" cy="124" r="4" fill="#2E8C44"/>
      <circle cx="164" cy="132" r="3.5" fill="#46B35D"/>
      <circle cx="150" cy="134" r="3" fill="#2E8C44"/>
    `,
    'ga-ran': `
      <rect width="320" height="240" fill="#FDE6DC"/>
      <circle cx="52" cy="54" r="60" fill="#FBC9B5" opacity="0.7"/>
      <ellipse cx="160" cy="148" rx="108" ry="52" fill="#BC7D64" opacity="0.25"/>
      <!-- White Takeaway Tray -->
      <rect x="52" y="76" width="216" height="114" rx="22" fill="#FFFBF6"/>
      <rect x="64" y="88" width="192" height="90" rx="16" fill="#F7EAE0"/>
      <!-- Spicy Glazed Chicken Bites -->
      <g>
        <ellipse cx="114" cy="124" rx="30" ry="22" transform="rotate(-12 114 124)" fill="#C93F1E"/>
        <ellipse cx="114" cy="120" rx="24" ry="16" transform="rotate(-12 114 120)" fill="#E3592B"/>
        <ellipse cx="164" cy="112" rx="32" ry="23" transform="rotate(8 164 112)" fill="#BD3819"/>
        <ellipse cx="164" cy="108" rx="26" ry="17" transform="rotate(8 164 108)" fill="#E05226"/>
        <ellipse cx="208" cy="134" rx="30" ry="22" transform="rotate(14 208 134)" fill="#C93F1E"/>
        <ellipse cx="208" cy="130" rx="24" ry="16" transform="rotate(14 208 130)" fill="#E65D2E"/>
        <ellipse cx="144" cy="148" rx="32" ry="22" transform="rotate(-6 144 148)" fill="#B53418"/>
        <ellipse cx="144" cy="144" rx="26" ry="16" transform="rotate(-6 144 144)" fill="#DC4F24"/>
      </g>
      <!-- Sesame Seeds -->
      <circle cx="108" cy="114" r="2.2" fill="#FFF1CE"/>
      <circle cx="122" cy="124" r="2.2" fill="#FFF1CE"/>
      <circle cx="158" cy="104" r="2.2" fill="#FFF1CE"/>
      <circle cx="174" cy="112" r="2.2" fill="#FFF1CE"/>
      <circle cx="204" cy="128" r="2.2" fill="#FFF1CE"/>
      <circle cx="142" cy="142" r="2.2" fill="#FFF1CE"/>
      <circle cx="154" cy="150" r="2.2" fill="#FFF1CE"/>
      <!-- Chopped Green Onions -->
      <circle cx="128" cy="114" r="3.5" fill="#47B55B"/>
      <circle cx="170" cy="122" r="3.5" fill="#2E964E"/>
      <circle cx="192" cy="134" r="3.5" fill="#47B55B"/>
      <circle cx="136" cy="154" r="3.5" fill="#47B55B"/>
      <!-- Wooden Skewer Pick -->
      <path fill="none" d="M180 96L242 52" stroke="#D9A86C" stroke-width="5" stroke-linecap="round"/>
    `,
    'banh-trang': `
      <rect width="320" height="240" fill="#FCF0DC"/>
      <circle cx="272" cy="48" r="58" fill="#F8DDB0" opacity="0.7"/>
      <ellipse cx="160" cy="144" rx="90" ry="66" fill="#C49E68" opacity="0.25"/>
      <!-- Mixing Bowl -->
      <circle cx="160" cy="126" r="82" fill="#FFFBF6"/>
      <circle cx="160" cy="126" r="72" fill="#F5E6D0"/>
      <!-- Rice Paper Strips -->
      <path fill="none" d="M110 118C136 96 168 134 202 108" stroke="#FFF9EE" stroke-width="9" stroke-linecap="round"/>
      <path fill="none" d="M112 142C144 116 174 162 208 134" stroke="#F9EAD4" stroke-width="9" stroke-linecap="round"/>
      <!-- Green Mango Shreds -->
      <path fill="none" d="M126 102L152 118M166 138L192 156M116 132L144 146" stroke="#9ED158" stroke-width="4.5" stroke-linecap="round"/>
      <!-- Dried Beef Jerky -->
      <path fill="none" d="M148 96L176 112M128 152L158 140M176 122L204 136" stroke="#9E2F21" stroke-width="5.5" stroke-linecap="round"/>
      <!-- Quail Eggs -->
      <ellipse cx="132" cy="118" rx="12" ry="9" fill="#FFFFFF"/>
      <ellipse cx="184" cy="110" rx="12" ry="9" fill="#FFFFFF"/>
      <!-- Peanuts -->
      <circle cx="152" cy="126" r="4.5" fill="#D19852"/>
      <circle cx="164" cy="134" r="4.5" fill="#D19852"/>
      <circle cx="142" cy="158" r="4.5" fill="#D19852"/>
      <!-- Rau ram herbs -->
      <circle cx="174" cy="150" r="5" fill="#2E8C44"/>
      <circle cx="122" cy="144" r="4.5" fill="#46B35D"/>
      <!-- Kumquat -->
      <circle cx="212" cy="166" r="11" fill="#F09A24"/>
      <circle cx="212" cy="166" r="7" fill="#FFD261"/>
    `,
    'tra-dao': `
      <rect width="320" height="240" fill="#FFF0DB"/>
      <circle cx="72" cy="58" r="70" fill="#FFD9A8" opacity="0.65"/>
      <circle cx="268" cy="196" r="60" fill="#FFE4BF" opacity="0.7"/>
      <ellipse cx="160" cy="204" rx="54" ry="12" fill="#C98A4B" opacity="0.25"/>
      <!-- Cup Body -->
      <path d="M114 66L124 196C124.5 203 130 208 137 208H183C190 208 195.5 203 196 196L206 66H114Z" fill="#F28A2E"/>
      <path d="M114 66L124 196C124.5 203 130 208 137 208H160V66H114Z" fill="#FFC266" opacity="0.5"/>
      <!-- Liquid gradient shimmer -->
      <path fill="none" d="M114 66L124 196C124.5 203 130 208 137 208H183C190 208 195.5 203 196 196L206 66H114Z" stroke="#FFFFFF" stroke-width="3" opacity="0.8"/>
      <!-- Lid -->
      <path d="M110 66C110 42 132 28 160 28C188 28 210 42 210 66H110Z" fill="#FFFFFF" fill-opacity="0.5" stroke="#FFFFFF" stroke-width="2.5"/>
      <!-- Straw -->
      <path fill="none" d="M164 62L180 12" stroke="#237A4B" stroke-width="7.5" stroke-linecap="round"/>
      <!-- Ice cubes -->
      <rect x="130" y="92" width="24" height="24" rx="5" transform="rotate(-12 130 92)" fill="#FFF7EB" opacity="0.72"/>
      <rect x="162" y="122" width="24" height="24" rx="5" transform="rotate(14 162 122)" fill="#FFF7EB" opacity="0.72"/>
      <!-- Orange Slice -->
      <circle cx="148" cy="162" r="21" fill="#E8621E"/>
      <circle cx="148" cy="162" r="16.5" fill="#FFB84D"/>
      <path fill="none" d="M148 145V179M131 162H165" stroke="#FFE6B8" stroke-width="2"/>
      <!-- Peach Slices -->
      <path fill="none" d="M174 86C188 74 200 84 192 100" stroke="#F4A236" stroke-width="8" stroke-linecap="round"/>
      <!-- Lemongrass Stalk -->
      <path fill="none" d="M138 194L150 68" stroke="#6FBF5C" stroke-width="5" stroke-linecap="round"/>
    `,
    'tra-sua': `
      <rect width="320" height="240" fill="#F4E7DA"/>
      <circle cx="256" cy="54" r="64" fill="#E8D2BD" opacity="0.7"/>
      <circle cx="58" cy="198" r="56" fill="#EAD7C5" opacity="0.7"/>
      <ellipse cx="160" cy="204" rx="52" ry="12" fill="#7D5435" opacity="0.25"/>
      <!-- Cup -->
      <path d="M116 66L125 196C125.5 203 131 208 138 208H182C189 208 194.5 203 195 196L204 66H116Z" fill="#E8C9A4"/>
      <!-- Tiger Stripe Brown Sugar Swirls -->
      <path fill="none" d="M123 116C146 130 172 104 199 124" stroke="#6D3718" stroke-width="7" stroke-linecap="round" opacity="0.65"/>
      <path fill="none" d="M126 146C150 162 174 134 196 154" stroke="#5A2B12" stroke-width="8" stroke-linecap="round" opacity="0.7"/>
      <path fill="none" d="M116 66L125 196C125.5 203 131 208 138 208H182C189 208 194.5 203 195 196L204 66H116Z" stroke="#FFFFFF" stroke-width="3" opacity="0.8"/>
      <!-- Lid & Cream Foam Top -->
      <path d="M116 66H204V82C188 90 132 90 116 82V66Z" fill="#FFF9F2" opacity="0.9"/>
      <rect x="110" y="58" width="100" height="10" rx="5" fill="#4A2B19"/>
      <!-- Big Boba Straw -->
      <path fill="none" d="M156 58L166 12" stroke="#E85D2A" stroke-width="11" stroke-linecap="round"/>
      <!-- Glossy Tapioca Pearls -->
      <g fill="#2E1A10">
        <circle cx="136" cy="194" r="7.5"/>
        <circle cx="152" cy="196" r="7.5"/>
        <circle cx="168" cy="195" r="7.5"/>
        <circle cx="184" cy="193" r="7.5"/>
        <circle cx="144" cy="182" r="7"/>
        <circle cx="160" cy="183" r="7.5"/>
        <circle cx="176" cy="181" r="7"/>
        <circle cx="151" cy="170" r="6.5"/>
      </g>
      <g fill="#FFFFFF" opacity="0.45">
        <circle cx="134" cy="192" r="2"/>
        <circle cx="150" cy="194" r="2"/>
        <circle cx="166" cy="193" r="2"/>
        <circle cx="182" cy="191" r="2"/>
      </g>
    `,
    'com-chay': `
      <rect width="320" height="240" fill="#E6F4EA"/>
      <circle cx="268" cy="48" r="60" fill="#CBEAD4" opacity="0.75"/>
      <circle cx="50" cy="200" r="56" fill="#D5EFDC" opacity="0.75"/>
      <ellipse cx="160" cy="144" rx="112" ry="62" fill="#779E82" opacity="0.25"/>
      <ellipse cx="160" cy="134" rx="108" ry="60" fill="#FFFDF9"/>
      <ellipse cx="160" cy="132" rx="92" ry="49" fill="#EDF3EC"/>
      <!-- White Rice -->
      <ellipse cx="122" cy="128" rx="44" ry="29" fill="#FFFFFF"/>
      <ellipse cx="122" cy="122" rx="34" ry="20" fill="#F5F7F3"/>
      <circle cx="118" cy="118" r="2.2" fill="#2E3B31"/>
      <circle cx="126" cy="124" r="2.2" fill="#2E3B31"/>
      <circle cx="112" cy="126" r="2.2" fill="#2E3B31"/>
      <!-- Braised Golden Tofu Squares -->
      <rect x="166" y="96" width="28" height="24" rx="6" fill="#C97C26"/>
      <rect x="168" y="98" width="24" height="18" rx="4" fill="#EBA63B"/>
      <rect x="196" y="108" width="28" height="24" rx="6" fill="#BA6E1E"/>
      <rect x="198" y="110" width="24" height="18" rx="4" fill="#E39B32"/>
      <!-- Bok Choy Greens -->
      <path d="M158 148C168 134 196 132 214 146C202 162 174 166 158 148Z" fill="#2D8A4E"/>
      <path fill="none" d="M168 148C178 140 194 140 204 147" stroke="#BCE8C5" stroke-width="5" stroke-linecap="round"/>
      <!-- Shiitake Mushroom -->
      <ellipse cx="192" cy="160" rx="14" ry="9" fill="#6E4427"/>
      <ellipse cx="192" cy="158" rx="10" ry="6" fill="#8C5936"/>
      <!-- Carrot Slices -->
      <circle cx="136" cy="160" r="10" fill="#F07B2D"/>
      <circle cx="152" cy="166" r="9" fill="#F79B4D"/>
      <!-- Clear Soup Bowl -->
      <circle cx="256" cy="182" r="23" fill="#FFFDF9"/>
      <circle cx="256" cy="182" r="16" fill="#DDF0C9"/>
      <circle cx="252" cy="180" r="3.5" fill="#4BA85B"/>
      <circle cx="261" cy="185" r="3" fill="#F07B2D"/>
    `,
    'sua-dau': `
      <rect width="320" height="240" fill="#EBF6EC"/>
      <circle cx="64" cy="54" r="64" fill="#CFEBD3" opacity="0.7"/>
      <ellipse cx="160" cy="204" rx="52" ry="12" fill="#6F9A75" opacity="0.25"/>
      <!-- Clear Glass -->
      <path d="M118 68L126 196C126.5 203 132 208 139 208H181C188 208 193.5 203 194 196L202 68H118Z" fill="#EFF7E4"/>
      <path d="M118 82H202L194 196C193.5 203 188 208 181 208H139C132 208 126.5 203 126 196L118 82Z" fill="#F9F4DF"/>
      <path fill="none" d="M118 68L126 196C126.5 203 132 208 139 208H181C188 208 193.5 203 194 196L202 68H118Z" stroke="#FFFFFF" stroke-width="3"/>
      <!-- Pandan Leaves -->
      <path fill="none" d="M148 168C144 128 156 84 186 26" stroke="#3D9C52" stroke-width="8" stroke-linecap="round"/>
      <path fill="none" d="M136 144C138 112 146 76 164 34" stroke="#62BF72" stroke-width="5" stroke-linecap="round"/>
      <!-- Ice cubes -->
      <rect x="134" y="106" width="22" height="22" rx="5" transform="rotate(-10 134 106)" fill="#FFFFFF" opacity="0.8"/>
      <rect x="160" y="138" width="22" height="22" rx="5" transform="rotate(14 160 138)" fill="#FFFFFF" opacity="0.8"/>
    `,
    'tra-thai': `
      <rect width="320" height="240" fill="#FDE9DA"/>
      <circle cx="268" cy="54" r="64" fill="#F8CFB0" opacity="0.7"/>
      <ellipse cx="160" cy="204" rx="52" ry="12" fill="#B56A36" opacity="0.25"/>
      <path d="M114 66L124 196C124.5 203 130 208 137 208H183C190 208 195.5 203 196 196L206 66H114Z" fill="#E36E24"/>
      <path d="M114 66L124 196C124.5 203 130 208 137 208H160V66H114Z" fill="#F5A155" opacity="0.45"/>
      <path d="M118 82H202V104C182 114 138 114 118 104V82Z" fill="#FFF7EC" opacity="0.75"/>
      <path fill="none" d="M114 66L124 196C124.5 203 130 208 137 208H183C190 208 195.5 203 196 196L206 66H114Z" stroke="#FFFFFF" stroke-width="3" opacity="0.85"/>
      <path d="M110 66C110 42 132 28 160 28C188 28 210 42 210 66H110Z" fill="#FFFFFF" fill-opacity="0.48" stroke="#FFFFFF" stroke-width="2.5"/>
      <path fill="none" d="M162 62L178 12" stroke="#2F5D3A" stroke-width="7.5" stroke-linecap="round"/>
      <rect x="132" y="122" width="22" height="22" rx="5" transform="rotate(-12 132 122)" fill="#FFF5E8" opacity="0.65"/>
      <rect x="164" y="148" width="22" height="22" rx="5" transform="rotate(14 164 148)" fill="#FFF5E8" opacity="0.65"/>
    `,
    'tra-chanh': `
      <rect width="320" height="240" fill="#EFF7DD"/>
      <circle cx="62" cy="52" r="64" fill="#D8EDAE" opacity="0.7"/>
      <ellipse cx="160" cy="204" rx="52" ry="12" fill="#829954" opacity="0.24"/>
      <path d="M114 66L124 196C124.5 203 130 208 137 208H183C190 208 195.5 203 196 196L206 66H114Z" fill="#E6C545"/>
      <path d="M114 66L124 196C124.5 203 130 208 137 208H160V66H114Z" fill="#F9E57F" opacity="0.55"/>
      <path fill="none" d="M114 66L124 196C124.5 203 130 208 137 208H183C190 208 195.5 203 196 196L206 66H114Z" stroke="#FFFFFF" stroke-width="3" opacity="0.88"/>
      <circle cx="146" cy="148" r="21" fill="#4BA845"/>
      <circle cx="146" cy="148" r="16.5" fill="#C4EE88"/>
      <circle cx="176" cy="108" r="18" fill="#F0B424"/>
      <circle cx="176" cy="108" r="13.5" fill="#FFE785"/>
      <path fill="none" d="M162 62L178 12" stroke="#2F5D3A" stroke-width="7.5" stroke-linecap="round"/>
      <rect x="132" y="92" width="22" height="22" rx="5" transform="rotate(-10 132 92)" fill="#FFFFFF" opacity="0.72"/>
    `,
    'ca-cao': `
      <rect width="320" height="240" fill="#F1E6DC"/>
      <circle cx="264" cy="52" r="62" fill="#E1CEBE" opacity="0.7"/>
      <ellipse cx="160" cy="196" rx="68" ry="15" fill="#63402A" opacity="0.28"/>
      <path d="M104 92H216L204 176C202 188 192 196 180 196H140C128 196 118 188 116 176L104 92Z" fill="#FFFDF9"/>
      <path d="M210 112C236 112 242 152 208 158" stroke="#FFFDF9" stroke-width="14" stroke-linecap="round" fill="none"/>
      <ellipse cx="160" cy="96" rx="52" ry="14" fill="#6B3D24"/>
      <ellipse cx="160" cy="93" rx="46" ry="11" fill="#F7EFE5"/>
      <path fill="none" d="M140 66C136 52 146 46 142 32" stroke="#C9B29E" stroke-width="3.5" stroke-linecap="round"/>
      <path fill="none" d="M164 62C160 46 172 40 168 24" stroke="#C9B29E" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="152" cy="93" r="3" fill="#6B3D24"/>
      <circle cx="168" cy="90" r="2.5" fill="#6B3D24"/>
      <circle cx="160" cy="97" r="2" fill="#6B3D24"/>
    `,
    'cafe': `
      <rect width="320" height="240" fill="#ECE4DC"/>
      <circle cx="56" cy="50" r="64" fill="#D9CBC0" opacity="0.7"/>
      <ellipse cx="160" cy="202" rx="56" ry="13" fill="#4D3324" opacity="0.28"/>
      <path d="M114 70L124 194C124.5 201 130 206 137 206H183C190 206 195.5 201 196 194L206 70H114Z" fill="#59331C"/>
      <path d="M116 116H204L196 194C195.5 201 190 206 183 206H137C130 206 124.5 201 124 194L116 116Z" fill="#8C532E"/>
      <path d="M114 70H206V88C186 98 134 98 114 88V70Z" fill="#F2E2CC"/>
      <path fill="none" d="M114 70L124 194C124.5 201 130 206 137 206H183C190 206 195.5 201 196 194L206 70H114Z" stroke="#FFFFFF" stroke-width="3" opacity="0.82"/>
      <rect x="132" y="102" width="22" height="22" rx="5" transform="rotate(-12 132 102)" fill="#FFF5E8" opacity="0.68"/>
      <rect x="164" y="136" width="22" height="22" rx="5" transform="rotate(14 164 136)" fill="#FFF5E8" opacity="0.62"/>
      <path fill="none" d="M162 66L178 14" stroke="#E8A817" stroke-width="7.5" stroke-linecap="round"/>
    `
  };

  const inner = scenes[artKey] || scenes['com-tam'];
  return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
}

/* Deterministic stylized QR SVG for demo VietQR display */
function renderDemoQR(seedText) {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const size = 21;
  const cells = [];

  const isFinder = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) continue;
      hash = Math.imul(hash ^ (r * 31 + c * 17), 16777619) >>> 0;
      if ((hash % 100) < 48) {
        cells.push(`<rect x="${c + 2}" y="${r + 2}" width="1" height="1" rx="0.18" fill="#1F1A17"/>`);
      }
    }
  }

  const finder = (x, y) => `
    <rect x="${x}" y="${y}" width="7" height="7" rx="1.2" fill="#1F1A17"/>
    <rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="0.7" fill="#FFFFFF"/>
    <rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="0.5" fill="#E85D2A"/>
  `;

  return `
    <svg viewBox="0 0 25 25" xmlns="http://www.w3.org/2000/svg">
      <rect width="25" height="25" fill="#FFFFFF"/>
      ${finder(2, 2)}
      ${finder(16, 2)}
      ${finder(2, 16)}
      ${cells.join('')}
    </svg>
  `;
}
