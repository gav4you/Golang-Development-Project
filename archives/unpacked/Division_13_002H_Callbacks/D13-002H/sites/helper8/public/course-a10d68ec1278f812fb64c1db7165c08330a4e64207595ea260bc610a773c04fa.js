// @goesm/runtime/complex.ts
var Complex = class {
  constructor(re, im) {
    this.re = re;
    this.im = im;
  }
};
var complexZero = /* @__PURE__ */ new Complex(0, 0);

// @goesm/runtime/types.ts
var Kind = {
  Invalid: 0,
  Bool: 1,
  Int: 2,
  Int8: 3,
  Int16: 4,
  Int32: 5,
  Int64: 6,
  Uint: 7,
  Uint8: 8,
  Uint16: 9,
  Uint32: 10,
  Uint64: 11,
  Uintptr: 12,
  Float32: 13,
  Float64: 14,
  Complex64: 15,
  Complex128: 16,
  Array: 17,
  Chan: 18,
  Func: 19,
  Interface: 20,
  Map: 21,
  Pointer: 22,
  Slice: 23,
  String: 24,
  Struct: 25,
  UnsafePointer: 26
};
var BoxMode = {
  Holder: 0,
  // an object holding t and the value v
  Flat: 1,
  // a struct object of a subclass of t's class, its own interface value
  Self: 2
  // t is a pointer to a struct: the struct object is its interface value
};
var nextID = 1;
var noMethods = Object.freeze({});
var Type = class {
  id = nextID++;
  kind = 0;
  str = "";
  // Go spelling, e.g. "main.User", "[]int"
  name = "";
  // for named types
  pkgPath = "";
  // for named types
  typeArgs = [];
  nOuter = 0;
  // leading typeArgs of the function declaring a local type
  elem = null;
  key = null;
  len = 0;
  dir = 0;
  // chan: 1 send, 2 recv, 3 both
  fields = [];
  imethods = [];
  params = [];
  results = [];
  variadic = false;
  // Method set of this type (for named T: value receiver methods; for *T: all).
  methods = /* @__PURE__ */ new Map();
  ptr = null;
  // *T, once ptrTo made it
  zeroSized = 0;
  // for a struct: 0 not known yet, 1 no, 2 zero-sized (see zeroSized)
  // The same methods' functions by key, for calls through interfaces: a
  // property access is cached at each call site (see icall in the lowering).
  // The functions live on a prototype of the type's own (see addMethods).
  mt = noMethods;
  // Constructs the zero value.
  zero = () => null;
  // JS class for struct types (named or not).
  ctor = null;
  // The class of the interface values holding this type, when the lowering
  // emitted one, and its kind (setBox).
  B = null;
  boxMode = BoxMode.Holder;
  // For BoxMode.Self, the class of the interface values holding a pointer
  // that is not an object of B (holderOf).
  H = null;
  named = false;
  underlying = this;
  toString() {
    return this.str;
  }
};
function basic(kind, str, zero) {
  const t = new Type();
  t.kind = kind;
  t.str = str;
  t.zero = zero;
  return t;
}
var zeroNum = () => 0;
var zeroByte = () => 0;
var zeroBig = () => 0n;
var tBool = /* @__PURE__ */ basic(1, "bool", () => false);
var tInt = /* @__PURE__ */ basic(2, "int", zeroNum);
var tInt64 = /* @__PURE__ */ basic(6, "int64", zeroBig);
var tUint = /* @__PURE__ */ basic(7, "uint", zeroNum);
var tUint8 = /* @__PURE__ */ basic(8, "uint8", zeroByte);
var tUint64 = /* @__PURE__ */ basic(11, "uint64", zeroBig);
var tUintptr = /* @__PURE__ */ basic(12, "uintptr", zeroNum);
var tFloat64 = /* @__PURE__ */ basic(14, "float64", zeroNum);
var tComplex128 = /* @__PURE__ */ basic(16, "complex128", () => complexZero);
var tString = /* @__PURE__ */ basic(24, "string", () => "");
var tUnsafePointer = /* @__PURE__ */ basic(26, "unsafe.Pointer", () => null);
var memo = /* @__PURE__ */ new Map();
function memoized(key, make) {
  let t = memo.get(key);
  if (!t) {
    t = make();
    memo.set(key, t);
  }
  return t;
}
function sliceOf(elem) {
  return memoized(`[]${elem.id}`, () => {
    const t = new Type();
    t.kind = Kind.Slice;
    t.elem = elem;
    t.str = `[]${elem.str}`;
    return t;
  });
}
function arrayOf(elem, len2) {
  return memoized(`[${len2}]${elem.id}`, () => {
    const t = new Type();
    t.kind = Kind.Array;
    t.elem = elem;
    t.len = len2;
    t.str = `[${len2}]${elem.str}`;
    let tmpl;
    t.zero = () => {
      if (tmpl !== void 0) return tmpl.slice();
      const a = new Array(len2);
      if (len2 === 0) return a;
      const z = elem.zero();
      if (typeof z !== "object" || z === null) {
        if (z === void 0) return a.fill(z);
        tmpl = [];
        for (let i = 0; i < len2; i++) tmpl.push(z);
        return tmpl.slice();
      }
      a[0] = z;
      for (let i = 1; i < len2; i++) a[i] = elem.zero();
      return a;
    };
    return t;
  });
}
function ptrTo(elem) {
  if (elem.ptr !== null) return elem.ptr;
  return elem.ptr = memoized(`*${elem.id}`, () => {
    const t = new Type();
    t.kind = Kind.Pointer;
    t.elem = elem;
    t.str = `*${elem.str}`;
    return t;
  });
}
function funcOf(params, results, variadic) {
  const key = `func(${params.map((p) => p.id).join(",")}${variadic ? "..." : ""})(${results.map((r) => r.id).join(",")})`;
  return memoized(key, () => {
    const t = new Type();
    t.kind = Kind.Func;
    t.params = params;
    t.results = results;
    t.variadic = variadic;
    const ps = params.map((p, i) => variadic && i === params.length - 1 ? "..." + p.elem.str : p.str);
    const rs = results.length === 0 ? "" : results.length === 1 ? " " + results[0].str : ` (${results.map((r) => r.str).join(", ")})`;
    t.str = `func(${ps.join(", ")})${rs}`;
    return t;
  });
}
function interfaceOf(methods) {
  const sorted = [...methods].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  const key = `interface{${sorted.map((m) => `${m.pkgPath}.${m.name}:${m.type.id}`).join(";")}}`;
  return memoized(key, () => {
    const t = new Type();
    t.kind = Kind.Interface;
    t.imethods = sorted;
    t.str = sorted.length === 0 ? "interface {}" : `interface { ${sorted.map((m) => m.name + m.type.str.slice(4)).join("; ")} }`;
    return t;
  });
}
function structOf(specs, ctor, pkgPath = "") {
  const fields = specs.map((f) => {
    if (!Array.isArray(f)) return f;
    const [name, type, flags = 0, tag = "", prop = name] = f;
    const c = name.charCodeAt(0);
    const exported = c >= 65 && c <= 90 || (flags & 2) !== 0;
    return { name, pkgPath: exported ? "" : pkgPath, type, embedded: (flags & 1) !== 0, tag, prop };
  });
  const key = `struct{${fields.map((f) => `${f.embedded ? "~" : ""}${f.pkgPath}.${f.name}:${f.type.id}:${JSON.stringify(f.tag)}`).join(";")}}`;
  return memoized(key, () => {
    const t = new Type();
    t.kind = Kind.Struct;
    t.fields = fields;
    t.ctor = ctor;
    registerCtor(ctor, t);
    t.str = fields.length === 0 ? "struct {}" : `struct { ${fields.map((f) => (f.embedded ? f.type.str : `${f.name} ${f.type.str}`) + (f.tag === "" ? "" : " " + quoteTag(f.tag))).join("; ")} }`;
    t.zero = structZero(t);
    return t;
  });
}
function quoteTag(tag) {
  let q = '"';
  for (let i = 0; i < tag.length; i++) {
    const c = tag.charCodeAt(i);
    if (c === 34 || c === 92) q += "\\" + tag[i];
    else if (c >= 32 && c !== 127) q += tag[i];
    else {
      const k = "\x07\b\f\n\r	\v".indexOf(tag[i]);
      q += k >= 0 ? "\\" + "abfnrtv"[k] : "\\x" + c.toString(16).padStart(2, "0");
    }
  }
  return q + '"';
}
var ctorTypes = /* @__PURE__ */ new WeakMap();
var classTypes = /* @__PURE__ */ new WeakMap();
function registerCtor(ctor, t) {
  if (ctor === null || ctor === void 0) return;
  const old = ctorTypes.get(ctor);
  if (old === void 0) ctorTypes.set(ctor, t);
  else if (old !== null && old !== t && !sameFields(old, t)) ctorTypes.set(ctor, null);
}
function sameFields(a, b) {
  return a.fields.length === b.fields.length && a.fields.every((f, i) => f.type === b.fields[i].type);
}
function structZero(t) {
  let z = null;
  return () => {
    z ??= zeroStruct(t);
    return z.$clone === void 0 ? zeroStruct(t) : z.$clone(t);
  };
}
function zeroStruct(t) {
  const fs = t.fields, a = new Array(fs.length);
  for (let i = 0; i < fs.length; i++) a[i] = fs[i].type.zero();
  return new t.ctor(...a);
}
function named(pkgPath, name, typeArgs = [], pkgName, nOuter = 0, gen = 0) {
  const t = new Type();
  t.named = true;
  t.pkgPath = pkgPath;
  t.name = name;
  t.typeArgs = typeArgs;
  t.nOuter = nOuter;
  const short = pkgPath === "" ? "" : (pkgName ?? pkgPath.slice(pkgPath.lastIndexOf("/") + 1)) + ".";
  t.str = short + typeArgsName(t) + (gen && typeArgs.length ? "Â·" + gen : "");
  return t;
}
var pendingTypes = [];
function defined(pkgPath, name, init, pkgName) {
  pendingTypes.push(init);
  return named(pkgPath, name, [], pkgName);
}
function flushTypes() {
  for (let i = 0; i < pendingTypes.length; i++) pendingTypes[i]();
  pendingTypes.length = 0;
}
function topString(t) {
  return t.named ? t.str.replace(/\xc2\xb7\d+$/, "") : t.str;
}
function typeArgsName(t) {
  const a = t.typeArgs;
  if (!a.length) return t.name;
  const outer = a.slice(0, t.nOuter).map((x) => x.str).join(",");
  const own = a.slice(t.nOuter).map((x) => x.str).join(",");
  return `${t.name}[${t.nOuter === 0 ? own : own === "" ? outer : outer + ";" + own}]`;
}
function setUnderlying(t, u, ctor) {
  t.kind = u.kind;
  t.elem = u.elem;
  t.key = u.key;
  t.len = u.len;
  t.dir = u.dir;
  t.fields = u.fields;
  t.imethods = u.imethods;
  t.params = u.params;
  t.results = u.results;
  t.variadic = u.variadic;
  t.underlying = u.underlying;
  if (u.kind === Kind.Struct) {
    t.ctor = ctor ?? u.ctor;
    registerCtor(t.ctor, t);
    if (t.ctor !== null && t.ctor !== void 0) {
      const old = classTypes.get(t.ctor);
      classTypes.set(t.ctor, old === void 0 || old === t ? t : null);
    }
    t.zero = structZero(t);
  } else {
    t.zero = u.zero;
  }
}
function addMethods(t, methods) {
  if (t.mt === noMethods) t.mt = /* @__PURE__ */ Object.create({});
  for (const k of Object.keys(methods)) {
    const [fn, type] = methods[k];
    t.methods.set(k, { fn, type });
    Object.getPrototypeOf(t.mt)[k] = fn;
    if (t.B !== null) t.B.prototype["$" + k] = t.boxMode === BoxMode.Holder ? unwrapping(fn) : fn;
    if (t.H !== null) t.H.prototype["$" + k] = unwrapping(fn);
    addFallback(k);
  }
}
var ifaceProto = null;
var pendingKeys = [];
function addFallback(k) {
  if (ifaceProto === null) pendingKeys.push(k);
  else if (!Object.hasOwn(ifaceProto, "$" + k)) ifaceProto["$" + k] = fallback(k);
}
function fallback(k) {
  return function(_x, a, b, c, d) {
    const f = this.t.mt[k];
    switch (arguments.length) {
      case 1:
        return f(this.v);
      case 2:
        return f(this.v, a);
      case 3:
        return f(this.v, a, b);
      case 4:
        return f(this.v, a, b, c);
      case 5:
        return f(this.v, a, b, c, d);
    }
    const args = Array.prototype.slice.call(arguments);
    args[0] = this.v;
    return f.apply(void 0, args);
  };
}
function unwrapping(f) {
  return function(x, a, b, c, d) {
    switch (arguments.length) {
      case 1:
        return f(x.v);
      case 2:
        return f(x.v, a);
      case 3:
        return f(x.v, a, b);
      case 4:
        return f(x.v, a, b, c);
      case 5:
        return f(x.v, a, b, c, d);
    }
    const args = Array.prototype.slice.call(arguments);
    args[0] = x.v;
    return f.apply(void 0, args);
  };
}
function setIfaceProto(p) {
  ifaceProto = p;
  for (const k of pendingKeys) addFallback(k);
  pendingKeys.length = 0;
}
function setBox(t, B, mode) {
  if (mode === BoxMode.Holder) Object.setPrototypeOf(B.prototype, ifaceProto);
  else {
    if (mode === BoxMode.Flat) {
      Object.setPrototypeOf(B.prototype, t.ctor.prototype);
      registerCtor(B, t);
    }
    B.prototype.t = t;
    Object.defineProperty(B.prototype, "v", { get() {
      return this;
    }, configurable: true });
  }
  for (const [k, m] of t.methods) B.prototype["$" + k] = mode === BoxMode.Holder ? unwrapping(m.fn) : m.fn;
  t.B = B;
  t.boxMode = mode;
}
function holderOf(t) {
  if (t.H === null) {
    const H = class {
      constructor(t2, v) {
        this.t = t2;
        this.v = v;
      }
    };
    Object.setPrototypeOf(H.prototype, ifaceProto);
    for (const [k, m] of t.methods) H.prototype["$" + k] = unwrapping(m.fn);
    t.H = H;
  }
  return t.H;
}
function generic(pkgPath, name, init, pkgName, nOuter = 0, gen = 0) {
  const cache = /* @__PURE__ */ new Map();
  const byArg = /* @__PURE__ */ new Map();
  const inst = (targs) => {
    if (targs.length === 1) {
      const t2 = byArg.get(targs[0]);
      if (t2 !== void 0) return t2;
    }
    const key = targs.map((t2) => t2.id).join(",");
    let t = cache.get(key);
    if (!t) {
      t = named(pkgPath, name, targs, pkgName, nOuter, gen);
      cache.set(key, t);
      init(t, ...targs);
    }
    if (targs.length === 1) byArg.set(targs[0], t);
    return t;
  };
  if (init.length !== 2) return (...targs) => inst(targs);
  let lastArg;
  let last;
  return ((t0) => {
    if (t0 === lastArg) return last;
    const t = byArg.get(t0) ?? inst([t0]);
    lastArg = t0;
    last = t;
    return t;
  });
}
function methodKey(name, pkgPath) {
  return pkgPath === "" ? name : `${pkgPath}.${name}`;
}
function implementsIface(t, iface) {
  for (const m of iface.imethods) {
    const impl = t.methods.get(methodKey(m.name, m.pkgPath));
    if (!impl || impl.type !== m.type) return false;
  }
  return true;
}
function isAggregate(t) {
  return t.kind === Kind.Struct || t.kind === Kind.Array;
}
function sizeOf(t) {
  switch (t.kind) {
    case Kind.Bool:
    case Kind.Int8:
    case Kind.Uint8:
      return 1;
    case Kind.Int16:
    case Kind.Uint16:
      return 2;
    case Kind.Int32:
    case Kind.Uint32:
    case Kind.Float32:
      return 4;
    case Kind.String:
    case Kind.Interface:
    case Kind.Complex128:
      return 16;
    case Kind.Slice:
      return 24;
    case Kind.Array:
      return t.len * sizeOf(t.elem);
    case Kind.Struct: {
      let off = 0, max2 = 1;
      for (const f of t.fields) {
        const a = alignOf(f.type);
        max2 = Math.max(max2, a);
        off = Math.ceil(off / a) * a + sizeOf(f.type);
      }
      return Math.ceil(off / max2) * max2;
    }
  }
  return 8;
}
function alignOf(t) {
  switch (t.kind) {
    case Kind.Array:
      return alignOf(t.elem);
    case Kind.Struct:
      return t.fields.reduce((m, f) => Math.max(m, alignOf(f.type)), 1);
    case Kind.String:
    case Kind.Interface:
    case Kind.Slice:
      return 8;
    case Kind.Complex64:
      return 4;
    case Kind.Complex128:
      return 8;
  }
  return Math.min(sizeOf(t), 8);
}

