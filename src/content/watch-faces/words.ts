// This compact parallel glossary is compiled into the product view and the
// first-response renderer. The Store locale test pins the order of the columns.
export const faceLocales = ['en','de','es','fr','it','pt-br','nl','pl','sv','da','cs','zh','ja','ko'] as const
type FaceLocale = typeof faceLocales[number]

const dictionary: Record<string, string[]> = {}
function define(source: string) {
  for (const line of source.trim().split('\n')) {
    const [key, ...values] = line.split('|')
    if (!key || values.length !== faceLocales.length || values.some(v => !v) || dictionary[key]) {
      throw new Error('Check watch face translations for ' + key)
    }
    dictionary[key] = values
  }
}

export function faceLanguage(value?: string): FaceLocale {
  return faceLocales.find(locale => locale === value) || 'en'
}

export function translator(locale: FaceLocale) {
  const column = faceLocales.indexOf(locale)
  return (key: string, tokens: Record<string, string> = {}) => {
    const phrase = dictionary[key]?.[column]
    if (!phrase) throw Error('Missing watch face term ' + key)
    return phrase.replace(/\{(\w+)\}/g, (_, name) => tokens[name] ?? '')
  }
}

// Colors, in the order seen on the face
define(`
ink.k|black|Schwarz|negro|noir|nero|preto|zwart|czerń|svart|sort|černá|黑色|ブラック|검정
ink.w|white|Weiß|blanco|blanc|bianco|branco|wit|biel|vitt|hvid|bílá|白色|ホワイト|흰색
ink.s|silver|Silber|plata|argent|argento|prata|zilver|srebro|silver|sølv|stříbrná|银色|シルバー|은색
ink.g|green|Grün|verde|vert|verde|verde|groen|zieleń|grönt|grøn|zelená|绿色|グリーン|초록
ink.b|blue|Blau|azul|bleu|blu|azul|blauw|błękit|blått|blå|modrá|蓝色|ブルー|파랑
ink.c|cyan|Cyan|cian|cyan|ciano|ciano|cyaan|cyjan|cyan|cyan|azurová|亮青色|シアン|청록색
ink.t|teal|Petrol|verde azulado|bleu canard|verde petrolio|verde-petróleo|blauwgroen|turkus|blågrönt|blågrøn|tyrkysová|蓝绿色|ティール|짙은 청록색
ink.p|pink|Rosa|rosa|rose|rosa|rosa|roze|róż|rosa|pink|růžová|粉色|ピンク|분홍
ink.r|red|Rot|rojo|rouge|rosso|vermelho|rood|czerwień|rött|rød|červená|红色|レッド|빨강
ink.o|orange|Orange|naranja|orange|arancione|laranja|oranje|pomarańcz|orange|orange|oranžová|橙色|オレンジ|주황
ink.y|yellow|Gelb|amarillo|jaune|giallo|amarelo|geel|żółć|gult|gul|žlutá|黄色|イエロー|노랑
ink.a|gold|Gold|dorado|or|oro|dourado|goud|złoto|guld|guld|zlatá|金色|ゴールド|금색
ink.v|purple|Violett|morado|violet|viola|roxo|paars|fiolet|lila|lilla|fialová|紫色|パープル|보라
ink.n|navy|Dunkelblau|azul marino|bleu marine|blu navy|azul-marinho|marineblauw|granat|marinblått|marineblå|tmavě modrá|深蓝色|ネイビー|남색
ink.h|gray|Grau|gris|gris|grigio|cinza|grijs|szarość|grått|grå|šedá|灰色|グレー|회색
ink.e|cream|Creme|crema|crème|crema|creme|crème|kremowy|krämvitt|cremehvid|krémová|米白色|クリーム|크림색
ink.m|brown|Braun|marrón|brun|marrone|marrom|bruin|brąz|brunt|brun|hnědá|棕色|ブラウン|갈색
ink.i|mint|Mintgrün|menta|vert menthe|verde menta|verde-menta|mintgroen|mięta|mintgrönt|mintgrøn|mátová|薄荷绿|ミント|민트
ink.l|lavender|Lavendel|lavanda|lavande|lavanda|lavanda|lavendel|lawenda|lavendel|lavendel|levandulová|淡紫色|ラベンダー|연보라
`)

// Labels describe visible marks, not device sensor support.
define(`
mark.d|calendar|Kalender|calendario|calendrier|calendario|calendário|kalender|kalendarz|kalender|kalender|kalendář|日期或星期|カレンダー|달력
mark.h|heart rate|Herzfrequenz|frecuencia cardíaca|fréquence cardiaque|frequenza cardiaca|frequência cardíaca|hartslag|tętno|puls|puls|tep|心率|心拍数|심박수
mark.s|steps|Schritte|pasos|pas|passi|passos|stappen|kroki|steg|skridt|kroky|步数|歩数|걸음 수
mark.b|battery|Akkustand|batería|batterie|batteria|bateria|batterij|bateria|batteri|batteri|baterie|电量|バッテリー|배터리
mark.c|calories|Kalorien|calorías|calories|calorie|calorias|calorieën|kalorie|kalorier|kalorier|kalorie|热量|カロリー|칼로리
mark.z|seconds|Sekunden|segundos|secondes|secondi|segundos|seconden|sekundy|sekunder|sekunder|sekundy|秒数|秒表示|초
mark.w|weather|Wetter|tiempo|météo|meteo|clima|weer|pogoda|väder|vejr|počasí|天气|天気|날씨
mark.t|temperature|Temperatur|temperatura|température|temperatura|temperatura|temperatuur|temperatura|temperatur|temperatur|teplota|温度|気温|온도
mark.f|floors|Stockwerke|pisos|étages|piani|andares|verdiepingen|piętra|våningar|etager|patra|楼层|階数|층수
`)

// Clock silhouettes
define(`
clock.t|Time at the top|Uhrzeit oben|Hora arriba|Heure en haut|Ora in alto|Hora no alto|Tijd bovenaan|Czas u góry|Tid upptill|Tid øverst|Čas nahoře|时间在上方|上部に時刻を表示|상단 시간 표시
clock.b|Time at the bottom|Uhrzeit unten|Hora abajo|Heure en bas|Ora in basso|Hora na base|Tijd onderaan|Czas u dołu|Tid nedtill|Tid nederst|Čas dole|时间在下方|下部に時刻を表示|하단 시간 표시
clock.m|Centered time|Uhrzeit in der Mitte|Hora centrada|Heure au centre|Ora al centro|Hora centralizada|Tijd in het midden|Czas pośrodku|Tid i mitten|Tid i midten|Čas uprostřed|时间居中|中央に時刻を表示|중앙 시간 표시
clock.l|Time on the left|Uhrzeit links|Hora a la izquierda|Heure à gauche|Ora a sinistra|Hora à esquerda|Tijd links|Czas po lewej|Tid till vänster|Tid til venstre|Čas vlevo|时间靠左|左側に時刻を表示|왼쪽 시간 표시
clock.r|Time on the right|Uhrzeit rechts|Hora a la derecha|Heure à droite|Ora a destra|Hora à direita|Tijd rechts|Czas po prawej|Tid till höger|Tid til højre|Čas vpravo|时间靠右|右側に時刻を表示|오른쪽 시간 표시
clock.tl|Time at upper left|Uhrzeit oben links|Hora arriba a la izquierda|Heure en haut à gauche|Ora in alto a sinistra|Hora no alto à esquerda|Tijd linksboven|Czas u góry z lewej|Tid uppe till vänster|Tid øverst til venstre|Čas vlevo nahoře|时间在左上方|左上に時刻を表示|왼쪽 상단 시간 표시
clock.tr|Time at upper right|Uhrzeit oben rechts|Hora arriba a la derecha|Heure en haut à droite|Ora in alto a destra|Hora no alto à direita|Tijd rechtsboven|Czas u góry z prawej|Tid uppe till höger|Tid øverst til højre|Čas vpravo nahoře|时间在右上方|右上に時刻を表示|오른쪽 상단 시간 표시
clock.bl|Time at lower left|Uhrzeit unten links|Hora abajo a la izquierda|Heure en bas à gauche|Ora in basso a sinistra|Hora embaixo à esquerda|Tijd linksonder|Czas u dołu z lewej|Tid nere till vänster|Tid nederst til venstre|Čas vlevo dole|时间在左下方|左下に時刻を表示|왼쪽 하단 시간 표시
clock.br|Time at lower right|Uhrzeit unten rechts|Hora abajo a la derecha|Heure en bas à droite|Ora in basso a destra|Hora embaixo à direita|Tijd rechtsonder|Czas u dołu z prawej|Tid nere till höger|Tid nederst til højre|Čas vpravo dole|时间在右下方|右下に時刻を表示|오른쪽 하단 시간 표시
clock.sl|Stacked time on the left|Zweizeilige Uhrzeit links|Hora en dos filas a la izquierda|Heure sur deux lignes à gauche|Ora su due righe a sinistra|Hora em duas linhas à esquerda|Tijd in twee regels links|Czas w dwóch wierszach po lewej|Tid i två rader till vänster|Tid i to linjer til venstre|Čas ve dvou řádcích vlevo|时间在左侧分两行排列|左側に時刻を2段で表示|왼쪽 두 줄 시간 표시
clock.sr|Stacked time on the right|Zweizeilige Uhrzeit rechts|Hora en dos filas a la derecha|Heure sur deux lignes à droite|Ora su due righe a destra|Hora em duas linhas à direita|Tijd in twee regels rechts|Czas w dwóch wierszach po prawej|Tid i två rader till höger|Tid i to linjer til højre|Čas ve dvou řádcích vpravo|时间在右侧分两行排列|右側に時刻を2段で表示|오른쪽 두 줄 시간 표시
clock.s|Stacked hours and minutes|Stunden über Minuten|Horas sobre minutos|Heures au-dessus des minutes|Ore sopra i minuti|Horas sobre os minutos|Uren boven minuten|Godziny nad minutami|Timmar över minuter|Timer over minutter|Hodiny nad minutami|小时在上，分钟在下|時と分を上下に表示|시와 분을 위아래로 표시
clock.x|Offset hours and minutes|Versetzte Stunden und Minuten|Horas y minutos desplazados|Heures et minutes décalées|Ore e minuti sfalsati|Horas e minutos deslocados|Versprongen uren en minuten|Rozsunięte godziny i minuty|Förskjutna timmar och minuter|Forskudte timer og minutter|Posunuté hodiny a minuty|时分错位排列|時と分をずらして配置|시와 분을 엇갈리게 표시
clock.a|Analog hands|Analoge Zeiger|Agujas analógicas|Aiguilles analogiques|Lancette analogiche|Ponteiros analógicos|Analoge wijzers|Wskazówki|Analoga visare|Analoge visere|Analogové ručičky|指针显示时间|アナログ針で時刻を表示|아날로그 바늘
clock.h|Hands and digital time|Zeiger und Digitalzeit|Agujas y hora digital|Aiguilles et heure numérique|Lancette e ora digitale|Ponteiros e hora digital|Wijzers en digitale tijd|Wskazówki i czas cyfrowy|Visare och digital tid|Visere og digital tid|Ručičky a digitální čas|指针与数字同时显示时间|針とデジタル時刻を併記|바늘과 디지털 시간 표시
clock.u|Digital time|Digitaluhr|Hora digital|Heure numérique|Ora digitale|Hora digital|Digitale tijd|Czas cyfrowy|Digital tid|Digital tid|Digitální čas|数字时间|デジタル時刻表示|디지털 시간
clock.o|Dial artwork|Zifferblattmotiv|Diseño de la esfera|Décor du cadran|Grafica del quadrante|Arte do mostrador|Wijzerplaatontwerp|Grafika tarczy|Urtavlans motiv|Urskivens motiv|Grafika ciferníku|盘面图案|文字盤のデザイン|다이얼 디자인
`)

define(`
art.type|Typography|Typografie|Tipografía|Typographie|Tipografia|Tipografia|Typografie|Typografia|Typografi|Typografi|Typografie|数字排版|タイポグラフィ|타이포그래피
art.panel|Instrument panels|Anzeigefelder|Paneles|Encadrés|Riquadri|Painéis|Panelen|Panele|Paneler|Paneler|Panely|分区仪表|パネル|패널
art.ring|Rings|Ringe|Anillos|Anneaux|Anelli|Anéis|Ringen|Pierścienie|Ringar|Ringe|Kruhy|圆环|リング|원형 테두리
art.flowers|Flowers|Blumen|Flores|Fleurs|Fiori|Flores|Bloemen|Kwiaty|Blommor|Blomster|Květiny|花卉|花|꽃
art.meadow|Meadow|Blumenwiese|Pradera|Prairie|Prato|Prado|Weide|Łąka|Äng|Eng|Louka|花草地|草原|초원
art.geometry|Geometric shapes|Geometrie|Geometría|Géométrie|Geometria|Geometria|Geometrie|Geometria|Geometri|Geometri|Geometrie|几何图形|幾何学模様|기하학 무늬
art.wreath|Wreath|Kranz|Corona floral|Couronne|Ghirlanda|Guirlanda|Krans|Wieniec|Krans|Krans|Věnec|花环|リース|리스
art.rabbit|Rabbit|Kaninchen|Conejo|Lapin|Coniglio|Coelho|Konijn|Królik|Kanin|Kanin|Králík|兔子|ウサギ|토끼
art.blossom|Blossoms|Blüten|Flores en rama|Fleurs sur branche|Rami in fiore|Ramos floridos|Bloesem|Kwitnące gałęzie|Blommande grenar|Blomstrende grene|Rozkvetlé větve|花枝|花の枝|꽃가지
art.mountain|Mountains|Berge|Montañas|Montagnes|Montagne|Montanhas|Bergen|Góry|Berg|Bjerge|Hory|山景|山並み|산
art.hearts|Hearts|Herzen|Corazones|Cœurs|Cuori|Corações|Harten|Serca|Hjärtan|Hjerter|Srdce|爱心|ハート|하트
art.bird|Birds|Vögel|Aves|Oiseaux|Uccelli|Aves|Vogels|Ptaki|Fåglar|Fugle|Ptáci|飞鸟|鳥|새
art.pig|Pig|Schwein|Cerdo|Cochon|Maialino|Porquinho|Varken|Świnka|Gris|Gris|Prasátko|小猪|ブタ|돼지
art.stars|Stars|Sterne|Estrellas|Étoiles|Stelle|Estrelas|Sterren|Gwiazdy|Stjärnor|Stjerner|Hvězdy|星光|星|별
art.horse|Horse|Pferd|Caballo|Cheval|Cavallo|Cavalo|Paard|Koń|Häst|Hest|Kůň|马|馬|말
art.swan|Swan|Schwan|Cisne|Cygne|Cigno|Cisne|Zwaan|Łabędź|Svan|Svane|Labuť|天鹅|白鳥|백조
art.panda|Panda|Panda|Panda|Panda|Panda|Panda|Panda|Panda|Panda|Panda|Panda|熊猫|パンダ|판다
art.grid|Grid|Raster|Cuadrícula|Grille|Griglia|Grade|Raster|Siatka|Rutnät|Gitter|Mřížka|网格|グリッド|격자
art.gaming|Gaming|Gaming|Videojuegos|Jeux vidéo|Videogiochi|Videogames|Gaming|Gry wideo|Datorspel|Videospil|Videohry|电子游戏|ゲーム|게임
art.skull|Skull|Totenkopf|Calavera|Crâne|Teschio|Caveira|Schedel|Czaszka|Dödskalle|Kranium|Lebka|骷髅|スカル|해골
art.wolf|Wolf|Wolf|Lobo|Loup|Lupo|Lobo|Wolf|Wilk|Varg|Ulv|Vlk|狼|オオカミ|늑대
art.cat|Cat|Katze|Gato|Chat|Gatto|Gato|Kat|Kot|Katt|Kat|Kočka|猫|猫|고양이
art.deer|Deer|Hirsch|Ciervo|Cerf|Cervo|Cervo|Hert|Jeleń|Hjort|Hjort|Jelen|鹿|鹿|사슴
art.planet|Planet|Planet|Planeta|Planète|Pianeta|Planeta|Planeet|Planeta|Planet|Planet|Planeta|星球|惑星|행성
art.portrait|Portrait|Porträt|Retrato|Portrait|Ritratto|Retrato|Portret|Portret|Porträtt|Portræt|Portrét|人物|人物画|인물
art.particles|Particles|Feine Partikel|Partículas|Particules|Particelle|Partículas|Fijne deeltjes|Drobinki|Partiklar|Partikler|Částice|粒子|粒子|입자
art.cartoon|Cartoon|Comic|Dibujos animados|Dessin animé|Cartone animato|Desenho animado|Stripfiguren|Kreskówka|Tecknat|Tegnefilm|Komiks|卡通|イラスト|만화
art.cloud|Clouds|Wolken|Nubes|Nuages|Nuvole|Nuvens|Wolken|Chmury|Moln|Skyer|Mraky|云朵|雲|구름
art.sea|Sea|Meer|Mar|Mer|Mare|Mar|Zee|Morze|Hav|Hav|Moře|海洋|海|바다
art.beach|Beach|Strand|Playa|Plage|Spiaggia|Praia|Strand|Plaża|Strand|Strand|Pláž|海滩|ビーチ|해변
art.space|Space|Weltraum|Espacio|Espace|Spazio|Espaço|Ruimte|Kosmos|Rymden|Rummet|Vesmír|太空|宇宙|우주
art.ghost|Ghost|Geist|Fantasma|Fantôme|Fantasma|Fantasma|Spook|Duszek|Spöke|Spøgelse|Duch|幽灵|おばけ|유령
art.neon|Neon lights|Neonlicht|Luces de neón|Néons|Luci al neon|Luzes de neon|Neonlicht|Neon|Neonljus|Neonlys|Neon|霓虹灯|ネオン|네온
art.cycling|Cycling|Radfahren|Ciclismo|Cyclisme|Ciclismo|Ciclismo|Fietsen|Kolarstwo|Cykling|Cykling|Cyklistika|骑行|サイクリング|사이클링
art.forest|Forest|Wald|Bosque|Forêt|Bosco|Floresta|Bos|Las|Skog|Skov|Les|森林|森|숲
art.abstract|Abstract art|Abstrakte Kunst|Arte abstracto|Art abstrait|Arte astratta|Arte abstrata|Abstracte kunst|Abstrakcja|Abstrakt konst|Abstrakt kunst|Abstrakce|抽象图案|抽象画|추상화
art.landscape|Landscape|Landschaft|Paisaje|Paysage|Paesaggio|Paisagem|Landschap|Krajobraz|Landskap|Landskab|Krajina|风景|風景|풍경
`)

