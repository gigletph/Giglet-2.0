// Gizmo-inspired 3D/claymorphic Gigi the Giglet frog mascot + Raket.PH-inspired Hero Showcase stage

export const ICONS = {
  dash: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="5" rx="1.5"/><rect x="13" y="11" width="8" height="10" rx="1.5"/><rect x="3" y="14" width="8" height="7" rx="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6"/><path d="M16 5a3.5 3.5 0 010 7M18 14c2.5.6 3.5 2.5 3.5 5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
  leaf: '<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19c3-5 6-8 11-11"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  wallet: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M3 7l12-3v3"/><circle cx="17" cy="13.5" r="1"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L16 9.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  out: '<path d="M9 4H5v16h4"/><path d="M16 8l4 4-4 4M20 12H9"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  booth: '<path d="M3 10l2-6h14l2 6"/><path d="M3 10h18v2a3 3 0 01-6 0 3 3 0 01-6 0 3 3 0 01-6 0z"/><path d="M5 14v6h14v-6"/>',
  store: '<path d="M4 9l1-5h14l1 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  megaphone: '<path d="M3 11v2a1 1 0 001 1h3l8 4V6L7 10H4a1 1 0 00-1 1z"/><path d="M18 9a4 4 0 010 6"/>',
  book: '<path d="M4 4h6a3 3 0 013 3v13a2 2 0 00-2-2H4z"/><path d="M20 4h-6a3 3 0 00-3 3v13a2 2 0 012-2h7z"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  food: '<path d="M5 11h14a7 7 0 01-14 0z"/><path d="M8 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/><path d="M12 18v3M8 21h8"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
};

export const ic = (n, c = "") =>
  `<svg class="ico ${c}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

// Gizmo-inspired 3D claymorphic Gigi frog sprite with volumetric shading, glossy eyes, coral glow cheeks & sprout leaf
export const SPRITE_SVG = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
  <radialGradient id="gz-skin" cx="42%" cy="28%" r="72%">
    <stop offset="0%" stop-color="#BAFA5A"/>
    <stop offset="48%" stop-color="#76D12A"/>
    <stop offset="88%" stop-color="#489E1B"/>
    <stop offset="100%" stop-color="#357A12"/>
  </radialGradient>
  <radialGradient id="gz-eye-orb" cx="40%" cy="30%" r="70%">
    <stop offset="0%" stop-color="#C6FD6C"/>
    <stop offset="60%" stop-color="#7AD62E"/>
    <stop offset="100%" stop-color="#4A9E1B"/>
  </radialGradient>
  <radialGradient id="gz-cheek" cx="45%" cy="40%" r="55%">
    <stop offset="0%" stop-color="#FFB1A3"/>
    <stop offset="65%" stop-color="#FF7F70"/>
    <stop offset="100%" stop-color="#EB5D50" stop-opacity="0.85"/>
  </radialGradient>
  <linearGradient id="gz-leaf" x1="0%" y1="0%" x2="100%" y2="100%">
    <stop offset="0%" stop-color="#9AF550"/>
    <stop offset="55%" stop-color="#4AB838"/>
    <stop offset="100%" stop-color="#287A24"/>
  </linearGradient>
  <linearGradient id="gz-belly" x1="0%" y1="0%" x2="0%" y2="100%">
    <stop offset="0%" stop-color="#FFFBE0"/>
    <stop offset="100%" stop-color="#F2DF8A"/>
  </linearGradient>
  <radialGradient id="gz-iris" cx="35%" cy="30%" r="70%">
    <stop offset="0%" stop-color="#293F27"/>
    <stop offset="60%" stop-color="#111C11"/>
    <stop offset="100%" stop-color="#070D07"/>
  </radialGradient>

  <symbol id="frogb" viewBox="0 0 100 100">
    <!-- Crisp dark sculpted silhouette -->
    <g fill="#152C14">
      <circle cx="30" cy="36" r="17"/>
      <circle cx="70" cy="36" r="17"/>
      <path d="M13 59 C11 43 22 33 50 33 C78 33 89 43 87 59 C91 76 77 92 50 92 C23 92 9 76 13 59 Z"/>
    </g>
    <!-- Volumetric 3D skin fill -->
    <circle cx="30" cy="36" r="14" fill="url(#gz-eye-orb)"/>
    <circle cx="70" cy="36" r="14" fill="url(#gz-eye-orb)"/>
    <path d="M16 59 C14 45 24 36 50 36 C76 36 86 45 84 59 C88 73 75 89 50 89 C25 89 12 73 16 59 Z" fill="url(#gz-skin)"/>
    <!-- Claymorphic crown gloss + soft chin bounce -->
    <ellipse cx="50" cy="44" rx="19" ry="5.5" fill="#ECFFB5" opacity="0.42"/>
    <path d="M26 79 Q50 88 74 79" stroke="#BDF968" stroke-width="2.5" fill="none" opacity="0.35" stroke-linecap="round"/>

    <!-- Left 3D glossy eye (blinks) -->
    <g class="gigi-eye-l">
      <circle cx="30" cy="36" r="9.8" fill="#FFFFFF"/>
      <circle cx="30" cy="36" r="9.8" fill="none" stroke="#DCE8D8" stroke-width="1"/>
      <circle cx="31.2" cy="36.6" r="5.8" fill="url(#gz-iris)"/>
      <circle cx="29" cy="34" r="2.3" fill="#FFFFFF"/>
      <circle cx="33.5" cy="39.2" r="1.1" fill="#FFFFFF" opacity="0.92"/>
    </g>
    <!-- Right 3D glossy eye (blinks + winks on hero) -->
    <g class="gigi-eye-r">
      <circle cx="70" cy="36" r="9.8" fill="#FFFFFF"/>
      <circle cx="70" cy="36" r="9.8" fill="none" stroke="#DCE8D8" stroke-width="1"/>
      <circle cx="71.2" cy="36.6" r="5.8" fill="url(#gz-iris)"/>
      <circle cx="69" cy="34" r="2.3" fill="#FFFFFF"/>
      <circle cx="73.5" cy="39.2" r="1.1" fill="#FFFFFF" opacity="0.92"/>
    </g>

    <!-- Plump 3D coral cheeks with specular highlight -->
    <ellipse cx="23.5" cy="61.5" rx="6.8" ry="5.2" fill="url(#gz-cheek)"/>
    <ellipse cx="21.8" cy="59.8" rx="2" ry="1" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 21.8 59.8)"/>
    <ellipse cx="76.5" cy="61.5" rx="6.8" ry="5.2" fill="url(#gz-cheek)"/>
    <ellipse cx="74.8" cy="59.8" rx="2" ry="1" fill="#FFFFFF" opacity="0.45" transform="rotate(-18 74.8 59.8)"/>

    <!-- Dimensional sprout leaf on top-right -->
    <g class="gigi-leaf">
      <path d="M51 20 C57 6 77 5 84 17 C76 27 60 28 51 20 Z" fill="url(#gz-leaf)" stroke="#152C14" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M56 17 C62 11 72 11 78 15" stroke="#D5FF9E" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.75"/>
      <path d="M55 20 Q69 16 80 18" stroke="#152C14" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M83 17 L88 19" stroke="#152C14" stroke-width="2.4" stroke-linecap="round"/>
    </g>
  </symbol>

  <symbol id="frog" viewBox="0 0 100 100">
    <use href="#frogb" width="100" height="100"/>
    <path d="M38 64q12 11 24 0" stroke="#152C14" stroke-width="3.2" fill="none" stroke-linecap="round"/>
  </symbol>
  ${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join("")}
</defs></svg>`;

