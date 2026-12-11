// Translations: en, es, fr, ja, zh-Hans, zh-Hant
export const LANGS = {
  en: "English", es: "Español", fr: "Français", ja: "日本語", "zh-Hans": "简体中文", "zh-Hant": "繁體中文",
};

const T = {
  en: {
    tagline: "One drop of potion. Fifty bolts of lightning. Pour through runic gates, colour your magic, and hit every monster's weakness.",
    play: "Play", chooseLevel: "Choose a level", start: "Start!", paused: "Paused", resume: "Resume", retry: "Retry",
    levels: "Levels", next: "Next level", victory: "Victory!", defeat: "Defeat", level: "Level {n}",
    act1: "Act I — The Ember Road", act2: "Act II — The Crumbling Crypt", act3: "Act III — The Storm Peak",
    fire: "Fire", frost: "Frost", storm: "Storm",
    triangleHint: "Each element deals ×2 to the next one and ×0.5 to the one before.",
    weakTo: "Weak to {el}", shifting: "Shifts element", shield: "Shielded",
    tapToPour: "Tap to pour!",
    resultWin: "{n} drops left in the flask.", resultLoseReach: "A monster reached the cauldron!", resultLoseEmpty: "The flask ran dry…",
    imp: "Ember Imp", golem: "Frost Golem", wisp: "Spark Wisp", brute: "Magma Brute", wraith: "Ice Wraith", ogre: "Thunder Ogre", knight: "Prism Knight",
    bigGolem: "Giant Frost Golem", bigBrute: "Giant Magma Brute",
    boss: "BOSS!", weak: "WEAK!", resist: "resist",
    tips: [
      "Tap to pour a drop. Gates multiply drops and give them their colour.",
      "Fire scorches Frost. Aim the stream through orange gates!",
      "Gates on the move! Time your pour.",
      "Spark Wisps are fast. Frost freezes them in place.",
      "Boss! A giant Frost Golem. Fire is your friend.",
      "Drops chip away at the crumbling stone. Dig a path to the big gates!",
      "Spinners bat drops around. Use them, or avoid them.",
      "Locked gates open once their crystal is hit enough times.",
      "Ice Wraiths are shielded. Break the shield first, then melt them.",
      "Boss! A giant Magma Brute. Bring the storm.",
      "Conveyors carry drops sideways under the gates.",
      "Pegs scatter drops everywhere. Lucky streaks ahead!",
      "Prism Knights change element every few seconds. Watch their colour!",
      "Everything at once. Keep calm and pour.",
      "Final boss: the Thunder Ogre. Frost beats Storm!",
    ],
  },
  es: {
    tagline: "Una gota de poción. Cincuenta rayos. Vierte a través de puertas rúnicas, colorea tu magia y golpea la debilidad de cada monstruo.",
    play: "Jugar", chooseLevel: "Elige un nivel", start: "¡Empezar!", paused: "Pausa", resume: "Continuar", retry: "Reintentar",
    levels: "Niveles", next: "Siguiente", victory: "¡Victoria!", defeat: "Derrota", level: "Nivel {n}",
    act1: "Acto I — El camino de brasas", act2: "Acto II — La cripta en ruinas", act3: "Acto III — La cumbre tormentosa",
    fire: "Fuego", frost: "Hielo", storm: "Tormenta",
    triangleHint: "Cada elemento hace ×2 al siguiente y ×0,5 al anterior.",
    weakTo: "Débil a {el}", shifting: "Cambia de elemento", shield: "Con escudo",
    tapToPour: "¡Toca para verter!",
    resultWin: "Quedan {n} gotas en el frasco.", resultLoseReach: "¡Un monstruo llegó al caldero!", resultLoseEmpty: "El frasco se vació…",
    imp: "Diablillo de brasa", golem: "Gólem de hielo", wisp: "Chispa errante", brute: "Bruto de magma", wraith: "Espectro de hielo", ogre: "Ogro del trueno", knight: "Caballero prisma",
    bigGolem: "Gólem de hielo gigante", bigBrute: "Bruto de magma gigante",
    boss: "¡JEFE!", weak: "¡DÉBIL!", resist: "resiste",
    tips: [
      "Toca para verter una gota. Las puertas multiplican las gotas y les dan su color.",
      "El fuego quema el hielo. ¡Apunta a las puertas naranjas!",
      "¡Puertas en movimiento! Calcula bien el momento.",
      "Las chispas son rápidas. El hielo las detiene.",
      "¡Jefe! Un gólem de hielo gigante. El fuego es tu aliado.",
      "Las gotas desgastan la piedra. ¡Abre camino hacia las grandes puertas!",
      "Los molinetes lanzan las gotas. Úsalos o evítalos.",
      "Las puertas cerradas se abren al golpear su cristal varias veces.",
      "Los espectros tienen escudo. Rómpelo y luego derrítelos.",
      "¡Jefe! Un bruto de magma gigante. Trae la tormenta.",
      "Las cintas llevan las gotas de lado bajo las puertas.",
      "Los clavos esparcen las gotas. ¡Rachas de suerte!",
      "Los caballeros prisma cambian de elemento. ¡Fíjate en su color!",
      "Todo a la vez. Calma y a verter.",
      "Jefe final: el Ogro del trueno. ¡El hielo vence a la tormenta!",
    ],
  },
  fr: {
    tagline: "Une goutte de potion. Cinquante éclairs. Versez à travers des portes runiques, colorez votre magie et frappez la faiblesse de chaque monstre.",
    play: "Jouer", chooseLevel: "Choisissez un niveau", start: "C'est parti !", paused: "Pause", resume: "Reprendre", retry: "Réessayer",
    levels: "Niveaux", next: "Niveau suivant", victory: "Victoire !", defeat: "Défaite", level: "Niveau {n}",
    act1: "Acte I — La route des braises", act2: "Acte II — La crypte en ruine", act3: "Acte III — Le pic des orages",
    fire: "Feu", frost: "Givre", storm: "Orage",
    triangleHint: "Chaque élément inflige ×2 au suivant et ×0,5 au précédent.",
    weakTo: "Faible au {el}", shifting: "Change d'élément", shield: "Bouclier",
    tapToPour: "Touchez pour verser !",
    resultWin: "Il reste {n} gouttes dans la fiole.", resultLoseReach: "Un monstre a atteint le chaudron !", resultLoseEmpty: "La fiole est vide…",
    imp: "Diablotin de braise", golem: "Golem de givre", wisp: "Feu follet", brute: "Brute de magma", wraith: "Spectre de glace", ogre: "Ogre du tonnerre", knight: "Chevalier prisme",
    bigGolem: "Golem de givre géant", bigBrute: "Brute de magma géante",
    boss: "BOSS !", weak: "FAIBLE !", resist: "résiste",
    tips: [
      "Touchez pour verser une goutte. Les portes multiplient les gouttes et leur donnent leur couleur.",
      "Le feu brûle le givre. Visez les portes orange !",
      "Des portes mobiles ! Choisissez bien votre moment.",
      "Les feux follets sont rapides. Le givre les arrête.",
      "Boss ! Un golem de givre géant. Le feu est votre allié.",
      "Les gouttes creusent la pierre friable. Ouvrez un passage vers les grosses portes !",
      "Les tourniquets renvoient les gouttes. Utilisez-les ou évitez-les.",
      "Les portes verrouillées s'ouvrent quand leur cristal est assez touché.",
      "Les spectres ont un bouclier. Brisez-le, puis faites-les fondre.",
      "Boss ! Une brute de magma géante. Déchaînez l'orage.",
      "Les tapis roulants emportent les gouttes sous les portes.",
      "Les picots dispersent les gouttes. Place à la chance !",
      "Les chevaliers prisme changent d'élément. Surveillez leur couleur !",
      "Tout à la fois. Gardez votre calme et versez.",
      "Boss final : l'Ogre du tonnerre. Le givre bat l'orage !",
    ],
  },
  ja: {
    tagline: "ポーション一滴が、五十の稲妻に。ルーンのゲートに注いで魔法を染め、モンスターの弱点を突け！",
    play: "プレイ", chooseLevel: "ステージを選ぶ", start: "スタート！", paused: "ポーズ", resume: "つづける", retry: "リトライ",
    levels: "ステージ", next: "次のステージ", victory: "勝利！", defeat: "敗北", level: "ステージ {n}",
    act1: "第1幕 — 燃えさしの道", act2: "第2幕 — 崩れゆく地下墓所", act3: "第3幕 — 嵐の頂",
    fire: "炎", frost: "氷", storm: "雷",
    triangleHint: "各属性は次の属性に×2、前の属性に×0.5のダメージ。",
    weakTo: "{el}に弱い", shifting: "属性が変わる", shield: "シールド持ち",
    tapToPour: "タップで注ごう！",
    resultWin: "フラスコに{n}滴残った。", resultLoseReach: "モンスターが大釜に到達した！", resultLoseEmpty: "フラスコが空になった…",
    imp: "エンバーインプ", golem: "フロストゴーレム", wisp: "スパークウィスプ", brute: "マグマブルート", wraith: "アイスレイス", ogre: "サンダーオーガ", knight: "プリズムナイト",
    bigGolem: "巨大フロストゴーレム", bigBrute: "巨大マグマブルート",
    boss: "ボス！", weak: "弱点！", resist: "耐性",
    tips: [
      "タップで一滴注ぐ。ゲートは滴を増やし、色を付ける。",
      "炎は氷を焼く。オレンジのゲートを狙え！",
      "動くゲート！タイミングを計ろう。",
      "スパークウィスプは速い。氷で止めよう。",
      "ボス！巨大フロストゴーレム。炎が味方だ。",
      "滴が崩れる石を削る。大きなゲートへの道を掘れ！",
      "スピナーは滴を弾く。利用するか、避けよう。",
      "鍵付きゲートはクリスタルに何度か当てると開く。",
      "アイスレイスはシールド持ち。まず壊して、それから溶かせ。",
      "ボス！巨大マグマブルート。雷を呼べ。",
      "コンベアは滴をゲートの下へ横に運ぶ。",
      "ピンが滴を散らす。運試しだ！",
      "プリズムナイトは数秒ごとに属性が変わる。色をよく見て！",
      "全部まとめて。落ち着いて注ごう。",
      "最終ボス：サンダーオーガ。氷は雷に勝つ！",
    ],
  },
  "zh-Hans": {
    tagline: "一滴药水，五十道闪电。穿过符文门倾倒，为魔法染色，击中每只怪物的弱点！",
    play: "开始游戏", chooseLevel: "选择关卡", start: "开始！", paused: "暂停", resume: "继续", retry: "重试",
    levels: "关卡", next: "下一关", victory: "胜利！", defeat: "失败", level: "第 {n} 关",
    act1: "第一幕 — 余烬之路", act2: "第二幕 — 崩塌墓穴", act3: "第三幕 — 风暴之巅",
    fire: "火", frost: "冰", storm: "雷",
    triangleHint: "每种元素对下一种造成×2伤害，对上一种造成×0.5。",
    weakTo: "弱{el}", shifting: "会切换元素", shield: "有护盾",
    tapToPour: "点击倾倒！",
    resultWin: "瓶中还剩 {n} 滴。", resultLoseReach: "怪物到达了坩埚！", resultLoseEmpty: "药瓶倒空了……",
    imp: "余烬小鬼", golem: "冰霜魔像", wisp: "电光精灵", brute: "熔岩蛮兵", wraith: "寒冰幽魂", ogre: "雷霆食人魔", knight: "棱镜骑士",
    bigGolem: "巨型冰霜魔像", bigBrute: "巨型熔岩蛮兵",
    boss: "首领！", weak: "弱点！", resist: "抵抗",
    tips: [
      "点击倒出一滴。符文门会增加水滴并为其染色。",
      "火克冰。瞄准橙色的门！",
      "移动的门！把握好时机。",
      "电光精灵很快。用冰把它们冻住。",
      "首领！巨型冰霜魔像。火是你的朋友。",
      "水滴会侵蚀易碎的石头。挖出通往大门的路！",
      "旋转器会把水滴弹开。善用或避开它们。",
      "锁住的门在水晶被击中足够次数后打开。",
      "寒冰幽魂有护盾。先打破护盾，再融化它们。",
      "首领！巨型熔岩蛮兵。召唤雷电。",
      "传送带会把水滴横向送到门下。",
      "钉子会让水滴四散。好运连连！",
      "棱镜骑士每隔几秒切换元素。注意它的颜色！",
      "全部一起来。冷静，继续倾倒。",
      "最终首领：雷霆食人魔。冰克雷！",
    ],
  },
  "zh-Hant": {
    tagline: "一滴藥水，五十道閃電。穿過符文門傾倒，為魔法染色，擊中每隻怪物的弱點！",
    play: "開始遊戲", chooseLevel: "選擇關卡", start: "開始！", paused: "暫停", resume: "繼續", retry: "重試",
    levels: "關卡", next: "下一關", victory: "勝利！", defeat: "失敗", level: "第 {n} 關",
    act1: "第一幕 — 餘燼之路", act2: "第二幕 — 崩塌墓穴", act3: "第三幕 — 風暴之巔",
    fire: "火", frost: "冰", storm: "雷",
    triangleHint: "每種元素對下一種造成×2傷害，對上一種造成×0.5。",
    weakTo: "弱{el}", shifting: "會切換元素", shield: "有護盾",
    tapToPour: "點擊傾倒！",
    resultWin: "瓶中還剩 {n} 滴。", resultLoseReach: "怪物到達了坩堝！", resultLoseEmpty: "藥瓶倒空了……",
    imp: "餘燼小鬼", golem: "冰霜魔像", wisp: "電光精靈", brute: "熔岩蠻兵", wraith: "寒冰幽魂", ogre: "雷霆食人魔", knight: "稜鏡騎士",
    bigGolem: "巨型冰霜魔像", bigBrute: "巨型熔岩蠻兵",
    boss: "首領！", weak: "弱點！", resist: "抵抗",
    tips: [
      "點擊倒出一滴。符文門會增加水滴並為其染色。",
      "火剋冰。瞄準橙色的門！",
      "移動的門！把握好時機。",
      "電光精靈很快。用冰把它們凍住。",
      "首領！巨型冰霜魔像。火是你的朋友。",
      "水滴會侵蝕易碎的石頭。挖出通往大門的路！",
      "旋轉器會把水滴彈開。善用或避開它們。",
      "鎖住的門在水晶被擊中足夠次數後打開。",
      "寒冰幽魂有護盾。先打破護盾，再融化它們。",
      "首領！巨型熔岩蠻兵。召喚雷電。",
      "輸送帶會把水滴橫向送到門下。",
      "釘子會讓水滴四散。好運連連！",
      "稜鏡騎士每隔幾秒切換元素。注意它的顏色！",
      "全部一起來。冷靜，繼續傾倒。",
      "最終首領：雷霆食人魔。冰剋雷！",
    ],
  },
};

let lang = "en";

export function detectLang() {
  const saved = localStorage.getItem("pp_lang");
  if (saved && T[saved]) return saved;
  for (const l of navigator.languages || [navigator.language || "en"]) {
    const low = l.toLowerCase();
    if (low.startsWith("zh")) return /tw|hk|mo|hant/.test(low) ? "zh-Hant" : "zh-Hans";
    const base = low.split("-")[0];
    if (T[base]) return base;
  }
  return "en";
}

export function setLang(l) {
  lang = T[l] ? l : "en";
  localStorage.setItem("pp_lang", lang);
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
}

export function getLang() { return lang; }

export function t(key, vars) {
  let s = T[lang][key] ?? T.en[key] ?? key;
  if (vars && typeof s === "string") for (const k in vars) s = s.replace(`{${k}}`, vars[k]);
  return s;
}
