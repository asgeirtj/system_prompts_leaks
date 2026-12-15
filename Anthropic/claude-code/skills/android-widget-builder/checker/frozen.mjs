import vm from 'node:vm';

export function freezeBuiltIns() {
  const names = vm.runInNewContext('Object.getOwnPropertyNames(globalThis)').filter(name => name !== 'globalThis' && name !== 'console'),
    segments = new Intl.Segmenter().segment(''),
    iterators = [[], '', new Map(), new Set(), segments].map(one => one[Symbol.iterator]()),
    made = [...iterators, [].values().map?.(String), globalThis.Iterator?.from({ next() {} }), ''.matchAll(''), segments, callSite()],
    open = [...names.map(name => globalThis[name]), ...made, function* () {}, async function () {}, async function* () {}],
    seen = new Set();
  while (open.length) {
    const one = open.pop();
    if (Object(one) !== one || seen.has(one)) continue;
    seen.add(one);
    const isBase = one === Object.prototype || one === Function.prototype || one === Error.prototype || one instanceof Error;
    for (const key of Reflect.ownKeys(one)) {
      const { value, writable } = Object.getOwnPropertyDescriptor(one, key);
      if (isBase && writable) keepAssignable(one, key, value);
      const { get, set } = Object.getOwnPropertyDescriptor(one, key);
      open.push(value, get, set);
    }
    open.push(Object.getPrototypeOf(Object.freeze(one)));
  }
}

function callSite() {
  const old = Error.prepareStackTrace;
  Error.prepareStackTrace = (_, sites) => sites[0];
  const site = new Error().stack;
  Error.prepareStackTrace = old;
  return site;
}

function keepAssignable(base, key, value) {
  Object.defineProperty(base, key, {
    get: () => value,
    set(own) {
      Object.defineProperty(this, key, { value: own, writable: true, enumerable: true, configurable: true });
    },
  });
}