// @goesm/runtime/results.ts
var $R = { r1: null, r2: null, r3: null, r4: null, r5: null, r6: null, r7: null, r8: null };
function untuple(t) {
  const n = t.length;
  $R.r1 = t[1];
  if (n <= 2) return t[0];
  $R.r2 = t[2];
  if (n <= 3) return t[0];
  $R.r3 = t[3];
  if (n <= 4) return t[0];
  $R.r4 = t[4];
  if (n <= 5) return t[0];
  $R.r5 = t[5];
  if (n <= 6) return t[0];
  $R.r6 = t[6];
  if (n <= 7) return t[0];
  $R.r7 = t[7];
  if (n <= 8) return t[0];
  $R.r8 = t[8];
  for (let i = 9; i < n; i++) $R["r" + i] = t[i];
  return t[0];
}
function tuple(r0, n) {
  const t = new Array(n);
  t[0] = r0;
  t[1] = $R.r1;
  for (let i = 2; i < n; i++) t[i] = reg(i);
  return t;
}
function reg(i) {
  switch (i) {
    case 2:
      return $R.r2;
    case 3:
      return $R.r3;
    case 4:
      return $R.r4;
    case 5:
      return $R.r5;
    case 6:
      return $R.r6;
    case 7:
      return $R.r7;
    case 8:
      return $R.r8;
  }
  return $R["r" + i];
}

// @goesm/runtime/ptr.ts
var FieldPtr = class {
  constructor(o, k) {
    this.o = o;
    this.k = k;
  }
  get v() {
    return this.o[this.k];
  }
  set v(x) {
    this.o[this.k] = x;
  }
};
var IndexPtr = class {
  constructor(a, i) {
    this.a = a;
    this.i = i;
  }
  get v() {
    return this.a[this.i];
  }
  set v(x) {
    this.a[this.i] = x;
  }
};
var arrayViews = /* @__PURE__ */ new WeakMap();
function fieldRef(o, k) {
  if (o === null) runtimePanic("invalid memory address or nil pointer dereference");
  return new FieldPtr(o, k);
}
function arrayElemRef(a, i) {
  if (i < 0 || i >= a.length) indexError(i, a.length);
  const v = arrayViews.get(a);
  if (v !== void 0) {
    a = v.a;
    i += v.off;
  }
  return new IndexPtr(a, i);
}
function sliceElemRef(s, i) {
  const n = s === null ? 0 : s.$length;
  if (i < 0 || i >= n) indexError(i, n);
  return arrayElemRef(s.$array, s.$offset + i);
}
function load(t, p) {
  if (p === null) runtimePanic("invalid memory address or nil pointer dereference");
  return isAggregate(t) ? p : p.v;
}
function derefMethod(p, msg) {
  if (p === null) plainPanic(msg);
  return p;
}
function nilFunc() {
  runtimePanic("invalid memory address or nil pointer dereference");
}

// @goesm/runtime/slice.ts
var Slice = class {
  constructor($array, $offset, $length, $capacity) {
    this.$array = $array;
    this.$offset = $offset;
    this.$length = $length;
    this.$capacity = $capacity;
  }
};
function sliceLit(arr) {
  return new Slice(arr, 0, arr.length, arr.length);
}
var maxSliceLen = 2 ** 32 - 1;
function indexPanic(i, n) {
  indexError(i, n);
}
function index(s, i) {
  const n = s === null ? 0 : s.$length;
  if (i < 0 || i >= n) indexPanic(i, n);
  return s.$array[s.$offset + i];
}

// @goesm/runtime/string.ts
function strIndex(s, i) {
  if (i < 0 || i >= s.length) indexError(i, s.length);
  return s.charCodeAt(i);
}
function substr(s, lo, hi) {
  const l = lo ?? 0;
  const h = hi ?? s.length;
  if (l < 0 || h < l || h > s.length) sliceError(l, h, void 0, s.length, "length");
  return s.substring(l, h);
}
function decodeRune(s, i) {
  const n = s.length;
  const c0 = s.charCodeAt(i);
  if (c0 < 128) return [c0, 1];
  const cont = (j) => j < n ? s.charCodeAt(j) : -1;
  const isCont = (c) => c >= 128 && c <= 191;
  if (c0 >= 194 && c0 <= 223) {
    const c1 = cont(i + 1);
    if (isCont(c1)) return [(c0 & 31) << 6 | c1 & 63, 2];
  } else if (c0 >= 224 && c0 <= 239) {
    const c1 = cont(i + 1), c2 = cont(i + 2);
    const lo = c0 === 224 ? 160 : 128, hi = c0 === 237 ? 159 : 191;
    if (c1 >= lo && c1 <= hi && isCont(c2)) return [(c0 & 15) << 12 | (c1 & 63) << 6 | c2 & 63, 3];
  } else if (c0 >= 240 && c0 <= 244) {
    const c1 = cont(i + 1), c2 = cont(i + 2), c3 = cont(i + 3);
    const lo = c0 === 240 ? 144 : 128, hi = c0 === 244 ? 143 : 191;
    if (c1 >= lo && c1 <= hi && isCont(c2) && isCont(c3))
      return [(c0 & 7) << 18 | (c1 & 63) << 12 | (c2 & 63) << 6 | c3 & 63, 4];
  }
  return [65533, 1];
}
var utf8 = /* @__PURE__ */ new TextEncoder();
var utf8Dec = /* @__PURE__ */ new TextDecoder("utf-8", { ignoreBOM: true });
var utf16 = /* @__PURE__ */ new TextDecoder("utf-16le");
function latin1Bytes(v) {
  const w = new Uint16Array(v.length);
  for (let i = 0; i < v.length; i++) w[i] = v[i];
  return utf16.decode(w);
}
var nonASCIIRun = /[\u0080-\uffff]+/g;
function spliced(s) {
  nonASCIIRun.lastIndex = 0;
  let out = "", last = 0, m;
  while ((m = nonASCIIRun.exec(s)) !== null) {
    out += s.slice(last, m.index);
    const b = utf8.encode(m[0]);
    for (let i = 0; i < b.length; i++) out += String.fromCharCode(b[i]);
    last = m.index + m[0].length;
  }
  return out + s.slice(last);
}
var memoStr = "";
var memoBytes = null;
var memoJS = null;
function remember(s, b, js = null) {
  if (b.length <= 1 << 20) {
    memoStr = s;
    memoBytes = b;
    memoJS = js;
  }
}
function remembered(s) {
  return memoBytes !== null && s.length === memoStr.length && s === memoStr ? memoBytes : null;
}
var nonASCII = /[\u0080-\uffff]/;
var ascii0 = "";
var ascii1 = "";
function isASCII(s) {
  if (s === ascii0 || s === ascii1) return true;
  if (nonASCII.test(s)) return false;
  noteASCII(s);
  return true;
}
function noteASCII(s) {
  if (s.length <= 4096) {
    ascii1 = ascii0;
    ascii0 = s;
  }
}
function toJSString(s) {
  if (memoJS !== null && s.length === memoStr.length && s === memoStr) return memoJS;
  if (isASCII(s)) return s;
  const n = s.length;
  if (n >= 64) {
    let b = remembered(s);
    if (b === null) {
      b = new Uint8Array(n);
      for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i);
    }
    const r = utf8Dec.decode(b);
    if (r.indexOf("�") < 0) return r;
  }
  const units = [];
  let out = "";
  for (let i = 0; i < n; ) {
    if (units.length >= chunk) {
      out += String.fromCharCode.apply(null, units);
      units.length = 0;
    }
    const c = s.charCodeAt(i);
    if (c < 128) {
      units.push(c);
      i++;
      continue;
    }
    const c1 = s.charCodeAt(i + 1);
    if (c >= 194 && c <= 223 && (c1 & 192) === 128) {
      units.push((c & 31) << 6 | c1 & 63);
      i += 2;
    } else if (c >= 225 && c <= 236 && (c1 & 192) === 128 && (s.charCodeAt(i + 2) & 192) === 128) {
      units.push((c & 15) << 12 | (c1 & 63) << 6 | s.charCodeAt(i + 2) & 63);
      i += 3;
    } else {
      const [r, w] = decodeRune(s, i);
      if (r > 65535) units.push(55232 + (r >> 10), 56320 | r & 1023);
      else units.push(r);
      i += w;
    }
  }
  return out + String.fromCharCode.apply(null, units);
}
var chunk = 8192;
function fromJSString(s) {
  if (isASCII(s)) return s;
  const n = s.length;
  if (n >= 64) {
    const b = utf8.encode(s);
    const r = (b.length - n) * 16 < b.length ? spliced(s) : latin1Bytes(b);
    remember(r, b);
    return r;
  }
  const units = [];
  let out = "";
  for (let i = 0; i < n; i++) {
    if (units.length >= chunk) {
      out += String.fromCharCode.apply(null, units);
      units.length = 0;
    }
    let r = s.charCodeAt(i);
    if (r < 128) {
      units.push(r);
    } else if (r < 2048) {
      units.push(192 | r >> 6, 128 | r & 63);
    } else {
      if (r >= 55296 && r <= 56319 && i + 1 < n) {
        const lo = s.charCodeAt(i + 1);
        if (lo >= 56320 && lo <= 57343) {
          r = 65536 + (r - 55296 << 10) + (lo - 56320);
          i++;
          units.push(240 | r >> 18, 128 | r >> 12 & 63, 128 | r >> 6 & 63, 128 | r & 63);
          continue;
        }
      }
      if (r >= 55296 && r <= 57343) r = 65533;
      units.push(224 | r >> 12, 128 | r >> 6 & 63, 128 | r & 63);
    }
  }
  return out + String.fromCharCode.apply(null, units);
}

