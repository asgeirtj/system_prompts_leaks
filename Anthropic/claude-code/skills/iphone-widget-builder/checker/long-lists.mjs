import { isObject } from "./values.mjs";
import { MAX_ROWS } from "./kinds.mjs";
const COPIES = MAX_ROWS + 1;
const LIMIT = /limit$|^(n|first|last|count|cnt|take|rows|results|\$?top|num|size|max|page[-_[]?size\]?|max_?(results|items|records)|(hits_?)?per[-_]?page)$/i, FIELDS = /field|column|propert|select|include|expand|current|hourly|daily|label|type|stat(e|us)/i, ID = /^(id|key|uid|gid|ts|identifier|number|url|link|permalink)$|_id$|[a-z](Id|UID|Link|Url)$/;
export function askedFor(pairs, asked = { most: 1 / 0, named: new Set }) {
  for (const [key, value] of pairs) {
    const rows = key === "range" && /(?:^|!)[A-Z]{0,3}(\d+):[A-Z]{0,3}(\d+)$/i.exec(String(value));
    if (rows)
      asked.most = Math.min(asked.most, rows[2] - rows[1] + 1);
    else if (LIMIT.test(key) && Number(value) > 0)
      asked.most = Math.min(asked.most, Number(value));
    else if (isObject(value))
      askedFor(Object.entries(value), asked);
    else if (!FIELDS.test(key) && String(value).includes(","))
      asked.named.add(Array.isArray(value) ? value.length : String(value).split(",").length);
  }
  return asked;
}
const idsOf = (rows) => Object.keys(rows.find(isObject) ?? {}).filter((key) => ID.test(key) && new Set(rows.map((row) => row?.[key])).size === rows.length);
export function repeated(rows, n) {
  const all = Array.from({ length: n }, (_, i) => structuredClone(rows[i % rows.length]));
  for (const key of idsOf(rows)) {
    const taken = new Set(rows.map((row) => String(row?.[key])));
    for (const row of all.slice(rows.length)) {
      const type = typeof row?.[key];
      if (type !== "number" && type !== "string" || row[key] === "")
        continue;
      let id = String(row[key]);
      for (let mark = 1;taken.has(id); mark++)
        id = String(row[key]).slice(0, -String(mark).length) + mark;
      taken.add(id);
      row[key] = type === "number" ? Number(id) : id;
    }
  }
  return all;
}

export class LongLists {
  ends = new Map;
  constructor(most) {
    this.most = most;
  }
  of(value, asked, room, depth = 0) {
    const long = (rows, head, copy = (row) => row) => {
      const count = rows.length - head, more = Math.min(asked.most, this.most, rows.length * Math.min(COPIES, room)) - rows.length;
      return count > 0 && more > 0 ? [...rows, ...Array.from({ length: more }, (_, i) => copy(rows[head + i % count], Math.floor(i / count)))] : rows;
    };
    if (typeof value === "string") {
      if (/^\s*[[{]/.test(value))
        try {
          return JSON.stringify(this.of(JSON.parse(value), asked, room, depth));
        } catch {}
      const end = ["</item>", "</entry>"].find((tag) => value.split(tag).length > 2);
      if (end) {
        const parts = value.split(end);
        return [...long(parts.slice(0, -1), 1), parts.at(-1)].join(end);
      }
      const lines = value.trimEnd().split(`
`), last = lines.slice(-3), commas = new Set([lines[0], ...last].map((line) => line.split(",").length));
      const isTable = ["|", "\t"].some((mark) => last.every((line) => line.includes(mark))) || commas.size === 1 && [...commas][0] > 2;
      return lines.length > 3 && isTable ? long(lines, lines.length - 3).join(`
`) : value;
    }
    if (isObject(value))
      return depth < 4 ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, this.of(inner, asked, room, depth + 1)])) : value;
    if (!Array.isArray(value) || !value.some((item) => item !== null && typeof item === "object") || asked.named.has(value.length))
      return value;
    if (Array.isArray(value[0]))
      return long(value, 1);
    const ids = idsOf(value);
    return long(value, 0, (row, round) => this.copy(row, ids, String(900 + round)));
  }
  copy(row, ids, mark) {
    if (!isObject(row))
      return row;
    const copy = { ...row };
    for (const key of ids) {
      const id = row[key], isNumber = Number.isInteger(id) && Math.abs(id) < 1000000000000, end = (isNumber || typeof id === "string") && /[\w-]+$/.exec(String(id).slice(-64))?.[0];
      if (!end)
        continue;
      copy[key] = isNumber ? Number(id + mark) : id + mark;
      this.ends.set(end + mark, end);
    }
    return copy;
  }
  asOnFile(text) {
    return text.replace(/[\w-]+/g, (word) => this.ends.get(word) ?? word);
  }
}
