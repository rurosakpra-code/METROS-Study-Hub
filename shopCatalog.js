const THEME_STYLE_BY_ID={
  "sunset-rounds":"gradient",
  "bioluminescent-ocean":"gradient",
  "aurora-night":"special",
  "holographic-dna":"special",
  "midnight-icu":"mixed",
  "cyberpunk-lab":"mixed",
  "obsidian-cyan":"mixed",
  "golden-stethoscope":"mixed"
};

const THEME_DESIGN_PROFILES={
  "surgical-teal":{
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",radiusCard:"1rem",
    borderStyle:"solid",shadowGlow:"0 0 0 1px rgba(8,127,140,.18)",
    bgPattern:"radial-gradient(circle at 1px 1px, rgba(8,127,140,.08) 1px, transparent 1.4px)",
    motionStyle:"snappy",motionEase:"cubic-bezier(.2,.7,.25,1)"
  },
  "sunset-rounds":{
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",radiusCard:"1.25rem",
    borderStyle:"solid",shadowGlow:"0 0 28px rgba(235,154,120,.2)",
    bgPattern:"radial-gradient(ellipse at 10% 12%, rgba(235,154,120,.16), transparent 42%), radial-gradient(ellipse at 90% 88%, rgba(184,90,62,.1), transparent 38%)",
    motionStyle:"spring",motionEase:"cubic-bezier(.22,1.35,.42,1)"
  },
  "bioluminescent-ocean":{
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",radiusCard:"1.1rem",
    borderStyle:"solid",shadowGlow:"0 0 30px rgba(53,219,232,.24)",
    bgPattern:"radial-gradient(circle at 18% 24%, rgba(53,219,232,.16) 0 1px, transparent 2px), radial-gradient(circle at 74% 66%, rgba(53,219,232,.1) 0 2px, transparent 3px)",
    motionStyle:"ambient",motionEase:"cubic-bezier(.2,.7,.25,1)"
  },
  "winter-wonder-ward":{
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",radiusCard:"1.2rem",
    borderStyle:"solid",shadowGlow:"0 0 26px rgba(111,194,228,.22)",
    bgPattern:"radial-gradient(circle at 16% 20%, rgba(255,255,255,.55) 0 1px, transparent 2px), radial-gradient(circle at 78% 68%, rgba(111,194,228,.2) 0 2px, transparent 3px)",
    motionStyle:"ambient",motionEase:"cubic-bezier(.2,.7,.25,1)"
  },
  "spring-sakura-festival":{
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",radiusCard:"1.3rem",
    borderStyle:"solid",shadowGlow:"0 0 26px rgba(232,133,173,.2)",
    bgPattern:"radial-gradient(ellipse at 18% 12%, rgba(232,133,173,.18), transparent 38%), radial-gradient(ellipse at 82% 78%, rgba(255,208,223,.22), transparent 40%)",
    motionStyle:"spring",motionEase:"cubic-bezier(.22,1.35,.42,1)"
  },
  "new-year-fireworks":{
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",radiusCard:"1.15rem",
    borderStyle:"double",shadowGlow:"0 0 30px rgba(238,193,90,.2)",
    bgPattern:"radial-gradient(circle at 18% 18%, rgba(238,193,90,.24) 0 1px, transparent 2px), radial-gradient(circle at 82% 38%, rgba(139,118,255,.2) 0 2px, transparent 3px)",
    motionStyle:"spring",motionEase:"cubic-bezier(.22,1.35,.42,1)"
  }
};

function themeDesignTokens(id,themeStyle,symbol){
  const defaultProfiles={
    single:{radiusCard:"1rem",borderStyle:"solid",motionStyle:"snappy",
      bgPattern:"radial-gradient(circle at 1px 1px, rgba(23,43,58,.045) 1px, transparent 1.4px)"},
    gradient:{radiusCard:"1.2rem",borderStyle:"solid",motionStyle:"spring",
      bgPattern:"radial-gradient(ellipse at 12% 8%, rgba(255,255,255,.3), transparent 44%), linear-gradient(135deg, transparent 48%, rgba(255,255,255,.12) 49%, transparent 52%)"},
    mixed:{radiusCard:"1rem",borderStyle:"double",motionStyle:"snappy",
      bgPattern:"linear-gradient(135deg, rgba(255,255,255,.12) 25%, transparent 25%, transparent 50%, rgba(255,255,255,.12) 50%, rgba(255,255,255,.12) 75%, transparent 75%)"},
    special:{radiusCard:"1.25rem",borderStyle:"solid",motionStyle:"ambient",
      bgPattern:"radial-gradient(ellipse at 50% 0%, rgba(255,255,255,.18), transparent 58%), radial-gradient(circle at 1px 1px, rgba(23,43,58,.035) 1px, transparent 1.4px)"}
  };
  const defaults=defaultProfiles[themeStyle]||defaultProfiles.single;
  return {
    fontDisplay:"Manrope, sans-serif",fontBody:"DM Sans, sans-serif",
    radiusCard:defaults.radiusCard,borderStyle:defaults.borderStyle,
    shadowGlow:"0 0 24px rgba(8,127,140,.16)",bgPattern:defaults.bgPattern,
    motionStyle:defaults.motionStyle,motionEase:"cubic-bezier(.2,.7,.25,1)",
    mascot:symbol||"✦",...(THEME_DESIGN_PROFILES[id]||{})
  };
}

function darkenHexColor(hex,amount=.2) {
  const channels=[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16));
  return "#"+channels.map(channel=>Math.round(channel*(1-amount)).toString(16).padStart(2,"0")).join("");
}

function whiteContrastRatio(hex) {
  const channels=[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255);
  const luminance=channels.map(channel=>channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4)
    .reduce((total,channel,index)=>total+channel*[.2126,.7152,.0722][index],0);
  return 1.05/(luminance+.05);
}

function accessibleButtonColor(hex) {
  let color=hex;
  for(let attempt=0;attempt<12&&whiteContrastRatio(color)<4.5;attempt++)color=darkenHexColor(color,.08);
  return color;
}