// @goesm/runtime/host.ts
var g = globalThis;
function hostBuiltin(name) {
  try {
    return g.process?.getBuiltinModule?.(name) ?? null;
  } catch {
    return null;
  }
}
var nodeFS = void 0;
function hostNodeFS() {
  if (nodeFS === void 0) nodeFS = hostBuiltin("fs");
  return nodeFS;
}
function writeSyncAll(fs, fd, buf, off, len2, pos) {
  for (; ; ) {
    try {
      return fs.writeSync(fd, buf, off, len2, pos);
    } catch (e) {
      if (e?.code !== "EAGAIN") throw e;
    }
  }
}
var decoders = [/* @__PURE__ */ new TextDecoder("utf-8"), /* @__PURE__ */ new TextDecoder("utf-8")];
var pending = ["", ""];
function writeConsole(fd, buf) {
  const i = fd === 2 ? 1 : 0;
  pending[i] += decoders[i].decode(buf, { stream: true });
  const nl = pending[i].lastIndexOf("\n");
  if (nl === -1) return;
  const out = pending[i].slice(0, nl);
  pending[i] = pending[i].slice(nl + 1);
  if (i === 0) console.log(out);
  else console.error(out);
}
function writeStd(fd, s) {
  const buf = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) buf[i] = s.charCodeAt(i);
  const fs = hostNodeFS();
  if (fs) {
    for (let off = 0; off < buf.length; ) off += writeSyncAll(fs, fd, buf, off, buf.length - off, null);
  } else {
    writeConsole(fd, buf);
  }
}
var ProgramExit = class {
  constructor(code) {
    this.code = code;
  }
};
var exiting = false;
function exitProcess(code) {
  exiting = true;
  if (typeof g.process?.exit === "function") g.process.exit(code);
  throw new ProgramExit(code);
}

// @goesm/runtime/panic.ts
var runtimeErrorType = /* @__PURE__ */ (() => {
  const t = named("runtime", "Error");
  setUnderlying(t, tString);
  addMethods(t, {
    Error: [(v) => "runtime error: " + v, funcOf([], [tString], false)],
    RuntimeError: [() => void 0, funcOf([], [], false)]
  });
  return t;
})();
var plainErrorType = /* @__PURE__ */ (() => {
  const t = named("runtime", "plainError");
  setUnderlying(t, tString);
  addMethods(t, {
    Error: [(v) => v, funcOf([], [tString], false)],
    RuntimeError: [() => void 0, funcOf([], [], false)]
  });
  return t;
})();
function plainPanic(msg) {
  throw new GoPanic(new Iface(plainErrorType, msg));
}
var panicNilErrorType = /* @__PURE__ */ (() => {
  const t = named("runtime", "PanicNilError");
  setUnderlying(t, tString);
  addMethods(t, {
    Error: [() => "panic called with nil argument (use runtime.PanicNilError)", funcOf([], [tString], false)],
    RuntimeError: [() => void 0, funcOf([], [], false)]
  });
  return t;
})();
var GoPanic = class extends Error {
  constructor(value) {
    super("panic: " + formatPanicValue(value));
    this.value = value;
    this.name = "GoPanic";
  }
};
function formatPanicValue(v) {
  if (v === null) return "nil";
  const err = v.t.methods.get("Error");
  if (err) {
    return toJSString(err.fn(v.v));
  }
  const str = v.t.methods.get("String");
  if (str) return toJSString(str.fn(v.v));
  switch (v.t.kind) {
    case Kind.String:
      return v.t.named ? `${v.t.str}(${JSON.stringify(toJSString(v.v))})` : toJSString(v.v);
    case Kind.Bool:
    case Kind.Int:
    case Kind.Int8:
    case Kind.Int16:
    case Kind.Int32:
    case Kind.Int64:
    case Kind.Uint:
    case Kind.Uint8:
    case Kind.Uint16:
    case Kind.Uint32:
    case Kind.Uint64:
    case Kind.Uintptr:
    case Kind.Float32:
    case Kind.Float64:
      return v.t.named ? `${v.t.str}(${v.v})` : String(v.v);
  }
  return `(${v.t.str}) ${String(v.v)}`;
}
function panic(v) {
  if (v === null) v = new Iface(panicNilErrorType, "");
  throw new GoPanic(v);
}
function runtimePanic(msg) {
  throw new GoPanic(new Iface(runtimeErrorType, msg));
}
function indexError(i, n) {
  runtimePanic(i < 0 ? `index out of range [${i}]` : `index out of range [${i}] with length ${n}`);
}
function sliceError(lo, hi, max2, c, what = "capacity") {
  const p = "slice bounds out of range ";
  if (max2 === void 0) {
    if (hi < 0 || hi > c) runtimePanic(hi < 0 ? `${p}[:${hi}]` : `${p}[:${hi}] with ${what} ${c}`);
    runtimePanic(lo < 0 ? `${p}[${lo}:]` : `${p}[${lo}:${hi}]`);
  }
  if (max2 < 0 || max2 > c) runtimePanic(max2 < 0 ? `${p}[::${max2}]` : `${p}[::${max2}] with ${what} ${c}`);
  if (hi < 0 || hi > max2) runtimePanic(hi < 0 ? `${p}[:${hi}:]` : `${p}[:${hi}:${max2}]`);
  runtimePanic(lo < 0 ? `${p}[${lo}::]` : `${p}[${lo}:${hi}:]`);
}
function toPanic(e) {
  if (e instanceof GoPanic) return e;
  let p;
  if (e instanceof TypeError) {
    p = new GoPanic(new Iface(runtimeErrorType, "invalid memory address or nil pointer dereference"));
  } else if (e instanceof RangeError && /call stack/i.test(e.message)) {
    p = new GoPanic(new Iface(runtimeErrorType, "stack overflow (JS call stack exhausted)"));
  } else {
    p = new GoPanic(new Iface(runtimeErrorType, "js: " + String(e)));
  }
  if (e instanceof Error && e.stack) p.stack = p.message + "\n" + e.stack.split("\n").slice(1).join("\n");
  p.cause = e;
  return p;
}
var Goexit = class {
};

// @goesm/runtime/iface.ts
var Iface = class {
  constructor(t, v) {
    this.t = t;
    this.v = v;
  }
};
setIfaceProto(Iface.prototype);
function boxOf(t, v) {
  const B = t.B;
  if (B === null) return new Iface(t, v);
  switch (t.boxMode) {
    case BoxMode.Flat:
      return B.$of(v);
    // A pointer may also be an object of the runtime's (a *rtype is a Type).
    case BoxMode.Self:
      return v !== null && v.t === t ? v : new (holderOf(t))(t, v);
  }
  return new B(t, v);
}
var ifaceOf = /* @__PURE__ */ Symbol("iface");
function ptrIface(t, p) {
  if (p === null || t.boxMode === BoxMode.Self && p.t === t) return boxOf(t, p);
  const c = p[ifaceOf];
  if (c !== void 0 && c.t === t) return c;
  return p[ifaceOf] = boxOf(t, p);
}
var noElems = [];
function copy(t, v) {
  if (typeof v !== "object" || v === null) return v;
  if (t.kind === Kind.Struct) return v.$clone(t);
  if (t.kind === Kind.Array) {
    if (t.len === 0) return v;
    const e = t.elem;
    return isAggregate(e) ? v.map((x) => copy(e, x)) : v.slice();
  }
  return v;
}
function uncalled() {
  throw new Error("goesm: a method compiled as never called dynamically was called");
}
function typeIs(x, t) {
  if (x === null) return false;
  if (t.kind === Kind.Interface) return implementsIface(x.t, t);
  return x.t === t;
}
function assertOk(x, t) {
  if (!typeIs(x, t)) return $R.r1 = false, t.zero();
  return $R.r1 = true, t.kind === Kind.Interface ? x : copy(t, x.v);
}

// @goesm/runtime/map.ts
function mapLen(m) {
  return m === null ? 0 : m.entries.size;
}
function mapRange(m) {
  if (m === null) return noEntries.values();
  return m.direct ? m.entries.entries() : m.entries.values();
}
var noEntries = [];

// @goesm/runtime/int.ts
var trunc = Math.trunc;
function ucmp(x) {
  return x < 0 ? x + 18446744073709552e3 : x;
}
var two32 = 4294967296;
function bits64(a, b, f) {
  const ah = Math.floor(a / two32), bh = Math.floor(b / two32);
  const lo = f(a - ah * two32, b - bh * two32) >>> 0;
  const h = f(ah, bh);
  return (a < 0 || b < 0 ? h | 0 : h >>> 0) * two32 + lo;
}
var orF = (x, y) => x | y;
function or64(a, b) {
  if ((a | 0) === a && (b | 0) === b) return a | b;
  if (a >>> 0 === a && b >>> 0 === b) return (a | b) >>> 0;
  return bits64(a, b, orF);
}

// @goesm/runtime/chan.ts
function chanLen(ch) {
  return ch === null ? 0 : ch.buf.length;
}
var goroutines = 1;
var glsPropagate = null;
function setGLSPropagate(f) {
  glsPropagate = f;
}
function crash(e) {
  if (e instanceof ProgramExit) return;
  const p = toPanic(e);
  const g2 = globalThis;
  if (typeof g2.process?.exit === "function") {
    const stack = (p.stack ?? "").split("\n").slice(1).join("\n");
    writeStd(2, fromJSString(p.message + "\n\ngoroutine 1 [running]:\n" + stack + "\n"));
    exitProcess(2);
  }
  if (typeof g2.reportError === "function") g2.reportError(p);
  else setTimeout(() => {
    throw p;
  });
}
var mainGoexit = false;
var watching = false;
function deadlock() {
  if (exiting) return;
  writeStd(2, mainGoexit && goroutines === 0 ? "fatal error: no goroutines (main called runtime.Goexit) - deadlock!\n" : "fatal error: all goroutines are asleep - deadlock!\n\ngoroutine 1 [running]:\nmain.main()\n");
  exitProcess(2);
}
function watchDeadlock() {
  const proc = globalThis.process;
  if (watching || typeof proc?.once !== "function") return;
  watching = true;
  proc.once("beforeExit", deadlock);
}
function runMain(main2) {
  const proc = globalThis.process;
  watchDeadlock();
  const done = () => {
    proc?.off?.("beforeExit", deadlock);
    if (typeof proc?.exit === "function") exitProcess(0);
  };
  const fail = (e) => {
    if (e instanceof Goexit) {
      mainGoexit = true;
      goroutines--;
      return;
    }
    proc?.off?.("beforeExit", deadlock);
    crash(e);
  };
  let r;
  try {
    r = main2();
  } catch (e) {
    fail(e);
    return;
  }
  if (r instanceof Promise) r.then(done, fail);
  else done();
}
function crashOnUncaught() {
  const proc = globalThis.process;
  if (typeof proc?.on === "function") proc.on("uncaughtException", crash);
}