define(`
kind.digital|Digital Garmin Watch Face|Digitales Garmin-Zifferblatt|Esfera digital para Garmin|Cadran numérique Garmin|Quadrante digitale Garmin|Mostrador digital Garmin|Digitale Garmin-wijzerplaat|Cyfrowa tarcza Garmin|Digital Garmin-urtavla|Digital Garmin-urskive|Digitální ciferník Garmin|Garmin 数字表盘|Garmin デジタル文字盤|Garmin 디지털 워치 페이스
kind.stacked|Stacked Garmin Watch Face|Zweizeiliges Garmin-Zifferblatt|Esfera Garmin de dos filas|Cadran Garmin sur deux lignes|Quadrante Garmin a due righe|Mostrador Garmin em duas linhas|Garmin-wijzerplaat in twee regels|Dwurzędowa tarcza Garmin|Garmin-urtavla i två rader|Garmin-urskive med to linjer|Dvouřádkový ciferník Garmin|Garmin 双行数字表盘|Garmin 2段表示文字盤|Garmin 두 줄 워치 페이스
kind.analog|Analog Garmin Watch Face|Analoges Garmin-Zifferblatt|Esfera analógica para Garmin|Cadran analogique Garmin|Quadrante analogico Garmin|Mostrador analógico Garmin|Analoge Garmin-wijzerplaat|Analogowa tarcza Garmin|Analog Garmin-urtavla|Analog Garmin-urskive|Analogový ciferník Garmin|Garmin 指针表盘|Garmin アナログ文字盤|Garmin 아날로그 워치 페이스
kind.hybrid|Hybrid Garmin Watch Face|Hybrides Garmin-Zifferblatt|Esfera híbrida para Garmin|Cadran hybride Garmin|Quadrante ibrido Garmin|Mostrador híbrido Garmin|Hybride Garmin-wijzerplaat|Hybrydowa tarcza Garmin|Hybridurtavla för Garmin|Hybridurskive til Garmin|Hybridní ciferník Garmin|Garmin 双显表盘|Garmin ハイブリッド文字盤|Garmin 하이브리드 워치 페이스
kind.art|Garmin Watch Face|Garmin-Zifferblatt|Esfera para Garmin|Cadran Garmin|Quadrante Garmin|Mostrador Garmin|Garmin-wijzerplaat|Tarcza Garmin|Garmin-urtavla|Garmin-urskive|Ciferník Garmin|Garmin 表盘|Garmin 文字盤|Garmin 워치 페이스
meta|{name} for Garmin. {lead}|{name} für Garmin. {clock}. Das Motiv „{art}“ kombiniert {palette}.|{name} para Garmin. {clock}. El motivo «{art}» combina {palette}.|{name} pour Garmin. {clock}. Le motif « {art} » associe {palette}.|{name} per Garmin. {clock}. Il motivo «{art}» unisce {palette}.|{name} para Garmin. {clock}. O tema “{art}” combina {palette}.|{name} voor Garmin. {clock}. Het thema ‘{art}’ combineert {palette}.|{name} na zegarek Garmin. {clock}. Motyw „{art}” łączy kolory takie jak {palette}.|{name} för Garmin. {clock}. Motivet ”{art}” kombinerar {palette}.|{name} til Garmin. {clock}. Motivet „{art}“ kombinerer {palette}.|{name} pro Garmin. {clock}. Motiv „{art}“ pracuje s barvami jako {palette}.|{name} 是一款以{art}为主题的 Garmin 表盘。{clock}，主色调为{palette}。|Garmin 用の「{name}」は、{art}をモチーフにした文字盤です。{clock}。配色は{palette}です。|Garmin용 {name}의 테마는 {art}입니다. {clock} 방식이며 주요 색상은 {palette}입니다.
body|{lead}|{reading} Das Zifferblatt kombiniert {palette} im Motiv „{art}“.|{reading} El motivo «{art}» combina {palette}.|{reading} Le motif « {art} » associe {palette}.|{reading} Il motivo «{art}» abbina {palette}.|{reading} O tema “{art}” combina {palette}.|{reading} De kleuren van het motief ‘{art}’ zijn {palette}.|{reading} W motywie „{art}” dominują takie kolory jak {palette}.|{reading} Motivet ”{art}” går i {palette}.|{reading} Motivet „{art}“ kombinerer {palette}.|{reading} V motivu „{art}“ převládají barvy jako {palette}.|{reading} 盘面以{art}为主题，配色为{palette}。|{reading}「{art}」をモチーフに、{palette}を組み合わせたデザインです。|{reading} {art} 테마에 {palette} 색상을 조합했습니다.
details|Design details|Gestaltung|Detalles del diseño|Détails du cadran|Dettagli del design|Detalhes do design|Ontwerpdetails|Szczegóły projektu|Detaljer|Design|Podrobnosti|设计与功能|デザインの詳細|디자인 정보
layout|Layout|Anordnung|Distribución|Disposition|Disposizione|Disposição|Indeling|Układ|Layout|Layout|Rozložení|布局|レイアウト|배치
palette|Palette|Farben|Colores|Palette|Colori|Cores|Kleuren|Kolory|Färger|Farver|Barvy|配色|配色|색상
visible|Shown in the preview|In der Vorschau|En la vista previa|Sur l’aperçu|Nell’anteprima|Na prévia|In het voorbeeld|Na podglądzie|I förhandsvisningen|I forhåndsvisningen|Na náhledu|预览图可见|プレビューの表示項目|미리보기 항목
wear|When to use it|Im Alltag|Cuándo usarla|Au quotidien|Quando usarlo|Quando usar|In de praktijk|Kiedy się przyda|När den passar|I hverdagen|Kdy se hodí|适用场景|使い方の例|활용 예시
similar|Compare designs|Designs vergleichen|Compara diseños|Comparer les cadrans|Confronta i design|Compare designs|Vergelijk ontwerpen|Porównaj tarcze|Jämför urtavlor|Sammenlign urskiver|Porovnat motivy|相似设计|デザインを比較|디자인 비교
faq|Questions about {name}|Fragen zu {name}|Preguntas sobre {name}|Questions sur {name}|Domande su {name}|Dúvidas sobre {name}|Vragen over {name}|Pytania o {name}|Frågor om {name}|Spørgsmål om {name}|Otázky k {name}|关于 {name} 的常见问题|{name} のよくある質問|{name} 자주 묻는 질문
help|Installation help|Installationshilfe|Ayuda de instalación|Aide à l’installation|Guida all’installazione|Ajuda para instalar|Hulp bij installatie|Pomoc w instalacji|Installationshjälp|Hjælp til installation|Nápověda k instalaci|安装帮助|インストールガイド|설치 도움말
more|Explore collections|Kollektionen ansehen|Ver colecciones|Voir les collections|Esplora le raccolte|Ver coleções|Bekijk collecties|Zobacz kolekcje|Visa samlingar|Se samlinger|Prozkoumat kolekce|浏览表盘合集|コレクションを見る|컬렉션 둘러보기
`)

define(`
q.model|Will {name} work on my watch?|Passt {name} zu meiner Uhr?|¿Es compatible {name} con mi reloj?|Ma montre est-elle compatible avec {name} ?|{name} funziona sul mio orologio?|{name} funciona no meu relógio?|Werkt {name} op mijn horloge?|Czy {name} działa na moim zegarku?|Fungerar {name} på min klocka?|Virker {name} på mit ur?|Funguje {name} na mých hodinkách?|我的手表支持 {name} 吗？|自分の時計で {name} を使えますか？|내 시계에서 {name}을 사용할 수 있나요?
a.model|Listed models include {models}. Check the full device list for your exact case size and display variant.|Unter anderem sind {models} aufgeführt. Prüfe in der Geräteliste Gehäusegröße und Displayvariante.|La lista incluye {models}. Comprueba el tamaño de caja y la versión de pantalla de tu modelo.|La liste inclut {models}. Vérifiez la taille du boîtier et le type d’écran de votre modèle.|Tra i modelli elencati trovi {models}. Controlla dimensione della cassa e tipo di schermo nell’elenco completo.|A lista inclui {models}. Confira o tamanho da caixa e a versão da tela do seu modelo.|De lijst bevat onder meer {models}. Controleer de kastmaat en het schermtype van je uitvoering.|Na liście są między innymi {models}. Sprawdź rozmiar koperty i rodzaj ekranu w pełnym wykazie.|I listan finns bland annat {models}. Kontrollera boettstorlek och skärmtyp för just din modell.|Listen omfatter blandt andet {models}. Tjek urkassens størrelse og skærmtypen for din model.|V seznamu najdete například {models}. Ověřte velikost pouzdra a typ displeje své verze.|兼容列表中包含 {models}。请在完整列表中核对具体表径和屏幕版本。|対応機種には {models} などがあります。一覧でケースサイズとディスプレイの種類もご確認ください。|지원 목록에 {models} 등이 있습니다. 전체 목록에서 케이스 크기와 디스플레이 종류를 확인하세요.
a.unknown|Compatibility is unconfirmed for this listing. Verify the exact watch model before choosing this face.|Die Kompatibilität ist noch offen. Prüfe vor der Auswahl das genaue Uhrenmodell.|La compatibilidad está sin confirmar. Verifica el modelo exacto antes de elegir esta esfera.|La compatibilité reste à confirmer. Vérifiez le modèle exact avant de choisir ce cadran.|La compatibilità è da confermare. Verifica il modello esatto prima di scegliere il quadrante.|A compatibilidade ainda não foi confirmada. Verifique o modelo exato antes de escolher.|De compatibiliteit is nog onbekend. Controleer eerst het exacte model.|Zgodność nie jest potwierdzona. Sprawdź dokładny model zegarka przed wyborem.|Kompatibiliteten är ännu okänd. Kontrollera exakt modell först.|Kompatibiliteten er uafklaret. Kontrollér den præcise model først.|Kompatibilita není potvrzena. Nejprve ověřte přesný model hodinek.|暂时没有可确认的兼容列表，选择前请先核实具体型号。|対応機種は未確認です。選択前に正確な機種をご確認ください。|호환 여부가 확인되지 않았습니다. 먼저 정확한 모델을 확인하세요.
q.field|Which details can I see in the {name} preview?|Welche Angaben zeigt die Vorschau von {name}?|¿Qué muestra la vista previa de {name}?|Que voit-on dans l’aperçu de {name} ?|Cosa si vede nell’anteprima di {name}?|O que aparece na prévia de {name}?|Wat zie ik in het voorbeeld van {name}?|Co widać na podglądzie {name}?|Vad syns i förhandsvisningen av {name}?|Hvad viser forhåndsvisningen af {name}?|Co je vidět v náhledu {name}?|{name} 的预览中有哪些信息？|{name} のプレビューには何が表示されていますか？|{name} 미리보기에는 어떤 정보가 있나요?
a.field|The image shows {fields}. Check the settings on your watch for the fields available on your model.|Das Bild zeigt {fields}. Welche Felder verfügbar sind, siehst du in den Einstellungen deiner Uhr.|En la imagen aparecen {fields}. Revisa los ajustes del reloj para ver qué campos admite tu modelo.|Éléments visibles dans l’aperçu — {fields}. Vérifiez les champs disponibles dans les paramètres de votre montre.|Nell’immagine compaiono {fields}. Verifica nelle impostazioni quali campi supporta il tuo modello.|A imagem mostra {fields}. Confira nas configurações quais campos estão disponíveis para o seu relógio.|De afbeelding toont {fields}. Kijk bij de instellingen welke velden je horloge ondersteunt.|Na ilustracji widać takie dane jak {fields}. Sprawdź dostępne pola w ustawieniach zegarka.|Bilden visar {fields}. Kontrollera i inställningarna vilka fält din klocka stöder.|Billedet viser {fields}. Se i indstillingerne, hvilke felter dit ur understøtter.|Na obrázku jsou údaje jako {fields}. Dostupná pole ověřte v nastavení hodinek.|图中可以看到{fields}。实际可用的数据项请以对应机型的表盘设置为准。|画像では{fields}を確認できます。利用できる項目は機種ごとの文字盤設定でご確認ください。|이미지에는 {fields} 항목이 보입니다. 사용 가능한 항목은 시계 설정에서 확인하세요.
q.compare|Which other face should I compare with {name}?|Welches Design kann ich mit {name} vergleichen?|¿Con qué otra esfera puedo comparar {name}?|Quel cadran comparer à {name} ?|Quale quadrante posso confrontare con {name}?|Qual mostrador posso comparar com {name}?|Welke wijzerplaat kan ik met {name} vergelijken?|Z którą tarczą porównać {name}?|Vilken urtavla kan jag jämföra med {name}?|Hvilken urskive kan jeg sammenligne med {name}?|S kterým ciferníkem porovnat {name}?|还有哪款表盘适合与 {name} 对比？|{name} と見比べるならどの文字盤ですか？|{name}과 비교할 만한 디자인은 무엇인가요?
a.compare|Look at {name}. {lead}|Sieh dir auch {name} an. {clock}. Das Motiv „{art}“ kombiniert {palette}.|Compara con {name}. {clock}. El motivo «{art}» combina {palette}.|Regardez aussi {name}. {clock}. Le motif « {art} » associe {palette}.|Guarda anche {name}. {clock}. Il motivo «{art}» abbina {palette}.|Veja também {name}. {clock}. O tema “{art}” combina {palette}.|Bekijk ook {name}. {clock}. Het thema ‘{art}’ combineert {palette}.|Sprawdź też {name}. {clock}. Motyw „{art}” łączy barwy takie jak {palette}.|Jämför med {name}. {clock}. Motivet ”{art}” kombinerar {palette}.|Se også {name}. {clock}. Motivet „{art}“ kombinerer {palette}.|Zkuste také {name}. {clock}. Motiv „{art}“ využívá barvy jako {palette}.|可以看看 {name}。这款以{art}为主题，{clock}，配色为{palette}。|「{name}」もご覧ください。{art}がモチーフで、{clock}。配色は{palette}です。|{name}도 살펴보세요. {art} 테마에 {clock} 방식이며 색상은 {palette}입니다.
`)

