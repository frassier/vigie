/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const N = globalThis, G = N.ShadowRoot && (N.ShadyCSS === void 0 || N.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, X = Symbol(), ae = /* @__PURE__ */ new WeakMap();
let _e = class {
  constructor(e, t, s) {
    if (this._$cssResult$ = !0, s !== X) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (G && e === void 0) {
      const s = t !== void 0 && t.length === 1;
      s && (e = ae.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && ae.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const Ue = (r) => new _e(typeof r == "string" ? r : r + "", void 0, X), Ae = (r, ...e) => {
  const t = r.length === 1 ? r[0] : e.reduce((s, i, n) => s + ((o) => {
    if (o._$cssResult$ === !0) return o.cssText;
    if (typeof o == "number") return o;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + o + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(i) + r[n + 1], r[0]);
  return new _e(t, r, X);
}, De = (r, e) => {
  if (G) r.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const s = document.createElement("style"), i = N.litNonce;
    i !== void 0 && s.setAttribute("nonce", i), s.textContent = t.cssText, r.appendChild(s);
  }
}, le = G ? (r) => r : (r) => r instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const s of e.cssRules) t += s.cssText;
  return Ue(t);
})(r) : r;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: ze, defineProperty: Ne, getOwnPropertyDescriptor: Ie, getOwnPropertyNames: je, getOwnPropertySymbols: Be, getPrototypeOf: Fe } = Object, B = globalThis, de = B.trustedTypes, Ze = de ? de.emptyScript : "", qe = B.reactiveElementPolyfillSupport, T = (r, e) => r, I = { toAttribute(r, e) {
  switch (e) {
    case Boolean:
      r = r ? Ze : null;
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
} }, Q = (r, e) => !ze(r, e), he = { attribute: !0, type: String, converter: I, reflect: !1, useDefault: !1, hasChanged: Q };
Symbol.metadata ??= Symbol("metadata"), B.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let E = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = he) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const s = Symbol(), i = this.getPropertyDescriptor(e, s, t);
      i !== void 0 && Ne(this.prototype, e, i);
    }
  }
  static getPropertyDescriptor(e, t, s) {
    const { get: i, set: n } = Ie(this.prototype, e) ?? { get() {
      return this[t];
    }, set(o) {
      this[t] = o;
    } };
    return { get: i, set(o) {
      const l = i?.call(this);
      n?.call(this, o), this.requestUpdate(e, l, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? he;
  }
  static _$Ei() {
    if (this.hasOwnProperty(T("elementProperties"))) return;
    const e = Fe(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(T("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(T("properties"))) {
      const t = this.properties, s = [...je(t), ...Be(t)];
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
      for (const i of s) t.unshift(le(i));
    } else e !== void 0 && t.push(le(e));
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
    return De(e, this.constructor.elementStyles), e;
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
      const n = (s.converter?.toAttribute !== void 0 ? s.converter : I).toAttribute(t, s.type);
      this._$Em = e, n == null ? this.removeAttribute(i) : this.setAttribute(i, n), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const s = this.constructor, i = s._$Eh.get(e);
    if (i !== void 0 && this._$Em !== i) {
      const n = s.getPropertyOptions(i), o = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : I;
      this._$Em = i;
      const l = o.fromAttribute(t, n.type);
      this[i] = l ?? this._$Ej?.get(i) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, t, s, i = !1, n) {
    if (e !== void 0) {
      const o = this.constructor;
      if (i === !1 && (n = this[e]), s ??= o.getPropertyOptions(e), !((s.hasChanged ?? Q)(n, t) || s.useDefault && s.reflect && n === this._$Ej?.get(e) && !this.hasAttribute(o._$Eu(e, s)))) return;
      this.C(e, t, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: s, reflect: i, wrapped: n }, o) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, o ?? t ?? this[e]), n !== !0 || o !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (t = void 0), this._$AL.set(e, t)), i === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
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
        for (const [i, n] of this._$Ep) this[i] = n;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [i, n] of s) {
        const { wrapped: o } = n, l = this[i];
        o !== !0 || this._$AL.has(i) || l === void 0 || this.C(i, void 0, n, l);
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
E.elementStyles = [], E.shadowRootOptions = { mode: "open" }, E[T("elementProperties")] = /* @__PURE__ */ new Map(), E[T("finalized")] = /* @__PURE__ */ new Map(), qe?.({ ReactiveElement: E }), (B.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ee = globalThis, ce = (r) => r, j = ee.trustedTypes, pe = j ? j.createPolicy("lit-html", { createHTML: (r) => r }) : void 0, ke = "$lit$", w = `lit$${Math.random().toFixed(9).slice(2)}$`, Ce = "?" + w, We = `<${Ce}>`, C = document, U = () => C.createComment(""), D = (r) => r === null || typeof r != "object" && typeof r != "function", te = Array.isArray, Je = (r) => te(r) || typeof r?.[Symbol.iterator] == "function", q = `[ 	
\f\r]`, V = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ge = /-->/g, ue = />/g, _ = RegExp(`>|${q}(?:([^\\s"'>=/]+)(${q}*=${q}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ve = /'/g, fe = /"/g, Se = /^(?:script|style|textarea|title)$/i, He = (r) => (e, ...t) => ({ _$litType$: r, strings: e, values: t }), g = He(1), Ye = He(2), S = Symbol.for("lit-noChange"), u = Symbol.for("lit-nothing"), me = /* @__PURE__ */ new WeakMap(), k = C.createTreeWalker(C, 129);
function Ee(r, e) {
  if (!te(r) || !r.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return pe !== void 0 ? pe.createHTML(e) : e;
}
const Ke = (r, e) => {
  const t = r.length - 1, s = [];
  let i, n = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", o = V;
  for (let l = 0; l < t; l++) {
    const a = r[l];
    let h, v, d = -1, c = 0;
    for (; c < a.length && (o.lastIndex = c, v = o.exec(a), v !== null); ) c = o.lastIndex, o === V ? v[1] === "!--" ? o = ge : v[1] !== void 0 ? o = ue : v[2] !== void 0 ? (Se.test(v[2]) && (i = RegExp("</" + v[2], "g")), o = _) : v[3] !== void 0 && (o = _) : o === _ ? v[0] === ">" ? (o = i ?? V, d = -1) : v[1] === void 0 ? d = -2 : (d = o.lastIndex - v[2].length, h = v[1], o = v[3] === void 0 ? _ : v[3] === '"' ? fe : ve) : o === fe || o === ve ? o = _ : o === ge || o === ue ? o = V : (o = _, i = void 0);
    const p = o === _ && r[l + 1].startsWith("/>") ? " " : "";
    n += o === V ? a + We : d >= 0 ? (s.push(h), a.slice(0, d) + ke + a.slice(d) + w + p) : a + w + (d === -2 ? l : p);
  }
  return [Ee(r, n + (r[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class z {
  constructor({ strings: e, _$litType$: t }, s) {
    let i;
    this.parts = [];
    let n = 0, o = 0;
    const l = e.length - 1, a = this.parts, [h, v] = Ke(e, t);
    if (this.el = z.createElement(h, s), k.currentNode = this.el.content, t === 2 || t === 3) {
      const d = this.el.content.firstChild;
      d.replaceWith(...d.childNodes);
    }
    for (; (i = k.nextNode()) !== null && a.length < l; ) {
      if (i.nodeType === 1) {
        if (i.hasAttributes()) for (const d of i.getAttributeNames()) if (d.endsWith(ke)) {
          const c = v[o++], p = i.getAttribute(d).split(w), b = /([.?@])?(.*)/.exec(c);
          a.push({ type: 1, index: n, name: b[2], strings: p, ctor: b[1] === "." ? Xe : b[1] === "?" ? Qe : b[1] === "@" ? et : F }), i.removeAttribute(d);
        } else d.startsWith(w) && (a.push({ type: 6, index: n }), i.removeAttribute(d));
        if (Se.test(i.tagName)) {
          const d = i.textContent.split(w), c = d.length - 1;
          if (c > 0) {
            i.textContent = j ? j.emptyScript : "";
            for (let p = 0; p < c; p++) i.append(d[p], U()), k.nextNode(), a.push({ type: 2, index: ++n });
            i.append(d[c], U());
          }
        }
      } else if (i.nodeType === 8) if (i.data === Ce) a.push({ type: 2, index: n });
      else {
        let d = -1;
        for (; (d = i.data.indexOf(w, d + 1)) !== -1; ) a.push({ type: 7, index: n }), d += w.length - 1;
      }
      n++;
    }
  }
  static createElement(e, t) {
    const s = C.createElement("template");
    return s.innerHTML = e, s;
  }
}
function M(r, e, t = r, s) {
  if (e === S) return e;
  let i = s !== void 0 ? t._$Co?.[s] : t._$Cl;
  const n = D(e) ? void 0 : e._$litDirective$;
  return i?.constructor !== n && (i?._$AO?.(!1), n === void 0 ? i = void 0 : (i = new n(r), i._$AT(r, t, s)), s !== void 0 ? (t._$Co ??= [])[s] = i : t._$Cl = i), i !== void 0 && (e = M(r, i._$AS(r, e.values), i, s)), e;
}
class Ge {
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
    const { el: { content: t }, parts: s } = this._$AD, i = (e?.creationScope ?? C).importNode(t, !0);
    k.currentNode = i;
    let n = k.nextNode(), o = 0, l = 0, a = s[0];
    for (; a !== void 0; ) {
      if (o === a.index) {
        let h;
        a.type === 2 ? h = new L(n, n.nextSibling, this, e) : a.type === 1 ? h = new a.ctor(n, a.name, a.strings, this, e) : a.type === 6 && (h = new tt(n, this, e)), this._$AV.push(h), a = s[++l];
      }
      o !== a?.index && (n = k.nextNode(), o++);
    }
    return k.currentNode = C, i;
  }
  p(e) {
    let t = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, t), t += s.strings.length - 2) : s._$AI(e[t])), t++;
  }
}
class L {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, s, i) {
    this.type = 2, this._$AH = u, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = s, this.options = i, this._$Cv = i?.isConnected ?? !0;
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
    e = M(this, e, t), D(e) ? e === u || e == null || e === "" ? (this._$AH !== u && this._$AR(), this._$AH = u) : e !== this._$AH && e !== S && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : Je(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== u && D(this._$AH) ? this._$AA.nextSibling.data = e : this.T(C.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: s } = e, i = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = z.createElement(Ee(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === i) this._$AH.p(t);
    else {
      const n = new Ge(i, this), o = n.u(this.options);
      n.p(t), this.T(o), this._$AH = n;
    }
  }
  _$AC(e) {
    let t = me.get(e.strings);
    return t === void 0 && me.set(e.strings, t = new z(e)), t;
  }
  k(e) {
    te(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let s, i = 0;
    for (const n of e) i === t.length ? t.push(s = new L(this.O(U()), this.O(U()), this, this.options)) : s = t[i], s._$AI(n), i++;
    i < t.length && (this._$AR(s && s._$AB.nextSibling, i), t.length = i);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const s = ce(e).nextSibling;
      ce(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class F {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, s, i, n) {
    this.type = 1, this._$AH = u, this._$AN = void 0, this.element = e, this.name = t, this._$AM = i, this.options = n, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = u;
  }
  _$AI(e, t = this, s, i) {
    const n = this.strings;
    let o = !1;
    if (n === void 0) e = M(this, e, t, 0), o = !D(e) || e !== this._$AH && e !== S, o && (this._$AH = e);
    else {
      const l = e;
      let a, h;
      for (e = n[0], a = 0; a < n.length - 1; a++) h = M(this, l[s + a], t, a), h === S && (h = this._$AH[a]), o ||= !D(h) || h !== this._$AH[a], h === u ? e = u : e !== u && (e += (h ?? "") + n[a + 1]), this._$AH[a] = h;
    }
    o && !i && this.j(e);
  }
  j(e) {
    e === u ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
let Xe = class extends F {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === u ? void 0 : e;
  }
};
class Qe extends F {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== u);
  }
}
class et extends F {
  constructor(e, t, s, i, n) {
    super(e, t, s, i, n), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = M(this, e, t, 0) ?? u) === S) return;
    const s = this._$AH, i = e === u && s !== u || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, n = e !== u && (s === u || i);
    i && this.element.removeEventListener(this.name, this, s), n && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class tt {
  constructor(e, t, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    M(this, e);
  }
}
const it = { I: L }, st = ee.litHtmlPolyfillSupport;
st?.(z, L), (ee.litHtmlVersions ??= []).push("3.3.3");
const rt = (r, e, t) => {
  const s = t?.renderBefore ?? e;
  let i = s._$litPart$;
  if (i === void 0) {
    const n = t?.renderBefore ?? null;
    s._$litPart$ = i = new L(e.insertBefore(U(), n), n, void 0, t ?? {});
  }
  return i._$AI(r), i;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ie = globalThis;
let R = class extends E {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = rt(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return S;
  }
};
R._$litElement$ = !0, R.finalized = !0, ie.litElementHydrateSupport?.({ LitElement: R });
const nt = ie.litElementPolyfillSupport;
nt?.({ LitElement: R });
(ie.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ot = { attribute: !0, type: String, converter: I, reflect: !1, hasChanged: Q }, at = (r = ot, e, t) => {
  const { kind: s, metadata: i } = t;
  let n = globalThis.litPropertyMetadata.get(i);
  if (n === void 0 && globalThis.litPropertyMetadata.set(i, n = /* @__PURE__ */ new Map()), s === "setter" && ((r = Object.create(r)).wrapped = !0), n.set(t.name, r), s === "accessor") {
    const { name: o } = t;
    return { set(l) {
      const a = e.get.call(this);
      e.set.call(this, l), this.requestUpdate(o, a, r, !0, l);
    }, init(l) {
      return l !== void 0 && this.C(o, void 0, r, l), l;
    } };
  }
  if (s === "setter") {
    const { name: o } = t;
    return function(l) {
      const a = this[o];
      e.call(this, l), this.requestUpdate(o, a, r, !0, l);
    };
  }
  throw Error("Unsupported decorator location: " + s);
};
function se(r) {
  return (e, t) => typeof t == "object" ? at(r, e, t) : ((s, i, n) => {
    const o = i.hasOwnProperty(n);
    return i.constructor.createProperty(n, s), o ? Object.getOwnPropertyDescriptor(i, n) : void 0;
  })(r, e, t);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function y(r) {
  return se({ ...r, state: !0, attribute: !1 });
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const lt = { CHILD: 2 }, dt = (r) => (...e) => ({ _$litDirective$: r, values: e });
let ht = class {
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
const { I: ct } = it, be = (r) => r, ye = () => document.createComment(""), P = (r, e, t) => {
  const s = r._$AA.parentNode, i = e === void 0 ? r._$AB : e._$AA;
  if (t === void 0) {
    const n = s.insertBefore(ye(), i), o = s.insertBefore(ye(), i);
    t = new ct(n, o, r, r.options);
  } else {
    const n = t._$AB.nextSibling, o = t._$AM, l = o !== r;
    if (l) {
      let a;
      t._$AQ?.(r), t._$AM = r, t._$AP !== void 0 && (a = r._$AU) !== o._$AU && t._$AP(a);
    }
    if (n !== i || l) {
      let a = t._$AA;
      for (; a !== n; ) {
        const h = be(a).nextSibling;
        be(s).insertBefore(a, i), a = h;
      }
    }
  }
  return t;
}, A = (r, e, t = r) => (r._$AI(e, t), r), pt = {}, gt = (r, e = pt) => r._$AH = e, ut = (r) => r._$AH, W = (r) => {
  r._$AR(), r._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const $e = (r, e, t) => {
  const s = /* @__PURE__ */ new Map();
  for (let i = e; i <= t; i++) s.set(r[i], i);
  return s;
}, vt = dt(class extends ht {
  constructor(r) {
    if (super(r), r.type !== lt.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(r, e, t) {
    let s;
    t === void 0 ? t = e : e !== void 0 && (s = e);
    const i = [], n = [];
    let o = 0;
    for (const l of r) i[o] = s ? s(l, o) : o, n[o] = t(l, o), o++;
    return { values: n, keys: i };
  }
  render(r, e, t) {
    return this.dt(r, e, t).values;
  }
  update(r, [e, t, s]) {
    const i = ut(r), { values: n, keys: o } = this.dt(e, t, s);
    if (!Array.isArray(i)) return this.ut = o, n;
    const l = this.ut ??= [], a = [];
    let h, v, d = 0, c = i.length - 1, p = 0, b = n.length - 1;
    for (; d <= c && p <= b; ) if (i[d] === null) d++;
    else if (i[c] === null) c--;
    else if (l[d] === o[p]) a[p] = A(i[d], n[p]), d++, p++;
    else if (l[c] === o[b]) a[b] = A(i[c], n[b]), c--, b--;
    else if (l[d] === o[b]) a[b] = A(i[d], n[b]), P(r, a[b + 1], i[d]), d++, b--;
    else if (l[c] === o[p]) a[p] = A(i[c], n[p]), P(r, i[d], i[c]), c--, p++;
    else if (h === void 0 && (h = $e(o, p, b), v = $e(l, d, c)), h.has(l[d])) if (h.has(l[c])) {
      const $ = v.get(o[p]), Z = $ !== void 0 ? i[$] : null;
      if (Z === null) {
        const oe = P(r, i[d]);
        A(oe, n[p]), a[p] = oe;
      } else a[p] = A(Z, n[p]), P(r, i[d], Z), i[$] = null;
      p++;
    } else W(i[c]), c--;
    else W(i[d]), d++;
    for (; p <= b; ) {
      const $ = P(r, a[b + 1]);
      A($, n[p]), a[p++] = $;
    }
    for (; d <= c; ) {
      const $ = i[d++];
      $ !== null && W($);
    }
    return this.ut = o, gt(r, a), S;
  }
});
class ft {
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
      const n = i;
      throw this.diag.call({
        type: String(e.type),
        ms: Math.round(performance.now() - s),
        bytes: 0,
        ok: !1,
        code: n?.code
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
      ...J(e),
      ...e.day_to ? { day_to: e.day_to } : {},
      ...s ? { before: s } : {}
    });
  }
  /** Fresh signed thumbnails for specific events. */
  refresh(e) {
    return this.call({ type: "vigie/events", keys: e });
  }
  days(e, t, s) {
    return this.call(
      { type: "vigie/days", from: e, to: t, ...J(s) }
    );
  }
  sign(e, t) {
    return this.call({ type: "vigie/sign", key: e, what: t });
  }
  async subscribe(e, t) {
    const s = this.hass();
    if (!s) throw new Error("no connection");
    return s.connection.subscribeMessage(t, { type: "vigie/subscribe", ...J(e) });
  }
}
function J(r) {
  return {
    ...r.locations.length ? { locations: r.locations } : {},
    ...r.types.length ? { types: r.types } : {}
  };
}
const Y = (r) => r.replace(/https?:\/\/\S+|\/api\/\S+|authSig=\S+/g, "[url]");
class mt {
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
    this.errors.push({ at: Date.now(), where: e, msg: Y(String(t?.message ?? t)) }), this.errors.length > 20 && this.errors.shift(), this.changed();
  }
  videoEvent(e, t, s) {
    this.video.push({ at: Date.now(), key: e, ev: t, detail: s ? Y(s) : void 0 }), this.video.length > 40 && this.video.shift(), this.changed();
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
      ...Object.entries(e).map(([i, n]) => `${i}: ${typeof n == "object" ? JSON.stringify(n) : n}`),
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
    return Y(s.join(`
`));
  }
}
function bt(r, e = /* @__PURE__ */ new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: r, year: "numeric", month: "2-digit", day: "2-digit" }).format(e);
}
function yt(r, e) {
  const t = /* @__PURE__ */ new Date(`${r}T12:00:00Z`);
  return t.setUTCDate(t.getUTCDate() + e), t.toISOString().slice(0, 10);
}
function xe(r, e, t, s) {
  if (r === e) return s("today");
  if (r === yt(e, -1)) return s("yesterday");
  const i = /* @__PURE__ */ new Date(`${r}T12:00:00Z`), n = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  r.slice(0, 4) !== e.slice(0, 4) && (n.year = "numeric");
  const o = new Intl.DateTimeFormat(t === "fr" ? "fr-FR" : "en-GB", n).format(i);
  return o.charAt(0).toUpperCase() + o.slice(1);
}
function $t(r, e) {
  return r.map((t) => e(`type.${t}`)).join(", ");
}
const re = {
  title: "Fil d'actualité",
  today: "Aujourd'hui",
  yesterday: "Hier",
  "type.person": "Personne",
  "type.car": "Véhicule",
  "type.cat": "Animal",
  "type.package": "Colis",
  "type.visitor": "Visiteur",
  "type.motion": "Mouvement",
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
  indexing: "Indexation en cours… {n} / {total} fichiers",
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
}, xt = {
  title: "Activity",
  today: "Today",
  yesterday: "Yesterday",
  "type.person": "Person",
  "type.car": "Vehicle",
  "type.cat": "Animal",
  "type.package": "Package",
  "type.visitor": "Visitor",
  "type.motion": "Motion",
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
  indexing: "Indexing… {n} / {total} files",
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
}, wt = { fr: re, en: xt };
function _t(r) {
  const e = wt[r];
  return (t, s) => {
    let i = e[t] ?? re[t] ?? t;
    if (s) for (const [n, o] of Object.entries(s)) i = i.replace(`{${n}}`, String(o));
    return i;
  };
}
function At(r, e) {
  return (r && r !== "auto" ? r : e ?? "fr").toLowerCase().startsWith("en") ? "en" : "fr";
}
function kt(r) {
  const e = r;
  return e?.translation_key && re[e.translation_key] ? e.translation_key : e?.code === "unauthorized" ? "unauthorized" : e?.code === "not_ready" ? "not_ready" : "unknown_error";
}
var Ct = "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z", Me = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", Le = "M6.03 12.03L8.03 15.5L5.5 18.68L2 12.62L6.03 12.03M17 18V15.29C17.88 14.9 18.5 14.03 18.5 13C18.5 12.43 18.3 11.9 17.97 11.5L19.94 10.35C20.95 9.76 21.3 8.47 20.71 7.46L19.33 5.06C18.74 4.05 17.45 3.7 16.44 4.28L8.31 9C7.36 9.53 7.03 10.75 7.58 11.71L9.08 14.31C9.63 15.26 10.86 15.59 11.81 15.04L13.69 13.96C13.94 14.55 14.41 15.03 15 15.29V18C15 19.1 15.9 20 17 20H22V18H17Z", St = "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z", Ht = "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z", Ve = "M12 10C10.9 10 10 10.9 10 12S10.9 14 12 14 14 13.1 14 12 13.1 10 12 10M16 2H8C6.9 2 6 2.9 6 4V20C6 21.1 6.9 22 8 22H16C17.1 22 18 21.1 18 20V4C18 2.9 17.1 2 16 2M16 20H8V4H16V20Z", Et = "M14 15C14 16.11 13.11 17 12 17S10 16.11 10 15 10.9 13 12 13 14 13.9 14 15M18 4V20C18 21.1 17.11 22 16 22H8C6.9 22 6 21.11 6 20V4C6 2.9 6.9 2 8 2H16C17.11 2 18 2.9 18 4M10.5 7C10.5 7.83 11.17 8.5 12 8.5S13.5 7.83 13.5 7 12.83 5.5 12 5.5 10.5 6.17 10.5 7M16 10H8V20H16V10Z", Mt = "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z", Lt = "M9 6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3 13H5V17H3V13M7 13H9V17H7V13M11 13H13V17H11V13M15 13H17V17H15V13M19 13H21V17H19V13Z", Vt = "M19 16H22L12 7L2 16H5L12 9.69L19 16M7 8.81V7H4V11.5L7 8.81Z", Pe = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Te = "M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z", Re = "M8.35,3C9.53,2.83 10.78,4.12 11.14,5.9C11.5,7.67 10.85,9.25 9.67,9.43C8.5,9.61 7.24,8.32 6.87,6.54C6.5,4.77 7.17,3.19 8.35,3M15.5,3C16.69,3.19 17.35,4.77 17,6.54C16.62,8.32 15.37,9.61 14.19,9.43C13,9.25 12.35,7.67 12.72,5.9C13.08,4.12 14.33,2.83 15.5,3M3,7.6C4.14,7.11 5.69,8 6.5,9.55C7.26,11.13 7,12.79 5.87,13.28C4.74,13.77 3.2,12.89 2.41,11.32C1.62,9.75 1.9,8.08 3,7.6M21,7.6C22.1,8.08 22.38,9.75 21.59,11.32C20.8,12.89 19.26,13.77 18.13,13.28C17,12.79 16.74,11.13 17.5,9.55C18.31,8 19.86,7.11 21,7.6M19.33,18.38C19.37,19.32 18.65,20.36 17.79,20.75C16,21.57 13.88,19.87 11.89,19.87C9.9,19.87 7.76,21.64 6,20.75C5,20.26 4.31,18.96 4.44,17.88C4.62,16.39 6.41,15.59 7.47,14.5C8.88,13.09 9.88,10.44 11.89,10.44C13.89,10.44 14.95,13.05 16.3,14.5C17.41,15.72 19.26,16.75 19.33,18.38Z", Pt = "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z", Tt = "M12 22H6A2 2 0 0 1 8 20V8H2V5H16V8H10V20A2 2 0 0 1 12 22M22 2V22H20V15H15V22H13V14A2 2 0 0 1 15 12H20V2Z", Oe = "M14.12,10H19V8.2H15.38L13.38,4.87C13.08,4.37 12.54,4.03 11.92,4.03C11.74,4.03 11.58,4.06 11.42,4.11L6,5.8V11H7.8V7.33L9.91,6.67L6,22H7.8L10.67,13.89L13,17V22H14.8V15.59L12.31,11.05L13.04,8.18M14,3.8C15,3.8 15.8,3 15.8,2C15.8,1 15,0.2 14,0.2C13,0.2 12.2,1 12.2,2C12.2,3 13,3.8 14,3.8Z";
const Rt = {
  "mdi:walk": Oe,
  "mdi:car": Me,
  "mdi:paw": Re,
  "mdi:package-variant-closed": Te,
  "mdi:doorbell": Ve,
  "mdi:motion-sensor": Pe,
  "mdi:gate": Lt,
  "mdi:home-roof": Vt,
  "mdi:table-chair": Tt,
  "mdi:doorbell-video": Et,
  "mdi:cctv": Le
}, H = {
  chevronDown: St,
  chevronUp: Ht,
  dots: Mt,
  alert: Ct,
  refresh: Pt
}, we = {
  person: Oe,
  car: Me,
  cat: Re,
  package: Te,
  visitor: Ve,
  motion: Pe
};
function x(r, e = 24) {
  return Ye`<svg class="i" viewBox="0 0 24 24" width=${e} height=${e} aria-hidden="true"><path d=${r}></path></svg>`;
}
function Ot(r, e = 24) {
  return x(Rt[r ?? ""] ?? Le, e);
}
const Ut = Ae`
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
  :host(.theme-ha.light) {
    --vg-person: #1f6fbf; --vg-person-bg: rgba(90, 169, 245, 0.18);
    --vg-car: #0f7a70; --vg-car-bg: rgba(79, 209, 197, 0.2);
    --vg-cat: #8a6d00; --vg-cat-bg: rgba(245, 197, 24, 0.22);
    --vg-package: #a8551a; --vg-package-bg: rgba(240, 160, 80, 0.2);
    --vg-visitor: #6b44b8; --vg-visitor-bg: rgba(183, 148, 246, 0.2);
    --vg-motion: #556070; --vg-motion-bg: rgba(160, 174, 192, 0.22);
  }
`, Dt = Ae`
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
  header { padding: 18px var(--vg-gutter) 0; flex: none; }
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
  .chip {
    display: inline-flex; align-items: center; gap: 6px; height: 34px; padding: 0 12px 0 10px;
    border-radius: 17px; background: var(--vg-chip); color: var(--vg-text); white-space: nowrap;
    font-size: 14px; font-weight: 500; flex: none;
  }
  .chip[aria-pressed="true"] { background: var(--chip-bg); color: var(--chip-fg); }
  .chip.loc[aria-pressed="true"] { background: var(--vg-text); color: var(--vg-bg); }
  .chip .i { width: 18px; height: 18px; }
  .chipsep { width: 1px; background: var(--vg-line); margin: 6px 2px; flex: none; }
  .divider { height: 1px; background: var(--vg-divider); margin: 0 calc(-1 * var(--vg-gutter)); }

  /* ---------------------------------------------------------------- feed */
  .body { flex: 1; min-height: 0; display: flex; }
  .feed { flex: 1; min-width: 0; height: 100%; overflow-y: auto; overscroll-behavior: contain;
          scrollbar-width: thin; }
  .split .feed { flex: 0 0 420px; border-right: 1px solid var(--vg-divider); }
  .dayhead {
    font-size: 22px; line-height: 28px; font-weight: 600; padding: 26px var(--vg-gutter) 18px;
    width: 100%;
  }

  /* Windowing (src/window.ts): row heights are exact, so these values must match H_* there. */
  .spacer { position: relative; width: 100%; }
  .slot { position: absolute; top: 0; left: 0; right: 0; contain: layout style; }
  .ev { position: relative; width: 100%; padding: 0 0 18px; outline: none; contain: layout paint style; }
  .ev:not(.expanded) { height: 162px; overflow: hidden; }
  .ev.bare:not(.expanded) { height: 66px; }
  .dayhead { height: 72px; contain: layout paint style; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ev.expanded, .ev.selected { background: var(--vg-surface); }
  .ev.menuopen { background: var(--vg-raised); }
  .ev.fresh { animation: fresh 1.6s ease-out; }
  @keyframes fresh { from { background: color-mix(in srgb, var(--vg-person) 22%, transparent); } }
  .spine {
    position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
    top: var(--spine-top, 40px); bottom: 0; background: var(--vg-line);
  }
  .ev.last .spine { display: none; }
  .badges {
    position: absolute; left: var(--vg-gutter); top: 0; display: flex; flex-direction: column;
    z-index: 1;
  }
  .badge {
    width: var(--vg-badge); height: var(--vg-badge); border-radius: 50%; display: grid; place-items: center;
    background: var(--b-bg) padding-box; color: var(--b-fg); border: 2px solid var(--vg-bg);
    margin: -2px; /* the ring sits outside the 33 px disc, like Netatmo's gap */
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
  .chip[aria-pressed="false"] .i { color: var(--chip-fg, inherit); }

  .head { display: flex; align-items: flex-start; padding-left: var(--vg-text-x); min-height: 48px; }
  .titles { flex: 1; min-width: 0; padding-top: 1px; cursor: pointer; }
  .etitle { font-size: 17px; line-height: 22px; font-weight: 600; margin: 0;
            white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .esub { font-size: 15px; line-height: 20px; color: var(--vg-muted); margin-top: 3px;
          font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actions { display: flex; margin-top: -10px; margin-right: 2px; }
  .actions .iconbtn { color: var(--vg-text); }
  .actions .iconbtn .i { width: 24px; height: 24px; }

  .thumbs {
    display: flex; gap: var(--vg-gap); overflow: hidden;
    padding: 14px var(--vg-gutter) 0 var(--vg-text-x);
  }
  .thumbs.scroll { overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .thumbs::-webkit-scrollbar { display: none; }
  .ev.expanded .thumbs { padding-left: var(--vg-gutter); padding-top: 10px; }
  .thumb {
    width: var(--vg-thumb); height: var(--vg-thumb); border-radius: var(--vg-thumb-r); flex: none;
    object-fit: cover; background: var(--vg-placeholder); scroll-snap-align: start; display: block;
    border: 0; padding: 0; overflow: hidden;
  }
  .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .thumb.empty { display: grid; place-items: center; color: var(--vg-muted); }
  .player-wrap { padding: 12px var(--vg-gutter) 0; }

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
  .placeholder { color: var(--vg-muted); display: grid; place-items: center; height: 100%; font-size: 16px; }

  /* ---------------------------------------------------------------- overlays */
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

  @media (prefers-reduced-motion: reduce) {
    .ev.fresh, .shimmer { animation: none; }
    .banner .bar div { transition: none; }
  }
`, zt = 72, Nt = 162, It = 66, jt = 400;
function Bt(r) {
  const e = new Float64Array(r.length + 1);
  for (let t = 0; t < r.length; t++) e[t + 1] = e[t] + r[t];
  return e;
}
function O(r, e) {
  const t = r.length - 1;
  if (t <= 0) return 0;
  let s = 0, i = t - 1;
  for (; s < i; ) {
    const n = s + i + 1 >> 1;
    r[n] <= e ? s = n : i = n - 1;
  }
  return s;
}
function Ft(r, e, t, s = jt) {
  return r.length - 1 <= 0 ? { first: 0, last: -1 } : {
    first: O(r, Math.max(0, e - s)),
    last: O(r, e + t + s)
  };
}
const K = ["person", "car", "cat", "package", "visitor", "motion"];
var Zt = Object.defineProperty, m = (r, e, t, s) => {
  for (var i = void 0, n = r.length - 1, o; n >= 0; n--)
    (o = r[n]) && (i = o(e, t, i) || i);
  return i && Zt(e, t, i), i;
};
const qt = "0.1.0", Wt = 720, Jt = 150, Yt = 320, ne = class ne extends R {
  constructor() {
    super(...arguments), this.isPanel = !1, this.config = { type: "custom:vigie-card" }, this.events = [], this.hasMore = !1, this.load = "init", this.showSkeleton = !1, this.filters = { locations: [], types: [] }, this.scrolled = !1, this.width = 0, this.fresh = /* @__PURE__ */ new Set(), this.pending = 0, this.connLost = !1, this.diag = new mt(), this.api = new ft(() => this.hass, this.diag), this.cursor = null, this.loadingMore = !1, this.started = !1, this.gen = 0, this.expandedH = 0, this.measuredVersion = 0, this.range = { first: 0, last: 12 }, this.viewH = 800, this.rafPending = !1, this.onScroll = () => {
      this.rafPending || (this.rafPending = !0, requestAnimationFrame(() => {
        this.rafPending = !1, this.updateRange();
      }));
    }, this.refreshing = !1;
  }
  // bumps on every reload: late responses of older loads are dropped
  // ------------------------------------------------------------------ Lovelace API
  setConfig(e) {
    if (!e || typeof e != "object") throw new Error("Invalid configuration");
    for (const i of e.types ?? []) if (!K.includes(i)) throw new Error(`Unknown type: ${i}`);
    if (e.theme && !["netatmo", "ha"].includes(e.theme)) throw new Error("theme: netatmo | ha");
    if (e.layout && !["auto", "phone", "split"].includes(e.layout)) throw new Error("layout: auto | phone | split");
    if (e.page_size !== void 0 && !(e.page_size >= 10 && e.page_size <= 200))
      throw new Error("page_size: 10-200");
    const t = JSON.stringify(this.config) !== JSON.stringify(e);
    this.config = e;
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
  static getConfigForm() {
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "theme", selector: { select: { mode: "dropdown", options: [
          { value: "netatmo", label: "Netatmo (sombre)" },
          { value: "ha", label: "Thème Home Assistant" }
        ] } } },
        { name: "layout", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto" },
          { value: "phone", label: "Téléphone" },
          { value: "split", label: "Deux volets" }
        ] } } },
        { name: "types", selector: { select: { multiple: !0, options: K.map((e) => ({ value: e, label: e })) } } },
        { name: "height", selector: { text: {} } },
        { name: "page_size", selector: { number: { min: 10, max: 200, mode: "box" } } },
        { name: "sync_url", selector: { boolean: {} } },
        { name: "show_motion", selector: { boolean: {} } },
        { name: "language", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto" },
          { value: "fr", label: "Français" },
          { value: "en", label: "English" }
        ] } } },
        { name: "debug", selector: { boolean: {} } }
      ]
    };
  }
  // ------------------------------------------------------------------ lifecycle
  connectedCallback() {
    super.connectedCallback(), performance.mark("vigie:connected"), this.diag.mark("connected"), this.ro = new ResizeObserver((e) => {
      const t = Math.round(e[0].contentRect.width);
      t !== this.width && (this.width = t);
    }), this.ro.observe(this), this.hass && !this.started && this.start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.ro?.disconnect(), this.feedRO?.disconnect(), this.rowRO?.disconnect(), this.observedFeed = void 0, this.unsub?.().catch(() => {
    }), this.unsub = void 0, this.started = !1;
  }
  willUpdate(e) {
    e.has("hass") && this.hass && !this.started && this.isConnected && this.start();
    const t = this.config.theme ?? "netatmo";
    this.classList.toggle("theme-netatmo", t === "netatmo"), this.classList.toggle("theme-ha", t === "ha"), this.classList.toggle("light", t === "ha" && this.hass?.themes?.darkMode === !1);
  }
  updated(e) {
    this.observeFeed(), (e.has("events") || e.has("load")) && this.updateRange(), e.has("expanded") && this.observeExpanded(), !this.diag.marks.first_events && this.events.length && this.renderRoot.querySelector(".ev") && requestAnimationFrame(() => {
      this.diag.marks.first_events || (performance.mark("vigie:first_events"), this.diag.mark("first_events"));
    });
  }
  // ------------------------------------------------------------------ data
  get uiLang() {
    return At(this.config.language, this.hass?.locale?.language ?? this.hass?.language);
  }
  get t() {
    return _t(this.uiLang);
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
    }), await this.reload();
  }
  async reload() {
    const e = ++this.gen;
    this.load = "loading", this.loadError = void 0, this.showSkeleton = !1;
    const t = window.setTimeout(() => {
      this.load === "loading" && (this.showSkeleton = !0);
    }, Jt);
    this.expanded = void 0, this.pending = 0;
    try {
      const [s, i] = await Promise.all([
        this.sc ? Promise.resolve(this.sc) : this.api.config(),
        this.api.events(this.filters, this.pageSize)
      ]);
      if (e !== this.gen) return;
      this.sc = s, this.events = i.events, this.cursor = i.next_cursor, this.hasMore = i.has_more, this.load = "ready", this.diag.mark("first_page"), this.resubscribe();
    } catch (s) {
      if (e !== this.gen) return;
      const i = s;
      this.loadError = i?.code === "unknown_command" ? "error.integration_missing" : kt(s), this.load = "error", this.diag.error("load", s);
    } finally {
      window.clearTimeout(t);
    }
  }
  async loadMore() {
    if (!this.hasMore || this.loadingMore || this.load !== "ready") return;
    this.loadingMore = !0;
    const e = this.gen;
    try {
      const t = await this.api.events(this.filters, this.pageSize, this.cursor);
      if (e !== this.gen) return;
      const s = new Set(this.events.map((i) => i.key));
      this.events = [...this.events, ...t.events.filter((i) => !s.has(i.key))], this.cursor = t.next_cursor ?? this.cursor, this.hasMore = t.has_more;
    } catch (t) {
      this.diag.error("load_more", t);
    } finally {
      this.loadingMore = !1;
    }
  }
  async resubscribe() {
    const e = this.unsub;
    this.unsub = void 0, e?.().catch(() => {
    });
    try {
      this.unsub = await this.api.subscribe(this.filters, (t) => this.onPush(t));
    } catch (t) {
      this.diag.error("subscribe", t);
    }
  }
  onPush(e) {
    if (e.kind === "index") {
      this.sc && (this.sc = { ...this.sc, index: { phase: e.phase ?? "", progress: e.progress ?? 0 } });
      return;
    }
    if (e.kind === "bulk") {
      !this.scrolled && !this.filters.day_to ? this.reload() : this.pending += 1;
      return;
    }
    if (e.kind === "removed" && e.key) {
      this.events = this.events.filter((i) => i.key !== e.key), this.expanded === e.key && (this.expanded = void 0);
      return;
    }
    const t = e.event;
    if (!t) return;
    const s = this.events.findIndex((i) => i.key === t.key);
    if (s >= 0) {
      const i = [...this.events];
      i[s] = t, this.events = i;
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
    this.insertSorted(t), this.fresh = /* @__PURE__ */ new Set([...this.fresh, t.key]), window.setTimeout(() => {
      const i = new Set(this.fresh);
      i.delete(t.key), this.fresh = i;
    }, 1700);
  }
  insertSorted(e) {
    const t = [...this.events];
    let s = 0;
    for (; s < t.length && t[s].ts > e.ts; ) s++;
    t.splice(s, 0, e), this.events = t;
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
    return e === "split" || e === "auto" && this.width >= Wt;
  }
  rowHeight(e) {
    return e.kind === "day" ? zt : !this.split && e.ev.key === this.expanded ? this.expandedH || 560 : e.ev.thumbs.length ? Nt : It;
  }
  /** Day headers + events + exact offsets; rebuilt only when inputs change (O(n)). */
  feedModel() {
    const e = this.memo;
    if (e && e.events === this.events && e.expanded === this.expanded && e.measured === this.measuredVersion && e.split === this.split) return e;
    const t = [], s = /* @__PURE__ */ new Set();
    let i = "", n;
    for (const a of this.events)
      a.day !== i && (n && s.add(n.key), i = a.day, t.push({ kind: "day", id: `d-${i}`, day: i })), t.push({ kind: "event", id: `e-${a.key}`, ev: a }), n = a;
    n && s.add(n.key);
    const o = Bt(t.map((a) => this.rowHeight(a))), l = /* @__PURE__ */ new Map();
    return t.forEach((a, h) => {
      a.kind === "event" && l.set(a.ev.key, h);
    }), this.memo = {
      events: this.events,
      expanded: this.expanded,
      measured: this.measuredVersion,
      split: this.split,
      items: t,
      lastOfDay: s,
      offsets: o,
      index: l
    }, this.memo;
  }
  /** One scrollTop read per frame, before any DOM write of the frame: no layout thrash. */
  updateRange() {
    const e = this.feed;
    if (!e) return;
    const t = e.scrollTop, { items: s, offsets: i } = this.feedModel(), n = Ft(i, t, this.viewH);
    (n.first !== this.range.first || n.last !== this.range.last) && (this.range = n);
    const o = t > 4;
    o !== this.scrolled && (this.scrolled = o), !o && this.pending && this.showPending();
    const l = s[O(i, t + 1)];
    if (l) {
      const d = l.kind === "day" ? l.day : l.ev.day;
      d !== this.topDay && (this.topDay = d);
    }
    n.last >= s.length - 8 && this.loadMore();
    const a = O(i, t), h = O(i, t + this.viewH), v = [];
    for (let d = a; d <= h; d++) {
      const c = s[d];
      c?.kind === "event" && v.push(c.ev);
    }
    this.refreshThumbs(v);
  }
  /** Scroll so that row i is visible (keyboard, calendar, live insert). */
  scrollToIndex(e, t = "nearest") {
    const s = this.feed;
    if (!s) return;
    const { offsets: i } = this.feedModel(), n = i[e], o = i[e + 1];
    t === "start" || n < s.scrollTop ? s.scrollTop = n : o > s.scrollTop + this.viewH && (s.scrollTop = o - this.viewH);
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
    const t = Date.now() / 1e3 + 300, s = e.filter((i) => i.thumbs.length && i.thumbs_exp < t).map((i) => i.key);
    if (!(!s.length || this.refreshing)) {
      this.refreshing = !0;
      try {
        const i = await this.api.refresh(s.slice(0, 200)), n = new Map(i.events.map((o) => [o.key, o]));
        this.events = this.events.map((o) => n.get(o.key) ?? o);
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
  thumbSrc(e, t = Yt) {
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
  toggleLocation(e) {
    const t = this.filters.locations;
    this.filters = { ...this.filters, locations: t.includes(e) ? t.filter((s) => s !== e) : [...t, e] }, this.reload();
  }
  toggleType(e) {
    const t = this.filters.types;
    this.filters = { ...this.filters, types: t.includes(e) ? t.filter((s) => s !== e) : [...t, e] }, this.reload();
  }
  resetFilters() {
    this.filters = { locations: [], types: [] }, this.reload();
  }
  // ------------------------------------------------------------------ render
  render() {
    const e = this.t, t = bt(this.tz), s = this.scrolled && this.topDay ? xe(this.topDay, t, this.uiLang, e) : this.config.title ?? e("title"), i = this.config.height ?? (this.isPanel ? "calc(100dvh - var(--header-height, 56px))" : "80vh");
    return g`
      <ha-card class="card ${this.split ? "split" : ""}" style="--vg-height:${i}">
        <header>
          <div class="titlebar">
            <h1>${s}</h1>
          </div>
          ${this.renderChips()}
          <div class="divider"></div>
        </header>
        ${this.renderBanner()}
        <div class="body">
          ${this.renderFeed(t)}
          ${this.split ? this.renderDetail() : u}
        </div>
        ${this.pending && this.load === "ready" ? g`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? e("new_event") : e("new_events", { n: this.pending })}</button>` : u}
      </ha-card>`;
  }
  renderChips() {
    if (!this.sc) return g`<div class="chips"></div>`;
    const e = this.t, t = this.sc.locations.filter((i) => !this.config.locations || this.config.locations.includes(i.key));
    let s = this.config.types ?? K;
    return this.config.show_motion === !1 && (s = s.filter((i) => i !== "motion")), g`<div class="chips" role="toolbar" aria-label=${e("filters.label")}>
      ${t.map((i) => g`<button class="chip loc" aria-pressed=${this.filters.locations.includes(i.key)}
          @click=${() => this.toggleLocation(i.key)}>${Ot(i.icon, 18)}${i.name}</button>`)}
      <span class="chipsep"></span>
      ${s.map((i) => g`<button class="chip t-${i}" aria-pressed=${this.filters.types.includes(i)}
          @click=${() => this.toggleType(i)}>${x(we[i], 18)}${e(`type.${i}`)}</button>`)}
    </div>`;
  }
  renderBanner() {
    const e = this.t;
    if (this.connLost)
      return g`<div class="banner warn" role="status">${x(H.alert, 20)}${e("error.connection")}</div>`;
    const t = this.sc?.index;
    return t && t.phase === "scanning" ? g`<div class="banner" role="status"><span>${e("probing", { p: t.progress })}</span>
        <div class="bar"><div style="width:${t.progress}%"></div></div></div>` : u;
  }
  renderFeed(e) {
    const t = this.t;
    if (this.load === "error")
      return g`<div class="feed"><div class="error-card" role="alert">${x(H.alert, 24)}
        <div><div class="etitle">${t(this.loadError === "error.integration_missing" ? "error.integration_missing" : "error.load")}</div>
        ${this.loadError && this.loadError !== "error.integration_missing" ? g`<div class="esub">${t(this.loadError)}</div>` : u}
        <button class="btn" style="margin-top:14px" @click=${() => this.reload()}>${x(H.refresh, 20)}${t("retry")}</button>
        </div></div></div>`;
    if (this.load !== "ready")
      return g`<div class="feed" aria-busy="true">${this.showSkeleton ? this.renderSkeleton() : u}</div>`;
    if (!this.events.length) {
      const h = this.filters.locations.length || this.filters.types.length;
      return g`<div class="feed"><div class="state"><div class="spine"></div>
        ${h ? g`<h2>${t("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${t("filters.reset")}</button>` : g`<h2>${t("empty.none.title")}</h2><p>${t("empty.none.body")}</p>`}
      </div></div>`;
    }
    const { items: s, lastOfDay: i, offsets: n } = this.feedModel(), o = Math.min(this.range.first, s.length - 1), l = Math.min(this.range.last, s.length - 1), a = o <= l ? s.slice(o, l + 1) : [];
    return g`<div class="feed" role="feed" aria-busy=${this.loadingMore} @scroll=${this.onScroll}>
      <div class="spacer" style="height:${n[s.length]}px">
        ${vt(a, (h) => h.id, (h, v) => g`<div class="slot"
            style="transform:translateY(${n[o + v]}px)" data-key=${h.kind === "event" ? h.ev.key : u}>
          ${h.kind === "day" ? g`<div class="dayhead" role="heading" aria-level="2">${xe(h.day, e, this.uiLang, t)}</div>` : this.renderEvent(h.ev, i.has(h.ev.key))}</div>`)}
      </div>
    </div>`;
  }
  renderSkeleton() {
    return g`${[0, 1, 2, 3].map(() => g`<div class="ev skeleton shimmer" aria-hidden="true">
      <div class="badges"><span class="badge"></span></div>
      <div class="head"><div class="titles"><div class="bone" style="width:120px"></div>
        <div class="bone" style="width:160px;margin-top:10px"></div></div></div>
      <div class="thumbs"><div class="thumb"></div></div></div>`)}`;
  }
  renderEvent(e, t) {
    const s = this.t, i = !this.split && this.expanded === e.key, n = this.split && this.selected === e.key, l = 33 + (e.types.length - 1) * 21 + 4, a = $t(e.types, s);
    return g`<div class="ev ${i ? "expanded" : ""} ${n ? "selected" : ""} ${e.thumbs.length ? "" : "bare"}
        ${t ? "last" : ""} ${this.fresh.has(e.key) ? "fresh" : ""}"
        role="article" aria-label="${a}, ${e.time}, ${this.locName(e.location)}" data-key=${e.key}>
      <div class="spine" style="--spine-top:${l}px"></div>
      <div class="badges">${e.types.map((h) => g`<span class="badge t-${h}">${x(we[h], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(e)}>
          <p class="etitle">${a}</p>
          <div class="esub">${e.time} • ${this.locName(e.location)}</div>
        </div>
        <div class="actions">
          ${!this.split && e.has_clip ? g`<button class="iconbtn" aria-expanded=${i} aria-label=${s(i ? "collapse" : "expand")}
                @click=${() => this.toggle(e)}>${x(i ? H.chevronUp : H.chevronDown)}</button>` : u}
          <button class="iconbtn" aria-label=${s("more")} aria-haspopup="menu">${x(H.dots)}</button>
        </div>
      </div>
      ${this.renderThumbs(e)}
    </div>`;
  }
  renderThumbs(e) {
    return e.thumbs.length ? g`<div class="thumbs ${e.thumbs.length > 3 ? "scroll" : ""}">${e.thumbs.map((t) => g`<div class="thumb">
        <img src=${this.thumbSrc(t.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(s) => this.onThumbError(s)} /></div>`)}</div>` : u;
  }
  onThumbError(e) {
    const t = e.target;
    t.style.visibility = "hidden", this.diag.error("thumb", "image failed to load");
  }
  renderDetail() {
    return this.events.find((t) => t.key === this.selected) ? g`<div class="detail"></div>` : g`<div class="detail"><div class="placeholder">${this.t("detail.empty")}</div></div>`;
  }
};
ne.styles = [Ut, Dt];
let f = ne;
m([
  se({ attribute: !1 })
], f.prototype, "hass");
m([
  se({ attribute: !1 })
], f.prototype, "isPanel");
m([
  y()
], f.prototype, "config");
m([
  y()
], f.prototype, "sc");
m([
  y()
], f.prototype, "events");
m([
  y()
], f.prototype, "hasMore");
m([
  y()
], f.prototype, "load");
m([
  y()
], f.prototype, "loadError");
m([
  y()
], f.prototype, "showSkeleton");
m([
  y()
], f.prototype, "filters");
m([
  y()
], f.prototype, "expanded");
m([
  y()
], f.prototype, "selected");
m([
  y()
], f.prototype, "scrolled");
m([
  y()
], f.prototype, "topDay");
m([
  y()
], f.prototype, "width");
m([
  y()
], f.prototype, "fresh");
m([
  y()
], f.prototype, "pending");
m([
  y()
], f.prototype, "connLost");
m([
  y()
], f.prototype, "range");
customElements.get("vigie-card") || (customElements.define("vigie-card", f), window.customCards ??= [], window.customCards.push({
  type: "vigie-card",
  name: "Vigie",
  description: "Fil d'actualité des caméras (clips Reolink), style Netatmo",
  preview: !1,
  documentationURL: "https://github.com/OWNER/vigie"
}), console.info(`%c VIGIE %c ${qt} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit"));
export {
  f as VigieCard
};
