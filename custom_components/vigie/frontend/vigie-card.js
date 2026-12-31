/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const re = globalThis, me = re.ShadowRoot && (re.ShadyCSS === void 0 || re.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, be = Symbol(), Te = /* @__PURE__ */ new WeakMap();
let tt = class {
  constructor(e, t, s) {
    if (this._$cssResult$ = !0, s !== be) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (me && e === void 0) {
      const s = t !== void 0 && t.length === 1;
      s && (e = Te.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && Te.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const $t = (r) => new tt(typeof r == "string" ? r : r + "", void 0, be), ie = (r, ...e) => {
  const t = r.length === 1 ? r[0] : e.reduce((s, i, a) => s + ((o) => {
    if (o._$cssResult$ === !0) return o.cssText;
    if (typeof o == "number") return o;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + o + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(i) + r[a + 1], r[0]);
  return new tt(t, r, be);
}, wt = (r, e) => {
  if (me) r.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const s = document.createElement("style"), i = re.litNonce;
    i !== void 0 && s.setAttribute("nonce", i), s.textContent = t.cssText, r.appendChild(s);
  }
}, Ve = me ? (r) => r : (r) => r instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const s of e.cssRules) t += s.cssText;
  return $t(t);
})(r) : r;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: kt, defineProperty: _t, getOwnPropertyDescriptor: At, getOwnPropertyNames: Ct, getOwnPropertySymbols: Lt, getPrototypeOf: Ht } = Object, le = globalThis, Se = le.trustedTypes, Mt = Se ? Se.emptyScript : "", Tt = le.reactiveElementPolyfillSupport, J = (r, e) => r, oe = { toAttribute(r, e) {
  switch (e) {
    case Boolean:
      r = r ? Mt : null;
      break;
    case Object:
    case Array:
      r = r == null ? r : JSON.stringify(r);
  }
  return r;
}, fromAttribute(r, e) {
  let t = r;
  switch (e) {
    case Boolean:
      t = r !== null;
      break;
    case Number:
      t = r === null ? null : Number(r);
      break;
    case Object:
    case Array:
      try {
        t = JSON.parse(r);
      } catch {
        t = null;
      }
  }
  return t;
} }, ye = (r, e) => !kt(r, e), Ee = { attribute: !0, type: String, converter: oe, reflect: !1, useDefault: !1, hasChanged: ye };
Symbol.metadata ??= Symbol("metadata"), le.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let I = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = Ee) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const s = Symbol(), i = this.getPropertyDescriptor(e, s, t);
      i !== void 0 && _t(this.prototype, e, i);
    }
  }
  static getPropertyDescriptor(e, t, s) {
    const { get: i, set: a } = At(this.prototype, e) ?? { get() {
      return this[t];
    }, set(o) {
      this[t] = o;
    } };
    return { get: i, set(o) {
      const n = i?.call(this);
      a?.call(this, o), this.requestUpdate(e, n, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? Ee;
  }
  static _$Ei() {
    if (this.hasOwnProperty(J("elementProperties"))) return;
    const e = Ht(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(J("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(J("properties"))) {
      const t = this.properties, s = [...Ct(t), ...Lt(t)];
      for (const i of s) this.createProperty(i, t[i]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [s, i] of t) this.elementProperties.set(s, i);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, s] of this.elementProperties) {
      const i = this._$Eu(t, s);
      i !== void 0 && this._$Eh.set(i, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const s = new Set(e.flat(1 / 0).reverse());
      for (const i of s) t.unshift(Ve(i));
    } else e !== void 0 && t.push(Ve(e));
    return t;
  }
  static _$Eu(e, t) {
    const s = t.attribute;
    return s === !1 ? void 0 : typeof s == "string" ? s : typeof e == "string" ? e.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((e) => this.enableUpdating = e), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((e) => e(this));
  }
  addController(e) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(e), this.renderRoot !== void 0 && this.isConnected && e.hostConnected?.();
  }
  removeController(e) {
    this._$EO?.delete(e);
  }
  _$E_() {
    const e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
    for (const s of t.keys()) this.hasOwnProperty(s) && (e.set(s, this[s]), delete this[s]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return wt(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, s) {
    this._$AK(e, s);
  }
  _$ET(e, t) {
    const s = this.constructor.elementProperties.get(e), i = this.constructor._$Eu(e, s);
    if (i !== void 0 && s.reflect === !0) {
      const a = (s.converter?.toAttribute !== void 0 ? s.converter : oe).toAttribute(t, s.type);
      this._$Em = e, a == null ? this.removeAttribute(i) : this.setAttribute(i, a), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const s = this.constructor, i = s._$Eh.get(e);
    if (i !== void 0 && this._$Em !== i) {
      const a = s.getPropertyOptions(i), o = typeof a.converter == "function" ? { fromAttribute: a.converter } : a.converter?.fromAttribute !== void 0 ? a.converter : oe;
      this._$Em = i;
      const n = o.fromAttribute(t, a.type);
      this[i] = n ?? this._$Ej?.get(i) ?? n, this._$Em = null;
    }
  }
  requestUpdate(e, t, s, i = !1, a) {
    if (e !== void 0) {
      const o = this.constructor;
      if (i === !1 && (a = this[e]), s ??= o.getPropertyOptions(e), !((s.hasChanged ?? ye)(a, t) || s.useDefault && s.reflect && a === this._$Ej?.get(e) && !this.hasAttribute(o._$Eu(e, s)))) return;
      this.C(e, t, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: s, reflect: i, wrapped: a }, o) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, o ?? t ?? this[e]), a !== !0 || o !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (t = void 0), this._$AL.set(e, t)), i === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (t) {
      Promise.reject(t);
    }
    const e = this.scheduleUpdate();
    return e != null && await e, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [i, a] of this._$Ep) this[i] = a;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [i, a] of s) {
        const { wrapped: o } = a, n = this[i];
        o !== !0 || this._$AL.has(i) || n === void 0 || this.C(i, void 0, a, n);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((s) => s.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (s) {
      throw e = !1, this._$EM(), s;
    }
    e && this._$AE(t);
  }
  willUpdate(e) {
  }
  _$AE(e) {
    this._$EO?.forEach((t) => t.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
  }
  _$EM() {
    this._$AL = /* @__PURE__ */ new Map(), this.isUpdatePending = !1;
  }
  get updateComplete() {
    return this.getUpdateComplete();
  }
  getUpdateComplete() {
    return this._$ES;
  }
  shouldUpdate(e) {
    return !0;
  }
  update(e) {
    this._$Eq &&= this._$Eq.forEach((t) => this._$ET(t, this[t])), this._$EM();
  }
  updated(e) {
  }
  firstUpdated(e) {
  }
};
I.elementStyles = [], I.shadowRootOptions = { mode: "open" }, I[J("elementProperties")] = /* @__PURE__ */ new Map(), I[J("finalized")] = /* @__PURE__ */ new Map(), Tt?.({ ReactiveElement: I }), (le.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const xe = globalThis, De = (r) => r, ne = xe.trustedTypes, Pe = ne ? ne.createPolicy("lit-html", { createHTML: (r) => r }) : void 0, it = "$lit$", S = `lit$${Math.random().toFixed(9).slice(2)}$`, st = "?" + S, Vt = `<${st}>`, F = document, Q = () => F.createComment(""), ee = (r) => r === null || typeof r != "object" && typeof r != "function", $e = Array.isArray, St = (r) => $e(r) || typeof r?.[Symbol.iterator] == "function", ce = `[ 	
\f\r]`, q = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, Oe = /-->/g, Re = />/g, O = RegExp(`>|${ce}(?:([^\\s"'>=/]+)(${ce}*=${ce}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Ue = /'/g, ze = /"/g, rt = /^(?:script|style|textarea|title)$/i, at = (r) => (e, ...t) => ({ _$litType$: r, strings: e, values: t }), d = at(1), Et = at(2), N = Symbol.for("lit-noChange"), h = Symbol.for("lit-nothing"), Fe = /* @__PURE__ */ new WeakMap(), z = F.createTreeWalker(F, 129);
function ot(r, e) {
  if (!$e(r) || !r.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return Pe !== void 0 ? Pe.createHTML(e) : e;
}
const Dt = (r, e) => {
  const t = r.length - 1, s = [];
  let i, a = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", o = q;
  for (let n = 0; n < t; n++) {
    const l = r[n];
    let p, u, c = -1, g = 0;
    for (; g < l.length && (o.lastIndex = g, u = o.exec(l), u !== null); ) g = o.lastIndex, o === q ? u[1] === "!--" ? o = Oe : u[1] !== void 0 ? o = Re : u[2] !== void 0 ? (rt.test(u[2]) && (i = RegExp("</" + u[2], "g")), o = O) : u[3] !== void 0 && (o = O) : o === O ? u[0] === ">" ? (o = i ?? q, c = -1) : u[1] === void 0 ? c = -2 : (c = o.lastIndex - u[2].length, p = u[1], o = u[3] === void 0 ? O : u[3] === '"' ? ze : Ue) : o === ze || o === Ue ? o = O : o === Oe || o === Re ? o = q : (o = O, i = void 0);
    const b = o === O && r[n + 1].startsWith("/>") ? " " : "";
    a += o === q ? l + Vt : c >= 0 ? (s.push(p), l.slice(0, c) + it + l.slice(c) + S + b) : l + S + (c === -2 ? n : b);
  }
  return [ot(r, a + (r[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class te {
  constructor({ strings: e, _$litType$: t }, s) {
    let i;
    this.parts = [];
    let a = 0, o = 0;
    const n = e.length - 1, l = this.parts, [p, u] = Dt(e, t);
    if (this.el = te.createElement(p, s), z.currentNode = this.el.content, t === 2 || t === 3) {
      const c = this.el.content.firstChild;
      c.replaceWith(...c.childNodes);
    }
    for (; (i = z.nextNode()) !== null && l.length < n; ) {
      if (i.nodeType === 1) {
        if (i.hasAttributes()) for (const c of i.getAttributeNames()) if (c.endsWith(it)) {
          const g = u[o++], b = i.getAttribute(c).split(S), y = /([.?@])?(.*)/.exec(g);
          l.push({ type: 1, index: a, name: y[2], strings: b, ctor: y[1] === "." ? Ot : y[1] === "?" ? Rt : y[1] === "@" ? Ut : de }), i.removeAttribute(c);
        } else c.startsWith(S) && (l.push({ type: 6, index: a }), i.removeAttribute(c));
        if (rt.test(i.tagName)) {
          const c = i.textContent.split(S), g = c.length - 1;
          if (g > 0) {
            i.textContent = ne ? ne.emptyScript : "";
            for (let b = 0; b < g; b++) i.append(c[b], Q()), z.nextNode(), l.push({ type: 2, index: ++a });
            i.append(c[g], Q());
          }
        }
      } else if (i.nodeType === 8) if (i.data === st) l.push({ type: 2, index: a });
      else {
        let c = -1;
        for (; (c = i.data.indexOf(S, c + 1)) !== -1; ) l.push({ type: 7, index: a }), c += S.length - 1;
      }
      a++;
    }
  }
  static createElement(e, t) {
    const s = F.createElement("template");
    return s.innerHTML = e, s;
  }
}
function B(r, e, t = r, s) {
  if (e === N) return e;
  let i = s !== void 0 ? t._$Co?.[s] : t._$Cl;
  const a = ee(e) ? void 0 : e._$litDirective$;
  return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(r), i._$AT(r, t, s)), s !== void 0 ? (t._$Co ??= [])[s] = i : t._$Cl = i), i !== void 0 && (e = B(r, i._$AS(r, e.values), i, s)), e;
}
class Pt {
  constructor(e, t) {
    this._$AV = [], this._$AN = void 0, this._$AD = e, this._$AM = t;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(e) {
    const { el: { content: t }, parts: s } = this._$AD, i = (e?.creationScope ?? F).importNode(t, !0);
    z.currentNode = i;
    let a = z.nextNode(), o = 0, n = 0, l = s[0];
    for (; l !== void 0; ) {
      if (o === l.index) {
        let p;
        l.type === 2 ? p = new Z(a, a.nextSibling, this, e) : l.type === 1 ? p = new l.ctor(a, l.name, l.strings, this, e) : l.type === 6 && (p = new zt(a, this, e)), this._$AV.push(p), l = s[++n];
      }
      o !== l?.index && (a = z.nextNode(), o++);
    }
    return z.currentNode = F, i;
  }
  p(e) {
    let t = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, t), t += s.strings.length - 2) : s._$AI(e[t])), t++;
  }
}
class Z {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, s, i) {
    this.type = 2, this._$AH = h, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = s, this.options = i, this._$Cv = i?.isConnected ?? !0;
  }
  get parentNode() {
    let e = this._$AA.parentNode;
    const t = this._$AM;
    return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(e, t = this) {
    e = B(this, e, t), ee(e) ? e === h || e == null || e === "" ? (this._$AH !== h && this._$AR(), this._$AH = h) : e !== this._$AH && e !== N && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : St(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== h && ee(this._$AH) ? this._$AA.nextSibling.data = e : this.T(F.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: s } = e, i = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = te.createElement(ot(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === i) this._$AH.p(t);
    else {
      const a = new Pt(i, this), o = a.u(this.options);
      a.p(t), this.T(o), this._$AH = a;
    }
  }
  _$AC(e) {
    let t = Fe.get(e.strings);
    return t === void 0 && Fe.set(e.strings, t = new te(e)), t;
  }
  k(e) {
    $e(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let s, i = 0;
    for (const a of e) i === t.length ? t.push(s = new Z(this.O(Q()), this.O(Q()), this, this.options)) : s = t[i], s._$AI(a), i++;
    i < t.length && (this._$AR(s && s._$AB.nextSibling, i), t.length = i);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const s = De(e).nextSibling;
      De(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class de {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, s, i, a) {
    this.type = 1, this._$AH = h, this._$AN = void 0, this.element = e, this.name = t, this._$AM = i, this.options = a, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = h;
  }
  _$AI(e, t = this, s, i) {
    const a = this.strings;
    let o = !1;
    if (a === void 0) e = B(this, e, t, 0), o = !ee(e) || e !== this._$AH && e !== N, o && (this._$AH = e);
    else {
      const n = e;
      let l, p;
      for (e = a[0], l = 0; l < a.length - 1; l++) p = B(this, n[s + l], t, l), p === N && (p = this._$AH[l]), o ||= !ee(p) || p !== this._$AH[l], p === h ? e = h : e !== h && (e += (p ?? "") + a[l + 1]), this._$AH[l] = p;
    }
    o && !i && this.j(e);
  }
  j(e) {
    e === h ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
let Ot = class extends de {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === h ? void 0 : e;
  }
};
class Rt extends de {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== h);
  }
}
class Ut extends de {
  constructor(e, t, s, i, a) {
    super(e, t, s, i, a), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = B(this, e, t, 0) ?? h) === N) return;
    const s = this._$AH, i = e === h && s !== h || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, a = e !== h && (s === h || i);
    i && this.element.removeEventListener(this.name, this, s), a && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class zt {
  constructor(e, t, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    B(this, e);
  }
}
const Ft = { I: Z }, Nt = xe.litHtmlPolyfillSupport;
Nt?.(te, Z), (xe.litHtmlVersions ??= []).push("3.3.3");
const It = (r, e, t) => {
  const s = t?.renderBefore ?? e;
  let i = s._$litPart$;
  if (i === void 0) {
    const a = t?.renderBefore ?? null;
    s._$litPart$ = i = new Z(e.insertBefore(Q(), a), a, void 0, t ?? {});
  }
  return i._$AI(r), i;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const we = globalThis;
let D = class extends I {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = It(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return N;
  }
};
D._$litElement$ = !0, D.finalized = !0, we.litElementHydrateSupport?.({ LitElement: D });
const jt = we.litElementPolyfillSupport;
jt?.({ LitElement: D });
(we.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Bt = { attribute: !0, type: String, converter: oe, reflect: !1, hasChanged: ye }, Zt = (r = Bt, e, t) => {
  const { kind: s, metadata: i } = t;
  let a = globalThis.litPropertyMetadata.get(i);
  if (a === void 0 && globalThis.litPropertyMetadata.set(i, a = /* @__PURE__ */ new Map()), s === "setter" && ((r = Object.create(r)).wrapped = !0), a.set(t.name, r), s === "accessor") {
    const { name: o } = t;
    return { set(n) {
      const l = e.get.call(this);
      e.set.call(this, n), this.requestUpdate(o, l, r, !0, n);
    }, init(n) {
      return n !== void 0 && this.C(o, void 0, r, n), n;
    } };
  }
  if (s === "setter") {
    const { name: o } = t;
    return function(n) {
      const l = this[o];
      e.call(this, n), this.requestUpdate(o, l, r, !0, n);
    };
  }
  throw Error("Unsupported decorator location: " + s);
};
function w(r) {
  return (e, t) => typeof t == "object" ? Zt(r, e, t) : ((s, i, a) => {
    const o = i.hasOwnProperty(a);
    return i.constructor.createProperty(a, s), o ? Object.getOwnPropertyDescriptor(i, a) : void 0;
  })(r, e, t);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function f(r) {
  return w({ ...r, state: !0, attribute: !1 });
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const qt = (r, e, t) => (t.configurable = !0, t.enumerable = !0, Reflect.decorate && typeof e != "object" && Object.defineProperty(r, e, t), t);
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function nt(r, e) {
  return (t, s, i) => {
    const a = (o) => o.renderRoot?.querySelector(r) ?? null;
    return qt(t, s, { get() {
      return a(this);
    } });
  };
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Kt = { CHILD: 2 }, Wt = (r) => (...e) => ({ _$litDirective$: r, values: e });
let Yt = class {
  constructor(e) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(e, t, s) {
    this._$Ct = e, this._$AM = t, this._$Ci = s;
  }
  _$AS(e, t) {
    return this.update(e, t);
  }
  update(e, t) {
    return this.render(...t);
  }
};
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { I: Gt } = Ft, Ne = (r) => r, Ie = () => document.createComment(""), K = (r, e, t) => {
  const s = r._$AA.parentNode, i = e === void 0 ? r._$AB : e._$AA;
  if (t === void 0) {
    const a = s.insertBefore(Ie(), i), o = s.insertBefore(Ie(), i);
    t = new Gt(a, o, r, r.options);
  } else {
    const a = t._$AB.nextSibling, o = t._$AM, n = o !== r;
    if (n) {
      let l;
      t._$AQ?.(r), t._$AM = r, t._$AP !== void 0 && (l = r._$AU) !== o._$AU && t._$AP(l);
    }
    if (a !== i || n) {
      let l = t._$AA;
      for (; l !== a; ) {
        const p = Ne(l).nextSibling;
        Ne(s).insertBefore(l, i), l = p;
      }
    }
  }
  return t;
}, R = (r, e, t = r) => (r._$AI(e, t), r), Jt = {}, Xt = (r, e = Jt) => r._$AH = e, Qt = (r) => r._$AH, pe = (r) => {
  r._$AR(), r._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const je = (r, e, t) => {
  const s = /* @__PURE__ */ new Map();
  for (let i = e; i <= t; i++) s.set(r[i], i);
  return s;
}, ei = Wt(class extends Yt {
  constructor(r) {
    if (super(r), r.type !== Kt.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(r, e, t) {
    let s;
    t === void 0 ? t = e : e !== void 0 && (s = e);
    const i = [], a = [];
    let o = 0;
    for (const n of r) i[o] = s ? s(n, o) : o, a[o] = t(n, o), o++;
    return { values: a, keys: i };
  }
  render(r, e, t) {
    return this.dt(r, e, t).values;
  }
  update(r, [e, t, s]) {
    const i = Qt(r), { values: a, keys: o } = this.dt(e, t, s);
    if (!Array.isArray(i)) return this.ut = o, a;
    const n = this.ut ??= [], l = [];
    let p, u, c = 0, g = i.length - 1, b = 0, y = a.length - 1;
    for (; c <= g && b <= y; ) if (i[c] === null) c++;
    else if (i[g] === null) g--;
    else if (n[c] === o[b]) l[b] = R(i[c], a[b]), c++, b++;
    else if (n[g] === o[y]) l[y] = R(i[g], a[y]), g--, y--;
    else if (n[c] === o[y]) l[y] = R(i[c], a[y]), K(r, l[y + 1], i[c]), c++, y--;
    else if (n[g] === o[b]) l[b] = R(i[g], a[b]), K(r, i[c], i[g]), g--, b++;
    else if (p === void 0 && (p = je(o, b, y), u = je(n, c, g)), p.has(n[c])) if (p.has(n[g])) {
      const k = u.get(o[b]), he = k !== void 0 ? i[k] : null;
      if (he === null) {
        const Me = K(r, i[c]);
        R(Me, a[b]), l[b] = Me;
      } else l[b] = R(he, a[b]), K(r, i[c], he), i[k] = null;
      b++;
    } else pe(i[g]), g--;
    else pe(i[c]), c++;
    for (; b <= y; ) {
      const k = K(r, l[y + 1]);
      R(k, a[b]), l[b++] = k;
    }
    for (; c <= g; ) {
      const k = i[c++];
      k !== null && pe(k);
    }
    return this.ut = o, Xt(r, l), N;
  }
});
class ti {
  constructor(e, t) {
    this.hass = e, this.diag = t;
  }
  async call(e) {
    const t = this.hass();
    if (!t) throw new Error("no connection");
    const s = performance.now();
    try {
      const i = await t.connection.sendMessagePromise(e);
      return this.diag.call({
        type: String(e.type),
        ms: Math.round(performance.now() - s),
        bytes: JSON.stringify(i ?? null).length,
        ok: !0
      }), i;
    } catch (i) {
      const a = i;
      throw this.diag.call({
        type: String(e.type),
        ms: Math.round(performance.now() - s),
        bytes: 0,
        ok: !1,
        code: a?.code
      }), i;
    }
  }
  config() {
    return this.call({ type: "vigie/config" });
  }
  events(e, t, s) {
    return this.call({
      type: "vigie/events",
      limit: t,
      ...ue(e),
      ...e.day_to ? { day_to: e.day_to } : {},
      ...s ? { before: s } : {}
    });
  }
  /** Fresh signed thumbnails for specific events. */
  refresh(e) {
    return this.call({ type: "vigie/events", keys: e });
  }
  event(e) {
    return this.call({ type: "vigie/event", key: e });
  }
  days(e, t, s) {
    return this.call(
      { type: "vigie/days", from: e, to: t, ...ue(s) }
    );
  }
  sign(e, t) {
    return this.call({ type: "vigie/sign", key: e, what: t });
  }
  async subscribe(e, t) {
    const s = this.hass();
    if (!s) throw new Error("no connection");
    return s.connection.subscribeMessage(t, { type: "vigie/subscribe", ...ue(e) });
  }
}
function ue(r) {
  return {
    ...r.locations.length ? { locations: r.locations } : {},
    ...r.types.length ? { types: r.types } : {}
  };
}
const ge = (r) => r.replace(/https?:\/\/\S+|\/api\/\S+|authSig=\S+|access_token\S*/g, "[url]").replace(/(?:\/[\w.-]+)+\/?(?=\s|$|['"),;])/g, (e) => e.split("/").length > 2 ? "[path]" : e).replace(/[^\s/'"]*?_\d{2}_\d{14}[^\s'",;)]*/g, "[file]");
class ii {
  constructor() {
    this.t0 = performance.now(), this.marks = {}, this.calls = [], this.errors = [], this.video = [], this.hevc = null, this.listeners = /* @__PURE__ */ new Set();
  }
  mark(e) {
    e in this.marks || (this.marks[e] = Math.round(performance.now() - this.t0)), this.changed();
  }
  call(e) {
    this.calls.push({ at: Date.now(), ...e }), this.calls.length > 30 && this.calls.shift(), this.changed();
  }
  error(e, t) {
    this.errors.push({ at: Date.now(), where: e, msg: ge(String(t?.message ?? t)) }), this.errors.length > 20 && this.errors.shift(), this.changed();
  }
  videoEvent(e, t, s) {
    this.video.push({ at: Date.now(), key: e, ev: t, detail: s ? ge(s) : void 0 }), this.video.length > 40 && this.video.shift(), this.changed();
  }
  onChange(e) {
    return this.listeners.add(e), () => this.listeners.delete(e);
  }
  changed() {
    for (const e of this.listeners) e();
  }
  report(e) {
    const t = (i) => new Date(i).toISOString().slice(11, 23), s = [
      "Vigie debug report",
      ...Object.entries(e).map(([i, a]) => `${i}: ${typeof a == "object" ? JSON.stringify(a) : a}`),
      `user agent: ${navigator.userAgent}`,
      `marks (ms since card start): ${JSON.stringify(this.marks)}`,
      `hevc: ${this.hevc ?? "not probed"}`,
      "-- last calls",
      ...this.calls.map((i) => `${t(i.at)} ${i.type} ${i.ms}ms ${i.bytes}B ${i.ok ? "ok" : `ERR ${i.code ?? ""}`}`),
      "-- errors",
      ...this.errors.map((i) => `${t(i.at)} [${i.where}] ${i.msg}`),
      "-- video",
      ...this.video.map((i) => `${t(i.at)} ${i.key} ${i.ev}${i.detail ? ` ${i.detail}` : ""}`)
    ];
    return ge(s.join(`
`));
  }
}
const Be = /* @__PURE__ */ new Map();
function lt(r, e, t) {
  let s = Be.get(r);
  return s || (s = new Intl.DateTimeFormat(e, t), Be.set(r, s)), s;
}
let W;
function V(r, e = /* @__PURE__ */ new Date()) {
  const t = Math.floor(e.getTime() / 6e4);
  if (W && W.tz === r && W.minute === t) return W.value;
  const s = lt(`today|${r}`, "en-US", { timeZone: r, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(e), i = (o) => s.find((n) => n.type === o)?.value ?? "", a = `${i("year")}-${i("month")}-${i("day")}`;
  return W = { tz: r, minute: t, value: a }, a;
}
function si(r, e) {
  const t = /* @__PURE__ */ new Date(`${r}T12:00:00Z`);
  return t.setUTCDate(t.getUTCDate() + e), t.toISOString().slice(0, 10);
}
const se = /* @__PURE__ */ new Map();
function U(r, e, t, s) {
  if (r === e) return s("today");
  if (r === si(e, -1)) return s("yesterday");
  const i = r.slice(0, 4) !== e.slice(0, 4), a = `${t}|${i}|${r}`, o = se.get(a);
  if (o) return o;
  const n = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  i && (n.year = "numeric");
  const l = lt(`day|${t}|${i}`, t === "fr" ? "fr-FR" : "en-GB", n).format(/* @__PURE__ */ new Date(`${r}T12:00:00Z`)), p = l.charAt(0).toUpperCase() + l.slice(1);
  return se.size > 2e3 && se.clear(), se.set(a, p), p;
}
function ri(r, e, t) {
  const s = new Intl.DateTimeFormat(t === "fr" ? "fr-FR" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(r, e, 1, 12)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function ai(r, e, t) {
  return new Intl.DateTimeFormat(t === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", timeZone: e }).format(new Date(r * 1e3));
}
function ae(r, e) {
  return r.map((t) => e(`type.${t}`)).join(", ");
}
const ke = {
  title: "Fil d'actualité",
  "feed.label": "Événements",
  "thumbs.label": "{n} images",
  "link.gone": "Cet enregistrement n'est plus disponible",
  "thumbs.play": "Lire la vidéo : {place}, {time}",
  "thumbs.open": "Agrandir l'image : {place}, {time}",
  "crop.pending": "Analyse en attente",
  "crop.crop": "Recadrée sur le sujet détecté",
  "crop.none": "Analysée : rien à recadrer, image entière",
  "crop.error": "Analyse impossible pour cette image",
  today: "Aujourd'hui",
  yesterday: "Hier",
  "type.person": "Personne",
  "type.car": "Véhicule",
  "type.cat": "Animal",
  "type.package": "Colis",
  "type.visitor": "Visiteur",
  "type.motion": "Mouvement",
  "type.alarm": "Alarme",
  "alarm.disarmed": "Alarme désactivée",
  "alarm.armed_home": "Alarme activée (présent)",
  "alarm.armed_away": "Alarme activée (absent)",
  "alarm.armed_night": "Alarme activée (nuit)",
  "alarm.armed_vacation": "Alarme activée (vacances)",
  "alarm.armed_custom_bypass": "Alarme activée (personnalisée)",
  "alarm.triggered": "Alarme déclenchée",
  "desc.ai": "Description par une IA",
  expand: "Afficher la vidéo",
  collapse: "Masquer la vidéo",
  more: "Plus d'actions",
  "menu.download": "Télécharger la vidéo",
  "menu.delete": "Supprimer l'événement",
  "confirm.title": "Supprimer l'événement ?",
  "confirm.body": "Il sera déplacé dans la corbeille et supprimé définitivement dans {days} jours.",
  "confirm.body_never": "Il sera déplacé dans la corbeille. Vous pourrez le restaurer.",
  cancel: "Annuler",
  delete: "Supprimer",
  "toast.deleted": "Événement supprimé",
  "toast.restored": "Événement restauré",
  undo: "Annuler",
  "filters.label": "Filtres",
  "filters.reset": "Réinitialiser les filtres",
  "filters.only": "Seulement",
  "filters.cameras": "Caméras",
  "filters.types": "Détections",
  "filters.all_cameras": "Toutes les caméras",
  "filters.all_types": "Toutes les détections",
  calendar: "Calendrier",
  "calendar.prev": "Mois précédent",
  "calendar.next": "Mois suivant",
  "calendar.events": "{n} événements",
  newer: "Revenir aux plus récents",
  new_events: "{n} nouveaux événements",
  new_event: "1 nouvel événement",
  "empty.none.title": "Aucun enregistrement pour l'instant",
  "empty.none.body": "Les événements de vos caméras apparaîtront ici.",
  "empty.filters.title": "Aucun événement ne correspond aux filtres",
  "empty.day.title": "Aucun événement ce jour-là",
  "empty.day.action": "Jour précédent avec des événements",
  indexing: "Indexation en cours… {p} %",
  probing: "Analyse des vidéos… {p} %",
  "error.connection": "Connexion perdue. Nouvelle tentative…",
  "error.integration_missing": "L'intégration Vigie n'est pas installée ou pas configurée.",
  "error.load": "Impossible de charger les événements.",
  retry: "Réessayer",
  "player.play": "Lire",
  "player.pause": "Pause",
  "player.mute": "Couper le son",
  "player.unmute": "Activer le son",
  "player.fullscreen": "Plein écran",
  "player.unsupported": "Format non pris en charge sur cet appareil",
  "player.error": "Impossible de lire la vidéo",
  "player.expired": "Lien expiré",
  download: "Télécharger",
  no_video: "Pas de vidéo pour cet événement",
  "trash.title": "Corbeille",
  "trash.open": "Corbeille",
  "trash.restore": "Restaurer",
  "trash.delete_forever": "Supprimer définitivement",
  "trash.empty": "Vider la corbeille",
  "trash.empty_state": "La corbeille est vide",
  "trash.purge_on": "Suppression le {date}",
  "trash.never": "Conservé jusqu'à suppression manuelle",
  "trash.confirm_forever": "Supprimer définitivement ? Cette action est irréversible.",
  "trash.confirm_empty": "Supprimer définitivement tous les événements de la corbeille ? Cette action est irréversible.",
  back: "Retour",
  "debug.title": "Débogage",
  "debug.copy": "Copier le rapport",
  "debug.copied": "Rapport copié",
  "detail.empty": "Sélectionnez un événement",
  // backend error keys
  not_ready: "Vigie démarre encore. Réessayez dans un instant.",
  event_not_found: "Cet événement n'existe plus.",
  clip_not_found: "Cet événement n'a pas de vidéo.",
  trash_unavailable: "La suppression est indisponible (voir Réparations dans Home Assistant).",
  restore_conflict: "Un enregistrement du même nom existe déjà : rien n'a été restauré.",
  move_failed: "Le déplacement des fichiers a échoué ; rien n'a été modifié.",
  file_missing: "Un fichier de cet événement est introuvable.",
  unauthorized: "Seul un administrateur peut faire cela.",
  unknown_error: "Une erreur est survenue."
}, oi = {
  title: "Activity",
  "feed.label": "Events",
  "thumbs.label": "{n} images",
  "link.gone": "This recording is no longer available",
  "thumbs.play": "Play the video: {place}, {time}",
  "thumbs.open": "Enlarge the picture: {place}, {time}",
  "crop.pending": "Waiting to be analysed",
  "crop.crop": "Cropped on the detected subject",
  "crop.none": "Analysed: nothing to crop on, full image",
  "crop.error": "This image couldn't be analysed",
  today: "Today",
  yesterday: "Yesterday",
  "type.person": "Person",
  "type.car": "Vehicle",
  "type.cat": "Animal",
  "type.package": "Package",
  "type.visitor": "Visitor",
  "type.motion": "Motion",
  "type.alarm": "Alarm",
  "alarm.disarmed": "Alarm disarmed",
  "alarm.armed_home": "Alarm armed (home)",
  "alarm.armed_away": "Alarm armed (away)",
  "alarm.armed_night": "Alarm armed (night)",
  "alarm.armed_vacation": "Alarm armed (vacation)",
  "alarm.armed_custom_bypass": "Alarm armed (custom)",
  "alarm.triggered": "Alarm triggered",
  "desc.ai": "Description by an AI",
  expand: "Show video",
  collapse: "Hide video",
  more: "More actions",
  "menu.download": "Download video",
  "menu.delete": "Delete event",
  "confirm.title": "Delete this event?",
  "confirm.body": "It moves to the trash and is deleted for good in {days} days.",
  "confirm.body_never": "It moves to the trash. You can restore it.",
  cancel: "Cancel",
  delete: "Delete",
  "toast.deleted": "Event deleted",
  "toast.restored": "Event restored",
  undo: "Undo",
  "filters.label": "Filters",
  "filters.reset": "Reset filters",
  "filters.only": "Only",
  "filters.cameras": "Cameras",
  "filters.types": "Detections",
  "filters.all_cameras": "All cameras",
  "filters.all_types": "All detections",
  calendar: "Calendar",
  "calendar.prev": "Previous month",
  "calendar.next": "Next month",
  "calendar.events": "{n} events",
  newer: "Back to latest",
  new_events: "{n} new events",
  new_event: "1 new event",
  "empty.none.title": "No recordings yet",
  "empty.none.body": "Events from your cameras will show up here.",
  "empty.filters.title": "No events match these filters",
  "empty.day.title": "No events that day",
  "empty.day.action": "Previous day with events",
  indexing: "Indexing… {p} %",
  probing: "Reading videos… {p} %",
  "error.connection": "Connection lost. Retrying…",
  "error.integration_missing": "The Vigie integration isn't installed or set up.",
  "error.load": "Couldn't load events.",
  retry: "Retry",
  "player.play": "Play",
  "player.pause": "Pause",
  "player.mute": "Mute",
  "player.unmute": "Unmute",
  "player.fullscreen": "Fullscreen",
  "player.unsupported": "This device can't play this format",
  "player.error": "Couldn't play the video",
  "player.expired": "Link expired",
  download: "Download",
  no_video: "No video for this event",
  "trash.title": "Trash",
  "trash.open": "Trash",
  "trash.restore": "Restore",
  "trash.delete_forever": "Delete for good",
  "trash.empty": "Empty trash",
  "trash.empty_state": "The trash is empty",
  "trash.purge_on": "Deleted on {date}",
  "trash.never": "Kept until deleted by hand",
  "trash.confirm_forever": "Delete for good? This can't be undone.",
  "trash.confirm_empty": "Delete every event in the trash for good? This can't be undone.",
  back: "Back",
  "debug.title": "Debug",
  "debug.copy": "Copy report",
  "debug.copied": "Report copied",
  "detail.empty": "Select an event",
  not_ready: "Vigie is still starting. Try again in a moment.",
  event_not_found: "This event no longer exists.",
  clip_not_found: "This event has no video.",
  trash_unavailable: "Deleting is unavailable (see Repairs in Home Assistant).",
  restore_conflict: "A recording with the same name already exists, so nothing was restored.",
  move_failed: "Moving the files failed; nothing was changed.",
  file_missing: "A file of this event is missing.",
  unauthorized: "Only an administrator can do that.",
  unknown_error: "Something went wrong."
}, ni = { fr: ke, en: oi };
function Ze(r) {
  const e = ni[r];
  return (t, s) => {
    let i = e[t] ?? ke[t] ?? t;
    if (s) for (const [a, o] of Object.entries(s)) i = i.replace(`{${a}}`, String(o));
    return i;
  };
}
function qe(r, e) {
  return (r && r !== "auto" ? r : e ?? "fr").toLowerCase().startsWith("en") ? "en" : "fr";
}
function E(r) {
  const e = r;
  return e?.translation_key && ke[e.translation_key] ? e.translation_key : e?.code === "unauthorized" ? "unauthorized" : e?.code === "not_ready" ? "not_ready" : "unknown_error";
}
var li = "M6,6.9L3.87,4.78L5.28,3.37L7.4,5.5L6,6.9M13,1V4H11V1H13M20.13,4.78L18,6.9L16.6,5.5L18.72,3.37L20.13,4.78M4.5,10.5V12.5H1.5V10.5H4.5M19.5,10.5H22.5V12.5H19.5V10.5M6,20H18A2,2 0 0,1 20,22H4A2,2 0 0,1 6,20M12,5A6,6 0 0,1 18,11V19H6V11A6,6 0 0,1 12,5Z", dt = "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z", di = "M7 11H9V13H7V11M21 5V19C21 20.11 20.11 21 19 21H5C3.89 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3H6V1H8V3H16V1H18V3H19C20.11 3 21 3.9 21 5M5 7H19V5H5V7M19 19V9H5V19H19M15 13V11H17V13H15M11 13V11H13V13H11M7 15H9V17H7V15M15 17V15H17V17H15M11 17V15H13V17H11Z", ht = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", _e = "M6.03 12.03L8.03 15.5L5.5 18.68L2 12.62L6.03 12.03M17 18V15.29C17.88 14.9 18.5 14.03 18.5 13C18.5 12.43 18.3 11.9 17.97 11.5L19.94 10.35C20.95 9.76 21.3 8.47 20.71 7.46L19.33 5.06C18.74 4.05 17.45 3.7 16.44 4.28L8.31 9C7.36 9.53 7.03 10.75 7.58 11.71L9.08 14.31C9.63 15.26 10.86 15.59 11.81 15.04L13.69 13.96C13.94 14.55 14.41 15.03 15 15.29V18C15 19.1 15.9 20 17 20H22V18H17Z", ct = "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z", hi = "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z", ci = "M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z", pi = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z", ui = "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z", gi = "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z", fi = "M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z", vi = "M19,1L17.74,3.75L15,5L17.74,6.26L19,9L20.25,6.26L23,5L20.25,3.75M9,4L6.5,9.5L1,12L6.5,14.5L9,20L11.5,14.5L17,12L11.5,9.5M19,15L17.74,17.74L15,19L17.74,20.25L19,23L20.25,20.25L23,19L20.25,17.74", mi = "M19,3H15V5H19V9H21V5C21,3.89 20.1,3 19,3M19,19H15V21H19A2,2 0 0,0 21,19V15H19M5,15H3V19A2,2 0 0,0 5,21H9V19H5M3,5V9H5V5H9V3H5A2,2 0 0,0 3,5Z", bi = "M14.12,10.47L12,12.59L9.87,10.47L8.46,11.88L10.59,14L8.47,16.12L9.88,17.53L12,15.41L14.12,17.53L15.53,16.12L13.41,14L15.53,11.88L14.12,10.47M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9Z", yi = "M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5Z", xi = "M14,14H16L12,10L8,14H10V18H14V14M6,7H18V19C18,19.5 17.8,20 17.39,20.39C17,20.8 16.5,21 16,21H8C7.5,21 7,20.8 6.61,20.39C6.2,20 6,19.5 6,19V7M19,4V6H5V4H8.5L9.5,3H14.5L15.5,4H19Z", pt = "M12 10C10.9 10 10 10.9 10 12S10.9 14 12 14 14 13.1 14 12 13.1 10 12 10M16 2H8C6.9 2 6 2.9 6 4V20C6 21.1 6.9 22 8 22H16C17.1 22 18 21.1 18 20V4C18 2.9 17.1 2 16 2M16 20H8V4H16V20Z", $i = "M14 15C14 16.11 13.11 17 12 17S10 16.11 10 15 10.9 13 12 13 14 13.9 14 15M18 4V20C18 21.1 17.11 22 16 22H8C6.9 22 6 21.11 6 20V4C6 2.9 6.9 2 8 2H16C17.11 2 18 2.9 18 4M10.5 7C10.5 7.83 11.17 8.5 12 8.5S13.5 7.83 13.5 7 12.83 5.5 12 5.5 10.5 6.17 10.5 7M16 10H8V20H16V10Z", wi = "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z", ki = "M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z", _i = "M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z", Ai = "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z", Ci = "M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z", Li = "M9 6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3 13H5V17H3V13M7 13H9V17H7V13M11 13H13V17H11V13M15 13H17V17H15V13M19 13H21V17H19V13Z", Hi = "M19 16H22L12 7L2 16H5L12 9.69L19 16M7 8.81V7H4V11.5L7 8.81Z", ut = "M7 13H3C2.45 13 2 12.55 2 12S2.45 11 3 11H7C7.55 11 8 11.45 8 12S7.55 13 7 13M6 8C6 7.45 5.55 7 5 7H4C3.45 7 3 7.45 3 8S3.45 9 4 9H5C5.55 9 6 8.55 6 8M22 12C22 14.76 19.76 17 17 17H4C3.45 17 3 16.55 3 16S3.45 15 4 15H13C12.58 14.42 12.25 13.74 12.1 13H10C9.45 13 9 12.55 9 12S9.45 11 10 11H12.1C12.25 10.26 12.58 9.58 13 9H8C7.45 9 7 8.55 7 8S7.45 7 8 7H17C19.76 7 22 9.24 22 12Z", Mi = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", gt = "M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z", ft = "M8.35,3C9.53,2.83 10.78,4.12 11.14,5.9C11.5,7.67 10.85,9.25 9.67,9.43C8.5,9.61 7.24,8.32 6.87,6.54C6.5,4.77 7.17,3.19 8.35,3M15.5,3C16.69,3.19 17.35,4.77 17,6.54C16.62,8.32 15.37,9.61 14.19,9.43C13,9.25 12.35,7.67 12.72,5.9C13.08,4.12 14.33,2.83 15.5,3M3,7.6C4.14,7.11 5.69,8 6.5,9.55C7.26,11.13 7,12.79 5.87,13.28C4.74,13.77 3.2,12.89 2.41,11.32C1.62,9.75 1.9,8.08 3,7.6M21,7.6C22.1,8.08 22.38,9.75 21.59,11.32C20.8,12.89 19.26,13.77 18.13,13.28C17,12.79 16.74,11.13 17.5,9.55C18.31,8 19.86,7.11 21,7.6M19.33,18.38C19.37,19.32 18.65,20.36 17.79,20.75C16,21.57 13.88,19.87 11.89,19.87C9.9,19.87 7.76,21.64 6,20.75C5,20.26 4.31,18.96 4.44,17.88C4.62,16.39 6.41,15.59 7.47,14.5C8.88,13.09 9.88,10.44 11.89,10.44C13.89,10.44 14.95,13.05 16.3,14.5C17.41,15.72 19.26,16.75 19.33,18.38Z", Ti = "M8,5.14V19.14L19,12.14L8,5.14Z", Vi = "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z", Si = "M11,13H13V16H16V11H18L12,6L6,11H8V16H11V13M12,1L21,5V11C21,16.55 17.16,21.74 12,23C6.84,21.74 3,16.55 3,11V5L12,1Z", Ei = "M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,7C13.4,7 14.8,8.1 14.8,9.5V11C15.4,11 16,11.6 16,12.3V15.8C16,16.4 15.4,17 14.7,17H9.2C8.6,17 8,16.4 8,15.7V12.2C8,11.6 8.6,11 9.2,11V9.5C9.2,8.1 10.6,7 12,7M12,8.2C11.2,8.2 10.5,8.7 10.5,9.5V11H13.5V9.5C13.5,8.7 12.8,8.2 12,8.2Z", Di = "M1,4.27L3,6.27V11C3,16.55 6.84,21.74 12,23C13.87,22.54 15.57,21.56 16.97,20.24L19.23,22.5L20.5,21.22L2.28,3L1,4.27M12,21C8.25,20 5,15.54 5,11.22V8.27L15.59,18.86C14.53,19.89 13.3,20.65 12,21M21,5V11C21,13.28 20.35,15.5 19.23,17.4L17.77,15.95C18.54,14.5 19,12.84 19,11.22V6.3L12,3.18L7.16,5.34L5.65,3.82L12,1L21,5Z", Pi = "M12 22H6A2 2 0 0 1 8 20V8H2V5H16V8H10V20A2 2 0 0 1 12 22M22 2V22H20V15H15V22H13V14A2 2 0 0 1 15 12H20V2Z", Oi = "M6,2V8H6V8L10,12L6,16V16H6V22H18V16H18V16L14,12L18,8V8H18V2H6M16,16.5V20H8V16.5L12,12.5L16,16.5M12,11.5L8,7.5V4H16V7.5L12,11.5Z", Ri = "M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z", Ui = "M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z", vt = "M14.12,10H19V8.2H15.38L13.38,4.87C13.08,4.37 12.54,4.03 11.92,4.03C11.74,4.03 11.58,4.06 11.42,4.11L6,5.8V11H7.8V7.33L9.91,6.67L6,22H7.8L10.67,13.89L13,17V22H14.8V15.59L12.31,11.05L13.04,8.18M14,3.8C15,3.8 15.8,3 15.8,2C15.8,1 15,0.2 14,0.2C13,0.2 12.2,1 12.2,2C12.2,3 13,3.8 14,3.8Z";
const zi = {
  "mdi:walk": vt,
  "mdi:car": ht,
  "mdi:paw": ft,
  "mdi:package-variant-closed": gt,
  "mdi:doorbell": pt,
  "mdi:motion-sensor": Mi,
  "mdi:motion": ut,
  "mdi:gate": Li,
  "mdi:home-roof": Hi,
  "mdi:table-chair": Pi,
  "mdi:doorbell-video": $i,
  "mdi:cctv": _e
}, m = {
  chevronDown: hi,
  chevronUp: ui,
  chevronLeft: ci,
  chevronRight: pi,
  dots: wi,
  play: Ti,
  volumeOff: Ui,
  volumeOn: Ri,
  fullscreen: Ai,
  fullscreenExit: Ci,
  download: ki,
  delete: yi,
  deleteForever: bi,
  restore: xi,
  calendar: di,
  close: gi,
  alert: dt,
  refresh: Vi,
  cctv: _e,
  copy: fi,
  check: ct,
  eye: _i,
  ai: vi
}, G = {
  person: vt,
  car: ht,
  cat: ft,
  package: gt,
  visitor: pt,
  // not mdiMotionSensor: its running figure looked like "Personne" (user, 2026-12-14)
  motion: ut,
  alarm: Si
};
function Fi(r) {
  return r === "triggered" ? { cls: "a-triggered", icon: li } : r === "disarmed" ? { cls: "a-disarmed", icon: Di } : { cls: "a-armed", icon: Ei };
}
const Ni = {
  pending: Oi,
  // not analysed yet
  crop: mi,
  // cropped on the detected subject
  none: ct,
  // analysed: nothing relevant, the full frame is shown
  error: dt
  // couldn't be analysed
};
function v(r, e = 24) {
  return Et`<svg class="i" viewBox="0 0 24 24" width=${e} height=${e} aria-hidden="true"><path d=${r}></path></svg>`;
}
function fe(r, e = 24) {
  return v(zi[r ?? ""] ?? _e, e);
}
var Ii = Object.defineProperty, M = (r, e, t, s) => {
  for (var i = void 0, a = r.length - 1, o; a >= 0; a--)
    (o = r[a]) && (i = o(e, t, i) || i);
  return i && Ii(e, t, i), i;
};
const Ke = (r) => String(r).padStart(2, "0"), Y = (r, e, t) => `${r}-${Ke(e + 1)}-${Ke(t)}`, Ce = class Ce extends D {
  constructor() {
    super(...arguments), this.tz = "Europe/Paris", this.lang = "fr", this.year = 0, this.month = 0, this.counts = {}, this.firstDay = null, this.focusDay = "", this.today = "";
  }
  connectedCallback() {
    super.connectedCallback(), this.today = V(this.tz);
    const e = this.selected ?? this.today;
    this.year = Number(e.slice(0, 4)), this.month = Number(e.slice(5, 7)) - 1, this.focusDay = e, this.load();
  }
  async load() {
    const e = new Date(Date.UTC(this.year, this.month + 1, 0)).getUTCDate();
    try {
      const t = await this.api.days(Y(this.year, this.month, 1), Y(this.year, this.month, e), this.filters);
      this.counts = t.days, this.firstDay = t.first_day;
    } catch {
      this.counts = {};
    }
  }
  shift(e) {
    const t = new Date(Date.UTC(this.year, this.month + e, 1));
    this.year = t.getUTCFullYear(), this.month = t.getUTCMonth(), this.counts = {}, this.load();
  }
  pick(e) {
    this.dispatchEvent(new CustomEvent("vg-day", { detail: { day: e }, bubbles: !0, composed: !0 }));
  }
  onKey(e) {
    const t = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(e.key in t)) return;
    e.preventDefault();
    const s = /* @__PURE__ */ new Date(`${this.focusDay}T12:00:00Z`);
    s.setUTCDate(s.getUTCDate() + t[e.key]);
    const i = s.toISOString().slice(0, 10);
    i > this.today || (this.focusDay = i, (s.getUTCMonth() !== this.month || s.getUTCFullYear() !== this.year) && (this.year = s.getUTCFullYear(), this.month = s.getUTCMonth(), this.load()), this.updateComplete.then(() => this.renderRoot.querySelector(`[data-day="${i}"]`)?.focus()));
  }
  render() {
    const e = this.t, s = (new Date(Date.UTC(this.year, this.month, 1)).getUTCDay() + 6) % 7, i = new Date(Date.UTC(this.year, this.month + 1, 0)).getUTCDate(), a = Math.max(1, ...Object.values(this.counts)), o = Array.from({ length: 7 }, (p, u) => new Intl.DateTimeFormat(this.lang === "fr" ? "fr-FR" : "en-GB", { weekday: "narrow", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 1 + u)))), n = !!this.firstDay && Y(this.year, this.month, 1) <= this.firstDay, l = Y(this.year, this.month, 1).slice(0, 7) >= this.today.slice(0, 7);
    return d`
      <div class="head">
        <button class="nav" aria-label=${e("calendar.prev")} ?disabled=${n} @click=${() => this.shift(-1)}>${v(m.chevronLeft)}</button>
        <h2 aria-live="polite">${ri(this.year, this.month, this.lang)}</h2>
        <button class="nav" aria-label=${e("calendar.next")} ?disabled=${l} @click=${() => this.shift(1)}>${v(m.chevronRight)}</button>
      </div>
      <div class="grid" role="grid" @keydown=${this.onKey}>
        ${o.map((p) => d`<div class="dow" aria-hidden="true">${p}</div>`)}
        ${Array.from({ length: s }, () => d`<div></div>`)}
        ${Array.from({ length: i }, (p, u) => {
      const c = Y(this.year, this.month, u + 1), g = this.counts[c] ?? 0, b = g ? Math.round(4 + 8 * Math.sqrt(g / a)) : 0, y = c > this.today;
      return d`<button class="day ${c === this.selected ? "sel" : ""} ${c === this.today ? "today" : ""}"
              data-day=${c} ?disabled=${!g || y} tabindex=${c === this.focusDay ? 0 : -1}
              aria-label="${c}, ${e("calendar.events", { n: g })}" title=${g ? e("calendar.events", { n: g }) : ""}
              @click=${() => this.pick(c)}>
            <span>${u + 1}</span>
            ${b ? d`<span class="dot" style="width:${b}px;height:${b}px"></span>` : h}
          </button>`;
    })}
      </div>`;
  }
};
Ce.styles = ie`
    :host { display: block; color: var(--vg-text); font-family: var(--vg-font); }
    .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .head h2 { font-size: 17px; font-weight: 600; margin: 0; }
    button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
    .nav { width: 40px; height: 40px; border-radius: 20px; display: grid; place-items: center; }
    .nav:disabled { opacity: 0.3; cursor: default; }
    .nav:not(:disabled):hover { background: color-mix(in srgb, var(--vg-text) 8%, transparent); }
    .i { fill: currentColor; display: block; }
    .grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; }
    .dow { font-size: 12px; color: var(--vg-muted); text-align: center; padding: 4px 0; }
    .day {
      height: 46px; border-radius: 12px; display: flex; flex-direction: column; align-items: center;
      justify-content: flex-start; padding-top: 6px; gap: 4px; font-size: 14px; font-variant-numeric: tabular-nums;
    }
    .day:hover:not(:disabled) { background: color-mix(in srgb, var(--vg-text) 7%, transparent); }
    .day:disabled { color: var(--vg-muted); opacity: 0.45; cursor: default; }
    .day.sel { background: var(--vg-text); color: var(--vg-bg); }
    .day.today:not(.sel) { box-shadow: inset 0 0 0 1px var(--vg-line); }
    .dot { border-radius: 50%; background: var(--vg-person); }
    .day.sel .dot { background: var(--vg-bg); }
    button:focus-visible { outline: 2px solid color-mix(in srgb, var(--vg-text) 60%, transparent); outline-offset: 1px; }
  `;
let A = Ce;
M([
  w({ attribute: !1 })
], A.prototype, "api");
M([
  w({ attribute: !1 })
], A.prototype, "filters");
M([
  w({ attribute: !1 })
], A.prototype, "t");
M([
  w()
], A.prototype, "tz");
M([
  w()
], A.prototype, "lang");
M([
  w()
], A.prototype, "selected");
M([
  f()
], A.prototype, "year");
M([
  f()
], A.prototype, "month");
M([
  f()
], A.prototype, "counts");
M([
  f()
], A.prototype, "firstDay");
M([
  f()
], A.prototype, "focusDay");
customElements.get("vigie-calendar") || customElements.define("vigie-calendar", A);
const j = ["person", "car", "cat", "package", "visitor", "motion", "alarm"], ji = /^\d{4}-\d{2}-\d{2}$/;
function Ae(r) {
  const e = [];
  return r.locations.length && e.push(`l:${r.locations.join(",")}`), r.types.length && e.push(`t:${r.types.join(",")}`), r.day_to && e.push(`d:${r.day_to}`), e.join(";");
}
function mt(r) {
  const e = { locations: [], types: [] };
  for (const t of r.split(";")) {
    const [s, i = ""] = t.split(":"), a = i.split(",").filter(Boolean);
    s === "l" ? e.locations = a.filter((o) => /^[a-z0-9_]{1,32}$/.test(o)) : s === "t" ? e.types = a.filter((o) => j.includes(o)) : s === "d" && ji.test(i) && (e.day_to = i);
  }
  return e;
}
function Bi(r) {
  const e = /(?:^#|&)vigie=([^&]*)/.exec(r);
  return e ? mt(decodeURIComponent(e[1])) : null;
}
function We(r, e) {
  const t = r.replace(/^#/, "").split("&").filter((i) => i && !i.startsWith("vigie=")), s = Ae(e);
  return s && t.push(`vigie=${s}`), t.length ? `#${t.join("&")}` : "";
}
function Ye(r) {
  const e = /(?:^#|&)vigie=([^&]*)/.exec(r);
  try {
    return /^e:([0-9a-f]{16})$/.exec(decodeURIComponent(e?.[1] ?? ""))?.[1] ?? null;
  } catch {
    return null;
  }
}
function bt(r) {
  return `vigie.filters.${r}`;
}
function Zi(r) {
  if (r.syncUrl) {
    const e = Bi(r.hash);
    if (e) return e;
  }
  try {
    const e = r.storage?.getItem(bt(r.path));
    if (e) return { ...mt(e), day_to: void 0 };
  } catch {
  }
  return { ...r.defaults, locations: [...r.defaults.locations], types: [...r.defaults.types] };
}
function qi(r, e) {
  try {
    e.storage?.setItem(bt(e.path), Ae({ ...r, day_to: void 0 }));
  } catch {
  }
}
const Ki = 30;
function T(r) {
  return r.members ?? [r];
}
function Wi(r, e) {
  const t = T(r);
  return t.find((s) => s.key === e && s.has_clip) ?? t.find((s) => s.has_clip) ?? t[0];
}
function Ge(r, e) {
  const t = T(r), s = t.find((i) => i.thumbs.some((a) => a.id === e.id && a.kind === e.kind));
  return s?.has_clip ? s : t.find((i) => i.has_clip && i.camera === s?.camera) ?? t.find((i) => i.has_clip);
}
function Yi(r, e = Ki) {
  const t = [];
  let s = [], i = 0;
  for (let a = r.length - 1; a >= 0; a--) {
    const o = r[a];
    if (s.length && o.day === s[0].day && o.ts <= i) {
      s.push(o);
      continue;
    }
    s.length && t.push(Je(s)), s = [o], i = o.ts + Math.max(e, Math.round(o.duration ?? 0));
  }
  return s.length && t.push(Je(s)), t.reverse();
}
function Je(r) {
  if (r.length === 1) return r[0];
  const e = r[0], t = /* @__PURE__ */ new Set();
  for (const i of r) for (const a of i.types) t.add(a);
  t.size > 1 && t.delete("motion");
  const s = r.find((i) => i.has_clip);
  return {
    ...e,
    types: j.filter((i) => t.has(i)),
    locations: [...new Set(r.map((i) => i.location))],
    members: r,
    has_clip: !!s,
    duration: s?.duration ?? null,
    codec: s?.codec ?? null,
    square: s?.square ?? e.square,
    thumbs: r.flatMap((i) => i.thumbs),
    thumbs_exp: Math.min(...r.map((i) => i.thumbs_exp)),
    flags: [...new Set(r.flatMap((i) => i.flags))],
    description: r.find((i) => i.description)?.description
  };
}
var Gi = Object.defineProperty, C = (r, e, t, s) => {
  for (var i = void 0, a = r.length - 1, o; a >= 0; a--)
    (o = r[a]) && (i = o(e, t, i) || i);
  return i && Gi(e, t, i), i;
};
const Ji = 8e3, Xi = 120;
let Xe;
function Qi(r) {
  return Xe ??= (async () => {
    const e = document.createElement("video"), t = e.canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"'), s = e.canPlayType('video/mp4; codecs="hev1.1.6.L150.90"');
    let i = !1;
    try {
      i = !!(await navigator.mediaCapabilities?.decodingInfo({
        type: "file",
        video: {
          contentType: 'video/mp4; codecs="hvc1.1.6.L150.90"',
          width: 2048,
          height: 2048,
          bitrate: 4e6,
          framerate: 20
        }
      }))?.supported;
    } catch {
      i = !1;
    }
    return r && (r.hevc = `canPlayType hvc1="${t}" hev1="${s}" mediaCapabilities=${i}`), !!(t || s) || i;
  })(), Xe;
}
var L;
const _ = (L = class extends D {
  constructor() {
    super(...arguments), this.poster = "", this.autoplay = !1, this.phase = "idle", this.muted = !0, this.progress = 0, this.errKey = "player.error", this.pseudoFs = !1, this.exp = 0, this.retried = !1, this.resumeAt = 0, this.autoplayDelay = 0;
  }
  // ------------------------------------------------------------------ lifecycle
  disconnectedCallback() {
    super.disconnectedCallback(), window.clearTimeout(this.autoplayTimer), this.unload();
  }
  get isPlaying() {
    return this.phase === "playing";
  }
  /** Move keyboard focus to the player (card shortcut Enter on desktop). */
  focusPlayer() {
    this.box?.focus();
  }
  scheduleAutoplay() {
    window.clearTimeout(this.autoplayTimer), this.autoplay && (this.autoplayTimer = window.setTimeout(() => void this.play(), this.autoplayDelay));
  }
  updated(e) {
    e.has("ev") && e.get("ev") && e.get("ev").key !== this.ev.key && (this.unload(), this.url = void 0, this.retried = !1, this.resumeAt = 0, this.phase = "idle", this.scheduleAutoplay());
  }
  firstUpdated() {
    this.scheduleAutoplay();
  }
  // ------------------------------------------------------------------ actions
  /** The clip changed, or the player left the page, while we were waiting. */
  stale(e) {
    return this.ev.key !== e || !this.isConnected;
  }
  async play() {
    window.clearTimeout(this.autoplayTimer);
    const e = this.ev.key;
    if (L.active && L.active !== this && L.active.unload(), L.active = this, this.log("play"), this.ev.codec === "hevc" && !await Qi(this.diag)) {
      if (this.stale(e)) return;
      this.phase = "unsupported", this.log("unsupported", this.diag.hevc ?? "");
      return;
    }
    try {
      (!this.url || this.exp - Date.now() / 1e3 < Xi) && await this.sign();
    } catch (s) {
      this.stale(e) || this.fail("player.error", s);
      return;
    }
    if (this.stale(e)) return;
    const t = this.video;
    t.getAttribute("src") !== this.url && (t.src = this.url, this.phase = "loading", this.startLoadTimer()), t.muted = this.muted;
    try {
      await t.play();
    } catch (s) {
      const i = s;
      i?.name === "NotAllowedError" && !t.muted ? (this.muted = !0, t.muted = !0, await t.play().catch((a) => this.fail("player.error", a))) : i?.name !== "AbortError" && (this.log("play-rejected", i?.name), i?.name === "NotAllowedError" && (window.clearTimeout(this.loadTimer), this.phase = "paused"));
    }
  }
  /** Play from the start, also when this clip is already on screen. */
  restart() {
    const e = this.video;
    return e?.getAttribute("src") && e.readyState > 0 && (e.currentTime = 0), this.play();
  }
  pause() {
    this.video?.pause();
  }
  toggle() {
    this.phase === "playing" ? this.pause() : this.play();
  }
  seekBy(e) {
    const t = this.video;
    !t || !Number.isFinite(t.duration) || (t.currentTime = Math.max(0, Math.min(t.duration - 0.1, t.currentTime + e)));
  }
  toggleMute() {
    this.muted = !this.muted, this.video && (this.video.muted = this.muted);
  }
  async fullscreen() {
    if (this.pseudoFs) {
      this.pseudoFs = !1;
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {
      });
      return;
    }
    const e = this.box;
    if (e.requestFullscreen)
      try {
        await e.requestFullscreen();
        return;
      } catch {
      }
    const t = this.video;
    if (t?.webkitEnterFullscreen && this.phase !== "idle") {
      t.webkitEnterFullscreen();
      return;
    }
    this.pseudoFs = !0;
  }
  /** Stop and free the decoder (one video at a time, SPEC §6.4). */
  unload() {
    window.clearTimeout(this.loadTimer);
    const e = this.video;
    e && e.getAttribute("src") && (e.pause(), e.removeAttribute("src"), e.load(), this.log("unload")), L.active === this && (L.active = void 0), this.phase !== "unsupported" && this.phase !== "error" && (this.phase = "idle"), this.progress = 0;
  }
  // ------------------------------------------------------------------ internals
  async sign() {
    const e = this.ev.key, t = await this.api.sign(e, "clip");
    this.stale(e) || (this.url = t.url, this.exp = t.expires_at);
  }
  startLoadTimer() {
    window.clearTimeout(this.loadTimer), this.loadTimer = window.setTimeout(() => {
      this.video && this.video.readyState < 1 && this.fail(this.ev.codec === "hevc" ? "player.unsupported" : "player.error", "load timeout");
    }, Ji);
  }
  fail(e, t) {
    window.clearTimeout(this.loadTimer), this.errKey = e, this.phase = e === "player.unsupported" ? "unsupported" : "error", this.diag.error("player", t), this.log("fail", String(t?.message ?? t));
    const s = this.video;
    s?.getAttribute("src") && (s.removeAttribute("src"), s.load());
  }
  async onError() {
    const e = this.video, t = e.error?.code;
    if (this.log("error", `code ${t} ${e.error?.message ?? ""}`), !!e.getAttribute("src")) {
      if (!this.retried) {
        this.retried = !0, this.resumeAt = e.currentTime || 0;
        const s = this.ev.key;
        try {
          if (await this.sign(), this.stale(s)) return;
          e.src = this.url, this.startLoadTimer(), await e.play().catch(() => {
          });
          return;
        } catch (i) {
          this.fail("player.error", i);
          return;
        }
      }
      this.fail(t === 4 && this.ev.codec === "hevc" ? "player.unsupported" : "player.error", `media error ${t}`);
    }
  }
  log(e, t) {
    this.diag?.videoEvent(this.ev.key, e, t);
  }
  onBarClick(e) {
    const t = this.video;
    if (!t || !Number.isFinite(t.duration)) return;
    const s = e.currentTarget.getBoundingClientRect();
    t.currentTime = Math.max(0, Math.min(1, (e.clientX - s.left) / s.width)) * t.duration, e.stopPropagation();
  }
  onKey(e) {
    const t = e.key;
    if (t === " " || t === "k") this.toggle();
    else if (t === "ArrowLeft") this.seekBy(-5);
    else if (t === "ArrowRight") this.seekBy(5);
    else if (t === "m") this.toggleMute();
    else if (t === "f") this.fullscreen();
    else if (t === "Escape" && this.pseudoFs) this.pseudoFs = !1;
    else return;
    e.preventDefault(), e.stopPropagation();
  }
  download() {
    this.dispatchEvent(new CustomEvent("vg-download", { detail: { key: this.ev.key }, bubbles: !0, composed: !0 }));
  }
  // ------------------------------------------------------------------ render
  render() {
    const e = this.t, t = this.ev.square ? "1 / 1" : "16 / 9", s = this.phase === "loading", i = this.phase === "idle" || this.phase === "paused" || this.phase === "ended", a = this.phase === "error" || this.phase === "unsupported";
    return d`<div class="box ${this.pseudoFs ? "pfs" : ""}" style="aspect-ratio:${t}" tabindex="0"
        @keydown=${this.onKey} aria-label=${e("player.play")}>
      <video playsinline preload="none" poster=${this.poster || h} .muted=${this.muted}
        @click=${() => this.toggle()}
        @loadstart=${() => this.log("loadstart")}
        @loadedmetadata=${() => {
      window.clearTimeout(this.loadTimer), this.log("loadedmetadata"), this.resumeAt && (this.video.currentTime = this.resumeAt, this.resumeAt = 0);
    }}
        @canplay=${() => this.log("canplay")}
        @playing=${() => {
      this.phase = "playing", this.log("playing");
    }}
        @pause=${() => {
      this.phase === "playing" && (this.phase = "paused");
    }}
        @ended=${() => {
      this.phase = "ended";
    }}
        @waiting=${() => this.log("waiting")}
        @stalled=${() => this.log("stalled")}
        @seeking=${() => this.log("seeking", String(Math.round(this.video.currentTime)))}
        @timeupdate=${() => {
      const o = this.video;
      this.progress = o.duration ? o.currentTime / o.duration : 0;
    }}
        @error=${() => void this.onError()}></video>
      ${s ? d`<div class="spin" role="progressbar" aria-label="…"></div>` : h}
      ${i && !a ? d`<button class="play" aria-label=${e("player.play")} @click=${() => void this.play()}>${v(m.play)}</button>` : h}
      ${a ? d`<div class="msg" role="alert">${v(m.alert, 28)}
            <div>${e(this.phase === "unsupported" ? "player.unsupported" : this.errKey)}</div>
            <div class="row">
              ${this.phase === "error" ? d`<button @click=${() => {
      this.retried = !1, this.phase = "idle", this.url = void 0, this.play();
    }}>
                ${v(m.refresh)}${e("retry")}</button>` : h}
              <button @click=${this.download}>${v(m.download)}${e("download")}</button>
            </div></div>` : d`
          <button class="ctl mute" aria-label=${e(this.muted ? "player.unmute" : "player.mute")} aria-pressed=${!this.muted}
            @click=${this.toggleMute}>${v(this.muted ? m.volumeOff : m.volumeOn)}</button>
          <button class="ctl fs" aria-label=${e("player.fullscreen")} @click=${() => void this.fullscreen()}>
            ${v(this.pseudoFs ? m.fullscreenExit : m.fullscreen)}</button>
          ${this.phase !== "idle" ? d`<div class="bar" @click=${this.onBarClick}><div style="width:${(this.progress * 100).toFixed(2)}%"></div></div>` : h}`}
    </div>`;
  }
}, L.styles = ie`
    :host { display: block; }
    .box {
      position: relative; width: 100%; border-radius: 20px; overflow: hidden; background: #000;
      max-height: 60vh; margin: 0 auto; outline: none;
    }
    .box.pfs { position: fixed; inset: 0; z-index: 9999; max-height: none; border-radius: 0; aspect-ratio: auto !important; }
    video { width: 100%; height: 100%; display: block; object-fit: contain; background: #000; }
    button { font: inherit; color: #fff; background: none; border: 0; padding: 0; cursor: pointer; }
    button:focus-visible, .box:focus-visible { outline: 2px solid rgba(255, 255, 255, 0.7); outline-offset: 2px; }
    .i { fill: currentColor; display: block; }
    .play {
      position: absolute; left: 50%; top: 50%; width: 64px; height: 64px; margin: -32px 0 0 -32px;
      border-radius: 50%; background: rgba(255, 255, 255, 0.18); display: grid; place-items: center;
      backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    }
    .play .i { width: 38px; height: 38px; margin-left: 3px; }
    .ctl {
      position: absolute; width: 40px; height: 40px; border-radius: 12px; background: rgba(255, 255, 255, 0.22);
      display: grid; place-items: center; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px);
    }
    .ctl .i { width: 24px; height: 24px; }
    .mute { top: 12px; right: 12px; }
    .fs { bottom: 12px; right: 12px; }
    .bar { position: absolute; left: 0; right: 0; bottom: 0; height: 18px; cursor: pointer; display: flex; align-items: flex-end; }
    .bar div { height: 3px; background: rgba(255, 255, 255, 0.9); }
    .bar::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgba(255, 255, 255, 0.25); }
    .spin {
      position: absolute; left: 50%; top: 50%; width: 40px; height: 40px; margin: -20px 0 0 -20px;
      border: 3px solid rgba(255, 255, 255, 0.25); border-top-color: #fff; border-radius: 50%;
      animation: spin 0.9s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) { .spin { animation-duration: 3s; } }
    .msg {
      position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 12px; padding: 20px; text-align: center; color: #fff; background: rgba(0, 0, 0, 0.72); font-size: 15px;
    }
    .msg .row { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
    .msg button { height: 38px; padding: 0 14px 0 10px; border-radius: 19px; background: rgba(255, 255, 255, 0.18);
                  display: inline-flex; align-items: center; gap: 6px; font-weight: 600; font-size: 14px; }
    .msg .i { width: 20px; height: 20px; }
  `, L);
C([
  w({ attribute: !1 })
], _.prototype, "ev");
C([
  w({ attribute: !1 })
], _.prototype, "api");
C([
  w({ attribute: !1 })
], _.prototype, "diag");
C([
  w({ attribute: !1 })
], _.prototype, "t");
C([
  w()
], _.prototype, "poster");
C([
  w({ type: Boolean })
], _.prototype, "autoplay");
C([
  f()
], _.prototype, "phase");
C([
  f()
], _.prototype, "muted");
C([
  f()
], _.prototype, "progress");
C([
  f()
], _.prototype, "errKey");
C([
  f()
], _.prototype, "pseudoFs");
C([
  nt("video")
], _.prototype, "video");
C([
  nt(".box")
], _.prototype, "box");
C([
  w({ type: Number })
], _.prototype, "autoplayDelay");
let es = _;
customElements.get("vigie-player") || customElements.define("vigie-player", es);
const ts = ie`
  :host {
    --vg-gutter: 16px;
    --vg-badge: 33px;
    --vg-badge-icon: 19px;
    --vg-text-x: 74px;
    --vg-thumb: 82px;
    --vg-thumb-r: 18px;
    --vg-gap: 8px;
    --vg-font: var(--ha-font-family-body, var(--paper-font-body1_-_font-family, Roboto, "Segoe UI", sans-serif));
    --vg-person: #5aa9f5; --vg-person-bg: #1b2e45;
    --vg-car: #4fd1c5; --vg-car-bg: #163a38;
    --vg-cat: #f5c518; --vg-cat-bg: #3a3514;
    --vg-package: #f0a050; --vg-package-bg: #40291a;
    --vg-visitor: #b794f6; --vg-visitor-bg: #2e2545;
    --vg-motion: #a0aec0; --vg-motion-bg: #262b34;
    --vg-armed: #6fd08c; --vg-armed-bg: #1a3626;
    --vg-triggered: #ff7a70; --vg-triggered-bg: #4a1f1f;
  }
  :host(.theme-netatmo) {
    --vg-bg: #0b0d12;
    --vg-surface: #161a22;
    --vg-raised: #2a2f3a;
    --vg-line: #2e3440;
    --vg-divider: #20242c;
    --vg-text: #f2f4f8;
    --vg-muted: #8f9bb3;
    --vg-danger: #ff5a4f;
    --vg-chip: #1c212b;
    --vg-placeholder: #1c212b;
    --vg-scrim: rgba(0, 0, 0, 0.6);
    color-scheme: dark;
  }
  :host(.theme-ha) {
    --vg-bg: var(--card-background-color, var(--primary-background-color, #fff));
    --vg-surface: var(--secondary-background-color, #f2f4f7);
    --vg-raised: var(--card-background-color, #fff);
    --vg-line: var(--divider-color, #d6dae1);
    --vg-divider: var(--divider-color, #e3e6eb);
    --vg-text: var(--primary-text-color, #14171c);
    --vg-muted: var(--secondary-text-color, #5b6474);
    --vg-danger: var(--error-color, #db4437);
    --vg-chip: var(--secondary-background-color, #eef0f4);
    --vg-placeholder: var(--secondary-background-color, #e6e9ee);
    --vg-scrim: rgba(0, 0, 0, 0.45);
  }
  /* Light HA themes: badges keep their hue as a 15% tint with a darker icon (contrast >= 3:1). */
  :host(.theme-ha:not(.light)) {
    --vg-danger: #ff8a80; /* HA's red is under 4.5:1 on dark chips (axe, P13) */
  }
  :host(.theme-ha.light) {
    --vg-danger: #b3261e; /* HA's default red is under 4.5:1 on light chips (axe, P13) */
    --vg-person: #1f6fbf; --vg-person-bg: rgba(90, 169, 245, 0.18);
    --vg-car: #0f7a70; --vg-car-bg: rgba(79, 209, 197, 0.2);
    --vg-cat: #8a6d00; --vg-cat-bg: rgba(245, 197, 24, 0.22);
    --vg-package: #a8551a; --vg-package-bg: rgba(240, 160, 80, 0.2);
    --vg-visitor: #6b44b8; --vg-visitor-bg: rgba(183, 148, 246, 0.2);
    --vg-motion: #556070; --vg-motion-bg: rgba(160, 174, 192, 0.22);
    --vg-armed: #1c7a3c; --vg-armed-bg: rgba(111, 208, 140, 0.22);
    --vg-triggered: #b3261e; --vg-triggered-bg: rgba(255, 122, 112, 0.22);
  }
`, yt = ie`
  :host {
    display: block;
    font-family: var(--vg-font);
    color: var(--vg-text);
    -webkit-font-smoothing: antialiased;
  }
  * { box-sizing: border-box; }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; }
  button:focus-visible, [tabindex]:focus-visible, img:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--vg-text) 60%, transparent);
    outline-offset: 2px;
  }
  .i { fill: currentColor; flex: none; display: block; }
  .card {
    background: var(--vg-bg);
    color: var(--vg-text); /* ha-card sets the theme's text colour: ours wins */
    font-family: var(--vg-font);
    height: var(--vg-height, 100%);
    min-height: 420px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    position: relative;
    border-radius: var(--ha-card-border-radius, 0);
  }

  /* ---------------------------------------------------------------- header */
  .header { padding: 18px var(--vg-gutter) 0; flex: none; }
  .titlebar { display: flex; align-items: center; gap: 4px; min-height: 48px; }
  h1 {
    font-size: 32px; line-height: 38px; font-weight: 700; margin: 0; flex: 1;
    letter-spacing: -0.2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .iconbtn {
    width: 44px; height: 44px; border-radius: 22px; display: grid; place-items: center;
    color: var(--vg-text);
  }
  .iconbtn:hover { background: color-mix(in srgb, var(--vg-text) 8%, transparent); }
  .chips {
    display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 12px 0 14px;
    margin: 0 calc(-1 * var(--vg-gutter)); padding-left: var(--vg-gutter); padding-right: var(--vg-gutter);
  }
  .chips::-webkit-scrollbar { display: none; }
  /* No title (default): the chips and the calendar/trash buttons share one bar. */
  .header.notitle { padding-top: 4px; }
  .titlebar .tools { display: flex; gap: 4px; }
  .filterbar { display: flex; align-items: flex-start; }
  .filterbar .chips {
    flex: 1; min-width: 0; margin-right: 0; padding-right: 24px;
    /* a soft edge before the buttons, so a cut chip reads as "scroll for more" */
    -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
    mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
  }
  .split .filterbar .chips { -webkit-mask-image: none; mask-image: none; padding-right: 8px; }
  .filterbar .tools { display: flex; flex: none; padding-top: 7px; margin-right: -6px; }
  /* Desktop (two panes): chips wrap, so every filter is visible without scrolling (user report). */
  .split .chips { flex-wrap: wrap; overflow-x: visible; }
  .split .chipsep { align-self: stretch; }
  /* A mouse but a narrow card: the wheel scrolls the row (see onChipsWheel); show a thin bar too. */
  @media (hover: hover) and (pointer: fine) {
    .chips { scrollbar-width: thin; scrollbar-color: var(--vg-line) transparent; }
    .chips::-webkit-scrollbar { display: block; height: 6px; }
    .chips::-webkit-scrollbar-thumb { background: var(--vg-line); border-radius: 3px; }
  }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px 0 10px;
    border-radius: 17px; background: var(--vg-chip); color: var(--vg-text); white-space: nowrap;
    font-size: 14px; font-weight: 500; flex: none;
  }
  .chip[aria-pressed="true"] { background: var(--chip-bg); color: var(--chip-fg); }
  .chip.loc[aria-pressed="true"] { background: var(--vg-text); color: var(--vg-bg); }
  .chip .i { width: 18px; height: 18px; }
  .chipsep { width: 1px; background: var(--vg-line); margin: 6px 2px; flex: none; }
  /* One column: two dropdowns (cameras, detections) instead of a row of chips to scroll (user). */
  .dropdowns { display: flex; gap: 8px; padding: 12px 0 14px; flex: 1; min-width: 0; position: relative; }
  .dd {
    display: inline-flex; align-items: center; gap: 4px; height: 34px; padding: 0 8px 0 14px; min-width: 0;
    border-radius: 17px; background: var(--vg-chip); color: var(--vg-text); font-size: 14px; font-weight: 500;
  }
  .dd span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
  .dd .i { width: 18px; height: 18px; flex: none; }
  .dd .i:last-child { opacity: 0.7; }
  .dd.on { background: var(--vg-text); color: var(--vg-bg); }
  .dd.on[class*="t-"] { background: var(--chip-bg); color: var(--chip-fg); }
  .dd[aria-expanded="true"] .i:last-child { transform: rotate(180deg); }
  .ddpanel {
    position: absolute; z-index: 20; top: calc(100% - 8px); left: 0;
    width: min(320px, 100%); max-height: min(420px, 60vh); overflow-y: auto;
    background: var(--vg-raised); border-radius: 14px; padding: 6px 0; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }
  .ddpanel button {
    display: flex; align-items: center; gap: 14px; width: 100%; height: 50px; padding: 0 16px; font-size: 16px;
    text-align: left; color: var(--vg-text);
  }
  .ddpanel button:hover, .ddpanel button:focus-visible { background: color-mix(in srgb, var(--vg-text) 7%, transparent); }
  .ddpanel .all { border-bottom: 1px solid var(--vg-divider); }
  .ddi { width: 30px; height: 30px; border-radius: 15px; display: grid; place-items: center; flex: none;
         background: var(--chip-bg, var(--vg-chip)); color: var(--chip-fg, var(--vg-text)); }
  .ddi .i { width: 18px; height: 18px; }
  .ddl { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ddc { width: 20px; flex: none; display: grid; color: var(--vg-person); }
  .divider { height: 1px; background: var(--vg-divider); margin: 0 calc(-1 * var(--vg-gutter)); }

  /* ---------------------------------------------------------------- feed */
  .body { flex: 1; min-height: 0; display: flex; }
  .feed { flex: 1; min-width: 0; height: 100%; overflow-y: auto; overscroll-behavior: contain;
          scrollbar-width: thin; }
  .split .feed { flex: 0 0 420px; border-right: 1px solid var(--vg-divider); }
  /* Rows have 10 px of room at the top (--row-top) so the ⋮ circle fits inside the row and its
     highlight; the heading's padding moves by the same 10 px so the rhythm is unchanged. */
  .dayhead {
    font-size: 22px; line-height: 28px; font-weight: 600; padding: 36px var(--vg-gutter) 8px;
    width: 100%;
  }

  /* Windowing (src/window.ts): row heights are exact, so these values must match H_* there. */
  .spacer { position: relative; width: 100%; }
  .slot { position: absolute; top: 0; left: 0; right: 0; contain: layout style; }
  /* No paint containment or overflow clip: the ⋮ hover circle starts 10 px above the row and was
     cut off (user report, 2026-12-14). Heights stay fixed, so windowing is unaffected; the text is
     nowrap and the thumbnail strip clips itself. */
  .ev { --row-top: 10px; position: relative; width: 100%; padding: var(--row-top) 0 calc(18px - var(--row-top));
        outline: none; contain: layout style; }
  .ev:not(.expanded) { height: 162px; }
  .ev.bare:not(.expanded) { height: 66px; }
  .ev.hasdesc:not(.expanded) { height: 208px; } /* + H_DESC (window.ts) */
  .ev.bare.hasdesc:not(.expanded) { height: 112px; }
  .dayhead { height: 72px; contain: layout paint style; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ev.expanded, .ev.selected { background: var(--vg-surface); }
  .ev.menuopen { background: var(--vg-raised); }
  .ev.fresh { animation: fresh 1.6s ease-out; }
  @keyframes fresh { from { background: color-mix(in srgb, var(--vg-person) 22%, transparent); } }
  .spine {
    position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
    top: calc(var(--spine-top, 40px) + var(--row-top, 0px)); bottom: 0; background: var(--vg-line);
  }
  .ev.last .spine { display: none; }
  /* the bit of line above the badge, joining the previous row (not for a day's first row) */
  .spine-head { position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
                top: 0; height: var(--row-top); background: var(--vg-line); }
  .ev.first .spine-head { display: none; }
  /* Expanded (ref 03): the line joins badge and player, then resumes under the stills. */
  .ev.expanded .spine { bottom: auto; height: max(0px, calc(60px - var(--spine-top) - 4px)); }
  .spine-tail { position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
                bottom: 0; height: 12px; background: var(--vg-line); }
  .ev.last .spine-tail { display: none; }
  .badges {
    position: absolute; left: var(--vg-gutter); top: var(--row-top, 0px); display: flex; flex-direction: column;
    z-index: 1;
  }
  .badge {
    width: var(--vg-badge); height: var(--vg-badge); border-radius: 50%; display: grid; place-items: center;
    background: var(--b-bg) padding-box; color: var(--b-fg); border: 2px solid var(--vg-bg);
    margin: 0 -2px -2px; /* the ring sits outside the 33 px disc, like Netatmo's gap; not above the row */
  }
  .ev.expanded .badge, .ev.selected .badge { border-color: var(--vg-surface); }
  .badge + .badge { margin-top: -16px; }
  .badge .i { width: var(--vg-badge-icon); height: var(--vg-badge-icon); }
  .t-person { --b-bg: var(--vg-person-bg); --b-fg: var(--vg-person); --chip-bg: var(--vg-person-bg); --chip-fg: var(--vg-person); }
  .t-car { --b-bg: var(--vg-car-bg); --b-fg: var(--vg-car); --chip-bg: var(--vg-car-bg); --chip-fg: var(--vg-car); }
  .t-cat { --b-bg: var(--vg-cat-bg); --b-fg: var(--vg-cat); --chip-bg: var(--vg-cat-bg); --chip-fg: var(--vg-cat); }
  .t-package { --b-bg: var(--vg-package-bg); --b-fg: var(--vg-package); --chip-bg: var(--vg-package-bg); --chip-fg: var(--vg-package); }
  .t-visitor { --b-bg: var(--vg-visitor-bg); --b-fg: var(--vg-visitor); --chip-bg: var(--vg-visitor-bg); --chip-fg: var(--vg-visitor); }
  .t-motion { --b-bg: var(--vg-motion-bg); --b-fg: var(--vg-motion); --chip-bg: var(--vg-motion-bg); --chip-fg: var(--vg-motion); }
  .t-alarm, .a-armed { --b-bg: var(--vg-armed-bg); --b-fg: var(--vg-armed); --chip-bg: var(--vg-armed-bg); --chip-fg: var(--vg-armed); }
  .a-disarmed { --b-bg: var(--vg-motion-bg); --b-fg: var(--vg-motion); }
  .a-triggered { --b-bg: var(--vg-triggered-bg); --b-fg: var(--vg-triggered); }
  .chip[aria-pressed="false"] .i { color: var(--chip-fg, inherit); }

  .head { display: flex; align-items: flex-start; padding-left: var(--vg-text-x); min-height: 48px; }
  .titles { flex: 1; min-width: 0; padding-top: 1px; cursor: pointer; }
  .etitle { font-size: 17px; line-height: 22px; font-weight: 600; margin: 0;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .esub { font-size: 15px; line-height: 20px; color: var(--vg-muted); margin-top: 3px;
          font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .alarm .titles { cursor: default; }
  .alarm.a-triggered .etitle { color: var(--vg-triggered); }
  /* the AI's sentence: two lines on a closed row (fixed height), all of it when open */
  .desc { margin: 6px var(--vg-gutter) 0 var(--vg-text-x); font-size: 14px; line-height: 20px; overflow-wrap: anywhere; }
  .desc .i { display: inline-block; width: 14px; height: 14px; margin-right: 5px; vertical-align: -2px; color: var(--vg-muted); }
  .ev:not(.expanded) .desc { height: 40px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .detail .desc { margin: 14px 0 0; font-size: 16px; line-height: 23px; max-width: 70ch; }
  .actions { display: flex; margin-top: -10px; margin-right: 2px; }
  .actions .iconbtn { color: var(--vg-text); }
  .actions .iconbtn .i { width: 24px; height: 24px; }

  .thumbs {
    display: flex; gap: var(--vg-gap); overflow: hidden;
    padding: 14px var(--vg-gutter) 0 var(--vg-text-x);
  }
  /* scroll-padding: snapping aligns the first still under the title, not at the strip's edge
     (it started 52 px left, over the timeline line). The strip paints above the line when scrolled. */
  .thumbs.scroll { overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none;
                   scroll-padding-left: var(--vg-text-x); position: relative; z-index: 1; }
  .ev.expanded .thumbs.scroll { scroll-padding-left: var(--vg-gutter); }
  .thumbs.scroll:focus-visible { outline: 2px solid var(--vg-person); outline-offset: -2px; border-radius: 8px; }
  .thumbs::-webkit-scrollbar { display: none; }
  .ev.expanded .thumbs { padding-left: var(--vg-gutter); padding-top: 10px; }
  .thumb {
    width: var(--vg-thumb); height: var(--vg-thumb); border-radius: var(--vg-thumb-r); flex: none;
    object-fit: cover; background: var(--vg-placeholder); scroll-snap-align: start; display: block;
    border: 0; padding: 0; overflow: hidden;
  }
  .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .thumb { position: relative; }
  /* smart-crop status badge (bottom right): quiet, readable on any picture */
  .cs {
    position: absolute; right: 5px; bottom: 5px; width: 20px; height: 20px; border-radius: 10px;
    display: grid; place-items: center; background: rgba(0, 0, 0, 0.6); color: #fff;
    pointer-events: none;
  }
  .cs .i { width: 13px; height: 13px; }
  .cs-pending { color: #ffd479; }
  .cs-error { color: #ff8a80; }
  .thumb.empty { display: grid; place-items: center; color: var(--vg-muted); }
  .player-wrap { padding: 12px var(--vg-gutter) 0; }
  /* a moment seen by several cameras: pick whose clip plays */
  .camsw { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 10px; }
  .camt { color: inherit; opacity: 0.7; font-variant-numeric: tabular-nums; }

  /* ---------------------------------------------------------------- detail pane (split) */
  .detail { flex: 1; min-width: 0; overflow-y: auto; padding: 20px 24px 32px; }
  .detail .etitle { font-size: 22px; line-height: 28px; }
  .detail .esub { font-size: 16px; }
  .detail .head { padding-left: 0; align-items: center; gap: 12px; }
  .detail .badges { position: static; flex-direction: row; gap: 6px; }
  .detail .badge + .badge { margin-top: 0; }
  .detail .stills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 16px; }
  .detail .stills .thumb { width: 120px; height: 120px; }
  .detail .buttons { display: flex; gap: 10px; margin-top: 20px; }
  .btn {
    height: 40px; padding: 0 16px 0 12px; border-radius: 20px; display: inline-flex; align-items: center;
    gap: 8px; background: var(--vg-chip); font-size: 15px; font-weight: 500;
  }
  .btn.danger { color: var(--vg-danger); }
  .btn.primary { background: var(--vg-text); color: var(--vg-bg); }
  .detail vigie-player { max-width: 960px; }
  .ev.selected::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--vg-person); }
  .lightbox { padding: 16px; }
  .lightbox img { max-width: 100%; max-height: 100%; border-radius: 12px; object-fit: contain; }
  .lightbox .iconbtn { position: absolute; top: 50%; color: #fff; background: rgba(0, 0, 0, 0.45); }
  .lb-prev { left: 12px; } .lb-next { right: 12px; }
  .placeholder { color: var(--vg-muted); display: grid; place-items: center; height: 100%; font-size: 16px; }

  /* ---------------------------------------------------------------- overlays */
  .menu-catcher { position: absolute; inset: 0; z-index: 19; }
  .calsheet {
    position: absolute; z-index: 20; top: 70px; right: var(--vg-gutter); width: min(360px, calc(100% - 32px));
    background: var(--vg-raised); border-radius: 16px; padding: 12px 12px 14px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  }
  .daybar { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 0 12px;
            font-size: 15px; font-weight: 600; }
  .daybar .btn { height: 34px; font-size: 14px; white-space: nowrap; flex: none; }
  .daybar > span { min-width: 0; }
  .daynote { display: block; font-size: 13px; font-weight: 400; color: var(--vg-muted); margin-top: 2px; }
  .menu {
    position: absolute; z-index: 20; min-width: 242px; background: var(--vg-raised); border-radius: 12px;
    padding: 6px 0; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.45);
  }
  .menu button {
    display: flex; align-items: center; gap: 16px; width: 100%; height: 56px; padding: 0 20px;
    font-size: 17px; text-align: left;
  }
  .menu button:hover, .menu button:focus-visible { background: color-mix(in srgb, var(--vg-text) 7%, transparent); }
  .menu .danger { color: var(--vg-danger); }
  .menu .i { width: 22px; height: 22px; }
  .scrim { position: absolute; inset: 0; z-index: 30; background: var(--vg-scrim); display: grid; place-items: center;
           padding: 24px; }
  .dialog { background: var(--vg-raised); border-radius: 16px; padding: 22px 22px 14px; max-width: 360px; width: 100%; }
  .dialog h2 { font-size: 19px; line-height: 24px; margin: 0 0 8px; font-weight: 600; }
  .dialog p { margin: 0; color: var(--vg-muted); font-size: 15px; line-height: 21px; }
  .dialog .row { display: flex; justify-content: flex-end; gap: 6px; margin-top: 18px; }
  .dialog .row button { height: 40px; padding: 0 14px; border-radius: 20px; font-weight: 600; font-size: 15px; }
  .dialog .row .danger { color: var(--vg-danger); }
  .toast {
    position: absolute; left: 50%; bottom: 20px; transform: translateX(-50%); z-index: 25;
    background: var(--vg-text); color: var(--vg-bg); border-radius: 12px; padding: 0 8px 0 16px; height: 48px;
    display: flex; align-items: center; gap: 12px; font-size: 15px; white-space: nowrap;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  }
  .toast button { font-weight: 700; padding: 0 10px; height: 40px; }
  .pill {
    position: absolute; top: 8px; left: 50%; transform: translateX(-50%); z-index: 15;
    background: var(--vg-text); color: var(--vg-bg); border-radius: 18px; height: 36px; padding: 0 16px;
    font-size: 14px; font-weight: 600; box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35);
  }
  .banner {
    margin: 10px var(--vg-gutter) 0; padding: 10px 12px; border-radius: 10px; background: var(--vg-surface);
    color: var(--vg-muted); font-size: 14px; display: flex; flex-direction: column; gap: 8px;
  }
  .banner .bar { height: 4px; border-radius: 2px; background: var(--vg-line); overflow: hidden; }
  .banner .bar div { height: 100%; background: var(--vg-person); transition: width 0.4s; }
  .banner.warn { color: var(--vg-text); flex-direction: row; align-items: center; gap: 10px; }

  /* ---------------------------------------------------------------- states */
  .state { padding: 28px var(--vg-gutter) 0 var(--vg-text-x); position: relative; color: var(--vg-muted); }
  .state .spine { top: 0; bottom: auto; height: 120px; opacity: 0.5;
                  background: linear-gradient(var(--vg-line), transparent); }
  .state h2 { color: var(--vg-text); font-size: 17px; font-weight: 600; margin: 0 0 6px; line-height: 22px; }
  .state p { margin: 0 0 14px; font-size: 15px; line-height: 21px; }
  .skeleton .badge { background: var(--vg-placeholder); box-shadow: none; }
  .bone { background: var(--vg-placeholder); border-radius: 6px; height: 16px; }
  .shimmer { animation: shimmer 1.2s ease-in-out infinite alternate; }
  @keyframes shimmer { from { opacity: 0.55; } to { opacity: 1; } }
  .error-card { padding: 24px var(--vg-gutter); display: flex; gap: 12px; align-items: flex-start; }
  .error-card .etitle, .error-card .esub { white-space: normal; }

  .debug {
    position: absolute; z-index: 24; left: 8px; right: 8px; bottom: 8px; max-height: 58%; overflow: auto;
    background: rgba(8, 10, 14, 0.94); color: #e8ecf2; border: 1px solid #2e3440; border-radius: 12px;
    padding: 10px 12px; font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  .dbg-head { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .dbg-head strong { flex: 1; font: 600 14px var(--vg-font); }
  .dbg-head .btn { height: 32px; font: 500 13px var(--vg-font); }
  .debug dl { display: grid; grid-template-columns: max-content 1fr; gap: 2px 10px; margin: 0 0 6px; }
  .debug dt { color: #8f9bb3; } .debug dd { margin: 0; word-break: break-word; }
  .debug h3 { font: 600 12px var(--vg-font); color: #8f9bb3; margin: 8px 0 2px; }
  .dbg-list { margin: 0; padding: 0; list-style: none; }
  .dbg-list .bad { color: #ff8a80; }
  @media (prefers-reduced-motion: reduce) {
    .ev.fresh, .shimmer { animation: none; }
    .banner .bar div { transition: none; }
  }
`;
var is = Object.defineProperty, P = (r, e, t, s) => {
  for (var i = void 0, a = r.length - 1, o; a >= 0; a--)
    (o = r[a]) && (i = o(e, t, i) || i);
  return i && is(e, t, i), i;
};
const Le = class Le extends D {
  constructor() {
    super(...arguments), this.lang = "fr", this.events = [], this.loading = !0, this.hasMore = !1, this.busy = /* @__PURE__ */ new Set(), this.cursor = null;
  }
  connectedCallback() {
    super.connectedCallback(), this.load(!0);
  }
  async load(e) {
    this.loading = !0;
    try {
      const t = await this.api.call({
        type: "vigie/trash",
        limit: 40,
        ...e || !this.cursor ? {} : { before: this.cursor }
      });
      this.events = e ? t.events : [...this.events, ...t.events], this.cursor = t.next_cursor, this.hasMore = t.has_more;
    } catch (t) {
      this.toast(this.t(E(t)));
    } finally {
      this.loading = !1;
    }
  }
  toast(e) {
    this.dispatchEvent(new CustomEvent("vg-toast", { detail: { msg: e }, bubbles: !0, composed: !0 }));
  }
  confirm(e) {
    this.dispatchEvent(new CustomEvent("vg-confirm", { detail: e, bubbles: !0, composed: !0 }));
  }
  async act(e, t) {
    const s = async () => {
      this.busy = /* @__PURE__ */ new Set([...this.busy, e.key]);
      try {
        await this.api.call({ type: t === "restore" ? "vigie/restore" : "vigie/purge", key: e.key }), this.events = this.events.filter((i) => i.key !== e.key), t === "restore" && (this.toast(this.t("toast.restored")), this.dispatchEvent(new CustomEvent("vg-restored", { detail: { key: e.key }, bubbles: !0, composed: !0 })));
      } catch (i) {
        this.toast(this.t(E(i)));
      } finally {
        const i = new Set(this.busy);
        i.delete(e.key), this.busy = i;
      }
    };
    t === "restore" ? await s() : this.confirm({
      title: this.t("trash.delete_forever"),
      body: this.t("trash.confirm_forever"),
      ok: this.t("delete"),
      danger: !0,
      run: s
    });
  }
  emptyAll() {
    this.confirm({
      title: this.t("trash.empty"),
      body: this.t("trash.confirm_empty"),
      ok: this.t("trash.empty"),
      danger: !0,
      run: async () => {
        try {
          await this.api.call({ type: "vigie/purge", all: !0 }), this.events = [], this.hasMore = !1;
        } catch (e) {
          this.toast(this.t(E(e)));
        }
      }
    });
  }
  loc(e) {
    return this.sc.locations.find((t) => t.key === e)?.name ?? e;
  }
  render() {
    const e = this.t, t = V(this.sc.time_zone);
    return !this.loading && !this.events.length ? d`<div class="state"><div class="spine"></div><h2>${e("trash.empty_state")}</h2></div>` : d`
      ${this.events.length ? d`<div class="top"><button class="btn danger" @click=${this.emptyAll}>
        ${v(m.deleteForever, 20)}${e("trash.empty")}</button></div>` : h}
      ${this.events.map((s) => d`<div class="row" data-key=${s.key}>
        <div class="badges">${s.types.map((i) => d`<span class="badge t-${i}">${v(G[i], 19)}</span>`)}</div>
        <p class="etitle">${ae(s.types, e)}</p>
        <div class="esub">${U(s.day, t, this.lang, e)} • ${s.time} • ${this.loc(s.location)}</div>
        <div class="meta">${s.purge_at ? e("trash.purge_on", { date: ai(s.purge_at, this.sc.time_zone, this.lang) }) : e("trash.never")}</div>
        <div class="acts">
          <button class="btn" ?disabled=${this.busy.has(s.key)} @click=${() => this.act(s, "restore")}>
            ${v(m.restore, 20)}${e("trash.restore")}</button>
          <button class="btn danger" ?disabled=${this.busy.has(s.key)} @click=${() => this.act(s, "purge")}>
            ${v(m.deleteForever, 20)}${e("trash.delete_forever")}</button>
        </div>
      </div>`)}
      ${this.hasMore ? d`<div class="more"><button class="btn" @click=${() => this.load(!1)}>…</button></div>` : h}`;
  }
};
Le.styles = [yt, ie`
    :host { display: block; height: 100%; overflow-y: auto; }
    .top { display: flex; justify-content: flex-end; padding: 12px var(--vg-gutter) 0; }
    .row { position: relative; padding: 14px var(--vg-gutter) 14px var(--vg-text-x); min-height: 92px; }
    .row + .row { border-top: 1px solid var(--vg-divider); }
    .row .badges { top: 14px; }
    .meta { color: var(--vg-muted); font-size: 13px; margin-top: 4px; }
    .acts { display: flex; gap: 8px; margin-top: 10px; flex-wrap: wrap; }
    .btn { height: 36px; font-size: 14px; }
    .more { display: flex; justify-content: center; padding: 16px; }
  `];
let H = Le;
P([
  w({ attribute: !1 })
], H.prototype, "api");
P([
  w({ attribute: !1 })
], H.prototype, "sc");
P([
  w({ attribute: !1 })
], H.prototype, "t");
P([
  w()
], H.prototype, "lang");
P([
  f()
], H.prototype, "events");
P([
  f()
], H.prototype, "loading");
P([
  f()
], H.prototype, "hasMore");
P([
  f()
], H.prototype, "busy");
customElements.get("vigie-trash") || customElements.define("vigie-trash", H);
const ss = 72, rs = 162, Qe = 66, as = 46, xt = 400;
function os(r) {
  const e = new Float64Array(r.length + 1);
  for (let t = 0; t < r.length; t++) e[t + 1] = e[t] + r[t];
  return e;
}
function X(r, e) {
  const t = r.length - 1;
  if (t <= 0) return 0;
  let s = 0, i = t - 1;
  for (; s < i; ) {
    const a = s + i + 1 >> 1;
    r[a] <= e ? s = a : i = a - 1;
  }
  return s;
}
function ns(r, e, t, s = xt) {
  return r.length - 1 <= 0 ? { first: 0, last: -1 } : {
    first: X(r, Math.max(0, e - s)),
    last: X(r, e + t + s)
  };
}
var ls = Object.defineProperty, $ = (r, e, t, s) => {
  for (var i = void 0, a = r.length - 1, o; a >= 0; a--)
    (o = r[a]) && (i = o(e, t, i) || i);
  return i && ls(e, t, i), i;
};
const ve = "0.5.1", ds = {
  fr: {
    title: "Titre",
    show_title: "Afficher le titre de la carte",
    show_title_help: "Masqué : le calendrier et la corbeille passent dans la barre des filtres (idéal quand la carte a sa propre page).",
    show_crop_status: "Indicateur d'analyse sur les miniatures",
    show_crop_status_help: "Sablier : pas encore analysée · cadre : recadrée sur le sujet · coche : rien à recadrer.",
    theme: "Thème",
    theme_netatmo: "Netatmo (sombre)",
    theme_ha: "Thème de Home Assistant",
    layout: "Disposition",
    auto: "Automatique",
    layout_phone: "Une colonne",
    layout_split: "Deux volets",
    layout_help: "Automatique : deux volets à partir de 720 px de large.",
    filter_style: "Filtres",
    filter_menus: "Deux listes (caméras, détections)",
    filter_chips: "Pastilles",
    filter_style_help: "Automatique : pastilles en deux volets, deux listes en une colonne.",
    locations: "Emplacements proposés",
    locations_help: "Vide : tous les emplacements configurés.",
    types: "Types proposés",
    types_help: "Vide : tous les types.",
    default_filters: "Filtres au premier affichage",
    height: "Hauteur",
    height_help: "Vide : toute la hauteur en vue Panneau, sinon 80vh. Ex. 800px.",
    page_size: "Événements par page",
    show_motion: "Afficher « Mouvement »",
    sync_url: "Garder les filtres dans l'adresse",
    language: "Langue",
    debug: "Mode débogage"
  },
  en: {
    title: "Title",
    show_title: "Show the card title",
    show_title_help: "Hidden: the calendar and trash buttons move into the filter bar (best when the card has its own page).",
    show_crop_status: "Analysis badge on thumbnails",
    show_crop_status_help: "Hourglass: not analysed yet · frame: cropped on the subject · check: nothing to crop on.",
    theme: "Theme",
    theme_netatmo: "Netatmo (dark)",
    theme_ha: "Home Assistant theme",
    layout: "Layout",
    auto: "Automatic",
    layout_phone: "One column",
    layout_split: "Two panes",
    layout_help: "Automatic: two panes from 720 px wide.",
    filter_style: "Filters",
    filter_menus: "Two lists (cameras, detections)",
    filter_chips: "Chips",
    filter_style_help: "Automatic: chips on two panes, two lists on one column.",
    locations: "Offered locations",
    locations_help: "Empty: every configured location.",
    types: "Offered types",
    types_help: "Empty: every type.",
    default_filters: "Filters on first display",
    height: "Height",
    height_help: "Empty: full height in a Panel view, else 80vh. E.g. 800px.",
    page_size: "Events per page",
    show_motion: "Show “Motion”",
    sync_url: "Keep filters in the address",
    language: "Language",
    debug: "Debug mode"
  }
}, hs = 720, cs = 150, ps = 5e3, us = 320, et = ["location-changed", "popstate", "hashchange"], He = class He extends D {
  // ------------------------------------------------------------------ lifecycle
  constructor() {
    super(), this.isPanel = !1, this.config = { type: "custom:vigie-card" }, this.raw = [], this.alarms = [], this.clipPick = /* @__PURE__ */ new Map(), this.hasMore = !1, this.load = "init", this.showSkeleton = !1, this.filters = { locations: [], types: [] }, this.scrolled = !1, this.width = 0, this.fresh = /* @__PURE__ */ new Set(), this.pending = 0, this.connLost = !1, this.diag = new ii(), this.api = new ti(() => this.hass, this.diag), this.cursor = null, this.loadingMore = !1, this.lastBulk = 0, this.started = !1, this.everScrolled = !1, this.gen = 0, this.view = "feed", this.staleFeed = !1, this.menuScrollTop = 0, this.debugOpen = !1, this.taps = [], this.homePath = "", this.linkSeq = 0, this.onLocation = () => {
      if (!this.started || window.location.pathname !== this.homePath) return;
      const e = Ye(window.location.hash);
      e && this.openLink(e);
    }, this.expandedH = 0, this.measuredVersion = 0, this.range = { first: 0, last: 12 }, this.viewH = 800, this.rafPending = !1, this.onScroll = () => {
      this.rafPending || (this.rafPending = !0, requestAnimationFrame(() => {
        this.rafPending = !1, this.updateRange();
      }));
    }, this.refreshing = !1, this.longPressed = !1, this.calOpen = !1, this.onChipsWheel = (e) => {
      const t = e.currentTarget;
      if (t.scrollWidth <= t.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const s = t.scrollWidth - t.clientWidth, i = Math.max(0, Math.min(s, t.scrollLeft + e.deltaY));
      i !== t.scrollLeft && (t.scrollLeft = i, e.preventDefault());
    }, this.onDropdownKey = (e) => {
      const t = [...this.renderRoot.querySelectorAll(".ddpanel button")], s = t.indexOf(e.composedPath()[0]);
      let i = -1;
      if (e.key === "ArrowDown") i = Math.min(t.length - 1, s + 1);
      else if (e.key === "ArrowUp") i = Math.max(0, s - 1);
      else if (e.key === "Home") i = 0;
      else if (e.key === "End") i = t.length - 1;
      else if (e.key === "Tab") {
        this.closeDropdown();
        return;
      } else return;
      t[i]?.focus(), e.preventDefault(), e.stopPropagation();
    }, this.thumbRetried = /* @__PURE__ */ new Set(), this.addEventListener("vg-download", (e) => void this.download(e.detail.key)), this.addEventListener("vg-toast", (e) => this.showToast(e.detail.msg)), this.addEventListener("vg-confirm", (e) => {
      this.confirm = e.detail;
    }), this.addEventListener("vg-restored", () => {
      this.staleFeed = !0;
    }), this.addEventListener("keydown", (e) => this.onKeyDown(e));
  }
  /** The rows: events that start together on several cameras are one moment (group.ts). */
  get events() {
    return this.grouped?.raw !== this.raw && (this.grouped = { raw: this.raw, rows: Yi(this.raw) }), this.grouped.rows;
  }
  // bumps on every reload: late responses of older loads are dropped
  // ------------------------------------------------------------------ Lovelace API
  setConfig(e) {
    if (!e || typeof e != "object") throw new Error("Invalid configuration");
    for (const i of e.types ?? []) if (!j.includes(i)) throw new Error(`Unknown type: ${i}`);
    if (e.theme && !["netatmo", "ha"].includes(e.theme)) throw new Error("theme: netatmo | ha");
    if (e.layout && !["auto", "phone", "split"].includes(e.layout)) throw new Error("layout: auto | phone | split");
    if (e.filter_style && !["auto", "menus", "chips"].includes(e.filter_style))
      throw new Error("filter_style: auto | menus | chips");
    if (e.page_size !== void 0 && !(e.page_size >= 10 && e.page_size <= 200))
      throw new Error("page_size: 10-200");
    const t = JSON.stringify(this.config) !== JSON.stringify(e);
    !!e.debug != !!this.config.debug && this.isConnected ? this.setDebug(!!e.debug) : e.debug && (this.debugOpen = !0), this.config = e;
    const s = e.default_filters ?? {};
    this.filters = { locations: [...s.locations ?? []], types: [...s.types ?? []] }, t && this.started && this.reload();
  }
  getCardSize() {
    return 12;
  }
  getGridOptions() {
    return { columns: "full", rows: "auto", min_rows: 8 };
  }
  static getStubConfig() {
    return {};
  }
  /** Visual editor (HA renders it with ha-form). Labels follow HA's language. */
  static getConfigForm() {
    const e = qe(void 0, document.documentElement.lang || navigator.language), t = Ze(e), s = ds[e];
    return {
      schema: [
        { name: "show_title", selector: { boolean: {} } },
        { name: "title", selector: { text: {} } },
        { type: "grid", name: "", schema: [
          { name: "theme", selector: { select: { mode: "dropdown", options: [
            { value: "netatmo", label: s.theme_netatmo },
            { value: "ha", label: s.theme_ha }
          ] } } },
          { name: "layout", selector: { select: { mode: "dropdown", options: [
            { value: "auto", label: s.auto },
            { value: "phone", label: s.layout_phone },
            { value: "split", label: s.layout_split }
          ] } } }
        ] },
        { name: "filter_style", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: s.auto },
          { value: "menus", label: s.filter_menus },
          { value: "chips", label: s.filter_chips }
        ] } } },
        { name: "locations", selector: { select: { multiple: !0, custom_value: !0, options: ["cour", "abri", "terrasse", "sonnette"].map((i) => ({ value: i, label: i })) } } },
        { name: "types", selector: { select: { multiple: !0, options: j.map((i) => ({ value: i, label: t(`type.${i}`) })) } } },
        { type: "expandable", name: "default_filters", title: s.default_filters, schema: [
          { name: "locations", selector: { select: { multiple: !0, custom_value: !0, options: ["cour", "abri", "terrasse", "sonnette"].map((i) => ({ value: i, label: i })) } } },
          { name: "types", selector: { select: { multiple: !0, options: j.map((i) => ({ value: i, label: t(`type.${i}`) })) } } }
        ] },
        { type: "grid", name: "", schema: [
          { name: "height", selector: { text: {} } },
          { name: "page_size", selector: { number: { min: 10, max: 200, mode: "box" } } }
        ] },
        { type: "grid", name: "", schema: [
          { name: "show_motion", selector: { boolean: {} } },
          { name: "sync_url", selector: { boolean: {} } }
        ] },
        { type: "grid", name: "", schema: [
          { name: "show_crop_status", selector: { boolean: {} } }
        ] },
        { type: "grid", name: "", schema: [
          { name: "language", selector: { select: { mode: "dropdown", options: [
            { value: "auto", label: s.auto },
            { value: "fr", label: "Français" },
            { value: "en", label: "English" }
          ] } } },
          { name: "debug", selector: { boolean: {} } }
        ] }
      ],
      computeLabel: (i) => s[i.name] ?? i.name,
      computeHelper: (i) => s[`${i.name}_help`]
    };
  }
  /** Keyboard (SPEC §6.5). Only while focus is inside the card: never steals keys from HA. */
  onKeyDown(e) {
    const t = e.composedPath()[0], s = t?.tagName ?? "";
    if (s === "INPUT" || s === "TEXTAREA" || t?.isContentEditable || e.ctrlKey || e.metaKey || e.altKey) return;
    const i = e.key;
    if (i === "Escape") {
      if (this.confirm) this.confirm = void 0;
      else if (this.lightbox) this.lightbox = void 0;
      else if (this.menu) this.closeMenu();
      else if (this.dd) this.closeDropdown(!0);
      else if (this.calOpen) this.calOpen = !1;
      else if (this.expanded)
        this.expanded = void 0, this.focusSelected();
      else return;
      e.preventDefault(), e.stopPropagation();
      return;
    }
    if (this.confirm || this.menu || this.dd || this.calOpen || this.view !== "feed") return;
    if (this.lightbox) {
      if (i === "ArrowLeft" || i === "ArrowRight") this.stepLightbox(i === "ArrowRight" ? 1 : -1);
      else return;
      e.preventDefault();
      return;
    }
    const a = s === "BUTTON", o = this.events.find((n) => n.key === this.selected);
    switch (i) {
      case "ArrowDown":
      case "j":
        this.moveSel(1);
        break;
      case "ArrowUp":
      case "k":
        this.moveSel(-1);
        break;
      case "Home":
        this.selectAt(0);
        break;
      case "End":
        this.selectAt(this.events.length - 1);
        break;
      case "Enter":
        if (a || !o) return;
        this.split ? this.player()?.focusPlayer() : o.has_clip && this.toggle(o);
        break;
      case " ":
        if (a) return;
        if (this.player()) this.player().toggle();
        else if (o?.has_clip && !this.split)
          this.expanded = o.key, this.updateComplete.then(() => this.player()?.play());
        else return;
        break;
      case "m":
        this.player()?.toggleMute();
        break;
      case "f":
        this.player()?.fullscreen();
        break;
      case "t":
        this.backToLatest();
        break;
      case "c":
        this.calOpen = !0;
        break;
      case "Delete":
        if (o && this.canDelete()) this.askDelete(o.key);
        else return;
        break;
      case "d":
        if (o?.has_clip) this.download(this.clipOf(o).key);
        else return;
        break;
      default:
        return;
    }
    e.preventDefault(), e.stopPropagation();
  }
  player() {
    const e = this.split ? ".detail vigie-player" : ".ev.expanded vigie-player";
    return this.renderRoot.querySelector(e);
  }
  moveSel(e) {
    const t = this.events.findIndex((s) => s.key === this.selected);
    this.selectAt(t < 0 ? 0 : Math.max(0, Math.min(this.events.length - 1, t + e))), t >= this.events.length - 6 && this.loadMore();
  }
  selectAt(e) {
    const t = this.events[e];
    if (!t) return;
    !this.split && this.expanded && this.expanded !== t.key && (this.expanded = void 0), this.selected = t.key;
    const s = this.feedModel().index.get(t.key);
    s !== void 0 && (this.scrollToIndex(s), this.updateRange()), this.focusSelected();
  }
  async focusSelected(e = 3) {
    await this.updateComplete;
    const t = this.renderRoot.querySelector(`.ev[data-key="${this.selected}"]`);
    t ? t.focus({ preventScroll: !0 }) : e > 0 && requestAnimationFrame(() => void this.focusSelected(e - 1));
  }
  /** 5 taps on the title within 3 s opens the overlay (for reports from a phone). */
  onTitleTap() {
    const e = Date.now();
    this.taps = [...this.taps.filter((t) => e - t < 3e3), e], this.taps.length >= 5 && (this.taps = [], this.setDebug(!this.debugOpen));
  }
  setDebug(e) {
    if (this.debugOpen = e, window.clearInterval(this.statusTimer), window.clearTimeout(this.bulkTimer), this.bulkTimer = void 0, this.diagUnsub?.(), this.diagUnsub = void 0, !e) return;
    const t = async () => {
      try {
        this.status = await this.api.call({ type: "vigie/status" });
      } catch (s) {
        this.diag.error("status", s);
      }
    };
    t(), this.statusTimer = window.setInterval(t, 5e3), this.diagUnsub = this.diag.onChange(() => this.requestUpdate());
  }
  reportText() {
    const e = this.status?.index ?? {};
    return this.diag.report({
      card: ve,
      backend: this.sc?.version ?? "?",
      layout: this.split ? "split" : "phone",
      width: this.width,
      language: this.uiLang,
      theme: this.config.theme ?? "netatmo",
      events_loaded: this.events.length,
      filters: Ae(this.filters) || "none",
      index: { phase: e.phase, progress: e.progress, files: e.files_indexed, timings: e.timings },
      stats: this.status?.stats ?? {},
      watch_mode: this.status?.watch_mode ?? "?",
      backend_errors: this.status?.errors ?? []
    });
  }
  async copyReport() {
    const e = this.reportText();
    try {
      await navigator.clipboard.writeText(e);
    } catch {
      const t = document.createElement("textarea");
      t.value = e, this.renderRoot.appendChild(t), t.select(), document.execCommand("copy"), t.remove();
    }
    this.showToast(this.t("debug.copied"), void 0, 2500);
  }
  renderDebug() {
    if (!this.debugOpen) return h;
    const e = this.diag, t = (i) => new Date(i).toISOString().slice(11, 19), s = this.status?.index ?? {};
    return d`<aside class="debug" aria-label=${this.t("debug.title")}>
      <div class="dbg-head"><strong>${this.t("debug.title")}</strong>
        <button class="btn" @click=${() => void this.copyReport()}>${v(m.copy, 18)}${this.t("debug.copy")}</button>
        <button class="iconbtn" aria-label="×" @click=${() => this.setDebug(!1)}>${v(m.close)}</button></div>
      <dl>
        <dt>versions</dt><dd>card ${ve} · backend ${this.sc?.version ?? "?"}</dd>
        <dt>layout</dt><dd>${this.split ? "split" : "phone"} · ${this.width}px · ${this.uiLang}</dd>
        <dt>timings</dt><dd>${Object.entries(e.marks).map(([i, a]) => `${i} ${a}ms`).join(" · ")}</dd>
        <dt>index</dt><dd>${s.phase ?? "?"} ${s.progress ?? ""}% · ${this.status?.watch_mode ?? ""}</dd>
        <dt>hevc</dt><dd>${e.hevc ?? "—"}</dd>
      </dl>
      <h3>API</h3>
      <ol class="dbg-list">${[...e.calls].reverse().map((i) => d`<li class=${i.ok ? "" : "bad"}>
        ${t(i.at)} ${i.type} ${i.ms}ms ${i.bytes}B ${i.ok ? "" : `ERR ${i.code ?? ""}`}</li>`)}</ol>
      ${e.errors.length ? d`<h3>Errors</h3><ol class="dbg-list">${[...e.errors].reverse().map((i) => d`<li class="bad">${t(i.at)} [${i.where}] ${i.msg}</li>`)}</ol>` : h}
      ${e.video.length ? d`<h3>Video</h3><ol class="dbg-list">${[...e.video].reverse().map((i) => d`<li>${t(i.at)} ${i.ev} ${i.detail ?? ""}</li>`)}</ol>` : h}
    </aside>`;
  }
  stepLightbox(e) {
    const t = this.lightbox, s = this.events.find((i) => i.key === t?.key);
    !t || !s || (this.lightbox = { ...t, i: (t.i + e + s.thumbs.length) % s.thumbs.length });
  }
  canDownload(e) {
    return e.has_clip;
  }
  /** The event whose clip a row plays (a moment can hold several cameras' clips). */
  clipOf(e) {
    return Wi(e, this.clipPick.get(e.key));
  }
  canDelete() {
    return !!this.sc?.can_delete;
  }
  openMenu(e, t) {
    t.stopPropagation();
    const s = t.currentTarget, i = this.renderRoot.querySelector(".card").getBoundingClientRect(), a = s.getBoundingClientRect();
    this.menuOpener = s, this.menuScrollTop = this.feed?.scrollTop ?? 0, this.menu = { key: e.key, top: a.bottom - i.top + 2, right: Math.max(8, i.right - a.right) }, this.updateComplete.then(() => this.renderRoot.querySelector(".menu button")?.focus());
  }
  closeMenu() {
    this.menu = void 0, this.menuOpener?.focus();
  }
  askDelete(e) {
    this.menu = void 0;
    const t = this.sc?.retention_days ?? 30;
    this.confirm = {
      title: this.t("confirm.title"),
      body: t > 0 ? this.t("confirm.body", { days: t }) : this.t("confirm.body_never"),
      ok: this.t("delete"),
      danger: !0,
      run: () => this.deleteEvent(e)
    };
  }
  /** Deleting a row deletes every camera's event of that moment (each one goes to the trash). */
  async deleteEvent(e) {
    const t = this.events.find((o) => o.key === e), s = t ? T(t) : [], i = [];
    let a;
    for (const o of s)
      try {
        await this.api.call({ type: "vigie/delete", key: o.key }), i.push(o);
      } catch (n) {
        a = n;
        break;
      }
    if (i.length) {
      const o = new Set(i.map((n) => n.key));
      this.raw = this.raw.filter((n) => !o.has(n.key)), this.expanded === e && (this.expanded = void 0), this.selected === e && (this.selected = void 0);
    }
    if (a) {
      this.showToast(this.t(E(a)));
      return;
    }
    this.showToast(this.t("toast.deleted"), { label: this.t("undo"), run: () => void this.undoDelete(i) });
  }
  async undoDelete(e) {
    try {
      for (const s of e) await this.api.call({ type: "vigie/restore", key: s.key });
      const t = new Map((await this.api.refresh(e.map((s) => s.key))).events.map((s) => [s.key, s]));
      for (const s of e) {
        const i = t.get(s.key) ?? s;
        this.raw.some((a) => a.key === i.key) || this.insertSorted(i);
      }
      this.showToast(this.t("toast.restored"));
    } catch (t) {
      this.showToast(this.t(E(t)));
    }
  }
  async runConfirm() {
    const e = this.confirm;
    this.confirm = void 0, await e?.run();
  }
  openTrash() {
    this.menu = void 0, this.expanded = void 0, this.view = "trash";
  }
  closeTrash() {
    this.view = "feed", this.staleFeed && (this.staleFeed = !1, this.reload());
  }
  renderMenu() {
    const e = this.menu;
    if (!e) return h;
    const t = this.events.find((i) => i.key === e.key);
    if (!t) return h;
    const s = this.t;
    return d`<div class="menu-catcher" @click=${() => this.closeMenu()}></div>
      <div class="menu" role="menu" style="top:${e.top}px;right:${e.right}px"
          @keydown=${(i) => this.menuKeys(i)}>
        ${this.canDownload(t) ? d`<button role="menuitem" @click=${() => {
      this.menu = void 0, this.download(this.clipOf(t).key);
    }}>
          ${v(m.download)}${s("menu.download")}</button>` : h}
        ${this.canDelete() ? d`<button role="menuitem" class="danger" @click=${() => this.askDelete(t.key)}>
          ${v(m.delete)}${s("menu.delete")}</button>` : h}
      </div>`;
  }
  menuKeys(e) {
    const t = [...this.renderRoot.querySelectorAll(".menu button")], s = t.indexOf(this.renderRoot.activeElement);
    if (e.key === "ArrowDown") t[(s + 1) % t.length]?.focus();
    else if (e.key === "ArrowUp") t[(s - 1 + t.length) % t.length]?.focus();
    else if (e.key === "Tab") this.menu = void 0;
    else return;
    e.preventDefault();
  }
  renderConfirm() {
    const e = this.confirm;
    if (!e) return h;
    const t = this.t;
    return d`<div class="scrim" @click=${(s) => {
      s.target === s.currentTarget && (this.confirm = void 0);
    }}>
      <div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="vg-dlg-t" aria-describedby="vg-dlg-b">
        <h2 id="vg-dlg-t">${e.title}</h2>
        <p id="vg-dlg-b">${e.body}</p>
        <div class="row">
          <button class="cancel" @click=${() => {
      this.confirm = void 0;
    }}>${t("cancel")}</button>
          <button class=${e.danger ? "danger" : ""} @click=${() => void this.runConfirm()}>${e.ok}</button>
        </div>
      </div></div>`;
  }
  connectedCallback() {
    super.connectedCallback(), performance.mark("vigie:connected"), this.diag.mark("connected"), this.ro = new ResizeObserver((e) => {
      const t = Math.round(e[0].contentRect.width);
      t !== this.width && (this.width = t);
    }), this.ro.observe(this);
    for (const e of et) window.addEventListener(e, this.onLocation);
    this.hass && !this.started && this.start();
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    for (const e of et) window.removeEventListener(e, this.onLocation);
    this.ro?.disconnect(), this.feedRO?.disconnect(), this.rowRO?.disconnect(), this.observedFeed = void 0, window.clearInterval(this.statusTimer), window.clearTimeout(this.bulkTimer), this.bulkTimer = void 0, this.diagUnsub?.(), this.unsub?.().catch(() => {
    }), this.unsub = void 0, this.started = !1;
  }
  willUpdate(e) {
    e.has("hass") && this.hass && !this.started && this.isConnected && this.start(), this.split && this.events.length && !this.events.some((s) => s.key === this.selected) && (this.selected = this.events[0].key);
    const t = this.config.theme ?? "netatmo";
    this.classList.toggle("theme-netatmo", t === "netatmo"), this.classList.toggle("theme-ha", t === "ha"), this.classList.toggle("light", t === "ha" && this.hass?.themes?.darkMode === !1);
  }
  updated(e) {
    this.observeFeed(), (e.has("raw") || e.has("alarms") || e.has("load")) && this.updateRange(), e.has("expanded") && this.observeExpanded(), !this.diag.marks.first_events && this.events.length && this.renderRoot.querySelector(".ev") && requestAnimationFrame(() => {
      this.diag.marks.first_events || (performance.mark("vigie:first_events"), this.diag.mark("first_events"));
    });
  }
  // ------------------------------------------------------------------ data
  get uiLang() {
    return qe(this.config.language, this.hass?.locale?.language ?? this.hass?.language);
  }
  get t() {
    return Ze(this.uiLang);
  }
  get tz() {
    return this.sc?.time_zone ?? this.hass?.config?.time_zone ?? "Europe/Paris";
  }
  get pageSize() {
    return this.config.page_size ?? 40;
  }
  async start() {
    this.started = !0;
    const e = this.hass?.connection;
    e?.addEventListener?.("disconnected", () => {
      this.connLost = !0;
    }), e?.addEventListener?.("ready", () => {
      this.connLost && (this.connLost = !1, this.reload());
    }), this.config.debug && this.setDebug(!0), this.homePath = window.location.pathname;
    const t = Ye(window.location.hash), s = this.config.default_filters ?? {};
    this.filters = Zi({
      hash: t ? "" : window.location.hash,
      storage: window.localStorage,
      path: this.storePath,
      syncUrl: this.config.sync_url !== !1,
      defaults: { locations: [...s.locations ?? []], types: [...s.types ?? []] }
    }), t ? await this.openLink(t) : await this.reload();
  }
  rowOf(e) {
    return this.events.find((t) => T(t).some((s) => s.key === e));
  }
  /** Open and play one event, wherever it is in the feed (`#vigie=e:<key>`, SPEC §6.4). */
  async openLink(e) {
    const t = ++this.linkSeq, s = We(window.location.hash, { locations: [], types: [] });
    history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}${s}`), this.menu = this.confirm = this.dd = this.lightbox = void 0, this.calOpen = !1, this.view = "feed";
    let i;
    try {
      i = await this.api.event(e);
    } catch (l) {
      this.diag.error("link", l), this.load !== "ready" && await this.reload(), this.load === "ready" && this.showToast(this.t(l?.code === "not_found" ? "link.gone" : E(l)));
      return;
    }
    if (!this.rowOf(e)) {
      this.filters = { locations: [], types: [], ...i.day === V(this.tz) ? {} : { day_to: i.day } }, await this.reload();
      for (let l = 0; l < 60 && t === this.linkSeq && this.load === "ready" && !this.rowOf(e) && this.hasMore && this.raw[this.raw.length - 1]?.ts >= i.ts; l++)
        this.loadingMore ? await new Promise((p) => window.setTimeout(p, 50)) : await this.loadMore();
    }
    for (let l = 0; l < 20 && !this.width; l++) await new Promise((p) => window.setTimeout(p, 50));
    await this.updateComplete;
    const a = this.rowOf(e);
    if (t !== this.linkSeq || !a) return;
    const o = this.feedModel().index.get(a.key);
    o !== void 0 && this.scrollToIndex(o), this.updateRange();
    const n = T(a).find((l) => l.key === e);
    n.has_clip ? await this.openClip(a, n) : n.thumbs.length && this.openThumb(a, n.thumbs[0]);
  }
  /** Load the first page. `soft`: a background refresh that keeps the list on screen and the
   *  open event open (used for "bulk" change notices, e.g. during the first indexing). */
  async reload(e = {}) {
    const t = ++this.gen, s = !!e.soft && this.load === "ready";
    this.loadError = void 0;
    let i;
    s || (this.load = "loading", this.showSkeleton = !1, i = window.setTimeout(() => {
      this.load === "loading" && (this.showSkeleton = !0);
    }, cs), this.expanded = void 0), this.pending = 0;
    const a = [];
    this.early = a, this.resubscribe(t);
    try {
      const [o, n] = await Promise.all([
        this.sc ? Promise.resolve(this.sc) : this.api.config(),
        this.api.events(this.filters, this.pageSize)
      ]);
      if (t !== this.gen) return;
      this.sc = o, this.raw = n.events, this.alarms = n.alarms ?? [], s && this.expanded && !this.events.some((l) => l.key === this.expanded) && (this.expanded = void 0), this.cursor = n.next_cursor, this.hasMore = n.has_more, this.load = "ready", this.diag.mark("first_page"), this.early = void 0;
      for (const l of a) this.onPush(l);
    } catch (o) {
      if (t !== this.gen) return;
      const n = o;
      this.loadError = n?.code === "unknown_command" ? "error.integration_missing" : E(o), this.load = "error", this.diag.error("load", o);
    } finally {
      window.clearTimeout(i);
    }
  }
  async loadMore() {
    if (!this.hasMore || this.loadingMore || this.load !== "ready") return;
    this.loadingMore = !0;
    const e = this.gen;
    try {
      const t = await this.api.events(this.filters, this.pageSize, this.cursor);
      if (e !== this.gen) return;
      const s = new Set(this.raw.map((i) => i.key));
      if (this.raw = [...this.raw, ...t.events.filter((i) => !s.has(i.key))], t.alarms?.length) {
        const i = new Set(this.alarms.map((a) => a.id));
        this.alarms = [...this.alarms, ...t.alarms.filter((a) => !i.has(a.id))];
      }
      this.cursor = t.next_cursor ?? this.cursor, this.hasMore = t.has_more;
    } catch (t) {
      this.diag.error("load_more", t);
    } finally {
      this.loadingMore = !1;
    }
  }
  async resubscribe(e) {
    const t = this.unsub;
    this.unsub = void 0, t?.().catch(() => {
    });
    try {
      const s = await this.api.subscribe(this.filters, (i) => {
        e === this.gen && (this.early ? this.early.push(i) : this.onPush(i));
      });
      e === this.gen ? this.unsub = s : s().catch(() => {
      });
    } catch (s) {
      this.diag.error("subscribe", s);
    }
  }
  onPush(e) {
    if (e.kind === "index") {
      this.sc && (this.sc = { ...this.sc, index: { phase: e.phase ?? "", progress: e.progress ?? 0 } });
      return;
    }
    if (e.kind === "bulk") {
      if (this.scrolled || this.filters.day_to || this.expanded || this.menu || this.confirm || this.lightbox || this.split && this.player()?.isPlaying) {
        this.pending += 1;
        return;
      }
      if (this.bulkTimer === void 0) {
        const i = Math.max(0, ps - (Date.now() - this.lastBulk));
        this.bulkTimer = window.setTimeout(() => {
          this.bulkTimer = void 0, this.lastBulk = Date.now(), this.reload({ soft: !0 });
        }, i);
      }
      return;
    }
    if (e.kind === "alarm") {
      const i = e.alarm;
      if (!i || this.alarms.some((a) => a.id === i.id)) return;
      if (this.scrolled || this.filters.day_to) {
        this.pending += 1;
        return;
      }
      this.alarms = [i, ...this.alarms].sort((a, o) => o.ts - a.ts || o.id - a.id), this.markFresh(`a-${i.id}`);
      return;
    }
    if (e.kind === "removed" && e.key) {
      this.raw = this.raw.filter((i) => i.key !== e.key), this.expanded && !this.events.some((i) => i.key === this.expanded) && (this.expanded = void 0);
      return;
    }
    const t = e.event;
    if (!t) return;
    const s = this.raw.findIndex((i) => i.key === t.key);
    if (s >= 0) {
      const i = [...this.raw];
      i[s] = t, this.raw = i;
      return;
    }
    if (e.kind !== "added" || this.filters.day_to) {
      e.kind === "added" && (this.pending += 1);
      return;
    }
    if (this.scrolled) {
      this.pending += 1;
      return;
    }
    this.insertSorted(t), this.markFresh(t.key);
  }
  /** Highlight a row that has just arrived, for a moment. */
  markFresh(e) {
    this.fresh = /* @__PURE__ */ new Set([...this.fresh, e]), window.setTimeout(() => {
      const t = new Set(this.fresh);
      t.delete(e), this.fresh = t;
    }, 1700);
  }
  insertSorted(e) {
    const t = [...this.raw];
    let s = 0;
    for (; s < t.length && t[s].ts > e.ts; ) s++;
    t.splice(s, 0, e), this.raw = t;
  }
  showPending() {
    this.pending = 0, this.scrollToIndex(0, "start"), this.reload();
  }
  // ------------------------------------------------------------------ derived
  get feed() {
    return this.renderRoot.querySelector(".feed");
  }
  get split() {
    const e = this.config.layout ?? "auto";
    return e === "split" || e === "auto" && this.width >= hs;
  }
  rowHeight(e) {
    return e.kind === "day" ? ss : e.kind === "alarm" ? Qe : !this.split && e.ev.key === this.expanded ? this.expandedH || 560 : (e.ev.thumbs.length ? rs : Qe) + (e.ev.description ? as : 0);
  }
  /** Day headers + events + exact offsets; rebuilt only when inputs change (O(n)). */
  feedModel() {
    const e = this.memo;
    if (e && e.events === this.events && e.alarms === this.alarms && e.expanded === this.expanded && e.measured === this.measuredVersion && e.split === this.split) return e;
    const t = [], s = /* @__PURE__ */ new Set(), i = /* @__PURE__ */ new Set();
    let a = "", o = "";
    const n = (y, k) => {
      y !== a && (o && s.add(o), i.add(k.id), a = y, t.push({ kind: "day", id: `d-${a}`, day: a })), t.push(k), o = k.id;
    }, l = this.alarms;
    let p = 0;
    const u = (y) => {
      for (; p < l.length && l[p].ts >= y; p++) n(l[p].day, { kind: "alarm", id: `a-${l[p].id}`, al: l[p] });
    };
    for (const y of this.events)
      u(y.ts), n(y.day, { kind: "event", id: `e-${y.key}`, ev: y });
    u(-1 / 0), o && s.add(o);
    const c = os(t.map((y) => this.rowHeight(y))), g = /* @__PURE__ */ new Map(), b = /* @__PURE__ */ new Map();
    return t.forEach((y, k) => {
      y.kind === "event" && (g.set(y.ev.key, k), b.set(y.ev.key, b.size + 1));
    }), this.memo = {
      events: this.events,
      alarms: this.alarms,
      expanded: this.expanded,
      measured: this.measuredVersion,
      split: this.split,
      items: t,
      lastOfDay: s,
      firstOfDay: i,
      offsets: c,
      index: g,
      evPos: b
    }, this.memo;
  }
  /** One scrollTop read per frame, before any DOM write of the frame: no layout thrash. */
  updateRange() {
    const e = this.feed;
    if (!e) return;
    const t = e.scrollTop;
    this.menu && Math.abs(t - this.menuScrollTop) > 24 && (this.menu = void 0);
    const { items: s, offsets: i } = this.feedModel();
    t > 0 && (this.everScrolled = !0);
    const a = ns(i, t, this.viewH, this.everScrolled ? xt : 0);
    (a.first !== this.range.first || a.last !== this.range.last) && (this.range = a);
    const o = t > 4;
    o !== this.scrolled && (this.scrolled = o), !o && this.pending && this.showPending();
    const n = s[X(i, t + 1)];
    if (n) {
      const c = n.kind === "day" ? n.day : n.kind === "alarm" ? n.al.day : n.ev.day;
      c !== this.topDay && (this.topDay = c);
    }
    a.last >= s.length - 8 && this.loadMore();
    const l = X(i, t), p = X(i, t + this.viewH), u = [];
    for (let c = l; c <= p; c++) {
      const g = s[c];
      g?.kind === "event" && u.push(g.ev);
    }
    this.refreshThumbs(u);
  }
  /** Scroll so that row i is visible (keyboard, calendar, live insert). */
  scrollToIndex(e, t = "nearest") {
    const s = this.feed;
    if (!s) return;
    const { offsets: i } = this.feedModel(), a = i[e], o = i[e + 1];
    t === "start" || a < s.scrollTop ? s.scrollTop = a : o > s.scrollTop + this.viewH && (s.scrollTop = o - this.viewH);
  }
  observeFeed() {
    const e = this.feed;
    !e || e === this.observedFeed || (this.observedFeed = e, this.feedRO?.disconnect(), this.feedRO = new ResizeObserver((t) => {
      this.viewH = Math.round(t[0].contentRect.height) || this.viewH, this.updateRange();
    }), this.feedRO.observe(e));
  }
  /** Measure the expanded row (the only row whose height isn't known in advance). */
  observeExpanded() {
    if (this.rowRO?.disconnect(), !this.expanded || this.split) return;
    const e = this.renderRoot.querySelector(`.slot[data-key="${this.expanded}"] > .ev`);
    e && (this.rowRO = new ResizeObserver(() => {
      const t = Math.ceil(e.getBoundingClientRect().height);
      t && Math.abs(t - this.expandedH) > 1 && (this.expandedH = t, this.measuredVersion++, this.requestUpdate());
    }), this.rowRO.observe(e));
  }
  /** Signed thumbnail links expire: refresh the visible ones a few minutes before. */
  async refreshThumbs(e) {
    const t = Date.now() / 1e3 + 300, s = e.filter((i) => i.thumbs.length && i.thumbs_exp < t).flatMap((i) => T(i).map((a) => a.key));
    if (!(!s.length || this.refreshing)) {
      this.refreshing = !0;
      try {
        const i = await this.api.refresh(s.slice(0, 200)), a = new Map(i.events.map((o) => [o.key, o]));
        this.raw = this.raw.map((o) => a.get(o.key) ?? o);
      } catch (i) {
        this.diag.error("refresh_thumbs", i);
      } finally {
        this.refreshing = !1;
      }
    }
  }
  locName(e) {
    return this.sc?.locations.find((t) => t.key === e)?.name ?? e;
  }
  thumbSrc(e, t = us) {
    return `${e}${e.includes("?") ? "&" : "?"}width=${t}`;
  }
  // ------------------------------------------------------------------ interactions
  toggle(e) {
    if (this.split) {
      this.selected = e.key;
      return;
    }
    this.expandedH = 0, this.expanded = this.expanded === e.key ? void 0 : e.key;
  }
  /** A tap on a picture plays its video, in the feed and in the detail pane (user, 2026-12-22:
   *  never the picture full size). Only a row without any video shows the picture itself. */
  openThumb(e, t) {
    const s = Ge(e, t);
    if (s) {
      this.openClip(e, s);
      return;
    }
    this.selected = e.key, this.lightbox = { key: e.key, i: e.thumbs.indexOf(t) };
  }
  async openClip(e, t) {
    if (this.selected = e.key, this.clipPick = new Map(this.clipPick).set(e.key, t.key), !this.split && this.expanded !== e.key) {
      this.expandedH = 0, this.expanded = e.key;
      const i = this.rowTop(e.key);
      this.feed && i !== void 0 && i < this.feed.scrollTop && (this.feed.scrollTop = i, this.updateRange());
    }
    await this.updateComplete;
    const s = this.player();
    await s?.updateComplete, s?.ev.key === t.key && (s.restart(), this.split || this.showWholeRow(e.key));
  }
  rowTop(e) {
    const { index: t, offsets: s } = this.feedModel(), i = t.get(e);
    return i === void 0 ? void 0 : s[i];
  }
  /** Scroll just enough to see the whole open row; if it's taller than the feed, its top. */
  showWholeRow(e) {
    const t = this.feed, s = this.rowTop(e), i = this.renderRoot.querySelector(`.slot[data-key="${e}"] > .ev`);
    if (!t || !i || s === void 0) return;
    const a = Math.min(s, s + i.offsetHeight - this.viewH);
    a > t.scrollTop && (t.scrollTop = a);
  }
  // ------------------------------------------------------------------ filters (SPEC §6.4)
  get storePath() {
    return window.location.pathname;
  }
  setFilters(e) {
    if (this.filters = e, qi(e, { storage: window.localStorage, path: this.storePath }), this.config.sync_url !== !1) {
      const t = We(window.location.hash, e);
      history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}${t}`);
    }
    this.feed?.scrollTo({ top: 0 }), this.reload();
  }
  toggleLocation(e) {
    if (this.longPressed) return;
    const t = this.filters.locations;
    this.setFilters({ ...this.filters, locations: t.includes(e) ? t.filter((s) => s !== e) : [...t, e] });
  }
  toggleType(e) {
    if (this.longPressed) return;
    const t = this.filters.types;
    this.setFilters({ ...this.filters, types: t.includes(e) ? t.filter((s) => s !== e) : [...t, e] });
  }
  /** "Seulement": right-click or long-press keeps only this chip. */
  only(e, t, s) {
    s?.preventDefault(), e === "location" ? this.setFilters({ ...this.filters, locations: [t] }) : this.setFilters({ ...this.filters, types: [t] }), this.showToast(`${this.t("filters.only")} : ${e === "location" ? this.locName(t) : this.t(`type.${t}`)}`, void 0, 2500);
  }
  pressStart(e, t, s) {
    s.pointerType !== "mouse" && (this.longPressed = !1, window.clearTimeout(this.longPressTimer), this.longPressTimer = window.setTimeout(() => {
      this.longPressed = !0, this.only(e, t), window.setTimeout(() => {
        this.longPressed = !1;
      }, 400);
    }, 550));
  }
  pressEnd() {
    window.clearTimeout(this.longPressTimer);
  }
  resetFilters() {
    this.setFilters({ locations: [], types: [] });
  }
  pickDay(e) {
    this.calOpen = !1, this.setFilters({ ...this.filters, day_to: e });
  }
  backToLatest() {
    this.setFilters({ ...this.filters, day_to: void 0 });
  }
  // ------------------------------------------------------------------ render
  render() {
    const e = this.t, t = V(this.tz), s = this.scrolled && this.topDay ? U(this.topDay, t, this.uiLang, e) : this.config.title ?? e("title"), i = this.config.height ?? (this.isPanel ? "calc(100dvh - var(--header-height, 56px))" : "80vh");
    return d`
      <ha-card class="card ${this.split ? "split" : ""}" style="--vg-height:${i}" role="region" aria-label=${this.config.title ?? e("title")}>
        <div class="header ${this.showTitle ? "" : "notitle"}">
          ${this.view === "trash" ? d`<div class="titlebar">
                <button class="iconbtn" aria-label=${e("back")} @click=${this.closeTrash}>${v(m.chevronLeft)}</button>
                <h1>${e("trash.title")}</h1></div>` : this.showTitle ? d`<div class="titlebar"><h1 @click=${this.onTitleTap}>${s}</h1>${this.renderTools()}</div>` : h}
          ${this.view === "feed" ? d`${this.showTitle ? this.renderFilters() : d`<div class="filterbar">${this.renderFilters()}${this.renderTools()}</div>`}
                ${this.renderDaybar()}` : d`<div style="height:12px"></div>`}
          <div class="divider"></div>
        </div>
        ${this.renderBanner()}
        <div class="body">
          ${this.view === "trash" ? d`<vigie-trash class="feed" .api=${this.api} .sc=${this.sc} .t=${e} .lang=${this.uiLang}></vigie-trash>` : d`${this.renderFeed(t)}${this.split ? this.renderDetail() : h}`}
        </div>
        ${this.calOpen && this.sc ? d`<div class="menu-catcher" @click=${() => {
      this.calOpen = !1;
    }}></div>
              <div class="calsheet" role="dialog" aria-label=${e("calendar")}>
                <vigie-calendar .api=${this.api} .filters=${{ ...this.filters, day_to: void 0 }} .t=${e}
                  tz=${this.tz} lang=${this.uiLang} selected=${this.filters.day_to ?? h}
                  @vg-day=${(a) => this.pickDay(a.detail.day)}></vigie-calendar></div>` : h}
        ${this.dd && this.useMenus && this.view === "feed" ? d`<div class="menu-catcher" @click=${() => this.closeDropdown()}></div>` : h}
        ${this.renderMenu()}
        ${this.renderDebug()}
        ${this.renderLightbox()}
        ${this.renderConfirm()}
        ${this.toast ? d`<div class="toast" role="status">${this.toast.msg}
              ${this.toast.action ? d`<button @click=${() => {
      const a = this.toast?.action;
      this.toast = void 0, a?.run();
    }}>
                ${this.toast.action.label}</button>` : h}</div>` : h}
        ${this.pending && this.load === "ready" ? d`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? e("new_event") : e("new_events", { n: this.pending })}</button>` : h}
      </ha-card>`;
  }
  /** The title is off by default (show_title): the card usually has its own page, whose
   *  toolbar already names it, so the calendar and trash buttons join the filter bar. */
  get showTitle() {
    return this.config.show_title === !0;
  }
  renderTools() {
    const e = this.t;
    return d`<div class="tools">
      <button class="iconbtn" aria-label=${e("calendar")} title=${e("calendar")} aria-expanded=${this.calOpen}
        @click=${() => {
      this.calOpen = !this.calOpen;
    }}>${v(m.calendar)}</button>
      ${this.canDelete() ? d`<button class="iconbtn" aria-label=${e("trash.open")} title=${e("trash.open")}
        @click=${this.openTrash}>${v(m.delete)}</button>` : h}</div>`;
  }
  /** The locations and types the filters offer (an empty list in the editor means "all"). */
  offered() {
    const e = (this.sc?.locations ?? []).filter((s) => !this.config.locations?.length || this.config.locations.includes(s.key));
    let t = this.config.types?.length ? this.config.types : j;
    return this.config.show_motion === !1 && (t = t.filter((s) => s !== "motion")), this.sc?.alarm || (t = t.filter((s) => s !== "alarm")), { locs: e, types: t };
  }
  /** Dropdowns or chips (filter_style). Auto: chips on two panes, where every chip fits without
   *  scrolling; two dropdowns (cameras, detections) on one column, where chips had to scroll (user). */
  get useMenus() {
    const e = this.config.filter_style ?? "auto";
    return e === "menus" || e === "auto" && !this.split;
  }
  renderFilters() {
    return this.useMenus ? this.renderMenus() : this.renderChips();
  }
  openDropdown(e, t) {
    if (this.dd === e) {
      this.closeDropdown();
      return;
    }
    this.ddOpener = t.currentTarget, this.dd = e, this.updateComplete.then(() => this.renderRoot.querySelector(".ddpanel button")?.focus());
  }
  closeDropdown(e = !1) {
    this.dd = void 0, e && this.ddOpener?.focus();
  }
  /** "Garage", "Garage +2", or the category's name when nothing is picked (= all). */
  ddLabel(e, t, s) {
    return e.length ? e.length === 1 ? t(e[0]) : `${t(e[0])} +${e.length - 1}` : s;
  }
  renderMenus() {
    const e = this.t, t = this.filters, s = t.types.length === 1 ? t.types[0] : void 0;
    return d`<div class="dropdowns" role="toolbar" aria-label=${e("filters.label")}>
      <button class="dd ${t.locations.length ? "on" : ""}" aria-haspopup="menu" aria-expanded=${this.dd === "loc"}
        aria-label="${e("filters.cameras")} : ${this.ddLabel(t.locations, (i) => this.locName(i), e("filters.all_cameras"))}"
        @click=${(i) => this.openDropdown("loc", i)}>
        <span>${this.ddLabel(t.locations, (i) => this.locName(i), e("filters.cameras"))}</span>
        ${v(m.chevronDown, 18)}</button>
      <button class="dd ${t.types.length ? "on" : ""} ${s ? `t-${s}` : ""}" aria-haspopup="menu" aria-expanded=${this.dd === "type"}
        aria-label="${e("filters.types")} : ${this.ddLabel(t.types, (i) => e(`type.${i}`), e("filters.all_types"))}"
        @click=${(i) => this.openDropdown("type", i)}>
        <span>${this.ddLabel(t.types, (i) => e(`type.${i}`), e("filters.types"))}</span>
        ${v(m.chevronDown, 18)}</button>
      ${this.renderDropdown()}
    </div>`;
  }
  /** The open list: several can be ticked; changes apply at once, the list stays open. */
  renderDropdown() {
    if (!this.dd || !this.sc || this.view !== "feed") return h;
    const e = this.t, { locs: t, types: s } = this.offered(), i = (n, l, p, u, c) => d`<button role="menuitemcheckbox" aria-checked=${n} class=${l} @click=${c}>
        <span class="ddi">${p}</span><span class="ddl">${u}</span>
        <span class="ddc">${n ? v(m.check, 20) : h}</span></button>`, a = this.dd === "loc", o = a ? this.filters.locations : this.filters.types;
    return d`<div class="ddpanel" role="menu" aria-label=${e(a ? "filters.cameras" : "filters.types")} @keydown=${this.onDropdownKey}>
        ${i(
      !o.length,
      "all",
      v(a ? m.cctv : m.eye, 20),
      e(a ? "filters.all_cameras" : "filters.all_types"),
      () => this.setFilters(a ? { ...this.filters, locations: [] } : { ...this.filters, types: [] })
    )}
        ${a ? t.map((n) => i(o.includes(n.key), "loc", fe(n.icon, 20), n.name, () => this.toggleLocation(n.key))) : s.map((n) => i(o.includes(n), `t-${n}`, v(G[n], 20), e(`type.${n}`), () => this.toggleType(n)))}
      </div>`;
  }
  renderChips() {
    if (!this.sc) return d`<div class="chips"></div>`;
    const e = this.t, { locs: t, types: s } = this.offered();
    return d`<div class="chips" role="toolbar" aria-label=${e("filters.label")} @wheel=${this.onChipsWheel}>
      ${t.map((i) => d`<button class="chip loc" aria-pressed=${this.filters.locations.includes(i.key)}
          @click=${() => this.toggleLocation(i.key)} @contextmenu=${(a) => this.only("location", i.key, a)}
          @pointerdown=${(a) => this.pressStart("location", i.key, a)}
          @pointerup=${this.pressEnd} @pointerleave=${this.pressEnd}>${fe(i.icon, 18)}${i.name}</button>`)}
      <span class="chipsep"></span>
      ${s.map((i) => d`<button class="chip t-${i}" aria-pressed=${this.filters.types.includes(i)}
          @click=${() => this.toggleType(i)} @contextmenu=${(a) => this.only("type", i, a)}
          @pointerdown=${(a) => this.pressStart("type", i, a)}
          @pointerup=${this.pressEnd} @pointerleave=${this.pressEnd}>${v(G[i], 18)}${e(`type.${i}`)}</button>`)}
    </div>`;
  }
  renderDaybar() {
    const e = this.t;
    return d`${this.filters.day_to ? d`<div class="daybar"><span>${U(this.filters.day_to, V(this.tz), this.uiLang, e)}
            ${this.load === "ready" && this.feedModel().items[0]?.id !== `d-${this.filters.day_to}` ? d`<span class="daynote">${e("empty.day.title")}</span>` : h}</span>
          <button class="btn" @click=${this.backToLatest}>${v(m.chevronUp, 20)}${e("newer")}</button></div>` : h}`;
  }
  renderBanner() {
    const e = this.t;
    if (this.connLost)
      return d`<div class="banner warn" role="status">${v(m.alert, 20)}${e("error.connection")}</div>`;
    const t = this.sc?.index;
    return t && t.phase === "scanning" ? d`<div class="banner" role="status"><span>${e("indexing", { p: t.progress })}</span>
        <div class="bar"><div style="width:${t.progress}%"></div></div></div>` : h;
  }
  renderFeed(e) {
    const t = this.t;
    if (this.load === "error")
      return d`<div class="feed"><div class="error-card" role="alert">${v(m.alert, 24)}
        <div><div class="etitle">${t(this.loadError === "error.integration_missing" ? "error.integration_missing" : "error.load")}</div>
        ${this.loadError && this.loadError !== "error.integration_missing" ? d`<div class="esub">${t(this.loadError)}</div>` : h}
        <button class="btn" style="margin-top:14px" @click=${() => this.reload()}>${v(m.refresh, 20)}${t("retry")}</button>
        </div></div></div>`;
    if (this.load !== "ready")
      return d`<div class="feed" aria-busy="true">${this.showSkeleton ? this.renderSkeleton() : h}</div>`;
    if (!this.events.length && !this.alarms.length) {
      const u = this.filters.locations.length || this.filters.types.length;
      return d`<div class="feed"><div class="state"><div class="spine"></div>
        ${u ? d`<h2>${t("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${t("filters.reset")}</button>` : d`<h2>${t("empty.none.title")}</h2><p>${t("empty.none.body")}</p>`}
      </div></div>`;
    }
    const { items: s, lastOfDay: i, firstOfDay: a, offsets: o } = this.feedModel(), n = Math.min(this.range.first, s.length - 1), l = Math.min(this.range.last, s.length - 1), p = n <= l ? s.slice(n, l + 1) : [];
    return d`<div class="feed" role="region" aria-label=${t("feed.label")} aria-busy=${this.loadingMore} @scroll=${this.onScroll}>
      <div class="spacer" style="height:${o[s.length]}px">
        ${ei(p, (u) => u.id, (u, c) => d`<div class="slot"
            style="transform:translateY(${o[n + c]}px)" data-key=${u.kind === "event" ? u.ev.key : h}>
          ${u.kind === "day" ? d`<div class="dayhead" role="heading" aria-level="2"
                @click=${this.showTitle ? h : this.onTitleTap}>${U(u.day, e, this.uiLang, t)}</div>` : u.kind === "alarm" ? this.renderAlarm(u.al, i.has(u.id), a.has(u.id)) : this.renderEvent(u.ev, i.has(u.id), a.has(u.id))}</div>`)}
      </div>
    </div>`;
  }
  renderSkeleton() {
    return d`${[0, 1, 2, 3].map(() => d`<div class="ev skeleton shimmer" aria-hidden="true">
      <div class="badges"><span class="badge"></span></div>
      <div class="head"><div class="titles"><div class="bone" style="width:120px"></div>
        <div class="bone" style="width:160px;margin-top:10px"></div></div></div>
      <div class="thumbs"><div class="thumb"></div></div></div>`)}`;
  }
  /** "Alarme activée (nuit)", "22:31 • Maison • Paul": information only, nothing to open. */
  renderAlarm(e, t, s) {
    const i = Fi(e.state), a = this.t(`alarm.${e.state}`), o = [e.time, e.name, e.who].filter(Boolean).join(" • ");
    return d`<div class="ev bare alarm ${i.cls} ${t ? "last" : ""} ${s ? "first" : ""} ${this.fresh.has(`a-${e.id}`) ? "fresh" : ""}"
        role="article" aria-label="${a}, ${U(e.day, V(this.tz), this.uiLang, this.t)}, ${o}">
      <div class="spine-head"></div>
      <div class="spine" style="--spine-top:37px"></div>
      <div class="badges"><span class="badge ${i.cls}">${v(i.icon, 19)}</span></div>
      <div class="head"><div class="titles"><p class="etitle">${a}</p><div class="esub">${o}</div></div></div>
    </div>`;
  }
  /** The AI's sentence, marked as such: it can be wrong. */
  renderDesc(e) {
    if (!e) return h;
    const t = this.t("desc.ai");
    return d`<p class="desc"><span role="img" aria-label=${t} title=${t}>${v(m.ai, 14)}</span>${e}</p>`;
  }
  renderEvent(e, t, s = !1) {
    const i = this.t, a = !this.split && this.expanded === e.key, o = this.split && this.selected === e.key, l = 33 + (e.types.length - 1) * 21 + 4, p = ae(e.types, i), u = (this.selected ?? this.events[0]?.key) === e.key, c = this.feedModel().evPos.get(e.key) ?? 0;
    return d`<div class="ev ${a ? "expanded" : ""} ${o ? "selected" : ""} ${e.thumbs.length ? "" : "bare"} ${e.description ? "hasdesc" : ""}
        ${this.menu?.key === e.key ? "menuopen" : ""}
        ${t ? "last" : ""} ${s ? "first" : ""} ${T(e).some((g) => this.fresh.has(g.key)) ? "fresh" : ""}"
        role="article" tabindex=${u ? 0 : -1} aria-posinset=${c} aria-setsize=${this.hasMore ? -1 : this.events.length}
        aria-label="${p}, ${U(e.day, V(this.tz), this.uiLang, i)}, ${e.time}, ${this.locText(e)}"
        @focus=${(g) => {
      g.target === g.currentTarget && this.selected !== e.key && (this.selected = e.key);
    }}
        data-key=${e.key}>
      <div class="spine-head"></div>
      <div class="spine" style="--spine-top:${l}px"></div>
      <div class="badges">${e.types.map((g) => d`<span class="badge t-${g}">${v(G[g], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(e)}>
          <p class="etitle">${p}</p>
          <div class="esub">${e.time} • ${this.locText(e)}</div>
        </div>
        <div class="actions">
          ${!this.split && e.has_clip ? d`<button class="iconbtn chev" aria-expanded=${a} aria-label=${i(a ? "collapse" : "expand")}
                @click=${() => this.toggle(e)}>${v(a ? m.chevronUp : m.chevronDown)}</button>` : h}
          ${this.canDownload(e) || this.canDelete() ? d`<button class="iconbtn" aria-label=${i("more")} aria-haspopup="menu"
                aria-expanded=${this.menu?.key === e.key} @click=${(g) => this.openMenu(e, g)}>${v(m.dots)}</button>` : h}
        </div>
      </div>
      ${this.renderDesc(a ? this.clipOf(e).description ?? e.description : e.description)}
      ${a ? d`<div class="player-wrap">${this.renderPlayer(e, !1)}</div>` : h}
      ${this.renderThumbs(e)}
      ${a ? d`<div class="spine-tail"></div>` : h}
    </div>`;
  }
  renderPlayer(e, t, s = 640) {
    if (!e.has_clip) return d`<div class="placeholder" style="height:120px">${this.t("no_video")}</div>`;
    const i = this.clipOf(e), a = i.thumbs[0] ? this.thumbSrc(i.thumbs[0].src, s) : "";
    return d`${this.renderCamSwitch(e, i)}<vigie-player .ev=${i} .api=${this.api} .diag=${this.diag} .t=${this.t}
      poster=${a} ?autoplay=${t} autoplayDelay="350"></vigie-player>`;
  }
  /** A moment with clips from several cameras: one button per clip, the playing one pressed. */
  renderCamSwitch(e, t) {
    const s = T(e).filter((o) => o.has_clip);
    if (s.length < 2) return h;
    const i = (o) => this.sc?.locations.find((n) => n.key === o), a = new Set(s.map((o) => o.location)).size < s.length;
    return d`<div class="camsw" role="group" aria-label=${this.t("filters.cameras")}>${s.map((o) => d`
      <button class="chip loc" aria-pressed=${o.key === t.key}
        @click=${() => {
      this.clipPick = new Map(this.clipPick).set(e.key, o.key);
    }}>
        ${fe(i(o.location)?.icon, 18)}${this.locName(o.location)}${a ? d` <span class="camt">${o.time}</span>` : h}
      </button>`)}</div>`;
  }
  /** "Garage" or, for a moment seen by several cameras, "Garage, Entrée". */
  locText(e) {
    return (e.locations ?? [e.location]).map((t) => this.locName(t)).join(", ");
  }
  async download(e) {
    try {
      const t = await this.api.sign(e, "download"), s = /iP(hone|ad|od)/.test(navigator.userAgent), i = Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1] ?? 99);
      if (s && i < 17) {
        window.open(t.url, "_blank", "noopener");
        return;
      }
      const a = document.createElement("a");
      a.href = t.url, a.download = "", a.rel = "noopener", this.renderRoot.appendChild(a), a.click(), a.remove();
    } catch (t) {
      this.diag.error("download", t), this.showToast(this.t(E(t)));
    }
  }
  showToast(e, t, s = 8e3) {
    window.clearTimeout(this.toastTimer), this.toast = { msg: e, action: t }, this.toastTimer = window.setTimeout(() => {
      this.toast = void 0;
    }, s);
  }
  renderThumbs(e) {
    if (!e.thumbs.length) return h;
    const t = e.thumbs.length > 3;
    return d`<div class="thumbs ${t ? "scroll" : ""}" tabindex=${t ? 0 : h}
        role=${t ? "group" : h} aria-label=${t ? this.t("thumbs.label", { n: e.thumbs.length }) : h}
        >${e.thumbs.map((s) => d`<button class="thumb" tabindex="-1" aria-label=${this.thumbLabel(e, s)}
          @click=${() => this.openThumb(e, s)}>
        <img src=${this.thumbSrc(s.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(i) => this.onThumbError(i, e.key)} />${this.renderCropStatus(s)}</button>`)}</div>`;
  }
  /** Not a Tab stop (a busy day would have hundreds): with the keyboard, the chevron and the camera
   *  buttons reach the same videos. */
  thumbLabel(e, t) {
    const s = Ge(e, t), i = s ?? e;
    return this.t(s ? "thumbs.play" : "thumbs.open", { place: this.locName(i.location), time: i.time });
  }
  /** Smart-crop status badge: hourglass = not analysed yet, frame = cropped on the subject,
   *  full image = analysed, nothing to crop on, alert = the image couldn't be analysed. */
  renderCropStatus(e) {
    if (!e.crop || this.config.show_crop_status === !1) return h;
    const t = this.t(`crop.${e.crop}`);
    return d`<span class="cs cs-${e.crop}" role="img" aria-label=${t} title=${t}>${v(
      Ni[e.crop],
      13
    )}</span>`;
  }
  /** A thumbnail link can die (HA restart): re-sign that event's links ONCE, then give up. */
  onThumbError(e, t) {
    const s = e.target;
    if (!this.thumbRetried.has(t)) {
      this.thumbRetried.add(t), this.diag.error("thumb", "image failed: re-signing once");
      const i = this.events.find((o) => o.key === t), a = i ? T(i).map((o) => o.key) : [t];
      this.api.refresh(a).then((o) => {
        const n = new Map(o.events.map((l) => [l.key, l]));
        n.size && (this.raw = this.raw.map((l) => n.get(l.key) ?? l));
      }).catch((o) => this.diag.error("thumb", o));
      return;
    }
    s.style.visibility = "hidden", this.diag.error("thumb", "image failed after re-signing");
  }
  /** Desktop/tablet right pane (SPEC §6.3). */
  renderDetail() {
    const e = this.t, t = this.events.find((i) => i.key === this.selected);
    if (!t) return d`<div class="detail"><div class="placeholder">${e("detail.empty")}</div></div>`;
    const s = V(this.tz);
    return d`<section class="detail" aria-label=${ae(t.types, e)}>
      ${this.renderPlayer(t, !0, 1280)}
      <div class="head" style="margin-top:18px">
        <div class="badges">${t.types.map((i) => d`<span class="badge t-${i}">${v(G[i], 19)}</span>`)}</div>
        <div class="titles">
          <p class="etitle">${ae(t.types, e)}</p>
          <div class="esub">${U(t.day, s, this.uiLang, e)} • ${t.time} • ${this.locText(t)}</div>
        </div>
      </div>
      ${this.renderDesc(this.clipOf(t).description ?? t.description)}
      ${t.thumbs.length > (t.thumbs[0]?.kind === "poster" ? 1 : 0) ? d`<div class="stills">${t.thumbs.map((i, a) => i.kind !== "still" ? h : d`
            <button class="thumb" aria-label="${this.thumbLabel(t, i)} (${a + 1} / ${t.thumbs.length})" @click=${() => this.openThumb(t, i)}>
              <img src=${this.thumbSrc(i.src)} alt="" loading="lazy" decoding="async" width="120" height="120" /></button>`)}</div>` : h}
      <div class="buttons">
        ${t.has_clip ? d`<button class="btn" @click=${() => this.download(this.clipOf(t).key)}>${v(m.download, 20)}${e("download")}</button>` : h}
        ${this.canDelete() ? d`<button class="btn danger" @click=${() => this.askDelete(t.key)}>${v(m.delete, 20)}${e("delete")}</button>` : h}
      </div>
    </section>`;
  }
  renderLightbox() {
    const e = this.lightbox, t = this.events.find((s) => s.key === e?.key);
    return !e || !t?.thumbs[e.i] ? h : d`<div class="scrim lightbox" role="dialog" aria-modal="true" @click=${() => {
      this.lightbox = void 0;
    }}>
      <img src=${this.thumbSrc(t.thumbs[e.i].src, 1280)} alt="" />
      ${t.thumbs.length > 1 ? d`
        <button class="iconbtn lb-prev" aria-label="‹" @click=${(s) => {
      s.stopPropagation(), this.stepLightbox(-1);
    }}>${v(m.chevronLeft)}</button>
        <button class="iconbtn lb-next" aria-label="›" @click=${(s) => {
      s.stopPropagation(), this.stepLightbox(1);
    }}>${v(m.chevronRight)}</button>` : h}
    </div>`;
  }
};
He.styles = [ts, yt];
let x = He;
$([
  w({ attribute: !1 })
], x.prototype, "hass");
$([
  w({ attribute: !1 })
], x.prototype, "isPanel");
$([
  f()
], x.prototype, "config");
$([
  f()
], x.prototype, "sc");
$([
  f()
], x.prototype, "raw");
$([
  f()
], x.prototype, "alarms");
$([
  f()
], x.prototype, "clipPick");
$([
  f()
], x.prototype, "hasMore");
$([
  f()
], x.prototype, "load");
$([
  f()
], x.prototype, "loadError");
$([
  f()
], x.prototype, "showSkeleton");
$([
  f()
], x.prototype, "filters");
$([
  f()
], x.prototype, "expanded");
$([
  f()
], x.prototype, "selected");
$([
  f()
], x.prototype, "scrolled");
$([
  f()
], x.prototype, "topDay");
$([
  f()
], x.prototype, "width");
$([
  f()
], x.prototype, "fresh");
$([
  f()
], x.prototype, "pending");
$([
  f()
], x.prototype, "connLost");
$([
  f()
], x.prototype, "menu");
$([
  f()
], x.prototype, "confirm");
$([
  f()
], x.prototype, "view");
$([
  f()
], x.prototype, "debugOpen");
$([
  f()
], x.prototype, "status");
$([
  f()
], x.prototype, "lightbox");
$([
  f()
], x.prototype, "range");
$([
  f()
], x.prototype, "calOpen");
$([
  f()
], x.prototype, "dd");
$([
  f()
], x.prototype, "toast");
customElements.get("vigie-card") || (customElements.define("vigie-card", x), window.customCards ??= [], window.customCards.push({
  type: "vigie-card",
  name: "Vigie",
  description: "Fil d'actualité des caméras (clips Reolink), style Netatmo",
  preview: !1,
  documentationURL: "https://github.com/frassier/vigie"
}), console.info(`%c VIGIE %c ${ve} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit"));
export {
  x as VigieCard
};