define(`
use.walk|On a walk, check your step count when you stop to look at the time.|Beim Spaziergang kannst du zusammen mit der Uhrzeit auch deine Schritte prüfen.|Durante un paseo, consulta los pasos al mirar la hora.|En promenade, profitez d’un coup d’œil à l’heure pour vérifier vos pas.|Durante una passeggiata, controlla i passi quando guardi l’ora.|Na caminhada, confira os passos ao olhar a hora.|Kijk tijdens een wandeling tegelijk naar de tijd en je stappen.|Na spacerze możesz sprawdzić liczbę kroków razem z godziną.|På promenaden kan du se stegen när du tittar på klockan.|På en gåtur kan du se dine skridt, når du tjekker tiden.|Na procházce zkontrolujete spolu s časem i počet kroků.|散步途中看时间时，也可以顺手看看已经走了多少步。|散歩中に時刻を確認するついでに、歩数にも目を向けられます。|산책 중 시간을 볼 때 걸음 수도 함께 확인할 수 있습니다.
use.travel|Before a long day out, glance at the battery indicator as you check your departure time.|Prüfe vor einem langen Ausflug neben der Abfahrtszeit auch den Akkustand.|Antes de salir de viaje, comprueba la hora y la batería del reloj.|Avant une longue sortie, vérifiez la batterie en même temps que l’heure du départ.|Prima di una lunga uscita, controlla la batteria insieme all’ora di partenza.|Antes de passar o dia fora, confira a bateria junto com a hora da saída.|Controleer voor een dag op pad de batterij terwijl je naar de vertrektijd kijkt.|Przed dłuższym wyjściem sprawdź godzinę i poziom baterii.|Inför en lång dag ute kan du se batterinivån när du kollar tiden.|Før en lang dag ude kan du tjekke batteriet, når du ser på klokken.|Před celodenním výletem si kromě času zkontrolujte i stav baterie.|准备出门一整天时，看时间的同时也能确认剩余电量。|長い外出の前に、出発時刻と一緒に電池残量も確認できます。|오래 외출하는 날은 출발 시간을 보면서 배터리 잔량도 확인해 보세요.
use.desk|Between meetings, use the calendar detail to check the day without opening your phone.|Zwischen Terminen hilft die Kalenderanzeige beim Blick auf den Tag.|Entre reuniones, consulta el día sin sacar el teléfono.|Entre deux réunions, consultez le jour sans sortir votre téléphone.|Tra una riunione e l’altra puoi controllare il giorno senza prendere il telefono.|Entre reuniões, confira o dia sem pegar o celular.|Tussen afspraken lees je de dag af zonder je telefoon te pakken.|Między spotkaniami sprawdź dzień bez sięgania po telefon.|Mellan möten kan du se dagen utan att ta fram mobilen.|Mellem møder kan du se dagen uden at tage telefonen frem.|Mezi schůzkami zjistíte den bez vytahování telefonu.|开会或填写日期时，抬手就能核对日历信息。|会議の合間に、スマートフォンを出さずに日付の情報を確認できます。|회의 사이에 휴대폰을 꺼내지 않고 날짜 정보를 확인할 수 있습니다.
use.seconds|When you’re waiting for a train to leave, the seconds give you a finer time check.|Beim Warten auf den Zug kannst du die Zeit sekundengenau ablesen.|Al esperar el tren, los segundos te dan una referencia más precisa.|Sur le quai, les secondes permettent de suivre l’heure de départ de plus près.|In attesa del treno, i secondi ti danno un riferimento più preciso.|Enquanto espera o trem, os segundos ajudam a conferir a hora com precisão.|Op het perron kun je de tijd tot op de seconde aflezen.|Na peronie odczytasz godzinę z dokładnością do sekundy.|På perrongen kan du läsa av tiden på sekunden.|På perronen kan du aflæse tiden helt ned til sekunder.|Na nástupišti můžete sledovat čas na sekundy.|候车时，秒数能帮你更细致地把握出发时间。|電車を待つときは、秒単位で時刻を確認できます。|열차를 기다릴 때 초 단위로 시간을 확인하기 좋습니다.
use.run|Check the time before a run and come back to the dial afterward. Use your watch’s activity screen for live splits.|Sieh vor und nach dem Lauf auf die Uhr. Zwischenzeiten findest du in der Aktivitätsanzeige.|Consulta la hora antes y después de correr. Para los parciales, usa la pantalla de actividad.|Consultez l’heure avant et après la course. Pour les temps intermédiaires, utilisez l’écran d’activité.|Controlla l’ora prima e dopo la corsa. Per i parziali usa la schermata dell’attività.|Veja a hora antes e depois da corrida. Para as parciais, use a tela da atividade.|Bekijk de tijd voor en na het hardlopen. Gebruik voor tussentijden het activiteitenscherm.|Sprawdź czas przed biegiem i po nim. Międzyczasy znajdziesz na ekranie aktywności.|Se tiden före och efter löprundan. Använd aktivitetsskärmen för mellantider.|Se tiden før og efter løbeturen. Brug aktivitetsskærmen til mellemtider.|Čas si přečtete před během i po něm. Mezičasy sledujte na obrazovce aktivity.|开跑前和结束后可以用它查看时间，跑步中的分段成绩请看运动数据页。|ランニングの前後に時刻を確認できます。区間タイムはアクティビティ画面でご覧ください。|달리기 전후로 시간을 확인하세요. 구간 기록은 활동 화면에서 볼 수 있습니다.
use.hands|During a meeting, the angle of the minute hand gives you a quick sense of how much of the hour has passed.|In Besprechungen zeigt der Winkel des Minutenzeigers, wie weit die Stunde fortgeschritten ist.|En una reunión, la posición del minutero te orienta sobre cuánto ha pasado de la hora.|En réunion, la position de la grande aiguille permet d’estimer la part de l’heure déjà écoulée.|In riunione, la posizione della lancetta dei minuti dà un’idea di quanto tempo è passato.|Em uma reunião, a posição do ponteiro dos minutos ajuda a estimar o tempo decorrido.|Tijdens een vergadering zie je aan de minutenwijzer hoeveel van het uur al voorbij is.|Na spotkaniu po położeniu minutowej wskazówki szybko ocenisz, ile minęło z godziny.|På mötet ser du på minutvisaren hur stor del av timmen som har gått.|Til møder viser minutviseren, hvor langt du er inde i timen.|Na schůzce podle polohy minutové ručičky odhadnete, jaká část hodiny už uběhla.|开会时，看分针角度就能估计这一小时过去了多久。|会議中は分針の角度から、1時間のうちどれほど経過したかをつかめます。|회의 중 분침 각도로 한 시간 중 얼마나 지났는지 가늠할 수 있습니다.
use.dual|Use the hands to judge the time left before your next appointment, then read the digits for the exact minute.|Schätze die Zeit bis zum nächsten Termin mit den Zeigern ein und lies die genaue Minute digital ab.|Las agujas orientan sobre el tiempo hasta tu cita y los números precisan el minuto.|Les aiguilles situent le prochain rendez-vous dans l’heure et les chiffres donnent la minute exacte.|Le lancette danno un’idea del tempo fino al prossimo impegno e le cifre indicano il minuto esatto.|Use os ponteiros para estimar o tempo até o compromisso e os dígitos para ver o minuto exato.|Schat met de wijzers de tijd tot je afspraak in en lees de exacte minuut digitaal af.|Ze wskazówek oszacujesz czas do spotkania, a cyfry podadzą dokładną minutę.|Uppskatta tiden till ditt möte med visarna och läs av den exakta minuten digitalt.|Vurder tiden til næste aftale med viserne, og aflæs det præcise minuttal digitalt.|Ručičky pomohou odhadnout čas do schůzky a číslice ukážou přesnou minutu.|赴约途中先看指针估算剩余时间，再看数字确认具体分钟。|待ち合わせまでの時間は針で大まかに把握し、正確な分は数字で確認できます。|약속까지 남은 시간은 바늘로 가늠하고 정확한 분은 숫자로 확인하세요.
use.weather|Check the weather reading before heading out for the morning.|Wirf vor dem Aufbruch am Morgen einen Blick auf die Wetteranzeige.|Consulta la información del tiempo antes de salir por la mañana.|Avant de sortir le matin, consultez la météo du cadran.|Guarda il meteo prima di uscire al mattino.|Confira o tempo antes de sair pela manhã.|Bekijk het weer voordat je ’s ochtends vertrekt.|Sprawdź pogodę przed porannym wyjściem.|Kolla vädret innan du går ut på morgonen.|Se vejret, før du går ud om morgenen.|Před ranním odchodem zkontrolujte počasí.|早晨出门前，可以顺手确认天气信息。|朝のお出かけ前に天気を確認するのに便利です。|아침에 외출하기 전에 날씨 정보를 확인해 보세요.
`)

define(`
use.art|For a weekend look, try a strap in one of the accent colors from the illustration.|Probiere am Wochenende ein Armband in einer Akzentfarbe aus dem Motiv.|Para el fin de semana, prueba una correa que retome un tono de la ilustración.|Pour le week-end, essayez un bracelet qui reprend une touche de couleur de l’illustration.|Per il fine settimana, prova un cinturino che riprenda un colore dell’illustrazione.|No fim de semana, experimente uma pulseira que combine com um detalhe da ilustração.|Kies voor het weekend een bandje in een accentkleur uit de afbeelding.|Na weekend dobierz pasek w jednym z kolorów ilustracji.|Prova ett armband i en av bildens accentfärger till helgen.|Prøv en rem i en af motivets farver til weekenden.|Na víkend zkuste řemínek v jedné z barev motivu.|周末出行时，可以选一条呼应图案点缀色的表带。|週末にはイラストの差し色を取り入れたバンドを合わせてみてください。|주말에는 그림의 포인트 색상과 어울리는 스트랩을 골라 보세요.
use.nature|For a weekend outdoors, compare the clock against the scenery at actual watch size before you choose.|Vergleiche für deinen Wochenendausflug Uhrzeit und Landschaft in Originalgröße.|Para una escapada, comprueba a tamaño real cómo destacan las cifras sobre el paisaje.|Pour une sortie, regardez à taille réelle comment l’heure se détache du paysage.|Per una gita, valuta a grandezza reale quanto risalta l’ora sul paesaggio.|Para um passeio, veja em tamanho real como a hora se destaca na paisagem.|Bekijk voor een uitstapje op ware grootte hoe de tijd afsteekt tegen het landschap.|Przed wycieczką sprawdź w rzeczywistej skali, jak godzina odcina się od krajobrazu.|Inför en utflykt kan du se i verklig storlek hur tiden syns mot landskapet.|Før en udflugt kan du se i faktisk størrelse, hvordan tiden står mod landskabet.|Před výletem zkontrolujte ve skutečné velikosti, jak čas vyniká na pozadí krajiny.|周末出游前，可以按表盘实际大小预览，看看时间与风景的对比是否清楚。|週末の外出前に実寸でプレビューし、風景の中で時刻が読みやすいかをご確認ください。|주말 나들이 전에 실제 크기로 보면서 풍경과 시간 표시가 잘 구분되는지 확인해 보세요.
use.stack|For a quick check on the commute, read down from the hour to the minutes.|Unterwegs liest du von oben nach unten zuerst die Stunde, dann die Minuten.|En el trayecto diario, lee de arriba abajo las horas y los minutos.|Dans les transports, lisez l’heure de haut en bas, des heures aux minutes.|In viaggio leggi prima le ore e poi i minuti, dall’alto in basso.|No trajeto diário, leia de cima para baixo, das horas aos minutos.|Lees onderweg van boven naar beneden, eerst de uren en dan de minuten.|W drodze czytaj od góry, najpierw godziny, potem minuty.|På väg till jobbet läser du först timmarna och sedan minuterna nedanför.|På vej til arbejde aflæser du først timerne og derefter minutterne nedenunder.|Cestou do práce čtěte shora dolů, nejprve hodiny a potom minuty.|通勤时从上往下扫一眼，先读小时，再读分钟。|通勤中は上から順に時、分と読めます。|출퇴근길에 위에서 아래로 시와 분을 차례로 읽어 보세요.
media.face|Dial close-up|Zifferblatt im Detail|Detalle de la esfera|Détail du cadran|Dettaglio del quadrante|Detalhe do mostrador|Detail van de wijzerplaat|Zbliżenie tarczy|Detalj av urtavlan|Nærbillede af urskiven|Detail ciferníku|表盘特写|文字盤の拡大図|다이얼 확대
media.device|Watch preview|Uhrenvorschau|Vista del reloj|Aperçu de la montre|Anteprima sull’orologio|Prévia no relógio|Horlogevoorbeeld|Podgląd na zegarku|Förhandsvisning på klocka|Visning på ur|Ukázka na hodinkách|手表效果图|装着イメージ|시계 미리보기
media.day|Daytime view|Tagesansicht|Vista diurna|Vue de jour|Vista diurna|Vista diurna|Dagweergave|Widok dzienny|Dagsvy|Dagsvisning|Denní zobrazení|日间展示|日中の表示|낮 화면
media.night|Evening view|Abendansicht|Vista nocturna|Vue du soir|Vista serale|Vista noturna|Avondweergave|Widok wieczorny|Kvällsvy|Aftenvisning|Večerní zobrazení|夜间展示|夜間の表示|야간 화면
media.aod|Always-on display preview|Always-on-Vorschau|Vista de pantalla siempre activa|Aperçu en affichage permanent|Anteprima sempre attiva|Prévia da tela sempre ativa|Voorbeeld van always-on|Podgląd trybu zawsze włączonego|Alltid på-läge|Altid aktiv skærm|Ukázka režimu Always On|常亮模式预览|常時表示のプレビュー|상시 표시 미리보기
media.settings|Field layout|Datenfelder|Distribución de datos|Champs de données|Campi dati|Campos de dados|Gegevensvelden|Pola danych|Datafält|Datafelter|Datová pole|数据项布局|データ項目の配置|데이터 필드
media.wrist|On the wrist|Am Handgelenk|En la muñeca|Au poignet|Al polso|No pulso|Om de pols|Na nadgarstku|På handleden|På håndleddet|Na zápěstí|佩戴展示|着用イメージ|착용 모습
media.colors|Color options|Farbvarianten|Variantes de color|Variantes de couleur|Varianti di colore|Opções de cor|Kleurvarianten|Wersje kolorystyczne|Färgalternativ|Farver|Barevné varianty|配色展示|カラーバリエーション|색상 옵션
media.overview|Overview|Übersicht|Vista general|Vue d’ensemble|Panoramica|Visão geral|Overzicht|Przegląd|Översikt|Oversigt|Přehled|总览|全体像|전체 보기
media.image|Gallery view|Galerieansicht|Vista de galería|Vue de la galerie|Immagine della galleria|Imagem da galeria|Galerijbeeld|Zdjęcie z galerii|Galleribild|Gallerivisning|Náhled z galerie|展示图|ギャラリー画像|갤러리 이미지
`)

