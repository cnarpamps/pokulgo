const HOMOGLYPH_MAP = {
    // Turkish
    ç: 'c',
    ğ: 'g',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    ş: 's',
    ü: 'u',
    // Extended Latin
    ß: 'ss',
    ñ: 'n',
    ø: 'o',
    ł: 'l',
    đ: 'd',
    ð: 'd',
    þ: 'th',
    æ: 'ae',
    œ: 'oe',
    // Cyrillic lookalikes -> Latin
    а: 'a',
    е: 'e',
    ё: 'e',
    і: 'i',
    о: 'o',
    р: 'p',
    с: 'c',
    у: 'y',
    х: 'x',
    к: 'k',
    м: 'm',
    т: 't',
    в: 'b',
    н: 'h',
    // Greek lookalikes -> Latin
    α: 'a',
    β: 'b',
    ε: 'e',
    ι: 'i',
    κ: 'k',
    ν: 'n',
    ο: 'o',
    ρ: 'p',
    ς: 's',
    σ: 's',
    τ: 't',
    υ: 'u',
    χ: 'x',
};
const LEET_MAP = {
    '0': 'o',
    '1': 'i',
    '3': 'e',
    '4': 'a',
    '@': 'a',
    '$': 's',
    '5': 's',
    '7': 't',
    '8': 'b',
    '!': 'i',
    '|': 'i',
};
// Safe school/everyday words that could accidentally collide with short substrings
const SAFE_SCHOOL_WORDS = new Set([
    'fizik',
    'muzik',
    'klasik',
    'pratik',
    'etik',
    'kritik',
    'plastik',
    'elastiki',
    'otomatik',
    'matematik',
    'istatistik',
    'analitik',
    'sikinti',
    'sikayet',
    'sikintili',
    'sikl',
    'siklik',
    'sikca',
    'bisiklet',
    'motosiklet',
    'malzeme',
    'malzemeler',
    'maliyet',
    'malum',
    'malatya',
    'amaci',
    'amacim',
    'amaca',
    'amator',
    'amblem',
    'ama',
    'aman',
    'amca',
    'ambar',
    'amorti',
    'sakarya',
    'salata',
    'salincak',
    'picak',
    'piknik',
    'piksel',
    'gotur',
    'goturdu',
    'goturmek',
    'goturur',
    'gote',
    'boks',
    'boksit',
    'boksor',
    'dolar',
    'dolap',
    'dolayisiyla',
    'dolgu',
    'class',
    'classes',
    'classic',
    'classroom',
    'classify',
    'pass',
    'passed',
    'passing',
    'password',
    'passenger',
    'passage',
    'assessment',
    'assign',
    'assignment',
    'assignments',
    'assist',
    'assistant',
    'associate',
    'analysis',
    'analyze',
    'analytic',
    'analytics',
    'cockatoo',
    'cocktail',
    'peacock',
    'dickens',
    'scunthorpe',
    'cumul',
    'cumulative',
    'cumartesi',
    'document',
    'documents',
    'circumstance',
    'title',
    'subtitle',
    'entitle',
    'hello',
    'shell',
    'shakespeare',
    'grape',
    'grapes',
    'scrape',
    'drape',
    'therapist',
    'butter',
    'butterfly',
    'button',
    'put',
    'putin',
    'computer',
    'compute',
    'reputation',
    'deputy',
    'dispute',
    'input',
    'output',
    'shitake',
    'mishit',
    'fukuyama',
    'sexton',
    'essex',
    'sussex',
    'wessex',
    'middlesex',
    'retardant',
    'retardedness',
    'caution',
    'faucet',
    'pick',
    'picture',
    'topic',
    'topics',
    'typical',
    'epic',
    'olympic',
]);
// Word-level exact or prefix-stem terms (checked on tokenized words after normalization)
const EXACT_BAD_WORDS = new Set([
    // Turkish
    'amk',
    'amq',
    'aq',
    'oc',
    'oç',
    'mk',
    'sg',
    'skm',
    'siktir',
    'siktirgit',
    'sikik',
    'sikim',
    'sikeyim',
    'sikerim',
    'sikerler',
    'sikis',
    'sikismek',
    'sikti',
    'siktim',
    'siktin',
    'orospu',
    'orospucocugu',
    'orosbu',
    'pic',
    'picler',
    'piclik',
    'yarrak',
    'yarak',
    'yarragi',
    'amcik',
    'amcuk',
    'amina',
    'aminakoyim',
    'aminakoyayim',
    'aminoglu',
    'ananisikeyim',
    'ananiskm',
    'anani',
    'bacini',
    'ebeni',
    'gavat',
    'pezevenk',
    'pzv',
    'pust',
    'yavsak',
    'kahpe',
    'kaltak',
    'surtuk',
    'ibne',
    'ibnelik',
    'got',
    'gotveren',
    'gotlek',
    'gotu',
    'gotun',
    'serefsiz',
    'haysiyetsiz',
    'gerizekali',
    'gerzek',
    'salak',
    'aptal',
    'ahmak',
    'mal',
    'okuz',
    'bok',
    'boktan',
    'sicayim',
    'sicarim',
    'tasak',
    'tassak',
    'dasak',
    'dalyarak',
    'yarram',
    'zikkim',
    'kevase',
    'fahise',
    'itoglu',
    'kopek',
    // English
    'fuck',
    'fucker',
    'fuckers',
    'fucking',
    'fucked',
    'motherfucker',
    'motherfucking',
    'mofo',
    'wtf',
    'stfu',
    'kys',
    'shit',
    'shitty',
    'bullshit',
    'horseshit',
    'bitch',
    'bitches',
    'bitching',
    'sonofabitch',
    'asshole',
    'dumbass',
    'jackass',
    'fatass',
    'bastard',
    'cunt',
    'cunts',
    'dick',
    'dicks',
    'dickhead',
    'cock',
    'cocks',
    'cocksucker',
    'pussy',
    'pussies',
    'whore',
    'slut',
    'sluts',
    'skank',
    'fag',
    'faggot',
    'nigger',
    'nigga',
    'retard',
    'retarded',
    'wanker',
    'twat',
    'prick',
    'bollocks',
    'douche',
    'douchebag',
    'crap',
    'dipshit',
    'shithead',
    // German
    'scheisse',
    'scheiss',
    'scheisser',
    'arschloch',
    'arsch',
    'hurensohn',
    'hure',
    'fotze',
    'schlampe',
    'wichser',
    'ficken',
    'fick',
    'ficker',
    'missgeburt',
    'vollidiot',
    'dummkopf',
    'spast',
    'drecksau',
    'miststuck',
    // French
    'putain',
    'pute',
    'merde',
    'connard',
    'connasse',
    'salope',
    'salop',
    'encule',
    'enculer',
    'batard',
    'fdp',
    'ntm',
    'nique',
    'niquer',
    'bouffon',
    'pd',
    'tapette',
    'couille',
    // Spanish
    'puta',
    'puto',
    'putamadre',
    'mierda',
    'gilipollas',
    'cabron',
    'pendejo',
    'chinga',
    'chingar',
    'chingada',
    'cono',
    'maricon',
    'marica',
    'joder',
    'follar',
    'verga',
    'culero',
    'pinche',
    'hijoputa',
    'capullo',
    'zorra',
    // Portuguese
    'porra',
    'caralho',
    'buceta',
    'arrombado',
    'otario',
    'foda',
    'foder',
    'merda',
    'piranha',
    'corno',
    // Italian
    'cazzo',
    'vaffanculo',
    'fanculo',
    'stronzo',
    'stronza',
    'troia',
    'puttana',
    'coglione',
    'minchia',
    'figlio',
    // Dutch
    'kanker',
    'tering',
    'klootzak',
    'hoer',
    'tyfus',
    'lul',
    'kut',
    'flikker',
    // Polish
    'kurwa',
    'chuj',
    'pierdol',
    'pierdole',
    'jebac',
    'jebany',
    'skurwysyn',
    'dziwka',
    'cipa',
    // Russian / Slavic transliterated (plus Cyrillic normalized)
    'blyat',
    'blyad',
    'suka',
    'cyka',
    'hui',
    'huy',
    'xuy',
    'pizda',
    'ebat',
    'yebat',
    'nahui',
    'nahuy',
    'mudak',
    'pidor',
    'pidoras',
    'gandon',
    'zalupa',
    // Arabic / Persian / Kurdish / Azeri romanized
    'kosomak',
    'kussomak',
    'sharmota',
    'sharmoota',
    'kahba',
    'qahba',
    'qehbe',
    'qanciq',
    'sikdir',
    'zebi',
    'khawal',
    'manyok',
    'kiri',
    'jende',
    // Korean / Japanese / Chinese romanized
    'sibal',
    'shibal',
    'ssibal',
    'byeongsin',
    'byungsin',
    'gaesaekki',
    'kuso',
    'kusoyaro',
    'shine',
    'yariman',
    'caonima',
    'nmsl',
    'shabi',
]);
// High-severity stem roots checked inside compound words or obfuscated/spaced strings (length >= 4 so no accidental short hits)
const SEVERE_STEMS = [
    'siktir',
    'sikeyim',
    'sikerim',
    'sikismek',
    'aminakoy',
    'orospu',
    'yarrak',
    'pezevenk',
    'gotveren',
    'gerizekali',
    'serefsiz',
    'motherfuck',
    'fuck',
    'bitch',
    'asshole',
    'cunt',
    'nigger',
    'faggot',
    'cocksuck',
    'whore',
    'bullshit',
    'hurensohn',
    'arschloch',
    'schlampe',
    'wichser',
    'filsdepute',
    'connard',
    'encule',
    'hijodeputa',
    'gilipollas',
    'vaffanculo',
    'caralho',
    'klootzak',
    'skurwysyn',
    'kurwa',
    'pierdol',
    'blyat',
    'pizda',
    'pidoras',
    'sharmota',
    'kosomak',
];
// Multi-script raw Unicode phrases & profanity (Arabic, Persian, Cyrillic, CJK, Korean, Japanese, Greek, Hindi)
const NON_LATIN_PROFANITY_PATTERNS = [
    // Russian / Ukrainian / Bulgarian Cyrillic
    /(бляд|блять|сука|сучка|хуй|хуя|хуё|пизд|ебат|ёб|нахуй|мудак|пидор|гандон|залупа|шлюха)/i,
    // Arabic & Persian
    /(شرموطة|شرموطه|قحبة|قحبه|كس\s*امك|كسمك|ابن\s*الكلب|منيك|خول|يلعن|طيز|زبري|جنده|کیر|کونی|کص|مادرجنده|پدرسگ|گوه)/i,
    // Korean
    /(씨발|시발|병신|개새끼|존나|좆|미친년|창녀|보지|자지)/,
    // Japanese
    /(くそったれ|クソ|死ね|ぶち殺|ちんこ|まんこ|やりまん|あほ|きちがい)/,
    // Chinese
    /(操你妈|草泥马|傻逼|煞笔|妈逼|去死|狗娘养|王八蛋|滚蛋)/,
    // Greek
    /(μαλακα|μαλάκα|γαμω|γαμώ|πουτανα|πουτάνα|αρχιδι)/i,
    // Hindi / Urdu (Devanagari & Perso-Arabic)
    /(मादरचोद|बहनचोद|भोसड़ी|चूतिया|हरामी|रंडी|گشتی|حرامی)/i,
];
// Multi-word phrases checked on collapsed whitespace normalized text
const PHRASE_PATTERNS = [
    /\b(amini|amina)\s*(koy|skim|skm|sik|sok)\b/i,
    /\b(anani|ananin|bacini|ebeni)\s*(sik|skm|avrad|koy)\b/i,
    /\b(orospu|oruspu|kahpe)\s*(cocugu|evladi|dolu)\b/i,
    /\bsiktir\s*git\b/i,
    /\b(kill\s*yourself|go\s*die)\b/i,
    /\bson\s*of\s*a\s*bitch\b/i,
    /\bfils\s*de\s*pute\b/i,
    /\bhijo\s*de\s*puta\b/i,
    /\bfilho\s*da\s*puta\b/i,
    /\bnike\s*ta\s*mere\b/i,
    /\bta\s*gueule\b/i,
];
function normalizeForModeration(input) {
    const nfd = input.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    let out = '';
    for (const rawChar of nfd.toLowerCase()) {
        const mapped = HOMOGLYPH_MAP[rawChar] ?? rawChar;
        out += LEET_MAP[mapped] ?? mapped;
    }
    return out;
}
function collapseRepeats(word) {
    return word.replace(/(.)\1{2,}/g, '$1$1').replace(/(.)\1+/g, (m, ch) => {
        // keep double letters for valid words if needed, collapse >=2 to 1 in secondary pass
        return m.length >= 2 ? ch : m;
    });
}
function collapseSingle(word) {
    return word.replace(/(.)\1+/g, '$1');
}
export function checkProfanity(rawText) {
    const text = typeof rawText === 'string' ? rawText.trim() : '';
    if (!text)
        return { hasProfanity: false };
    // 1. Check non-Latin script profanity directly
    for (const rx of NON_LATIN_PROFANITY_PATTERNS) {
        if (rx.test(text)) {
            return {
                hasProfanity: true,
                reason: 'Mesajınızda küfür, hakaret veya uygunsuz ifade tespit edildiği için gönderim engellendi.',
            };
        }
    }
    // 2. Normalized text
    const normalized = normalizeForModeration(text);
    const spaced = normalized.replace(/[^a-z0-9]+/g, ' ').trim();
    // 3. Multi-word phrase check
    for (const rx of PHRASE_PATTERNS) {
        if (rx.test(spaced)) {
            return {
                hasProfanity: true,
                reason: 'Mesajınızda küfür, hakaret veya uygunsuz ifade tespit edildiği için gönderim engellendi.',
            };
        }
    }
    // 4. Token-by-token check (handles normal words + repeated letters)
    const tokens = spaced.split(/\s+/).filter(Boolean);
    for (const token of tokens) {
        if (SAFE_SCHOOL_WORDS.has(token))
            continue;
        const single = collapseSingle(token);
        const doubleC = collapseRepeats(token);
        if (SAFE_SCHOOL_WORDS.has(single))
            continue;
        if (EXACT_BAD_WORDS.has(token) || EXACT_BAD_WORDS.has(single) || EXACT_BAD_WORDS.has(doubleC)) {
            return {
                hasProfanity: true,
                reason: 'Mesajınızda küfür, hakaret veya uygunsuz ifade tespit edildiği için gönderim engellendi.',
            };
        }
        for (const stem of SEVERE_STEMS) {
            if (token.includes(stem) || single.includes(stem)) {
                return {
                    hasProfanity: true,
                    reason: 'Mesajınızda küfür, hakaret veya uygunsuz ifade tespit edildiği için gönderim engellendi.',
                };
            }
        }
    }
    // 5. Anti-evasion check for obfuscated spaced/punctuated single characters (e.g., "s.i.k.t.i.r", "f u c k", "a m k")
    // Check sliding runs of separated short tokens (len <= 2) merged together
    const wordsWithPunct = normalized.split(/\s+/).filter(Boolean);
    for (const rawChunk of wordsWithPunct) {
        // e.g. "s.i.k.t.i.r" or "f*u*c*k"
        const stripped = rawChunk.replace(/[^a-z]/g, '');
        if (stripped.length >= 3 && !SAFE_SCHOOL_WORDS.has(stripped)) {
            const sCollapsed = collapseSingle(stripped);
            if (EXACT_BAD_WORDS.has(stripped) || EXACT_BAD_WORDS.has(sCollapsed)) {
                return {
                    hasProfanity: true,
                    reason: 'Gizlenmiş veya noktalama ile ayrılmış küfür/hakaret tespit edildi.',
                };
            }
            for (const stem of SEVERE_STEMS) {
                if (stripped.includes(stem) || sCollapsed.includes(stem)) {
                    return {
                        hasProfanity: true,
                        reason: 'Gizlenmiş veya noktalama ile ayrılmış küfür/hakaret tespit edildi.',
                    };
                }
            }
        }
    }
    // Merge consecutive 1-2 character fragments like "f u c k" or "a m k"
    let shortBuffer = '';
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.length <= 2) {
            shortBuffer += t;
        }
        else {
            if (shortBuffer.length >= 3) {
                const sc = collapseSingle(shortBuffer);
                if (EXACT_BAD_WORDS.has(shortBuffer) || EXACT_BAD_WORDS.has(sc) || SEVERE_STEMS.some((s) => shortBuffer.includes(s) || sc.includes(s))) {
                    return {
                        hasProfanity: true,
                        reason: 'Boşluklarla gizlenmiş küfür veya hakaret tespit edildi.',
                    };
                }
            }
            shortBuffer = '';
        }
    }
    if (shortBuffer.length >= 3) {
        const sc = collapseSingle(shortBuffer);
        if (EXACT_BAD_WORDS.has(shortBuffer) || EXACT_BAD_WORDS.has(sc) || SEVERE_STEMS.some((s) => shortBuffer.includes(s) || sc.includes(s))) {
            return {
                hasProfanity: true,
                reason: 'Boşluklarla gizlenmiş küfür veya hakaret tespit edildi.',
            };
        }
    }
    return { hasProfanity: false };
}