export function gigi(mood = "happy", acc = "", size = 96) {
  const mouth = {
    happy: '<path d="M38 64q12 11 24 0" stroke="#152C14" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
    sad: '<path d="M40 70q10-9 20 0" stroke="#152C14" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
    wow: '<ellipse cx="50" cy="67" rx="4.5" ry="5.5" fill="#152C14"/>',
    wink: '<path d="M38 64q12 11 24 0" stroke="#152C14" stroke-width="3.2" fill="none" stroke-linecap="round"/>',
  }[mood] || "";

  const badge = {
    cap: '<g transform="translate(69 68) rotate(8)"><circle cx="10" cy="10" r="11" fill="#F6C453" stroke="#152C14" stroke-width="2"/><path d="M4 10l6-3.5 6 3.5-6 3.5z" fill="#152C14"/><path d="M16 10v4" stroke="#152C14" stroke-width="1.5"/></g>',
    hat: '<g transform="translate(69 68)"><circle cx="10" cy="10" r="11" fill="#F6C453" stroke="#152C14" stroke-width="2"/><path d="M5 12h10l-1-5H6z" fill="#4da63b" stroke="#152C14" stroke-width="1.4"/></g>',
    shield: '<g transform="translate(68 66)"><path d="M11 2l8 3v5.5c0 5-3.5 8-8 9.5-4.5-1.5-8-4.5-8-9.5V5z" fill="#F6C453" stroke="#152C14" stroke-width="2"/><path d="M7.5 10.5l2.5 2.5 4.5-4.5" fill="none" stroke="#152C14" stroke-width="2" stroke-linecap="round"/></g>',
    crown: '<g transform="translate(67 65)"><circle cx="12" cy="12" r="12" fill="#FFF3B8" stroke="#152C14" stroke-width="2"/><path d="M5 16L4 8l4.5 3.5L12 6l3.5 5.5L20 8l-1 8z" fill="#F6C453" stroke="#152C14" stroke-width="1.6" stroke-linejoin="round"/></g>',
    star: '<g transform="translate(67 65)"><circle cx="12" cy="12" r="12" fill="#58CC02" stroke="#152C14" stroke-width="2"/><path d="M12 5l2.1 4.4 4.8.7-3.5 3.4.8 4.8-4.2-2.2-4.2 2.2.8-4.8-3.5-3.4 4.8-.7z" fill="#FFE382" stroke="#152C14" stroke-width="1.4" stroke-linejoin="round"/></g>',
  }[acc] || "";

  return `<svg class="gg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="Gigi the Giglet frog mascot"><use href="#frogb" width="100" height="100"/>${mouth}${badge}</svg>`;
}

