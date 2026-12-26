import React, { useMemo, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import LiquidDrag from '../ui/LiquidDrag.jsx';

const svgToDataUrl = (innerSvg, isDark, width = 960, height = 460) => {
  const faceTop = isDark ? '#1e293b' : '#ffffff';
  const faceBottom = isDark ? '#0b1220' : '#eef4ff';
  const depthBase = isDark ? '#020617' : '#b8c7e0';
  const depthRim = isDark ? '#334155' : '#dbe6f7';

  const sharedDefs = `
    <defs>
      <linearGradient id="slabFace" x1="0" y1="0" x2="0.2" y2="1">
        <stop offset="0%" stop-color="${faceTop}"/>
        <stop offset="100%" stop-color="${faceBottom}"/>
      </linearGradient>
      <linearGradient id="slabEdge" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${depthRim}"/>
        <stop offset="100%" stop-color="${depthBase}"/>
      </linearGradient>
      <linearGradient id="glassShine" x1="0" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="${isDark ? '0.18' : '0.68'}"/>
        <stop offset="42%" stop-color="#ffffff" stop-opacity="0.04"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="orbGold" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#fef3c7"/>
        <stop offset="40%" stop-color="#fbbf24"/>
        <stop offset="100%" stop-color="#b45309"/>
      </radialGradient>
      <radialGradient id="orbRose" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#ffe4e6"/>
        <stop offset="45%" stop-color="#fb7185"/>
        <stop offset="100%" stop-color="#be123c"/>
      </radialGradient>
      <radialGradient id="orbIndigo" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#e0e7ff"/>
        <stop offset="45%" stop-color="#6366f1"/>
        <stop offset="100%" stop-color="#312e81"/>
      </radialGradient>
      <radialGradient id="orbEmerald" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#d1fae5"/>
        <stop offset="45%" stop-color="#10b981"/>
        <stop offset="100%" stop-color="#065f46"/>
      </radialGradient>
      <radialGradient id="orbCyan" cx="32%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#cffafe"/>
        <stop offset="45%" stop-color="#06b6d4"/>
        <stop offset="100%" stop-color="#155e75"/>
      </radialGradient>
      <linearGradient id="goldBar" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fde68a"/>
        <stop offset="45%" stop-color="#f59e0b"/>
        <stop offset="100%" stop-color="#b45309"/>
      </linearGradient>
      <linearGradient id="indigoBar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#818cf8"/>
        <stop offset="100%" stop-color="#4f46e5"/>
      </linearGradient>
      <linearGradient id="roseBar" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#fb7185"/>
        <stop offset="100%" stop-color="#e11d48"/>
      </linearGradient>
      <linearGradient id="emeraldBar" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#34d399"/>
        <stop offset="100%" stop-color="#059669"/>
      </linearGradient>
      <linearGradient id="cyanBar" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#22d3ee"/>
        <stop offset="100%" stop-color="#0284c7"/>
      </linearGradient>
      <linearGradient id="metalChassis" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e2e8f0"/>
        <stop offset="50%" stop-color="#94a3b8"/>
        <stop offset="100%" stop-color="#475569"/>
      </linearGradient>
      <linearGradient id="vipDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1e293b"/>
        <stop offset="55%" stop-color="#0f172a"/>
        <stop offset="100%" stop-color="#020617"/>
      </linearGradient>
      <linearGradient id="amberBento" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#451a03' : '#fffbeb'}"/>
        <stop offset="100%" stop-color="${isDark ? '#271002' : '#fde68a'}"/>
      </linearGradient>
      <linearGradient id="roseBento" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#4c0519' : '#fff1f2'}"/>
        <stop offset="100%" stop-color="${isDark ? '#26030d' : '#fecdd3'}"/>
      </linearGradient>
      <linearGradient id="indigoBento" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#1e1b4b' : '#eef2ff'}"/>
        <stop offset="100%" stop-color="${isDark ? '#0f172a' : '#c7d2fe'}"/>
      </linearGradient>
      <linearGradient id="skyBento" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#0c4a6e' : '#f0f9ff'}"/>
        <stop offset="100%" stop-color="${isDark ? '#082f49' : '#bae6fd'}"/>
      </linearGradient>
      <linearGradient id="emeraldBento" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#064e3b' : '#ecfdf5'}"/>
        <stop offset="100%" stop-color="${isDark ? '#022c22' : '#a7f3d0'}"/>
      </linearGradient>
      <linearGradient id="violetBento" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${isDark ? '#2e1065' : '#f5f3ff'}"/>
        <stop offset="100%" stop-color="${isDark ? '#170838' : '#ddd6fe'}"/>
      </linearGradient>
      <pattern id="blueprintDots" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="2" cy="2" r="1.4" fill="${isDark ? '#38bdf8' : '#0284c7'}" opacity="0.34"/>
      </pattern>
      <clipPath id="coupleCardClip">
        <rect x="175" y="45" width="610" height="156" rx="30"/>
      </clipPath>
    </defs>
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${sharedDefs}<g transform="translate(${width / 2} ${height / 2}) scale(1.14) translate(${-width / 2} ${-height / 2})">${innerSvg}</g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

function buildFeatureItems(isDark) {
  const divider = isDark ? '#334155' : '#cbd5e1';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  const sansFont = "font-family='system-ui, -apple-system, sans-serif'";
  const serifFont = "font-family='Georgia, Times New Roman, serif'";
  const monoFont = "font-family='ui-monospace, SFMono-Regular, Menlo, monospace'";
  const roundFont = "font-family='Trebuchet MS, Avenir Next, sans-serif'";

  return [
    {
      title: 'Couple Cards',
      fontFamily: "'Outfit', sans-serif",
      fontWeight: 800,
      letterSpacing: '-4px',
      background: isDark ? '#14243b' : '#dbeafe',
      color: isDark ? '#f8fafc' : '#0f2342',
      imageScale: 1.1,
      alt: '3D Claymorphic Couple Card connecting Raghavendra and Lakshmi Devi above tilted Karthik and Pallavi capsules',
      image: svgToDataUrl(
        `
        <!-- Style 1: Tactile 3D Claymorphic Tree Diorama + Floating Gems & Sparkle Stars -->
        <!-- Left 3D Faceted Heart Gem -->
        <g transform="rotate(-14 118 148)">
          <path d="M118 168 C118 168 94 152 94 136 C94 127 101 121 109 121 C114 121 117 124 118 127 C119 124 122 121 127 121 C135 121 142 127 142 136 C142 152 118 168 118 168 Z" fill="#9f1239"/>
          <path d="M118 162 C118 162 94 146 94 130 C94 121 101 115 109 115 C114 115 117 118 118 121 C119 118 122 115 127 115 C135 115 142 121 142 130 C142 146 118 162 118 162 Z" fill="url(#orbRose)" stroke="#ffffff" stroke-width="2"/>
        </g>
        <!-- Right 3D Golden 4-Point Twinkle Star -->
        <path d="M846 112 L853 132 L873 139 L853 146 L846 166 L839 146 L819 139 L839 132 Z" fill="#b45309"/>
        <path d="M846 106 L853 126 L873 133 L853 140 L846 160 L839 140 L819 133 L839 126 Z" fill="url(#goldBar)" stroke="#ffffff" stroke-width="1.5"/>
        <!-- Bottom Rose Diamond -->
        <polygon points="480,350 494,366 480,382 466,366" fill="url(#orbGold)" stroke="#ffffff" stroke-width="1.5"/>

        <rect x="175" y="59" width="610" height="156" rx="30" fill="#4338ca"/>
        <rect x="175" y="45" width="610" height="156" rx="30" fill="url(#indigoBento)" stroke="#818cf8" stroke-width="2.5"/>
        <g clip-path="url(#coupleCardClip)">
          <rect x="175" y="45" width="305" height="12" fill="url(#indigoBar)"/>
          <rect x="480" y="45" width="305" height="12" fill="url(#roseBar)"/>
          <path d="M175 45 L510 45 L390 201 L175 201 Z" fill="url(#glassShine)"/>
        </g>
        <line x1="480" y1="57" x2="480" y2="201" stroke="${divider}" stroke-width="2"/>

        <circle cx="242" cy="126" r="33" fill="url(#orbGold)"/>
        <ellipse cx="232" cy="111" rx="13" ry="7.5" transform="rotate(-25 232 111)" fill="#ffffff" opacity="0.5"/>
        <circle cx="242" cy="118" r="9" fill="#fffbeb"/>
        <path d="M226 144 C226 133 258 133 258 144" fill="#fffbeb"/>
        <text x="288" y="120" fill="${textMain}" font-size="22" font-weight="800" ${sansFont}>Raghavendra</text>
        <text x="288" y="148" fill="${textMuted}" font-size="16" font-weight="600" ${sansFont}>b. 1948 • Patriarch</text>

        <circle cx="548" cy="126" r="33" fill="url(#orbRose)"/>
        <ellipse cx="538" cy="111" rx="13" ry="7.5" transform="rotate(-25 538 111)" fill="#ffffff" opacity="0.5"/>
        <circle cx="548" cy="118" r="9" fill="#fff1f2"/>
        <path d="M532 144 C532 133 564 133 564 144" fill="#fff1f2"/>
        <text x="594" y="120" fill="${textMain}" font-size="22" font-weight="800" ${sansFont}>Lakshmi Devi</text>
        <text x="594" y="148" fill="${textMuted}" font-size="16" font-weight="600" ${sansFont}>b. 1953 • Matriarch</text>

        <circle cx="480" cy="131" r="24" fill="#b45309" opacity="0.5"/>
        <circle cx="480" cy="126" r="24" fill="url(#goldBar)" stroke="#ffffff" stroke-width="2.5"/>
        <path d="M480 137 C480 137 466 128 466 120 C466 115 470 112 474.5 112 C477.5 112 479.5 114 480 116 C480.5 114 482.5 112 485.5 112 C490 112 494 115 494 120 C494 128 480 137 480 137 Z" fill="#ffffff"/>

        <path d="M480 215 L480 264 M295 264 L665 264 M295 264 L295 304 M665 264 L665 304" fill="none" stroke="url(#goldBar)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="480" cy="264" r="7.5" fill="url(#orbGold)" stroke="#ffffff" stroke-width="2"/>

        <g transform="rotate(-3 295 346)">
          <rect x="180" y="314" width="230" height="84" rx="24" fill="#312e81"/>
          <rect x="180" y="302" width="230" height="84" rx="24" fill="url(#skyBento)" stroke="#60a5fa" stroke-width="2.5"/>
          <circle cx="228" cy="344" r="20" fill="url(#orbIndigo)"/>
          <circle cx="228" cy="339" r="6" fill="#eef2ff"/>
          <path d="M217 354 C217 347 239 347 239 354" fill="#eef2ff"/>
          <text x="262" y="351" fill="${textMain}" font-size="22" font-weight="800" ${sansFont}>Karthik</text>
        </g>

        <g transform="rotate(3 665 346)">
          <rect x="550" y="314" width="230" height="84" rx="24" fill="#065f46"/>
          <rect x="550" y="302" width="230" height="84" rx="24" fill="url(#emeraldBento)" stroke="#34d399" stroke-width="2.5"/>
          <circle cx="598" cy="344" r="20" fill="url(#orbEmerald)"/>
          <circle cx="598" cy="339" r="6" fill="#ecfdf5"/>
          <path d="M587 354 C587 347 609 347 609 354" fill="#ecfdf5"/>
          <text x="632" y="351" fill="${textMain}" font-size="22" font-weight="800" ${sansFont}>Pallavi</text>
        </g>
      `,
        isDark
      ),
    },
    {
      title: 'Varasa Finder',
      fontFamily: "'Bricolage Grotesque', sans-serif",
      fontWeight: 800,
      letterSpacing: '-3px',
      background: isDark ? '#241a3d' : '#e4dcfa',
      color: isDark ? '#f8fafc' : '#251748',
      imageScale: 1.1,
      alt: '3D extruded tilted violet and amber prisms comparing Nikhil and Devika in English and Telugu Varasa',
      image: svgToDataUrl(
        `
        <!-- Style 2: Rich Tinted 3D Extruded Tilted Glass Prisms + Mango-Leaf Marigold Accents -->
        <!-- Left Festive Mango-Leaf & Marigold Blossom -->
        <g transform="rotate(-12 112 96)">
          <path d="M90 112 C96 86 120 74 138 72 C132 94 114 112 90 112 Z" fill="url(#emeraldBar)" stroke="#a7f3d0" stroke-width="1.5"/>
          <path d="M112 118 C118 94 142 84 158 84 C150 104 132 118 112 118 Z" fill="url(#emeraldBar)" stroke="#a7f3d0" stroke-width="1.5"/>
          <circle cx="106" cy="84" r="13" fill="url(#orbGold)" stroke="#fef3c7" stroke-width="2"/>
        </g>
        <!-- Right 4-Point Compass Sparkle -->
        <path d="M858 300 L864 322 L886 328 L864 334 L858 356 L852 334 L830 328 L852 322 Z" fill="url(#goldBar)" stroke="#ffffff" stroke-width="1.5"/>

        <rect x="255" y="49" width="450" height="52" rx="26" fill="#312e81"/>
        <rect x="255" y="40" width="450" height="52" rx="26" fill="url(#indigoBar)" stroke="#c7d2fe" stroke-width="2"/>
        <text x="480" y="73" text-anchor="middle" fill="#ffffff" font-size="21" font-weight="800" ${roundFont}>Nikhil ↔ Devika • 3 Steps Path</text>

        <g transform="rotate(-3.2 280 218)">
          <rect x="112" y="140" width="338" height="178" rx="30" fill="#4338ca"/>
          <rect x="112" y="124" width="338" height="178" rx="30" fill="url(#violetBento)" stroke="#818cf8" stroke-width="3"/>
          <rect x="206" y="148" width="150" height="30" rx="15" fill="url(#indigoBar)"/>
          <text x="281" y="168" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" letter-spacing="1.5" ${roundFont}>ENGLISH</text>
          <text x="281" y="234" text-anchor="middle" fill="${isDark ? '#e0e7ff' : '#312e81'}" font-size="30" font-weight="800" ${roundFont}>Maternal Uncle</text>
          <text x="281" y="268" text-anchor="middle" fill="${isDark ? '#a5b4fc' : '#4f46e5'}" font-size="16" font-weight="600" ${roundFont}>Mother's Brother</text>
        </g>

        <g transform="rotate(3.2 680 218)">
          <rect x="510" y="140" width="338" height="178" rx="30" fill="#b45309"/>
          <rect x="510" y="124" width="338" height="178" rx="30" fill="url(#amberBento)" stroke="#f59e0b" stroke-width="3"/>
          <rect x="584" y="148" width="190" height="30" rx="15" fill="url(#goldBar)"/>
          <text x="679" y="168" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="800" letter-spacing="1.5" ${roundFont}>TELUGU VARASA</text>
          <text x="679" y="234" text-anchor="middle" fill="${isDark ? '#fde68a' : '#78350f'}" font-size="28" font-weight="800" ${roundFont}>Mama / Menamama</text>
          <text x="679" y="268" text-anchor="middle" fill="${isDark ? '#fcd34d' : '#b45309'}" font-size="16" font-weight="600" ${roundFont}>Respected Maternal Kin</text>
        </g>

        <circle cx="480" cy="222" r="25" fill="#312e81" opacity="0.5"/>
        <circle cx="480" cy="216" r="25" fill="url(#orbIndigo)" stroke="#ffffff" stroke-width="3"/>
        <text x="480" y="224" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="900" ${roundFont}>⇄</text>

        <rect x="190" y="348" width="580" height="52" rx="26" fill="#064e3b"/>
        <rect x="190" y="338" width="580" height="52" rx="26" fill="url(#emeraldBar)" stroke="#a7f3d0" stroke-width="2"/>
        <text x="480" y="371" text-anchor="middle" fill="#ffffff" font-size="18.5" font-weight="800" ${roundFont}>Conversely: Devika is Nikhil's Niece (Menakodalu)</text>
      `,
        isDark
      ),
    },
    {
      title: '1-Tap Invites',
      fontFamily: "'Space Grotesk', sans-serif",
      fontWeight: 700,
      letterSpacing: '-5px',
      background: isDark ? '#2a1d35' : '#f1e4d1',
      color: isDark ? '#f8fafc' : '#2d1c0c',
      imageScale: 1.1,
      alt: 'Obsidian titanium VIP Family Pass KAVYA-4920 with floating 3D emerald and gold spheres',
      image: svgToDataUrl(
        `
        <!-- Style 3: Obsidian & Brushed Gold VIP Pass + Origami Paper Plane & Wax Seal -->
        <!-- Top-Right 3D Origami Paper Airplane -->
        <g transform="rotate(-8 850 96)">
          <polygon points="816,102 886,74 858,124 844,108" fill="url(#goldBar)" stroke="#fef3c7" stroke-width="2" stroke-linejoin="round"/>
          <polygon points="844,108 886,74 854,116" fill="#b45309"/>
        </g>
        <!-- Bottom-Left Wax Ribbon Seal -->
        <g transform="translate(112 320)">
          <polygon points="-8,12 -14,34 0,26 14,34 8,12" fill="#065f46"/>
          <circle cx="0" cy="0" r="18" fill="url(#orbEmerald)" stroke="#a7f3d0" stroke-width="2"/>
          <circle cx="0" cy="0" r="10" fill="none" stroke="#ffffff" stroke-width="2" stroke-dasharray="3 2"/>
        </g>

        <g transform="rotate(-3.5 480 220)">
          <rect x="125" y="96" width="710" height="226" rx="34" fill="#92400e"/>
          <rect x="125" y="78" width="710" height="226" rx="34" fill="url(#vipDark)" stroke="url(#goldBar)" stroke-width="4.5"/>
          <path d="M580 78 L690 78 L535 304 L425 304 Z" fill="url(#goldBar)" opacity="0.12"/>
          <path d="M125 112 Q125 78 159 78 L460 78 L310 304 L125 304 Z" fill="#ffffff" opacity="0.07"/>

          <circle cx="228" cy="195" r="56" fill="#78350f"/>
          <circle cx="228" cy="187" r="56" fill="url(#orbGold)" stroke="#fef3c7" stroke-width="3"/>
          <circle cx="214" cy="187" r="14" fill="none" stroke="#ffffff" stroke-width="5.5"/>
          <path d="M228 187 L258 187 M248 187 L248 200 M258 187 L258 198" stroke="#ffffff" stroke-width="5.5" stroke-linecap="round"/>

          <text x="315" y="150" fill="#fbbf24" font-size="16" font-weight="800" letter-spacing="3" ${monoFont}>FAMILY VIP PASS</text>
          <text x="315" y="216" fill="#ffffff" font-size="46" font-weight="900" letter-spacing="3" ${monoFont}>KAVYA-4920</text>
          <text x="315" y="256" fill="#94a3b8" font-size="17.5" font-weight="600" ${monoFont}>?join=KAVYA-4920 • WhatsApp Link</text>

          <rect x="615" y="110" width="182" height="46" rx="23" fill="#064e3b"/>
          <rect x="615" y="102" width="182" height="46" rx="23" fill="url(#emeraldBar)" stroke="#a7f3d0" stroke-width="2"/>
          <text x="706" y="131" text-anchor="middle" fill="#ffffff" font-size="16.5" font-weight="800" ${monoFont}>Owner / Editor</text>
        </g>

        <rect x="260" y="354" width="440" height="46" rx="23" fill="#78350f"/>
        <rect x="260" y="344" width="440" height="46" rx="23" fill="url(#goldBar)" stroke="#fef3c7" stroke-width="2"/>
        <text x="480" y="373" text-anchor="middle" fill="#ffffff" font-size="18" font-weight="800" ${monoFont}>Instant Encrypted Role Sharing</text>
      `,
        isDark
      ),
    },
    {
      title: 'Milestones',
      fontFamily: "'Sora', sans-serif",
      fontWeight: 800,
      letterSpacing: '-4px',
      background: isDark ? '#352216' : '#fde6cc',
      color: isDark ? '#fef3c7' : '#3b1f0b',
      imageScale: 1.1,
      alt: 'Staggered 3D confetti celebration bento cards for Ishaan birthday and Siddharth & Niharika anniversary',
      image: svgToDataUrl(
        `
        <!-- Style 4: Staggered 3D Celebration Bento + Diwali Diya, Fairy String Lights & Sparkles -->
        <!-- Hanging Golden Fairy String Lights (Top Left) -->
        <path d="M84 36 Q145 58 215 36" fill="none" stroke="#b45309" stroke-width="2.5"/>
        <circle cx="104" cy="44" r="6.5" fill="url(#orbGold)" stroke="#fef3c7" stroke-width="1.5"/>
        <circle cx="138" cy="48" r="7" fill="url(#orbRose)" stroke="#ffe4e6" stroke-width="1.5"/>
        <circle cx="172" cy="48" r="7" fill="url(#orbGold)" stroke="#fef3c7" stroke-width="1.5"/>
        <circle cx="202" cy="42" r="6.5" fill="url(#orbEmerald)" stroke="#d1fae5" stroke-width="1.5"/>

        <!-- Glowing 3D Diwali Diya Oil Lamp (Top Right) -->
        <g transform="translate(808 92)">
          <!-- Warm Flame Halo -->
          <ellipse cx="0" cy="-22" rx="18" ry="22" fill="#fbbf24" opacity="0.28"/>
          <!-- Flame -->
          <path d="M0 -38 C8 -26 11 -16 0 -8 C-11 -16 -8 -26 0 -38 Z" fill="url(#goldBar)" stroke="#fffbeb" stroke-width="1.5"/>
          <path d="M0 -28 C4 -21 5 -15 0 -10 C-5 -15 -4 -21 0 -28 Z" fill="#ffffff"/>
          <!-- Clay Diya Bowl -->
          <path d="M-32 -8 C-26 18 26 18 32 -8 L16 -4 L-16 -4 Z" fill="#78350f"/>
          <path d="M-32 -12 C-26 14 26 14 32 -12 C18 -5 -18 -5 -32 -12 Z" fill="url(#goldBar)" stroke="#fef3c7" stroke-width="2"/>
        </g>

        <!-- Bottom-Left 4-Point Celebration Star & Ribbon -->
        <path d="M150 318 L156 336 L174 342 L156 348 L150 366 L144 348 L126 342 L144 336 Z" fill="url(#orbRose)" stroke="#ffffff" stroke-width="1.5"/>
        <rect x="782" y="328" width="22" height="22" rx="6" transform="rotate(24 793 339)" fill="url(#orbEmerald)" stroke="#ffffff" stroke-width="1.5"/>

        <g transform="rotate(-2 400 135)">
          <rect x="118" y="64" width="560" height="148" rx="32" fill="#b45309"/>
          <rect x="118" y="48" width="560" height="148" rx="32" fill="url(#amberBento)" stroke="#f59e0b" stroke-width="3"/>
          <circle cx="194" cy="122" r="38" fill="url(#orbGold)"/>
          <rect x="176" y="120" width="36" height="20" rx="6" fill="#ffffff"/>
          <rect x="191" y="104" width="6" height="16" rx="3" fill="#fef3c7"/>
          <circle cx="194" cy="97" r="5" fill="#fffbeb"/>
          <text x="252" y="112" fill="${isDark ? '#fef3c7' : '#78350f'}" font-size="25" font-weight="800" ${roundFont}>Ishaan's 10th Birthday</text>
          <text x="252" y="144" fill="${isDark ? '#fcd34d' : '#92400e'}" font-size="17" font-weight="600" ${roundFont}>Auto-Tracked Celebration</text>
          <rect x="524" y="100" width="130" height="44" rx="22" fill="#b45309"/>
          <rect x="524" y="92" width="130" height="44" rx="22" fill="url(#goldBar)" stroke="#ffffff" stroke-width="2"/>
          <text x="589" y="120" text-anchor="middle" fill="#ffffff" font-size="17" font-weight="800" ${roundFont}>In 3 days</text>
        </g>

        <g transform="rotate(2 550 305)">
          <rect x="275" y="242" width="565" height="148" rx="32" fill="#9f1239"/>
          <rect x="275" y="226" width="565" height="148" rx="32" fill="url(#roseBento)" stroke="#fb7185" stroke-width="3"/>
          <circle cx="352" cy="300" r="38" fill="url(#orbRose)"/>
          <circle cx="343" cy="300" r="13" fill="none" stroke="#ffffff" stroke-width="4.5"/>
          <circle cx="361" cy="300" r="13" fill="none" stroke="#fef3c7" stroke-width="4.5"/>
          <text x="410" y="290" fill="${isDark ? '#ffe4e6' : '#881337'}" font-size="25" font-weight="800" ${roundFont}>Siddharth &amp; Niharika</text>
          <text x="410" y="322" fill="${isDark ? '#fda4af' : '#be123c'}" font-size="17" font-weight="600" ${roundFont}>14th Wedding Anniversary</text>
          <rect x="688" y="278" width="130" height="44" rx="22" fill="#881337"/>
          <rect x="688" y="270" width="130" height="44" rx="22" fill="url(#roseBar)" stroke="#ffffff" stroke-width="2"/>
          <text x="753" y="298" text-anchor="middle" fill="#ffffff" font-size="17" font-weight="800" ${roundFont}>In 9 days</text>
        </g>
      `,
        isDark
      ),
    },
    {
      title: 'Photo Vault',
      fontFamily: "'Playfair Display', Georgia, serif",
      fontWeight: 800,
      letterSpacing: '-2px',
      background: isDark ? '#14332a' : '#d2f0e3',
      color: isDark ? '#ecfdf5' : '#0b2d22',
      imageScale: 1.1,
      alt: 'Dual-tilted 3D gallery Polaroid frames for Narayana Murthy 1948 and Rithika Verma 2025',
      image: svgToDataUrl(
        `
        <!-- Style 5: Tilted Studio Gallery Polaroids + 3D Filmstrip & Camera Shutter -->
        <!-- Floating Filmstrip Accent (Top Left) -->
        <g transform="rotate(-14 126 116)">
          <rect x="98" y="92" width="56" height="44" rx="8" fill="#78350f"/>
          <rect x="98" y="86" width="56" height="44" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
          <rect x="108" y="94" width="36" height="28" rx="4" fill="url(#orbGold)"/>
          <circle cx="103" cy="94" r="2" fill="#fef3c7"/><circle cx="103" cy="108" r="2" fill="#fef3c7"/><circle cx="103" cy="122" r="2" fill="#fef3c7"/>
          <circle cx="149" cy="94" r="2" fill="#fef3c7"/><circle cx="149" cy="108" r="2" fill="#fef3c7"/><circle cx="149" cy="122" r="2" fill="#fef3c7"/>
        </g>
        <!-- Camera Shutter Aperture Emblem (Bottom Right) -->
        <g transform="translate(832 296)">
          <circle cx="0" cy="4" r="22" fill="#065f46"/>
          <circle cx="0" cy="0" r="22" fill="url(#orbEmerald)" stroke="#ffffff" stroke-width="2"/>
          <circle cx="0" cy="0" r="8" fill="none" stroke="#ffffff" stroke-width="3"/>
          <line x1="-14" y1="-8" x2="4" y2="-8" stroke="#ffffff" stroke-width="2"/>
          <line x1="-4" y1="8" x2="14" y2="8" stroke="#ffffff" stroke-width="2"/>
        </g>

        <g transform="rotate(-8 330 235)">
          <rect x="188" y="76" width="264" height="316" rx="26" fill="#92400e"/>
          <rect x="188" y="58" width="264" height="316" rx="26" fill="#fef3c7" stroke="#f59e0b" stroke-width="3.5"/>
          <rect x="210" y="80" width="220" height="205" rx="16" fill="url(#orbGold)"/>
          <circle cx="320" cy="160" r="34" fill="#fffbeb" opacity="0.9"/>
          <path d="M262 245 C262 204 378 204 378 245" fill="#fffbeb" opacity="0.9"/>
          <text x="320" y="330" text-anchor="middle" fill="#78350f" font-size="21" font-weight="800" ${serifFont}>Narayana Murthy</text>
          <text x="320" y="354" text-anchor="middle" fill="#92400e" font-size="14" font-weight="700" ${serifFont}>Archival Plate • 1948</text>
        </g>

        <g transform="rotate(6.5 610 225)">
          <rect x="466" y="64" width="284" height="338" rx="28" fill="#065f46"/>
          <rect x="466" y="46" width="284" height="338" rx="28" fill="url(#emeraldBento)" stroke="#10b981" stroke-width="3.5"/>
          <rect x="490" y="70" width="236" height="225" rx="18" fill="url(#orbEmerald)"/>
          <path d="M515 110 L515 90 L535 90 M681 90 L701 90 L701 110 M515 255 L515 275 L535 275 M681 275 L701 275 L701 255" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="608" cy="160" r="36" fill="#ecfdf5"/>
          <path d="M545 252 C545 210 671 210 671 252" fill="#ecfdf5"/>
          <rect x="530" y="78" width="160" height="34" rx="17" fill="url(#emeraldBar)" stroke="#ffffff" stroke-width="1.5"/>
          <text x="610" y="100" text-anchor="middle" fill="#ffffff" font-size="15" font-weight="800" ${sansFont}>✓ Face Centered</text>
          <text x="608" y="334" text-anchor="middle" fill="${isDark ? '#d1fae5' : '#064e3b'}" font-size="22" font-weight="800" ${serifFont}>Rithika Verma</text>
          <text x="608" y="358" text-anchor="middle" fill="#10b981" font-size="14" font-weight="700" ${serifFont}>HD Cloud Vault • 2025</text>
        </g>
      `,
        isDark
      ),
    },
    {
      title: 'Privacy Shield',
      fontFamily: "'Syne', sans-serif",
      fontWeight: 800,
      letterSpacing: '-4px',
      background: isDark ? '#152e3b' : '#cdebf4',
      color: isDark ? '#ecfeff' : '#0f2c3a',
      imageScale: 1.1,
      alt: 'Tilted sky-blue blueprint heritage ledger vs deep emerald encrypted vault for Venkatesh Naidu and Sravya Reddy',
      image: svgToDataUrl(
        `
        <!-- Style 6: Tilted Sky Blueprint Ledger vs Cryo Vault + Security Key Crystal -->
        <!-- Top-Center Twinkling Security Star -->
        <path d="M480 48 L486 64 L502 70 L486 76 L480 92 L474 76 L458 70 L474 64 Z" fill="url(#orbCyan)" stroke="#ffffff" stroke-width="1.5"/>
        <!-- Bottom-Right 3D Emerald Hex Key Crystal -->
        <g transform="translate(848 364)">
          <polygon points="0,-20 18,-10 18,10 0,20 -18,10 -18,-10" fill="#022c22"/>
          <polygon points="0,-24 18,-14 18,6 0,16 -18,6 -18,-14" fill="url(#orbEmerald)" stroke="#a7f3d0" stroke-width="2"/>
          <circle cx="0" cy="-4" r="5" fill="#ffffff"/>
        </g>

        <g transform="rotate(-2.8 275 225)">
          <rect x="108" y="110" width="338" height="254" rx="30" fill="#0369a1"/>
          <rect x="108" y="92" width="338" height="254" rx="30" fill="url(#skyBento)" stroke="#38bdf8" stroke-width="3"/>
          <rect x="116" y="100" width="322" height="238" rx="24" fill="url(#blueprintDots)"/>
          <rect x="142" y="124" width="136" height="30" rx="15" fill="url(#goldBar)"/>
          <text x="210" y="144" text-anchor="middle" fill="#ffffff" font-size="13.5" font-weight="800" letter-spacing="1.5" ${sansFont}>ANCESTOR</text>
          <text x="142" y="200" fill="${isDark ? '#e0f2fe' : '#0c4a6e'}" font-size="27" font-weight="800" ${sansFont}>Venkatesh Naidu</text>
          <text x="142" y="238" fill="${isDark ? '#7dd3fc' : '#0369a1'}" font-size="17" font-weight="600" ${monoFont}>b. 1924 • Bharadwaja</text>
          <rect x="142" y="276" width="196" height="42" rx="21" fill="url(#cyanBar)"/>
          <text x="240" y="303" text-anchor="middle" fill="#ffffff" font-size="15.5" font-weight="800" ${sansFont}>✓ Open Heritage</text>
        </g>

        <g transform="rotate(2.8 685 225)">
          <rect x="514" y="110" width="338" height="254" rx="30" fill="#022c22"/>
          <rect x="514" y="92" width="338" height="254" rx="30" fill="#064e3b" stroke="#34d399" stroke-width="3"/>
          <text x="550" y="142" fill="#6ee7b7" font-size="14" font-weight="800" letter-spacing="2" ${monoFont}>ENCRYPTED SAFE</text>
          <text x="550" y="196" fill="#ffffff" font-size="28" font-weight="800" ${sansFont}>Sravya Reddy</text>
          <rect x="550" y="218" width="235" height="36" rx="12" fill="#022c22" stroke="#10b981" stroke-width="1.5"/>
          <text x="667" y="242" text-anchor="middle" fill="#34d399" font-size="16.5" font-weight="800" ${monoFont}>•••• Dates Masked</text>
          <rect x="550" y="276" width="196" height="42" rx="21" fill="url(#emeraldBar)"/>
          <text x="648" y="303" text-anchor="middle" fill="#ffffff" font-size="15.5" font-weight="800" ${sansFont}>Viewer Protected</text>
        </g>

        <path d="M480 173 L518 190 L518 230 C518 260 480 278 480 278 C480 278 442 260 442 230 L442 190 Z" fill="#022c22"/>
        <path d="M480 165 L518 182 L518 222 C518 252 480 270 480 270 C480 270 442 252 442 222 L442 182 Z" fill="url(#orbEmerald)" stroke="#ffffff" stroke-width="3"/>
        <rect x="469" y="212" width="22" height="18" rx="4" fill="#ffffff"/>
        <path d="M473 212 L473 205 C473 199 487 199 487 205 L487 212" fill="none" stroke="#ffffff" stroke-width="3.5"/>
      `,
        isDark
      ),
    },
    {
      title: 'Cloud Sync',
      fontFamily: "'Plus Jakarta Sans', sans-serif",
      fontWeight: 800,
      letterSpacing: '-4px',
      background: isDark ? '#321b2b' : '#f7dbe7',
      color: isDark ? '#fdf2f8' : '#3a1426',
      imageScale: 1.1,
      alt: '3D studio laptop and tilted smartphone syncing Prakash, Meghana, Tarun VAMSI-2026 layout',
      image: svgToDataUrl(
        `
        <!-- Style 7: Dark Hardware Studio + Fluffy 3D Cloud Puff & Sync Lightning Bolt -->
        <!-- Top-Center Fluffy 3D Cloud -->
        <g transform="translate(514 88)">
          <path d="M-34 14 C-46 14 -54 5 -54 -5 C-54 -15 -46 -22 -36 -22 C-32 -34 -20 -42 -6 -42 C10 -42 22 -31 24 -16 C35 -15 44 -6 44 5 C44 15 35 22 24 22 L-34 22 Z" fill="#b45309" opacity="0.35" transform="translate(0 5)"/>
          <path d="M-34 12 C-46 12 -54 3 -54 -7 C-54 -17 -46 -24 -36 -24 C-32 -36 -20 -44 -6 -44 C10 -44 22 -33 24 -18 C35 -17 44 -8 44 3 C44 13 35 20 24 20 L-34 20 Z" fill="url(#skyBento)" stroke="#38bdf8" stroke-width="2.5"/>
        </g>
        <!-- Bottom-Left Fast Sync Lightning Bolt -->
        <g transform="translate(114 335)">
          <polygon points="4,-24 -16,2 0,2 -6,24 18,-4 2,-4" fill="#9f1239" transform="translate(0 4)"/>
          <polygon points="4,-24 -16,2 0,2 -6,24 18,-4 2,-4" fill="url(#goldBar)" stroke="#ffffff" stroke-width="1.5" stroke-linejoin="round"/>
        </g>

        <g transform="rotate(-1.5 245 195)">
          <rect x="115" y="102" width="260" height="168" rx="18" fill="#1e293b" stroke="#64748b" stroke-width="4"/>
          <rect x="129" y="116" width="232" height="140" rx="10" fill="#020617"/>
          <rect x="200" y="136" width="90" height="24" rx="8" fill="url(#indigoBar)"/>
          <text x="245" y="153" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800" ${sansFont}>Prakash</text>
          <line x1="245" y1="160" x2="245" y2="186" stroke="#f59e0b" stroke-width="3"/>
          <line x1="192" y1="186" x2="298" y2="186" stroke="#f59e0b" stroke-width="3"/>
          <rect x="152" y="196" width="80" height="24" rx="8" fill="url(#emeraldBar)"/>
          <text x="192" y="213" text-anchor="middle" fill="#ffffff" font-size="12.5" font-weight="800" ${sansFont}>Meghana</text>
          <rect x="258" y="196" width="80" height="24" rx="8" fill="url(#roseBar)"/>
          <text x="298" y="213" text-anchor="middle" fill="#ffffff" font-size="12.5" font-weight="800" ${sansFont}>Tarun</text>
          <path d="M88 270 L402 270 L382 290 L108 290 Z" fill="url(#metalChassis)"/>
          <rect x="215" y="270" width="60" height="6" rx="3" fill="#475569"/>
        </g>

        <path d="M395 190 Q515 150 632 190" fill="none" stroke="#10b981" stroke-width="4.5" stroke-dasharray="9 7" stroke-linecap="round"/>
        <path d="M395 208 Q515 248 632 208" fill="none" stroke="#f59e0b" stroke-width="4.5" stroke-dasharray="9 7" stroke-linecap="round"/>
        <rect x="422" y="172" width="182" height="48" rx="24" fill="#064e3b"/>
        <rect x="422" y="164" width="182" height="48" rx="24" fill="url(#emeraldBar)" stroke="#ffffff" stroke-width="2"/>
        <text x="513" y="194" text-anchor="middle" fill="#ffffff" font-size="17" font-weight="800" ${sansFont}>Fixed &amp; Synced</text>

        <g transform="rotate(4.5 729 190)">
          <rect x="652" y="84" width="166" height="230" rx="30" fill="#334155"/>
          <rect x="646" y="76" width="166" height="230" rx="30" fill="#0f172a" stroke="#94a3b8" stroke-width="4"/>
          <rect x="660" y="92" width="138" height="198" rx="20" fill="#020617"/>
          <rect x="704" y="100" width="50" height="8" rx="4" fill="#1e293b"/>
          <text x="729" y="132" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800" ${monoFont}>VAMSI-2026</text>
          <rect x="684" y="148" width="90" height="28" rx="10" fill="url(#goldBar)"/>
          <line x1="729" y1="176" x2="729" y2="206" stroke="#10b981" stroke-width="3"/>
          <rect x="684" y="206" width="90" height="28" rx="10" fill="url(#indigoBar)"/>
          <rect x="684" y="248" width="90" height="24" rx="12" fill="url(#emeraldBar)"/>
        </g>

        <rect x="235" y="354" width="490" height="46" rx="23" fill="#be185d"/>
        <rect x="235" y="344" width="490" height="46" rx="23" fill="url(#roseBento)" stroke="#fb7185" stroke-width="2.5"/>
        <text x="480" y="373" text-anchor="middle" fill="${isDark ? '#ffe4e6' : '#881337'}" font-size="18.5" font-weight="800" ${sansFont}>Cloud-Locked Layout Across Every Screen</text>
      `,
        isDark
      ),
    },
    {
      title: 'HD Posters',
      fontFamily: "'Fraunces', Georgia, serif",
      fontWeight: 800,
      letterSpacing: '-2px',
      background: isDark ? '#2a2216' : '#f3e7cf',
      color: isDark ? '#fef3c7' : '#2c2212',
      imageScale: 1.1,
      alt: '3D angled museum heritage plaque for Chowdary Heritage and Srinivas & Padmavati',
      image: svgToDataUrl(
        `
        <!-- Style 8: Angled Royal Heritage Frame + Brass Heritage Bell & Crimson Wax Stamp -->
        <!-- Top-Left Hanging Brass Temple/Heritage Bell -->
        <g transform="rotate(-10 132 115) translate(132 115)">
          <line x1="0" y1="-34" x2="0" y2="-18" stroke="#92400e" stroke-width="3"/>
          <path d="M-16 10 C-16 -10 -10 -18 0 -18 C10 -18 16 -10 16 10 L22 18 L-22 18 Z" fill="url(#goldBar)" stroke="#fef3c7" stroke-width="2"/>
          <circle cx="0" cy="21" r="5" fill="#78350f"/>
        </g>
        <!-- Bottom-Right Royal Emerald & Gold Ribbon Seal -->
        <g transform="translate(835 312)">
          <polygon points="-10,10 -16,34 0,24 16,34 10,10" fill="#065f46"/>
          <circle cx="0" cy="0" r="18" fill="url(#orbEmerald)" stroke="#ffffff" stroke-width="2"/>
          <path d="M-6 0 L-2 5 L7 -5" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        </g>

        <g transform="rotate(-1.8 480 215)">
          <rect x="195" y="56" width="570" height="348" rx="34" fill="#78350f"/>
          <rect x="195" y="40" width="570" height="348" rx="34" fill="url(#goldBar)" stroke="#fef3c7" stroke-width="3"/>
          <rect x="220" y="65" width="520" height="298" rx="22" fill="url(#amberBento)" stroke="#92400e" stroke-width="3"/>
          <path d="M236 105 L236 81 L260 81 M700 81 L724 81 L724 105 M236 325 L236 349 L260 349 M700 349 L724 349 L724 325" fill="none" stroke="#d97706" stroke-width="4" stroke-linecap="round"/>

          <text x="480" y="118" text-anchor="middle" fill="${isDark ? '#fde68a' : '#78350f'}" font-size="26" font-weight="900" letter-spacing="3.5" ${serifFont}>CHOWDARY HERITAGE</text>
          <text x="480" y="152" text-anchor="middle" fill="${isDark ? '#fcd34d' : '#92400e'}" font-size="16.5" font-weight="700" ${serifFont}>Srinivas &amp; Padmavati • 5 Generations</text>
          <line x1="275" y1="172" x2="685" y2="172" stroke="#d97706" stroke-width="2"/>

          <circle cx="480" cy="236" r="46" fill="#b45309"/>
          <circle cx="480" cy="228" r="46" fill="url(#orbGold)" stroke="#ffffff" stroke-width="3"/>
          <circle cx="480" cy="216" r="18" fill="#065f46"/>
          <circle cx="465" cy="226" r="13" fill="#059669"/>
          <circle cx="495" cy="226" r="13" fill="#10b981"/>
          <rect x="476" y="234" width="8" height="22" rx="3" fill="#78350f"/>

          <rect x="268" y="302" width="424" height="50" rx="25" fill="#78350f"/>
          <rect x="268" y="294" width="424" height="50" rx="25" fill="url(#goldBar)" stroke="#ffffff" stroke-width="2"/>
          <text x="480" y="326" text-anchor="middle" fill="#ffffff" font-size="19.5" font-weight="800" ${serifFont}>PNG • SVG Vector • PDF Poster</text>
        </g>
      `,
        isDark
      ),
    },
    {
      title: 'Family Chat',
      fontFamily: "'Bricolage Grotesque', sans-serif",
      fontWeight: 800,
      letterSpacing: '-3px',
      background: isDark ? '#0f2b28' : '#d5f5ef',
      color: isDark ? '#ecfdf5' : '#08332c',
      imageScale: 1.1,
      alt: '3D floating Family Chat message bubbles and voice note card between Dinesh and Anjali',
      image: svgToDataUrl(
        `
        <!-- Style 9: Tactile 3D Chat Bubbles + Festive Glowing Lantern & Notification Bell -->
        <!-- Top-Right Glowing Festive Lantern (Akash Kandil) -->
        <g transform="translate(845 104)">
          <line x1="0" y1="-44" x2="0" y2="-24" stroke="#065f46" stroke-width="2.5"/>
          <polygon points="-18,-22 18,-22 24,0 18,22 -18,22 -24,0" fill="url(#goldBar)" stroke="#fef3c7" stroke-width="2"/>
          <ellipse cx="0" cy="0" rx="10" ry="14" fill="#fffbeb" opacity="0.7"/>
          <line x1="-8" y1="22" x2="-8" y2="34" stroke="#fb7185" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="0" y1="22" x2="0" y2="38" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="8" y1="22" x2="8" y2="34" stroke="#fb7185" stroke-width="2.5" stroke-linecap="round"/>
        </g>
        <!-- Bottom-Left Notification Bell Charm -->
        <g transform="rotate(10 132 315) translate(132 315)">
          <path d="M-16 8 C-16 -10 -10 -18 0 -18 C10 -18 16 -10 16 8 L22 16 L-22 16 Z" fill="url(#orbCyan)" stroke="#ffffff" stroke-width="2"/>
          <circle cx="0" cy="20" r="4.5" fill="#0284c7"/>
          <circle cx="13" cy="-12" r="6" fill="#fb7185" stroke="#ffffff" stroke-width="1.5"/>
        </g>

        <!-- Top-Left Incoming 3D Bubble (Anjali) -->
        <g transform="rotate(-1.8 410 128)">
          <rect x="132" y="64" width="540" height="122" rx="30" fill="#0369a1"/>
          <rect x="132" y="48" width="540" height="122" rx="30" fill="url(#skyBento)" stroke="#38bdf8" stroke-width="3"/>
          <circle cx="196" cy="109" r="30" fill="url(#orbCyan)"/>
          <text x="196" y="117" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="800" ${roundFont}>A</text>
          <text x="246" y="98" fill="${isDark ? '#7dd3fc' : '#0284c7'}" font-size="15" font-weight="800" ${roundFont}>Anjali • Family Group</text>
          <text x="246" y="132" fill="${isDark ? '#e0f2fe' : '#0c4a6e'}" font-size="23" font-weight="800" ${roundFont}>Uploaded reunion pics to Vault!</text>
        </g>

        <!-- Bottom-Right Outgoing 3D Emerald Voice Note Bubble (Dinesh) -->
        <g transform="rotate(1.8 545 275)">
          <rect x="275" y="218" width="555" height="132" rx="32" fill="#064e3b"/>
          <rect x="275" y="200" width="555" height="132" rx="32" fill="url(#emeraldBar)" stroke="#a7f3d0" stroke-width="3"/>
          <circle cx="338" cy="266" r="28" fill="#ffffff"/>
          <path d="M332 254 L350 266 L332 278 Z" fill="#059669"/>
          <!-- Voice Waveform Bars -->
          <rect x="386" y="256" width="8" height="20" rx="4" fill="#ffffff"/>
          <rect x="404" y="244" width="8" height="44" rx="4" fill="#ffffff"/>
          <rect x="422" y="250" width="8" height="32" rx="4" fill="#ffffff"/>
          <rect x="440" y="238" width="8" height="56" rx="4" fill="#ffffff"/>
          <rect x="458" y="248" width="8" height="36" rx="4" fill="#ffffff"/>
          <rect x="476" y="242" width="8" height="48" rx="4" fill="#d1fae5"/>
          <rect x="494" y="254" width="8" height="24" rx="4" fill="#d1fae5"/>
          <rect x="512" y="246" width="8" height="40" rx="4" fill="#d1fae5"/>
          <rect x="530" y="258" width="8" height="16" rx="4" fill="#d1fae5"/>
          <text x="562" y="260" fill="#ffffff" font-size="22" font-weight="800" ${roundFont}>Dinesh • 0:24</text>
          <text x="562" y="290" fill="#d1fae5" font-size="16" font-weight="700" ${roundFont}>Live Socket.io • ✓✓ Read</text>
        </g>

        <!-- Bottom Reaction Capsule -->
        <rect x="320" y="366" width="320" height="42" rx="21" fill="#b45309"/>
        <rect x="320" y="358" width="320" height="42" rx="21" fill="url(#goldBar)" stroke="#ffffff" stroke-width="2"/>
        <text x="480" y="385" text-anchor="middle" fill="#ffffff" font-size="17" font-weight="800" ${roundFont}>DMs • Voice • Instant Alerts</text>
      `,
        isDark
      ),
    },
    {
      title: 'Branch Focus',
      fontFamily: "'Outfit', sans-serif",
      fontWeight: 800,
      letterSpacing: '-4px',
      background: isDark ? '#1e1b38' : '#e6e4ff',
      color: isDark ? '#eef2ff' : '#1e1b4b',
      imageScale: 1.1,
      alt: 'Concentric 3D spotlight radar lens focusing on Harish ancestors, siblings, and descendants',
      image: svgToDataUrl(
        `
        <!-- Style 10: Concentric 3D Spotlight Radar Lens + Golden Leaf & Compass Star -->
        <!-- Left Compass Star -->
        <path d="M108 192 L115 214 L137 221 L115 228 L108 250 L101 228 L79 221 L101 214 Z" fill="url(#goldBar)" stroke="#ffffff" stroke-width="2"/>
        <!-- Right 3D Emerald Heritage Leaf -->
        <g transform="rotate(18 858 220) translate(858 220)">
          <path d="M0 24 C-18 8 -18 -14 0 -26 C18 -14 18 8 0 24 Z" fill="url(#emeraldBar)" stroke="#a7f3d0" stroke-width="2"/>
          <line x1="0" y1="24" x2="0" y2="-16" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>
        </g>
        <circle cx="480" cy="220" r="175" fill="none" stroke="${isDark ? '#6366f1' : '#818cf8'}" stroke-width="2.5" stroke-dasharray="10 8" opacity="0.55"/>
        <circle cx="480" cy="220" r="122" fill="none" stroke="${isDark ? '#34d399' : '#10b981'}" stroke-width="3" opacity="0.65"/>

        <!-- Center Focused 3D Node (Harish) -->
        <rect x="342" y="166" width="276" height="114" rx="30" fill="#312e81"/>
        <rect x="342" y="150" width="276" height="114" rx="30" fill="url(#indigoBento)" stroke="#6366f1" stroke-width="3.5"/>
        <circle cx="404" cy="207" r="30" fill="url(#orbIndigo)"/>
        <text x="404" y="216" text-anchor="middle" fill="#ffffff" font-size="22" font-weight="800" ${sansFont}>H</text>
        <text x="448" y="200" fill="${textMain}" font-size="25" font-weight="800" ${sansFont}>Harish</text>
        <text x="448" y="228" fill="#6366f1" font-size="16" font-weight="800" ${sansFont}>6 / 28 Focused</text>

        <!-- Orbiting 3D Branch Filter Pills -->
        <g transform="rotate(-3 245 96)">
          <rect x="135" y="72" width="215" height="52" rx="26" fill="#b45309"/>
          <rect x="135" y="62" width="215" height="52" rx="26" fill="url(#amberBento)" stroke="#f59e0b" stroke-width="2.5"/>
          <text x="242" y="95" text-anchor="middle" fill="${isDark ? '#fde68a' : '#78350f'}" font-size="18" font-weight="800" ${sansFont}>↑ Ancestors Only</text>
        </g>

        <g transform="rotate(3 715 96)">
          <rect x="610" y="72" width="215" height="52" rx="26" fill="#065f46"/>
          <rect x="610" y="62" width="215" height="52" rx="26" fill="url(#emeraldBento)" stroke="#10b981" stroke-width="2.5"/>
          <text x="717" y="95" text-anchor="middle" fill="${isDark ? '#d1fae5' : '#064e3b'}" font-size="18" font-weight="800" ${sansFont}>Siblings Branch</text>
        </g>

        <g transform="rotate(2.5 245 344)">
          <rect x="135" y="324" width="225" height="52" rx="26" fill="#9f1239"/>
          <rect x="135" y="314" width="225" height="52" rx="26" fill="url(#roseBento)" stroke="#fb7185" stroke-width="2.5"/>
          <text x="247" y="347" text-anchor="middle" fill="${isDark ? '#ffe4e6' : '#881337'}" font-size="18" font-weight="800" ${sansFont}>↓ Descendants</text>
        </g>

        <g transform="rotate(-2.5 715 344)">
          <rect x="605" y="324" width="225" height="52" rx="26" fill="#0369a1"/>
          <rect x="605" y="314" width="225" height="52" rx="26" fill="url(#skyBento)" stroke="#38bdf8" stroke-width="2.5"/>
          <text x="717" y="347" text-anchor="middle" fill="${isDark ? '#e0f2fe' : '#0c4a6e'}" font-size="18" font-weight="800" ${sansFont}>↕ Direct Lineage</text>
        </g>
      `,
        isDark
      ),
    },
  ];
}

export default function FeatureCardsScroll() {
  const { isDark } = useTheme();
  const liquidRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);

  const items = useMemo(() => buildFeatureItems(isDark), [isDark]);

  return (
    <section className="relative py-20 sm:py-28 px-4 bg-slate-50 dark:bg-[#07090e] overflow-hidden transition-colors duration-300">
      {/* Subtle Textured Micro-Pattern Grid */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.035] dark:opacity-[0.05]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Ambient Aurora Halo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[820px] h-[420px] bg-amber-500/10 dark:bg-amber-500/15 blur-[150px] pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Modern Display Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-['Outfit','Space_Grotesk',sans-serif] font-extrabold leading-[1.15] tracking-[-0.03em] text-slate-900 dark:text-white">
            Everything You Need,{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-600 to-yellow-600 dark:from-amber-300 dark:to-yellow-500">
              Built for Every Family
            </span>
          </h2>
        </div>

        {/* Official React Bits WebGL2 LiquidDrag Stage */}
        <div className="w-full h-[380px] sm:h-[500px] md:h-[600px] rounded-[28px] sm:rounded-[36px] overflow-hidden border border-slate-200/90 dark:border-white/15 shadow-[0_24px_65px_-12px_rgba(15,23,42,0.16)] dark:shadow-[0_28px_75px_-12px_rgba(0,0,0,0.75)]">
          <LiquidDrag
            ref={liquidRef}
            items={items}
            initialIndex={0}
            duration={0.85}
            dragSensitivity={1.08}
            distortion={1.08}
            dispersion={1.15}
            shine={1.12}
            titleSize={0.78}
            imageSize={1.26}
            rotateImages={false}
            fontFamily="'Outfit', 'Space Grotesk', sans-serif"
            fontWeight={800}
            maxDpr={2}
            style={{ aspectRatio: 'auto' }}
            draggable
            keyboard
            showArrows
            loop
            ariaLabel="F@milyTree feature showcase"
            onIndexChange={(idx) => setActiveIdx(idx)}
          />
        </div>

        {/* Minimal Interactive Carousel Dots */}
        <div className="flex items-center justify-center gap-2 mt-6" role="tablist" aria-label="Feature slides">
          {items.map((item, idx) => {
            const isCurrent = idx === activeIdx;
            return (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Show ${item.title} (${idx + 1} of ${items.length})`}
                onClick={() => liquidRef.current?.goTo(idx)}
                className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                  isCurrent
                    ? 'w-7 bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_2px_10px_rgba(245,158,11,0.45)]'
                    : 'w-2.5 bg-slate-300/90 dark:bg-white/25 hover:bg-amber-400/70 dark:hover:bg-amber-400/60'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
