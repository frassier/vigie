/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const B = globalThis, te = B.ShadowRoot && (B.ShadyCSS === void 0 || B.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, ie = Symbol(), ce = /* @__PURE__ */ new WeakMap();
let Ee = class {
  constructor(e, t, s) {
    if (this._$cssResult$ = !0, s !== ie) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = e, this.t = t;
  }
  get styleSheet() {
    let e = this.o;
    const t = this.t;
    if (te && e === void 0) {
      const s = t !== void 0 && t.length === 1;
      s && (e = ce.get(t)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), s && ce.set(t, e));
    }
    return e;
  }
  toString() {
    return this.cssText;
  }
};
const je = (r) => new Ee(typeof r == "string" ? r : r + "", void 0, ie), se = (r, ...e) => {
  const t = r.length === 1 ? r[0] : e.reduce((s, i, o) => s + ((n) => {
    if (n._$cssResult$ === !0) return n.cssText;
    if (typeof n == "number") return n;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + n + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(i) + r[o + 1], r[0]);
  return new Ee(t, r, ie);
}, Be = (r, e) => {
  if (te) r.adoptedStyleSheets = e.map((t) => t instanceof CSSStyleSheet ? t : t.styleSheet);
  else for (const t of e) {
    const s = document.createElement("style"), i = B.litNonce;
    i !== void 0 && s.setAttribute("nonce", i), s.textContent = t.cssText, r.appendChild(s);
  }
}, pe = te ? (r) => r : (r) => r instanceof CSSStyleSheet ? ((e) => {
  let t = "";
  for (const s of e.cssRules) t += s.cssText;
  return je(t);
})(r) : r;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: Ze, defineProperty: qe, getOwnPropertyDescriptor: We, getOwnPropertyNames: Ke, getOwnPropertySymbols: Je, getPrototypeOf: Ye } = Object, W = globalThis, ue = W.trustedTypes, Ge = ue ? ue.emptyScript : "", Xe = W.reactiveElementPolyfillSupport, z = (r, e) => r, Z = { toAttribute(r, e) {
  switch (e) {
    case Boolean:
      r = r ? Ge : null;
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
} }, re = (r, e) => !Ze(r, e), ge = { attribute: !0, type: String, converter: Z, reflect: !1, useDefault: !1, hasChanged: re };
Symbol.metadata ??= Symbol("metadata"), W.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let T = class extends HTMLElement {
  static addInitializer(e) {
    this._$Ei(), (this.l ??= []).push(e);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(e, t = ge) {
    if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
      const s = Symbol(), i = this.getPropertyDescriptor(e, s, t);
      i !== void 0 && qe(this.prototype, e, i);
    }
  }
  static getPropertyDescriptor(e, t, s) {
    const { get: i, set: o } = We(this.prototype, e) ?? { get() {
      return this[t];
    }, set(n) {
      this[t] = n;
    } };
    return { get: i, set(n) {
      const l = i?.call(this);
      o?.call(this, n), this.requestUpdate(e, l, s);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(e) {
    return this.elementProperties.get(e) ?? ge;
  }
  static _$Ei() {
    if (this.hasOwnProperty(z("elementProperties"))) return;
    const e = Ye(this);
    e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(z("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(z("properties"))) {
      const t = this.properties, s = [...Ke(t), ...Je(t)];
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
      for (const i of s) t.unshift(pe(i));
    } else e !== void 0 && t.push(pe(e));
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
    return Be(e, this.constructor.elementStyles), e;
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
      const o = (s.converter?.toAttribute !== void 0 ? s.converter : Z).toAttribute(t, s.type);
      this._$Em = e, o == null ? this.removeAttribute(i) : this.setAttribute(i, o), this._$Em = null;
    }
  }
  _$AK(e, t) {
    const s = this.constructor, i = s._$Eh.get(e);
    if (i !== void 0 && this._$Em !== i) {
      const o = s.getPropertyOptions(i), n = typeof o.converter == "function" ? { fromAttribute: o.converter } : o.converter?.fromAttribute !== void 0 ? o.converter : Z;
      this._$Em = i;
      const l = n.fromAttribute(t, o.type);
      this[i] = l ?? this._$Ej?.get(i) ?? l, this._$Em = null;
    }
  }
  requestUpdate(e, t, s, i = !1, o) {
    if (e !== void 0) {
      const n = this.constructor;
      if (i === !1 && (o = this[e]), s ??= n.getPropertyOptions(e), !((s.hasChanged ?? re)(o, t) || s.useDefault && s.reflect && o === this._$Ej?.get(e) && !this.hasAttribute(n._$Eu(e, s)))) return;
      this.C(e, t, s);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(e, t, { useDefault: s, reflect: i, wrapped: o }, n) {
    s && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, n ?? t ?? this[e]), o !== !0 || n !== void 0) || (this._$AL.has(e) || (this.hasUpdated || s || (t = void 0), this._$AL.set(e, t)), i === !0 && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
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
        for (const [i, o] of this._$Ep) this[i] = o;
        this._$Ep = void 0;
      }
      const s = this.constructor.elementProperties;
      if (s.size > 0) for (const [i, o] of s) {
        const { wrapped: n } = o, l = this[i];
        n !== !0 || this._$AL.has(i) || l === void 0 || this.C(i, void 0, o, l);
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
T.elementStyles = [], T.shadowRootOptions = { mode: "open" }, T[z("elementProperties")] = /* @__PURE__ */ new Map(), T[z("finalized")] = /* @__PURE__ */ new Map(), Xe?.({ ReactiveElement: T }), (W.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const oe = globalThis, ve = (r) => r, q = oe.trustedTypes, fe = q ? q.createPolicy("lit-html", { createHTML: (r) => r }) : void 0, Se = "$lit$", H = `lit$${Math.random().toFixed(9).slice(2)}$`, Ve = "?" + H, Qe = `<${Ve}>`, V = document, I = () => V.createComment(""), F = (r) => r === null || typeof r != "object" && typeof r != "function", ne = Array.isArray, et = (r) => ne(r) || typeof r?.[Symbol.iterator] == "function", Y = `[ 	
\f\r]`, U = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, me = /-->/g, be = />/g, M = RegExp(`>|${Y}(?:([^\\s"'>=/]+)(${Y}*=${Y}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), ye = /'/g, xe = /"/g, Le = /^(?:script|style|textarea|title)$/i, Te = (r) => (e, ...t) => ({ _$litType$: r, strings: e, values: t }), c = Te(1), tt = Te(2), L = Symbol.for("lit-noChange"), p = Symbol.for("lit-nothing"), $e = /* @__PURE__ */ new WeakMap(), S = V.createTreeWalker(V, 129);
function Pe(r, e) {
  if (!ne(r) || !r.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return fe !== void 0 ? fe.createHTML(e) : e;
}
const it = (r, e) => {
  const t = r.length - 1, s = [];
  let i, o = e === 2 ? "<svg>" : e === 3 ? "<math>" : "", n = U;
  for (let l = 0; l < t; l++) {
    const a = r[l];
    let h, v, d = -1, u = 0;
    for (; u < a.length && (n.lastIndex = u, v = n.exec(a), v !== null); ) u = n.lastIndex, n === U ? v[1] === "!--" ? n = me : v[1] !== void 0 ? n = be : v[2] !== void 0 ? (Le.test(v[2]) && (i = RegExp("</" + v[2], "g")), n = M) : v[3] !== void 0 && (n = M) : n === M ? v[0] === ">" ? (n = i ?? U, d = -1) : v[1] === void 0 ? d = -2 : (d = n.lastIndex - v[2].length, h = v[1], n = v[3] === void 0 ? M : v[3] === '"' ? xe : ye) : n === xe || n === ye ? n = M : n === me || n === be ? n = U : (n = M, i = void 0);
    const g = n === M && r[l + 1].startsWith("/>") ? " " : "";
    o += n === U ? a + Qe : d >= 0 ? (s.push(h), a.slice(0, d) + Se + a.slice(d) + H + g) : a + H + (d === -2 ? l : g);
  }
  return [Pe(r, o + (r[t] || "<?>") + (e === 2 ? "</svg>" : e === 3 ? "</math>" : "")), s];
};
class j {
  constructor({ strings: e, _$litType$: t }, s) {
    let i;
    this.parts = [];
    let o = 0, n = 0;
    const l = e.length - 1, a = this.parts, [h, v] = it(e, t);
    if (this.el = j.createElement(h, s), S.currentNode = this.el.content, t === 2 || t === 3) {
      const d = this.el.content.firstChild;
      d.replaceWith(...d.childNodes);
    }
    for (; (i = S.nextNode()) !== null && a.length < l; ) {
      if (i.nodeType === 1) {
        if (i.hasAttributes()) for (const d of i.getAttributeNames()) if (d.endsWith(Se)) {
          const u = v[n++], g = i.getAttribute(d).split(H), y = /([.?@])?(.*)/.exec(u);
          a.push({ type: 1, index: o, name: y[2], strings: g, ctor: y[1] === "." ? rt : y[1] === "?" ? ot : y[1] === "@" ? nt : K }), i.removeAttribute(d);
        } else d.startsWith(H) && (a.push({ type: 6, index: o }), i.removeAttribute(d));
        if (Le.test(i.tagName)) {
          const d = i.textContent.split(H), u = d.length - 1;
          if (u > 0) {
            i.textContent = q ? q.emptyScript : "";
            for (let g = 0; g < u; g++) i.append(d[g], I()), S.nextNode(), a.push({ type: 2, index: ++o });
            i.append(d[u], I());
          }
        }
      } else if (i.nodeType === 8) if (i.data === Ve) a.push({ type: 2, index: o });
      else {
        let d = -1;
        for (; (d = i.data.indexOf(H, d + 1)) !== -1; ) a.push({ type: 7, index: o }), d += H.length - 1;
      }
      o++;
    }
  }
  static createElement(e, t) {
    const s = V.createElement("template");
    return s.innerHTML = e, s;
  }
}
function R(r, e, t = r, s) {
  if (e === L) return e;
  let i = s !== void 0 ? t._$Co?.[s] : t._$Cl;
  const o = F(e) ? void 0 : e._$litDirective$;
  return i?.constructor !== o && (i?._$AO?.(!1), o === void 0 ? i = void 0 : (i = new o(r), i._$AT(r, t, s)), s !== void 0 ? (t._$Co ??= [])[s] = i : t._$Cl = i), i !== void 0 && (e = R(r, i._$AS(r, e.values), i, s)), e;
}
class st {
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
    const { el: { content: t }, parts: s } = this._$AD, i = (e?.creationScope ?? V).importNode(t, !0);
    S.currentNode = i;
    let o = S.nextNode(), n = 0, l = 0, a = s[0];
    for (; a !== void 0; ) {
      if (n === a.index) {
        let h;
        a.type === 2 ? h = new O(o, o.nextSibling, this, e) : a.type === 1 ? h = new a.ctor(o, a.name, a.strings, this, e) : a.type === 6 && (h = new at(o, this, e)), this._$AV.push(h), a = s[++l];
      }
      n !== a?.index && (o = S.nextNode(), n++);
    }
    return S.currentNode = V, i;
  }
  p(e) {
    let t = 0;
    for (const s of this._$AV) s !== void 0 && (s.strings !== void 0 ? (s._$AI(e, s, t), t += s.strings.length - 2) : s._$AI(e[t])), t++;
  }
}
class O {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(e, t, s, i) {
    this.type = 2, this._$AH = p, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = s, this.options = i, this._$Cv = i?.isConnected ?? !0;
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
    e = R(this, e, t), F(e) ? e === p || e == null || e === "" ? (this._$AH !== p && this._$AR(), this._$AH = p) : e !== this._$AH && e !== L && this._(e) : e._$litType$ !== void 0 ? this.$(e) : e.nodeType !== void 0 ? this.T(e) : et(e) ? this.k(e) : this._(e);
  }
  O(e) {
    return this._$AA.parentNode.insertBefore(e, this._$AB);
  }
  T(e) {
    this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
  }
  _(e) {
    this._$AH !== p && F(this._$AH) ? this._$AA.nextSibling.data = e : this.T(V.createTextNode(e)), this._$AH = e;
  }
  $(e) {
    const { values: t, _$litType$: s } = e, i = typeof s == "number" ? this._$AC(e) : (s.el === void 0 && (s.el = j.createElement(Pe(s.h, s.h[0]), this.options)), s);
    if (this._$AH?._$AD === i) this._$AH.p(t);
    else {
      const o = new st(i, this), n = o.u(this.options);
      o.p(t), this.T(n), this._$AH = o;
    }
  }
  _$AC(e) {
    let t = $e.get(e.strings);
    return t === void 0 && $e.set(e.strings, t = new j(e)), t;
  }
  k(e) {
    ne(this._$AH) || (this._$AH = [], this._$AR());
    const t = this._$AH;
    let s, i = 0;
    for (const o of e) i === t.length ? t.push(s = new O(this.O(I()), this.O(I()), this, this.options)) : s = t[i], s._$AI(o), i++;
    i < t.length && (this._$AR(s && s._$AB.nextSibling, i), t.length = i);
  }
  _$AR(e = this._$AA.nextSibling, t) {
    for (this._$AP?.(!1, !0, t); e !== this._$AB; ) {
      const s = ve(e).nextSibling;
      ve(e).remove(), e = s;
    }
  }
  setConnected(e) {
    this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
  }
}
class K {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(e, t, s, i, o) {
    this.type = 1, this._$AH = p, this._$AN = void 0, this.element = e, this.name = t, this._$AM = i, this.options = o, s.length > 2 || s[0] !== "" || s[1] !== "" ? (this._$AH = Array(s.length - 1).fill(new String()), this.strings = s) : this._$AH = p;
  }
  _$AI(e, t = this, s, i) {
    const o = this.strings;
    let n = !1;
    if (o === void 0) e = R(this, e, t, 0), n = !F(e) || e !== this._$AH && e !== L, n && (this._$AH = e);
    else {
      const l = e;
      let a, h;
      for (e = o[0], a = 0; a < o.length - 1; a++) h = R(this, l[s + a], t, a), h === L && (h = this._$AH[a]), n ||= !F(h) || h !== this._$AH[a], h === p ? e = p : e !== p && (e += (h ?? "") + o[a + 1]), this._$AH[a] = h;
    }
    n && !i && this.j(e);
  }
  j(e) {
    e === p ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
  }
}
let rt = class extends K {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(e) {
    this.element[this.name] = e === p ? void 0 : e;
  }
};
class ot extends K {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(e) {
    this.element.toggleAttribute(this.name, !!e && e !== p);
  }
}
class nt extends K {
  constructor(e, t, s, i, o) {
    super(e, t, s, i, o), this.type = 5;
  }
  _$AI(e, t = this) {
    if ((e = R(this, e, t, 0) ?? p) === L) return;
    const s = this._$AH, i = e === p && s !== p || e.capture !== s.capture || e.once !== s.once || e.passive !== s.passive, o = e !== p && (s === p || i);
    i && this.element.removeEventListener(this.name, this, s), o && this.element.addEventListener(this.name, this, e), this._$AH = e;
  }
  handleEvent(e) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
  }
}
class at {
  constructor(e, t, s) {
    this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = s;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(e) {
    R(this, e);
  }
}
const lt = { I: O }, dt = oe.litHtmlPolyfillSupport;
dt?.(j, O), (oe.litHtmlVersions ??= []).push("3.3.3");
const ht = (r, e, t) => {
  const s = t?.renderBefore ?? e;
  let i = s._$litPart$;
  if (i === void 0) {
    const o = t?.renderBefore ?? null;
    s._$litPart$ = i = new O(e.insertBefore(I(), o), o, void 0, t ?? {});
  }
  return i._$AI(r), i;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ae = globalThis;
let P = class extends T {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const e = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= e.firstChild, e;
  }
  update(e) {
    const t = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ht(t, this.renderRoot, this.renderOptions);
  }
  connectedCallback() {
    super.connectedCallback(), this._$Do?.setConnected(!0);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._$Do?.setConnected(!1);
  }
  render() {
    return L;
  }
};
P._$litElement$ = !0, P.finalized = !0, ae.litElementHydrateSupport?.({ LitElement: P });
const ct = ae.litElementPolyfillSupport;
ct?.({ LitElement: P });
(ae.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const pt = { attribute: !0, type: String, converter: Z, reflect: !1, hasChanged: re }, ut = (r = pt, e, t) => {
  const { kind: s, metadata: i } = t;
  let o = globalThis.litPropertyMetadata.get(i);
  if (o === void 0 && globalThis.litPropertyMetadata.set(i, o = /* @__PURE__ */ new Map()), s === "setter" && ((r = Object.create(r)).wrapped = !0), o.set(t.name, r), s === "accessor") {
    const { name: n } = t;
    return { set(l) {
      const a = e.get.call(this);
      e.set.call(this, l), this.requestUpdate(n, a, r, !0, l);
    }, init(l) {
      return l !== void 0 && this.C(n, void 0, r, l), l;
    } };
  }
  if (s === "setter") {
    const { name: n } = t;
    return function(l) {
      const a = this[n];
      e.call(this, l), this.requestUpdate(n, a, r, !0, l);
    };
  }
  throw Error("Unsupported decorator location: " + s);
};
function C(r) {
  return (e, t) => typeof t == "object" ? ut(r, e, t) : ((s, i, o) => {
    const n = i.hasOwnProperty(o);
    return i.constructor.createProperty(o, s), n ? Object.getOwnPropertyDescriptor(i, o) : void 0;
  })(r, e, t);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function m(r) {
  return C({ ...r, state: !0, attribute: !1 });
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const gt = (r, e, t) => (t.configurable = !0, t.enumerable = !0, Reflect.decorate && typeof e != "object" && Object.defineProperty(r, e, t), t);
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function Re(r, e) {
  return (t, s, i) => {
    const o = (n) => n.renderRoot?.querySelector(r) ?? null;
    return gt(t, s, { get() {
      return o(this);
    } });
  };
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const vt = { CHILD: 2 }, ft = (r) => (...e) => ({ _$litDirective$: r, values: e });
let mt = class {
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
const { I: bt } = lt, we = (r) => r, _e = () => document.createComment(""), D = (r, e, t) => {
  const s = r._$AA.parentNode, i = e === void 0 ? r._$AB : e._$AA;
  if (t === void 0) {
    const o = s.insertBefore(_e(), i), n = s.insertBefore(_e(), i);
    t = new bt(o, n, r, r.options);
  } else {
    const o = t._$AB.nextSibling, n = t._$AM, l = n !== r;
    if (l) {
      let a;
      t._$AQ?.(r), t._$AM = r, t._$AP !== void 0 && (a = r._$AU) !== n._$AU && t._$AP(a);
    }
    if (o !== i || l) {
      let a = t._$AA;
      for (; a !== o; ) {
        const h = we(a).nextSibling;
        we(s).insertBefore(a, i), a = h;
      }
    }
  }
  return t;
}, E = (r, e, t = r) => (r._$AI(e, t), r), yt = {}, xt = (r, e = yt) => r._$AH = e, $t = (r) => r._$AH, G = (r) => {
  r._$AR(), r._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Ae = (r, e, t) => {
  const s = /* @__PURE__ */ new Map();
  for (let i = e; i <= t; i++) s.set(r[i], i);
  return s;
}, wt = ft(class extends mt {
  constructor(r) {
    if (super(r), r.type !== vt.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(r, e, t) {
    let s;
    t === void 0 ? t = e : e !== void 0 && (s = e);
    const i = [], o = [];
    let n = 0;
    for (const l of r) i[n] = s ? s(l, n) : n, o[n] = t(l, n), n++;
    return { values: o, keys: i };
  }
  render(r, e, t) {
    return this.dt(r, e, t).values;
  }
  update(r, [e, t, s]) {
    const i = $t(r), { values: o, keys: n } = this.dt(e, t, s);
    if (!Array.isArray(i)) return this.ut = n, o;
    const l = this.ut ??= [], a = [];
    let h, v, d = 0, u = i.length - 1, g = 0, y = o.length - 1;
    for (; d <= u && g <= y; ) if (i[d] === null) d++;
    else if (i[u] === null) u--;
    else if (l[d] === n[g]) a[g] = E(i[d], o[g]), d++, g++;
    else if (l[u] === n[y]) a[y] = E(i[u], o[y]), u--, y--;
    else if (l[d] === n[y]) a[y] = E(i[d], o[y]), D(r, a[y + 1], i[d]), d++, y--;
    else if (l[u] === n[g]) a[g] = E(i[u], o[g]), D(r, i[d], i[u]), u--, g++;
    else if (h === void 0 && (h = Ae(n, g, y), v = Ae(l, d, u)), h.has(l[d])) if (h.has(l[u])) {
      const k = v.get(n[g]), J = k !== void 0 ? i[k] : null;
      if (J === null) {
        const he = D(r, i[d]);
        E(he, o[g]), a[g] = he;
      } else a[g] = E(J, o[g]), D(r, i[d], J), i[k] = null;
      g++;
    } else G(i[u]), u--;
    else G(i[d]), d++;
    for (; g <= y; ) {
      const k = D(r, a[y + 1]);
      E(k, o[g]), a[g++] = k;
    }
    for (; d <= u; ) {
      const k = i[d++];
      k !== null && G(k);
    }
    return this.ut = n, xt(r, a), L;
  }
});
class _t {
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
      const o = i;
      throw this.diag.call({
        type: String(e.type),
        ms: Math.round(performance.now() - s),
        bytes: 0,
        ok: !1,
        code: o?.code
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
      ...X(e),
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
      { type: "vigie/days", from: e, to: t, ...X(s) }
    );
  }
  sign(e, t) {
    return this.call({ type: "vigie/sign", key: e, what: t });
  }
  async subscribe(e, t) {
    const s = this.hass();
    if (!s) throw new Error("no connection");
    return s.connection.subscribeMessage(t, { type: "vigie/subscribe", ...X(e) });
  }
}
function X(r) {
  return {
    ...r.locations.length ? { locations: r.locations } : {},
    ...r.types.length ? { types: r.types } : {}
  };
}
const Q = (r) => r.replace(/https?:\/\/\S+|\/api\/\S+|authSig=\S+/g, "[url]");
class At {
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
    this.errors.push({ at: Date.now(), where: e, msg: Q(String(t?.message ?? t)) }), this.errors.length > 20 && this.errors.shift(), this.changed();
  }
  videoEvent(e, t, s) {
    this.video.push({ at: Date.now(), key: e, ev: t, detail: s ? Q(s) : void 0 }), this.video.length > 40 && this.video.shift(), this.changed();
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
      ...Object.entries(e).map(([i, o]) => `${i}: ${typeof o == "object" ? JSON.stringify(o) : o}`),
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
    return Q(s.join(`
`));
  }
}
function kt(r, e = /* @__PURE__ */ new Date()) {
  const t = new Intl.DateTimeFormat("en-US", { timeZone: r, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(e), s = (i) => t.find((o) => o.type === i)?.value ?? "";
  return `${s("year")}-${s("month")}-${s("day")}`;
}
function Ct(r, e) {
  const t = /* @__PURE__ */ new Date(`${r}T12:00:00Z`);
  return t.setUTCDate(t.getUTCDate() + e), t.toISOString().slice(0, 10);
}
function ke(r, e, t, s) {
  if (r === e) return s("today");
  if (r === Ct(e, -1)) return s("yesterday");
  const i = /* @__PURE__ */ new Date(`${r}T12:00:00Z`), o = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  r.slice(0, 4) !== e.slice(0, 4) && (o.year = "numeric");
  const n = new Intl.DateTimeFormat(t === "fr" ? "fr-FR" : "en-GB", o).format(i);
  return n.charAt(0).toUpperCase() + n.slice(1);
}
function Ht(r, e) {
  return r.map((t) => e(`type.${t}`)).join(", ");
}
const le = {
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
}, Mt = {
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
}, Et = { fr: le, en: Mt };
function St(r) {
  const e = Et[r];
  return (t, s) => {
    let i = e[t] ?? le[t] ?? t;
    if (s) for (const [o, n] of Object.entries(s)) i = i.replace(`{${o}}`, String(n));
    return i;
  };
}
function Vt(r, e) {
  return (r && r !== "auto" ? r : e ?? "fr").toLowerCase().startsWith("en") ? "en" : "fr";
}
function Ce(r) {
  const e = r;
  return e?.translation_key && le[e.translation_key] ? e.translation_key : e?.code === "unauthorized" ? "unauthorized" : e?.code === "not_ready" ? "not_ready" : "unknown_error";
}
var Lt = "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z", Oe = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", Ue = "M6.03 12.03L8.03 15.5L5.5 18.68L2 12.62L6.03 12.03M17 18V15.29C17.88 14.9 18.5 14.03 18.5 13C18.5 12.43 18.3 11.9 17.97 11.5L19.94 10.35C20.95 9.76 21.3 8.47 20.71 7.46L19.33 5.06C18.74 4.05 17.45 3.7 16.44 4.28L8.31 9C7.36 9.53 7.03 10.75 7.58 11.71L9.08 14.31C9.63 15.26 10.86 15.59 11.81 15.04L13.69 13.96C13.94 14.55 14.41 15.03 15 15.29V18C15 19.1 15.9 20 17 20H22V18H17Z", Tt = "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z", Pt = "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z", De = "M12 10C10.9 10 10 10.9 10 12S10.9 14 12 14 14 13.1 14 12 13.1 10 12 10M16 2H8C6.9 2 6 2.9 6 4V20C6 21.1 6.9 22 8 22H16C17.1 22 18 21.1 18 20V4C18 2.9 17.1 2 16 2M16 20H8V4H16V20Z", Rt = "M14 15C14 16.11 13.11 17 12 17S10 16.11 10 15 10.9 13 12 13 14 13.9 14 15M18 4V20C18 21.1 17.11 22 16 22H8C6.9 22 6 21.11 6 20V4C6 2.9 6.9 2 8 2H16C17.11 2 18 2.9 18 4M10.5 7C10.5 7.83 11.17 8.5 12 8.5S13.5 7.83 13.5 7 12.83 5.5 12 5.5 10.5 6.17 10.5 7M16 10H8V20H16V10Z", Ot = "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z", Ut = "M5,20H19V18H5M19,9H15V3H9V9H5L12,16L19,9Z", Dt = "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z", zt = "M14,14H19V16H16V19H14V14M5,14H10V19H8V16H5V14M8,5H10V10H5V8H8V5M19,8V10H14V5H16V8H19Z", Nt = "M9 6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3 13H5V17H3V13M7 13H9V17H7V13M11 13H13V17H11V13M15 13H17V17H15V13M19 13H21V17H19V13Z", It = "M19 16H22L12 7L2 16H5L12 9.69L19 16M7 8.81V7H4V11.5L7 8.81Z", ze = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Ne = "M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z", Ie = "M8.35,3C9.53,2.83 10.78,4.12 11.14,5.9C11.5,7.67 10.85,9.25 9.67,9.43C8.5,9.61 7.24,8.32 6.87,6.54C6.5,4.77 7.17,3.19 8.35,3M15.5,3C16.69,3.19 17.35,4.77 17,6.54C16.62,8.32 15.37,9.61 14.19,9.43C13,9.25 12.35,7.67 12.72,5.9C13.08,4.12 14.33,2.83 15.5,3M3,7.6C4.14,7.11 5.69,8 6.5,9.55C7.26,11.13 7,12.79 5.87,13.28C4.74,13.77 3.2,12.89 2.41,11.32C1.62,9.75 1.9,8.08 3,7.6M21,7.6C22.1,8.08 22.38,9.75 21.59,11.32C20.8,12.89 19.26,13.77 18.13,13.28C17,12.79 16.74,11.13 17.5,9.55C18.31,8 19.86,7.11 21,7.6M19.33,18.38C19.37,19.32 18.65,20.36 17.79,20.75C16,21.57 13.88,19.87 11.89,19.87C9.9,19.87 7.76,21.64 6,20.75C5,20.26 4.31,18.96 4.44,17.88C4.62,16.39 6.41,15.59 7.47,14.5C8.88,13.09 9.88,10.44 11.89,10.44C13.89,10.44 14.95,13.05 16.3,14.5C17.41,15.72 19.26,16.75 19.33,18.38Z", Ft = "M8,5.14V19.14L19,12.14L8,5.14Z", jt = "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z", Bt = "M12 22H6A2 2 0 0 1 8 20V8H2V5H16V8H10V20A2 2 0 0 1 12 22M22 2V22H20V15H15V22H13V14A2 2 0 0 1 15 12H20V2Z", Zt = "M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z", qt = "M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z", Fe = "M14.12,10H19V8.2H15.38L13.38,4.87C13.08,4.37 12.54,4.03 11.92,4.03C11.74,4.03 11.58,4.06 11.42,4.11L6,5.8V11H7.8V7.33L9.91,6.67L6,22H7.8L10.67,13.89L13,17V22H14.8V15.59L12.31,11.05L13.04,8.18M14,3.8C15,3.8 15.8,3 15.8,2C15.8,1 15,0.2 14,0.2C13,0.2 12.2,1 12.2,2C12.2,3 13,3.8 14,3.8Z";
const Wt = {
  "mdi:walk": Fe,
  "mdi:car": Oe,
  "mdi:paw": Ie,
  "mdi:package-variant-closed": Ne,
  "mdi:doorbell": De,
  "mdi:motion-sensor": ze,
  "mdi:gate": Nt,
  "mdi:home-roof": It,
  "mdi:table-chair": Bt,
  "mdi:doorbell-video": Rt,
  "mdi:cctv": Ue
}, x = {
  chevronDown: Tt,
  chevronUp: Pt,
  dots: Ot,
  play: Ft,
  volumeOff: qt,
  volumeOn: Zt,
  fullscreen: Dt,
  fullscreenExit: zt,
  download: Ut,
  alert: Lt,
  refresh: jt
}, He = {
  person: Fe,
  car: Oe,
  cat: Ie,
  package: Ne,
  visitor: De,
  motion: ze
};
function $(r, e = 24) {
  return tt`<svg class="i" viewBox="0 0 24 24" width=${e} height=${e} aria-hidden="true"><path d=${r}></path></svg>`;
}
function Kt(r, e = 24) {
  return $(Wt[r ?? ""] ?? Ue, e);
}
var Jt = Object.defineProperty, _ = (r, e, t, s) => {
  for (var i = void 0, o = r.length - 1, n; o >= 0; o--)
    (n = r[o]) && (i = n(e, t, i) || i);
  return i && Jt(e, t, i), i;
};
const Yt = 8e3, Gt = 120;
let Me;
function Xt(r) {
  return Me ??= (async () => {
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
  })(), Me;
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
    if (A.active && A.active !== this && A.active.unload(), A.active = this, this.log("play"), this.ev.codec === "hevc" && !await Xt(this.diag)) {
      this.phase = "unsupported", this.log("unsupported", this.diag.hevc ?? "");
      return;
    }
    try {
      (!this.url || this.exp - Date.now() / 1e3 < Gt) && await this.sign();
    } catch (t) {
      this.fail("player.error", t);
      return;
    }
    const e = this.video;
    e.getAttribute("src") !== this.url && (e.src = this.url, this.phase = "loading", this.startLoadTimer()), e.muted = this.muted;
    try {
      await e.play();
    } catch (t) {
      const s = t;
      s?.name === "NotAllowedError" && !e.muted ? (this.muted = !0, e.muted = !0, await e.play().catch((i) => this.fail("player.error", i))) : s?.name !== "AbortError" && this.log("play-rejected", s?.name);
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
    }, Yt);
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
        try {
          await this.sign(), e.src = this.url, this.startLoadTimer(), await e.play().catch(() => {
          });
          return;
        } catch (s) {
          this.fail("player.error", s);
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
    const e = this.t, t = this.ev.square ? "1 / 1" : "16 / 9", s = this.phase === "loading", i = this.phase === "idle" || this.phase === "paused" || this.phase === "ended", o = this.phase === "error" || this.phase === "unsupported";
    return c`<div class="box ${this.pseudoFs ? "pfs" : ""}" style="aspect-ratio:${t}" tabindex="0"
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
      ${s ? c`<div class="spin" role="progressbar" aria-label="…"></div>` : p}
      ${i && !o ? c`<button class="play" aria-label=${e("player.play")} @click=${() => void this.play()}>${$(x.play)}</button>` : p}
      ${o ? c`<div class="msg" role="alert">${$(x.alert, 28)}
            <div>${e(this.phase === "unsupported" ? "player.unsupported" : this.errKey)}</div>
            <div class="row">
              ${this.phase === "error" ? c`<button @click=${() => {
      this.retried = !1, this.phase = "idle", this.url = void 0, this.play();
    }}>
                ${$(x.refresh)}${e("retry")}</button>` : p}
              <button @click=${this.download}>${$(x.download)}${e("download")}</button>
            </div></div>` : c`
          <button class="ctl mute" aria-label=${e(this.muted ? "player.unmute" : "player.mute")} aria-pressed=${!this.muted}
            @click=${this.toggleMute}>${$(this.muted ? x.volumeOff : x.volumeOn)}</button>
          <button class="ctl fs" aria-label=${e("player.fullscreen")} @click=${() => void this.fullscreen()}>
            ${$(this.pseudoFs ? x.fullscreenExit : x.fullscreen)}</button>
          ${this.phase !== "idle" ? c`<div class="bar" @click=${this.onBarClick}><div style="width:${(this.progress * 100).toFixed(2)}%"></div></div>` : p}`}
    </div>`;
  }
}, A.styles = se`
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
_([
  C({ attribute: !1 })
], w.prototype, "ev");
_([
  C({ attribute: !1 })
], w.prototype, "api");
_([
  C({ attribute: !1 })
], w.prototype, "diag");
_([
  C({ attribute: !1 })
], w.prototype, "t");
_([
  C()
], w.prototype, "poster");
_([
  C({ type: Boolean })
], w.prototype, "autoplay");
_([
  m()
], w.prototype, "phase");
_([
  m()
], w.prototype, "muted");
_([
  m()
], w.prototype, "progress");
_([
  m()
], w.prototype, "errKey");
_([
  m()
], w.prototype, "pseudoFs");
_([
  Re("video")
], w.prototype, "video");
_([
  Re(".box")
], w.prototype, "box");
let Qt = w;
customElements.get("vigie-player") || customElements.define("vigie-player", Qt);
const ei = se`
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
`, ti = se`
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
`, ii = 72, si = 162, ri = 66, oi = 400;
function ni(r) {
  const e = new Float64Array(r.length + 1);
  for (let t = 0; t < r.length; t++) e[t + 1] = e[t] + r[t];
  return e;
}
function N(r, e) {
  const t = r.length - 1;
  if (t <= 0) return 0;
  let s = 0, i = t - 1;
  for (; s < i; ) {
    const o = s + i + 1 >> 1;
    r[o] <= e ? s = o : i = o - 1;
  }
  return s;
}
function ai(r, e, t, s = oi) {
  return r.length - 1 <= 0 ? { first: 0, last: -1 } : {
    first: N(r, Math.max(0, e - s)),
    last: N(r, e + t + s)
  };
}
const ee = ["person", "car", "cat", "package", "visitor", "motion"];
var li = Object.defineProperty, b = (r, e, t, s) => {
  for (var i = void 0, o = r.length - 1, n; o >= 0; o--)
    (n = r[o]) && (i = n(e, t, i) || i);
  return i && li(e, t, i), i;
};
const di = "0.1.0", hi = 720, ci = 150, pi = 320, de = class de extends P {
  // ------------------------------------------------------------------ lifecycle
  constructor() {
    super(), this.isPanel = !1, this.config = { type: "custom:vigie-card" }, this.events = [], this.hasMore = !1, this.load = "init", this.showSkeleton = !1, this.filters = { locations: [], types: [] }, this.scrolled = !1, this.width = 0, this.fresh = /* @__PURE__ */ new Set(), this.pending = 0, this.connLost = !1, this.diag = new At(), this.api = new _t(() => this.hass, this.diag), this.cursor = null, this.loadingMore = !1, this.started = !1, this.gen = 0, this.expandedH = 0, this.measuredVersion = 0, this.range = { first: 0, last: 12 }, this.viewH = 800, this.rafPending = !1, this.onScroll = () => {
      this.rafPending || (this.rafPending = !0, requestAnimationFrame(() => {
        this.rafPending = !1, this.updateRange();
      }));
    }, this.refreshing = !1, this.addEventListener("vg-download", (e) => void this.download(e.detail.key));
  }
  // bumps on every reload: late responses of older loads are dropped
  // ------------------------------------------------------------------ Lovelace API
  setConfig(e) {
    if (!e || typeof e != "object") throw new Error("Invalid configuration");
    for (const i of e.types ?? []) if (!ee.includes(i)) throw new Error(`Unknown type: ${i}`);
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
        { name: "types", selector: { select: { multiple: !0, options: ee.map((e) => ({ value: e, label: e })) } } },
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
    return Vt(this.config.language, this.hass?.locale?.language ?? this.hass?.language);
  }
  get t() {
    return St(this.uiLang);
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
    }, ci);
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
      this.loadError = i?.code === "unknown_command" ? "error.integration_missing" : Ce(s), this.load = "error", this.diag.error("load", s);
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
    return e === "split" || e === "auto" && this.width >= hi;
  }
  rowHeight(e) {
    return e.kind === "day" ? ii : !this.split && e.ev.key === this.expanded ? this.expandedH || 560 : e.ev.thumbs.length ? si : ri;
  }
  /** Day headers + events + exact offsets; rebuilt only when inputs change (O(n)). */
  feedModel() {
    const e = this.memo;
    if (e && e.events === this.events && e.expanded === this.expanded && e.measured === this.measuredVersion && e.split === this.split) return e;
    const t = [], s = /* @__PURE__ */ new Set();
    let i = "", o;
    for (const a of this.events)
      a.day !== i && (o && s.add(o.key), i = a.day, t.push({ kind: "day", id: `d-${i}`, day: i })), t.push({ kind: "event", id: `e-${a.key}`, ev: a }), o = a;
    o && s.add(o.key);
    const n = ni(t.map((a) => this.rowHeight(a))), l = /* @__PURE__ */ new Map();
    return t.forEach((a, h) => {
      a.kind === "event" && l.set(a.ev.key, h);
    }), this.memo = {
      events: this.events,
      expanded: this.expanded,
      measured: this.measuredVersion,
      split: this.split,
      items: t,
      lastOfDay: s,
      offsets: n,
      index: l
    }, this.memo;
  }
  /** One scrollTop read per frame, before any DOM write of the frame: no layout thrash. */
  updateRange() {
    const e = this.feed;
    if (!e) return;
    const t = e.scrollTop, { items: s, offsets: i } = this.feedModel(), o = ai(i, t, this.viewH);
    (o.first !== this.range.first || o.last !== this.range.last) && (this.range = o);
    const n = t > 4;
    n !== this.scrolled && (this.scrolled = n), !n && this.pending && this.showPending();
    const l = s[N(i, t + 1)];
    if (l) {
      const d = l.kind === "day" ? l.day : l.ev.day;
      d !== this.topDay && (this.topDay = d);
    }
    o.last >= s.length - 8 && this.loadMore();
    const a = N(i, t), h = N(i, t + this.viewH), v = [];
    for (let d = a; d <= h; d++) {
      const u = s[d];
      u?.kind === "event" && v.push(u.ev);
    }
    this.refreshThumbs(v);
  }
  /** Scroll so that row i is visible (keyboard, calendar, live insert). */
  scrollToIndex(e, t = "nearest") {
    const s = this.feed;
    if (!s) return;
    const { offsets: i } = this.feedModel(), o = i[e], n = i[e + 1];
    t === "start" || o < s.scrollTop ? s.scrollTop = o : n > s.scrollTop + this.viewH && (s.scrollTop = n - this.viewH);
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
        const i = await this.api.refresh(s.slice(0, 200)), o = new Map(i.events.map((n) => [n.key, n]));
        this.events = this.events.map((n) => o.get(n.key) ?? n);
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
  thumbSrc(e, t = pi) {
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
    const e = this.t, t = kt(this.tz), s = this.scrolled && this.topDay ? ke(this.topDay, t, this.uiLang, e) : this.config.title ?? e("title"), i = this.config.height ?? (this.isPanel ? "calc(100dvh - var(--header-height, 56px))" : "80vh");
    return c`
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
          ${this.split ? this.renderDetail() : p}
        </div>
        ${this.toast ? c`<div class="toast" role="status">${this.toast.msg}
              ${this.toast.action ? c`<button @click=${() => {
      const o = this.toast?.action;
      this.toast = void 0, o?.run();
    }}>
                ${this.toast.action.label}</button>` : p}</div>` : p}
        ${this.pending && this.load === "ready" ? c`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? e("new_event") : e("new_events", { n: this.pending })}</button>` : p}
      </ha-card>`;
  }
  renderChips() {
    if (!this.sc) return c`<div class="chips"></div>`;
    const e = this.t, t = this.sc.locations.filter((i) => !this.config.locations || this.config.locations.includes(i.key));
    let s = this.config.types ?? ee;
    return this.config.show_motion === !1 && (s = s.filter((i) => i !== "motion")), c`<div class="chips" role="toolbar" aria-label=${e("filters.label")}>
      ${t.map((i) => c`<button class="chip loc" aria-pressed=${this.filters.locations.includes(i.key)}
          @click=${() => this.toggleLocation(i.key)}>${Kt(i.icon, 18)}${i.name}</button>`)}
      <span class="chipsep"></span>
      ${s.map((i) => c`<button class="chip t-${i}" aria-pressed=${this.filters.types.includes(i)}
          @click=${() => this.toggleType(i)}>${$(He[i], 18)}${e(`type.${i}`)}</button>`)}
    </div>`;
  }
  renderBanner() {
    const e = this.t;
    if (this.connLost)
      return c`<div class="banner warn" role="status">${$(x.alert, 20)}${e("error.connection")}</div>`;
    const t = this.sc?.index;
    return t && t.phase === "scanning" ? c`<div class="banner" role="status"><span>${e("indexing", { p: t.progress })}</span>
        <div class="bar"><div style="width:${t.progress}%"></div></div></div>` : p;
  }
  renderFeed(e) {
    const t = this.t;
    if (this.load === "error")
      return c`<div class="feed"><div class="error-card" role="alert">${$(x.alert, 24)}
        <div><div class="etitle">${t(this.loadError === "error.integration_missing" ? "error.integration_missing" : "error.load")}</div>
        ${this.loadError && this.loadError !== "error.integration_missing" ? c`<div class="esub">${t(this.loadError)}</div>` : p}
        <button class="btn" style="margin-top:14px" @click=${() => this.reload()}>${$(x.refresh, 20)}${t("retry")}</button>
        </div></div></div>`;
    if (this.load !== "ready")
      return c`<div class="feed" aria-busy="true">${this.showSkeleton ? this.renderSkeleton() : p}</div>`;
    if (!this.events.length) {
      const h = this.filters.locations.length || this.filters.types.length;
      return c`<div class="feed"><div class="state"><div class="spine"></div>
        ${h ? c`<h2>${t("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${t("filters.reset")}</button>` : c`<h2>${t("empty.none.title")}</h2><p>${t("empty.none.body")}</p>`}
      </div></div>`;
    }
    const { items: s, lastOfDay: i, offsets: o } = this.feedModel(), n = Math.min(this.range.first, s.length - 1), l = Math.min(this.range.last, s.length - 1), a = n <= l ? s.slice(n, l + 1) : [];
    return c`<div class="feed" role="feed" aria-busy=${this.loadingMore} @scroll=${this.onScroll}>
      <div class="spacer" style="height:${o[s.length]}px">
        ${wt(a, (h) => h.id, (h, v) => c`<div class="slot"
            style="transform:translateY(${o[n + v]}px)" data-key=${h.kind === "event" ? h.ev.key : p}>
          ${h.kind === "day" ? c`<div class="dayhead" role="heading" aria-level="2">${ke(h.day, e, this.uiLang, t)}</div>` : this.renderEvent(h.ev, i.has(h.ev.key))}</div>`)}
      </div>
    </div>`;
  }
  renderSkeleton() {
    return c`${[0, 1, 2, 3].map(() => c`<div class="ev skeleton shimmer" aria-hidden="true">
      <div class="badges"><span class="badge"></span></div>
      <div class="head"><div class="titles"><div class="bone" style="width:120px"></div>
        <div class="bone" style="width:160px;margin-top:10px"></div></div></div>
      <div class="thumbs"><div class="thumb"></div></div></div>`)}`;
  }
  renderEvent(e, t) {
    const s = this.t, i = !this.split && this.expanded === e.key, o = this.split && this.selected === e.key, l = 33 + (e.types.length - 1) * 21 + 4, a = Ht(e.types, s);
    return c`<div class="ev ${i ? "expanded" : ""} ${o ? "selected" : ""} ${e.thumbs.length ? "" : "bare"}
        ${t ? "last" : ""} ${this.fresh.has(e.key) ? "fresh" : ""}"
        role="article" aria-label="${a}, ${e.time}, ${this.locName(e.location)}" data-key=${e.key}>
      <div class="spine" style="--spine-top:${l}px"></div>
      <div class="badges">${e.types.map((h) => c`<span class="badge t-${h}">${$(He[h], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(e)}>
          <p class="etitle">${a}</p>
          <div class="esub">${e.time} • ${this.locName(e.location)}</div>
        </div>
        <div class="actions">
          ${!this.split && e.has_clip ? c`<button class="iconbtn" aria-expanded=${i} aria-label=${s(i ? "collapse" : "expand")}
                @click=${() => this.toggle(e)}>${$(i ? x.chevronUp : x.chevronDown)}</button>` : p}
          <button class="iconbtn" aria-label=${s("more")} aria-haspopup="menu">${$(x.dots)}</button>
        </div>
      </div>
      ${i ? c`<div class="player-wrap">${this.renderPlayer(e, !1)}</div>` : p}
      ${this.renderThumbs(e)}
      ${i ? c`<div class="spine-tail"></div>` : p}
    </div>`;
  }
  renderPlayer(e, t) {
    if (!e.has_clip) return c`<div class="placeholder" style="height:120px">${this.t("no_video")}</div>`;
    const s = e.thumbs[0] ? this.thumbSrc(e.thumbs[0].src, 640) : "";
    return c`<vigie-player .ev=${e} .api=${this.api} .diag=${this.diag} .t=${this.t}
      poster=${s} ?autoplay=${t}></vigie-player>`;
  }
  async download(e) {
    try {
      const t = await this.api.sign(e, "download"), s = /iP(hone|ad|od)/.test(navigator.userAgent), i = Number(/OS (\d+)_/.exec(navigator.userAgent)?.[1] ?? 99);
      if (s && i < 17) {
        window.open(t.url, "_blank", "noopener");
        return;
      }
      const o = document.createElement("a");
      o.href = t.url, o.download = "", o.rel = "noopener", this.renderRoot.appendChild(o), o.click(), o.remove();
    } catch (t) {
      this.diag.error("download", t), this.showToast(this.t(Ce(t)));
    }
  }
  showToast(e, t, s = 8e3) {
    window.clearTimeout(this.toastTimer), this.toast = { msg: e, action: t }, this.toastTimer = window.setTimeout(() => {
      this.toast = void 0;
    }, s);
  }
  renderThumbs(e) {
    return e.thumbs.length ? c`<div class="thumbs ${e.thumbs.length > 3 ? "scroll" : ""}">${e.thumbs.map((t) => c`<div class="thumb">
        <img src=${this.thumbSrc(t.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(s) => this.onThumbError(s)} /></div>`)}</div>` : p;
  }
  onThumbError(e) {
    const t = e.target;
    t.style.visibility = "hidden", this.diag.error("thumb", "image failed to load");
  }
  renderDetail() {
    return this.events.find((t) => t.key === this.selected) ? c`<div class="detail"></div>` : c`<div class="detail"><div class="placeholder">${this.t("detail.empty")}</div></div>`;
  }
};
de.styles = [ei, ti];
let f = de;
b([
  C({ attribute: !1 })
], f.prototype, "hass");
b([
  C({ attribute: !1 })
], f.prototype, "isPanel");
b([
  m()
], f.prototype, "config");
b([
  m()
], f.prototype, "sc");
b([
  m()
], f.prototype, "events");
b([
  m()
], f.prototype, "hasMore");
b([
  m()
], f.prototype, "load");
b([
  m()
], f.prototype, "loadError");
b([
  m()
], f.prototype, "showSkeleton");
b([
  m()
], f.prototype, "filters");
b([
  m()
], f.prototype, "expanded");
b([
  m()
], f.prototype, "selected");
b([
  m()
], f.prototype, "scrolled");
b([
  m()
], f.prototype, "topDay");
b([
  m()
], f.prototype, "width");
b([
  m()
], f.prototype, "fresh");
b([
  m()
], f.prototype, "pending");
b([
  m()
], f.prototype, "connLost");
b([
  m()
], f.prototype, "range");
b([
  m()
], f.prototype, "toast");
customElements.get("vigie-card") || (customElements.define("vigie-card", f), window.customCards ??= [], window.customCards.push({
  type: "vigie-card",
  name: "Vigie",
  description: "Fil d'actualité des caméras (clips Reolink), style Netatmo",
  preview: !1,
  documentationURL: "https://github.com/OWNER/vigie"
}), console.info(`%c VIGIE %c ${di} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit"));
export {
  f as VigieCard
};