function shopPalette(values, accent, dark = false, themeStyle = "single") {
  const [paper, surface, raised, ink, muted, line, soft] = values;
  const buttonColor=accessibleButtonColor(accent);
  const pageBackground=themeStyle==="single"
    ?"var(--paper)"
    :`linear-gradient(125deg,${paper} 0%,${soft} 54%,${raised} 100%)`;
  const surfaceBackground=themeStyle==="single"
    ?"var(--white)"
    :`linear-gradient(140deg,${surface},${raised})`;
  const buttonBackground=themeStyle==="single"
    ?buttonColor
    :`linear-gradient(110deg,${buttonColor},${darkenHexColor(buttonColor,.12)})`;
  return {
    paper, surface, raised, ink, muted, line, soft, accent,
    accentStrong: buttonColor, accentText: "#ffffff",
    softer: paper, border: line, notice: soft, noticeBorder: line,
    noticeText: ink,pageBackground,surfaceBackground,buttonBackground,
    buttonText:"#ffffff"
  };
}

function themeItem(id, name, price, rarity, symbol, description, lightAccent, darkAccent, light, dark, themeStyle=THEME_STYLE_BY_ID[id]||"single") {
  return {
    id, category: "themes", themeStyle, rarity, name, price, symbol, description,
    designTokens:themeDesignTokens(id,themeStyle,symbol),
    colors: { light: lightAccent, dark: darkAccent },
    palette: {
      light: shopPalette(light, lightAccent, false, themeStyle),
      dark: shopPalette(dark, darkAccent, true, themeStyle)
    }
  };
}

function blendThemeColor(first,second,amount) {
  const firstChannels=[1,3,5].map(index=>parseInt(first.slice(index,index+2),16));
  const secondChannels=[1,3,5].map(index=>parseInt(second.slice(index,index+2),16));
  return "#"+firstChannels.map((channel,index)=>Math.round(channel+(secondChannels[index]-channel)*amount).toString(16).padStart(2,"0")).join("");
}

function generatedThemePalette(base,accent,secondary,dark) {
  const paper=dark?blendThemeColor(base,"#090f18",.12):blendThemeColor(base,"#ffffff",.08);
  const surface=dark?blendThemeColor(base,"#18222e",.2):blendThemeColor(base,"#ffffff",.28);
  const raised=dark?blendThemeColor(base,secondary,.16):blendThemeColor(base,secondary,.22);
  const ink=dark?"#f4f6fb":"#263142";
  const muted=dark?"#bdc7d4":"#606c7a";
  const line=dark?blendThemeColor(base,accent,.35):blendThemeColor(base,accent,.24);
  const soft=dark?blendThemeColor(base,secondary,.34):blendThemeColor(base,secondary,.4);
  return [paper,surface,raised,ink,muted,line,soft];
}

function seededThemeItem(seed) {
  const [id,name,price,rarity,symbol,description,themeStyle,lightAccent,darkAccent,lightBase,darkBase,lightSecondary,darkSecondary]=seed;
  return themeItem(
    id,name,price,rarity,symbol,description,lightAccent,darkAccent,
    generatedThemePalette(lightBase,lightAccent,lightSecondary,false),
    generatedThemePalette(darkBase,darkAccent,darkSecondary,true),
    themeStyle
  );
}