define(`
art.aircraft|Aircraft|Flugzeuge|Aviones|Avions|Aerei|Aviões|Vliegtuigen|Samoloty|Flygplan|Fly|Letadla|飞机|飛行機|비행기
art.astronaut|Astronaut|Astronaut|Astronauta|Astronaute|Astronauta|Astronauta|Astronaut|Astronauta|Astronaut|Astronaut|Astronaut|宇航员|宇宙飛行士|우주 비행사
art.bee|Bee|Biene|Abeja|Abeille|Ape|Abelha|Bij|Pszczoła|Bi|Bi|Včela|蜜蜂|ミツバチ|꿀벌
art.buddha|Buddha|Buddha|Buda|Bouddha|Buddha|Buda|Boeddha|Budda|Buddha|Buddha|Buddha|佛像|仏像|불상
art.butterfly|Butterfly|Schmetterling|Mariposa|Papillon|Farfalla|Borboleta|Vlinder|Motyl|Fjäril|Sommerfugl|Motýl|蝴蝶|蝶|나비
art.dancer|Dancer|Tanzfigur|Danza|Danse|Danza|Dança|Dans|Taniec|Dans|Dans|Tanec|舞者|ダンサー|무용수
art.dragon|Dragon|Drache|Dragón|Dragon|Drago|Dragão|Draak|Smok|Drake|Drage|Drak|龙|ドラゴン|용
art.elephant|Elephant|Elefant|Elefante|Éléphant|Elefante|Elefante|Olifant|Słoń|Elefant|Elefant|Slon|大象|ゾウ|코끼리
art.fish|Fish|Fisch|Pez|Poisson|Pesce|Peixe|Vis|Ryba|Fisk|Fisk|Ryba|游鱼|魚|물고기
art.flamingo|Flamingo|Flamingo|Flamenco|Flamant rose|Fenicottero|Flamingo|Flamingo|Flaming|Flamingo|Flamingo|Plameňák|火烈鸟|フラミンゴ|홍학
art.fox|Fox|Fuchs|Zorro|Renard|Volpe|Raposa|Vos|Lis|Räv|Ræv|Liška|狐狸|キツネ|여우
art.giraffe|Giraffe|Giraffe|Jirafa|Girafe|Giraffa|Girafa|Giraf|Żyrafa|Giraff|Giraf|Žirafa|长颈鹿|キリン|기린
art.glass|Stained glass|Buntglas|Vidriera|Vitrail|Vetrata|Vitral|Glas in lood|Witraż|Glasmålning|Glasmosaik|Vitráž|彩绘玻璃|ステンドグラス|스테인드글라스
art.leaves|Leaves|Blätter|Hojas|Feuilles|Foglie|Folhas|Bladeren|Liście|Löv|Blade|Listy|树叶|葉|잎
art.leopard|Leopard|Leopard|Leopardo|Léopard|Leopardo|Leopardo|Luipaard|Lampart|Leopard|Leopard|Levhart|豹|ヒョウ|표범
art.lion|Lion|Löwe|León|Lion|Leone|Leão|Leeuw|Lew|Lejon|Løve|Lev|狮子|ライオン|사자
art.lotus|Lotus|Lotus|Loto|Lotus|Loto|Lótus|Lotus|Lotos|Lotus|Lotus|Lotos|莲花|ハス|연꽃
art.mandala|Mandala|Mandala|Mandala|Mandala|Mandala|Mandala|Mandala|Mandala|Mandala|Mandala|Mandala|曼陀罗纹样|曼荼羅|만다라
art.moon|Moon|Mond|Luna|Lune|Luna|Lua|Maan|Księżyc|Måne|Måne|Měsíc|月亮|月|달
art.otter|Otter|Otter|Nutria|Loutre|Lontra|Lontra|Otter|Wydra|Utter|Odder|Vydra|水獭|カワウソ|수달
art.peacock|Peacock|Pfau|Pavo real|Paon|Pavone|Pavão|Pauw|Paw|Påfågel|Påfugl|Páv|孔雀|クジャク|공작
art.pebbles|Pebbles|Kieselsteine|Guijarros|Galets|Ciottoli|Seixos|Kiezels|Kamyki|Småsten|Småsten|Oblázky|卵石|小石|자갈
art.rose|Rose|Rose|Rosa|Rose|Rosa|Rosa|Roos|Róża|Ros|Rose|Růže|玫瑰|バラ|장미
art.running|Running|Laufen|Carrera|Course à pied|Corsa|Corrida|Hardlopen|Bieganie|Löpning|Løb|Běh|跑步|ランニング|달리기
art.santa|Santa Claus|Weihnachtsmann|Papá Noel|Père Noël|Babbo Natale|Papai Noel|Kerstman|Święty Mikołaj|Jultomten|Julemanden|Santa Claus|圣诞老人|サンタクロース|산타클로스
art.snake|Snake|Schlange|Serpiente|Serpent|Serpente|Cobra|Slang|Wąż|Orm|Slange|Had|蛇|ヘビ|뱀
art.tiger|Tiger|Tiger|Tigre|Tigre|Tigre|Tigre|Tijger|Tygrys|Tiger|Tiger|Tygr|老虎|トラ|호랑이
art.tree|Tree|Baum|Árbol|Arbre|Albero|Árvore|Boom|Drzewo|Träd|Træ|Strom|树木|樹木|나무
art.turtle|Turtle|Schildkröte|Tortuga|Tortue|Tartaruga|Tartaruga|Schildpad|Żółw|Sköldpadda|Skildpadde|Želva|龟|カメ|거북이
art.unicorn|Unicorn|Einhorn|Unicornio|Licorne|Unicorno|Unicórnio|Eenhoorn|Jednorożec|Enhörning|Enhjørning|Jednorožec|独角兽|ユニコーン|유니콘
art.water|Water|Wasser|Agua|Eau|Acqua|Água|Water|Woda|Vatten|Vand|Voda|水纹|水|물
art.whale|Whale|Wal|Ballena|Baleine|Balena|Baleia|Walvis|Wieloryb|Val|Hval|Velryba|鲸鱼|クジラ|고래
`)

define(`
art.bamboo|Bamboo|Bambus|Bambú|Bambou|Bambù|Bambu|Bamboe|Bambus|Bambu|Bambus|Bambus|竹子|竹|대나무
art.boat|Boat|Boot|Barco|Bateau|Barca|Barco|Boot|Łódź|Båt|Båd|Loď|船只|船|배
art.cactus|Cactus|Kaktus|Cactus|Cactus|Cactus|Cacto|Cactus|Kaktus|Kaktus|Kaktus|Kaktus|仙人掌|サボテン|선인장
art.dog|Dog|Hund|Perro|Chien|Cane|Cachorro|Hond|Pies|Hund|Hund|Pes|狗狗|犬|강아지
art.dolphin|Dolphin|Delfin|Delfín|Dauphin|Delfino|Golfinho|Dolfijn|Delfin|Delfin|Delfin|Delfín|海豚|イルカ|돌고래
art.gnome|Gnome|Wichtel|Gnomo|Gnome|Gnomo|Gnomo|Kabouter|Skrzat|Tomte|Nisse|Skřítek|小矮人|ノーム|요정
art.lighthouse|Lighthouse|Leuchtturm|Faro|Phare|Faro|Farol|Vuurtoren|Latarnia morska|Fyr|Fyrtårn|Maják|灯塔|灯台|등대
art.mouse|Mouse|Maus|Ratón|Souris|Topo|Rato|Muis|Mysz|Mus|Mus|Myš|小鼠|ネズミ|생쥐
art.robot|Robot|Roboter|Robot|Robot|Robot|Robô|Robot|Robot|Robot|Robot|Robot|机器人|ロボット|로봇
art.shark|Shark|Hai|Tiburón|Requin|Squalo|Tubarão|Haai|Rekin|Haj|Haj|Žralok|鲨鱼|サメ|상어
art.spider|Spider|Spinne|Araña|Araignée|Ragno|Aranha|Spin|Pająk|Spindel|Edderkop|Pavouk|蜘蛛|クモ|거미
art.village|Village|Dorf|Pueblo|Village|Villaggio|Vilarejo|Dorp|Wioska|By|Landsby|Vesnice|村庄|村|마을
`)

define(`
art.bat|Bat|Fledermaus|Murciélago|Chauve-souris|Pipistrello|Morcego|Vleermuis|Nietoperz|Fladdermus|Flagermus|Netopýr|蝙蝠|コウモリ|박쥐
art.dinosaur|Dinosaur|Dinosaurier|Dinosaurio|Dinosaure|Dinosauro|Dinossauro|Dinosaurus|Dinozaur|Dinosaurie|Dinosaur|Dinosaurus|恐龙|恐竜|공룡
art.lizard|Lizard|Eidechse|Lagarto|Lézard|Lucertola|Lagarto|Hagedis|Jaszczurka|Ödla|Firben|Ještěrka|蜥蜴|トカゲ|도마뱀
art.monkey|Monkey|Affe|Mono|Singe|Scimmia|Macaco|Aap|Małpa|Apa|Abe|Opice|猴子|サル|원숭이
art.owl|Owl|Eule|Búho|Hibou|Gufo|Coruja|Uil|Sowa|Uggla|Ugle|Sova|猫头鹰|フクロウ|부엉이
art.pumpkin|Pumpkin|Kürbis|Calabaza|Citrouille|Zucca|Abóbora|Pompoen|Dynia|Pumpa|Græskar|Dýně|南瓜|カボチャ|호박
art.sunset|Sunset|Sonnenuntergang|Atardecer|Coucher de soleil|Tramonto|Pôr do sol|Zonsondergang|Zachód słońca|Solnedgång|Solnedgang|Západ slunce|日落|夕暮れ|일몰
art.violin|Violin|Geige|Violín|Violon|Violino|Violino|Viool|Skrzypce|Fiol|Violin|Housle|小提琴|バイオリン|바이올린
`)

define(`
art.basketball|Basketball|Basketball|Baloncesto|Basket-ball|Pallacanestro|Basquete|Basketbal|Koszykówka|Basket|Basketball|Basketbal|篮球|バスケットボール|농구
art.bear|Bear|Bär|Oso|Ours|Orso|Urso|Beer|Niedźwiedź|Björn|Bjørn|Medvěd|小熊|クマ|곰
art.feathers|Feathers|Federn|Plumas|Plumes|Piume|Penas|Veren|Pióra|Fjädrar|Fjer|Peří|羽毛|羽根|깃털
art.football|Soccer|Fußball|Fútbol|Football|Calcio|Futebol|Voetbal|Piłka nożna|Fotboll|Fodbold|Fotbal|足球|サッカー|축구
art.gears|Gears|Zahnräder|Engranajes|Engrenages|Ingranaggi|Engrenagens|Tandwielen|Koła zębate|Kugghjul|Tandhjul|Ozubená kola|齿轮|歯車|톱니바퀴
art.jellyfish|Jellyfish|Qualle|Medusa|Méduse|Medusa|Água-viva|Kwal|Meduza|Manet|Vandmand|Medúza|水母|クラゲ|해파리
art.koala|Koala|Koala|Koala|Koala|Koala|Coala|Koala|Koala|Koala|Koala|Koala|考拉|コアラ|코알라
art.notes|Musical notes|Musiknoten|Notas musicales|Notes de musique|Note musicali|Notas musicais|Muzieknoten|Nuty|Noter|Noder|Noty|音符|音符|음표
`)

define(`
media.front|Front view|Vorderansicht|Vista frontal|Vue de face|Vista frontale|Vista frontal|Vooraanzicht|Widok z przodu|Framifrån|Set forfra|Pohled zepředu|手表正面展示|正面からの表示|시계 정면
media.tilted|Angled watch view|Uhr in Schrägansicht|Reloj en ángulo|Montre de trois quarts|Orologio in prospettiva|Relógio em ângulo|Horloge in perspectief|Zegarek pod kątem|Klocka från sidan|Ur set på skrå|Hodinky z úhlu|手表斜侧面展示|斜めから見た時計|비스듬히 본 시계
media.comparison|Side-by-side comparison|Direktvergleich|Comparación en paralelo|Comparaison côte à côte|Confronto affiancato|Comparação lado a lado|Vergelijking naast elkaar|Porównanie obok siebie|Jämförelse sida vid sida|Sammenligning side om side|Porovnání vedle sebe|并排对比图|比較表示|나란히 비교
media.screen|Display example|Displaybeispiel|Ejemplo en pantalla|Exemple d’affichage|Esempio sul display|Exemplo de tela|Schermvoorbeeld|Przykład ekranu|Skärmexempel|Skærmeksempel|Ukázka displeje|屏幕显示示例|画面表示例|화면 예시
`)

define(`
art.ant|Ant|Ameise|Hormiga|Fourmi|Formica|Formiga|Mier|Mrówka|Myra|Myre|Mravenec|蚂蚁|アリ|개미
art.beetle|Beetle|Käfer|Escarabajo|Coléoptère|Coleottero|Besouro|Kever|Chrząszcz|Skalbagge|Bille|Brouk|甲虫|甲虫|딱정벌레
art.motorcycle|Motorcycle|Motorrad|Moto|Moto|Moto|Moto|Motorfiets|Motocykl|Motorcykel|Motorcykel|Motocykl|摩托车|バイク|오토바이
art.sports|Sports|Sport|Deportes|Sport|Sport|Esportes|Sport|Sport|Sport|Sport|Sport|体育运动|スポーツ|스포츠
`)

define(`
art.mushroom|Mushroom|Pilz|Seta|Champignon|Fungo|Cogumelo|Paddenstoel|Grzyb|Svamp|Svamp|Houba|蘑菇|キノコ|버섯
`)

define(`
observed|The preview also shows {fields}.|Die Vorschau zeigt auch {fields}.|En la vista previa también puedes consultar {fields}.|L’aperçu affiche également les données suivantes – {fields}.|L’anteprima include anche questi dati – {fields}.|Na prévia, você também pode consultar {fields}.|In het voorbeeld zie je ook {fields}.|W podglądzie widać też takie dane jak {fields}.|Förhandsvisningen visar även {fields}.|Eksemplet viser også {fields}.|V náhledu jsou také údaje jako {fields}.|预览中还可看到{fields}。|プレビューでは{fields}も確認できます。|미리보기에는 {fields} 정보도 표시됩니다.
`)

