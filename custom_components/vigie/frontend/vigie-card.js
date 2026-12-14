/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const K = globalThis, ae = K.ShadowRoot && (K.ShadyCSS === void 0 || K.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, le = Symbol(), me = /* @__PURE__ */ new WeakMap();
let Ve = class {
  constructor(e, t, i) {
    if (this._$cssResult$ = !0, i !== le) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (ae && e === void 0) {
      const i = t !== void 0 && t.length === 1;
      i && (e = me.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), i && me.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const Je = (r) => new Ve(typeof r == "string" ? r : r + "", void 0, le), Y = (r, ...e) => {
  const t = r.length === 1 ? r[0] : e.reduce((i, s, o) => i + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + r[o + 1], r[0]);
  return new Ve(t, r, le);
}, Ye = (r, e) => {
  if (ae) r.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const i = document.createElement("style"), s = K.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = t.cssText, r.appendChild(i);
  }
}, be = ae ? (r) => r : (r) => r instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const i of e.cssRules) t += i.cssText;
  return Je(t);
})(r) : r;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Ge, defineProperty: Xe, getOwnPropertyDescriptor: Qe, getOwnPropertyNames: et, getOwnPropertySymbols: tt, getPrototypeOf: it } = Object, G = globalThis, ye = G.trustedTypes, st = ye ? ye.emptyScript : "", rt = G.reactiveElementPolyfillSupport, I = (r, e) => r, W = { toAttribute(r, e) {
  switch (e) {
    case Boolean:
      r = r ? st : null;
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
} }, de = (r, e) => !Ge(r, e), $e = { attribute: !0, type: String, converter: W, reflect: !1, useDefault: !1, hasChanged: de };
Symbol.metadata ??= Symbol("metadata"), G.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let D = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = $e) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(e, i, t);
      s !== void 0 && Xe(this.prototype, e, s);
    }
  }
  static getPropertyDescriptor(e, t, i) {
    const { get: s, set: o } = Qe(this.prototype, e) ?? { get() {
      return this[t];
    }, set(n) {
      this[t] = n;
    } };
    return { get: s, set(n) {
      const l = s?.call(this);
      o?.call(this, n), this.requestUpdate(e, l, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? $e;
  }
  static _$Ei() {
    if (this.hasOwnProperty(I("elementProperties"))) return;
    const e = it(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(I("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(I("properties"))) {
      const t = this.properties, i = [...et(t), ...tt(t)];
      for (const s of i) this.createProperty(s, t[s]);
    }
    const e = this[Symbol.metadata];
    if (e !== null) {
      const t = litPropertyMetadata.get(e);
      if (t !== void 0) for (const [i, s] of t) this.elementProperties.set(i, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [t, i] of this.elementProperties) {
      const s = this._$Eu(t, i);
      s !== void 0 && this._$Eh.set(s, t);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(e) {
    const t = [];
    if (Array.isArray(e)) {
      const i = new Set(e.flat(1 / 0).reverse());
      for (const s of i) t.unshift(be(s));
    } else e !== void 0 && t.push(be(e));
    return t;
  }
  static _$Eu(e, t) {
    const i = t.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof e == "string" ? e.toLowerCase() : void 0;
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
    for (const i of t.keys()) this.hasOwnProperty(i) && (e.set(i, this[i]), delete this[i]);
    e.size > 0 && (this._$Ep = e);
  }
  createRenderRoot() {
    const e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return Ye(e, this.constructor.elementStyles), e;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
  }
  enableUpdating(e) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((e) => e.hostDisconnected?.());
  }
  attributeChangedCallback(e, t, i) {
    this._$AK(e, i);
  }
  _$ET(e, t) {
    const i = this.constructor.elementProperties.get(e), s = this.constructor._$Eu(e, i);
    if (s !== void 0 && i.reflect === !0) {
      const o = (i.converter?.toAttribute !== void 0 ? i.converter : W).toAttribute(t, i.type);
      this._$Em = e, o == null ? this.removeAttribute(s) : this.setAttribute(s, o), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const i = this.constructor, s = i._$Eh.get(e);
    if (s !== void 0 && this._$Em !== s) {
      const o = i.getPropertyOptions(s), n = typeof o.converter == "function" ? { fromAttribute: o.converter } : o.converter?.fromAttribute !== void 0 ? o.converter : W;
      this._$Em = s;
      const l = n.fromAttribute(t, o.type);
      this[s] = l ?? this._$Ej?.get(s) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, t, i, s = !1, o) {
    if (e !== void 0) {
      const n = this.constructor;
      if (s === !1 && (o = this[e]), i ??= n.getPropertyOptions(e), !((i.hasChanged ?? de)(o, t) || i.useDefault && i.reflect && o === this._$Ej?.get(e) && !this.hasAttribute(n._$Eu(e, i)))) return;
      this.C(e, t, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: i, reflect: s, wrapped: o }, n) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, n ?? t ?? this[e]), o !== !0 || n !== void 0) || (this._$AL.has(e) || (this.hasUpdated || i || (t = void 0), this._$AL.set(e, t)), s === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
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
        for (const [s, o] of this._$Ep) this[s] = o;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [s, o] of i) {
        const { wrapped: n } = o, l = this[s];
        n !== !0 || this._$AL.has(s) || l === void 0 || this.C(s, void 0, o, l);
      }
    }
    let e = !1;
    const t = this._$AL;
    try {
      e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(t)) : this._$EM();
    } catch (i) {
      throw e = !1, this._$EM(), i;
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
D.elementStyles = [], D.shadowRootOptions = { mode: "open" }, D[I("elementProperties")] = /* @__PURE__ */ new Map(), D[I("finalized")] = /* @__PURE__ */ new Map(), rt?.({ ReactiveElement: D }), (G.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const he = globalThis, xe = (r) => r, J = he.trustedTypes, we = J ? J.createPolicy("lit-html", { createHTML: (r) => r }) : void 0, Te = "$lit$", M = `lit$${Math.random().toFixed(9).slice(2)}$`, Pe = "?" + M, ot = `<${Pe}>`, R = document, B = () => R.createComment(""), Z = (r) => r === null || typeof r != "object" && typeof r != "function", ce = Array.isArray, nt = (r) => ce(r) || typeof r?.[Symbol.iterator] == "function", ee = `[ 	
\f\r]`, N = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, _e = /-->/g, ke = />/g, L = RegExp(`>|${ee}(?:([^\\s"'>=/]+)(${ee}*=${ee}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), Ae = /'/g, Ce = /"/g, Re = /^(?:script|style|textarea|title)$/i, Oe = (r) => (e, ...t) => ({ _$litType$: r, strings: e, values: t }), d = Oe(1), at = Oe(2), O = Symbol.for("lit-noChange"), p = Symbol.for("lit-nothing"), He = /* @__PURE__ */ new WeakMap(), V = R.createTreeWalker(R, 129);
function De(r, e) {
  if (!ce(r) || !r.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return we !== void 0 ? we.createHTML(e) : e;
}
const lt = (r, e) => {
  const t = r.length - 1, i = [];
  let s, o = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", n = N;
  for (let l = 0; l < t; l++) {
    const a = r[l];
    let c, m, h = -1, g = 0;
    for (; g < a.length && (n.lastIndex = g, m = n.exec(a), m !== null); ) g = n.lastIndex, n === N ? m[1] === "!--" ? n = _e : m[1] !== void 0 ? n = ke : m[2] !== void 0 ? (Re.test(m[2]) && (s = RegExp("</" + m[2], "g")), n = L) : m[3] !== void 0 && (n = L) : n === L ? m[0] === ">" ? (n = s ?? N, h = -1) : m[1] === void 0 ? h = -2 : (h = n.lastIndex - m[2].length, c = m[1], n = m[3] === void 0 ? L : m[3] === '"' ? Ce : Ae) : n === Ce || n === Ae ? n = L : n === _e || n === ke ? n = N : (n = L, s = void 0);
    const v = n === L && r[l + 1].startsWith("/>") ? " " : "";
    o += n === N ? a + ot : h >= 0 ? (i.push(c), a.slice(0, h) + Te + a.slice(h) + M + v) : a + M + (h === -2 ? l : v);
  }
  return [De(r, o + (r[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), i];
};
class q {
  constructor({ strings: e, _$litType$: t }, i) {
    let s;
    this.parts = [];
    let o = 0, n = 0;
    const l = e.length - 1, a = this.parts, [c, m] = lt(e, t);
    if (this.el = q.createElement(c, i), V.currentNode = this.el.content, t === 2 || t === 3) {
      const h = this.el.content.firstChild;
      h.replaceWith(...h.childNodes);
    }
    for (; (s = V.nextNode()) !== null && a.length < l; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const h of s.getAttributeNames()) if (h.endsWith(Te)) {
          const g = m[n++], v = s.getAttribute(h).split(M), x = /([.?@])?(.*)/.exec(g);
          a.push({ type: 1, index: o, name: x[2], strings: v, ctor: x[1] === "." ? ht : x[1] === "?" ? ct : x[1] === "@" ? pt : X }), s.removeAttribute(h);
        } else h.startsWith(M) && (a.push({ type: 6, index: o }), s.removeAttribute(h));
        if (Re.test(s.tagName)) {
          const h = s.textContent.split(M), g = h.length - 1;
          if (g > 0) {
            s.textContent = J ? J.emptyScript : "";
            for (let v = 0; v < g; v++) s.append(h[v], B()), V.nextNode(), a.push({ type: 2, index: ++o });
            s.append(h[g], B());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Pe) a.push({ type: 2, index: o });
      else {
        let h = -1;
        for (; (h = s.data.indexOf(M, h + 1)) !== -1; ) a.push({ type: 7, index: o }), h += M.length - 1;
      }
      o++;
    }
  }
  static createElement(e, t) {
    const i = R.createElement("template");
    return i.innerHTML = e, i;
  }
}
function z(r, e, t = r, i) {
  if (e === O) return e;
  let s = i !== void 0 ? t._$Co?.[i] : t._$Cl;
  const o = Z(e) ? void 0 : e._$litDirective$;
  return s?.constructor !== o && (s?._$AO?.(!1), o === void 0 ? s = void 0 : (s = new o(r), s._$AT(r, t, i)), i !== void 0 ? (t._$Co ??= [])[i] = s : t._$Cl = s), s !== void 0 && (e = z(r, s._$AS(r, e.values), s, i)), e;
}
class dt {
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
    const { el: { content: t }, parts: i } = this._$AD, s = (e?.creationScope ?? R).importNode(t, !0);
    V.currentNode = s;
    let o = V.nextNode(), n = 0, l = 0, a = i[0];
    for (; a !== void 0; ) {
      if (n === a.index) {
        let c;
        a.type === 2 ? c = new U(o, o.nextSibling, this, e) : a.type === 1 ? c = new a.ctor(o, a.name, a.strings, this, e) : a.type === 6 && (c = new ut(o, this, e)), this._$AV.push(c), a = i[++l];
      }
      n !== a?.index && (o = V.nextNode(), n++);
    }
    return V.currentNode = R, s;
  }
  p(e) {
    let t = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(e, i, t), t += i.strings.length - 2) : i._$AI(e[t])), t++;
  }
}
class U {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, i, s) {
    this.type = 2, this._$AH = p, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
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
    e = z(this, e, t), Z(e) ? e === p || e == null || e === "" ? (this._$AH !== p && this._$AR(), this._$AH = p) : e !== this._$AH && e !== O && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : nt(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== p && Z(this._$AH) ? this._$AA.nextSibling.data = e : this.T(R.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: i } = e, s = typeof i == "number" ? this._$AC(e) : (i.el === void 0 && (i.el = q.createElement(De(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(t);
    else {
      const o = new dt(s, this), n = o.u(this.options);
      o.p(t), this.T(n), this._$AH = o;
    }
  }
  _$AC(e) {
    let t = He.get(e.strings);
    return t === void 0 && He.set(e.strings, t = new q(e)), t;
  }
  k(e) {
    ce(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let i, s = 0;
    for (const o of e) s === t.length ? t.push(i = new U(this.O(B()), this.O(B()), this, this.options)) : i = t[s], i._$AI(o), s++;
    s < t.length && (this._$AR(i && i._$AB.nextSibling, s), t.length = s);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const i = xe(e).nextSibling;
      xe(e).remove(), e = i;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class X {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, i, s, o) {
    this.type = 1, this._$AH = p, this._$AN = void 0, this.element = e, this.name = t, this._$AM = s, this.options = o, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = p;
  }
  _$AI(e, t = this, i, s) {
    const o = this.strings;
    let n = !1;
    if (o === void 0) e = z(this, e, t, 0), n = !Z(e) || e !== this._$AH && e !== O, n && (this._$AH = e);
    else {
      const l = e;
      let a, c;
      for (e = o[0], a = 0; a < o.length - 1; a++) c = z(this, l[i + a], t, a), c === O && (c = this._$AH[a]), n ||= !Z(c) || c !== this._$AH[a], c === p ? e = p : e !== p && (e += (c ?? "") + o[a + 1]), this._$AH[a] = c;
    }
    n && !s && this.j(e);
  }
  j(e) {
    e === p ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
let ht = class extends X {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === p ? void 0 : e;
  }
};
class ct extends X {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== p);
  }
}
class pt extends X {
  constructor(e, t, i, s, o) {
    super(e, t, i, s, o), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = z(this, e, t, 0) ?? p) === O) return;
    const i = this._$AH, s = e === p && i !== p || e.capture !== i.capture || e.once !== i.once || e.passive !== i.passive, o = e !== p && (i === p || s);
    s && this.element.removeEventListener(this.name, this, i), o && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class ut {
  constructor(e, t, i) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    z(this, e);
  }
}
const gt = { I: U }, vt = he.litHtmlPolyfillSupport;
vt?.(q, U), (he.litHtmlVersions ??= []).push("3.3.3");
const ft = (r, e, t) => {
  const i = t?.renderBefore ?? e;
  let s = i._$litPart$;
  if (s === void 0) {
    const o = t?.renderBefore ?? null;
    i._$litPart$ = s = new U(e.insertBefore(B(), o), o, void 0, t ?? {});
  }
  return s._$AI(r), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const pe = globalThis;
let P = class extends D {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ft(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return O;
  }
};
P._$litElement$ = !0, P.finalized = !0, pe.litElementHydrateSupport?.({ LitElement: P });
const mt = pe.litElementPolyfillSupport;
mt?.({ LitElement: P });
(pe.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const bt = { attribute: !0, type: String, converter: W, reflect: !1, hasChanged: de }, yt = (r = bt, e, t) => {
  const { kind: i, metadata: s } = t;
  let o = globalThis.litPropertyMetadata.get(s);
  if (o === void 0 && globalThis.litPropertyMetadata.set(s, o = /* @__PURE__ */ new Map()), i === "setter" && ((r = Object.create(r)).wrapped = !0), o.set(t.name, r), i === "accessor") {
    const { name: n } = t;
    return { set(l) {
      const a = e.get.call(this);
      e.set.call(this, l), this.requestUpdate(n, a, r, !0, l);
    }, init(l) {
      return l !== void 0 && this.C(n, void 0, r, l), l;
    } };
  }
  if (i === "setter") {
    const { name: n } = t;
    return function(l) {
      const a = this[n];
      e.call(this, l), this.requestUpdate(n, a, r, !0, l);
    };
  }
  throw Error("Unsupported decorator location: " + i);
};
function _(r) {
  return (e, t) => typeof t == "object" ? yt(r, e, t) : ((i, s, o) => {
    const n = s.hasOwnProperty(o);
    return s.constructor.createProperty(o, i), n ? Object.getOwnPropertyDescriptor(s, o) : void 0;
  })(r, e, t);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function u(r) {
  return _({ ...r, state: !0, attribute: !1 });
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const $t = (r, e, t) => (t.configurable = !0, t.enumerable = !0, Reflect.decorate && typeof e != "object" && Object.defineProperty(r, e, t), t);
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function ze(r, e) {
  return (t, i, s) => {
    const o = (n) => n.renderRoot?.querySelector(r) ?? null;
    return $t(t, i, { get() {
      return o(this);
    } });
  };
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const xt = { CHILD: 2 }, wt = (r) => (...e) => ({ _$litDirective$: r, values: e });
let _t = class {
  constructor(e) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(e, t, i) {
    this._$Ct = e, this._$AM = t, this._$Ci = i;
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
const { I: kt } = gt, Me = (r) => r, Ee = () => document.createComment(""), F = (r, e, t) => {
  const i = r._$AA.parentNode, s = e === void 0 ? r._$AB : e._$AA;
  if (t === void 0) {
    const o = i.insertBefore(Ee(), s), n = i.insertBefore(Ee(), s);
    t = new kt(o, n, r, r.options);
  } else {
    const o = t._$AB.nextSibling, n = t._$AM, l = n !== r;
    if (l) {
      let a;
      t._$AQ?.(r), t._$AM = r, t._$AP !== void 0 && (a = r._$AU) !== n._$AU && t._$AP(a);
    }
    if (o !== s || l) {
      let a = t._$AA;
      for (; a !== o; ) {
        const c = Me(a).nextSibling;
        Me(i).insertBefore(a, s), a = c;
      }
    }
  }
  return t;
}, S = (r, e, t = r) => (r._$AI(e, t), r), At = {}, Ct = (r, e = At) => r._$AH = e, Ht = (r) => r._$AH, te = (r) => {
  r._$AR(), r._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Le = (r, e, t) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = e; s <= t; s++) i.set(r[s], s);
  return i;
}, Mt = wt(class extends _t {
  constructor(r) {
    if (super(r), r.type !== xt.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(r, e, t) {
    let i;
    t === void 0 ? t = e : e !== void 0 && (i = e);
    const s = [], o = [];
    let n = 0;
    for (const l of r) s[n] = i ? i(l, n) : n, o[n] = t(l, n), n++;
    return { values: o, keys: s };
  }
  render(r, e, t) {
    return this.dt(r, e, t).values;
  }
  update(r, [e, t, i]) {
    const s = Ht(r), { values: o, keys: n } = this.dt(e, t, i);
    if (!Array.isArray(s)) return this.ut = n, o;
    const l = this.ut ??= [], a = [];
    let c, m, h = 0, g = s.length - 1, v = 0, x = o.length - 1;
    for (; h <= g && v <= x; ) if (s[h] === null) h++;
    else if (s[g] === null) g--;
    else if (l[h] === n[v]) a[v] = S(s[h], o[v]), h++, v++;
    else if (l[g] === n[x]) a[x] = S(s[g], o[x]), g--, x--;
    else if (l[h] === n[x]) a[x] = S(s[h], o[x]), F(r, a[x + 1], s[h]), h++, x--;
    else if (l[g] === n[v]) a[v] = S(s[g], o[v]), F(r, s[h], s[g]), g--, v++;
    else if (c === void 0 && (c = Le(n, v, x), m = Le(l, h, g)), c.has(l[h])) if (c.has(l[g])) {
      const H = m.get(n[v]), Q = H !== void 0 ? s[H] : null;
      if (Q === null) {
        const fe = F(r, s[h]);
        S(fe, o[v]), a[v] = fe;
      } else a[v] = S(Q, o[v]), F(r, s[h], Q), s[H] = null;
      v++;
    } else te(s[g]), g--;
    else te(s[h]), h++;
    for (; v <= x; ) {
      const H = F(r, a[x + 1]);
      S(H, o[v]), a[v++] = H;
    }
    for (; h <= g; ) {
      const H = s[h++];
      H !== null && te(H);
    }
    return this.ut = n, Ct(r, a), O;
  }
});
class Et {
  constructor(e, t) {
    this.hass = e, this.diag = t;
  }
  async call(e) {
    const t = this.hass();
    if (!t) throw new Error("no connection");
    const i = performance.now();
    try {
      const s = await t.connection.sendMessagePromise(e);
      return this.diag.call({
        type: String(e.type),
        ms: Math.round(performance.now() - i),
        bytes: JSON.stringify(s ?? null).length,
        ok: !0
      }), s;
    } catch (s) {
      const o = s;
      throw this.diag.call({
        type: String(e.type),
        ms: Math.round(performance.now() - i),
        bytes: 0,
        ok: !1,
        code: o?.code
      }), s;
    }
  }
  config() {
    return this.call({ type: "vigie/config" });
  }
  events(e, t, i) {
    return this.call({
      type: "vigie/events",
      limit: t,
      ...ie(e),
      ...e.day_to ? { day_to: e.day_to } : {},
      ...i ? { before: i } : {}
    });
  }
  /** Fresh signed thumbnails for specific events. */
  refresh(e) {
    return this.call({ type: "vigie/events", keys: e });
  }
  days(e, t, i) {
    return this.call(
      { type: "vigie/days", from: e, to: t, ...ie(i) }
    );
  }
  sign(e, t) {
    return this.call({ type: "vigie/sign", key: e, what: t });
  }
  async subscribe(e, t) {
    const i = this.hass();
    if (!i) throw new Error("no connection");
    return i.connection.subscribeMessage(t, { type: "vigie/subscribe", ...ie(e) });
  }
}
function ie(r) {
  return {
    ...r.locations.length ? { locations: r.locations } : {},
    ...r.types.length ? { types: r.types } : {}
  };
}
const se = (r) => r.replace(/https?:\/\/\S+|\/api\/\S+|authSig=\S+/g, "[url]");
class Lt {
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
    this.errors.push({ at: Date.now(), where: e, msg: se(String(t?.message ?? t)) }), this.errors.length > 20 && this.errors.shift(), this.changed();
  }
  videoEvent(e, t, i) {
    this.video.push({ at: Date.now(), key: e, ev: t, detail: i ? se(i) : void 0 }), this.video.length > 40 && this.video.shift(), this.changed();
  }
  onChange(e) {
    return this.listeners.add(e), () => this.listeners.delete(e);
  }
  changed() {
    for (const e of this.listeners) e();
  }
  report(e) {
    const t = (s) => new Date(s).toISOString().slice(11, 23), i = [
      "Vigie debug report",
      ...Object.entries(e).map(([s, o]) => `${s}: ${typeof o == "object" ? JSON.stringify(o) : o}`),
      `user agent: ${navigator.userAgent}`,
      `marks (ms since card start): ${JSON.stringify(this.marks)}`,
      `hevc: ${this.hevc ?? "not probed"}`,
      "-- last calls",
      ...this.calls.map((s) => `${t(s.at)} ${s.type} ${s.ms}ms ${s.bytes}B ${s.ok ? "ok" : `ERR ${s.code ?? ""}`}`),
      "-- errors",
      ...this.errors.map((s) => `${t(s.at)} [${s.where}] ${s.msg}`),
      "-- video",
      ...this.video.map((s) => `${t(s.at)} ${s.key} ${s.ev}${s.detail ? ` ${s.detail}` : ""}`)
    ];
    return se(i.join(`
`));
  }
}
function Ue(r, e = /* @__PURE__ */ new Date()) {
  const t = new Intl.DateTimeFormat("en-US", { timeZone: r, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(e), i = (s) => t.find((o) => o.type === s)?.value ?? "";
  return `${i("year")}-${i("month")}-${i("day")}`;
}
function St(r, e) {
  const t = /* @__PURE__ */ new Date(`${r}T12:00:00Z`);
  return t.setUTCDate(t.getUTCDate() + e), t.toISOString().slice(0, 10);
}
function oe(r, e, t, i) {
  if (r === e) return i("today");
  if (r === St(e, -1)) return i("yesterday");
  const s = /* @__PURE__ */ new Date(`${r}T12:00:00Z`), o = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  r.slice(0, 4) !== e.slice(0, 4) && (o.year = "numeric");
  const n = new Intl.DateTimeFormat(t === "fr" ? "fr-FR" : "en-GB", o).format(s);
  return n.charAt(0).toUpperCase() + n.slice(1);
}
function Vt(r, e, t) {
  return new Intl.DateTimeFormat(t === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", timeZone: e }).format(new Date(r * 1e3));
}
function Ne(r, e) {
  return r.map((t) => e(`type.${t}`)).join(", ");
}
const ue = {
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
}, Tt = {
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
}, Pt = { fr: ue, en: Tt };
function Rt(r) {
  const e = Pt[r];
  return (t, i) => {
    let s = e[t] ?? ue[t] ?? t;
    if (i) for (const [o, n] of Object.entries(i)) s = s.replace(`{${o}}`, String(n));
    return s;
  };
}
function Ot(r, e) {
  return (r && r !== "auto" ? r : e ?? "fr").toLowerCase().startsWith("en") ? "en" : "fr";
}
function T(r) {
  const e = r;
  return e?.translation_key && ue[e.translation_key] ? e.translation_key : e?.code === "unauthorized" ? "unauthorized" : e?.code === "not_ready" ? "not_ready" : "unknown_error";
}
var Dt = "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z", Fe = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", Ie = "M6.03 12.03L8.03 15.5L5.5 18.68L2 12.62L6.03 12.03M17 18V15.29C17.88 14.9 18.5 14.03 18.5 13C18.5 12.43 18.3 11.9 17.97 11.5L19.94 10.35C20.95 9.76 21.3 8.47 20.71 7.46L19.33 5.06C18.74 4.05 17.45 3.7 16.44 4.28L8.31 9C7.36 9.53 7.03 10.75 7.58 11.71L9.08 14.31C9.63 15.26 10.86 15.59 11.81 15.04L13.69 13.96C13.94 14.55 14.41 15.03 15 15.29V18C15 19.1 15.9 20 17 20H22V18H17Z", zt = "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z", Ut = "M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z", Nt = "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z", Ft = "M14.12,10.47L12,12.59L9.87,10.47L8.46,11.88L10.59,14L8.47,16.12L9.88,17.53L12,15.41L14.12,17.53L15.53,16.12L13.41,14L15.53,11.88L14.12,10.47M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9Z", It = "M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5Z", jt = "M14,14H16L12,10L8,14H10V18H14V14M6,7H18V19C18,19.5 17.8,20 17.39,20.39C17,20.8 16.5,21 16,21H8C7.5,21 7,20.8 6.61,20.39C6.2,20 6,19.5 6,19V7M19,4V6H5V4H8.5L9.5,3H14.5L15.5,4H19Z", je = "M12 10C10.9 10 10 10.9 10 12S10.9 14 12 14 14 13.1 14 12 13.1 10 12 10M16 2H8C6.9 2 6 2.9 6 4V20C6 21.1 6.9 22 8 22H16C17.1 22 18 21.1 18 20V4C18 2.9 17.1 2 16 2M16 20H8V4H16V20Z", Bt = "M14 15C14 16.11 13.11 17 12 17S10 16.11 10 15 10.9 13 12 13 14 13.9 14 15M18 4V20C18 21.1 17.11 22 16 22H8C6.9 22 6 21.11 6 20V4C6 2.9 6.9 2 8 2H16C17.11 2 18 2.9 18 4M10.5 7C10.5 7.83 11.17 8.5 12 8.5S13.5 7.83 13.5 7 12.83 5.5 12 5.5 10.5 6.17 10.5 7M16 10H8V20H16V10Z", Zt = "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z", qt = "M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z", Kt = "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z", Wt = "M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z", Jt = "M9 6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3 13H5V17H3V13M7 13H9V17H7V13M11 13H13V17H11V13M15 13H17V17H15V13M19 13H21V17H19V13Z", Yt = "M19 16H22L12 7L2 16H5L12 9.69L19 16M7 8.81V7H4V11.5L7 8.81Z", Be = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Ze = "M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z", qe = "M8.35,3C9.53,2.83 10.78,4.12 11.14,5.9C11.5,7.67 10.85,9.25 9.67,9.43C8.5,9.61 7.24,8.32 6.87,6.54C6.5,4.77 7.17,3.19 8.35,3M15.5,3C16.69,3.19 17.35,4.77 17,6.54C16.62,8.32 15.37,9.61 14.19,9.43C13,9.25 12.35,7.67 12.72,5.9C13.08,4.12 14.33,2.83 15.5,3M3,7.6C4.14,7.11 5.69,8 6.5,9.55C7.26,11.13 7,12.79 5.87,13.28C4.74,13.77 3.2,12.89 2.41,11.32C1.62,9.75 1.9,8.08 3,7.6M21,7.6C22.1,8.08 22.38,9.75 21.59,11.32C20.8,12.89 19.26,13.77 18.13,13.28C17,12.79 16.74,11.13 17.5,9.55C18.31,8 19.86,7.11 21,7.6M19.33,18.38C19.37,19.32 18.65,20.36 17.79,20.75C16,21.57 13.88,19.87 11.89,19.87C9.9,19.87 7.76,21.64 6,20.75C5,20.26 4.31,18.96 4.44,17.88C4.62,16.39 6.41,15.59 7.47,14.5C8.88,13.09 9.88,10.44 11.89,10.44C13.89,10.44 14.95,13.05 16.3,14.5C17.41,15.72 19.26,16.75 19.33,18.38Z", Gt = "M8,5.14V19.14L19,12.14L8,5.14Z", Xt = "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z", Qt = "M12 22H6A2 2 0 0 1 8 20V8H2V5H16V8H10V20A2 2 0 0 1 12 22M22 2V22H20V15H15V22H13V14A2 2 0 0 1 15 12H20V2Z", ei = "M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z", ti = "M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z", Ke = "M14.12,10H19V8.2H15.38L13.38,4.87C13.08,4.37 12.54,4.03 11.92,4.03C11.74,4.03 11.58,4.06 11.42,4.11L6,5.8V11H7.8V7.33L9.91,6.67L6,22H7.8L10.67,13.89L13,17V22H14.8V15.59L12.31,11.05L13.04,8.18M14,3.8C15,3.8 15.8,3 15.8,2C15.8,1 15,0.2 14,0.2C13,0.2 12.2,1 12.2,2C12.2,3 13,3.8 14,3.8Z";
const ii = {
  "mdi:walk": Ke,
  "mdi:car": Fe,
  "mdi:paw": qe,
  "mdi:package-variant-closed": Ze,
  "mdi:doorbell": je,
  "mdi:motion-sensor": Be,
  "mdi:gate": Jt,
  "mdi:home-roof": Yt,
  "mdi:table-chair": Qt,
  "mdi:doorbell-video": Bt,
  "mdi:cctv": Ie
}, $ = {
  chevronDown: zt,
  chevronUp: Nt,
  chevronLeft: Ut,
  dots: Zt,
  play: Gt,
  volumeOff: ti,
  volumeOn: ei,
  fullscreen: Kt,
  fullscreenExit: Wt,
  download: qt,
  delete: It,
  deleteForever: Ft,
  restore: jt,
  alert: Dt,
  refresh: Xt
}, ne = {
  person: Ke,
  car: Fe,
  cat: qe,
  package: Ze,
  visitor: je,
  motion: Be
};
function y(r, e = 24) {
  return at`<svg class="i" viewBox="0 0 24 24" width=${e} height=${e} aria-hidden="true"><path d=${r}></path></svg>`;
}
function si(r, e = 24) {
  return y(ii[r ?? ""] ?? Ie, e);
}
var ri = Object.defineProperty, k = (r, e, t, i) => {
  for (var s = void 0, o = r.length - 1, n; o >= 0; o--)
    (n = r[o]) && (s = n(e, t, s) || s);
  return s && ri(e, t, s), s;
};
const oi = 8e3, ni = 120;
let Se;
function ai(r) {
  return Se ??= (async () => {
    const e = document.createElement("video"), t = e.canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"'), i = e.canPlayType('video/mp4; codecs="hev1.1.6.L150.90"');
    let s = !1;
    try {
      s = !!(await navigator.mediaCapabilities?.decodingInfo({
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
      s = !1;
    }
    return r && (r.hevc = `canPlayType hvc1="${t}" hev1="${i}" mediaCapabilities=${s}`), !!(t || i) || s;
  })(), Se;
}
var A;
const w = (A = class extends P {
  constructor() {
    super(...arguments), this.poster = "", this.autoplay = !1, this.phase = "idle", this.muted = !0, this.progress = 0, this.errKey = "player.error", this.pseudoFs = !1, this.exp = 0, this.retried = !1, this.resumeAt = 0;
  }
  // ------------------------------------------------------------------ lifecycle
  disconnectedCallback() {
    super.disconnectedCallback(), this.unload();
  }
  updated(e) {
    e.has("ev") && e.get("ev") && e.get("ev").key !== this.ev.key && (this.unload(), this.url = void 0, this.retried = !1, this.autoplay && this.play());
  }
  firstUpdated() {
    this.autoplay && this.play();
  }
  // ------------------------------------------------------------------ actions
  async play() {
    if (A.active && A.active !== this && A.active.unload(), A.active = this, this.log("play"), this.ev.codec === "hevc" && !await ai(this.diag)) {
      this.phase = "unsupported", this.log("unsupported", this.diag.hevc ?? "");
      return;
    }
    try {
      (!this.url || this.exp - Date.now() / 1e3 < ni) && await this.sign();
    } catch (t) {
      this.fail("player.error", t);
      return;
    }
    const e = this.video;
    e.getAttribute("src") !== this.url && (e.src = this.url, this.phase = "loading", this.startLoadTimer()), e.muted = this.muted;
    try {
      await e.play();
    } catch (t) {
      const i = t;
      i?.name === "NotAllowedError" && !e.muted ? (this.muted = !0, e.muted = !0, await e.play().catch((s) => this.fail("player.error", s))) : i?.name !== "AbortError" && this.log("play-rejected", i?.name);
    }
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
    e && e.getAttribute("src") && (e.pause(), e.removeAttribute("src"), e.load(), this.log("unload")), A.active === this && (A.active = void 0), this.phase !== "unsupported" && this.phase !== "error" && (this.phase = "idle"), this.progress = 0;
  }
  // ------------------------------------------------------------------ internals
  async sign() {
    const e = await this.api.sign(this.ev.key, "clip");
    this.url = e.url, this.exp = e.expires_at;
  }
  startLoadTimer() {
    window.clearTimeout(this.loadTimer), this.loadTimer = window.setTimeout(() => {
      this.video && this.video.readyState < 1 && this.fail(this.ev.codec === "hevc" ? "player.unsupported" : "player.error", "load timeout");
    }, oi);
  }
  fail(e, t) {
    window.clearTimeout(this.loadTimer), this.errKey = e, this.phase = e === "player.unsupported" ? "unsupported" : "error", this.diag.error("player", t), this.log("fail", String(t?.message ?? t));
    const i = this.video;
    i?.getAttribute("src") && (i.removeAttribute("src"), i.load());
  }
  async onError() {
    const e = this.video, t = e.error?.code;
    if (this.log("error", `code ${t} ${e.error?.message ?? ""}`), !!e.getAttribute("src")) {
      if (!this.retried) {
        this.retried = !0, this.resumeAt = e.currentTime || 0;
        try {
          await this.sign(), e.src = this.url, this.startLoadTimer(), await e.play().catch(() => {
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
    const i = e.currentTarget.getBoundingClientRect();
    t.currentTime = Math.max(0, Math.min(1, (e.clientX - i.left) / i.width)) * t.duration, e.stopPropagation();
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
    const e = this.t, t = this.ev.square ? "1 / 1" : "16 / 9", i = this.phase === "loading", s = this.phase === "idle" || this.phase === "paused" || this.phase === "ended", o = this.phase === "error" || this.phase === "unsupported";
    return d`<div class="box ${this.pseudoFs ? "pfs" : ""}" style="aspect-ratio:${t}" tabindex="0"
        @keydown=${this.onKey} aria-label=${e("player.play")}>
      <video playsinline preload="none" poster=${this.poster || p} .muted=${this.muted}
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
      const n = this.video;
      this.progress = n.duration ? n.currentTime / n.duration : 0;
    }}
        @error=${() => void this.onError()}></video>
      ${i ? d`<div class="spin" role="progressbar" aria-label="…"></div>` : p}
      ${s && !o ? d`<button class="play" aria-label=${e("player.play")} @click=${() => void this.play()}>${y($.play)}</button>` : p}
      ${o ? d`<div class="msg" role="alert">${y($.alert, 28)}
            <div>${e(this.phase === "unsupported" ? "player.unsupported" : this.errKey)}</div>
            <div class="row">
              ${this.phase === "error" ? d`<button @click=${() => {
      this.retried = !1, this.phase = "idle", this.url = void 0, this.play();
    }}>
                ${y($.refresh)}${e("retry")}</button>` : p}
              <button @click=${this.download}>${y($.download)}${e("download")}</button>
            </div></div>` : d`
          <button class="ctl mute" aria-label=${e(this.muted ? "player.unmute" : "player.mute")} aria-pressed=${!this.muted}
            @click=${this.toggleMute}>${y(this.muted ? $.volumeOff : $.volumeOn)}</button>
          <button class="ctl fs" aria-label=${e("player.fullscreen")} @click=${() => void this.fullscreen()}>
            ${y(this.pseudoFs ? $.fullscreenExit : $.fullscreen)}</button>
          ${this.phase !== "idle" ? d`<div class="bar" @click=${this.onBarClick}><div style="width:${(this.progress * 100).toFixed(2)}%"></div></div>` : p}`}
    </div>`;
  }
}, A.styles = Y`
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
  `, A);
k([
  _({ attribute: !1 })
], w.prototype, "ev");
k([
  _({ attribute: !1 })
], w.prototype, "api");
k([
  _({ attribute: !1 })
], w.prototype, "diag");
k([
  _({ attribute: !1 })
], w.prototype, "t");
k([
  _()
], w.prototype, "poster");
k([
  _({ type: Boolean })
], w.prototype, "autoplay");
k([
  u()
], w.prototype, "phase");
k([
  u()
], w.prototype, "muted");
k([
  u()
], w.prototype, "progress");
k([
  u()
], w.prototype, "errKey");
k([
  u()
], w.prototype, "pseudoFs");
k([
  ze("video")
], w.prototype, "video");
k([
  ze(".box")
], w.prototype, "box");
let li = w;
customElements.get("vigie-player") || customElements.define("vigie-player", li);
const di = Y`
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
`, We = Y`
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
  /* Expanded (ref 03): the line joins badge and player, then resumes under the stills. */
  .ev.expanded .spine { bottom: auto; height: max(0px, calc(60px - var(--spine-top) - 4px)); }
  .spine-tail { position: absolute; left: calc(var(--vg-gutter) + var(--vg-badge) / 2 - 1px); width: 2px;
                bottom: 0; height: 12px; background: var(--vg-line); }
  .ev.last .spine-tail { display: none; }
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
  .menu-catcher { position: absolute; inset: 0; z-index: 19; }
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
`;
var hi = Object.defineProperty, E = (r, e, t, i) => {
  for (var s = void 0, o = r.length - 1, n; o >= 0; o--)
    (n = r[o]) && (s = n(e, t, s) || s);
  return s && hi(e, t, s), s;
};
const ge = class ge extends P {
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
      this.toast(this.t(T(t)));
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
    const i = async () => {
      this.busy = /* @__PURE__ */ new Set([...this.busy, e.key]);
      try {
        await this.api.call({ type: t === "restore" ? "vigie/restore" : "vigie/purge", key: e.key }), this.events = this.events.filter((s) => s.key !== e.key), t === "restore" && (this.toast(this.t("toast.restored")), this.dispatchEvent(new CustomEvent("vg-restored", { detail: { key: e.key }, bubbles: !0, composed: !0 })));
      } catch (s) {
        this.toast(this.t(T(s)));
      } finally {
        const s = new Set(this.busy);
        s.delete(e.key), this.busy = s;
      }
    };
    t === "restore" ? await i() : this.confirm({
      title: this.t("trash.delete_forever"),
      body: this.t("trash.confirm_forever"),
      ok: this.t("delete"),
      danger: !0,
      run: i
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
          this.toast(this.t(T(e)));
        }
      }
    });
  }
  loc(e) {
    return this.sc.locations.find((t) => t.key === e)?.name ?? e;
  }
  render() {
    const e = this.t, t = Ue(this.sc.time_zone);
    return !this.loading && !this.events.length ? d`<div class="state"><div class="spine"></div><h2>${e("trash.empty_state")}</h2></div>` : d`
      ${this.events.length ? d`<div class="top"><button class="btn danger" @click=${this.emptyAll}>
        ${y($.deleteForever, 20)}${e("trash.empty")}</button></div>` : p}
      ${this.events.map((i) => d`<div class="row" data-key=${i.key}>
        <div class="badges">${i.types.map((s) => d`<span class="badge t-${s}">${y(ne[s], 19)}</span>`)}</div>
        <p class="etitle">${Ne(i.types, e)}</p>
        <div class="esub">${oe(i.day, t, this.lang, e)} • ${i.time} • ${this.loc(i.location)}</div>
        <div class="meta">${i.purge_at ? e("trash.purge_on", { date: Vt(i.purge_at, this.sc.time_zone, this.lang) }) : e("trash.never")}</div>
        <div class="acts">
          <button class="btn" ?disabled=${this.busy.has(i.key)} @click=${() => this.act(i, "restore")}>
            ${y($.restore, 20)}${e("trash.restore")}</button>
          <button class="btn danger" ?disabled=${this.busy.has(i.key)} @click=${() => this.act(i, "purge")}>
            ${y($.deleteForever, 20)}${e("trash.delete_forever")}</button>
        </div>
      </div>`)}
      ${this.hasMore ? d`<div class="more"><button class="btn" @click=${() => this.load(!1)}>…</button></div>` : p}`;
  }
};
ge.styles = [We, Y`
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
let C = ge;
E([
  _({ attribute: !1 })
], C.prototype, "api");
E([
  _({ attribute: !1 })
], C.prototype, "sc");
E([
  _({ attribute: !1 })
], C.prototype, "t");
E([
  _()
], C.prototype, "lang");
E([
  u()
], C.prototype, "events");
E([
  u()
], C.prototype, "loading");
E([
  u()
], C.prototype, "hasMore");
E([
  u()
], C.prototype, "busy");
customElements.get("vigie-trash") || customElements.define("vigie-trash", C);
const ci = 72, pi = 162, ui = 66, gi = 400;
function vi(r) {
  const e = new Float64Array(r.length + 1);
  for (let t = 0; t < r.length; t++) e[t + 1] = e[t] + r[t];
  return e;
}
function j(r, e) {
  const t = r.length - 1;
  if (t <= 0) return 0;
  let i = 0, s = t - 1;
  for (; i < s; ) {
    const o = i + s + 1 >> 1;
    r[o] <= e ? i = o : s = o - 1;
  }
  return i;
}
function fi(r, e, t, i = gi) {
  return r.length - 1 <= 0 ? { first: 0, last: -1 } : {
    first: j(r, Math.max(0, e - i)),
    last: j(r, e + t + i)
  };
}
const re = ["person", "car", "cat", "package", "visitor", "motion"];
var mi = Object.defineProperty, b = (r, e, t, i) => {
  for (var s = void 0, o = r.length - 1, n; o >= 0; o--)
    (n = r[o]) && (s = n(e, t, s) || s);
  return s && mi(e, t, s), s;
};
const bi = "0.1.0", yi = 720, $i = 150, xi = 320, ve = class ve extends P {
  // ------------------------------------------------------------------ lifecycle
  constructor() {
    super(), this.isPanel = !1, this.config = { type: "custom:vigie-card" }, this.events = [], this.hasMore = !1, this.load = "init", this.showSkeleton = !1, this.filters = { locations: [], types: [] }, this.scrolled = !1, this.width = 0, this.fresh = /* @__PURE__ */ new Set(), this.pending = 0, this.connLost = !1, this.diag = new Lt(), this.api = new Et(() => this.hass, this.diag), this.cursor = null, this.loadingMore = !1, this.started = !1, this.gen = 0, this.view = "feed", this.staleFeed = !1, this.menuScrollTop = 0, this.expandedH = 0, this.measuredVersion = 0, this.range = { first: 0, last: 12 }, this.viewH = 800, this.rafPending = !1, this.onScroll = () => {
      this.rafPending || (this.rafPending = !0, requestAnimationFrame(() => {
        this.rafPending = !1, this.updateRange();
      }));
    }, this.refreshing = !1, this.addEventListener("vg-download", (e) => void this.download(e.detail.key)), this.addEventListener("vg-toast", (e) => this.showToast(e.detail.msg)), this.addEventListener("vg-confirm", (e) => {
      this.confirm = e.detail;
    }), this.addEventListener("vg-restored", () => {
      this.staleFeed = !0;
    }), this.addEventListener("keydown", (e) => this.onKeyDown(e));
  }
  // bumps on every reload: late responses of older loads are dropped
  // ------------------------------------------------------------------ Lovelace API
  setConfig(e) {
    if (!e || typeof e != "object") throw new Error("Invalid configuration");
    for (const s of e.types ?? []) if (!re.includes(s)) throw new Error(`Unknown type: ${s}`);
    if (e.theme && !["netatmo", "ha"].includes(e.theme)) throw new Error("theme: netatmo | ha");
    if (e.layout && !["auto", "phone", "split"].includes(e.layout)) throw new Error("layout: auto | phone | split");
    if (e.page_size !== void 0 && !(e.page_size >= 10 && e.page_size <= 200))
      throw new Error("page_size: 10-200");
    const t = JSON.stringify(this.config) !== JSON.stringify(e);
    this.config = e;
    const i = e.default_filters ?? {};
    this.filters = { locations: [...i.locations ?? []], types: [...i.types ?? []] }, t && this.started && this.reload();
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
        { name: "types", selector: { select: { multiple: !0, options: re.map((e) => ({ value: e, label: e })) } } },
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
  onKeyDown(e) {
    if (e.key === "Escape") {
      if (this.confirm) this.confirm = void 0;
      else if (this.menu) this.closeMenu();
      else return;
      e.preventDefault(), e.stopPropagation();
    }
  }
  canDownload(e) {
    return e.has_clip;
  }
  canDelete() {
    return !!this.sc?.can_delete;
  }
  openMenu(e, t) {
    t.stopPropagation();
    const i = t.currentTarget, s = this.renderRoot.querySelector(".card").getBoundingClientRect(), o = i.getBoundingClientRect();
    this.menuOpener = i, this.menuScrollTop = this.feed?.scrollTop ?? 0, this.menu = { key: e.key, top: o.bottom - s.top + 2, right: Math.max(8, s.right - o.right) }, this.updateComplete.then(() => this.renderRoot.querySelector(".menu button")?.focus());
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
  async deleteEvent(e) {
    const t = this.events.find((i) => i.key === e);
    try {
      await this.api.call({ type: "vigie/delete", key: e });
    } catch (i) {
      this.showToast(this.t(T(i)));
      return;
    }
    this.events = this.events.filter((i) => i.key !== e), this.expanded === e && (this.expanded = void 0), this.selected === e && (this.selected = void 0), this.showToast(this.t("toast.deleted"), { label: this.t("undo"), run: () => void this.undoDelete(e, t) });
  }
  async undoDelete(e, t) {
    try {
      await this.api.call({ type: "vigie/restore", key: e });
      const i = (await this.api.refresh([e])).events[0] ?? t;
      i && !this.events.some((s) => s.key === e) && this.insertSorted(i), this.showToast(this.t("toast.restored"));
    } catch (i) {
      this.showToast(this.t(T(i)));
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
    if (!e) return p;
    const t = this.events.find((s) => s.key === e.key);
    if (!t) return p;
    const i = this.t;
    return d`<div class="menu-catcher" @click=${() => this.closeMenu()}></div>
      <div class="menu" role="menu" style="top:${e.top}px;right:${e.right}px"
          @keydown=${(s) => this.menuKeys(s)}>
        ${this.canDownload(t) ? d`<button role="menuitem" @click=${() => {
      this.menu = void 0, this.download(t.key);
    }}>
          ${y($.download)}${i("menu.download")}</button>` : p}
        ${this.canDelete() ? d`<button role="menuitem" class="danger" @click=${() => this.askDelete(t.key)}>
          ${y($.delete)}${i("menu.delete")}</button>` : p}
      </div>`;
  }
  menuKeys(e) {
    const t = [...this.renderRoot.querySelectorAll(".menu button")], i = t.indexOf(this.renderRoot.activeElement);
    if (e.key === "ArrowDown") t[(i + 1) % t.length]?.focus();
    else if (e.key === "ArrowUp") t[(i - 1 + t.length) % t.length]?.focus();
    else if (e.key === "Tab") this.menu = void 0;
    else return;
    e.preventDefault();
  }
  renderConfirm() {
    const e = this.confirm;
    if (!e) return p;
    const t = this.t;
    return d`<div class="scrim" @click=${(i) => {
      i.target === i.currentTarget && (this.confirm = void 0);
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
    return Ot(this.config.language, this.hass?.locale?.language ?? this.hass?.language);
  }
  get t() {
    return Rt(this.uiLang);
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
    }, $i);
    this.expanded = void 0, this.pending = 0;
    try {
      const [i, s] = await Promise.all([
        this.sc ? Promise.resolve(this.sc) : this.api.config(),
        this.api.events(this.filters, this.pageSize)
      ]);
      if (e !== this.gen) return;
      this.sc = i, this.events = s.events, this.cursor = s.next_cursor, this.hasMore = s.has_more, this.load = "ready", this.diag.mark("first_page"), this.resubscribe();
    } catch (i) {
      if (e !== this.gen) return;
      const s = i;
      this.loadError = s?.code === "unknown_command" ? "error.integration_missing" : T(i), this.load = "error", this.diag.error("load", i);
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
      const i = new Set(this.events.map((s) => s.key));
      this.events = [...this.events, ...t.events.filter((s) => !i.has(s.key))], this.cursor = t.next_cursor ?? this.cursor, this.hasMore = t.has_more;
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
      this.events = this.events.filter((s) => s.key !== e.key), this.expanded === e.key && (this.expanded = void 0);
      return;
    }
    const t = e.event;
    if (!t) return;
    const i = this.events.findIndex((s) => s.key === t.key);
    if (i >= 0) {
      const s = [...this.events];
      s[i] = t, this.events = s;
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
      const s = new Set(this.fresh);
      s.delete(t.key), this.fresh = s;
    }, 1700);
  }
  insertSorted(e) {
    const t = [...this.events];
    let i = 0;
    for (; i < t.length && t[i].ts > e.ts; ) i++;
    t.splice(i, 0, e), this.events = t;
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
    return e === "split" || e === "auto" && this.width >= yi;
  }
  rowHeight(e) {
    return e.kind === "day" ? ci : !this.split && e.ev.key === this.expanded ? this.expandedH || 560 : e.ev.thumbs.length ? pi : ui;
  }
  /** Day headers + events + exact offsets; rebuilt only when inputs change (O(n)). */
  feedModel() {
    const e = this.memo;
    if (e && e.events === this.events && e.expanded === this.expanded && e.measured === this.measuredVersion && e.split === this.split) return e;
    const t = [], i = /* @__PURE__ */ new Set();
    let s = "", o;
    for (const a of this.events)
      a.day !== s && (o && i.add(o.key), s = a.day, t.push({ kind: "day", id: `d-${s}`, day: s })), t.push({ kind: "event", id: `e-${a.key}`, ev: a }), o = a;
    o && i.add(o.key);
    const n = vi(t.map((a) => this.rowHeight(a))), l = /* @__PURE__ */ new Map();
    return t.forEach((a, c) => {
      a.kind === "event" && l.set(a.ev.key, c);
    }), this.memo = {
      events: this.events,
      expanded: this.expanded,
      measured: this.measuredVersion,
      split: this.split,
      items: t,
      lastOfDay: i,
      offsets: n,
      index: l
    }, this.memo;
  }
  /** One scrollTop read per frame, before any DOM write of the frame: no layout thrash. */
  updateRange() {
    const e = this.feed;
    if (!e) return;
    const t = e.scrollTop;
    this.menu && Math.abs(t - this.menuScrollTop) > 24 && (this.menu = void 0);
    const { items: i, offsets: s } = this.feedModel(), o = fi(s, t, this.viewH);
    (o.first !== this.range.first || o.last !== this.range.last) && (this.range = o);
    const n = t > 4;
    n !== this.scrolled && (this.scrolled = n), !n && this.pending && this.showPending();
    const l = i[j(s, t + 1)];
    if (l) {
      const h = l.kind === "day" ? l.day : l.ev.day;
      h !== this.topDay && (this.topDay = h);
    }
    o.last >= i.length - 8 && this.loadMore();
    const a = j(s, t), c = j(s, t + this.viewH), m = [];
    for (let h = a; h <= c; h++) {
      const g = i[h];
      g?.kind === "event" && m.push(g.ev);
    }
    this.refreshThumbs(m);
  }
  /** Scroll so that row i is visible (keyboard, calendar, live insert). */
  scrollToIndex(e, t = "nearest") {
    const i = this.feed;
    if (!i) return;
    const { offsets: s } = this.feedModel(), o = s[e], n = s[e + 1];
    t === "start" || o < i.scrollTop ? i.scrollTop = o : n > i.scrollTop + this.viewH && (i.scrollTop = n - this.viewH);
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
    const t = Date.now() / 1e3 + 300, i = e.filter((s) => s.thumbs.length && s.thumbs_exp < t).map((s) => s.key);
    if (!(!i.length || this.refreshing)) {
      this.refreshing = !0;
      try {
        const s = await this.api.refresh(i.slice(0, 200)), o = new Map(s.events.map((n) => [n.key, n]));
        this.events = this.events.map((n) => o.get(n.key) ?? n);
      } catch (s) {
        this.diag.error("refresh_thumbs", s);
      } finally {
        this.refreshing = !1;
      }
    }
  }
  locName(e) {
    return this.sc?.locations.find((t) => t.key === e)?.name ?? e;
  }
  thumbSrc(e, t = xi) {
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
    this.filters = { ...this.filters, locations: t.includes(e) ? t.filter((i) => i !== e) : [...t, e] }, this.reload();
  }
  toggleType(e) {
    const t = this.filters.types;
    this.filters = { ...this.filters, types: t.includes(e) ? t.filter((i) => i !== e) : [...t, e] }, this.reload();
  }
  resetFilters() {
    this.filters = { locations: [], types: [] }, this.reload();
  }
  // ------------------------------------------------------------------ render
  render() {
    const e = this.t, t = Ue(this.tz), i = this.scrolled && this.topDay ? oe(this.topDay, t, this.uiLang, e) : this.config.title ?? e("title"), s = this.config.height ?? (this.isPanel ? "calc(100dvh - var(--header-height, 56px))" : "80vh");
    return d`
      <ha-card class="card ${this.split ? "split" : ""}" style="--vg-height:${s}">
        <header>
          <div class="titlebar">
            ${this.view === "trash" ? d`<button class="iconbtn" aria-label=${e("back")} @click=${this.closeTrash}>${y($.chevronLeft)}</button>
                     <h1>${e("trash.title")}</h1>` : d`<h1>${i}</h1>
                     ${this.canDelete() ? d`<button class="iconbtn" aria-label=${e("trash.open")} title=${e("trash.open")}
                       @click=${this.openTrash}>${y($.delete)}</button>` : p}`}
          </div>
          ${this.view === "feed" ? this.renderChips() : d`<div style="height:12px"></div>`}
          <div class="divider"></div>
        </header>
        ${this.renderBanner()}
        <div class="body">
          ${this.view === "trash" ? d`<vigie-trash class="feed" .api=${this.api} .sc=${this.sc} .t=${e} .lang=${this.uiLang}></vigie-trash>` : d`${this.renderFeed(t)}${this.split ? this.renderDetail() : p}`}
        </div>
        ${this.renderMenu()}
        ${this.renderConfirm()}
        ${this.toast ? d`<div class="toast" role="status">${this.toast.msg}
              ${this.toast.action ? d`<button @click=${() => {
      const o = this.toast?.action;
      this.toast = void 0, o?.run();
    }}>
                ${this.toast.action.label}</button>` : p}</div>` : p}
        ${this.pending && this.load === "ready" ? d`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? e("new_event") : e("new_events", { n: this.pending })}</button>` : p}
      </ha-card>`;
  }
  renderChips() {
    if (!this.sc) return d`<div class="chips"></div>`;
    const e = this.t, t = this.sc.locations.filter((s) => !this.config.locations || this.config.locations.includes(s.key));
    let i = this.config.types ?? re;
    return this.config.show_motion === !1 && (i = i.filter((s) => s !== "motion")), d`<div class="chips" role="toolbar" aria-label=${e("filters.label")}>
      ${t.map((s) => d`<button class="chip loc" aria-pressed=${this.filters.locations.includes(s.key)}
          @click=${() => this.toggleLocation(s.key)}>${si(s.icon, 18)}${s.name}</button>`)}
      <span class="chipsep"></span>
      ${i.map((s) => d`<button class="chip t-${s}" aria-pressed=${this.filters.types.includes(s)}
          @click=${() => this.toggleType(s)}>${y(ne[s], 18)}${e(`type.${s}`)}</button>`)}
    </div>`;
  }
  renderBanner() {
    const e = this.t;
    if (this.connLost)
      return d`<div class="banner warn" role="status">${y($.alert, 20)}${e("error.connection")}</div>`;
    const t = this.sc?.index;
    return t && t.phase === "scanning" ? d`<div class="banner" role="status"><span>${e("indexing", { p: t.progress })}</span>
        <div class="bar"><div style="width:${t.progress}%"></div></div></div>` : p;
  }
  renderFeed(e) {
    const t = this.t;
    if (this.load === "error")
      return d`<div class="feed"><div class="error-card" role="alert">${y($.alert, 24)}
        <div><div class="etitle">${t(this.loadError === "error.integration_missing" ? "error.integration_missing" : "error.load")}</div>
        ${this.loadError && this.loadError !== "error.integration_missing" ? d`<div class="esub">${t(this.loadError)}</div>` : p}
        <button class="btn" style="margin-top:14px" @click=${() => this.reload()}>${y($.refresh, 20)}${t("retry")}</button>
        </div></div></div>`;
    if (this.load !== "ready")
      return d`<div class="feed" aria-busy="true">${this.showSkeleton ? this.renderSkeleton() : p}</div>`;
    if (!this.events.length) {
      const c = this.filters.locations.length || this.filters.types.length;
      return d`<div class="feed"><div class="state"><div class="spine"></div>
        ${c ? d`<h2>${t("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${t("filters.reset")}</button>` : d`<h2>${t("empty.none.title")}</h2><p>${t("empty.none.body")}</p>`}
      </div></div>`;
    }
    const { items: i, lastOfDay: s, offsets: o } = this.feedModel(), n = Math.min(this.range.first, i.length - 1), l = Math.min(this.range.last, i.length - 1), a = n <= l ? i.slice(n, l + 1) : [];
    return d`<div class="feed" role="feed" aria-busy=${this.loadingMore} @scroll=${this.onScroll}>
      <div class="spacer" style="height:${o[i.length]}px">
        ${Mt(a, (c) => c.id, (c, m) => d`<div class="slot"
            style="transform:translateY(${o[n + m]}px)" data-key=${c.kind === "event" ? c.ev.key : p}>
          ${c.kind === "day" ? d`<div class="dayhead" role="heading" aria-level="2">${oe(c.day, e, this.uiLang, t)}</div>` : this.renderEvent(c.ev, s.has(c.ev.key))}</div>`)}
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
  renderEvent(e, t) {
    const i = this.t, s = !this.split && this.expanded === e.key, o = this.split && this.selected === e.key, l = 33 + (e.types.length - 1) * 21 + 4, a = Ne(e.types, i);
    return d`<div class="ev ${s ? "expanded" : ""} ${o ? "selected" : ""} ${e.thumbs.length ? "" : "bare"}
        ${this.menu?.key === e.key ? "menuopen" : ""}
        ${t ? "last" : ""} ${this.fresh.has(e.key) ? "fresh" : ""}"
        role="article" aria-label="${a}, ${e.time}, ${this.locName(e.location)}" data-key=${e.key}>
      <div class="spine" style="--spine-top:${l}px"></div>
      <div class="badges">${e.types.map((c) => d`<span class="badge t-${c}">${y(ne[c], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(e)}>
          <p class="etitle">${a}</p>
          <div class="esub">${e.time} • ${this.locName(e.location)}</div>
        </div>
        <div class="actions">
          ${!this.split && e.has_clip ? d`<button class="iconbtn" aria-expanded=${s} aria-label=${i(s ? "collapse" : "expand")}
                @click=${() => this.toggle(e)}>${y(s ? $.chevronUp : $.chevronDown)}</button>` : p}
          ${this.canDownload(e) || this.canDelete() ? d`<button class="iconbtn" aria-label=${i("more")} aria-haspopup="menu"
                aria-expanded=${this.menu?.key === e.key} @click=${(c) => this.openMenu(e, c)}>${y($.dots)}</button>` : p}
        </div>
      </div>
      ${s ? d`<div class="player-wrap">${this.renderPlayer(e, !1)}</div>` : p}
      ${this.renderThumbs(e)}
      ${s ? d`<div class="spine-tail"></div>` : p}
    </div>`;
  }
  renderPlayer(e, t) {
    if (!e.has_clip) return d`<div class="placeholder" style="height:120px">${this.t("no_video")}</div>`;
    const i = e.thumbs[0] ? this.thumbSrc(e.thumbs[0].src, 640) : "";
    return d`<vigie-player .ev=${e} .api=${this.api} .diag=${this.diag} .t=${this.t}
      poster=${i} ?autoplay=${t}></vigie-player>`;
  }
  async download(e) {
    try {
      const t = await this.api.sign(e, "download"), i = /iP(hone|ad|od)/.test(navigator.userAgent), s = Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1] ?? 99);
      if (i && s < 17) {
        window.open(t.url, "_blank", "noopener");
        return;
      }
      const o = document.createElement("a");
      o.href = t.url, o.download = "", o.rel = "noopener", this.renderRoot.appendChild(o), o.click(), o.remove();
    } catch (t) {
      this.diag.error("download", t), this.showToast(this.t(T(t)));
    }
  }
  showToast(e, t, i = 8e3) {
    window.clearTimeout(this.toastTimer), this.toast = { msg: e, action: t }, this.toastTimer = window.setTimeout(() => {
      this.toast = void 0;
    }, i);
  }
  renderThumbs(e) {
    return e.thumbs.length ? d`<div class="thumbs ${e.thumbs.length > 3 ? "scroll" : ""}">${e.thumbs.map((t) => d`<div class="thumb">
        <img src=${this.thumbSrc(t.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(i) => this.onThumbError(i)} /></div>`)}</div>` : p;
  }
  onThumbError(e) {
    const t = e.target;
    t.style.visibility = "hidden", this.diag.error("thumb", "image failed to load");
  }
  renderDetail() {
    return this.events.find((t) => t.key === this.selected) ? d`<div class="detail"></div>` : d`<div class="detail"><div class="placeholder">${this.t("detail.empty")}</div></div>`;
  }
};
ve.styles = [di, We];
let f = ve;
b([
  _({ attribute: !1 })
], f.prototype, "hass");
b([
  _({ attribute: !1 })
], f.prototype, "isPanel");
b([
  u()
], f.prototype, "config");
b([
  u()
], f.prototype, "sc");
b([
  u()
], f.prototype, "events");
b([
  u()
], f.prototype, "hasMore");
b([
  u()
], f.prototype, "load");
b([
  u()
], f.prototype, "loadError");
b([
  u()
], f.prototype, "showSkeleton");
b([
  u()
], f.prototype, "filters");
b([
  u()
], f.prototype, "expanded");
b([
  u()
], f.prototype, "selected");
b([
  u()
], f.prototype, "scrolled");
b([
  u()
], f.prototype, "topDay");
b([
  u()
], f.prototype, "width");
b([
  u()
], f.prototype, "fresh");
b([
  u()
], f.prototype, "pending");
b([
  u()
], f.prototype, "connLost");
b([
  u()
], f.prototype, "menu");
b([
  u()
], f.prototype, "confirm");
b([
  u()
], f.prototype, "view");
b([
  u()
], f.prototype, "range");
b([
  u()
], f.prototype, "toast");
customElements.get("vigie-card") || (customElements.define("vigie-card", f), window.customCards ??= [], window.customCards.push({
  type: "vigie-card",
  name: "Vigie",
  description: "Fil d'actualité des caméras (clips Reolink), style Netatmo",
  preview: !1,
  documentationURL: "https://github.com/OWNER/vigie"
}), console.info(`%c VIGIE %c ${bi} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit"));
export {
  f as VigieCard
};