const CREATIVE_THEME_SEEDS=[
  ["porcelain-observatory","Porcelain Observatory",110,"Starter","🏺","Cool porcelain surfaces with a precise cobalt signal.","single","#285aa5","#82b8f5","#e5e9f2","#172338","#c7d3e8","#263c5a"],
  ["pomegranate-ward","Pomegranate Ward",135,"Starter","🍎","A deep pomegranate canvas warmed by soft rosewood panels.","single","#a83d51","#f08a9c","#f0d7dc","#321923","#e6bdc5","#502633"],
  ["saffron-archive","Saffron Archive",155,"Starter","📚","A bookish saffron paper palette with roasted amber accents.","single","#9b6315","#efbd65","#f1dfb8","#352813","#e8c982","#4a351b"],
  ["glacier-ward","Glacier Ward",175,"Starter","❄️","Glacial blue-green surfaces with clean alpine contrast.","single","#197b86","#6ed5d8","#d2eceb","#102c34","#b5ddda","#1b434b"],
  ["midnight-inkwell","Midnight Inkwell",195,"Starter","🖋️","Ink-dark study panels and a bright fountain-pen blue.","single","#4057bd","#a5afff","#e0e3f7","#151a31","#c6cced","#24294a"],
  ["cobalt-corridor","Cobalt Corridor",220,"Rare","🔷","A saturated cobalt atmosphere inspired by tiled hospital halls.","single","#1f57a4","#79aef2","#cfddf1","#12233d","#b8cee9","#1b3555"],
  ["rosewater-rx","Rosewater Rx",245,"Rare","🧴","Muted rosewater surfaces with a confident berry-red accent.","single","#a13c68","#ec8db3","#f1dce5","#321926","#e5bfd1","#4b2639"],
  ["fern-and-folio","Fern & Folio",270,"Rare","🌱","Fern-green reading surfaces with a quiet herbal secondary tone.","single","#39734c","#84c99b","#d8e8d5","#14281b","#bdd9b8","#203d2a"],
  ["plum-suture","Plum Suture",295,"Rare","🧵","A plum-toned theatre palette with a lilac instrument glint.","single","#713b8d","#c28ce2","#e4d7ec","#271832","#d1b8df","#382146"],
  ["copper-circuit","Copper Circuit",320,"Rare","🟤","Burnished copper and charcoal for a tactile engineering feel.","single","#985127","#e4a46f","#ead8c7","#2f1e17","#d9bea4","#45291b"],
  ["alpine-mint","Alpine Mint",345,"Rare","🏔️","Alpine frost paired with clear mountain-mint highlights.","single","#277d70","#72cdb4","#d4ebe4","#112c29","#b8ddd1","#1a4038"],
  ["vermilion-studio","Vermilion Studio",370,"Epic","🎨","Painterly vermilion over warm studio-paper surfaces.","single","#b33e2d","#f18c6f","#f0d8c8","#351b18","#e7b9a2","#51251f"],

  ["dawn-petri","Dawn Petri Dish",380,"Epic","🧫","A sunrise gradient flows from apricot glass into coral light.","gradient","#ba4e37","#f69c7b","#f4d5c6","#341c1a","#f2baa4","#55302b"],
  ["opal-skyline","Opal Skyline",410,"Epic","🏙️","A city-at-dawn blend of misty blue, lilac and opal highlights.","gradient","#5655a8","#aaa8ff","#dcdff0","#1c2034","#d3cfe8","#35334e"],
  ["mango-monsoon","Mango Monsoon",440,"Epic","🥭","Tropical mango gold meets rainwashed teal surfaces.","gradient","#a86612","#efbd51","#eed9ad","#302511","#c9e2d6","#1d403b"],
  ["polar-flare","Polar Flare",470,"Epic","🌠","A drifting arctic gradient with luminous aurora-green details.","gradient","#237b77","#72ddc8","#d0ebe7","#102a2d","#b8e3d2","#1b423e"],
  ["indigo-tide","Indigo Tide",500,"Epic","🌊","A deep-blue tide rolls into muted lavender card surfaces.","gradient","#494bb0","#9e9fff","#d7ddf1","#171a35","#c9c8eb","#272b4d"],
  ["copper-sunset","Copper Sunset",540,"Epic","🌆","A copper horizon blends into dusk plum and warm parchment.","gradient","#9a4f38","#e79a76","#edd4c4","#311b1a","#dec3c8","#4a2730"],
  ["mosslight-canopy","Mosslight Canopy",580,"Epic","🌳","Forest greens brighten into soft moss and sunlit leaf tones.","gradient","#47733a","#9fd477","#d9e7c7","#172619","#c9ddaa","#2a4024"],
  ["stardust-violet","Stardust Violet",620,"Legendary","✨","A cosmic violet gradient dotted with cool silver-blue panels.","gradient","#7049ac","#c2a0ff","#e1d8f1","#21172f","#cbd3eb","#33304e"],
  ["glacier-coral","Glacier Coral",660,"Legendary","🐠","Glacier blue and coral pink drift together without competing.","gradient","#187488","#64c8dc","#d0e7eb","#10252d","#f0c3c4","#472b34"],
  ["desert-supermoon","Desert Supermoon",700,"Legendary","🌕","Sandstone, moonlit mauve and a bold amber horizon.","gradient","#95601c","#edbd69","#ead7bc","#302415","#ddc8d8","#413049"],
  ["neon-reef","Neon Reef",750,"Legendary","🐠","Reef-green gradients glow against a dark tropical-water base.","gradient","#087e78","#43dfc2","#cceae2","#0b2025","#b4e1d7","#17413e"],

  ["cobalt-coral","Cobalt & Coral",390,"Epic","🔹","Confident cobalt and lively coral share balanced card surfaces.","mixed","#2859b7","#ff947e","#d6e0f3","#172239","#f0c5ba","#442b32"],
  ["rosewood-cyan","Rosewood & Cyan",420,"Epic","🌳","Rosewood warmth meets crisp cyan for a modern clinical contrast.","mixed","#9b4055","#6ad6e1","#efdde0","#301a22","#c5e3e3","#193b43"],
  ["lemon-lilac","Lemon & Lilac",450,"Epic","🍋","Citron yellow details offset soft violet and lavender panels.","mixed","#777621","#b6a0ef","#ecebc8","#242318","#d8c9ec","#332b43"],
  ["pine-berry","Pine & Berry",480,"Epic","🍇","Evergreen structure paired with berry-toned highlights.","mixed","#2f704a","#df83aa","#d8e8d9","#14251b","#e5c4d2","#3e2633"],
  ["blue-hour-copper","Blue Hour & Copper",510,"Epic","🌃","A dusky blue framework with fine copper-orange details.","mixed","#315a9c","#e2a06b","#d8e1ef","#172239","#e8cfb4","#3c2b21"],
  ["tangerine-teal","Tangerine & Teal",550,"Epic","🍊","Bright tangerine and deep teal bring an editorial energy.","mixed","#b84e24","#4ec5ae","#f0d9c9","#311e19","#bde2da","#153934"],
  ["lilac-citron","Lilac & Citron",590,"Epic","💜","Soft lilac panes punctuated by sharp citron-green accents.","mixed","#7556a5","#a4c852","#e3dcef","#211a2d","#d8e2b9","#2c3822"],
  ["ruby-and-jade","Ruby & Jade",630,"Legendary","💎","Jewel-like ruby and jade surfaces meet in a polished palette.","mixed","#a52f4b","#55ad7d","#f0d9dd","#321720","#b9ddc9","#1b3a2a"],
  ["ink-and-apricot","Ink & Apricot",670,"Legendary","🖊️","Near-black ink surfaces lit with warm apricot highlights.","mixed","#384e84","#e99a69","#dde2ef","#151b2a","#eed0ba","#422a21"],
  ["cloudberry-cobalt","Cloudberry & Cobalt",710,"Legendary","🍇","Nordic berry blush meets a clear, cool cobalt structure.","mixed","#385da6","#d67793","#d9e1f1","#172138","#e8c7d0","#40242e"],
  ["mauve-and-mint","Mauve & Mint",760,"Legendary","🌸","Muted mauve and fresh mint create a gentle dual-tone workspace.","mixed","#80527b","#64b99c","#e7dce8","#2a1c2a","#c6e0d4","#1b3b32"],

  ["atlas-of-stars","Atlas of Stars",780,"Legendary","🗺️","A celestial chart in layered navy, antique gold and starlight.","special","#6d58b7","#c7b4ff","#e3e1f0","#121827","#ead9a9","#302a42"],
  ["prism-ward","Prism Ward",820,"Legendary","🔮","Prismatic color bands refract through a calm clinical canvas.","special","#604cb6","#c09fff","#dedcf2","#181626","#c4e8e8","#243943"],
  ["hologram-greenhouse","Hologram Greenhouse",860,"Legendary","🌿","Translucent botanical greens with an iridescent violet sheen.","special","#367d65","#a0e9c4","#d9ebdf","#10251e","#ddc9ec","#30213b"],
  ["quartz-cathedral","Quartz Cathedral",900,"Legendary","💠","Mineral lilac and pale quartz evoke a quiet vaulted archive.","special","#6857a0","#b9a8ef","#e3deea","#211d2b","#d5c9e4","#33293d"],
  ["nebula-pharmacy","Nebula Pharmacy",940,"Legendary","🪐","A deep-space gradient with rare magenta and cyan glimmers.","special","#8550a8","#dc8fff","#e6d9ed","#191322","#c3e6e8","#203a46"],
  ["celestial-terracotta","Celestial Terracotta",980,"Legendary","🏺","Terracotta warmth framed by a midnight sky and pale star maps.","special","#a74e34","#f0a27d","#eed7cb","#2f1b1a","#d6c6df","#29253c"],
  ["aurora-vellum","Aurora Vellum",1020,"Legendary","📜","Archival vellum catches ribbons of emerald and northern-light blue.","special","#3e7772","#7de1ca","#e8dfc7","#172421","#c8ddd0","#1e3c3b"],
  ["coral-constellation","Coral Constellation",1060,"Legendary","🐠","Coral reefs and star maps merge in an expressive night palette.","special","#a8475a","#f091a3","#f0d9dc","#2d1820","#d9c6e5","#24263b"],
  ["goldleaf-xray","Goldleaf X-Ray",1100,"Legendary","🔬","Radiographic blue meets delicate antique-gold detailing.","special","#315c9f","#edc96d","#d6e0f0","#142039","#e9d8a7","#302a1d"],
  ["deepsea-levitation","Deepsea Levitation",1150,"Legendary","🌊","Floating cyan light and ink-blue depth create a surreal ocean lab.","special","#147f92","#70e2ed","#d1e8ed","#0e1e2b","#b9e6e8","#163747"],
  ["chromatic-anatomy","Chromatic Anatomy",1200,"Legendary","❤️","Anatomy-inspired jewel hues layered into a vivid special edition.","special","#9a3e68","#e7a1d4","#eddce7","#291726","#d2e8de","#1b3a30"]
];