// @goesm/runtime/interop.ts
var jsNull = { toString: () => "null" };
function toRef(x) {
  return x === void 0 ? null : x === null ? jsNull : x;
}
function fromRef(r) {
  return r === null ? void 0 : r === jsNull ? null : r;
}
function toJS(t, v) {
  switch (t.kind) {
    case Kind.String:
      return toJSString(v);
    case Kind.Slice: {
      if (v === null) return null;
      const s = v;
      const items = s.$array.slice(s.$offset, s.$offset + s.$length);
      if (t.elem.kind === Kind.Uint8) return base64(items);
      return items.map((x) => toJS(t.elem, x));
    }
    case Kind.Array:
      return v.map((x) => toJS(t.elem, x));
    case Kind.Map: {
      if (v === null) return null;
      const o = {};
      for (const [k, x] of mapRange(v)) {
        o[t.key.kind === Kind.String ? toJSString(k) : String(k)] = toJS(t.elem, x);
      }
      return o;
    }
    case Kind.Struct: {
      if (t.pkgPath === "syscall/js" && t.name === "Value") return fromRef(v.ref);
      if (t.pkgPath === "syscall/js" && t.name === "Func") return fromRef(v.Value.ref);
      const o = {};
      for (const f of t.fields) {
        if (f.pkgPath !== "") continue;
        let name = f.name;
        const m = /json:"([^"]*)"/.exec(f.tag);
        if (m) {
          const tagName = m[1].split(",")[0];
          if (tagName === "-") continue;
          if (tagName) name = tagName;
        }
        if (f.embedded && f.type.kind === Kind.Struct && !m) {
          Object.assign(o, toJS(f.type, v[f.prop]));
          continue;
        }
        o[name] = toJS(f.type, v[f.prop]);
      }
      return o;
    }
    case Kind.Pointer:
      if (v === null) return null;
      return t.elem.kind === Kind.Struct || t.elem.kind === Kind.Array ? toJS(t.elem, v) : toJS(t.elem, v.v);
    case Kind.Interface:
      return v === null ? null : toJS(v.t, v.v);
    case Kind.Chan:
    case Kind.Func:
    case Kind.UnsafePointer:
      return v === null ? null : `<${t.str}>`;
  }
  return v;
}
function base64(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

// @goesm/runtime/fmt.ts
var scratch = /* @__PURE__ */ new DataView(new ArrayBuffer(8));

// @goesm/runtime/json.ts
var reflectTypeOf = null;
var reflectTypeType = null;
function registerTypeOf(f, typePtr) {
  reflectTypeOf = f;
  reflectTypeType = typePtr.t.elem;
}

// @goesm/runtime/program.ts
crashOnUncaught();
watchDeadlock();

// example.org/div13/registry.ts
function fallback2() {
  state = state + "|F";
  return state;
}
function Dispatch() {
  return (handler ?? nilFunc)();
}
function InstallM() {
  state = state + "|setM";
  handler = middle;
}
function InstallZ() {
  state = state + "|setZ";
  handler = zeta;
}
function InstallP() {
  state = state + "|setP";
  handler = player;
}
function middle() {
  state = state + "|M";
  return state;
}
function zeta() {
  state = state + "|Z";
  return state;
}
function player() {
  state = state + "|P";
  return state;
}
function $init1() {
  state = state + "|shared";
}
function Trace() {
  return state;
}
function CountPlay() {
  state = state + "|play";
}
var state = /* @__PURE__ */ (() => "base")();
var handler = /* @__PURE__ */ (() => fallback2)();
$init1();

// example.org/div13/middle.ts
function $init12() {
  InstallM();
}
$init12();

// example.org/div13/player.ts
function Start() {
  CountPlay();
  return "Ready " + Dispatch() + " [000:5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9] [010:6b86b273ff34fce19d6b804eff5a3f5747ada4eaa22f1d49c01e52ddb7875b4b] [020:d4735e3a265e16eee03f59718b9b5d03019c07d8b6c51f90da3a666eec13ab35] [030:4e07408562bedb8b60ce05c1decfe3ad16b72230967de01f640b7e4729b49fce] [040:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a] [050:ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d] [060:e7f6c011776e8db7cd330b54174fd76f7d0216b612387a5ffcfb81e6f0919683] [070:7902699be42c8a8e46fbbb4501726517e86b22c56a189f7625a6da49081b2451] [080:2c624232cdd221771294dfbb310aca000a0df6ac8b66b696d90ef06fdefb64a3] [090:19581e27de7ced00ff1ce50b2047e7a567c76b1cbaebabe5ef03f7c3017bb5b7] [100:4a44dc15364204a80fe80e9039455cc1608281820fe2b24f1e5233ade6af1dd5] [110:4fc82b26aecb47d2868c4efbe3581732a3e7cbcc6c2efb32062c08170a05eeb8] [120:6b51d431df5d7f141cbececcf79edf3dd861c3b4069f0b11661a3eefacbba918] [130:3fdba35f04dc8c462986c992bcf875546257113072a909c162f7e470e581e278] [140:8527a891e224136950ff32ca212b45bc93f69fbb801c3b1ebedac52775f99e61] [150:e629fa6598d732768f7c726b4b621285f9c3b85303900aa912017db7617d8bdb] [160:b17ef6d19c7a5b1ee83b907c595526dcb1eb06db8227d650d5dda0a9f4ce8cd9] [170:4523540f1504cd17100c4835e85b7eefd49911580f8efff0599a8f283be6b9e3] [180:4ec9599fc203d176a301536c2e091a19bc852759b255bd6818810a42c5fed14a] [190:9400f1b21cb527d7fa3d3eabba93557a18ebe7a2ca4e471cfe5e4c5b4ca7f767] [200:f5ca38f748a1d6eaf726b8a42fb575c3c71f1864a8143301782de13da2d9202b] [210:6f4b6612125fb3a0daecd2799dfd6c9c299424fd920f9b308110a2c1fbd8f443] [220:785f3ec7eb32f30b90cd0fcf3657d388b5ff4297f2f9716ff66e9b69c05ddd09] [230:535fa30d7e25dd8a49f1536779734ec8286108d115da5045d77f3b4185d8f790] [240:c2356069e9d1e79ca924378153cfbbfb4d4416b1f99d41a2940bfdb66c5319db] [250:b7a56873cd771f2c446d369b649430b65a756ba278ff97ec81bb6f55b2e73569] [260:5f9c4ab08cac7457e9111a30e4664920607ea2c115a1433d7be98e97e64244ca] [270:670671cd97404156226e507973f2ab8330d3022ca96e0c93bdbdb320c41adcaf] [280:59e19706d51d39f66711c2653cd7eb1291c94d9b55eb14bda74ce4dc636d015a] [290:35135aaa6cc23891b40cb3f378c53a17a1127210ce60e125ccf03efcfdaec458] [300:624b60c58c9d8bfb6ff1886c2fd605d2adeb6ea4da576068201b6c6958ce93f4] [310:eb1e33e8a81b697b75855af6bfcdbcbf7cbbde9f94962ceaec1ed8af21f5a50f] [320:e29c9c180c6279b0b02abd6a1801c7c04082cf486ec027aa13515e4f3884bb6b] [330:c6f3ac57944a531490cd39902d0f777715fd005efac9a30622d5f5205e7f6894] [340:86e50149658661312a9e0b35558d84f6c6d3da797f552a9657fe0558ca40cdef] [350:9f14025af0065b30e47e23ebb3b491d39ae8ed17d33739e5ff3827ffb3634953] [360:76a50887d8f1c2e9301755428990ad81479ee21c25b43215cf524541e0503269] [370:7a61b53701befdae0eeeffaecc73f14e20b537bb0f8b91ad7c2936dc63562b25] [380:aea92132c4cbeb263e6ac2bf6c183b5d81737f179f21efdc5863739672f0f470] [390:0b918943df0962bc7a1824c0555a389347b4febdc7cf9d1254406d80ce44e3f9] [400:d59eced1ded07f84c145592f65bdf854358e009c5cd705f5215bf18697fed103] [410:3d914f9348c9cc0ff8a79716700b9fcd4d2f3e711608004eb8f138bcba7f14d9] [420:73475cb40a568e8da8a045ced110137e159f890ac4da883b6b17dc651b3a8049] [430:44cb730c420480a0477b505ae68af508fb90f96cf0ec54c6ad16949dd427f13a] [440:71ee45a3c0db9a9865f7313dd3372cf60dca6479d46261f3542eb9346e4a04d6] [450:811786ad1ae74adfdd20dd0372abaaebc6246e343aebd01da0bfc4c02bf0106c] [460:25fc0e7096fc653718202dc30b0c580b8ab87eac11a700cba03a7c021bc35b0c] [470:31489056e0916d59fe3add79e63f095af3ffb81604691f21cad442a85c7be617] [480:98010bd9270f9b100b6214a21754fd33bdc8d41b2bc9f9dd16ff54d3c34ffd71] [490:0e17daca5f3e175f448bacace3bc0da47d0655a74c8dd0dc497a3afbdad95f1f] [500:1a6562590ef19d1045d06c4055742d38288e9e6dcd71ccde5cee80f1d5a774eb] [510:031b4af5197ec30a926f48cf40e11a7dbc470048a21e4003b7a3c07c5dab1baa] [520:41cfc0d1f2d127b04555b7246d84019b4d27710a3f3aff6e7764375b1e06e05d] [530:2858dcd1057d3eae7f7d5f782167e24b61153c01551450a628cee722509f6529] [540:2fca346db656187102ce806ac732e06a62df0dbb2829e511a770556d398e1a6e] [550:02d20bbd7e394ad5999a4cebabac9619732c343a4cac99470c03e23ba2bdc2bc] [560:7688b6ef52555962d008fff894223582c484517cea7da49ee67800adc7fc8866] [570:c837649cce43f2729138e72cc315207057ac82599a59be72765a477f22d14a54] [580:6208ef0f7750c111548cf90b6ea1d0d0a66f6bff40dbef07cb45ec436263c7d6] [590:3e1e967e9b793e908f8eae83c74dba9bcccce6a5535b4b462bd9994537bfe15c] [600:39fa9ec190eee7b6f4dff1100d6343e10918d044c75eac8f9e9a2596173f80c9] [610:d029fa3a95e174a19934857f535eb9427d967218a36ea014b70ad704bc6c8d1c] [620:81b8a03f97e8787c53fe1a86bda042b6f0de9b0ec9c09357e107c99ba4d6948a] [630:da4ea2a5506f2693eae190d9360a1f31793c98a1adade51d93533a6f520ace1c] [640:a68b412c4282555f15546cf6e1fc42893b7e07f271557ceb021821098dd66c1b] [650:108c995b953c8a35561103e2014cf828eb654a99e310f87fab94c2f4b7d2a04f] [660:3ada92f28b4ceda38562ebf047c6ff05400d4c572352a1142eedfef67d21e662] [670:49d180ecf56132819571bf39d9b7b342522a2ac6d23c1418d3338251bfe469c8] [680:a21855da08cb102d1d217c53dc5824a3a795c1c1a44e971bf01ab9da3a2acbbf] [690:c75cb66ae28d8ebc6eded002c28a8ba0d06d3a78c6b5cbf9b2ade051f0775ac4] [700:ff5a1ae012afa5d4c889c50ad427aaf545d31a4fac04ffc1c4d03d403ba4250a] [710:7f2253d7e228b22a08bda1f09c516f6fead81df6536eb02fa991a34bb38d9be8] [720:8722616204217eddb39e7df969e0698aed8e599ba62ed2de1ce49b03ade0fede] [730:96061e92f58e4bdcdee73df36183fe3ac64747c81c26f6c83aada8d2aabb1864] [740:eb624dbe56eb6620ae62080c10a273cab73ae8eca98ab17b731446a31c79393a] [750:f369cb89fc627e668987007d121ed1eacdc01db9e28f8bb26f358b7d8c4f08ac] [760:f74efabef12ea619e30b79bddef89cffa9dda494761681ca862cff2871a85980] [770:a88a7902cb4ef697ba0b6759c50e8c10297ff58f942243de19b984841bfe1f73] [780:349c41201b62db851192665c504b350ff98c6b45fb62a8a2161f78b6534d8de9] [790:98a3ab7c340e8a033e7b37b6ef9428751581760af67bbab2b9e05d4964a8874a] [800:48449a14a4ff7d79bb7a1b6f3d488eba397c36ef25634c111b49baf362511afc] [810:5316ca1c5ddca8e6ceccfce58f3b8540e540ee22f6180fb89492904051b3d531] [820:a46e37632fa6ca51a13fe39a567b3c23b28c2f47d8af6be9bd63e030e214ba38] [830:bbb965ab0c80d6538cf2184babad2a564a010376712012bd07b0af92dcd3097d] [840:44c8031cb036a7350d8b9b8603af662a4b9cdbd2f96e8d5de5af435c9c35da69] [850:b4944c6ff08dc6f43da2e9c824669b7d927dd1fa976fadc7b456881f51bf5ccc] [860:434c9b5ae514646bbd91b50032ca579efec8f22bf0b4aac12e65997c418e0dd6] [870:bdd2d3af3a5a1213497d4f1f7bfcda898274fe9cb5401bbc0190885664708fc2] [880:8b940be7fb78aaa6b6567dd7a3987996947460df1c668e698eb92ca77e425349] [890:cd70bea023f752a0564abb6ed08d42c1440f2e33e29914e55e0be1595e24f45a] [900:69f59c273b6e669ac32a6dd5e1b2cb63333d8b004f9696447aee2d422ce63763] [910:1da51b8d8ff98f6a48f80ae79fe3ca6c26e1abb7b7d125259255d6d2b875ea08] [920:8241649609f88ccd2a0a5b233a07a538ec313ff6adf695aa44a969dbca39f67d] [930:6e4001871c0cf27c7634ef1dc478408f642410fd3a444e2a88e301f5c4a35a4d] [940:e3d6c4d4599e00882384ca981ee287ed961fa5f3828e2adb5e9ea890ab0d0525] [950:ad48ff99415b2f007dc35b7eb553fd1eb35ebfa2f2f308acd9488eeb86f71fa8] [960:7b1a278f5abe8e9da907fc9c29dfd432d60dc76e17b0fabab659d2a508bc65c4] [970:d6d824abba4afde81129c71dea75b8100e96338da5f416d2f69088f1960cb091] [980:29db0c6782dbd5000559ef4d9e953e300e2b479eed26d887ef3f92b921c06a67] [990:8c1f1046219ddd216a023f792356ddf127fce372a72ec9b4cdac989ee5b0b455]";
}
function $init13() {
  InstallP();
}
$init13();

// example.org/div13/zeta.ts
function $init14() {
  InstallZ();
}
$init14();

// example.org/div13/course.ts
var prepared0 = Start;
var prepared1 = prepared0;
var prepared2 = prepared1;
var prepared3 = prepared2;
var prepared4 = prepared3;
var prepared5 = prepared4;
var prepared6 = prepared5;
var prepared7 = prepared6;
function fire() { prepared7(); }
fire();
function Open() {
  return "Course 1 " + Trace();
}
function Play() {
  return prepared7();
}

// @goesm/runtime/natives.ts
var hostTask = (() => {
  const g2 = globalThis;
  if (typeof g2.setImmediate === "function") return (cb) => g2.setImmediate(cb);
  if (typeof g2.MessageChannel === "function") {
    const queue = [];
    let ch = null;
    return (cb) => {
      if (ch === null) {
        ch = new g2.MessageChannel();
        ch.port1.onmessage = () => queue.shift()();
      }
      queue.push(cb);
      ch.port2.postMessage(null);
    };
  }
  return (cb) => setTimeout(cb, 0);
})();
var native$runtime$setGLSPropagate = setGLSPropagate;
var scratch2 = /* @__PURE__ */ new DataView(new ArrayBuffer(8));
function native$reflect$registerTypeOf(f, typePtr) {
  registerTypeOf(f, typePtr);
  return true;
}
function native$internal$strconv$itoa(i) {
  return Number.isSafeInteger(i) ? String(i) : BigInt.asIntN(64, BigInt(i)).toString();
}
var M64 = (1n << 64n) - 1n;
var B32 = 4294967296;
var INV32 = 1 / B32;
var INV16 = 1 / 65536;
function native$internal$reflectlite$ifaceType(i) {
  return i === null ? null : i.t;
}
function native$internal$reflectlite$ifaceValue(i) {
  return i === null ? null : i.v;
}
function native$internal$reflectlite$asIface(x) {
  return x;
}
function native$internal$reflectlite$typeKind(t) {
  return t.kind;
}
function native$internal$reflectlite$typeString(t) {
  return topString(t);
}
function native$internal$reflectlite$typeComparable(t) {
  switch (t.kind) {
    case Kind.Slice:
    case Kind.Map:
    case Kind.Func:
      return false;
    case Kind.Array:
      return native$internal$reflectlite$typeComparable(t.elem);
    case Kind.Struct:
      return t.fields.every((f) => native$internal$reflectlite$typeComparable(f.type));
  }
  return true;
}
function native$internal$reflectlite$typeElem(t) {
  return t.elem;
}
function native$internal$reflectlite$load(t, p) {
  return load(t, p);
}
function native$internal$reflectlite$length(t, x) {
  switch (t.kind) {
    case Kind.Array:
      return t.len;
    case Kind.Slice:
      return x === null ? 0 : x.$length;
    case Kind.String:
      return x.length;
    case Kind.Map:
      return mapLen(x);
    case Kind.Chan:
      return chanLen(x);
  }
  return 0;
}
var native$reflect$ifaceType = native$internal$reflectlite$ifaceType;
var native$reflect$ifaceValue = native$internal$reflectlite$ifaceValue;
var native$reflect$asIface = native$internal$reflectlite$asIface;
var native$reflect$typeKind = native$internal$reflectlite$typeKind;
var native$reflect$typeString = native$internal$reflectlite$typeString;
var native$reflect$typeComparable = native$internal$reflectlite$typeComparable;
var native$reflect$typeElem = native$internal$reflectlite$typeElem;
var native$reflect$load = native$internal$reflectlite$load;
var native$reflect$length = native$internal$reflectlite$length;
function native$reflect$typeLen(t) {
  return t.len;
}
function native$reflect$typeNumField(t) {
  return t.fields.length;
}
function native$reflect$typeField(t, i) {
  let off = 0;
  for (let j = 0; j < i; j++) {
    const ft = t.fields[j].type;
    const a2 = alignOf(ft);
    off = Math.ceil(off / a2) * a2 + sizeOf(ft);
  }
  const f = t.fields[i];
  const a = alignOf(f.type);
  off = Math.ceil(off / a) * a;
  return [f.name, f.pkgPath, f.type, f.tag, f.embedded, off];
}
function identity(x) {
  return x;
}
var native$reflect$asString = identity;
var native$reflect$fromUint8 = identity;
function native$reflect$isNil(x) {
  return x === null || x === void 0;
}
function native$reflect$fieldAddr(t, p, i) {
  const f = t.fields[i];
  if (p === null) runtimePanic("invalid memory address or nil pointer dereference");
  return isAggregate(f.type) ? p[f.prop] : fieldRef(p, f.prop);
}
function native$reflect$fieldValue(t, x, i) {
  return x[t.fields[i].prop];
}
function native$reflect$elemAddr(t, x, i) {
  const agg = isAggregate(t.elem);
  if (t.kind === Kind.Array) return agg ? x[i] : arrayElemRef(x, i);
  return agg ? x.$array[x.$offset + i] : sliceElemRef(x, i);
}
function native$reflect$elemValue(_t, x, i) {
  return x[i];
}
function native$syscall$js$globalRef() {
  return globalThis;
}
function native$syscall$js$valueType(v) {
  const x = fromRef(v);
  if (x === void 0) return 0;
  if (x === null) return 1;
  switch (typeof x) {
    case "boolean":
      return 2;
    case "number":
      return 3;
    case "string":
      return 4;
    case "symbol":
      return 5;
    case "function":
      return 7;
  }
  return 6;
}
function native$syscall$js$valueGetJS(v, name) {
  return toRef(fromRef(v)[name]);
}
function native$syscall$js$valueFloat(v) {
  return v;
}
function enosys() {
  const err = new Error("not implemented");
  err.code = "ENOSYS";
  return err;
}
var fsCalls = [
  "open",
  "close",
  "read",
  "write",
  "fstat",
  "stat",
  "lstat",
  "readdir",
  "mkdir",
  "unlink",
  "rmdir",
  "chmod",
  "fchmod",
  "chown",
  "fchown",
  "lchown",
  "utimes",
  "rename",
  "truncate",
  "ftruncate",
  "readlink",
  "link",
  "symlink",
  "fsync"
];
var theFS = null;
function native$syscall$hostValue(v, name) {
  v.ref = toRef(name === "fs" ? hostFS() : name === "path" ? hostPath() : globalThis.process ?? hostProcess());
}
function hostPath() {
  return hostBuiltin("path") ?? { resolve: (p) => p };
}
function hostFS() {
  if (theFS === null) {
    const fs = hostNodeFS();
    theFS = fs ? nodeFS2(fs) : consoleFS();
  }
  return theFS;
}
function nodeFS2(fs) {
  const shim = { constants: fs.constants };
  for (const name of fsCalls) {
    shim[name] = (...args) => {
      const cb = args.pop();
      if (name === "open") {
        args[1] |= 0;
        args[2] |= 0;
      } else if (name === "mkdir" || name === "chmod" || name === "fchmod") {
        args[1] |= 0;
      }
      let r;
      try {
        r = name === "write" ? writeSyncAll(fs, args[0], args[1], args[2], args[3], args[4]) : fs[name + "Sync"](...args);
      } catch (e) {
        cb(e);
        return;
      }
      cb(null, r);
    };
  }
  return shim;
}
function consoleFS() {
  const shim = {
    constants: { O_WRONLY: -1, O_RDWR: -1, O_CREAT: -1, O_TRUNC: -1, O_APPEND: -1, O_EXCL: -1, O_DIRECTORY: -1 },
    write(fd, buf, off, len2, pos, cb) {
      if (fd !== 1 && fd !== 2 || pos !== null) {
        cb(enosys());
        return;
      }
      writeConsole(fd, buf.subarray(off, off + len2));
      cb(null, len2);
    }
  };
  for (const name of fsCalls) {
    if (!(name in shim)) shim[name] = (...args) => args[args.length - 1](enosys());
  }
  return shim;
}
var theProcess = null;
function hostProcess() {
  theProcess ??= {
    getuid: () => -1,
    getgid: () => -1,
    geteuid: () => -1,
    getegid: () => -1,
    getgroups: () => {
      throw enosys();
    },
    pid: -1,
    ppid: -1,
    umask: () => {
      throw enosys();
    },
    cwd: () => {
      throw enosys();
    },
    chdir: () => {
      throw enosys();
    }
  };
  return theProcess;
}
var gproc = globalThis.process;
function goStrings(xs) {
  const a = xs.map(fromJSString);
  return new Slice(a, 0, a.length, a.length);
}
function native$syscall$runtime_envs() {
  const env = gproc?.env;
  return goStrings(env ? Object.keys(env).map((k) => k + "=" + env[k]) : []);
}
function native$fmt$writeStd(fd, s) {
  try {
    writeStd(fd, s);
    return "";
  } catch (e) {
    return e?.code === "EBADF" ? "file already closed" : String(e?.message ?? e);
  }
}
var randBuf = /* @__PURE__ */ new BigUint64Array(64);
var randPos = randBuf.length;
var perf = globalThis.performance;
var monoStart = perf ? perf.now() : Date.now();
var maxDelay = 2 ** 31 - 1;

// internal/reflectlite.ts
flushTypes();

// errors.ts
var errorString = class _errorString {
  constructor($s) {
    this.s = $s;
  }
  $clone($t) {
    return new _errorString(this.s);
  }
  $set(o, $t) {
    this.s = o.s;
  }
};
var errorString$type = /* @__PURE__ */ defined("errors", "errorString", () => {
  setUnderlying(errorString$type, structOf([["s", tString]], errorString, "errors"), errorString);
  addMethods(ptrTo(errorString$type), {
    "Error": [errorString$Error, $t1]
  });
  setBox(ptrTo(errorString$type), errorString, 2);
});
var $t1 = /* @__PURE__ */ (() => funcOf([], [tString], false))();
var $t3 = /* @__PURE__ */ (() => ptrTo(errorString$type))();
flushTypes();
function New(text) {
  return ptrIface($t3, new errorString(text));
}
function errorString$Error(e) {
  return e.s;
}

// cmp.ts
flushTypes();

// internal/goarch.ts
flushTypes();

// internal/abi.ts
flushTypes();

// runtime.ts
var OtelContextCloner$type = /* @__PURE__ */ defined("runtime", "OtelContextCloner", () => {
  setUnderlying(OtelContextCloner$type, $t15, void 0);
});
var $t13 = /* @__PURE__ */ (() => interfaceOf([]))();
var $t14 = /* @__PURE__ */ (() => funcOf([], [$t13], false))();
var $t15 = /* @__PURE__ */ (() => interfaceOf([{ name: "Clone", pkgPath: "", type: $t14 }]))();
flushTypes();
function propagateOtelContext(context) {
  if (context === null) {
    return null;
  }
  {
    const $1 = assertOk(context, OtelContextCloner$type);
    let cloner = $1;
    let ok = $R.r1;
    if (ok) {
      return cloner.$Clone(cloner);
    }
  }
  return context;
}
function setGLSPropagate2(a0) {
  return native$runtime$setGLSPropagate(a0);
}
function $init19() {
  setGLSPropagate2(propagateOtelContext);
}
$init19();

// iter.ts
var Seq$type = /* @__PURE__ */ generic("iter", "Seq", (t, $T_V) => {
  setUnderlying(t, funcOf([funcOf([$T_V], [tBool], false)], [], false), void 0);
});
flushTypes();

// internal/cpu.ts
flushTypes();

// internal/strconv.ts
flushTypes();
function small(i) {
  if (i < 10) {
    return substr("0123456789abcdefghijklmnopqrstuvwxyz", i, i + 1);
  }
  return substr("00010203040506070809101112131415161718192021222324252627282930313233343536373839404142434445464748495051525354555657585960616263646566676869707172737475767778798081828384858687888990919293949596979899", i * 2, i * 2 + 2);
}
function Itoa(i) {
  if (0 <= i && i < 100) {
    return small(i);
  }
  return itoa(i);
}
function itoa(a0) {
  return native$internal$strconv$itoa(a0);
}

// unicode/utf8.ts
flushTypes();

// strconv.ts
flushTypes();
function Itoa2(i) {
  return Itoa(i);
}

// unicode.ts
flushTypes();

// reflect.ts
var $ir;
var Kind$$box = class {
  constructor(t, v) {
    this.t = t;
    this.v = v;
  }
};
var Kind$$pbox = class {
  constructor(t, v) {
    this.t = t;
    this.v = v;
  }
};
var Method = class _Method {
  constructor($Name, $PkgPath, $Type, $Func, $Index) {
    this.Name = $Name;
    this.PkgPath = $PkgPath;
    this.Type = $Type;
    this.Func = $Func;
    this.Index = $Index;
  }
  $clone($t) {
    return new _Method(this.Name, this.PkgPath, this.Type, this.Func.$clone(), this.Index);
  }
  $set(o, $t) {
    this.Name = o.Name;
    this.PkgPath = o.PkgPath;
    this.Type = o.Type;
    this.Func.$set(o.Func);
    this.Index = o.Index;
  }
};
var StructField = class _StructField {
  constructor($Name, $PkgPath, $Type, $Tag, $Offset, $Index, $Anonymous) {
    this.Name = $Name;
    this.PkgPath = $PkgPath;
    this.Type = $Type;
    this.Tag = $Tag;
    this.Offset = $Offset;
    this.Index = $Index;
    this.Anonymous = $Anonymous;
  }
  $clone($t) {
    return new _StructField(this.Name, this.PkgPath, this.Type, this.Tag, this.Offset, this.Index, this.Anonymous);
  }
  $set(o, $t) {
    this.Name = o.Name;
    this.PkgPath = o.PkgPath;
    this.Type = o.Type;
    this.Tag = o.Tag;
    this.Offset = o.Offset;
    this.Index = o.Index;
    this.Anonymous = o.Anonymous;
  }
};
var Value = class _Value {
  constructor($typ, $ptr, $flag) {
    this.typ = $typ;
    this.ptr = $ptr;
    this.flag = $flag;
  }
  $clone($t) {
    return new _Value(this.typ, this.ptr, this.flag);
  }
  $set(o, $t) {
    this.typ = o.typ;
    this.ptr = o.ptr;
    this.flag = o.flag;
  }
};
var Value$$box = class _Value$$box {
  constructor($typ, $ptr, $flag) {
    this.typ = $typ;
    this.ptr = $ptr;
    this.flag = $flag;
  }
  static $of(o) {
    return new _Value$$box(o.typ, o.ptr, o.flag);
  }
  static $t() {
    return Value$type;
  }
};
var ValueError = class _ValueError {
  constructor($Method, $Kind) {
    this.Method = $Method;
    this.Kind = $Kind;
  }
  $clone($t) {
    return new _ValueError(this.Method, this.Kind);
  }
  $set(o, $t) {
    this.Method = o.Method;
    this.Kind = o.Kind;
  }
};
var rtype = class _rtype {
  constructor($$blank0, $$blank1) {
    this.$blank0 = $$blank0;
    this.$blank1 = $$blank1;
  }
  $clone($t) {
    return new _rtype(this.$blank0, this.$blank1);
  }
  $set(o, $t) {
    this.$blank1 = o.$blank1;
  }
};
var ChanDir$type = /* @__PURE__ */ defined("reflect", "ChanDir", () => {
  setUnderlying(ChanDir$type, tInt, void 0);
  addMethods(ChanDir$type, {});
  addMethods(ptrTo(ChanDir$type), {});
});
var Kind$type = /* @__PURE__ */ defined("reflect", "Kind", () => {
  setUnderlying(Kind$type, tUint, void 0);
  addMethods(Kind$type, {
    "String": [Kind$String, $t12]
  });
  addMethods(ptrTo(Kind$type), {
    "String": [(r) => Kind$String(derefMethod(r, "value method reflect.Kind.String called using nil *Kind pointer").v), $t12]
  });
  setBox(Kind$type, Kind$$box, 0);
  setBox(ptrTo(Kind$type), Kind$$pbox, 0);
});
var Method$type = /* @__PURE__ */ defined("reflect", "Method", () => {
  setUnderlying(Method$type, structOf([["Name", tString], ["PkgPath", tString], ["Type", Type$type], ["Func", Value$type], ["Index", tInt]], Method), Method);
  addMethods(Method$type, {});
  addMethods(ptrTo(Method$type), {});
});
var StructField$type = /* @__PURE__ */ defined("reflect", "StructField", () => {
  setUnderlying(StructField$type, structOf([["Name", tString], ["PkgPath", tString], ["Type", Type$type], ["Tag", StructTag$type], ["Offset", tUintptr], ["Index", $t2], ["Anonymous", tBool]], StructField), StructField);
  addMethods(StructField$type, {});
  addMethods(ptrTo(StructField$type), {});
});
var StructTag$type = /* @__PURE__ */ defined("reflect", "StructTag", () => {
  setUnderlying(StructTag$type, tString, void 0);
  addMethods(StructTag$type, {});
  addMethods(ptrTo(StructTag$type), {});
});
var Type$type = /* @__PURE__ */ defined("reflect", "Type", () => {
  setUnderlying(Type$type, $t30, void 0);
});
var Value$type = /* @__PURE__ */ defined("reflect", "Value", () => {
  setUnderlying(Value$type, structOf([["typ", $t28], ["ptr", tUnsafePointer], ["flag", flag$type]], Value, "reflect"), Value);
  addMethods(Value$type, {
    "Comparable": [Value$Comparable, $t5],
    "Kind": [Value$Kind, $t18],
    "Len": [Value$Len, $t32],
    "NumField": [uncalled, $t32],
    "NumMethod": [uncalled, $t32],
    "OverflowComplex": [uncalled, $t23],
    "OverflowFloat": [uncalled, $t24],
    "OverflowInt": [uncalled, $t25],
    "OverflowUint": [uncalled, $t26],
    "String": [Value$String, $t12]
  });
  addMethods(ptrTo(Value$type), {
    "Comparable": [(r) => Value$Comparable(derefMethod(r, "value method reflect.Value.Comparable called using nil *Value pointer")), $t5],
    "Kind": [(r) => Value$Kind(derefMethod(r, "value method reflect.Value.Kind called using nil *Value pointer")), $t18],
    "Len": [(r) => Value$Len(derefMethod(r, "value method reflect.Value.Len called using nil *Value pointer")), $t32],
    "NumField": [uncalled, $t32],
    "NumMethod": [uncalled, $t32],
    "OverflowComplex": [uncalled, $t23],
    "OverflowFloat": [uncalled, $t24],
    "OverflowInt": [uncalled, $t25],
    "OverflowUint": [uncalled, $t26],
    "String": [(r) => Value$String(derefMethod(r, "value method reflect.Value.String called using nil *Value pointer")), $t12]
  });
  setBox(Value$type, Value$$box, 1);
  setBox(ptrTo(Value$type), Value, 2);
});
var ValueError$type = /* @__PURE__ */ defined("reflect", "ValueError", () => {
  setUnderlying(ValueError$type, structOf([["Method", tString], ["Kind", Kind$type]], ValueError), ValueError);
  addMethods(ptrTo(ValueError$type), {
    "Error": [ValueError$Error, $t12]
  });
  setBox(ptrTo(ValueError$type), ValueError, 2);
});
var flag$type = /* @__PURE__ */ defined("reflect", "flag", () => {
  setUnderlying(flag$type, tUintptr, void 0);
  addMethods(flag$type, {});
  addMethods(ptrTo(flag$type), {});
});
var rtype$type = /* @__PURE__ */ defined("reflect", "rtype", () => {
  setUnderlying(rtype$type, structOf([["_", $t322, 0, "", "$blank0"], ["_", tUintptr, 0, "", "$blank1"]], rtype, "reflect"), rtype);
  addMethods(ptrTo(rtype$type), {
    "Align": [uncalled, $t32],
    "AssignableTo": [uncalled, $t4],
    "Bits": [uncalled, $t32],
    "CanSeq": [uncalled, $t5],
    "CanSeq2": [uncalled, $t5],
    "ChanDir": [uncalled, $t6],
    "Comparable": [rtype$Comparable, $t5],
    "ConvertibleTo": [uncalled, $t4],
    "Elem": [rtype$Elem, $t7],
    "Field": [rtype$Field, $t8],
    "FieldAlign": [uncalled, $t32],
    "FieldByIndex": [uncalled, $t9],
    "FieldByName": [uncalled, $t10],
    "FieldByNameFunc": [uncalled, $t122],
    "Fields": [uncalled, $t142],
    "Implements": [uncalled, $t4],
    "In": [uncalled, $t152],
    "Ins": [uncalled, $t17],
    "IsVariadic": [uncalled, $t5],
    "Key": [uncalled, $t7],
    "Kind": [rtype$Kind, $t18],
    "Len": [rtype$Len, $t32],
    "Method": [uncalled, $t19],
    "MethodByName": [uncalled, $t20],
    "Methods": [uncalled, $t22],
    "Name": [uncalled, $t12],
    "NumField": [uncalled, $t32],
    "NumIn": [uncalled, $t32],
    "NumMethod": [uncalled, $t32],
    "NumOut": [uncalled, $t32],
    "Out": [uncalled, $t152],
    "Outs": [uncalled, $t17],
    "OverflowComplex": [uncalled, $t23],
    "OverflowFloat": [uncalled, $t24],
    "OverflowInt": [uncalled, $t25],
    "OverflowUint": [uncalled, $t26],
    "PkgPath": [uncalled, $t12],
    "Size": [uncalled, $t27],
    "String": [rtype$String, $t12],
    "reflect.common": [rtype$common, $t29]
  });
  setBox(ptrTo(rtype$type), rtype, 2);
});
var $t12 = /* @__PURE__ */ (() => funcOf([], [tString], false))();
var $t2 = /* @__PURE__ */ (() => sliceOf(tInt))();
var $t32 = /* @__PURE__ */ (() => funcOf([], [tInt], false))();
var $t4 = /* @__PURE__ */ (() => funcOf([Type$type], [tBool], false))();
var $t5 = /* @__PURE__ */ (() => funcOf([], [tBool], false))();
var $t6 = /* @__PURE__ */ (() => funcOf([], [ChanDir$type], false))();
var $t7 = /* @__PURE__ */ (() => funcOf([], [Type$type], false))();
var $t8 = /* @__PURE__ */ (() => funcOf([tInt], [StructField$type], false))();
var $t9 = /* @__PURE__ */ (() => funcOf([$t2], [StructField$type], false))();
var $t10 = /* @__PURE__ */ (() => funcOf([tString], [StructField$type, tBool], false))();
var $t11 = /* @__PURE__ */ (() => funcOf([tString], [tBool], false))();
var $t122 = /* @__PURE__ */ (() => funcOf([$t11], [StructField$type, tBool], false))();
var $t132 = /* @__PURE__ */ (() => Seq$type(StructField$type))();
var $t142 = /* @__PURE__ */ (() => funcOf([], [$t132], false))();
var $t152 = /* @__PURE__ */ (() => funcOf([tInt], [Type$type], false))();
var $t16 = /* @__PURE__ */ (() => Seq$type(Type$type))();
var $t17 = /* @__PURE__ */ (() => funcOf([], [$t16], false))();
var $t18 = /* @__PURE__ */ (() => funcOf([], [Kind$type], false))();
var $t19 = /* @__PURE__ */ (() => funcOf([tInt], [Method$type], false))();
var $t20 = /* @__PURE__ */ (() => funcOf([tString], [Method$type, tBool], false))();
var $t21 = /* @__PURE__ */ (() => Seq$type(Method$type))();
var $t22 = /* @__PURE__ */ (() => funcOf([], [$t21], false))();
var $t23 = /* @__PURE__ */ (() => funcOf([tComplex128], [tBool], false))();
var $t24 = /* @__PURE__ */ (() => funcOf([tFloat64], [tBool], false))();
var $t25 = /* @__PURE__ */ (() => funcOf([tInt64], [tBool], false))();
var $t26 = /* @__PURE__ */ (() => funcOf([tUint64], [tBool], false))();
var $t27 = /* @__PURE__ */ (() => funcOf([], [tUintptr], false))();
var $t28 = /* @__PURE__ */ (() => ptrTo(rtype$type))();
var $t29 = /* @__PURE__ */ (() => funcOf([], [$t28], false))();
var $t30 = /* @__PURE__ */ (() => interfaceOf([{ name: "Align", pkgPath: "", type: $t32 }, { name: "AssignableTo", pkgPath: "", type: $t4 }, { name: "Bits", pkgPath: "", type: $t32 }, { name: "CanSeq", pkgPath: "", type: $t5 }, { name: "CanSeq2", pkgPath: "", type: $t5 }, { name: "ChanDir", pkgPath: "", type: $t6 }, { name: "Comparable", pkgPath: "", type: $t5 }, { name: "ConvertibleTo", pkgPath: "", type: $t4 }, { name: "Elem", pkgPath: "", type: $t7 }, { name: "Field", pkgPath: "", type: $t8 }, { name: "FieldAlign", pkgPath: "", type: $t32 }, { name: "FieldByIndex", pkgPath: "", type: $t9 }, { name: "FieldByName", pkgPath: "", type: $t10 }, { name: "FieldByNameFunc", pkgPath: "", type: $t122 }, { name: "Fields", pkgPath: "", type: $t142 }, { name: "Implements", pkgPath: "", type: $t4 }, { name: "In", pkgPath: "", type: $t152 }, { name: "Ins", pkgPath: "", type: $t17 }, { name: "IsVariadic", pkgPath: "", type: $t5 }, { name: "Key", pkgPath: "", type: $t7 }, { name: "Kind", pkgPath: "", type: $t18 }, { name: "Len", pkgPath: "", type: $t32 }, { name: "Method", pkgPath: "", type: $t19 }, { name: "MethodByName", pkgPath: "", type: $t20 }, { name: "Methods", pkgPath: "", type: $t22 }, { name: "Name", pkgPath: "", type: $t12 }, { name: "NumField", pkgPath: "", type: $t32 }, { name: "NumIn", pkgPath: "", type: $t32 }, { name: "NumMethod", pkgPath: "", type: $t32 }, { name: "NumOut", pkgPath: "", type: $t32 }, { name: "Out", pkgPath: "", type: $t152 }, { name: "Outs", pkgPath: "", type: $t17 }, { name: "OverflowComplex", pkgPath: "", type: $t23 }, { name: "OverflowFloat", pkgPath: "", type: $t24 }, { name: "OverflowInt", pkgPath: "", type: $t25 }, { name: "OverflowUint", pkgPath: "", type: $t26 }, { name: "PkgPath", pkgPath: "", type: $t12 }, { name: "Size", pkgPath: "", type: $t27 }, { name: "String", pkgPath: "", type: $t12 }, { name: "common", pkgPath: "reflect", type: $t29 }]))();
var $t31 = /* @__PURE__ */ (() => funcOf([], [], false))();
var $t322 = /* @__PURE__ */ (() => arrayOf($t31, 0))();
var $t41 = /* @__PURE__ */ (() => ptrTo(ValueError$type))();
var $t44 = /* @__PURE__ */ (() => ptrTo(Type$type))();
flushTypes();
function Kind$String(k) {
  if (k < ucmp(kindNames === null ? 0 : kindNames.$length)) {
    return kindNames !== null && k >= 0 && k < kindNames.$length ? kindNames.$array[kindNames.$offset + k] : index(kindNames, k);
  }
  return "kind" + Itoa2(k);
}
function rtype$common(t) {
  return t;
}
function rtype$Kind(t) {
  return typeKind(t);
}
function rtype$String(t) {
  return typeString(t);
}
function rtype$Comparable(t) {
  return typeComparable(t);
}
function rtype$Len(t) {
  rtype$mustBe(t, "Len", 17);
  return typeLen(t);
}
function rtype$NumField(t) {
  rtype$mustBe(t, "NumField", 25);
  return typeNumField(t);
}
function rtype$mustBe(t, method, k) {
  if (!(rtype$Kind(t) === k)) {
    panic(new Iface(tString, "reflect: " + method + " of non-" + Kind$String(k) + " type " + rtype$String(t)));
  }
}
function rtype$Elem(t) {
  {
    switch (rtype$Kind(t)) {
      case 17:
      case 18:
      case 21:
      case 22:
      case 23: {
        return toType(typeElem(t));
      }
    }
  }
  panic(new Iface(tString, "reflect: Elem of invalid type " + rtype$String(t)));
}
function rtype$Field(t, i) {
  rtype$mustBe(t, "Field", 25);
  if (i < 0 || i >= rtype$NumField(t)) {
    panic(new Iface(tString, "reflect: Field index out of bounds"));
  }
  const $1 = typeField(t, i);
  let name = $1;
  let pkgPath = $R.r1;
  let ft = $R.r2;
  let tag = $R.r3;
  let embedded = $R.r4;
  let offset = $R.r5;
  return new StructField(name, pkgPath, toType(ft), tag, offset, sliceLit([i]), embedded);
}
function toType(t) {
  if (t === null) {
    return null;
  }
  return ptrIface($t28, t);
}
function TypeOf2(i) {
  return toType(ifaceType(i));
}
function registerTypeOf2(a0, a1) {
  return native$reflect$registerTypeOf(a0, a1);
}
function flag$ro(f) {
  if (!((f & 96) === 0)) {
    return 32;
  }
  return 0;
}
function ValueError$Error(e) {
  if (e.Kind === 0) {
    return "reflect: call of " + e.Method + " on zero Value";
  }
  return "reflect: call of " + e.Method + " on " + Kind$String(e.Kind) + " Value";
}
function Value$get(v) {
  if (!((v.flag & 256) === 0)) {
    return load2(v.typ, v.ptr);
  }
  return v.ptr;
}
function Value$mustBe(v, method, k) {
  if (!(Value$Kind(v) === k)) {
    panic(ptrIface($t41, new ValueError("reflect.Value." + method, Value$Kind(v))));
  }
}
function Value$Kind(v) {
  v = v.$clone();
  if (v.typ === null) {
    return 0;
  }
  return rtype$Kind(v.typ);
}
function Value$Type2(v) {
  if (v.typ === null) {
    panic(ptrIface($t41, new ValueError("reflect.Value.Type", 0)));
  }
  return ptrIface($t28, v.typ);
}
function Value$String(v) {
  if (Value$Kind(v) === 24) {
    return asString(Value$get(v));
  }
  if (Value$Kind(v) === 0) {
    return "<invalid Value>";
  }
  return "<" + ($ir$1 = Value$Type2(v), $ir$1.$String($ir$1)) + " Value>";
  var $ir$1;
}
function Value$Len(v) {
  v = v.$clone();
  {
    let k = Value$Kind(v);
    switch (k) {
      case 17:
      case 18:
      case 21:
      case 23:
      case 24: {
        return length(v.typ, Value$get(v));
      }
      case 22:
        {
          if (($ir$1 = rtype$Elem(v.typ), $ir$1.$Kind($ir$1)) === 17) {
            return $ir$1 = rtype$Elem(v.typ), $ir$1.$Len($ir$1);
          }
        }
        break;
    }
  }
  panic(ptrIface($t41, new ValueError("reflect.Value.Len", Value$Kind(v))));
  var $ir$1;
}
function Value$IsNil2(v) {
  {
    let k = Value$Kind(v);
    switch (k) {
      case 18:
      case 19:
      case 21:
      case 22:
      case 26:
      case 20:
      case 23: {
        if (!((v.flag & 512) === 0)) {
          return false;
        }
        return isNil(Value$get(v));
      }
    }
  }
  panic(ptrIface($t41, new ValueError("reflect.Value.IsNil", Value$Kind(v))));
}
function Value$Comparable(v) {
  v = v.$clone();
  {
    switch (Value$Kind(v)) {
      case 0: {
        return false;
      }
      case 17: {
        for (let i = 0, $1 = Value$Len(v); i < $1; i++) {
          if (!Value$Comparable(Value$Index(v, i))) {
            return false;
          }
        }
        return true;
      }
      case 20: {
        return Value$IsNil2(v) || Value$Comparable(Value$Elem2(v));
      }
      case 25: {
        for (let i$1 = 0, $2 = Value$NumField(v); i$1 < $2; i$1++) {
          if (!Value$Comparable(Value$Field(v, i$1))) {
            return false;
          }
        }
        return true;
      }
    }
  }
  return rtype$Comparable(v.typ);
}
function Value$Elem2(v) {
  {
    let k = Value$Kind(v);
    switch (k) {
      case 20: {
        let i = asIface(Value$get(v));
        if (i === null) {
          return new Value(null, null, 0);
        }
        return new Value(ifaceType(i), ifaceValue(i), flag$ro(v.flag));
      }
      case 22: {
        let p = Value$get(v);
        if (isNil(p)) {
          return new Value(null, null, 0);
        }
        return new Value(typeElem(v.typ), p, or64(flag$ro(v.flag), 256));
      }
    }
  }
  panic(ptrIface($t41, new ValueError("reflect.Value.Elem", Value$Kind(v))));
}
function Value$NumField(v) {
  Value$mustBe(v, "NumField", 25);
  return typeNumField(v.typ);
}
function Value$Field(v, i) {
  Value$mustBe(v, "Field", 25);
  if (ucmp(i) >= ucmp(typeNumField(v.typ))) {
    panic(new Iface(tString, "reflect: Field index out of range"));
  }
  const $1 = typeField(v.typ, i);
  let name = $1;
  let pkgPath = $R.r1;
  let ft = $R.r2;
  let embedded = $R.r4;
  let fl = v.flag & 288;
  if (!(pkgPath === "")) {
    if (embedded) {
      fl = or64(fl, 64);
    } else {
      fl = or64(fl, 32);
    }
  }
  if (!((v.flag & 256) === 0)) {
    return new Value(ft, fieldAddr(v.typ, v.ptr, i), fl);
  }
  return new Value(ft, fieldValue(v.typ, v.ptr, i), fl);
}
function Value$Index(v, i) {
  v = v.$clone();
  {
    switch (Value$Kind(v)) {
      case 17: {
        let n = rtype$Len(v.typ);
        if (ucmp(i) >= ucmp(n)) {
          panic(new Iface(tString, "reflect: array index out of range"));
        }
        let et = typeElem(v.typ);
        if (!((v.flag & 256) === 0)) {
          return new Value(et, elemAddr(v.typ, v.ptr, i), v.flag & 352);
        }
        return new Value(et, elemValue(v.typ, v.ptr, i), v.flag & 96);
      }
      case 23: {
        let s = Value$get(v);
        if (ucmp(i) >= ucmp(length(v.typ, s))) {
          panic(new Iface(tString, "reflect: slice index out of range"));
        }
        return new Value(typeElem(v.typ), elemAddr(v.typ, s, i), or64(flag$ro(v.flag), 256));
      }
      case 24: {
        let s$1 = asString(Value$get(v));
        if (ucmp(i) >= ucmp(s$1.length)) {
          panic(new Iface(tString, "reflect: string index out of range"));
        }
        return new Value(uint8Type, fromUint8(i >= 0 && i < s$1.length ? s$1.charCodeAt(i) : strIndex(s$1, i)), flag$ro(v.flag));
      }
    }
  }
  panic(ptrIface($t41, new ValueError("reflect.Value.Index", Value$Kind(v))));
}
function ifaceType(a0) {
  return native$reflect$ifaceType(a0);
}
function ifaceValue(a0) {
  return native$reflect$ifaceValue(a0);
}
function asIface(a0) {
  return native$reflect$asIface(a0);
}
function typeKind(a0) {
  return native$reflect$typeKind(a0);
}
function typeString(a0) {
  return native$reflect$typeString(a0);
}
function typeComparable(a0) {
  return native$reflect$typeComparable(a0);
}
function typeElem(a0) {
  return native$reflect$typeElem(a0);
}
function typeLen(a0) {
  return native$reflect$typeLen(a0);
}
function typeNumField(a0) {
  return native$reflect$typeNumField(a0);
}
function typeField(a0, a1) {
  return untuple(native$reflect$typeField(a0, a1));
}
function load2(a0, a1) {
  return native$reflect$load(a0, a1);
}
function isNil(a0) {
  return native$reflect$isNil(a0);
}
function length(a0, a1) {
  return native$reflect$length(a0, a1);
}
function fieldAddr(a0, a1, a2) {
  return native$reflect$fieldAddr(a0, a1, a2);
}
function fieldValue(a0, a1, a2) {
  return native$reflect$fieldValue(a0, a1, a2);
}
function elemAddr(a0, a1, a2) {
  return native$reflect$elemAddr(a0, a1, a2);
}
function elemValue(a0, a1, a2) {
  return native$reflect$elemValue(a0, a1, a2);
}
function asString(a0) {
  return native$reflect$asString(a0);
}
function fromUint8(a0) {
  return native$reflect$fromUint8(a0);
}
var goesmTypeOf = false;
var kindNames = /* @__PURE__ */ (() => sliceLit(["invalid", "bool", "int", "int8", "int16", "int32", "int64", "uint", "uint8", "uint16", "uint32", "uint64", "uintptr", "float32", "float64", "complex64", "complex128", "array", "chan", "func", "interface", "map", "ptr", "slice", "string", "struct", "unsafe.Pointer"]))();
goesmTypeOf = registerTypeOf2((ptr) => {
  return $ir$1 = TypeOf2(ptr), $ir$1.$Elem($ir$1);
  var $ir$1;
}, new Iface($t44, null));
var uint8Type = /* @__PURE__ */ (() => ($ir = TypeOf2(new Iface(tUint8, 0)), $ir["$reflect.common"]($ir)))();

// slices.ts
flushTypes();

// internal/fmtsort.ts
flushTypes();

// sync.ts
flushTypes();

// io.ts
flushTypes();

// path.ts
flushTypes();

// syscall/js.ts
var Type$$box = class {
  constructor(t, v) {
    this.t = t;
    this.v = v;
  }
};
var Type$$pbox = class {
  constructor(t, v) {
    this.t = t;
    this.v = v;
  }
};
var Value2 = class _Value {
  constructor($$blank0, $ref) {
    this.$blank0 = $$blank0;
    this.ref = $ref;
  }
  $clone($t) {
    return new _Value(this.$blank0, this.ref);
  }
  $set(o, $t) {
    this.ref = o.ref;
  }
};
var ValueError2 = class _ValueError {
  constructor($Method, $Type) {
    this.Method = $Method;
    this.Type = $Type;
  }
  $clone($t) {
    return new _ValueError(this.Method, this.Type);
  }
  $set(o, $t) {
    this.Method = o.Method;
    this.Type = o.Type;
  }
};
var Type$type2 = /* @__PURE__ */ defined("syscall/js", "Type", () => {
  setUnderlying(Type$type2, tInt, void 0);
  addMethods(Type$type2, {
    "String": [Type$String, $t110]
  });
  addMethods(ptrTo(Type$type2), {
    "String": [(r) => Type$String(derefMethod(r, "value method syscall/js.Type.String called using nil *Type pointer").v), $t110]
  });
  setBox(Type$type2, Type$$box, 0);
  setBox(ptrTo(Type$type2), Type$$pbox, 0);
});
var ValueError$type2 = /* @__PURE__ */ defined("syscall/js", "ValueError", () => {
  setUnderlying(ValueError$type2, structOf([["Method", tString], ["Type", Type$type2]], ValueError2), ValueError2);
  addMethods(ptrTo(ValueError$type2), {
    "Error": [ValueError$Error2, $t110]
  });
  setBox(ptrTo(ValueError$type2), ValueError2, 2);
});
var $t110 = /* @__PURE__ */ (() => funcOf([], [tString], false))();
var $t72 = /* @__PURE__ */ (() => ptrTo(ValueError$type2))();
flushTypes();
function makeValue(r) {
  return new Value2(noElems, r);
}
function Value$IsUndefined(v) {
  return v.ref === null;
}
function Global() {
  return makeValue(globalRef());
}
function Type$String(t) {
  {
    switch (t) {
      case 0: {
        return "undefined";
      }
      case 1: {
        return "null";
      }
      case 2: {
        return "boolean";
      }
      case 3: {
        return "number";
      }
      case 4: {
        return "string";
      }
      case 5: {
        return "symbol";
      }
      case 6: {
        return "object";
      }
      case 7: {
        return "function";
      }
      default:
        {
          panic(new Iface(tString, "bad type"));
        }
        break;
    }
  }
}
function Type$hasProperties(t) {
  return !(t === 0) && !(t === 1);
}
function Value$Type3(v) {
  return valueType(v.ref);
}
function Value$getJS(v, p) {
  {
    let vType = Value$Type3(v);
    if (!Type$hasProperties(vType)) {
      panic(ptrIface($t72, new ValueError2("Value.Get", vType)));
    }
  }
  return makeValue(valueGetJS(v.ref, p));
}
function Value$float(v, method) {
  {
    let t = Value$Type3(v);
    if (!(t === 3)) {
      panic(ptrIface($t72, new ValueError2(method, t)));
    }
  }
  return valueFloat(v.ref);
}
function Value$Int2(v) {
  return trunc(Value$float(v, "Value.Int"));
}
function ValueError$Error2(e) {
  return "syscall/js: call of " + e.Method + " on " + Type$String(e.Type);
}
function globalRef() {
  return native$syscall$js$globalRef();
}
function valueType(a0) {
  return native$syscall$js$valueType(a0);
}
function valueGetJS(a0, a1) {
  return native$syscall$js$valueGetJS(a0, a1);
}
function valueFloat(a0) {
  return native$syscall$js$valueFloat(a0);
}

// syscall.ts
flushTypes();
function runtime_envs() {
  return native$syscall$runtime_envs();
}
function $init20() {
  let oDir = Value$getJS(constants, "O_DIRECTORY");
  if (!Value$IsUndefined(oDir)) {
    nodeDIRECTORY = Value$Int2(oDir);
  }
}
function host(name) {
  let v = new Value2(noElems, null);
  hostValue(v, name);
  return v.$clone();
}
function hostValue(a0, a1) {
  return native$syscall$hostValue(a0, a1);
}
var constants = /* @__PURE__ */ (() => new Value2(noElems, null))();
var envs = null;
var jsFS = /* @__PURE__ */ (() => new Value2(noElems, null))();
var jsPath = /* @__PURE__ */ (() => new Value2(noElems, null))();
var jsProcess = /* @__PURE__ */ (() => new Value2(noElems, null))();
var nodeAPPEND = 0;
var nodeCREATE = 0;
var nodeEXCL = 0;
var nodeRDWR = 0;
var nodeTRUNC = 0;
var nodeWRONLY = 0;
var uint8Array = /* @__PURE__ */ (() => new Value2(noElems, null))();
envs = runtime_envs();
Value$getJS(Global(), "process");
Value$getJS(Global(), "path");
Value$getJS(Global(), "fs");
uint8Array = Value$getJS(Global(), "Uint8Array");
var nodeDIRECTORY = /* @__PURE__ */ (() => -1)();
jsProcess = host("process");
jsPath = host("path");
jsFS = host("fs");
constants = Value$getJS(jsFS, "constants");
nodeWRONLY = Value$Int2(Value$getJS(constants, "O_WRONLY"));
nodeRDWR = Value$Int2(Value$getJS(constants, "O_RDWR"));
nodeCREATE = Value$Int2(Value$getJS(constants, "O_CREAT"));
nodeTRUNC = Value$Int2(Value$getJS(constants, "O_TRUNC"));
nodeAPPEND = Value$Int2(Value$getJS(constants, "O_APPEND"));
nodeEXCL = Value$Int2(Value$getJS(constants, "O_EXCL"));
$init20();

// time.ts
flushTypes();

// io/fs.ts
flushTypes();

// internal/filepathlite.ts
flushTypes();

// sync/atomic.ts
flushTypes();

// internal/poll.ts
flushTypes();

// internal/testlog.ts
flushTypes();

// os.ts
flushTypes();

// fmt.ts
flushTypes();
function printStd(fd, s) {
  let n = 0;
  let err = null;
  {
    let msg = writeStd2(fd, s);
    if (!(msg === "")) {
      let name = "/dev/stdout";
      if (fd === 2) {
        name = "/dev/stderr";
      }
      const $1 = 0;
      const $2 = New("write " + name + ": " + msg);
      n = $1;
      err = $2;
      return $R.r1 = err, n;
    }
  }
  const $3 = s.length;
  const $4 = null;
  n = $3;
  err = $4;
  return $R.r1 = err, n;
}
function writeStd2(a0, a1) {
  return native$fmt$writeStd(a0, a1);
}


{
async function load(){return Play}
const play=document.querySelector('button'),stop=document.querySelector('#cancel'),out=document.querySelector('output');
let active;
function reset(){active=null;play.disabled=false;stop.disabled=true}
function cancel(){if(active){const old=active;reset();old.abort()}}
stop.onclick=cancel;
addEventListener('pagehide',cancel);
out.textContent=Open();
play.onclick=async()=>{
 if(active)return;
 const ticket=active=new AbortController();
 play.disabled=true;stop.disabled=false;
 try{
  const task=await load(ticket.signal);
  if(ticket===active)out.textContent=task();
 }catch(e){if(ticket===active)out.textContent='Unable to load. Retry Play.'}
 finally{if(ticket===active)reset()}
};
reset();
}
