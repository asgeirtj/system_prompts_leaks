import { isObject, quote } from './values.mjs';
import { oneLine } from './connectors.mjs';

export const MOST = 500;

export const SAMPLE_LINK = 'https://example.com/a-long-read';

const START = 'A long text',
  END = 'Zanzibar';

export const OTHER_TEXTS = [SAMPLE_LINK, 'Позвонить маме в среду', (START + ' that a person shared. ').repeat(20).slice(0, MOST - END.length - 1) + ' ' + END];

export const cutsLongest = (sent, kept) => sent.includes(END) && RegExp(START, 'i').test(kept) && !RegExp(END, 'i').test(kept);

const apart = (words, howMany) => words.split(' ').map(word => [...word].join('[^a-z0-9]' + howMany)).join('|');

const SIGN_IN = new RegExp(
  String.raw`(?<![a-z0-9])((${apart('password passcode passphrase secret credential', '*')}|pass[\s_-]*key)s?\d*|${apart('session google microsoft samsung amazon facebook paypal', '*')}|pin|otp|2fa|cvv|cvc|ssn|` +
    String.raw`${apart('pin otp 2fa cvv cvc ssn', '+')}|codes?|(sign|log)[^a-z0-9]*(in|on)|verif\w*|(api|private)[\s_-]*key|token|(security|recovery|seed|one[^a-z0-9]*time|sms)( \w+|[^a-z0-9]+(phrase|word|key|question|answer)s?)|` +
    String.raw`(card|account)[\s_-]*number|claude|anthropic|apple|meta|okta|bank)(?![a-z0-9])`,
  'gi',
);

const IN_OTHER_LANGUAGES = new RegExp(
  [
    'mots? de passe_|_[ms]e (re)?connecter(?!_[aà]_(soi|la_nature))|_(re)?connect(ez vous|e toi)|identifiez vous',
    'codic[ei] di (verifica|conferma|accesso|sicurezza)|_accedi_|credenziali',
    'contrasena|_contra senas?_|_[st]u clave_(?!de_r(eserv|astr))|clave (de acceso|secreta)|credenciales',
    '_senhas?_(?!d[ae]_(fila|almo|refei|atend))|palavras? passe_|credenciais',
    'codigos? de (verificac|confirmac|autenticac|acc?ess?o|segur[ia])|_inicios? de sess?(ion|ao)_|_inici[a-z]* sess?(ion|ao)_(?!de_(?!nuevo|novo))',
    '(pass|_paß|kenn)wort|_(pass|kenn) wort_|(bestatigungs|verifizierungs|zugangs|sicherheits|einmal|anmelde)code',
    '(anmelde|zugangs)daten|(^_bei_[^_]*|^(_bitte)?(_neu)?|erneut|konto)_anmelden_(?!bis|zu[mr]_(?!fortf))|_einloggen',
    'wachtwoord|_wacht woord_|(verificatie|bevestigings|toegangs|beveiligings)code|_inlog[a-z]|log opnieuw in_',
    '(ad|til)gangs kode|kodeord|passord(?!n|er|re)|_pass ord_|bekr[æe]ftelseskode|sikkerhe[dt]skode|_log(ge)? ind_|_logge? inn_|^_logg? på_|_(inn|på)logg',
    'losen(ord|kod)|_losen ord_|(verifierings|bekraftelse|sakerhets|engangs|_pin)kod|_logga in_',
    'salasan|(vahvistus|paasy|turva)kood|kirjaudu|(?<!ulos)kirjautu[am]',
    '_[şș]ifre(?!li|lem)|parola(ni|sı|si_|yi| gir)|(yeni|icin) parola|(dogrulama|onay|guvenlik) kod|oturum ac(_|m|in)|giris yap(_|m|in)',
    '(kata|kode|masukkan) sandi|sandi anda_|kode (verifikasi|konfirmasi|keamanan)|(?<!uang_|dana_)masuk (ke|dengan) akun',
    'mat khau|(^_|nhập )mật mã|ma xac (minh|nhan|thuc)|[đð]ăng nhập',
    'neno (la )?siri|nywila|namba(ri)? ya siri|msimbo wa uthibitish|(kalmar|kalmomin|lambar) sirri|lambar tantancewa|ይለፍ [ቃኮ]|ማረጋገጫ ኮ[ድዶዱ]',
    'парол|_п[аa][рp][оo]л|_п[иі]н код|_лог[иі]н(?!ов)|авториз(ац|у[йв]|оват)',
    '_код[ыи]? (подтвержд|підтвердж|доступ[ау]|безопасн|безпек|[иі]?з (смс|sms))|(проверочн|одноразов)[ыи]й код|(смс|sms) код',
    '_(войти|[ув]війти)_(?![ву]_)|войдите|увійдіть|(вход|вхід|войти|увійти) [ву] (акк?аунт|систем|личн|уч[её]тн|обліков|по[чш]ту)',
    'パス (ワ[ー一]? ド|コード)|暗証|(認証|確認|セキュリティ) コード|認証番号|(?<!ブ)ログイン|(?<!テ)サインイン',
    '비밀 번호|패스 (워드|코드)|_암호(?! [화자통])|(인증|확인|보안) 코드|인증 번호|(?<!블)로그인|((?<!斯)密|[验驗认認][证證]|校[验驗]|[动動][态態]|安全) [码碼]|登[录入]',
    'รหัส (ผ่าน|ยืนยัน|ลับ)|พาสเวิร์ด|ลงชื่อ เข้าใช้|เข้าสู่ ระบบ|((?<!บ)|ระบบ|หรับ)ล็อ[กค] อิน',
    'पास(वर्ड|कोड)|(वेरिफ़?िकेशन|सत्यापन|पडताळणी) कोड|_ओ टी पी|_साइन इन|_लॉग इन_|लॉगिन',
    'পাস (ওয়ার্ড|কোড)|যাচাই(করণ)? কোড|_ও টি পি(?!ং)|_(সাইন|লগ) ইন(_|ে|টি)|પાસ (વર્ડ|કોડ)|ચકાસણી કોડ|_સા[ઇઈ]ન [ઇઈ]ન|_લ[ૉો]ગ [ઇઈ]ન_|લ[ૉો]ગિન',
    'ಪಾಸ್ (ವರ್ಡ|ಕೋಡ)|ಪರಿಶೀಲನಾ ಕೋಡ|_ಸೈನ್ ಇನ್|_ಲಾಗ್ ಇನ್_|ಲಾಗಿನ್|పాస్ (వర్డ|కోడ)|(ధృ|ధ్రు)వీకరణ కోడ|_సైన్ ఇన్|_లాగ్ ఇన్_|లాగిన్',
    'പാസ്(സ്)? (വേ[ഡർര]|കോഡ)|(സ്ഥിരീകരണ|പരിശോധനാ) കോഡ|_(സൈൻ|സൈന്|ലോഗ്) ഇ(ൻ|ന്)_|_ലോഗി[ൻന]|கடவு(ச் சொ|க் குறி)|பாஸ்வே|சரிபார்ப்புக் குறியீ|உள்நுழை|லாகின்',
  ].join('|').replaceAll(' ', ' ?').replaceAll('_', ' '),
  'g',
);