window.SHOP_CATALOG = [
  themeItem("surgical-teal", "Surgical Scrubs Teal", 50, "Starter", "💉", "A calm, clean theatre-inspired workspace.", "#087f8c", "#52b8b0",
    ["#eef7f4","#ffffff","#f7fbfa","#15352f","#5b716a","#d5e6df","#dff3ed"],
    ["#101b19","#172823","#20342e","#effaf4","#afc3b9","#345047","#1d3a33"]),
  themeItem("clinical-sky", "Clinical Sky Blue", 60, "Starter", "☁️", "Bright blue surfaces with a clear, airy feel.", "#2385c5", "#77b9e8",
    ["#eff7fc","#ffffff","#f5faff","#17334a","#61788a","#d4e5f0","#dceefa"],
    ["#101a23","#172a38","#203646","#f0f7fc","#b1c6d5","#354e60","#1a3549"]),
  themeItem("matcha-lounge", "Matcha Study Lounge", 70, "Starter", "🌿", "Soft botanical greens for long revision sessions.", "#668b4b", "#a4c785",
    ["#f3f7ef","#ffffff","#f8fbf5","#293a21","#6d7d63","#dce7d2","#e8f1df"],
    ["#151b12","#202b1b","#2b3925","#f3f8ee","#bdc9b3","#46553c","#263522"]),
  themeItem("lavender-ward", "Lavender Ward", 80, "Starter", "💜", "A gentle violet study space with cool lavender panels.", "#8068bd", "#b6a4df",
    ["#f5f2fb","#ffffff","#faf8fd","#302744","#746b86","#e2dcef","#eee8f8"],
    ["#191520","#261f32","#342b43","#f6f1fc","#c4b8d2","#51445f","#30263f"]),
  themeItem("warm-parchment", "Warm Parchment", 90, "Starter", "📜", "Warm paper, ink and soft amber accents.", "#a36a32", "#dda66f",
    ["#faf5ed","#fffdf8","#fffaf1","#3d2e20","#80715e","#e8dccb","#f4e8d6"],
    ["#1d1813","#2c241c","#3a3025","#faf1e5","#c9b9a5","#574738","#382b1f"]),
  themeItem("nordic-clinic", "Nordic Clinic", 100, "Starter", "❄️", "Quiet slate-blue panels and crisp frost tones.", "#50758a", "#91b2c4",
    ["#f0f5f7","#ffffff","#f7fafb","#223944","#677a83","#d8e2e6","#e3edf0"],
    ["#111a1f","#1b2930","#263841","#edf5f8","#b3c2c9","#3c5059","#20323b"]),
  themeItem("cardiology-crimson", "Cardiology Crimson", 150, "Rare", "❤️", "A confident red-accented workspace with rose-tinted panels.", "#b43d4a", "#ed7e89",
    ["#fbf1f2","#ffffff","#fff8f8","#402329","#80666a","#ecd6d9","#f6e1e3"],
    ["#1e1417","#2d1d21","#3a282d","#fff1f2","#c9b4b8","#594047","#3a252a"]),
  themeItem("neurology-violet", "Neurology Violet", 180, "Rare", "🧠", "Deep violet highlights over cool, thoughtful surfaces.", "#7657a8", "#b59ce1",
    ["#f4f1f8","#ffffff","#faf8fc","#30263d","#736a7f","#e1d9e9","#ece5f3"],
    ["#19151f","#25202f","#322b3f","#f5f0fb","#beb3cb","#4b4158","#2d2639"]),
  themeItem("midnight-icu", "Midnight ICU", 200, "Rare", "🌙", "An immersive dark-blue night-shift workspace.", "#315b78", "#74a8c9",
    ["#edf3f7","#ffffff","#f5f9fc","#1c3445","#5d7484","#d4e0e8","#dceaf2"],
    ["#0c151d","#14232f","#1c303e","#eff7fc","#a9c1d1","#30495a","#192e3d"]),
  themeItem("emerald-pharmacy", "Emerald Pharmacy", 220, "Rare", "🧪", "Rich emerald accents and fresh mint surfaces.", "#287d62", "#70c6a5",
    ["#edf7f2","#ffffff","#f5fbf7","#1c392d","#5e786b","#d1e6da","#dcefe4"],
    ["#101b16","#192b22","#22382c","#edf9f2","#abc5b4","#365345","#1b392d"]),
  themeItem("sunset-rounds", "Sunset Rounds", 230, "Rare", "🌇", "A warm coral palette inspired by the end of rounds.", "#b85a3e", "#eb9a78",
    ["#fbf2ee","#ffffff","#fff9f6","#422920","#816c62","#ebd9d0","#f7e5dc"],
    ["#1d1613","#2b211c","#392a23","#fff3eb","#cbb7aa","#59453a","#392820"]),
  themeItem("coffee-library", "Coffeehouse Library", 250, "Rare", "☕", "Warm walnut panels for a focused library atmosphere.", "#805b43", "#c49b7d",
    ["#f7f2ed","#fffdfa","#fbf7f2","#392b22","#7a6c61","#e7dcd1","#f0e5d9"],
    ["#1b1714","#29221c","#382e26","#f8f0e8","#c2b2a1","#514437","#34291f"]),
  themeItem("cyberpunk-lab", "Cyberpunk Lab", 300, "Epic", "⚡", "Electric violet, sharp edges and luminous lab accents.", "#8753d4", "#d36cff",
    ["#f4f0fb","#ffffff","#faf7ff","#302344","#746487","#e0d5f1","#ece2fb"],
    ["#15111d","#211a2d","#2c2340","#f8f0ff","#c0aed2","#49385d","#2c1f3c"]),
  themeItem("bioluminescent-ocean", "Bioluminescent Ocean", 350, "Epic", "🌊", "Glowing aqua details on deep ocean surfaces.", "#087f96", "#35dbe8",
    ["#edf7f8","#ffffff","#f5fbfc","#19383d","#607b80","#d4e6e8","#d9f0f1"],
    ["#0d191d","#15282e","#1d353c","#eafcfd","#a9c9cc","#31535a","#183941"]),
  themeItem("royal-pathology", "Royal Pathology Gold", 400, "Epic", "🧬", "Regal gold accents on a rich ivory-and-ink palette.", "#967019", "#e5bf62",
    ["#f8f5ec","#fffefa","#fcfaf3","#3c321b","#7c7254","#e8dfc7","#f2ead4"],
    ["#1b1810","#292419","#373020","#fbf5df","#c7bb91","#554a32","#362d1b"]),
  themeItem("obsidian-cyan", "Obsidian & Neon Cyan", 450, "Epic", "💠", "Obsidian surfaces with high-energy cyan highlights.", "#147985", "#65edf1",
    ["#edf5f6","#ffffff","#f5fbfc","#17383d","#5d777a","#d2e4e6","#d9edef"],
    ["#0d171a","#14262a","#1b3439","#efffff","#a7d2d3","#2e5155","#16383c"]),
  themeItem("sakura-campus", "Sakura Campus", 500, "Epic", "🌸", "Sakura pink accents over a soft, welcoming campus palette.", "#b85f89", "#ee9bc2",
    ["#fbf1f5","#ffffff","#fff8fb","#422735","#816875","#ecd8e1","#f6e2eb"],
    ["#1e151b","#2d2028","#3b2b35","#fff2f8","#cbb7c1","#59434f","#3a2532"]),
  themeItem("aurora-night", "Aurora Borealis Night", 600, "Legendary", "🌌", "A shifting aurora-inspired palette for deep-focus sessions.", "#397c79", "#72e2cf",
    ["#eef6f4","#ffffff","#f5fbfa","#1c3735","#607a77","#d5e5e2","#dcefeb"],
    ["#0e1919","#172828","#203738","#effcf8","#a9c8c0","#345451","#1a3b39"]),
  themeItem("holographic-dna", "Holographic DNA", 800, "Legendary", "🧬", "Iridescent violet panels with vivid, futuristic highlights.", "#5d57ba", "#9d9cff",
    ["#f2f1fa","#ffffff","#f8f7fd","#292846","#6b6b85","#dddced","#e7e5f5"],
    ["#14141e","#1f2030","#2b2d42","#f4f3ff","#b5b7d0","#43465f","#25273d"]),
  themeItem("golden-stethoscope", "Golden Stethoscope Luxe", 1000, "Legendary", "🏆", "A polished gold-and-cream suite with premium contrast.", "#a27a20", "#f1cf70",
    ["#f8f5ec","#fffefa","#fcfaf3","#3b321d","#7c7257","#e8dfca","#f2ead7"],
    ["#1b1811","#292418","#373020","#fcf6e5","#c9bd98","#554b34","#362e1d"]),
  themeItem("azure-neuro", "Azure Neuro", 120, "Starter", "🧠", "A vivid cobalt study canvas with bright blue surfaces.", "#1d5bc4", "#79aaff",
    ["#dceafe","#edf4ff","#cddfff","#132d56","#435b80","#a8c0eb","#bcd3fa"],
    ["#0c1933","#132544","#1b3156","#edf4ff","#b7c8e3","#344f79","#223c67"]),
  themeItem("cranberry-rounds", "Cranberry Rounds", 140, "Starter", "💉", "Rich cranberry accents and visibly rose-tinted light surfaces.", "#b9314a", "#f17891",
    ["#ffe0e4","#fff0f2","#ffd0d8","#4b1820","#80515b","#ebb1bc","#f6bdc6"],
    ["#241116","#341921","#4a222d","#fff1f4","#d3b2b9","#69404d","#502532"]),
  themeItem("citrus-lab", "Citrus Lab", 160, "Starter", "🍋", "A bright citrus palette for energetic daytime revision.", "#878316", "#d9d96c",
    ["#f5f4c9","#fbf9df","#ecebaf","#3c3b0d","#6c6d31","#d5d599","#e7e7a0"],
    ["#1c1c0c","#2a2a12","#3b3b19","#f8f6dd","#c9c798","#57572c","#393916"]),
  themeItem("arctic-blueprint", "Arctic Blueprint", 180, "Rare", "❄️", "Cool cyan-blue panels with a strong clinical-blue accent.", "#167c9a", "#62cbe3",
    ["#d5f1f8","#eaf9fc","#c6e8f2","#103747","#457282","#9ccbd8","#a9dce8"],
    ["#0b1c22","#132d37","#1b3d49","#eaf8fc","#aac4cb","#34545e","#1e515f"]),
  themeItem("orchid-atrium", "Orchid Atrium", 200, "Rare", "🌷", "Deep orchid surfaces pair with soft plum and lilac accents.", "#8e3aaa", "#d394f1",
    ["#f0ddfa","#f9edff","#e7c9f3","#42174d","#785482","#d4addf","#d9b2eb"],
    ["#1b1020","#2a1932","#392044","#faefff","#c9b2d1","#594168","#44214f"]),
  themeItem("tidal-glass", "Tidal Glass", 240, "Rare", "🌊", "A layered teal-to-mint gradient across the page and cards.", "#087f8c", "#60ddd1",
    ["#d3f6f1","#e9fcf8","#bceee4","#093c38","#3c6b65","#8fd7cd","#98e3d8"],
    ["#0b1e20","#122d30","#1b4141","#edfffb","#a8ccc6","#2e5b59","#17605d"],"gradient"),
  themeItem("peach-morning", "Peach Morning", 260, "Rare", "🌅", "A warm peach-and-coral gradient brightens every study surface.", "#c54d36", "#ff9c79",
    ["#ffe6d7","#fff2e9","#ffd5bd","#4e251c","#80584d","#edb39c","#ffc3a4"],
    ["#241511","#372019","#4a2a20","#fff1e9","#d4b8aa","#6a4739","#613322"],"gradient"),
  themeItem("lavender-dawn", "Lavender Dawn", 280, "Rare", "🌄", "A soft violet horizon with saturated lilac panels.", "#7046b8", "#bb9cff",
    ["#e8ddff","#f4edff","#d5c6fa","#281b4b","#61527c","#b9a7e8","#cbb8f4"],
    ["#181327","#251b3b","#34264f","#f4efff","#c5b9dc","#51416c","#47336d"],"gradient"),
  themeItem("lime-pulse", "Lime Pulse", 320, "Epic", "💚", "A crisp lime-to-forest gradient for high-energy study sessions.", "#477d1c", "#a9df67",
    ["#e4f4cf","#f2f9e6","#cceaa4","#203a10","#587044","#a9c78b","#badf91"],
    ["#131f0d","#203218","#2d4720","#f1f8e8","#bdcfae","#435c34","#385a22"],"gradient"),
  themeItem("rose-gold-dusk", "Rose Gold Dusk", 360, "Epic", "🌇", "A rose and copper gradient with rich blush surfaces.", "#a33f5c", "#e98ca8",
    ["#f8dce6","#fff0f4","#edc0cf","#451b2b","#78505e","#d9a1b2","#e8b3c2"],
    ["#21121a","#321b26","#462432","#fff0f4","#d0b1bc","#67404f","#582538"],"gradient"),
  themeItem("plum-and-gold", "Plum & Gold", 400, "Epic", "👑", "Royal plum surfaces balanced with luminous gold details.", "#62408d", "#d8b15e",
    ["#eee1f6","#f8f0fb","#e5cfef","#35203e","#705579","#c8add4","#e8d596"],
    ["#1d1523","#2c2034","#3b2b45","#fbf1ff","#c7b6d1","#594664","#655126"],"mixed"),
  themeItem("cobalt-tangerine", "Cobalt & Tangerine", 430, "Epic", "🍊", "Cool cobalt and lively orange accents share the interface.", "#2459bd", "#ff9b59",
    ["#e1eaff","#f1f5ff","#cbd9ff","#142750","#4d5e83","#aebee8","#ffd2aa"],
    ["#10182b","#1a2742","#243755","#f2f6ff","#bdc8dc","#405579","#714329"],"mixed"),
  themeItem("forest-orchid", "Forest & Orchid", 460, "Epic", "🌿", "Botanical green panels meet bright orchid accents.", "#39724e", "#c68ce2",
    ["#e1f1e4","#f0f8ef","#cbe4d0","#183b29","#4e7058","#a8c9ad","#e4c4ef"],
    ["#101d16","#1a2c20","#253b2d","#eff9f0","#b6c8b8","#3c5844","#57366b"],"mixed"),
  themeItem("rose-and-slate", "Rose & Slate", 500, "Epic", "🌹", "Rose-pink highlights sit over a composed slate-blue canvas.", "#ad4668", "#e992ac",
    ["#f6e0e7","#fff1f4","#e9cbd5","#283344","#586779","#bdc5d1","#f0c2d0"],
    ["#171b24","#242b37","#303b49","#f5f0f2","#bdc1c8","#495360","#633748"],"mixed"),
  themeItem("teal-copper", "Teal & Copper", 540, "Epic", "🟠", "Deep teal panels contrast with warm copper rewards and buttons.", "#087f83", "#ed9a65",
    ["#d9f0ec","#effaf7","#bfdfd8","#12343a","#4a6b70","#9ec7c3","#f0c5a5"],
    ["#0d1d21","#182b30","#213a3f","#eef9f8","#b6c8c8","#3b5d62","#70442e"],"mixed"),
  themeItem("celestial-theatre", "Celestial Theatre", 650, "Legendary", "🌌", "An exclusive indigo night with a vivid star-bright gradient.", "#5249a7", "#aaa2ff",
    ["#e5e3ff","#f2f0ff","#d2ceff","#242044","#5b587c","#b2aedf","#c3bfff"],
    ["#111122","#1b1b35","#282747","#f4f2ff","#bbb8d6","#48466c","#45417f"],"special"),
  themeItem("bioluminescent-lab", "Bioluminescent Lab", 700, "Legendary", "🧫", "An exclusive deep-sea gradient with electric mint highlights.", "#087e7b", "#58e3cf",
    ["#d7f3ed","#ecfcf7","#b8e4d8","#103b38","#416b65","#93c9bb","#a8e8d7"],
    ["#0b1b1d","#122b2d","#1b3d3d","#effdfa","#a9cbc5","#315857","#155b56"],"special"),
  themeItem("marble-observatory", "Marble Observatory", 760, "Legendary", "🏛️", "A luminous mineral palette with layered stone-like gradients.", "#65599b", "#b4a1ef",
    ["#e6e1f1","#f4f0f8","#d2c9e3","#2d263e","#625b70","#b9b0c9","#e7d9bb"],
    ["#17151e","#252230","#342f40","#f5f1fa","#c2bbc9","#4d4658","#66563d"],"special"),
  themeItem("botanical-glasshouse", "Botanical Glasshouse", 820, "Legendary", "🌿", "A vivid glasshouse palette with layered green botanical surfaces.", "#327d60", "#8bd4a8",
    ["#d8f1df","#eaf8ed","#c0e5ca","#173d2b","#4b7259","#9ec9aa","#b4e2bf"],
    ["#0c1d14","#152c1d","#203b2a","#edf8ef","#b4cbb9","#3a5b43","#28543a"],"special"),
  themeItem("holo-atlas", "Holo Atlas", 900, "Legendary", "🗺️", "An exclusive prismatic mix of violet, cyan and blue.", "#6057bd", "#a8a0ff",
    ["#e5e4ff","#f1f1ff","#d2dcff","#25244a","#5b5e82","#b6b7e5","#b9e8ef"],
    ["#131421","#202235","#2c3049","#f3f5ff","#b9bdd6","#454a68","#334f69"],"special"),
  themeItem("winter-wonder-ward","Winter Wonder Ward",580,"Epic","🎄","Frosted clinic glass, snowflake patterns and a cool winter glow.","#387b9e","#78c7ed",
    ["#e5f2f8","#f4fbff","#d7eaf3","#183342","#5b7785","#b8d5e0","#d9edf5"],
    ["#101d27","#182b37","#223b48","#eefaff","#b0cad5","#3b5d6d","#1d3948"],"special"),
  themeItem("spring-sakura-festival","Spring Sakura Festival",620,"Epic","🌸","Petal-pink glass, soft spring light and a playful blossom finish.","#a84f76","#ef9fc0",
    ["#f7e5ec","#fff5f8","#efd3df","#432333","#806779","#dbb8ca","#f5dce7"],
    ["#21151d","#30212b","#402b38","#fff2f8","#ceb9c5","#63495a","#482b3d"],"special"),
  themeItem("new-year-fireworks","New Year Fireworks",720,"Legendary","🎆","Midnight-blue surfaces lit with celebratory gold and violet sparks.","#5961bd","#c1a8ff",
    ["#e1e3f5","#f3f4fc","#d0d5ef","#242744","#5f6380","#b1b8df","#e9d9a6"],
    ["#121523","#1d2336","#292f47","#f4f4fc","#b9bfd7","#414c6c","#443552"],"special"),

  ...CREATIVE_THEME_SEEDS.map(seededThemeItem),

  {id:"navy-scrubs",category:"scrubs",slot:"outfit",rarity:"Starter",name:"Classic Navy Scrubs",price:50,symbol:"🩺",color:"#315b78",description:"A clean navy scrub set."},
  {id:"surgical-teal-scrubs",category:"scrubs",slot:"outfit",rarity:"Starter",name:"Surgical Teal Scrubs",price:75,symbol:"🩺",color:"#087f8c",description:"Fresh teal theatre scrubs."},
  {id:"burgundy-resident",category:"scrubs",slot:"outfit",rarity:"Rare",name:"Burgundy Resident Scrubs",price:180,symbol:"🩺",color:"#8c3446",description:"A deep burgundy resident uniform."},
  {id:"night-scrubs",category:"scrubs",slot:"outfit",rarity:"Rare",name:"Black Night-Shift Scrubs",price:220,symbol:"🩺",color:"#27323d",description:"A dark shift-ready scrub set."},
  {id:"white-coat",category:"scrubs",slot:"outfit",rarity:"Starter",name:"Crisp Attending White Coat",price:100,symbol:"🥼",color:"#9db6bf",description:"A classic white coat over your chosen avatar."},
  {id:"embroidered-coat",category:"scrubs",slot:"outfit",rarity:"Epic",name:"Custom Embroidered Coat",price:400,symbol:"🥼",color:"#547d8a",description:"A tailored coat with a METROS insignia."},
  {id:"chief-coat",category:"scrubs",slot:"outfit",rarity:"Legendary",name:"Gold-Trimmed Chief Coat",price:700,symbol:"🥼",color:"#a27a20",description:"A chief coat with a gold trim."},
  {id:"littmann",category:"scrubs",slot:"accessory",rarity:"Rare",name:"Clinical Stethoscope",price:200,symbol:"🩺",color:"#b43d4a",description:"A bright stethoscope charm."},
  {id:"loupes",category:"scrubs",slot:"accessory",rarity:"Epic",name:"Surgical Loupes",price:350,symbol:"🔍",color:"#7657a8",description:"Precision loupes for your avatar."},
  {id:"head-mirror",category:"scrubs",slot:"accessory",rarity:"Rare",name:"Head Mirror",price:150,symbol:"🪞",color:"#50758a",description:"A classic head-mirror badge."},
  {id:"otoscope",category:"scrubs",slot:"accessory",rarity:"Rare",name:"Otoscope Kit",price:160,symbol:"🔦",color:"#287d62",description:"A compact otoscope accessory."},
  {id:"coffee-drip",category:"scrubs",slot:"accessory",rarity:"Starter",name:"Coffee IV Drip",price:90,symbol:"☕",color:"#805b43",description:"A little caffeine for long study nights."},
  {id:"dna-pin",category:"scrubs",slot:"accessory",rarity:"Epic",name:"DNA Helix Pin",price:300,symbol:"🧬",color:"#5d57ba",description:"An iridescent DNA lapel pin."},
  {id:"brain-badge",category:"scrubs",slot:"accessory",rarity:"Rare",name:"Brain Badge",price:180,symbol:"🧠",color:"#7657a8",description:"A neuroscience badge for your coat."},
  {id:"heart-badge",category:"scrubs",slot:"accessory",rarity:"Rare",name:"Heart Badge",price:180,symbol:"❤️",color:"#b43d4a",description:"A cardiology badge for your coat."},
  {id:"cyber-visor",category:"scrubs",slot:"accessory",rarity:"Legendary",name:"Cyber-Medic Visor",price:650,symbol:"🛡️",color:"#35dbe8",description:"A luminous visor with a futuristic finish."},
  {id:"avatar-pediatrics",category:"scrubs",slot:"avatar",rarity:"Starter",name:"Pediatrics Buddy",price:90,symbol:"🧸",color:"#c34f82",description:"A warm, friendly pediatric-care avatar.",previewSymbol:"🧑‍⚕️"},
  {id:"avatar-radiology",category:"scrubs",slot:"avatar",rarity:"Rare",name:"Radiology Specialist",price:180,symbol:"🩻",color:"#315b78",description:"A cool-toned imaging specialist avatar.",previewSymbol:"🩻"},
  {id:"avatar-anatomy",category:"scrubs",slot:"avatar",rarity:"Epic",name:"Anatomy Explorer",price:300,symbol:"🫀",color:"#a34155",description:"A vivid anatomy-inspired medical avatar.",previewSymbol:"🫀"},
  {id:"avatar-emergency",category:"scrubs",slot:"avatar",rarity:"Rare",name:"Emergency Medic",price:220,symbol:"🚑",color:"#a83232",description:"A high-visibility emergency-care avatar.",previewSymbol:"🚑"},
  {id:"skin-orchid-scrubs",category:"scrubs",slot:"outfit",rarity:"Rare",name:"Orchid Night-Shift Scrubs",price:240,symbol:"🌙",color:"#68448e",description:"A rich violet scrub skin with a night-shift finish."},
  {id:"skin-seaglass-coat",category:"scrubs",slot:"outfit",rarity:"Rare",name:"Sea Glass Coat Skin",price:260,symbol:"🧥",color:"#278b87",description:"A bright sea-glass palette for your avatar's coat."},
  {id:"skin-coral-rounds",category:"scrubs",slot:"outfit",rarity:"Epic",name:"Coral Rounds Jacket",price:360,symbol:"🪸",color:"#c8523f",description:"A warm coral layer for clinical rounds."},
  {id:"skin-gold-stitch",category:"scrubs",slot:"outfit",rarity:"Legendary",name:"Gold-Stitch Theatre Coat",price:700,symbol:"✨",color:"#9a711c",description:"An exclusive gold-accented profile skin."},
  {id:"orbit-pin",category:"scrubs",slot:"accessory",rarity:"Epic",name:"Orbit Pin",price:320,symbol:"🪐",color:"#5361b4",description:"A miniature orbit emblem for your avatar."},
  {id:"leaf-stethoscope",category:"scrubs",slot:"accessory",rarity:"Rare",name:"Botanical Stethoscope Charm",price:210,symbol:"🍃",color:"#39724e",description:"A green botanical charm for your coat."},
  {id:"prism-caduceus",category:"scrubs",slot:"accessory",rarity:"Legendary",name:"Prism Caduceus",price:620,symbol:"⚕️",color:"#6b55b7",description:"A prismatic clinical emblem with a vivid glow."},

  {id:"ecg-frame",category:"frames",slot:"frame",rarity:"Rare",name:"ECG Pulse Ring",price:200,symbol:"〰️",color:"#b43d4a",description:"A crisp ECG-red avatar ring."},
  {id:"dna-frame",category:"frames",slot:"frame",rarity:"Epic",name:"DNA Double-Helix Frame",price:350,symbol:"🧬",color:"#5d57ba",description:"A violet double-ring profile frame."},
  {id:"hex-frame",category:"frames",slot:"frame",rarity:"Epic",name:"Neon Cyan Hexagon",price:400,symbol:"⬡",color:"#35dbe8",description:"A glowing cyan profile frame."},
  {id:"caduceus-frame",category:"frames",slot:"frame",rarity:"Legendary",name:"Golden Caduceus Wreath",price:800,symbol:"⚕️",color:"#e5bf62",description:"A gold-accented clinical profile frame."},
  {id:"flame-frame",category:"frames",slot:"frame",rarity:"Epic",name:"Flaming Streak Aura",price:450,symbol:"🔥",color:"#ed7e42",description:"A warm aura for your study streak."},
  {id:"prism-frame",category:"frames",slot:"frame",rarity:"Legendary",name:"Holographic Prism Ring",price:750,symbol:"💎",color:"#9d9cff",description:"A luminous holographic avatar frame."},
  {id:"title-anatomy",category:"frames",slot:"title",rarity:"Starter",name:"Anatomy Ace",price:100,symbol:"🦴",color:"#50758a",description:"Show Anatomy Ace beneath your name."},
  {id:"title-pharmacology",category:"frames",slot:"title",rarity:"Rare",name:"Pharmacology Wizard",price:180,symbol:"💊",color:"#287d62",description:"Show Pharmacology Wizard beneath your name."},
  {id:"title-night",category:"frames",slot:"title",rarity:"Rare",name:"Night Shift Survivor",price:220,symbol:"🌙",color:"#315b78",description:"Show Night Shift Survivor beneath your name."},
  {id:"title-chief",category:"frames",slot:"title",rarity:"Legendary",name:"Chief Resident",price:800,symbol:"🏅",color:"#a27a20",description:"Show Chief Resident beneath your name."},
  {id:"title-surgeon",category:"frames",slot:"title",rarity:"Epic",name:"Future Surgeon",price:400,symbol:"⚕️",color:"#087f8c",description:"Show Future Surgeon beneath your name."},
  {id:"title-cardio",category:"frames",slot:"title",rarity:"Epic",name:"Cardio Legend",price:450,symbol:"❤️",color:"#b43d4a",description:"Show Cardio Legend beneath your name."},
  {id:"title-code",category:"frames",slot:"title",rarity:"Rare",name:"Code Blue Hero",price:250,symbol:"🚑",color:"#2385c5",description:"Show Code Blue Hero beneath your name."},
  {id:"orbit-frame",category:"frames",slot:"frame",rarity:"Epic",name:"Orbit Halo Frame",price:430,symbol:"🪐",color:"#5361b4",description:"A dotted orbital halo around your profile avatar."},
  {id:"laurel-frame",category:"frames",slot:"frame",rarity:"Legendary",name:"Laurel Scholar Frame",price:780,symbol:"🌿",color:"#39724e",description:"A double-ring laurel frame for your profile."},
  {id:"circuit-frame",category:"frames",slot:"frame",rarity:"Epic",name:"Circuit Pulse Frame",price:520,symbol:"⚡",color:"#087f96",description:"A crisp electronic-blue frame for your avatar."},
  {id:"rose-window-frame",category:"frames",slot:"frame",rarity:"Rare",name:"Rose Window Frame",price:330,symbol:"🌹",color:"#b34c78",description:"A dotted rose border with a soft glowing edge."},
  {id:"title-ward-rounder",category:"frames",slot:"title",rarity:"Starter",name:"Ward Rounder",price:140,symbol:"🩺",color:"#278b87",description:"Show Ward Rounder beneath your name."},
  {id:"title-anatomy-navigator",category:"frames",slot:"title",rarity:"Rare",name:"Anatomy Navigator",price:260,symbol:"🫀",color:"#a34155",description:"Show Anatomy Navigator beneath your name."},
  {id:"title-clinical-scholar",category:"frames",slot:"title",rarity:"Epic",name:"Clinical Scholar",price:420,symbol:"📚",color:"#5361b4",description:"Show Clinical Scholar beneath your name."},
  {id:"title-future-consultant",category:"frames",slot:"title",rarity:"Legendary",name:"Future Consultant",price:850,symbol:"🏅",color:"#9a711c",description:"Show Future Consultant beneath your name."},

  {id:"streak-shield",category:"boosters",rarity:"Epic",name:"One-Day Streak Freeze",price:1000,symbol:"🛡️",description:"Adds one freeze to your inventory. It automatically protects one missed day between check-ins; multiple missed days still break a streak.",available:true},
  {id:"double-xp",category:"boosters",rarity:"Rare",name:"48-Hour Double XP Token",price:200,symbol:"⚡",description:"Activate a token to double all XP rewards awarded by the Hub for 48 hours.",available:true},
  {id:"hint-pass",category:"boosters",rarity:"Starter",name:"Quiz Hint Pass",price:75,symbol:"💡",description:"Spend one pass to reveal an admin-authored hint for a quiz you have unlocked. Quiz questions remain in Google Forms.",available:true},
  {id:"pomodoro-chimes",category:"boosters",slot:"chime",rarity:"Rare",name:"Custom Pomodoro Chime Pack",price:180,symbol:"🔔",description:"A bright three-note bell plays when your focus session or break ends."}
];