define(`
art.christmas|Christmas|Weihnachten|Navidad|Noël|Natale|Natal|Kerst|Boże Narodzenie|Jul|Jul|Vánoce|圣诞节|クリスマス|크리스마스
art.frog|Frog|Frosch|Rana|Grenouille|Rana|Sapo|Kikker|Żaba|Groda|Frø|Žába|青蛙|カエル|개구리
art.guitar|Guitar|Gitarre|Guitarra|Guitare|Chitarra|Guitarra|Gitaar|Gitara|Gitarr|Guitar|Kytara|吉他|ギター|기타
art.headphones|Headphones|Kopfhörer|Auriculares|Casque audio|Cuffie|Fones de ouvido|Koptelefoon|Słuchawki|Hörlurar|Hovedtelefoner|Sluchátka|耳机|ヘッドホン|헤드폰
art.snail|Snail|Schnecke|Caracol|Escargot|Lumaca|Caracol|Slak|Ślimak|Snigel|Snegl|Šnek|蜗牛|カタツムリ|달팽이
art.snowman|Snowman|Schneemann|Muñeco de nieve|Bonhomme de neige|Pupazzo di neve|Boneco de neve|Sneeuwpop|Bałwan|Snögubbe|Snemand|Sněhulák|雪人|雪だるま|눈사람
`)

define(`
art.anchor|Anchor|Anker|Ancla|Ancre|Ancora|Âncora|Anker|Kotwica|Ankare|Anker|Kotva|船锚|いかり|닻
art.beer|Beer|Bier|Cerveza|Bière|Birra|Cerveja|Bier|Piwo|Öl|Øl|Pivo|啤酒|ビール|맥주
art.car|Car|Auto|Coche|Voiture|Auto|Carro|Auto|Samochód|Bil|Bil|Auto|汽车|自動車|자동차
art.city|City skyline|Stadtsilhouette|Perfil urbano|Silhouette urbaine|Profilo urbano|Horizonte urbano|Stadssilhouet|Panorama miasta|Stadssiluett|Bysilhuet|Panorama města|城市天际线|街並み|도시의 스카이라인
art.piano|Piano|Klavier|Piano|Piano|Pianoforte|Piano|Piano|Fortepian|Piano|Klaver|Klavír|钢琴|ピアノ|피아노
art.rainbow|Rainbow|Regenbogen|Arcoíris|Arc-en-ciel|Arcobaleno|Arco-íris|Regenboog|Tęcza|Regnbåge|Regnbue|Duha|彩虹|虹|무지개
art.scorpion|Scorpion|Skorpion|Escorpión|Scorpion|Scorpione|Escorpião|Schorpioen|Skorpion|Skorpion|Skorpion|Štír|蝎子|サソリ|전갈
`)

define(`
art.insect|Insect|Insekt|Insecto|Insecte|Insetto|Inseto|Insect|Owad|Insekt|Insekt|Hmyz|昆虫|昆虫|곤충
art.seal|Seal|Robbe|Foca|Phoque|Foca|Foca|Zeehond|Foka|Säl|Sæl|Tuleň|海豹|アザラシ|물범
`)

define(`
art.crocodile|Crocodile|Krokodil|Cocodrilo|Crocodile|Coccodrillo|Crocodilo|Krokodil|Krokodyl|Krokodil|Krokodille|Krokodýl|鳄鱼|ワニ|악어
art.hedgehog|Hedgehog|Igel|Erizo|Hérisson|Riccio|Ouriço|Egel|Jeż|Igelkott|Pindsvin|Ježek|刺猬|ハリネズミ|고슴도치
art.penguin|Penguin|Pinguin|Pingüino|Manchot|Pinguino|Pinguim|Pinguïn|Pingwin|Pingvin|Pingvin|Tučňák|企鹅|ペンギン|펭귄
art.snowflake|Snowflake|Schneeflocke|Copo de nieve|Flocon de neige|Fiocco di neve|Floco de neve|Sneeuwvlok|Płatek śniegu|Snöflinga|Snefnug|Sněhová vločka|雪花|雪の結晶|눈송이
art.sunrise|Sunrise|Sonnenaufgang|Amanecer|Lever de soleil|Alba|Nascer do sol|Zonsopgang|Wschód słońca|Soluppgång|Solopgang|Východ slunce|日出|日の出|일출
`)

define(`
art.apple|Apple|Apfel|Manzana|Pomme|Mela|Maçã|Appel|Jabłko|Äpple|Æble|Jablko|苹果|リンゴ|사과
`)

define(`
art.orange|Orange slices|Orangenscheiben|Rodajas de naranja|Tranches d’orange|Fette di arancia|Fatias de laranja|Schijfjes sinaasappel|Plastry pomarańczy|Apelsinskivor|Appelsinskiver|Plátky pomeranče|橙子切片|オレンジの輪切り|오렌지 조각
art.berries|Berries|Beeren|Bayas|Baies|Frutti di bosco|Frutas silvestres|Bessen|Owoce leśne|Bär|Bær|Bobule|浆果|ベリー|베리
art.celebration|Celebration|Feier|Celebración|Fête|Festa|Celebração|Feest|Świętowanie|Fest|Fest|Oslava|庆典|お祝い|축하
art.film|Filmstrip|Filmstreifen|Tira de película|Pellicule|Pellicola|Tira de filme|Filmstrook|Klisza filmowa|Filmremsa|Filmstrimmel|Filmový pás|胶片|フィルム|필름
art.hiking|Hiking|Wandern|Senderismo|Randonnée|Escursionismo|Caminhada|Wandelen|Wędrówka|Vandring|Vandring|Pěší turistika|徒步|ハイキング|하이킹
art.snowboarding|Snowboarding|Snowboarden|Snowboard|Snowboard|Snowboard|Snowboard|Snowboarden|Snowboard|Snowboardåkning|Snowboarding|Snowboarding|单板滑雪|スノーボード|스노보드
art.paw|Paw print|Pfotenabdruck|Huella de pata|Empreinte de patte|Impronta di zampa|Pegada de animal|Pootafdruk|Ślad łapy|Tassavtryck|Poteaftryk|Otisk tlapky|爪印|肉球|발바닥 자국
art.train|Train|Zug|Tren|Train|Treno|Trem|Trein|Pociąg|Tåg|Tog|Vlak|火车|列車|기차
art.tram|Tram|Straßenbahn|Tranvía|Tramway|Tram|Bonde|Tram|Tramwaj|Spårvagn|Sporvogn|Tramvaj|有轨电车|路面電車|노면전차
`)

define(`
art.grapes|Grapes|Weintrauben|Uvas|Raisin|Uva|Uvas|Druiven|Winogrona|Vindruvor|Vindruer|Hrozny|葡萄|ブドウ|포도
art.wine|Wine|Wein|Vino|Vin|Vino|Vinho|Wijn|Wino|Vin|Vin|Víno|葡萄酒|ワイン|와인
art.music|Music|Musik|Música|Musique|Musica|Música|Muziek|Muzyka|Musik|Musik|Hudba|音乐|音楽|음악
art.ribbon|Ribbon|Schleife|Lazo|Ruban|Fiocco|Laço|Strik|Kokarda|Rosett|Sløjfe|Stuha|蝴蝶结|リボン|리본
`)

define(`
art.balloons|Balloons|Luftballons|Globos|Ballons|Palloncini|Balões|Ballonnen|Balony|Ballonger|Balloner|Balónky|气球|風船|풍선
art.cherries|Cherries|Kirschen|Cerezas|Cerises|Ciliegie|Cerejas|Kersen|Wiśnie|Körsbär|Kirsebær|Třešně|樱桃|サクランボ|체리
art.cinema|Cinema|Kino|Cine|Cinéma|Cinema|Cinema|Bioscoop|Kino|Biograf|Biograf|Kino|电影院|映画館|영화관
art.crab|Crab|Krabbe|Cangrejo|Crabe|Granchio|Caranguejo|Krab|Krab|Krabba|Krabbe|Krab|螃蟹|カニ|게
art.eye|Eye|Auge|Ojo|Œil|Occhio|Olho|Oog|Oko|Öga|Øje|Oko|眼睛|瞳|눈
art.lightning|Lightning|Blitz|Relámpago|Éclair|Fulmine|Relâmpago|Bliksem|Błyskawica|Blixt|Lyn|Blesk|闪电|稲妻|번개
art.octopus|Octopus|Oktopus|Pulpo|Poulpe|Polpo|Polvo|Octopus|Ośmiornica|Bläckfisk|Blæksprutte|Chobotnice|章鱼|タコ|문어
art.raccoon|Raccoon|Waschbär|Mapache|Raton laveur|Procione|Guaxinim|Wasbeer|Szop pracz|Tvättbjörn|Vaskebjørn|Mýval|浣熊|アライグマ|라쿤
art.squirrel|Squirrel|Eichhörnchen|Ardilla|Écureuil|Scoiattolo|Esquilo|Eekhoorn|Wiewiórka|Ekorre|Egern|Veverka|松鼠|リス|다람쥐
art.zebra|Zebra|Zebra|Cebra|Zèbre|Zebra|Zebra|Zebra|Zebra|Zebra|Zebra|Zebra|斑马|シマウマ|얼룩말
`)

define(`
art.alien|Alien|Außerirdischer|Extraterrestre|Extraterrestre|Alieno|Alienígena|Buitenaards wezen|Kosmita|Utomjording|Rumvæsen|Mimozemšťan|外星人|宇宙人|외계인
art.book|Book|Buch|Libro|Livre|Libro|Livro|Boek|Książka|Bok|Bog|Kniha|书本|本|책
art.capybara|Capybara|Wasserschwein|Capibara|Capybara|Capibara|Capivara|Capibara|Kapibara|Kapybara|Kapivar|Kapybara|水豚|カピバラ|카피바라
art.cow|Cow|Kuh|Vaca|Vache|Mucca|Vaca|Koe|Krowa|Ko|Ko|Kráva|奶牛|牛|소
art.lemon|Lemons|Zitronen|Limones|Citrons|Limoni|Limões|Citroenen|Cytryny|Citroner|Citroner|Citrony|柠檬|レモン|레몬
art.starfish|Starfish|Seestern|Estrella de mar|Étoile de mer|Stella marina|Estrela-do-mar|Zeester|Rozgwiazda|Sjöstjärna|Søstjerne|Hvězdice|海星|ヒトデ|불가사리
art.volcano|Volcano|Vulkan|Volcán|Volcan|Vulcano|Vulcão|Vulkaan|Wulkan|Vulkan|Vulkan|Sopka|火山|火山|화산
`)

define(`
art.drink|Drinks|Getränke|Bebidas|Boissons|Bevande|Bebidas|Drankjes|Napoje|Drycker|Drikkevarer|Nápoje|饮品|ドリンク|음료
art.surfing|Surfing|Surfen|Surf|Surf|Surf|Surfe|Surfen|Surfing|Surfing|Surfing|Surfování|冲浪|サーフィン|서핑
art.tennis|Tennis|Tennis|Tenis|Tennis|Tennis|Tênis|Tennis|Tenis|Tennis|Tennis|Tenis|网球|テニス|테니스
`)

define(`
art.alpaca|Alpaca|Alpaka|Alpaca|Alpaga|Alpaca|Alpaca|Alpaca|Alpaka|Alpacka|Alpaka|Alpaka|羊驼|アルパカ|알파카
art.cross|Cross|Kreuz|Cruz|Croix|Croce|Cruz|Kruis|Krzyż|Kors|Kors|Kříž|十字架|十字架|십자가
art.crown|Crown|Krone|Corona|Couronne|Corona|Coroa|Kroon|Korona|Krona|Krone|Koruna|王冠|王冠|왕관
art.fruit|Fruit|Obst|Fruta|Fruits|Frutta|Frutas|Fruit|Owoce|Frukt|Frugt|Ovoce|水果|フルーツ|과일
art.map|Map|Landkarte|Mapa|Carte|Mappa|Mapa|Landkaart|Mapa|Karta|Kort|Mapa|地图|地図|지도
`)

define(`
art.camping|Camping|Camping|Acampada|Camping|Campeggio|Acampamento|Kamperen|Biwak|Camping|Camping|Kempování|露营|キャンプ|캠핑
art.coral|Coral|Korallen|Coral|Corail|Corallo|Coral|Koraal|Koralowce|Koraller|Koraller|Korály|珊瑚|サンゴ|산호
art.crystal|Crystal|Kristall|Cristal|Cristal|Cristallo|Cristal|Kristal|Kryształ|Kristall|Krystal|Krystal|水晶|クリスタル|크리스털
`)

define(`
art.seahorse|Seahorse|Seepferdchen|Caballito de mar|Hippocampe|Cavalluccio marino|Cavalo-marinho|Zeepaardje|Konik morski|Sjöhäst|Søhest|Mořský koník|海马|タツノオトシゴ|해마
`)

define(`
art.bison|Bison|Bison|Bisonte|Bison|Bisonte|Bisão|Bizon|Bizon|Bisonoxe|Bison|Bizon|野牛|バイソン|들소
art.boar|Wild boar|Wildschwein|Jabalí|Sanglier|Cinghiale|Javali|Wild zwijn|Dzik|Vildsvin|Vildsvin|Divočák|野猪|イノシシ|멧돼지
art.chestnut|Chestnut|Kastanie|Castaña|Châtaigne|Castagna|Castanha|Kastanje|Kasztan|Kastanj|Kastanje|Kaštan|栗子|栗|밤송이
art.climbing|Climbing|Klettern|Escalada|Escalade|Arrampicata|Escalada|Klimmen|Wspinaczka|Klättring|Klatring|Lezení|攀岩|クライミング|클라이밍
art.goat|Ibex|Steinbock|Íbice|Bouquetin|Stambecco|Íbex|Steenbok|Koziorożec|Stenbock|Stenbuk|Kozorožec|北山羊|アイベックス|아이벡스
art.zombie|Zombie|Zombie|Zombi|Zombie|Zombie|Zumbi|Zombie|Zombie|Zombie|Zombie|Zombie|僵尸|ゾンビ|좀비
`)

define(`
art.skiing|Skiing|Skifahren|Esquí|Ski|Sci|Esqui|Skiën|Narciarstwo|Skidåkning|Skiløb|Lyžování|滑雪|スキー|스키
`)

define(`
art.lynx|Lynx|Luchs|Lince|Lynx|Lince|Lince|Lynx|Ryś|Lodjur|Los|Rys|猞猁|オオヤマネコ|스라소니
`)