// Gizmo-style dimensional Hero Showcase with Raket.PH-inspired energetic stage + animated Gigi (blinks, winks, sprout sway, click-to-hop!)
export function heroScene() {
  return `<div class="hero-pond-wrap">
    <svg id="hero-frog-svg" class="scene hero-scene-svg" viewBox="0 0 420 380" role="img" aria-label="Gigi the Giglet frog mascot on a 3D lily pad stage, blinking and winking" tabindex="0">
      <defs>
        <linearGradient id="hs-bg" x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0%" stop-color="#4EBEFA"/>
          <stop offset="52%" stop-color="#8FE0FF"/>
          <stop offset="100%" stop-color="#DDF6FF"/>
        </linearGradient>
        <linearGradient id="hs-night-bg" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stop-color="#0A1B26"/>
          <stop offset="55%" stop-color="#11322B"/>
          <stop offset="100%" stop-color="#194B3A"/>
        </linearGradient>
        <radialGradient id="hs-glow" cx="82%" cy="18%" r="72%">
          <stop offset="0%" stop-color="#FFF7B2" stop-opacity="0.72"/>
          <stop offset="42%" stop-color="#FFE99E" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#8FE0FF" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hs-night-glow" cx="50%" cy="48%" r="54%">
          <stop offset="0%" stop-color="#9CEB9A" stop-opacity="0.24"/>
          <stop offset="60%" stop-color="#2F8F6E" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="#0A1B26" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="hs-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#48CEFA"/>
          <stop offset="55%" stop-color="#259CE0"/>
          <stop offset="100%" stop-color="#156CA8"/>
        </linearGradient>
        <linearGradient id="hs-night-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#195C78" stop-opacity="0.92"/>
          <stop offset="100%" stop-color="#0A2B3F" stop-opacity="0.98"/>
        </linearGradient>
        <linearGradient id="hs-pad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#AEFA5C"/>
          <stop offset="55%" stop-color="#6AC92A"/>
          <stop offset="100%" stop-color="#398515"/>
        </linearGradient>
        <linearGradient id="hs-pad-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#76D645"/>
          <stop offset="60%" stop-color="#3B8F22"/>
          <stop offset="100%" stop-color="#1E5415"/>
        </linearGradient>
        <linearGradient id="hs-sun" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF28A"/>
          <stop offset="55%" stop-color="#FFD048"/>
          <stop offset="100%" stop-color="#F79E1B"/>
        </linearGradient>
        <linearGradient id="hs-sunbeam" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF7BA" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#FFF7BA" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="hs-moon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFBE0"/>
          <stop offset="100%" stop-color="#F6C453"/>
        </linearGradient>
        <linearGradient id="hs-lotus-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFD1E0"/>
          <stop offset="65%" stop-color="#FF8CAF"/>
          <stop offset="100%" stop-color="#EA5884"/>
        </linearGradient>
        <linearGradient id="hs-lotus-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFEBF2"/>
          <stop offset="58%" stop-color="#FFB0C8"/>
          <stop offset="100%" stop-color="#F46E97"/>
        </linearGradient>
        <linearGradient id="hs-lotus-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF5F8"/>
          <stop offset="65%" stop-color="#FFC4D8"/>
          <stop offset="100%" stop-color="#F984A9"/>
        </linearGradient>
        <linearGradient id="hs-lotus-sepal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#7EE24B"/>
          <stop offset="100%" stop-color="#3E9620"/>
        </linearGradient>
        <radialGradient id="hs-firefly-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF59D" stop-opacity="1"/>
          <stop offset="45%" stop-color="#D9FF70" stop-opacity="0.6"/>
          <stop offset="100%" stop-color="#A3F046" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="hs-lid-orb" cx="40%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#C6FD6C"/>
          <stop offset="60%" stop-color="#7AD62E"/>
          <stop offset="100%" stop-color="#4A9E1B"/>
        </radialGradient>
        <clipPath id="sc"><rect width="420" height="380" rx="38"/></clipPath>
      </defs>

      <g clip-path="url(#sc)">
        <!-- Sunny Morning Sky (Light Mode) -->
        <g class="hero-day-only">
          <rect width="420" height="380" fill="url(#hs-bg)"/>
          <circle cx="348" cy="70" r="230" fill="url(#hs-glow)"/>

          <!-- Soft Diagonal Morning Sunbeams -->
          <g opacity="0.72">
            <polygon points="348,70 110,275 180,295" fill="url(#hs-sunbeam)"/>
            <polygon points="348,70 20,200 72,248" fill="url(#hs-sunbeam)"/>
            <polygon points="348,70 245,305 320,305" fill="url(#hs-sunbeam)"/>
          </g>

          <!-- Radiant Morning Sun with Rotating Light Rays -->
          <g class="hero-sun">
            <circle cx="348" cy="70" r="46" fill="#FFF3A1" opacity="0.32"/>
            <g class="hero-sun-rays" stroke="#FFD646" stroke-width="4" stroke-linecap="round">
              ${Array.from({ length: 12 }, (_, idx) => {
                const a = (idx * 30 * Math.PI) / 180;
                const r1 = 33;
                const r2 = idx % 2 === 0 ? 48 : 42;
                const x1 = (348 + Math.cos(a) * r1).toFixed(1);
                const y1 = (70 + Math.sin(a) * r1).toFixed(1);
                const x2 = (348 + Math.cos(a) * r2).toFixed(1);
                const y2 = (70 + Math.sin(a) * r2).toFixed(1);
                return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#152C14" stroke-width="5.6"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#FFD646" stroke-width="3.2"/>`;
              }).join("")}
            </g>
            <circle cx="348" cy="70" r="27" fill="url(#hs-sun)" stroke="#152C14" stroke-width="2.6"/>
            <circle cx="340" cy="62" r="9.5" fill="#FFFCE0" opacity="0.72"/>
          </g>

          <!-- Fluffy Morning Clouds -->
          <g class="hero-cloud" opacity="0.88">
            <path d="M36 112 h78 a13 13 0 0 0 0-26 a18 18 0 0 0-33-9 a15 15 0 0 0-29 7 a14 14 0 0 0-16 28 z" fill="#FFFFFF" stroke="#53B7EA" stroke-width="1.6"/>
          </g>
          <g class="hero-cloud c2" opacity="0.82">
            <path d="M188 74 h64 a10 10 0 0 0 0-20 a14 14 0 0 0-26-7 a11 11 0 0 0-22 5 a11 11 0 0 0-16 22 z" fill="#FFFFFF" stroke="#53B7EA" stroke-width="1.5"/>
          </g>

          <!-- Soft Distant Morning Hills along Horizon -->
          <path d="M-10 250 Q78 196 178 242 Q278 192 430 240 L430 265 L-10 265 Z" fill="#77CF56" stroke="#152C14" stroke-width="2"/>
          <path d="M-10 254 Q115 212 230 248 Q335 208 430 248 L430 270 L-10 270 Z" fill="#54B03C" stroke="#152C14" stroke-width="2"/>

          <!-- Butterfly 1: Warm Coral-Orange Monarch (Left) -->
          <g transform="translate(64 162)">
            <g class="hero-bf-float b1">
              <g class="hero-bf-wings">
                <ellipse cx="-8.5" cy="-5" rx="9" ry="7" fill="#FFB347" stroke="#152C14" stroke-width="1.7" transform="rotate(-24 -8.5 -5)"/>
                <ellipse cx="8.5" cy="-5" rx="9" ry="7" fill="#FFB347" stroke="#152C14" stroke-width="1.7" transform="rotate(24 8.5 -5)"/>
                <ellipse cx="-6.5" cy="4.5" rx="6.2" ry="5" fill="#FF7969" stroke="#152C14" stroke-width="1.5"/>
                <ellipse cx="6.5" cy="4.5" rx="6.2" ry="5" fill="#FF7969" stroke="#152C14" stroke-width="1.5"/>
                <circle cx="-9" cy="-6" r="2" fill="#FFF7C2"/>
                <circle cx="9" cy="-6" r="2" fill="#FFF7C2"/>
              </g>
              <rect x="-1.5" y="-6.5" width="3" height="14" rx="1.5" fill="#152C14"/>
              <path d="M-1 -6.5 Q-4.5 -12 -7 -11 M1 -6.5 Q4.5 -12 7 -11" stroke="#152C14" stroke-width="1.3" fill="none" stroke-linecap="round"/>
            </g>
          </g>

          <!-- Butterfly 2: Berry-Pink & Lavender Butterfly (Upper Mid-Left) -->
          <g transform="translate(154 110) scale(0.84)">
            <g class="hero-bf-float b2">
              <g class="hero-bf-wings">
                <ellipse cx="-8" cy="-5" rx="8.8" ry="6.6" fill="#FF9EC4" stroke="#152C14" stroke-width="1.7" transform="rotate(-22 -8 -5)"/>
                <ellipse cx="8" cy="-5" rx="8.8" ry="6.6" fill="#FF9EC4" stroke="#152C14" stroke-width="1.7" transform="rotate(22 8 -5)"/>
                <ellipse cx="-6" cy="4" rx="5.8" ry="4.6" fill="#C79BFF" stroke="#152C14" stroke-width="1.5"/>
                <ellipse cx="6" cy="4" rx="5.8" ry="4.6" fill="#C79BFF" stroke="#152C14" stroke-width="1.5"/>
                <circle cx="-8.5" cy="-5" r="1.8" fill="#FFFFFF"/>
                <circle cx="8.5" cy="-5" r="1.8" fill="#FFFFFF"/>
              </g>
              <rect x="-1.5" y="-6.5" width="3" height="13.5" rx="1.5" fill="#152C14"/>
              <path d="M-1 -6.5 Q-4 -11.5 -6.5 -10.5 M1 -6.5 Q4 -11.5 6.5 -10.5" stroke="#152C14" stroke-width="1.3" fill="none" stroke-linecap="round"/>
            </g>
          </g>

          <!-- Butterfly 3: Sunny Gold & Sky-Teal Butterfly (Right near Lily) -->
          <g transform="translate(352 178) scale(0.9)">
            <g class="hero-bf-float b3">
              <g class="hero-bf-wings">
                <ellipse cx="-8.5" cy="-5" rx="9" ry="6.8" fill="#FFE066" stroke="#152C14" stroke-width="1.7" transform="rotate(-24 -8.5 -5)"/>
                <ellipse cx="8.5" cy="-5" rx="9" ry="6.8" fill="#FFE066" stroke="#152C14" stroke-width="1.7" transform="rotate(24 8.5 -5)"/>
                <ellipse cx="-6.2" cy="4.2" rx="6" ry="4.8" fill="#6FE3E1" stroke="#152C14" stroke-width="1.5"/>
                <ellipse cx="6.2" cy="4.2" rx="6" ry="4.8" fill="#6FE3E1" stroke="#152C14" stroke-width="1.5"/>
                <circle cx="-9" cy="-5" r="1.9" fill="#FFFFFF"/>
                <circle cx="9" cy="-5" r="1.9" fill="#FFFFFF"/>
              </g>
              <rect x="-1.5" y="-6.5" width="3" height="14" rx="1.5" fill="#152C14"/>
              <path d="M-1 -6.5 Q-4.5 -12 -7 -11 M1 -6.5 Q4.5 -12 7 -11" stroke="#152C14" stroke-width="1.3" fill="none" stroke-linecap="round"/>
            </g>
          </g>
        </g>

        <!-- Night Sky (Dark Mode: Moon + Twinkling Stars + Glowing Fireflies) -->
        <g class="hero-night-only">
          <rect width="420" height="380" fill="url(#hs-night-bg)"/>
          <circle cx="210" cy="185" r="195" fill="url(#hs-night-glow)"/>

          <!-- Twinkling Night Stars -->
          <g fill="#FFF4B8">
            <path class="hero-star" d="M62 66 l3 -8 3 8 8 3 -8 3 -3 8 -3 -8 -8 -3z"/>
            <path class="hero-star s2" d="M168 48 l2.5 -6 2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5z"/>
            <path class="hero-star s3" d="M276 82 l2.5 -6 2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5z"/>
            <circle class="hero-star s2" cx="114" cy="112" r="2.2" opacity="0.8"/>
            <circle class="hero-star" cx="222" cy="70" r="2" opacity="0.75"/>
            <circle class="hero-star s3" cx="386" cy="136" r="2.2" opacity="0.8"/>
            <circle class="hero-star" cx="44" cy="138" r="1.8" opacity="0.65"/>
          </g>

          <!-- Crescent Moon -->
          <g class="hero-moon">
            <circle cx="348" cy="70" r="40" fill="#FFE680" opacity="0.14"/>
            <path d="M356 44 A26 26 0 1 0 374 86 A21 21 0 1 1 356 44 Z" fill="url(#hs-moon)" stroke="#152C14" stroke-width="2.2" stroke-linejoin="round"/>
          </g>

          <!-- Subtle Night Clouds -->
          <g class="hero-cloud" opacity="0.1">
            <rect x="38" y="98" width="82" height="22" rx="11" fill="#C7EBFF"/>
            <circle cx="68" cy="96" r="14" fill="#C7EBFF"/>
          </g>
        </g>

        <!-- Tactile Water Pool Base (Day & Night) -->
        <path class="hero-day-only" d="M-10 250 Q210 228 430 250 L430 390 L-10 390 Z" fill="url(#hs-water)" stroke="#152C14" stroke-width="2.5"/>
        <path class="hero-night-only" d="M-10 250 Q210 228 430 250 L430 390 L-10 390 Z" fill="url(#hs-night-water)" stroke="#0A1A14" stroke-width="2.5"/>
        <ellipse class="hero-rip" cx="210" cy="302" rx="136" ry="39" fill="none" stroke="#9EEFFF" stroke-width="2.2" opacity="0.58"/>
        <ellipse class="hero-rip r2" cx="210" cy="302" rx="136" ry="39" fill="none" stroke="#9EEFFF" stroke-width="2.2" opacity="0.58"/>

        <!-- Companion Right V-Notch Lily Pad & Pointed Teardrop Lotus Bud -->
        <g transform="translate(348 276)">
          <ellipse cx="0" cy="6" rx="42" ry="13" fill="#154A18" opacity="0.45"/>
          <path class="hero-day-only" d="M 39 -2 A 41 12.5 0 1 1 36 -5 L 8 0 Z" fill="url(#hs-pad)" stroke="#152C14" stroke-width="2.2" stroke-linejoin="round"/>
          <path class="hero-night-only" d="M 39 -2 A 41 12.5 0 1 1 36 -5 L 8 0 Z" fill="url(#hs-pad-night)" stroke="#152C14" stroke-width="2.2" stroke-linejoin="round"/>
          <path d="M -25 2 Q -4 1 8 0 M -12 -7 L 6 -1 M -14 7 L 7 2" stroke="#D5FFA6" stroke-width="1.3" fill="none" stroke-linecap="round" opacity="0.62"/>
          <!-- Closed Teardrop Pink Lotus Bud + Green Sepals -->
          <g transform="translate(-5 -5)">
            <ellipse cx="0" cy="4.5" rx="11" ry="3.2" fill="#184C14" opacity="0.28"/>
            <path d="M-9 4 C-13 -8 -6 -21 0 -25 C-3 -14 -3 -3 -2 5 Z" fill="url(#hs-lotus-back)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M9 4 C13 -8 6 -21 0 -25 C3 -14 3 -3 2 5 Z" fill="url(#hs-lotus-back)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M-5.5 5 C-8 -7 -3 -20 0 -25 C3 -20 8 -7 5.5 5 Q0 7 -5.5 5 Z" fill="url(#hs-lotus-front)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M0 3 L0 -16" stroke="#F0729B" stroke-width="1" opacity="0.4" stroke-linecap="round"/>
            <path d="M-10.5 4.2 Q-5.5 -1.5 -1 4.5 Q-6 7 -10.5 4.2 Z" fill="url(#hs-lotus-sepal)" stroke="#152C14" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M10.5 4.2 Q5.5 -1.5 1 4.5 Q6 7 10.5 4.2 Z" fill="url(#hs-lotus-sepal)" stroke="#152C14" stroke-width="1.6" stroke-linejoin="round"/>
          </g>
        </g>

        <!-- 3D Tactile Center Lily Pad Pedestal (Classic V-Notch + Symmetrical Leaf Veins) -->
        <g class="hero-pad">
          <path d="M 318 296 A 116 37 0 1 1 304 281 L 238 296 Z" fill="#1D5417" opacity="0.68" transform="translate(0 7)"/>
          <path class="hero-day-only" d="M 318 296 A 116 37 0 1 1 304 281 L 238 296 Z" fill="url(#hs-pad)" stroke="#152C14" stroke-width="3" stroke-linejoin="round"/>
          <path class="hero-night-only" d="M 318 296 A 116 37 0 1 1 304 281 L 238 296 Z" fill="url(#hs-pad-night)" stroke="#152C14" stroke-width="3" stroke-linejoin="round"/>
          <!-- Full Symmetrical Radiating Leaf Veins & Rim Gloss -->
          <path d="M106 295 Q170 289 235 296 M136 274 Q186 283 234 295 M136 316 Q186 306 235 297 M205 264 Q220 279 234 294 M206 327 Q221 312 235 298 M268 267 Q254 281 238 294 M276 319 Q258 308 239 297 M238 296 L300 282" stroke="#DCFFB8" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.58"/>
          <path d="M104 289 A 109 32 0 0 1 294 277 M109 308 A 109 32 0 0 0 303 308" stroke="#EAFFD0" stroke-width="2.1" fill="none" stroke-linecap="round" opacity="0.44"/>
        </g>

        <!-- Cute Detailed Left V-Notch Lily Pad + Layered Sacred Pink Lotus Blossom -->
        <g transform="translate(76 310)">
          <!-- Water reflection shimmer below the lotus & pad -->
          <g opacity="0.34" stroke-linecap="round" fill="none">
            <path d="M-24 22 L18 22" stroke="#FFD6E6" stroke-width="2.6"/>
            <path d="M-16 28 L12 28" stroke="#FFE98A" stroke-width="2.2"/>
            <path d="M-20 34 L6 34" stroke="#FFD6E6" stroke-width="1.8"/>
          </g>
          <ellipse cx="0" cy="9" rx="52" ry="15" fill="#144418" opacity="0.48"/>
          <path class="hero-day-only" d="M 49 2 A 50 15 0 1 1 46 -4 L 14 3 Z" fill="url(#hs-pad)" stroke="#152C14" stroke-width="2.4" stroke-linejoin="round"/>
          <path class="hero-night-only" d="M 49 2 A 50 15 0 1 1 46 -4 L 14 3 Z" fill="url(#hs-pad-night)" stroke="#152C14" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M-32 3 Q-8 1 12 3 M-20 -6 L8 1 M-18 10 L9 5" stroke="#DCFFB8" stroke-width="1.5" fill="none" stroke-linecap="round" opacity="0.58"/>

          <!-- Layered Sacred Lotus Flower with Pointed Petals, Sepals & Golden Stamen Crown -->
          <g transform="translate(-4 -4) scale(1.16)">
            <ellipse cx="0" cy="6.5" rx="25" ry="6.5" fill="#184C14" opacity="0.28"/>
            <!-- Green Calyx Sepals -->
            <path d="M-21 5 Q-13 -1 -4 4.5 Z" fill="url(#hs-lotus-sepal)" stroke="#152C14" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M21 5 Q13 -1 4 4.5 Z" fill="url(#hs-lotus-sepal)" stroke="#152C14" stroke-width="1.6" stroke-linejoin="round"/>
            <!-- Back Crown Pointed Petals -->
            <path d="M-12 3 C-21 -12 -19 -24 -12 -29 C-5 -21 -2 -10 -4 3 Z" fill="url(#hs-lotus-back)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M12 3 C21 -12 19 -24 12 -29 C5 -21 2 -10 4 3 Z" fill="url(#hs-lotus-back)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M-8 2 C-11 -16 -6 -29 0 -34 C6 -29 11 -16 8 2 Z" fill="url(#hs-lotus-back)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <!-- Golden Lotus Stamen Crown -->
            <ellipse cx="0" cy="-12" rx="9" ry="6.8" fill="#F6B828" stroke="#152C14" stroke-width="1.5"/>
            <circle cx="-5.5" cy="-14.5" r="2.7" fill="#FFE45E" stroke="#152C14" stroke-width="1.2"/>
            <circle cx="0" cy="-16.5" r="3.1" fill="#FFF080" stroke="#152C14" stroke-width="1.2"/>
            <circle cx="5.5" cy="-14.5" r="2.7" fill="#FFE45E" stroke="#152C14" stroke-width="1.2"/>
            <circle cx="-2.8" cy="-11.5" r="2.3" fill="#FFD43B" stroke="#152C14" stroke-width="1.1"/>
            <circle cx="2.8" cy="-11.5" r="2.3" fill="#FFD43B" stroke="#152C14" stroke-width="1.1"/>
            <!-- Wide Fanning Mid-Layer Petals -->
            <path d="M-9 6 C-26 6 -33 -4 -31 -14 C-22 -12 -13 -4 -7 5 Z" fill="url(#hs-lotus-mid)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M9 6 C26 6 33 -4 31 -14 C22 -12 13 -4 7 5 Z" fill="url(#hs-lotus-mid)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M-6 7 C-20 2 -23 -12 -18 -20 C-9 -14 -4 -4 -2 6 Z" fill="url(#hs-lotus-mid)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M6 7 C20 2 23 -12 18 -20 C9 -14 4 -4 2 6 Z" fill="url(#hs-lotus-mid)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <!-- Front Cupped Pointed Petals -->
            <path d="M-2 7 C-14 5 -16 -6 -10 -12 C-3 -7 1 1 2 7 Z" fill="url(#hs-lotus-front)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M2 7 C14 5 16 -6 10 -12 C3 -7 -1 1 -2 7 Z" fill="url(#hs-lotus-front)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M-6.5 7.5 C-9 -1 -4 -9 0 -11.5 C4 -9 9 -1 6.5 7.5 Q0 9.5 -6.5 7.5 Z" fill="url(#hs-lotus-front)" stroke="#152C14" stroke-width="1.8" stroke-linejoin="round"/>
            <path d="M0 5 L0 -7" stroke="#F0729B" stroke-width="1.1" opacity="0.45" stroke-linecap="round"/>
          </g>
        </g>

        <!-- Glowing Fireflies floating around the pond (Dark Mode) -->
        <g class="hero-night-only">
          <g class="hero-firefly f1"><circle cx="94" cy="214" r="14" fill="url(#hs-firefly-glow)"/><circle cx="94" cy="214" r="3.2" fill="#FFF9B0"/></g>
          <g class="hero-firefly f2"><circle cx="332" cy="186" r="13" fill="url(#hs-firefly-glow)"/><circle cx="332" cy="186" r="3" fill="#FFF9B0"/></g>
          <g class="hero-firefly f3"><circle cx="134" cy="146" r="11" fill="url(#hs-firefly-glow)"/><circle cx="134" cy="146" r="2.6" fill="#E3FF8C"/></g>
          <g class="hero-firefly f4"><circle cx="304" cy="252" r="12" fill="url(#hs-firefly-glow)"/><circle cx="304" cy="252" r="2.8" fill="#FFF9B0"/></g>
        </g>

        <!-- Sparkles & Friendly Pond Dragonfly around Gigi (Light Mode) -->
        <g class="hero-day-only hero-spark" fill="#FFF3A1" stroke="#152C14" stroke-width="1.2">
          <path d="M108 164 l3.5 -8.5 3.5 8.5 8.5 3.5 -8.5 3.5 -3.5 8.5 -3.5 -8.5 -8.5 -3.5z"/>
          <path d="M312 146 l2.8 -6.5 2.8 6.5 6.5 2.8 -6.5 2.8 -2.8 6.5 -2.8 -6.5 -6.5 -2.8z"/>
          <path d="M294 218 l2.4 -5.5 2.4 5.5 5.5 2.4 -5.5 2.4 -2.4 5.5 -2.4 -5.5 -5.5 -2.4z"/>
        </g>

        <!-- Dimensional 3D-Shaded Full-Body Gigi Frog -->
        <g class="hero-gigi-bob">
          <!-- Shadow on Lily Pad -->
          <ellipse class="hero-gigi-shadow" cx="210" cy="292" rx="64" ry="12" fill="#153B12" opacity="0.35"/>
          <!-- Hind Legs -->
          <path d="M164 236c-25 2-34 24-24 39 6 9 18 12 27 8" fill="url(#gz-skin)" stroke="#152C14" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M256 236c25 2 34 24 24 39-6 9-18 12-27 8" fill="url(#gz-skin)" stroke="#152C14" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Back Toe Tips -->
          <path d="M138 278c-7 3-5 11 4 10 6 4 14 2 16-3" fill="#6AC924" stroke="#152C14" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M282 278c7 3 5 11-4 10-6 4-14 2-16-3" fill="#6AC924" stroke="#152C14" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          <!-- Chubby Torso & Warm Cream 3D Belly -->
          <ellipse cx="210" cy="249" rx="46" ry="36" fill="url(#gz-skin)" stroke="#152C14" stroke-width="3.2"/>
          <ellipse cx="210" cy="256" rx="27" ry="23" fill="url(#gz-belly)"/>
          <!-- Front Arms + Friendly Wave -->
          <path d="M178 232c-4 19-6 36-8 46-5 3-6 9 1 10 4 4 10 4 13 0 5 1 9-3 6-8-2-10-1-25 2-39" fill="url(#gz-skin)" stroke="#152C14" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <g class="hero-gigi-wave">
            <path d="M242 232c4 19 6 36 8 46 5 3 6 9-1 10-4 4-10 4-13 0-5 1-9-3-6-8 2-10 1-25-2-39" fill="url(#gz-skin)" stroke="#152C14" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </g>

          <!-- 3D-Claymorphic Head (#frogb) + Direct-DOM Closed Eyelid Overlays -->
          <g transform="translate(139 124) scale(1.42)">
            <use href="#frogb" width="100" height="100"/>
            <path d="M38 64q12 11 24 0" stroke="#152C14" stroke-width="3.2" fill="none" stroke-linecap="round"/>
            <g class="hero-blink-l" aria-hidden="true">
              <circle cx="30" cy="36" r="11.6" fill="url(#hs-lid-orb)"/>
              <path d="M20.5 37 Q30 43.5 39.5 37" stroke="#152C14" stroke-width="3.6" fill="none" stroke-linecap="round"/>
            </g>
            <g class="hero-blink-r" aria-hidden="true">
              <circle cx="70" cy="36" r="11.6" fill="url(#hs-lid-orb)"/>
              <path d="M60.5 37 Q70 43.5 79.5 37" stroke="#152C14" stroke-width="3.6" fill="none" stroke-linecap="round"/>
            </g>
            <g class="hero-wink-lid" aria-hidden="true">
              <circle cx="70" cy="36" r="11.8" fill="url(#hs-lid-orb)"/>
              <path d="M60 38.5 Q70 27.5 80 38.5" stroke="#152C14" stroke-width="3.7" fill="none" stroke-linecap="round"/>
              <path d="M78 34.5 L82 32.8" stroke="#152C14" stroke-width="2.4" fill="none" stroke-linecap="round"/>
            </g>
          </g>
        </g>

        <!-- Raket.PH-style Marketplace Floating Badges inside Showcase -->
        <g transform="translate(20 20)">
          <rect width="142" height="34" rx="17" fill="#FFFFFF" stroke="#152C14" stroke-width="2.2"/>
          <circle cx="19" cy="17" r="9" fill="#2F6844"/>
          <path d="M15 17l3 3 5-5.5" stroke="#FFFFFF" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="35" y="21.5" font-family="Plus Jakarta Sans, sans-serif" font-size="12" font-weight="800" fill="#152C14">100% Pay Kept</text>
        </g>

        <g transform="translate(248 318)">
          <rect width="150" height="38" rx="14" fill="#F6C453" stroke="#152C14" stroke-width="2.2"/>
          <text x="75" y="24" text-anchor="middle" font-family="Baloo 2, sans-serif" font-size="15" font-weight="800" fill="#152C14">₱65+ / hr · Safe</text>
        </g>

        <!-- Crisp Tactile Frame Border -->
        <rect x="2" y="2" width="416" height="376" rx="36" fill="none" stroke="#152C14" stroke-width="3.5"/>
      </g>
    </svg>
    <div class="hero-frog-hint" aria-hidden="true">✨ Tap Gigi!</div>
    <div class="hero-frog-tip" id="hero-frog-tip" aria-live="polite" aria-hidden="true"></div>
    <div class="hero-live-ticker" id="hero-live-ticker" aria-live="polite"></div>
  </div>`;
}