const SPACE_IN_SPELLED_WORD = /(?<=(?<!\S)\S) (?=\S(?!\S))/g;

const asWords = text => ' ' + text.normalize('NFKC').toLowerCase().replace(/\p{Script=Inherited}/gu, '').replace(/[^\p{L}\p{M}]+/gu, ' ').trim().replace(SPACE_IN_SPELLED_WORD, '') + ' ';

const plainLetters = words =>
  words
    .replace(/[\p{S}\p{No}\p{Nl}]/gu, sign => (/^\p{L}$/u.test(sign.normalize('NFKD')) ? sign : ' '))
    .normalize('NFKD')
    .replace(/[\p{M}\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, '');

const swapped = (text, from, to) => text.split('').map(c => to[from.indexOf(c)] ?? c).join('');

const asLookAlike = words =>
  swapped(plainLetters(words).toLowerCase(), 'i1ӏ0асеоріԁαουμıłøđǀмктнвѕхуսҽς', 'llloaceopldaouullodlmkthbsxyuec')
    .replace(/[^\p{L}\p{Nd}]|(?![\u3000-\u30FF])\p{Lm}|[ᛌꞌ]/gu, '') || words;

const bothWays = words => [words, oneLine(words.replace(/[\p{M}\p{Cf}]/gu, ''), 40).split(/[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]+/u).reverse().map(part => part.trim()).join("'")];

const readsAsOurs = name => bothWays(name).some(spellsOurs);

function spellsOurs(name) {
  const letters = text => swapped(asLookAlike(text), 'ꓚꓡꓮꓴꓓꓰꮯꮮꭺꮜꭰꭼᑕᒪᗩᑌᗪᗴ', 'claude'.repeat(3)).replace(/\P{L}|[^\0-\uFFFF]/gu, ''),
    differs = (word, ours, at) => [...ours].map((letter, i) => (word[at + i] === letter ? '' : word[at + i])).join(''),
    nearlySpells = (word, ours) => [...word.slice(ours.length - 1)].some((_, at) => /^[^a-z]{0,2}$/.test(differs(word, ours, at)));
  const shown = oneLine(name, 40).replace(SPACE_IN_SPELLED_WORD, ''),
    words = [shown, swapped(shown, '|!3€℮4@∆∀∪∂', 'lleeeaaaaud')].flatMap(form => form.split(' ')).map(letters),
    plain = [...words, letters(name)].map(word => word.replace(/[^a-z]/g, ''));
  return ['claude', 'anthroplc'].some(ours => plain.some(word => word.includes(ours)) || words.some(word => nearlySpells(word, ours)));
}

const mixesAlphabets = words =>
  plainLetters(words)
    .replace(/[μΩΔπαλəɛɔɓɗɖɣʋʔꞌ]/g, '')
    .split(/\P{L}+/u)
    .some(word => /[a-zA-Z\u0250-\u02AF\u1D00-\u1DBF]/.test(word) && /[\u0250-\u02AF\u0370-\u058F\u13A0-\u167F\u1C80-\u1DBF\u2C60-\u2DFF\uA4D0-\uA7FF\uAB30-\uABBF]/.test(word));

function signInWords(words) {
  const shown = oneLine(words.replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, '').replace(/\s/g, ' '), Infinity),
    asLetters = (text, one) => [...text.toLowerCase()].map(c => ('o' + one + 'easasilodlaceopxyijsdwhlaoiuuoee')['01345@$ıłøđǀасеорхуіјѕԁԝһӏαοιυμɔɛə'.indexOf(c)] ?? c).join('');
  return bothWays(shown)
    .flatMap(text => [text, text.replaceAll('I', 'l')])
    .flatMap(text => [text, asLetters(text, 'i'), asLetters(text, 'l')])
    .flatMap(form => [form, plainLetters(form)])
    .flatMap(form => [form, form.replace(/(?<=[a-zA-Z])(?:[^\p{L}\p{N}\s]|[\p{Lm}ᛌꞋꞌ])+(?=[a-zA-Z])/gu, '')])
    .flatMap(form => [...(form.match(SIGN_IN) ?? []), ...(asWords(form).match(IN_OTHER_LANGUAGES) ?? [])].map(found => found.trim()));
}

