import { quote } from './values.mjs';

function factTwice(loose, texts) {
  const amounts = s => (String(s).match(/[$€£¥]?\d[\d,.]*\d%?|\d%/g) ?? []).filter(n => /[$€£¥%,.]/.test(n));
  const amountsIn = new Map(texts.map(t => [t, new Set(amounts(t.text))]));
  for (const a of loose) {
    const isWords = a.text.length > 5 && /\p{L}{4}/u.test(a.text),
      mine = [...amountsIn.get(a)];
    const twin = texts.find(
      b =>
        b.size !== a.size &&
        !/^(of|\/)/i.test(a.text) &&
        !/^(of|\/)/i.test(b.text) &&
        ((isWords && b.text.toLowerCase() === a.text.toLowerCase()) ||
          (!b.inRow && mine.some(n => amountsIn.get(b).has(n)))),
    );
    if (twin && Math.abs(twin.frame[1] - a.frame[1]) > 2)
      return { id: 'S2', text: quote(a.text, 24) + ' and ' + quote(twin.text, 24) + ' say the same fact. Each fact once: cut one' };
  }
}

function headWordInRows(loose, rows) {
  const words = texts => new Set(texts.flatMap(t => t.text.toLowerCase().match(/(?<![\d\p{L}]\s?\d\s|^\d\s|\p{L})\p{L}{5,}/gu) ?? [])),
    inRows = rows.map(words),
    again = [...words(loose)].find(word => inRows.every(row => row.has(word)));
  if (again)
    return {
      id: 'S2 rows',
      text: quote(again) + ' stands in the head and again in each row. Cut it from the rows, or mark only the rows that differ',
    };
}

export { factTwice, headWordInRows };