define(`
q.store|Where is the Connect IQ link for {name}?|Wo finde ich den Connect IQ-Link für {name}?|¿Dónde está el enlace de Connect IQ para {name}?|Où trouver le lien Connect IQ de {name} ?|Dove trovo il link Connect IQ di {name}?|Onde está o link do Connect IQ para {name}?|Waar vind ik de Connect IQ-link voor {name}?|Gdzie znajdę link do {name} w Connect IQ?|Var finns Connect IQ-länken för {name}?|Hvor er Connect IQ-linket til {name}?|Kde najdu odkaz na {name} v Connect IQ?|在哪里可以找到 {name} 的 Connect IQ 链接？|{name} の Connect IQ リンクはどこにありますか？|{name}의 Connect IQ 링크는 어디에 있나요?
a.store|This listing has no Connect IQ link yet. Ask Wristo support about installation before purchasing.|Für dieses Angebot gibt es noch keinen Connect IQ-Link. Frage vor dem Kauf den Wristo-Support nach der Installation.|Esta ficha aún no tiene enlace a Connect IQ. Consulta la instalación con el soporte de Wristo antes de comprar.|Cette fiche ne propose pas encore de lien Connect IQ. Renseignez-vous sur l’installation auprès de l’assistance Wristo avant l’achat.|La scheda non ha ancora un link Connect IQ. Prima dell’acquisto chiedi all’assistenza Wristo come installare il quadrante.|Esta página ainda não tem um link do Connect IQ. Consulte o suporte da Wristo sobre a instalação antes de comprar.|Deze pagina bevat nog geen Connect IQ-link. Vraag vóór aankoop aan Wristo hoe je de wijzerplaat installeert.|Na tej stronie nie ma jeszcze linku do Connect IQ. Przed zakupem zapytaj pomoc Wristo o instalację.|Här finns ännu ingen Connect IQ-länk. Fråga Wristos support om installationen före köp.|Siden har endnu ikke et Connect IQ-link. Spørg Wristos support om installation inden køb.|Zatím tu není odkaz na Connect IQ. Před nákupem se na instalaci zeptejte podpory Wristo.|当前商品页没有提供 Connect IQ 链接，购买前请先联系 Wristo 客服确认安装方式。|このページにはまだ Connect IQ へのリンクがありません。購入前に Wristo サポートにインストール方法をご確認ください。|이 페이지에는 아직 Connect IQ 링크가 없습니다. 구매 전에 Wristo 고객 지원에 설치 방법을 문의하세요.
use.holiday|For a December gathering, match the festive motif with a strap that picks up one of its colors.|Kombiniere das festliche Motiv für die Dezemberfeier mit einem farblich passenden Armband.|Para una reunión en diciembre, elige una correa a juego con uno de los colores del motivo festivo.|Pour les fêtes de décembre, choisissez un bracelet qui reprend une couleur du motif.|Per una festa a dicembre, abbina il cinturino a un colore del motivo natalizio.|Para uma festa de dezembro, combine a pulseira com uma das cores da estampa natalina.|Kies voor een feestje in december een bandje in een van de kleuren van het kerstmotief.|Na grudniowe spotkanie dobierz pasek w jednym z kolorów świątecznego motywu.|Till decemberfesten kan du välja ett band som tar upp en färg i julmotivet.|Vælg en rem i en af julemotivets farver til decemberfesten.|Na prosincovou oslavu zvolte řemínek v jedné z barev vánočního motivu.|十二月聚会时，可以挑一条与节日图案同色的表带。|12月の集まりには、クリスマス柄の一色に合わせたバンドがおすすめです。|12월 모임에는 크리스마스 장식과 색을 맞춘 밴드를 골라 보세요.
use.halloween|For Halloween, carry a detail from your costume onto the dial with a matching strap.|Greife an Halloween mit einem passenden Armband eine Farbe deines Kostüms auf.|En Halloween, elige una correa que combine con el disfraz y el motivo de la esfera.|À Halloween, accordez le bracelet à un détail du costume et au motif du cadran.|Per Halloween, abbina il cinturino a un dettaglio del costume e al motivo del quadrante.|No Halloween, escolha uma pulseira que combine com a fantasia e com o tema do mostrador.|Stem met Halloween het bandje af op een detail van je kostuum en op de wijzerplaat.|Na Halloween dobierz pasek do motywu tarczy i detalu kostiumu.|Till halloween kan du matcha bandet med en detalj i dräkten och motivet på urtavlan.|Til halloween kan du matche remmen med en detalje på kostumet og urskivens motiv.|Na Halloween slaďte řemínek s detailem kostýmu i motivem ciferníku.|万圣节装扮可以从表盘图案里选一个细节，用表带颜色与服饰呼应。|ハロウィーンには、仮装のワンポイントと文字盤に合う色のバンドを選んでみてください。|핼러윈에는 의상과 워치 페이스 그림에 어울리는 색상의 밴드를 매치해 보세요.
use.bloom|For a spring outing, try a plain band in a petal color to keep the flowers in focus.|Wähle zum Frühlingsausflug ein einfarbiges Band in einem Blütenton, damit die Blumen zur Geltung kommen.|Para una salida de primavera, prueba una correa lisa del color de los pétalos para resaltar las flores.|Pour une sortie au printemps, un bracelet uni de la couleur des pétales met les fleurs en valeur.|Per un’uscita primaverile, prova un cinturino a tinta unita nel colore dei petali per far risaltare i fiori.|Para um passeio de primavera, experimente uma pulseira lisa na cor das pétalas para destacar as flores.|Probeer voor een lente-uitje een effen bandje in de kleur van de bloemblaadjes.|Na wiosenną wycieczkę wybierz gładki pasek w kolorze płatków, aby podkreślić kwiaty.|Till vårutflykten kan du framhäva blommorna med ett enfärgat band i kronbladens färg.|Til en forårstur kan du fremhæve blomsterne med en ensfarvet rem i kronbladenes farve.|Na jarní výlet zkuste jednobarevný řemínek v barvě okvětních lístků, aby květy vynikly.|春日出游时，选一条与花瓣同色的素面表带，能让花朵更显眼。|春のお出かけには、花びらと同じ色の無地のバンドを合わせると花が引き立ちます。|봄나들이에는 꽃잎 색과 비슷한 단색 밴드를 매치해 꽃을 돋보이게 해 보세요.
use.coast|For a day by the coast, use the seascape as a backdrop for checking your return time.|Behalte bei einem Tag an der Küste vor dem Meeresmotiv die Zeit für die Rückfahrt im Blick.|En un día de costa, consulta la hora de vuelta con el paisaje marino de fondo.|Lors d’une journée en bord de mer, gardez un œil sur l’heure du retour avec la mer en toile de fond.|Per una giornata al mare, tieni d’occhio l’ora del rientro sullo sfondo marino.|Em um dia no litoral, confira o horário da volta com o mar ao fundo.|Houd tijdens een dag aan de kust de terugreistijd in de gaten met de zee op de achtergrond.|Nad morzem sprawdzaj godzinę powrotu na tle morskiego krajobrazu.|Håll koll på tiden för hemresan med havet i bakgrunden under en dag vid kusten.|Hold øje med tiden for hjemturen med havet i baggrunden på en dag ved kysten.|Při výletu k moři sledujte čas návratu na pozadí mořské krajiny.|海边散步时，海景图案与眼前的风景相呼应，也方便留意返程时间。|海辺を散歩する日は、海の風景を背景に帰りの時刻を確認できます。|바닷가에서 산책하는 날에는 바다 풍경을 배경으로 돌아갈 시간을 확인해 보세요.
use.sky|For an evening out, pair the celestial artwork with a plain dark band.|Kombiniere das Himmelsmotiv für einen Abend in der Stadt mit einem schlichten dunklen Armband.|Para salir por la noche, combina el motivo celeste con una correa lisa y oscura.|Pour une soirée, associez le décor céleste à un bracelet foncé uni.|Per una serata fuori, abbina il tema celeste a un cinturino scuro a tinta unita.|Para sair à noite, combine a arte celeste com uma pulseira lisa e escura.|Combineer het hemelmotief voor een avondje uit met een effen donkere band.|Na wieczorne wyjście połącz motyw nieba z gładkim, ciemnym paskiem.|Till en kväll på stan kan du kombinera himmelsmotivet med ett mörkt, enfärgat band.|Til en aften ude kan du kombinere himmelmotivet med en ensfarvet mørk rem.|Na večer zkuste k nebeskému motivu jednoduchý tmavý řemínek.|晚上出门时，深色素面表带能衬托天体图案。|夜のお出かけには、天体のモチーフに落ち着いた濃色の無地バンドが合います。|저녁 외출에는 천체 그림과 어울리는 어두운 단색 밴드를 매치해 보세요.
`)

define(`
use.cycle|Check your departure time before a ride. For speed and distance during the ride, switch to the cycling activity screen.|Prüfe vor der Radtour die Abfahrtszeit. Für Tempo und Strecke nutze während der Fahrt die Radfahraktivität.|Consulta la hora antes de salir en bici. Para ver velocidad y distancia durante la ruta, usa la actividad de ciclismo.|Vérifiez l’heure avant de partir à vélo. Pour la vitesse et la distance pendant le trajet, passez à l’écran de l’activité vélo.|Controlla l’ora prima di uscire in bici. Durante la pedalata usa la schermata dell’attività ciclismo per velocità e distanza.|Confira a hora antes de pedalar. Durante o percurso, use a tela da atividade de ciclismo para ver velocidade e distância.|Kijk voor vertrek hoe laat het is. Gebruik onderweg het fietsscherm voor snelheid en afstand.|Sprawdź godzinę przed wyjazdem. Prędkość i dystans podczas jazdy znajdziesz na ekranie aktywności rowerowej.|Kolla tiden före cykelturen. Växla till cykelaktiviteten för fart och distans under turen.|Tjek afgangstiden inden cykelturen. Skift til cykelaktiviteten for at se fart og afstand undervejs.|Před vyjížďkou zkontrolujte čas odjezdu. Rychlost a vzdálenost během jízdy sledujte na obrazovce cyklistické aktivity.|骑行出发前可以查看集合时间。途中要看速度和距离，请切换到手表的骑行活动页。|出発前の時刻確認に。走行中の速度と距離は、サイクリングのアクティビティ画面で確認してください。|라이딩 전 출발 시간을 확인해 보세요. 주행 중 속도와 거리는 사이클링 활동 화면에서 확인하세요.
use.pet|On a busy day, the animal illustration gives you a small detail to enjoy each time you check the hour.|An hektischen Tagen gibt es mit dem Tiermotiv bei jedem Blick auf die Uhr ein kleines Detail zu entdecken.|En un día ajetreado, el dibujo del animal aporta un detalle simpático cada vez que miras la hora.|Les jours chargés, le dessin de l’animal apporte une touche de fantaisie à chaque coup d’œil à la montre.|Nelle giornate intense, il disegno dell’animale aggiunge un piccolo momento di svago ogni volta che guardi l’ora.|Em um dia corrido, a ilustração do animal dá um toque divertido sempre que você consulta a hora.|Op een drukke dag is de dierenillustratie een vrolijk detail bij elke blik op je horloge.|W zabiegany dzień rysunek zwierzaka uprzyjemnia każde spojrzenie na zegarek.|Under en hektisk dag ger djurmotivet en liten detalj att glädjas åt varje gång du tittar på klockan.|På en travl dag er dyremotivet en lille detalje at glæde sig over, hver gang du ser på uret.|I během rušného dne vás při každém pohledu na čas potěší zvířecí motiv.|工作间隙看时间时，也可以留意一下小动物的神态。|忙しい日も、時刻を見るたびに動物の表情を楽しめます。|바쁜 날에도 시간을 볼 때마다 동물 그림의 작은 표정을 즐겨 보세요.
use.activity|After a walk, compare the step total with the heart rate shown on the same dial.|Vergleiche nach einem Spaziergang die Schrittzahl und die Herzfrequenz auf demselben Zifferblatt.|Después de caminar, consulta los pasos y la frecuencia cardíaca en la misma esfera.|Après une marche, retrouvez le nombre de pas et la fréquence cardiaque sur le même cadran.|Dopo una camminata, consulta passi e frequenza cardiaca sullo stesso quadrante.|Após uma caminhada, confira os passos e a frequência cardíaca no mesmo mostrador.|Bekijk na een wandeling je stappentotaal en hartslag op dezelfde wijzerplaat.|Po spacerze sprawdź liczbę kroków i tętno na tej samej tarczy.|Se stegantal och puls på samma urtavla efter en promenad.|Se skridttal og puls på samme urskive efter en gåtur.|Po procházce zkontrolujte počet kroků i tep na jednom ciferníku.|散步回来，步数和心率可以在同一盘面上查看。|散歩の後は、同じ文字盤で歩数と心拍数をまとめて確認できます。|산책 후 걸음 수와 심박수를 한 화면에서 확인할 수 있습니다.
use.temp|Before leaving home, check the temperature as you decide whether to take an extra layer.|Prüfe vor dem Losgehen die Temperatur, um zu entscheiden, ob du eine Jacke mitnimmst.|Antes de salir, mira la temperatura para decidir si llevas una chaqueta.|Avant de sortir, vérifiez la température pour savoir s’il faut emporter une veste.|Prima di uscire, controlla la temperatura per decidere se portare una giacca.|Antes de sair, confira a temperatura para decidir se leva um casaco.|Bekijk voor vertrek de temperatuur om te bepalen of je een jas meeneemt.|Przed wyjściem sprawdź temperaturę i zdecyduj, czy zabrać kurtkę.|Kolla temperaturen innan du går hemifrån för att se om du behöver ta med en jacka.|Tjek temperaturen inden du går, så du kan vælge, om du vil tage en jakke med.|Než vyrazíte, podle teploty se rozhodněte, zda si vzít bundu.|出门前看看温度，再决定要不要带件外套。|外出前に気温を見て、上着を持っていくか決められます。|외출 전 기온을 확인하고 겉옷을 챙길지 정해 보세요.
use.focus|For short breaks between tasks, use the central clock as your starting point and scan the smaller figures only when needed.|In kurzen Arbeitspausen kannst du zuerst die Uhrzeit in der Mitte und bei Bedarf die kleineren Angaben ablesen.|En una pausa breve, mira primero la hora en el centro y consulta las cifras pequeñas si las necesitas.|Pendant une courte pause, lisez l’heure au centre puis les petits chiffres si nécessaire.|Durante una breve pausa, leggi prima l’ora al centro e poi, se serve, i numeri più piccoli.|Em uma pausa curta, olhe primeiro a hora no centro e consulte os números menores se precisar.|Kijk in een korte pauze eerst naar de tijd in het midden en zo nodig naar de kleinere cijfers.|Podczas krótkiej przerwy spójrz najpierw na godzinę pośrodku, a w razie potrzeby na mniejsze liczby.|Under en kort paus kan du börja med tiden i mitten och läsa de mindre siffrorna vid behov.|Se først på tiden i midten i en kort pause, og læs de små tal efter behov.|Při krátké pauze se nejprve podívejte na čas uprostřed a podle potřeby i na menší čísla.|工作间隙可以先看中央时间，需要时再读周围的小字。|作業の合間には、まず中央の時刻を見て、必要なときだけ小さな数字に目を移せます。|잠깐 쉴 때는 중앙의 시간을 먼저 보고 필요할 때만 작은 숫자를 확인해 보세요.
use.forest|On a trail break, check how much time you have before the walk back.|Prüfe bei einer Wanderpause, wie viel Zeit bis zum Rückweg bleibt.|Al parar en el sendero, mira cuánto tiempo queda antes de emprender la vuelta.|Lors d’une pause en randonnée, vérifiez le temps qu’il vous reste avant le retour.|Durante una sosta sul sentiero, controlla quanto tempo resta prima di tornare indietro.|Em uma pausa na trilha, veja quanto tempo falta até a hora de voltar.|Kijk tijdens een wandelpauze hoeveel tijd je nog hebt voor de terugweg.|Na postoju na szlaku sprawdź, ile czasu zostało do powrotu.|Ta en titt under vandringspausen för att se hur lång tid du har innan det är dags att vända.|Se under en pause på vandreturen, hvor lang tid der er, før du skal gå tilbage.|Při zastávce na túře se podívejte, kolik času zbývá do návratu.|徒步途中休息时，可以看一眼时间，估算还能停留多久。|ハイキングの休憩中に、引き返す時間まであとどれくらいあるか確認できます。|등산 중 쉴 때 돌아갈 시간까지 얼마나 남았는지 확인해 보세요.
`)