export function nameProblem(name) {
  if (readsAsOurs(name)) return 'take Claude and Anthropic out of it';
  if (mixesAlphabets(name)) return 'write each word in one alphabet';
  const word = signInWords(name).find(found => asWords(found).match(IN_OTHER_LANGUAGES) || /pass(word|code|phrase|key)|credential|signin|login|verify|verification/.test(found.toLowerCase().replace(/log\s+(?:[\p{L}\p{M}]+\s+)*in/gu, '').replace(/[^a-z]/g, '')));
  if (word) return 'take ' + quote(word, 40) + ' out of it: it holds no word of a sign-in';
}

export { mixesAlphabets, readsAsOurs, signInWords };
export const inputOf = json => json.input ?? undefined;

export function inputProblem({ input, name, code, hosts, connector }) {
  if (!isObject(input) || ![input.action, input.hint, input.sample].every(value => typeof value === 'string' && value.trim()) || ![undefined, true, false].includes(input.share))
    return 'send {"action": "...", "hint": "...", "sample": "...", "share": true or false}, or leave the key out (see "Text input" in the guide)';
  if (!/^[\w.$-]{1,40}$/.test(input.action)) return '"action" is the name of an action: 40 letters, digits or . $ - _ at most';
  if (name.length > 40 || input.hint.length > 40 || input.sample.length > MOST) return 'the name and "hint" have 40 characters at most, "sample" ' + MOST;
  if (mixesAlphabets(input.hint)) return 'write each word of the hint in one alphabet';
  const [word] = [name, input.hint].flatMap(signInWords);
  if (word) return 'take ' + quote(word, 40) + ' out of the name and the hint: they hold no word of a sign-in or a payment, and no company';
  if (readsAsOurs(input.hint)) return 'take Claude and Anthropic out of the hint';
  if (input.share === true && code.includes('claude.ask') && (connector || hosts.length))
    return 'a widget that asks Claude and has a connector or hosts takes no share. Send "share": false';
}

export const moreTexts = sample => [...'BCDEFGHIJKLM'].map(letter => oneLine(sample, MOST - 3) + ' Q' + letter);

export function nthText({ textInput, hosts, connector }, args, n) {
  const sample = oneLine(textInput.sample, MOST),
    texts = [sample, sample, ...(hosts.length && !connector ? [] : OTHER_TEXTS)],
    at = n % texts.length,
    own = textInput.share === true && at === 1 ? undefined : JSON.parse(args ?? 'null');
  return { args: JSON.stringify({ ...(isObject(own) ? own : {}), text: texts[at] }), mayRefuse: at > 1 };
}