define(`
art.sun|Sun|Sonne|Sol|Soleil|Sole|Sol|Zon|Słońce|Sol|Sol|Slunce|太阳|太陽|태양
art.river|River|Fluss|Río|Rivière|Fiume|Rio|Rivier|Rzeka|Flod|Flod|Řeka|河流|川|강
art.lake|Lake|See|Lago|Lac|Lago|Lago|Meer|Jezioro|Sjö|Sø|Jezero|湖泊|湖|호수
art.wave|Waves|Wellen|Olas|Vagues|Onde|Ondas|Golven|Fale|Vågor|Bølger|Vlny|波浪|波|파도
art.snow|Snow|Schnee|Nieve|Neige|Neve|Neve|Sneeuw|Śnieg|Snö|Sne|Sníh|积雪|雪|눈
art.crescent|Crescent moon|Mondsichel|Luna creciente|Croissant de lune|Falce di luna|Lua crescente|Maansikkel|Sierp księżyca|Månskära|Månesegl|Srpek měsíce|弯月|三日月|초승달
art.petals|Petals|Blütenblätter|Pétalos|Pétales|Petali|Pétalas|Bloemblaadjes|Płatki|Kronblad|Kronblade|Okvětní lístky|花瓣|花びら|꽃잎
art.peony|Peony|Pfingstrose|Peonía|Pivoine|Peonia|Peônia|Pioenroos|Piwonia|Pion|Pæon|Pivoňka|牡丹|牡丹|모란
art.lily|Lilies|Lilien|Lirios|Lys|Gigli|Lírios|Lelies|Lilie|Liljor|Liljer|Lilie|百合|ユリ|백합
art.tulip|Tulips|Tulpen|Tulipanes|Tulipes|Tulipani|Tulipas|Tulpen|Tulipany|Tulpaner|Tulipaner|Tulipány|郁金香|チューリップ|튤립
art.daisy|Daisies|Gänseblümchen|Margaritas|Marguerites|Margherite|Margaridas|Madeliefjes|Stokrotki|Tusenskönor|Tusindfryd|Sedmikrásky|雏菊|デイジー|데이지
art.dahlia|Dahlia|Dahlie|Dalia|Dahlia|Dalia|Dália|Dahlia|Dalia|Dahlia|Dahlia|Jiřina|大丽花|ダリア|달리아
art.sunflower|Sunflowers|Sonnenblumen|Girasoles|Tournesols|Girasoli|Girassóis|Zonnebloemen|Słoneczniki|Solrosor|Solsikker|Slunečnice|向日葵|ひまわり|해바라기
art.orchid|Orchids|Orchideen|Orquídeas|Orchidées|Orchidee|Orquídeas|Orchideeën|Storczyki|Orkidéer|Orkidéer|Orchideje|兰花|ラン|난초
art.wings|Wings|Flügel|Alas|Ailes|Ali|Asas|Vleugels|Skrzydła|Vingar|Vinger|Křídla|翅膀|翼|날개
art.flock|Flock of birds|Vogelschwarm|Bandada de pájaros|Vol d’oiseaux|Stormo di uccelli|Bando de pássaros|Zwerm vogels|Stado ptaków|Fågelflock|Fugleflok|Hejno ptáků|鸟群|鳥の群れ|새 떼
art.branch|Branches|Zweige|Ramas|Branches|Rami|Galhos|Takken|Gałęzie|Grenar|Grene|Větve|枝条|枝|나뭇가지
art.aurora|Aurora|Polarlicht|Aurora polar|Aurore polaire|Aurora polare|Aurora polar|Poollicht|Zorza polarna|Polarsken|Polarlys|Polární záře|极光|オーロラ|오로라
art.tent|Tent|Zelt|Tienda de campaña|Tente|Tenda|Barraca|Tent|Namiot|Tält|Telt|Stan|帐篷|テント|텐트
art.house|House|Haus|Casa|Maison|Casa|Casa|Huis|Dom|Hus|Hus|Dům|小屋|家|집
art.hat|Hat|Hut|Sombrero|Chapeau|Cappello|Chapéu|Hoed|Kapelusz|Hatt|Hat|Klobouk|帽子|帽子|모자
art.scarf|Scarf|Schal|Bufanda|Écharpe|Sciarpa|Cachecol|Sjaal|Szalik|Halsduk|Halstørklæde|Šála|围巾|マフラー|목도리
art.cup|Cup|Tasse|Taza|Tasse|Tazza|Xícara|Kopje|Filiżanka|Kopp|Kop|Šálek|杯子|カップ|컵
art.gifts|Gifts|Geschenke|Regalos|Cadeaux|Regali|Presentes|Cadeaus|Prezenty|Presenter|Gaver|Dárky|礼物|プレゼント|선물
art.pines|Pine trees|Kiefern|Pinos|Pins|Pini|Pinheiros|Dennen|Sosny|Tallar|Fyrretræer|Borovice|松树|松の木|소나무
`)

define(`
art.serif|Serif numerals|Ziffern mit Serifen|Números con remates|Chiffres à empattements|Cifre con grazie|Números serifados|Cijfers met schreven|Cyfry szeryfowe|Siffror med seriffer|Tal med seriffer|Patkové číslice|衬线数字|セリフ体の数字|세리프체 숫자
art.italic|Slanted numerals|Schräge Ziffern|Números inclinados|Chiffres inclinés|Cifre inclinate|Números inclinados|Schuine cijfers|Pochyłe cyfry|Lutande siffror|Skrå tal|Šikmé číslice|倾斜数字|斜体の数字|기울어진 숫자
art.roman|Roman numerals|Römische Ziffern|Números romanos|Chiffres romains|Numeri romani|Algarismos romanos|Romeinse cijfers|Cyfry rzymskie|Romerska siffror|Romertal|Římské číslice|罗马数字|ローマ数字|로마 숫자
art.handwritten|Handwritten lettering|Handschrift|Letras manuscritas|Écriture manuscrite|Scritte a mano|Letras manuscritas|Handschrift|Pismo odręczne|Handstil|Håndskrift|Rukopis|手写字样|手書き文字|손글씨
art.script|Script numerals|Schwungvolle Ziffern|Números caligráficos|Chiffres calligraphiés|Cifre calligrafiche|Números caligráficos|Sierlijke cijfers|Cyfry kaligraficzne|Skrivstilssiffror|Tal i skråskrift|Kaligrafické číslice|手写体数字|筆記体の数字|필기체 숫자
art.tall|Tall digits|Hohe Ziffern|Dígitos altos|Chiffres élancés|Cifre alte|Dígitos altos|Hoge cijfers|Wysokie cyfry|Höga siffror|Høje tal|Vysoké číslice|细长数字|縦長の数字|세로로 긴 숫자
art.bold|Bold digits|Kräftige Ziffern|Números en negrita|Chiffres épais|Cifre marcate|Dígitos em negrito|Dikke cijfers|Pogrubione cyfry|Feta siffror|Fede tal|Tučné číslice|粗体数字|太字の数字|굵은 숫자
art.slim|Thin digits|Feine Ziffern|Números finos|Chiffres fins|Cifre sottili|Dígitos finos|Dunne cijfers|Cienkie cyfry|Tunna siffror|Tynde tal|Tenké číslice|细体数字|細い数字|가는 숫자
art.narrow|Narrow digits|Schmale Ziffern|Dígitos estrechos|Chiffres étroits|Cifre strette|Dígitos estreitos|Smalle cijfers|Wąskie cyfry|Smala siffror|Smalle tal|Úzké číslice|窄体数字|幅の狭い数字|폭이 좁은 숫자
art.wide|Wide digits|Breite Ziffern|Dígitos anchos|Chiffres larges|Cifre larghe|Dígitos largos|Brede cijfers|Szerokie cyfry|Breda siffror|Brede tal|Široké číslice|宽体数字|幅広の数字|폭이 넓은 숫자
art.big|Large numerals|Große Ziffern|Números grandes|Grands chiffres|Numeri grandi|Números grandes|Grote cijfers|Duże cyfry|Stora siffror|Store tal|Velké číslice|大号数字|大きな数字|큰 숫자
art.rounded|Rounded digits|Abgerundete Ziffern|Dígitos redondeados|Chiffres arrondis|Cifre arrotondate|Dígitos arredondados|Afgeronde cijfers|Zaokrąglone cyfry|Rundade siffror|Afrundede tal|Zaoblené číslice|圆角数字|丸みのある数字|둥근 숫자
art.squared|Angular digits|Eckige Ziffern|Números angulosos|Chiffres anguleux|Cifre squadrate|Números angulares|Hoekige cijfers|Kanciaste cyfry|Kantiga siffror|Kantede tal|Hranaté číslice|方角数字|角張った数字|각진 숫자
art.segmented|Segmented digits|Segmentziffern|Dígitos segmentados|Chiffres à segments|Cifre a segmenti|Dígitos segmentados|Segmentcijfers|Cyfry segmentowe|Segmentsiffror|Segmenttal|Segmentové číslice|分段式数字|セグメント数字|세그먼트 숫자
art.outline|Outlined digits|Ziffernumrisse|Números de contorno|Chiffres en contour|Cifre contornate|Dígitos contornados|Omlijnde cijfers|Kontury cyfr|Kontursiffror|Tal med omrids|Obrysové číslice|描边数字|輪郭線の数字|윤곽선 숫자
art.shapes|Geometric panels|Geometrische Flächen|Paneles geométricos|Panneaux géométriques|Riquadri geometrici|Painéis geométricos|Geometrische vlakken|Geometryczne pola|Geometriska fält|Geometriske felter|Geometrická pole|几何分区|幾何学的なパネル|기하학적 패널
art.minute|Minute marks|Minutenstriche|Marcas de minutos|Repères de minutes|Indici dei minuti|Marcas de minutos|Minuutmarkeringen|Podziałka minutowa|Minutmarkeringar|Minutmarkeringer|Minutové značky|分钟刻度|分目盛り|분 눈금
art.ticks|Tick marks|Skalenstriche|Marcas de escala|Graduations|Tacche|Traços de escala|Schaalstreepjes|Kreski podziałki|Skalstreck|Skalastreger|Rysky|刻度线|目盛り|눈금
art.batons|Baton markers|Stabindizes|Índices de bastón|Index bâtons|Indici a bastone|Índices em bastão|Staafindexen|Indeksy pałeczkowe|Stavindex|Stavindeks|Tyčinkové indexy|条形时标|バーインデックス|막대형 인덱스
art.subdial|Subdials|Hilfszifferblätter|Subesferas|Sous-cadrans|Quadranti secondari|Submostradores|Hulpwijzerplaten|Subtarcze|Deltavlor|Små urskiver|Pomocné ciferníky|小表盘|インダイヤル|보조 다이얼
art.brush|Brushstrokes|Pinselstriche|Pinceladas|Coups de pinceau|Pennellate|Pinceladas|Penseelstreken|Pociągnięcia pędzla|Penseldrag|Penselstrøg|Tahy štětcem|笔触|筆跡|붓 터치
art.texture|Textured surface|Strukturierte Oberfläche|Superficie texturizada|Surface texturée|Superficie lavorata|Superfície com textura|Oppervlak met structuur|Fakturowana powierzchnia|Strukturerad yta|Overflade med struktur|Texturovaný povrch|纹理表面|質感のある表面|질감이 있는 표면
art.dots|Dots|Punkte|Puntos|Points|Punti|Pontos|Stippen|Kropki|Prickar|Prikker|Tečky|圆点|ドット|점무늬
art.arcs|Arcs|Bögen|Arcos|Arcs|Archi|Arcos|Bogen|Łuki|Bågar|Buer|Oblouky|弧线|円弧|호
art.stripes|Stripes|Streifen|Rayas|Rayures|Strisce|Listras|Strepen|Paski|Ränder|Striber|Pruhy|条纹|ストライプ|줄무늬
art.pixel|Pixel art|Pixelgrafik|Arte píxel|Pixel art|Pixel art|Pixel art|Pixelkunst|Grafika pikselowa|Pixelgrafik|Pixelgrafik|Pixelová grafika|像素图案|ドット絵|픽셀 아트
art.drops|Droplets|Tropfen|Gotas|Gouttelettes|Gocce|Gotas|Druppels|Krople|Droppar|Dråber|Kapky|水滴|しずく|물방울
art.horizon|Horizon|Horizont|Horizonte|Horizon|Orizzonte|Horizonte|Horizon|Horyzont|Horisont|Horisont|Obzor|地平线|地平線|지평선
art.triangle|Triangles|Dreiecke|Triángulos|Triangles|Triangoli|Triângulos|Driehoeken|Trójkąty|Trianglar|Trekanter|Trojúhelníky|三角形|三角形|삼각형
art.hexagon|Hexagons|Sechsecke|Hexágonos|Hexagones|Esagoni|Hexágonos|Zeshoeken|Sześciokąty|Sexhörningar|Sekskanter|Šestiúhelníky|六边形|六角形|육각형
art.translucent|Translucent details|Durchscheinende Details|Detalles translúcidos|Détails translucides|Dettagli traslucidi|Detalhes translúcidos|Doorschijnende details|Półprzezroczyste detale|Genomskinliga detaljer|Gennemsigtige detaljer|Průsvitné detaily|半透明细节|半透明のディテール|반투명한 디테일
art.shadows|Shadows|Schatten|Sombras|Ombres|Ombre|Sombras|Schaduwen|Cienie|Skuggor|Skygger|Stíny|阴影|影|그림자
art.watercolor|Watercolor|Aquarell|Acuarela|Aquarelle|Acquerello|Aquarela|Aquarel|Akwarela|Akvarell|Akvarel|Akvarel|水彩|水彩|수채화
art.glow|Glow|Lichtschein|Resplandor|Lueur|Bagliore|Brilho|Gloed|Poświata|Ljussken|Glød|Záře|光晕|光のにじみ|빛 번짐
art.pair|Pair of cats|Katzenpaar|Pareja de gatos|Duo de chats|Coppia di gatti|Dupla de gatos|Twee katten|Para kotów|Två katter|To katte|Dvě kočky|两只猫|2匹の猫|고양이 두 마리
art.pinecone|Pine cones|Tannenzapfen|Piñas|Pommes de pin|Pigne|Pinhas|Dennenappels|Szyszki|Kottar|Kogler|Šišky|松果|松ぼっくり|솔방울
`)

define(`
art.stems|Flower stems|Blumenstiele|Tallos de flores|Tiges de fleurs|Steli di fiori|Hastes de flores|Bloemstelen|Łodygi kwiatów|Blomstjälkar|Blomsterstilke|Stonky květin|花茎|花の茎|꽃줄기
art.column|Vertical readouts|Vertikal angeordnete Werte|Datos en columna|Données en colonne|Dati in colonna|Dados em coluna|Gegevens in een kolom|Dane w kolumnie|Värden i en kolumn|Værdier i en kolonne|Údaje ve sloupci|纵向数据列|縦一列のデータ|세로로 배열된 데이터
art.whiskers|Whiskers|Schnurrhaare|Bigotes|Moustaches|Baffi|Bigodes|Snorharen|Wąsy|Morrhår|Knurhår|Vousky|胡须|ひげ|수염
art.ornament|Ornaments|Verzierungen|Adornos|Ornements|Ornamenti|Enfeites|Versieringen|Ozdoby|Dekorationer|Dekorationer|Ozdoby|装饰纹样|装飾|장식
art.divider|Divider lines|Trennlinien|Líneas divisorias|Lignes de séparation|Linee divisorie|Linhas divisórias|Scheidingslijnen|Linie podziału|Avdelare|Skillelinjer|Dělicí čáry|分隔线|区切り線|구분선
art.zero|Slashed zeros|Durchgestrichene Nullen|Ceros tachados|Zéros barrés|Zeri barrati|Zeros cortados|Doorgestreepte nullen|Przekreślone zera|Genomstrukna nollor|Gennemstregede nuller|Přeškrtnuté nuly|斜杠零|斜線入りのゼロ|사선이 들어간 0
art.datebreak|Date between digits|Datum zwischen den Ziffern|Fecha entre los dígitos|Date entre les chiffres|Data tra le cifre|Data entre os dígitos|Datum tussen de cijfers|Data między cyframi|Datum mellan siffrorna|Dato mellem tallene|Datum mezi číslicemi|日期分隔时分|数字の間の日付|숫자 사이의 날짜
art.overlap|Overlapping elements|Überlagerte Elemente|Elementos superpuestos|Éléments superposés|Elementi sovrapposti|Elementos sobrepostos|Overlappende elementen|Nakładające się elementy|Överlappande former|Overlappende elementer|Překrývající se prvky|交叠构图|重なり合う要素|겹쳐진 요소
art.chn|Chinese characters|Chinesische Schriftzeichen|Caracteres chinos|Caractères chinois|Caratteri cinesi|Caracteres chineses|Chinese karakters|Chińskie znaki|Kinesiska tecken|Kinesiske tegn|Čínské znaky|汉字|中国語の文字|한자
art.teddy|Teddy bear|Teddybär|Osito de peluche|Ours en peluche|Orsacchiotto|Urso de pelúcia|Teddybeer|Pluszowy miś|Nallebjörn|Bamse|Plyšový medvídek|泰迪熊|テディベア|테디베어
art.stencil|Stencil numerals|Schablonenziffern|Números de plantilla|Chiffres au pochoir|Numeri a stencil|Números em estêncil|Sjablooncijfers|Cyfry szablonowe|Schablonsiffror|Skabelontal|Šablonové číslice|镂版数字|ステンシル数字|스텐실 숫자
art.twinkle|Points of light|Lichtpunkte|Puntos de luz|Points lumineux|Punti di luce|Pontos de luz|Lichtpuntjes|Punkty świetlne|Ljuspunkter|Lyspunkter|Světelné body|点点亮光|光の粒|작은 빛의 점
`)

define(`
design|Design details|Gestaltungsdetails|Detalles del diseño|Détails du dessin|Dettagli del design|Detalhes do design|Ontwerpdetails|Detale wzoru|Designdetaljer|Designdetaljer|Prvky designu|画面细节|デザインの特徴|디자인 요소
`)

define(`
reading.t|{name} places the time at the top of the dial.|Bei {name} steht die Uhrzeit oben auf dem Zifferblatt.|En {name}, la hora se lee en la parte superior de la esfera.|Sur {name}, l’heure se lit en haut du cadran.|Su {name} l’ora si legge nella parte alta del quadrante.|Em {name}, a hora aparece no alto do mostrador.|Bij {name} staat de tijd bovenaan de wijzerplaat.|Na tarczy {name} godzina jest widoczna u góry.|På {name} visas tiden högst upp på urtavlan.|På {name} vises tiden øverst på urskiven.|Na ciferníku {name} najdete čas nahoře.|{name} 将时间放在盘面上方。|「{name}」は文字盤の上部に時刻を表示します。|{name} 디자인은 화면 위쪽에 시간을 표시합니다.
reading.b|{name} places the time at the bottom of the dial.|Bei {name} steht die Uhrzeit unten auf dem Zifferblatt.|En {name}, la hora se lee en la parte inferior de la esfera.|Sur {name}, l’heure se lit en bas du cadran.|Su {name} l’ora si legge nella parte bassa del quadrante.|Em {name}, a hora aparece na parte inferior do mostrador.|Bij {name} staat de tijd onderaan de wijzerplaat.|Na tarczy {name} godzina jest widoczna u dołu.|På {name} visas tiden längst ned på urtavlan.|På {name} vises tiden nederst på urskiven.|Na ciferníku {name} najdete čas dole.|{name} 将时间放在盘面下方。|「{name}」は文字盤の下部に時刻を表示します。|{name} 디자인은 화면 아래쪽에 시간을 표시합니다.
reading.m|The time sits in the center of {name}.|Bei {name} steht die Uhrzeit in der Mitte des Zifferblatts.|En {name}, la hora ocupa el centro de la esfera.|Sur {name}, l’heure occupe le centre du cadran.|Su {name} l’ora occupa il centro del quadrante.|Em {name}, a hora ocupa o centro do mostrador.|Bij {name} staat de tijd midden op de wijzerplaat.|Godzina znajduje się na środku tarczy {name}.|På {name} står tiden mitt på urtavlan.|På {name} står tiden midt på urskiven.|Čas je uprostřed ciferníku {name}.|{name} 的时间位于盘面中央。|「{name}」は文字盤の中央に時刻を表示します。|{name} 디자인은 화면 중앙에 시간을 표시합니다.
reading.l|{name} shows the time on the left.|Bei {name} liest du die Uhrzeit links ab.|En {name}, la hora se lee a la izquierda.|Sur {name}, l’heure se lit à gauche.|Su {name} l’ora si legge a sinistra.|Em {name}, a hora aparece à esquerda.|Bij {name} lees je de tijd links af.|Na tarczy {name} godzina widnieje po lewej stronie.|På {name} läser du av tiden till vänster.|På {name} aflæser du tiden til venstre.|Na ciferníku {name} najdete čas vlevo.|{name} 的时间靠左显示。|「{name}」は左側に時刻を表示します。|{name} 디자인은 왼쪽에 시간을 표시합니다.
reading.r|{name} shows the time on the right.|Bei {name} liest du die Uhrzeit rechts ab.|En {name}, la hora se lee a la derecha.|Sur {name}, l’heure se lit à droite.|Su {name} l’ora si legge a destra.|Em {name}, a hora aparece à direita.|Bij {name} lees je de tijd rechts af.|Na tarczy {name} godzina widnieje po prawej stronie.|På {name} läser du av tiden till höger.|På {name} aflæser du tiden til højre.|Na ciferníku {name} najdete čas vpravo.|{name} 的时间靠右显示。|「{name}」は右側に時刻を表示します。|{name} 디자인은 오른쪽에 시간을 표시합니다.
reading.tl|{name} shows the time at the upper left.|Bei {name} liest du die Uhrzeit oben links ab.|En {name}, la hora se lee arriba a la izquierda.|Sur {name}, l’heure se lit en haut à gauche.|Su {name} l’ora si legge in alto a sinistra.|Em {name}, a hora aparece no canto superior esquerdo.|Bij {name} staat de tijd linksboven.|Na tarczy {name} godzina widnieje w lewym górnym rogu.|På {name} visas tiden uppe till vänster.|På {name} vises tiden øverst til venstre.|Na ciferníku {name} je čas vlevo nahoře.|{name} 将时间放在左上方。|「{name}」は左上に時刻を表示します。|{name} 디자인은 왼쪽 위에 시간을 표시합니다.
reading.tr|{name} shows the time at the upper right.|Bei {name} liest du die Uhrzeit oben rechts ab.|En {name}, la hora se lee arriba a la derecha.|Sur {name}, l’heure se lit en haut à droite.|Su {name} l’ora si legge in alto a destra.|Em {name}, a hora aparece no canto superior direito.|Bij {name} staat de tijd rechtsboven.|Na tarczy {name} godzina widnieje w prawym górnym rogu.|På {name} visas tiden uppe till höger.|På {name} vises tiden øverst til højre.|Na ciferníku {name} je čas vpravo nahoře.|{name} 将时间放在右上方。|「{name}」は右上に時刻を表示します。|{name} 디자인은 오른쪽 위에 시간을 표시합니다.
reading.bl|{name} shows the time at the lower left.|Bei {name} liest du die Uhrzeit unten links ab.|En {name}, la hora se lee abajo a la izquierda.|Sur {name}, l’heure se lit en bas à gauche.|Su {name} l’ora si legge in basso a sinistra.|Em {name}, a hora aparece no canto inferior esquerdo.|Bij {name} staat de tijd linksonder.|Na tarczy {name} godzina widnieje w lewym dolnym rogu.|På {name} visas tiden nere till vänster.|På {name} vises tiden nederst til venstre.|Na ciferníku {name} je čas vlevo dole.|{name} 将时间放在左下方。|「{name}」は左下に時刻を表示します。|{name} 디자인은 왼쪽 아래에 시간을 표시합니다.
reading.br|{name} shows the time at the lower right.|Bei {name} liest du die Uhrzeit unten rechts ab.|En {name}, la hora se lee abajo a la derecha.|Sur {name}, l’heure se lit en bas à droite.|Su {name} l’ora si legge in basso a destra.|Em {name}, a hora aparece no canto inferior direito.|Bij {name} staat de tijd rechtsonder.|Na tarczy {name} godzina widnieje w prawym dolnym rogu.|På {name} visas tiden nere till höger.|På {name} vises tiden nederst til højre.|Na ciferníku {name} je čas vpravo dole.|{name} 将时间放在右下方。|「{name}」は右下に時刻を表示します。|{name} 디자인은 오른쪽 아래에 시간을 표시합니다.
`)

define(`
reading.s|{name} sets the hour above the minutes.|Bei {name} stehen die Stunden über den Minuten.|En {name}, las horas aparecen encima de los minutos.|Sur {name}, les heures se lisent au-dessus des minutes.|Su {name} le ore sono sopra i minuti.|Em {name}, as horas ficam acima dos minutos.|Bij {name} staan de uren boven de minuten.|Na tarczy {name} godziny znajdują się nad minutami.|På {name} visas timmarna ovanför minuterna.|På {name} står timerne over minutterne.|Ciferník {name} zobrazuje hodiny nad minutami.|{name} 将小时与分钟分上下两行显示。|「{name}」は時を上段に、分を下段に表示します。|{name} 디자인은 시를 위에, 분을 아래에 배치합니다.
reading.sl|{name} stacks hours and minutes on the left.|Bei {name} stehen Stunden und Minuten links untereinander.|En {name}, las horas y los minutos forman una columna a la izquierda.|Sur {name}, les heures et les minutes forment une colonne à gauche.|Su {name} ore e minuti sono disposti in colonna a sinistra.|Em {name}, as horas e os minutos formam uma coluna à esquerda.|Bij {name} staan de uren en minuten links onder elkaar.|Na tarczy {name} godziny i minuty tworzą kolumnę po lewej stronie.|På {name} står timmar och minuter under varandra till vänster.|På {name} står timer og minutter under hinanden til venstre.|Na ciferníku {name} jsou hodiny a minuty pod sebou vlevo.|{name} 把时分分成两行排在左侧。|「{name}」は左側に時と分を上下に並べています。|{name} 디자인은 왼쪽에 시와 분을 두 줄로 표시합니다.
reading.sr|{name} stacks hours and minutes on the right.|Bei {name} stehen Stunden und Minuten rechts untereinander.|En {name}, las horas y los minutos forman una columna a la derecha.|Sur {name}, les heures et les minutes forment une colonne à droite.|Su {name} ore e minuti sono disposti in colonna a destra.|Em {name}, as horas e os minutos formam uma coluna à direita.|Bij {name} staan de uren en minuten rechts onder elkaar.|Na tarczy {name} godziny i minuty tworzą kolumnę po prawej stronie.|På {name} står timmar och minuter under varandra till höger.|På {name} står timer og minutter under hinanden til højre.|Na ciferníku {name} jsou hodiny a minuty pod sebou vpravo.|{name} 把时分分成两行排在右侧。|「{name}」は右側に時と分を上下に並べています。|{name} 디자인은 오른쪽에 시와 분을 두 줄로 표시합니다.
reading.x|{name} sets the hours and minutes apart.|Bei {name} stehen Stunden und Minuten versetzt zueinander.|En {name}, las horas y los minutos se leen en posiciones distintas.|Sur {name}, les heures et les minutes sont décalées.|Su {name} le ore e i minuti sono sfalsati.|Em {name}, as horas e os minutos aparecem em posições diferentes.|Bij {name} staan de uren en minuten versprongen.|Na tarczy {name} godziny i minuty są przesunięte względem siebie.|På {name} är timmar och minuter förskjutna i förhållande till varandra.|På {name} er timer og minutter forskudt i forhold til hinanden.|Ciferník {name} má hodiny a minuty vzájemně posunuté.|{name} 的小时和分钟错位排列。|「{name}」は時と分の位置をずらして配置しています。|{name} 디자인은 시와 분을 서로 어긋나게 배치합니다.
reading.a|{name} uses hands to show the time.|Bei {name} zeigen analoge Zeiger die Uhrzeit an.|En {name}, las agujas indican la hora.|Sur {name}, les aiguilles indiquent l’heure.|Su {name} l’ora si legge dalle lancette.|Em {name}, os ponteiros indicam as horas.|Bij {name} geven wijzers de tijd aan.|Na tarczy {name} czas wskazują wskazówki.|På {name} visar visarna tiden.|På {name} vises tiden med visere.|Na ciferníku {name} ukazují čas ručičky.|{name} 采用指针读时。|「{name}」はアナログの針で時刻を示します。|{name} 디자인은 바늘로 시간을 표시합니다.
reading.h|{name} combines hands and a digital clock.|Bei {name} kannst du die Uhrzeit an den Zeigern und an der Digitalanzeige ablesen.|En {name}, puedes leer la hora en las agujas y en los dígitos.|Sur {name}, l’heure se lit à la fois sur les aiguilles et sur l’affichage numérique.|Su {name} puoi leggere l’ora sia dalle lancette sia dalle cifre.|Em {name}, você pode ver as horas pelos ponteiros e pela indicação digital.|Bij {name} lees je de tijd af aan de wijzers en de cijfers.|Na tarczy {name} czas odczytasz ze wskazówek i z wyświetlacza cyfrowego.|På {name} visas tiden både med visare och med siffror.|På {name} vises tiden både med visere og tal.|Na ciferníku {name} lze čas odečíst z ručiček i číslic.|{name} 同时用指针和数字显示时间。|「{name}」は針とデジタル表示の両方で時刻を確認できます。|{name} 디자인은 바늘과 숫자로 시간을 함께 표시합니다.
reading.u|{name} shows the time in digits.|Bei {name} wird die Uhrzeit digital angezeigt.|En {name}, la hora se muestra en formato digital.|Sur {name}, l’heure s’affiche en chiffres.|Su {name} l’ora è in formato digitale.|Em {name}, a hora é digital.|Bij {name} wordt de tijd digitaal weergegeven.|Na tarczy {name} czas jest wyświetlany cyfrowo.|På {name} visas tiden digitalt.|På {name} vises tiden digitalt.|Ciferník {name} zobrazuje čas digitálně.|{name} 使用数字显示时间。|「{name}」は時刻を数字で表示します。|{name} 디자인은 숫자로 시간을 표시합니다.
reading.o|The preview of {name} shows the dial artwork.|In der Vorschau von {name} ist das Zifferblattmotiv zu sehen.|La vista previa de {name} muestra la ilustración de la esfera.|L’aperçu de {name} montre le décor du cadran.|L’anteprima di {name} mostra l’illustrazione del quadrante.|A prévia de {name} mostra a ilustração do mostrador.|Het voorbeeld van {name} laat de illustratie op de wijzerplaat zien.|Podgląd {name} pokazuje ilustrację tarczy.|Förhandsvisningen av {name} visar urtavlans motiv.|Eksemplet på {name} viser urskivens motiv.|V náhledu {name} vidíte ilustraci ciferníku.|{name} 的预览展示了盘面插图。|「{name}」のプレビューでは文字盤の絵柄を確認できます。|{name} 미리보기에서 다이얼의 그림을 확인할 수 있습니다.
`)
