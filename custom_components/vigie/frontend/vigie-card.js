/**
 * @license
 * Copyright 2019 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const F = globalThis, rt = F.ShadowRoot && (F.ShadyCSS === void 0 || F.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, nt = Symbol(), gt = /* @__PURE__ */ new WeakMap();
let Tt = class {
  constructor(t, e, i) {
    if (this._$cssResult$ = !0, i !== nt) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
    this.cssText = t, this.t = e;
  }
  get styleSheet() {
    let t = this.o;
    const e = this.t;
    if (rt && t === void 0) {
      const i = e !== void 0 && e.length === 1;
      i && (t = gt.get(e)), t === void 0 && ((this.o = t = new CSSStyleSheet()).replaceSync(this.cssText), i && gt.set(e, t));
    }
    return t;
  }
  toString() {
    return this.cssText;
  }
};
const Qt = (r) => new Tt(typeof r == "string" ? r : r + "", void 0, nt), Ht = (r, ...t) => {
  const e = r.length === 1 ? r[0] : t.reduce((i, s, n) => i + ((o) => {
    if (o._$cssResult$ === !0) return o.cssText;
    if (typeof o == "number") return o;
    throw Error("Value passed to 'css' function must be a 'css' function result: " + o + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
  })(s) + r[n + 1], r[0]);
  return new Tt(e, r, nt);
}, te = (r, t) => {
  if (rt) r.adoptedStyleSheets = t.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
  else for (const e of t) {
    const i = document.createElement("style"), s = F.litNonce;
    s !== void 0 && i.setAttribute("nonce", s), i.textContent = e.cssText, r.appendChild(i);
  }
}, _t = rt ? (r) => r : (r) => r instanceof CSSStyleSheet ? ((t) => {
  let e = "";
  for (const i of t.cssRules) e += i.cssText;
  return Qt(e);
})(r) : r;
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { is: ee, defineProperty: ie, getOwnPropertyDescriptor: se, getOwnPropertyNames: re, getOwnPropertySymbols: ne, getPrototypeOf: oe } = Object, J = globalThis, ft = J.trustedTypes, ae = ft ? ft.emptyScript : "", le = J.reactiveElementPolyfillSupport, H = (r, t) => r, W = { toAttribute(r, t) {
  switch (t) {
    case Boolean:
      r = r ? ae : null;
      break;
    case Object:
    case Array:
      r = r == null ? r : JSON.stringify(r);
  }
  return r;
}, fromAttribute(r, t) {
  let e = r;
  switch (t) {
    case Boolean:
      e = r !== null;
      break;
    case Number:
      e = r === null ? null : Number(r);
      break;
    case Object:
    case Array:
      try {
        e = JSON.parse(r);
      } catch {
        e = null;
      }
  }
  return e;
} }, ot = (r, t) => !ee(r, t), mt = { attribute: !0, type: String, converter: W, reflect: !1, useDefault: !1, hasChanged: ot };
Symbol.metadata ??= Symbol("metadata"), J.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
let k = class extends HTMLElement {
  static addInitializer(t) {
    this._$Ei(), (this.l ??= []).push(t);
  }
  static get observedAttributes() {
    return this.finalize(), this._$Eh && [...this._$Eh.keys()];
  }
  static createProperty(t, e = mt) {
    if (e.state && (e.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(t) && ((e = Object.create(e)).wrapped = !0), this.elementProperties.set(t, e), !e.noAccessor) {
      const i = Symbol(), s = this.getPropertyDescriptor(t, i, e);
      s !== void 0 && ie(this.prototype, t, s);
    }
  }
  static getPropertyDescriptor(t, e, i) {
    const { get: s, set: n } = se(this.prototype, t) ?? { get() {
      return this[e];
    }, set(o) {
      this[e] = o;
    } };
    return { get: s, set(o) {
      const l = s?.call(this);
      n?.call(this, o), this.requestUpdate(t, l, i);
    }, configurable: !0, enumerable: !0 };
  }
  static getPropertyOptions(t) {
    return this.elementProperties.get(t) ?? mt;
  }
  static _$Ei() {
    if (this.hasOwnProperty(H("elementProperties"))) return;
    const t = oe(this);
    t.finalize(), t.l !== void 0 && (this.l = [...t.l]), this.elementProperties = new Map(t.elementProperties);
  }
  static finalize() {
    if (this.hasOwnProperty(H("finalized"))) return;
    if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(H("properties"))) {
      const e = this.properties, i = [...re(e), ...ne(e)];
      for (const s of i) this.createProperty(s, e[s]);
    }
    const t = this[Symbol.metadata];
    if (t !== null) {
      const e = litPropertyMetadata.get(t);
      if (e !== void 0) for (const [i, s] of e) this.elementProperties.set(i, s);
    }
    this._$Eh = /* @__PURE__ */ new Map();
    for (const [e, i] of this.elementProperties) {
      const s = this._$Eu(e, i);
      s !== void 0 && this._$Eh.set(s, e);
    }
    this.elementStyles = this.finalizeStyles(this.styles);
  }
  static finalizeStyles(t) {
    const e = [];
    if (Array.isArray(t)) {
      const i = new Set(t.flat(1 / 0).reverse());
      for (const s of i) e.unshift(_t(s));
    } else t !== void 0 && e.push(_t(t));
    return e;
  }
  static _$Eu(t, e) {
    const i = e.attribute;
    return i === !1 ? void 0 : typeof i == "string" ? i : typeof t == "string" ? t.toLowerCase() : void 0;
  }
  constructor() {
    super(), this._$Ep = void 0, this.isUpdatePending = !1, this.hasUpdated = !1, this._$Em = null, this._$Ev();
  }
  _$Ev() {
    this._$ES = new Promise((t) => this.enableUpdating = t), this._$AL = /* @__PURE__ */ new Map(), this._$E_(), this.requestUpdate(), this.constructor.l?.forEach((t) => t(this));
  }
  addController(t) {
    (this._$EO ??= /* @__PURE__ */ new Set()).add(t), this.renderRoot !== void 0 && this.isConnected && t.hostConnected?.();
  }
  removeController(t) {
    this._$EO?.delete(t);
  }
  _$E_() {
    const t = /* @__PURE__ */ new Map(), e = this.constructor.elementProperties;
    for (const i of e.keys()) this.hasOwnProperty(i) && (t.set(i, this[i]), delete this[i]);
    t.size > 0 && (this._$Ep = t);
  }
  createRenderRoot() {
    const t = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
    return te(t, this.constructor.elementStyles), t;
  }
  connectedCallback() {
    this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((t) => t.hostConnected?.());
  }
  enableUpdating(t) {
  }
  disconnectedCallback() {
    this._$EO?.forEach((t) => t.hostDisconnected?.());
  }
  attributeChangedCallback(t, e, i) {
    this._$AK(t, i);
  }
  _$ET(t, e) {
    const i = this.constructor.elementProperties.get(t), s = this.constructor._$Eu(t, i);
    if (s !== void 0 && i.reflect === !0) {
      const n = (i.converter?.toAttribute !== void 0 ? i.converter : W).toAttribute(e, i.type);
      this._$Em = t, n == null ? this.removeAttribute(s) : this.setAttribute(s, n), this._$Em = null;
    }
  }
  _$AK(t, e) {
    const i = this.constructor, s = i._$Eh.get(t);
    if (s !== void 0 && this._$Em !== s) {
      const n = i.getPropertyOptions(s), o = typeof n.converter == "function" ? { fromAttribute: n.converter } : n.converter?.fromAttribute !== void 0 ? n.converter : W;
      this._$Em = s;
      const l = o.fromAttribute(e, n.type);
      this[s] = l ?? this._$Ej?.get(s) ?? l, this._$Em = null;
    }
  }
  requestUpdate(t, e, i, s = !1, n) {
    if (t !== void 0) {
      const o = this.constructor;
      if (s === !1 && (n = this[t]), i ??= o.getPropertyOptions(t), !((i.hasChanged ?? ot)(n, e) || i.useDefault && i.reflect && n === this._$Ej?.get(t) && !this.hasAttribute(o._$Eu(t, i)))) return;
      this.C(t, e, i);
    }
    this.isUpdatePending === !1 && (this._$ES = this._$EP());
  }
  C(t, e, { useDefault: i, reflect: s, wrapped: n }, o) {
    i && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(t) && (this._$Ej.set(t, o ?? e ?? this[t]), n !== !0 || o !== void 0) || (this._$AL.has(t) || (this.hasUpdated || i || (e = void 0), this._$AL.set(t, e)), s === !0 && this._$Em !== t && (this._$Eq ??= /* @__PURE__ */ new Set()).add(t));
  }
  async _$EP() {
    this.isUpdatePending = !0;
    try {
      await this._$ES;
    } catch (e) {
      Promise.reject(e);
    }
    const t = this.scheduleUpdate();
    return t != null && await t, !this.isUpdatePending;
  }
  scheduleUpdate() {
    return this.performUpdate();
  }
  performUpdate() {
    if (!this.isUpdatePending) return;
    if (!this.hasUpdated) {
      if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
        for (const [s, n] of this._$Ep) this[s] = n;
        this._$Ep = void 0;
      }
      const i = this.constructor.elementProperties;
      if (i.size > 0) for (const [s, n] of i) {
        const { wrapped: o } = n, l = this[s];
        o !== !0 || this._$AL.has(s) || l === void 0 || this.C(s, void 0, n, l);
      }
    }
    let t = !1;
    const e = this._$AL;
    try {
      t = this.shouldUpdate(e), t ? (this.willUpdate(e), this._$EO?.forEach((i) => i.hostUpdate?.()), this.update(e)) : this._$EM();
    } catch (i) {
      throw t = !1, this._$EM(), i;
    }
    t && this._$AE(e);
  }
  willUpdate(t) {
  }
  _$AE(t) {
    this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(t)), this.updated(t);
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
  shouldUpdate(t) {
    return !0;
  }
  update(t) {
    this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
  }
  updated(t) {
  }
  firstUpdated(t) {
  }
};
k.elementStyles = [], k.shadowRootOptions = { mode: "open" }, k[H("elementProperties")] = /* @__PURE__ */ new Map(), k[H("finalized")] = /* @__PURE__ */ new Map(), le?.({ ReactiveElement: k }), (J.reactiveElementVersions ??= []).push("2.1.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const at = globalThis, vt = (r) => r, Z = at.trustedTypes, yt = Z ? Z.createPolicy("lit-html", { createHTML: (r) => r }) : void 0, Dt = "$lit$", $ = `lit$${Math.random().toFixed(9).slice(2)}$`, Rt = "?" + $, he = `<${Rt}>`, z = document, O = () => z.createComment(""), N = (r) => r === null || typeof r != "object" && typeof r != "function", lt = Array.isArray, ce = (r) => lt(r) || typeof r?.[Symbol.iterator] == "function", Q = `[ 	
\f\r]`, I = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, bt = /-->/g, wt = />/g, C = RegExp(`>|${Q}(?:([^\\s"'>=/]+)(${Q}*=${Q}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`, "g"), xt = /'/g, $t = /"/g, Ot = /^(?:script|style|textarea|title)$/i, Nt = (r) => (t, ...e) => ({ _$litType$: r, strings: t, values: e }), g = Nt(1), de = Nt(2), S = Symbol.for("lit-noChange"), _ = Symbol.for("lit-nothing"), St = /* @__PURE__ */ new WeakMap(), M = z.createTreeWalker(z, 129);
function Ut(r, t) {
  if (!lt(r) || !r.hasOwnProperty("raw")) throw Error("invalid template strings array");
  return yt !== void 0 ? yt.createHTML(t) : t;
}
const ue = (r, t) => {
  const e = r.length - 1, i = [];
  let s, n = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = I;
  for (let l = 0; l < e; l++) {
    const a = r[l];
    let h, d, c = -1, p = 0;
    for (; p < a.length && (o.lastIndex = p, d = o.exec(a), d !== null); ) p = o.lastIndex, o === I ? d[1] === "!--" ? o = bt : d[1] !== void 0 ? o = wt : d[2] !== void 0 ? (Ot.test(d[2]) && (s = RegExp("</" + d[2], "g")), o = C) : d[3] !== void 0 && (o = C) : o === C ? d[0] === ">" ? (o = s ?? I, c = -1) : d[1] === void 0 ? c = -2 : (c = o.lastIndex - d[2].length, h = d[1], o = d[3] === void 0 ? C : d[3] === '"' ? $t : xt) : o === $t || o === xt ? o = C : o === bt || o === wt ? o = I : (o = C, s = void 0);
    const u = o === C && r[l + 1].startsWith("/>") ? " " : "";
    n += o === I ? a + he : c >= 0 ? (i.push(h), a.slice(0, c) + Dt + a.slice(c) + $ + u) : a + $ + (c === -2 ? l : u);
  }
  return [Ut(r, n + (r[e] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), i];
};
class U {
  constructor({ strings: t, _$litType$: e }, i) {
    let s;
    this.parts = [];
    let n = 0, o = 0;
    const l = t.length - 1, a = this.parts, [h, d] = ue(t, e);
    if (this.el = U.createElement(h, i), M.currentNode = this.el.content, e === 2 || e === 3) {
      const c = this.el.content.firstChild;
      c.replaceWith(...c.childNodes);
    }
    for (; (s = M.nextNode()) !== null && a.length < l; ) {
      if (s.nodeType === 1) {
        if (s.hasAttributes()) for (const c of s.getAttributeNames()) if (c.endsWith(Dt)) {
          const p = d[o++], u = s.getAttribute(c).split($), m = /([.?@])?(.*)/.exec(p);
          a.push({ type: 1, index: n, name: m[2], strings: u, ctor: m[1] === "." ? ge : m[1] === "?" ? _e : m[1] === "@" ? fe : K }), s.removeAttribute(c);
        } else c.startsWith($) && (a.push({ type: 6, index: n }), s.removeAttribute(c));
        if (Ot.test(s.tagName)) {
          const c = s.textContent.split($), p = c.length - 1;
          if (p > 0) {
            s.textContent = Z ? Z.emptyScript : "";
            for (let u = 0; u < p; u++) s.append(c[u], O()), M.nextNode(), a.push({ type: 2, index: ++n });
            s.append(c[p], O());
          }
        }
      } else if (s.nodeType === 8) if (s.data === Rt) a.push({ type: 2, index: n });
      else {
        let c = -1;
        for (; (c = s.data.indexOf($, c + 1)) !== -1; ) a.push({ type: 7, index: n }), c += $.length - 1;
      }
      n++;
    }
  }
  static createElement(t, e) {
    const i = z.createElement("template");
    return i.innerHTML = t, i;
  }
}
function L(r, t, e = r, i) {
  if (t === S) return t;
  let s = i !== void 0 ? e._$Co?.[i] : e._$Cl;
  const n = N(t) ? void 0 : t._$litDirective$;
  return s?.constructor !== n && (s?._$AO?.(!1), n === void 0 ? s = void 0 : (s = new n(r), s._$AT(r, e, i)), i !== void 0 ? (e._$Co ??= [])[i] = s : e._$Cl = s), s !== void 0 && (t = L(r, s._$AS(r, t.values), s, i)), t;
}
class pe {
  constructor(t, e) {
    this._$AV = [], this._$AN = void 0, this._$AD = t, this._$AM = e;
  }
  get parentNode() {
    return this._$AM.parentNode;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  u(t) {
    const { el: { content: e }, parts: i } = this._$AD, s = (t?.creationScope ?? z).importNode(e, !0);
    M.currentNode = s;
    let n = M.nextNode(), o = 0, l = 0, a = i[0];
    for (; a !== void 0; ) {
      if (o === a.index) {
        let h;
        a.type === 2 ? h = new P(n, n.nextSibling, this, t) : a.type === 1 ? h = new a.ctor(n, a.name, a.strings, this, t) : a.type === 6 && (h = new me(n, this, t)), this._$AV.push(h), a = i[++l];
      }
      o !== a?.index && (n = M.nextNode(), o++);
    }
    return M.currentNode = z, s;
  }
  p(t) {
    let e = 0;
    for (const i of this._$AV) i !== void 0 && (i.strings !== void 0 ? (i._$AI(t, i, e), e += i.strings.length - 2) : i._$AI(t[e])), e++;
  }
}
class P {
  get _$AU() {
    return this._$AM?._$AU ?? this._$Cv;
  }
  constructor(t, e, i, s) {
    this.type = 2, this._$AH = _, this._$AN = void 0, this._$AA = t, this._$AB = e, this._$AM = i, this.options = s, this._$Cv = s?.isConnected ?? !0;
  }
  get parentNode() {
    let t = this._$AA.parentNode;
    const e = this._$AM;
    return e !== void 0 && t?.nodeType === 11 && (t = e.parentNode), t;
  }
  get startNode() {
    return this._$AA;
  }
  get endNode() {
    return this._$AB;
  }
  _$AI(t, e = this) {
    t = L(this, t, e), N(t) ? t === _ || t == null || t === "" ? (this._$AH !== _ && this._$AR(), this._$AH = _) : t !== this._$AH && t !== S && this._(t) : t._$litType$ !== void 0 ? this.$(t) : t.nodeType !== void 0 ? this.T(t) : ce(t) ? this.k(t) : this._(t);
  }
  O(t) {
    return this._$AA.parentNode.insertBefore(t, this._$AB);
  }
  T(t) {
    this._$AH !== t && (this._$AR(), this._$AH = this.O(t));
  }
  _(t) {
    this._$AH !== _ && N(this._$AH) ? this._$AA.nextSibling.data = t : this.T(z.createTextNode(t)), this._$AH = t;
  }
  $(t) {
    const { values: e, _$litType$: i } = t, s = typeof i == "number" ? this._$AC(t) : (i.el === void 0 && (i.el = U.createElement(Ut(i.h, i.h[0]), this.options)), i);
    if (this._$AH?._$AD === s) this._$AH.p(e);
    else {
      const n = new pe(s, this), o = n.u(this.options);
      n.p(e), this.T(o), this._$AH = n;
    }
  }
  _$AC(t) {
    let e = St.get(t.strings);
    return e === void 0 && St.set(t.strings, e = new U(t)), e;
  }
  k(t) {
    lt(this._$AH) || (this._$AH = [], this._$AR());
    const e = this._$AH;
    let i, s = 0;
    for (const n of t) s === e.length ? e.push(i = new P(this.O(O()), this.O(O()), this, this.options)) : i = e[s], i._$AI(n), s++;
    s < e.length && (this._$AR(i && i._$AB.nextSibling, s), e.length = s);
  }
  _$AR(t = this._$AA.nextSibling, e) {
    for (this._$AP?.(!1, !0, e); t !== this._$AB; ) {
      const i = vt(t).nextSibling;
      vt(t).remove(), t = i;
    }
  }
  setConnected(t) {
    this._$AM === void 0 && (this._$Cv = t, this._$AP?.(t));
  }
}
class K {
  get tagName() {
    return this.element.tagName;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  constructor(t, e, i, s, n) {
    this.type = 1, this._$AH = _, this._$AN = void 0, this.element = t, this.name = e, this._$AM = s, this.options = n, i.length > 2 || i[0] !== "" || i[1] !== "" ? (this._$AH = Array(i.length - 1).fill(new String()), this.strings = i) : this._$AH = _;
  }
  _$AI(t, e = this, i, s) {
    const n = this.strings;
    let o = !1;
    if (n === void 0) t = L(this, t, e, 0), o = !N(t) || t !== this._$AH && t !== S, o && (this._$AH = t);
    else {
      const l = t;
      let a, h;
      for (t = n[0], a = 0; a < n.length - 1; a++) h = L(this, l[i + a], e, a), h === S && (h = this._$AH[a]), o ||= !N(h) || h !== this._$AH[a], h === _ ? t = _ : t !== _ && (t += (h ?? "") + n[a + 1]), this._$AH[a] = h;
    }
    o && !s && this.j(t);
  }
  j(t) {
    t === _ ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, t ?? "");
  }
}
let ge = class extends K {
  constructor() {
    super(...arguments), this.type = 3;
  }
  j(t) {
    this.element[this.name] = t === _ ? void 0 : t;
  }
};
class _e extends K {
  constructor() {
    super(...arguments), this.type = 4;
  }
  j(t) {
    this.element.toggleAttribute(this.name, !!t && t !== _);
  }
}
class fe extends K {
  constructor(t, e, i, s, n) {
    super(t, e, i, s, n), this.type = 5;
  }
  _$AI(t, e = this) {
    if ((t = L(this, t, e, 0) ?? _) === S) return;
    const i = this._$AH, s = t === _ && i !== _ || t.capture !== i.capture || t.once !== i.once || t.passive !== i.passive, n = t !== _ && (i === _ || s);
    s && this.element.removeEventListener(this.name, this, i), n && this.element.addEventListener(this.name, this, t), this._$AH = t;
  }
  handleEvent(t) {
    typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, t) : this._$AH.handleEvent(t);
  }
}
class me {
  constructor(t, e, i) {
    this.element = t, this.type = 6, this._$AN = void 0, this._$AM = e, this.options = i;
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AI(t) {
    L(this, t);
  }
}
const ve = { I: P }, ye = at.litHtmlPolyfillSupport;
ye?.(U, P), (at.litHtmlVersions ??= []).push("3.3.3");
const be = (r, t, e) => {
  const i = e?.renderBefore ?? t;
  let s = i._$litPart$;
  if (s === void 0) {
    const n = e?.renderBefore ?? null;
    i._$litPart$ = s = new P(t.insertBefore(O(), n), n, void 0, e ?? {});
  }
  return s._$AI(r), s;
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ht = globalThis;
let D = class extends k {
  constructor() {
    super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
  }
  createRenderRoot() {
    const t = super.createRenderRoot();
    return this.renderOptions.renderBefore ??= t.firstChild, t;
  }
  update(t) {
    const e = this.render();
    this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(t), this._$Do = be(e, this.renderRoot, this.renderOptions);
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
D._$litElement$ = !0, D.finalized = !0, ht.litElementHydrateSupport?.({ LitElement: D });
const we = ht.litElementPolyfillSupport;
we?.({ LitElement: D });
(ht.litElementVersions ??= []).push("4.2.2");
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const ct = { CHILD: 2 }, Bt = (r) => (...t) => ({ _$litDirective$: r, values: t });
let jt = class {
  constructor(t) {
  }
  get _$AU() {
    return this._$AM._$AU;
  }
  _$AT(t, e, i) {
    this._$Ct = t, this._$AM = e, this._$Ci = i;
  }
  _$AS(t, e) {
    return this.update(t, e);
  }
  update(t, e) {
    return this.render(...e);
  }
};
/**
 * @license
 * Copyright 2020 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const { I: xe } = ve, Ct = (r) => r, $e = (r) => r.strings === void 0, At = () => document.createComment(""), T = (r, t, e) => {
  const i = r._$AA.parentNode, s = t === void 0 ? r._$AB : t._$AA;
  if (e === void 0) {
    const n = i.insertBefore(At(), s), o = i.insertBefore(At(), s);
    e = new xe(n, o, r, r.options);
  } else {
    const n = e._$AB.nextSibling, o = e._$AM, l = o !== r;
    if (l) {
      let a;
      e._$AQ?.(r), e._$AM = r, e._$AP !== void 0 && (a = r._$AU) !== o._$AU && e._$AP(a);
    }
    if (n !== s || l) {
      let a = e._$AA;
      for (; a !== n; ) {
        const h = Ct(a).nextSibling;
        Ct(i).insertBefore(a, s), a = h;
      }
    }
  }
  return e;
}, A = (r, t, e = r) => (r._$AI(t, e), r), Se = {}, Ce = (r, t = Se) => r._$AH = t, Ae = (r) => r._$AH, tt = (r) => {
  r._$AR(), r._$AA.remove();
};
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const R = (r, t) => {
  const e = r._$AN;
  if (e === void 0) return !1;
  for (const i of e) i._$AO?.(t, !1), R(i, t);
  return !0;
}, q = (r) => {
  let t, e;
  do {
    if ((t = r._$AM) === void 0) break;
    e = t._$AN, e.delete(r), r = t;
  } while (e?.size === 0);
}, Ft = (r) => {
  for (let t; t = r._$AM; r = t) {
    let e = t._$AN;
    if (e === void 0) t._$AN = e = /* @__PURE__ */ new Set();
    else if (e.has(r)) break;
    e.add(r), Ee(t);
  }
};
function Me(r) {
  this._$AN !== void 0 ? (q(this), this._$AM = r, Ft(this)) : this._$AM = r;
}
function ze(r, t = !1, e = 0) {
  const i = this._$AH, s = this._$AN;
  if (s !== void 0 && s.size !== 0) if (t) if (Array.isArray(i)) for (let n = e; n < i.length; n++) R(i[n], !1), q(i[n]);
  else i != null && (R(i, !1), q(i));
  else R(this, r);
}
const Ee = (r) => {
  r.type == ct.CHILD && (r._$AP ??= ze, r._$AQ ??= Me);
};
class ke extends jt {
  constructor() {
    super(...arguments), this._$AN = void 0;
  }
  _$AT(t, e, i) {
    super._$AT(t, e, i), Ft(this), this.isConnected = t._$AU;
  }
  _$AO(t, e = !0) {
    t !== this.isConnected && (this.isConnected = t, t ? this.reconnected?.() : this.disconnected?.()), e && (R(this, t), q(this));
  }
  setValue(t) {
    if ($e(this._$Ct)) this._$Ct._$AI(t, this);
    else {
      const e = [...this._$Ct._$AH];
      e[this._$Ci] = t, this._$Ct._$AI(e, this, 0);
    }
  }
  disconnected() {
  }
  reconnected() {
  }
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Mt = (r, t, e) => {
  const i = /* @__PURE__ */ new Map();
  for (let s = t; s <= e; s++) i.set(r[s], s);
  return i;
}, Le = Bt(class extends jt {
  constructor(r) {
    if (super(r), r.type !== ct.CHILD) throw Error("repeat() can only be used in text expressions");
  }
  dt(r, t, e) {
    let i;
    e === void 0 ? e = t : t !== void 0 && (i = t);
    const s = [], n = [];
    let o = 0;
    for (const l of r) s[o] = i ? i(l, o) : o, n[o] = e(l, o), o++;
    return { values: n, keys: s };
  }
  render(r, t, e) {
    return this.dt(r, t, e).values;
  }
  update(r, [t, e, i]) {
    const s = Ae(r), { values: n, keys: o } = this.dt(t, e, i);
    if (!Array.isArray(s)) return this.ut = o, n;
    const l = this.ut ??= [], a = [];
    let h, d, c = 0, p = s.length - 1, u = 0, m = n.length - 1;
    for (; c <= p && u <= m; ) if (s[c] === null) c++;
    else if (s[p] === null) p--;
    else if (l[c] === o[u]) a[u] = A(s[c], n[u]), c++, u++;
    else if (l[p] === o[m]) a[m] = A(s[p], n[m]), p--, m--;
    else if (l[c] === o[m]) a[m] = A(s[c], n[m]), T(r, a[m + 1], s[c]), c++, m--;
    else if (l[p] === o[u]) a[u] = A(s[p], n[u]), T(r, s[c], s[p]), p--, u++;
    else if (h === void 0 && (h = Mt(o, u, m), d = Mt(l, c, p)), h.has(l[c])) if (h.has(l[p])) {
      const b = d.get(o[u]), V = b !== void 0 ? s[b] : null;
      if (V === null) {
        const w = T(r, s[c]);
        A(w, n[u]), a[u] = w;
      } else a[u] = A(V, n[u]), T(r, s[c], V), s[b] = null;
      u++;
    } else tt(s[p]), p--;
    else tt(s[c]), c++;
    for (; u <= m; ) {
      const b = T(r, a[m + 1]);
      A(b, n[u]), a[u++] = b;
    }
    for (; c <= p; ) {
      const b = s[c++];
      b !== null && tt(b);
    }
    return this.ut = o, Ce(r, a), S;
  }
});
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class Y extends Event {
  constructor(t) {
    super(Y.eventName, { bubbles: !1 }), this.first = t.first, this.last = t.last;
  }
}
Y.eventName = "rangeChanged";
class G extends Event {
  constructor(t) {
    super(G.eventName, { bubbles: !1 }), this.first = t.first, this.last = t.last;
  }
}
G.eventName = "visibilityChanged";
class X extends Event {
  constructor() {
    super(X.eventName, { bubbles: !1 });
  }
}
X.eventName = "unpinned";
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class Pe {
  constructor(t) {
    this._element = null;
    const e = t ?? window;
    this._node = e, t && (this._element = t);
  }
  get element() {
    return this._element || document.scrollingElement || document.documentElement;
  }
  get scrollTop() {
    return this.element.scrollTop || window.scrollY;
  }
  get scrollLeft() {
    return this.element.scrollLeft || window.scrollX;
  }
  get scrollHeight() {
    return this.element.scrollHeight;
  }
  get scrollWidth() {
    return this.element.scrollWidth;
  }
  get viewportHeight() {
    return this._element ? this._element.getBoundingClientRect().height : window.innerHeight;
  }
  get viewportWidth() {
    return this._element ? this._element.getBoundingClientRect().width : window.innerWidth;
  }
  get maxScrollTop() {
    return this.scrollHeight - this.viewportHeight;
  }
  get maxScrollLeft() {
    return this.scrollWidth - this.viewportWidth;
  }
}
class Ve extends Pe {
  constructor(t, e) {
    super(e), this._clients = /* @__PURE__ */ new Set(), this._retarget = null, this._end = null, this.__destination = null, this.correctingScrollError = !1, this._checkForArrival = this._checkForArrival.bind(this), this._updateManagedScrollTo = this._updateManagedScrollTo.bind(this), this.scrollTo = this.scrollTo.bind(this), this.scrollBy = this.scrollBy.bind(this);
    const i = this._node;
    this._originalScrollTo = i.scrollTo, this._originalScrollBy = i.scrollBy, this._originalScroll = i.scroll, this._attach(t);
  }
  get _destination() {
    return this.__destination;
  }
  get scrolling() {
    return this._destination !== null;
  }
  scrollTo(t, e) {
    const i = typeof t == "number" && typeof e == "number" ? { left: t, top: e } : t;
    this._scrollTo(i);
  }
  scrollBy(t, e) {
    const i = typeof t == "number" && typeof e == "number" ? { left: t, top: e } : t;
    i.top !== void 0 && (i.top += this.scrollTop), i.left !== void 0 && (i.left += this.scrollLeft), this._scrollTo(i);
  }
  _nativeScrollTo(t) {
    this._originalScrollTo.bind(this._element || window)(t);
  }
  _scrollTo(t, e = null, i = null) {
    this._end !== null && this._end(), t.behavior === "smooth" ? (this._setDestination(t), this._retarget = e, this._end = i) : this._resetScrollState(), this._nativeScrollTo(t);
  }
  _setDestination(t) {
    let { top: e, left: i } = t;
    return e = e === void 0 ? void 0 : Math.max(0, Math.min(e, this.maxScrollTop)), i = i === void 0 ? void 0 : Math.max(0, Math.min(i, this.maxScrollLeft)), this._destination !== null && i === this._destination.left && e === this._destination.top ? !1 : (this.__destination = { top: e, left: i, behavior: "smooth" }, !0);
  }
  _resetScrollState() {
    this.__destination = null, this._retarget = null, this._end = null;
  }
  _updateManagedScrollTo(t) {
    this._destination && this._setDestination(t) && this._nativeScrollTo(this._destination);
  }
  managedScrollTo(t, e, i) {
    return this._scrollTo(t, e, i), this._updateManagedScrollTo;
  }
  correctScrollError(t) {
    this.correctingScrollError = !0, requestAnimationFrame(() => requestAnimationFrame(() => this.correctingScrollError = !1)), this._nativeScrollTo(t), this._retarget && this._setDestination(this._retarget()), this._destination && this._nativeScrollTo(this._destination);
  }
  _checkForArrival() {
    if (this._destination !== null) {
      const { scrollTop: t, scrollLeft: e } = this;
      let { top: i, left: s } = this._destination;
      i = Math.min(i || 0, this.maxScrollTop), s = Math.min(s || 0, this.maxScrollLeft);
      const n = Math.abs(i - t), o = Math.abs(s - e);
      n < 1 && o < 1 && (this._end && this._end(), this._resetScrollState());
    }
  }
  detach(t) {
    return this._clients.delete(t), this._clients.size === 0 && (this._node.scrollTo = this._originalScrollTo, this._node.scrollBy = this._originalScrollBy, this._node.scroll = this._originalScroll, this._node.removeEventListener("scroll", this._checkForArrival)), null;
  }
  _attach(t) {
    this._clients.add(t), this._clients.size === 1 && (this._node.scrollTo = this.scrollTo, this._node.scrollBy = this.scrollBy, this._node.scroll = this.scrollTo, this._node.addEventListener("scroll", this._checkForArrival));
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
let zt = typeof window < "u" ? window.ResizeObserver : void 0;
const Ie = Symbol("virtualizerRef"), B = "virtualizer-sizer";
let Et;
class Te {
  constructor(t) {
    if (this._benchmarkStart = null, this._layout = null, this._clippingAncestors = [], this._scrollSize = null, this._scrollError = null, this._childrenPos = null, this._childMeasurements = null, this._toBeMeasured = /* @__PURE__ */ new Map(), this._rangeChanged = !0, this._itemsChanged = !0, this._visibilityChanged = !0, this._scrollerController = null, this._isScroller = !1, this._sizer = null, this._hostElementRO = null, this._childrenRO = null, this._mutationObserver = null, this._scrollEventListeners = [], this._scrollEventListenerOptions = {
      passive: !0
    }, this._loadListener = this._childLoaded.bind(this), this._scrollIntoViewTarget = null, this._updateScrollIntoViewCoordinates = null, this._items = [], this._first = -1, this._last = -1, this._firstVisible = -1, this._lastVisible = -1, this._scheduled = /* @__PURE__ */ new WeakSet(), this._measureCallback = null, this._measureChildOverride = null, this._layoutCompletePromise = null, this._layoutCompleteResolver = null, this._layoutCompleteRejecter = null, this._pendingLayoutComplete = null, this._layoutInitialized = null, this._connected = !1, !t)
      throw new Error("Virtualizer constructor requires a configuration object");
    if (t.hostElement)
      this._init(t);
    else
      throw new Error('Virtualizer configuration requires the "hostElement" property');
  }
  set items(t) {
    Array.isArray(t) && t !== this._items && (this._itemsChanged = !0, this._items = t, this._schedule(this._updateLayout));
  }
  _init(t) {
    this._isScroller = !!t.scroller, this._initHostElement(t);
    const e = t.layout || {};
    this._layoutInitialized = this._initLayout(e);
  }
  _initObservers() {
    this._mutationObserver = new MutationObserver(this._finishDOMUpdate.bind(this)), this._hostElementRO = new zt(() => this._hostElementSizeChanged()), this._childrenRO = new zt(this._childrenSizeChanged.bind(this));
  }
  _initHostElement(t) {
    const e = this._hostElement = t.hostElement;
    this._applyVirtualizerStyles(), e[Ie] = this;
  }
  connected() {
    this._initObservers();
    const t = this._isScroller;
    this._clippingAncestors = Re(this._hostElement, t), this._scrollerController = new Ve(this, this._clippingAncestors[0]), this._schedule(this._updateLayout), this._observeAndListen(), this._connected = !0;
  }
  _observeAndListen() {
    this._mutationObserver.observe(this._hostElement, { childList: !0 }), this._hostElementRO.observe(this._hostElement), this._scrollEventListeners.push(window), window.addEventListener("scroll", this, this._scrollEventListenerOptions), this._clippingAncestors.forEach((t) => {
      t.addEventListener("scroll", this, this._scrollEventListenerOptions), this._scrollEventListeners.push(t), this._hostElementRO.observe(t);
    }), this._hostElementRO.observe(this._scrollerController.element), this._children.forEach((t) => this._childrenRO.observe(t)), this._scrollEventListeners.forEach((t) => t.addEventListener("scroll", this, this._scrollEventListenerOptions));
  }
  disconnected() {
    this._scrollEventListeners.forEach((t) => t.removeEventListener("scroll", this, this._scrollEventListenerOptions)), this._scrollEventListeners = [], this._clippingAncestors = [], this._scrollerController?.detach(this), this._scrollerController = null, this._mutationObserver?.disconnect(), this._mutationObserver = null, this._hostElementRO?.disconnect(), this._hostElementRO = null, this._childrenRO?.disconnect(), this._childrenRO = null, this._rejectLayoutCompletePromise("disconnected"), this._connected = !1;
  }
  _applyVirtualizerStyles() {
    const e = this._hostElement.style;
    e.display = e.display || "block", e.position = e.position || "relative", e.contain = e.contain || "size layout", this._isScroller && (e.overflow = e.overflow || "auto", e.minHeight = e.minHeight || "150px");
  }
  _getSizer() {
    const t = this._hostElement;
    if (!this._sizer) {
      let e = t.querySelector(`[${B}]`);
      e || (e = document.createElement("div"), e.setAttribute(B, ""), t.appendChild(e)), Object.assign(e.style, {
        position: "absolute",
        margin: "-2px 0 0 0",
        padding: 0,
        visibility: "hidden",
        fontSize: "2px"
      }), e.textContent = "&nbsp;", e.setAttribute(B, ""), this._sizer = e;
    }
    return this._sizer;
  }
  async updateLayoutConfig(t) {
    await this._layoutInitialized;
    const e = t.type || // The new config is compatible with the current layout,
    // so we update the config and return true to indicate
    // a successful update
    Et;
    if (typeof e == "function" && this._layout instanceof e) {
      const i = { ...t };
      return delete i.type, this._layout.config = i, !0;
    }
    return !1;
  }
  async _initLayout(t) {
    let e, i;
    if (typeof t.type == "function") {
      i = t.type;
      const s = { ...t };
      delete s.type, e = s;
    } else
      e = t;
    i === void 0 && (Et = i = (await Promise.resolve().then(() => Ci)).FlowLayout), this._layout = new i((s) => this._handleLayoutMessage(s), e), this._layout.measureChildren && typeof this._layout.updateItemSizes == "function" && (typeof this._layout.measureChildren == "function" && (this._measureChildOverride = this._layout.measureChildren), this._measureCallback = this._layout.updateItemSizes.bind(this._layout)), this._layout.listenForChildLoadEvents && this._hostElement.addEventListener("load", this._loadListener, !0), this._schedule(this._updateLayout);
  }
  // TODO (graynorton): Rework benchmarking so that it has no API and
  // instead is always on except in production builds
  startBenchmarking() {
    this._benchmarkStart === null && (this._benchmarkStart = window.performance.now());
  }
  stopBenchmarking() {
    if (this._benchmarkStart !== null) {
      const t = window.performance.now(), e = t - this._benchmarkStart, s = performance.getEntriesByName("uv-virtualizing", "measure").filter((n) => n.startTime >= this._benchmarkStart && n.startTime < t).reduce((n, o) => n + o.duration, 0);
      return this._benchmarkStart = null, { timeElapsed: e, virtualizationTime: s };
    }
    return null;
  }
  _measureChildren() {
    const t = {}, e = this._children, i = this._measureChildOverride || this._measureChild;
    for (let s = 0; s < e.length; s++) {
      const n = e[s], o = this._first + s;
      (this._itemsChanged || this._toBeMeasured.has(n)) && (t[o] = i.call(this, n, this._items[o]));
    }
    this._childMeasurements = t, this._schedule(this._updateLayout), this._toBeMeasured.clear();
  }
  /**
   * Returns the width, height, and margins of the given child.
   */
  _measureChild(t) {
    const { width: e, height: i } = t.getBoundingClientRect();
    return Object.assign({ width: e, height: i }, He(t));
  }
  async _schedule(t) {
    this._scheduled.has(t) || (this._scheduled.add(t), await Promise.resolve(), this._scheduled.delete(t), t.call(this));
  }
  async _updateDOM(t) {
    this._scrollSize = t.scrollSize, this._adjustRange(t.range), this._childrenPos = t.childPositions, this._scrollError = t.scrollError || null;
    const { _rangeChanged: e, _itemsChanged: i } = this;
    this._visibilityChanged && (this._notifyVisibility(), this._visibilityChanged = !1), (e || i) && (this._notifyRange(), this._rangeChanged = !1), this._finishDOMUpdate();
  }
  _finishDOMUpdate() {
    this._connected && (this._children.forEach((t) => this._childrenRO.observe(t)), this._checkScrollIntoViewTarget(this._childrenPos), this._positionChildren(this._childrenPos), this._sizeHostElement(this._scrollSize), this._correctScrollError(), this._benchmarkStart && "mark" in window.performance && window.performance.mark("uv-end"));
  }
  _updateLayout() {
    this._layout && this._connected && (this._layout.items = this._items, this._updateView(), this._childMeasurements !== null && (this._measureCallback && this._measureCallback(this._childMeasurements), this._childMeasurements = null), this._layout.reflowIfNeeded(), this._benchmarkStart && "mark" in window.performance && window.performance.mark("uv-end"));
  }
  _handleScrollEvent() {
    if (this._benchmarkStart && "mark" in window.performance) {
      try {
        window.performance.measure("uv-virtualizing", "uv-start", "uv-end");
      } catch (t) {
        console.warn("Error measuring performance data: ", t);
      }
      window.performance.mark("uv-start");
    }
    this._scrollerController.correctingScrollError === !1 && this._layout?.unpin(), this._schedule(this._updateLayout);
  }
  handleEvent(t) {
    switch (t.type) {
      case "scroll":
        (t.currentTarget === window || this._clippingAncestors.includes(t.currentTarget)) && this._handleScrollEvent();
        break;
      default:
        console.warn("event not handled", t);
    }
  }
  _handleLayoutMessage(t) {
    t.type === "stateChanged" ? this._updateDOM(t) : t.type === "visibilityChanged" ? (this._firstVisible = t.firstVisible, this._lastVisible = t.lastVisible, this._notifyVisibility()) : t.type === "unpinned" && this._hostElement.dispatchEvent(new X());
  }
  get _children() {
    const t = [];
    let e = this._hostElement.firstElementChild;
    for (; e; )
      e.hasAttribute(B) || t.push(e), e = e.nextElementSibling;
    return t;
  }
  _updateView() {
    const t = this._hostElement, e = this._scrollerController?.element, i = this._layout;
    if (t && e && i) {
      let s, n, o, l;
      const a = t.getBoundingClientRect();
      s = 0, n = 0, o = window.innerHeight, l = window.innerWidth;
      const h = this._clippingAncestors.map((w) => w.getBoundingClientRect());
      h.unshift(a);
      for (const w of h)
        s = Math.max(s, w.top), n = Math.max(n, w.left), o = Math.min(o, w.bottom), l = Math.min(l, w.right);
      const d = e.getBoundingClientRect(), c = {
        left: a.left - d.left,
        top: a.top - d.top
      }, p = {
        width: e.scrollWidth,
        height: e.scrollHeight
      }, u = s - a.top + t.scrollTop, m = n - a.left + t.scrollLeft, b = Math.max(0, o - s), V = Math.max(0, l - n);
      i.viewportSize = { width: V, height: b }, i.viewportScroll = { top: u, left: m }, i.totalScrollSize = p, i.offsetWithinScroller = c;
    }
  }
  /**
   * Styles the host element so that its size reflects the
   * total size of all items.
   */
  _sizeHostElement(t) {
    const i = t && t.width !== null ? Math.min(82e5, t.width) : 0, s = t && t.height !== null ? Math.min(82e5, t.height) : 0;
    if (this._isScroller)
      this._getSizer().style.transform = `translate(${i}px, ${s}px)`;
    else {
      const n = this._hostElement.style;
      n.minWidth = i ? `${i}px` : "100%", n.minHeight = s ? `${s}px` : "100%";
    }
  }
  /**
   * Sets the top and left transform style of the children from the values in
   * pos.
   */
  _positionChildren(t) {
    t && t.forEach(({ top: e, left: i, width: s, height: n, xOffset: o, yOffset: l }, a) => {
      const h = this._children[a - this._first];
      h && (h.style.position = "absolute", h.style.boxSizing = "border-box", h.style.transform = `translate(${i}px, ${e}px)`, s !== void 0 && (h.style.width = s + "px"), n !== void 0 && (h.style.height = n + "px"), h.style.left = o === void 0 ? null : o + "px", h.style.top = l === void 0 ? null : l + "px");
    });
  }
  async _adjustRange(t) {
    const { _first: e, _last: i, _firstVisible: s, _lastVisible: n } = this;
    this._first = t.first, this._last = t.last, this._firstVisible = t.firstVisible, this._lastVisible = t.lastVisible, this._rangeChanged = this._rangeChanged || this._first !== e || this._last !== i, this._visibilityChanged = this._visibilityChanged || this._firstVisible !== s || this._lastVisible !== n;
  }
  _correctScrollError() {
    if (this._scrollError) {
      const { scrollTop: t, scrollLeft: e } = this._scrollerController, { top: i, left: s } = this._scrollError;
      this._scrollError = null, this._scrollerController.correctScrollError({
        top: t - i,
        left: e - s
      });
    }
  }
  element(t) {
    return t === 1 / 0 && (t = this._items.length - 1), this._items?.[t] === void 0 ? void 0 : {
      scrollIntoView: (e = {}) => this._scrollElementIntoView({ ...e, index: t })
    };
  }
  _scrollElementIntoView(t) {
    if (t.index >= this._first && t.index <= this._last)
      this._children[t.index - this._first].scrollIntoView(t);
    else if (t.index = Math.min(t.index, this._items.length - 1), t.behavior === "smooth") {
      const e = this._layout.getScrollIntoViewCoordinates(t), { behavior: i } = t;
      this._updateScrollIntoViewCoordinates = this._scrollerController.managedScrollTo(Object.assign(e, { behavior: i }), () => this._layout.getScrollIntoViewCoordinates(t), () => this._scrollIntoViewTarget = null), this._scrollIntoViewTarget = t;
    } else
      this._layout.pin = t;
  }
  /**
   * If we are smoothly scrolling to an element and the target element
   * is in the DOM, we update our target coordinates as needed
   */
  _checkScrollIntoViewTarget(t) {
    const { index: e } = this._scrollIntoViewTarget || {};
    e && t?.has(e) && this._updateScrollIntoViewCoordinates(this._layout.getScrollIntoViewCoordinates(this._scrollIntoViewTarget));
  }
  /**
   * Emits a rangechange event with the current first, last, firstVisible, and
   * lastVisible.
   */
  _notifyRange() {
    this._hostElement.dispatchEvent(new Y({ first: this._first, last: this._last }));
  }
  _notifyVisibility() {
    this._hostElement.dispatchEvent(new G({
      first: this._firstVisible,
      last: this._lastVisible
    }));
  }
  get layoutComplete() {
    return this._layoutCompletePromise || (this._layoutCompletePromise = new Promise((t, e) => {
      this._layoutCompleteResolver = t, this._layoutCompleteRejecter = e;
    })), this._layoutCompletePromise;
  }
  _rejectLayoutCompletePromise(t) {
    this._layoutCompleteRejecter !== null && this._layoutCompleteRejecter(t), this._resetLayoutCompleteState();
  }
  _scheduleLayoutComplete() {
    this._layoutCompletePromise && this._pendingLayoutComplete === null && (this._pendingLayoutComplete = requestAnimationFrame(() => requestAnimationFrame(() => this._resolveLayoutCompletePromise())));
  }
  _resolveLayoutCompletePromise() {
    this._layoutCompleteResolver !== null && this._layoutCompleteResolver(), this._resetLayoutCompleteState();
  }
  _resetLayoutCompleteState() {
    this._layoutCompletePromise = null, this._layoutCompleteResolver = null, this._layoutCompleteRejecter = null, this._pendingLayoutComplete = null;
  }
  /**
   * Render and update the view at the next opportunity with the given
   * hostElement size.
   */
  _hostElementSizeChanged() {
    this._schedule(this._updateLayout);
  }
  // TODO (graynorton): Rethink how this works. Probably child loading is too specific
  // to have dedicated support for; might want some more generic lifecycle hooks for
  // layouts to use. Possibly handle measurement this way, too, or maybe that remains
  // a first-class feature?
  _childLoaded() {
  }
  // This is the callback for the ResizeObserver that watches the
  // virtualizer's children. We land here at the end of every virtualizer
  // update cycle that results in changes to physical items, and we also
  // end up here if one or more children change size independently of
  // the virtualizer update cycle.
  _childrenSizeChanged(t) {
    if (this._layout?.measureChildren) {
      for (const e of t)
        this._toBeMeasured.set(e.target, e.contentRect);
      this._measureChildren();
    }
    this._scheduleLayoutComplete(), this._itemsChanged = !1, this._rangeChanged = !1;
  }
}
function He(r) {
  const t = window.getComputedStyle(r);
  return {
    marginTop: j(t.marginTop),
    marginRight: j(t.marginRight),
    marginBottom: j(t.marginBottom),
    marginLeft: j(t.marginLeft)
  };
}
function j(r) {
  const t = r ? parseFloat(r) : NaN;
  return Number.isNaN(t) ? 0 : t;
}
function kt(r) {
  if (r.assignedSlot !== null)
    return r.assignedSlot;
  if (r.parentElement !== null)
    return r.parentElement;
  const t = r.parentNode;
  return t && t.nodeType === Node.DOCUMENT_FRAGMENT_NODE && t.host || null;
}
function De(r, t = !1) {
  const e = [];
  let i = t ? r : kt(r);
  for (; i !== null; )
    e.push(i), i = kt(i);
  return e;
}
function Re(r, t = !1) {
  let e = !1;
  return De(r, t).filter((i) => {
    if (e)
      return !1;
    const s = getComputedStyle(i);
    return e = s.position === "fixed", s.overflow !== "visible";
  });
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const Oe = (r) => r, Ne = (r, t) => g`${t}: ${JSON.stringify(r, null, 2)}`;
class Ue extends ke {
  constructor(t) {
    if (super(t), this._virtualizer = null, this._first = 0, this._last = -1, this._renderItem = (e, i) => Ne(e, i + this._first), this._keyFunction = (e, i) => Oe(e, i + this._first), this._items = [], t.type !== ct.CHILD)
      throw new Error("The virtualize directive can only be used in child expressions");
  }
  render(t) {
    t && this._setFunctions(t);
    const e = [];
    if (this._first >= 0 && this._last >= this._first)
      for (let i = this._first; i <= this._last; i++)
        e.push(this._items[i]);
    return Le(e, this._keyFunction, this._renderItem);
  }
  update(t, [e]) {
    this._setFunctions(e);
    const i = this._items !== e.items;
    return this._items = e.items || [], this._virtualizer ? this._updateVirtualizerConfig(t, e) : this._initialize(t, e), i ? S : this.render();
  }
  async _updateVirtualizerConfig(t, e) {
    if (!await this._virtualizer.updateLayoutConfig(e.layout || {})) {
      const s = t.parentNode;
      this._makeVirtualizer(s, e);
    }
    this._virtualizer.items = this._items;
  }
  _setFunctions(t) {
    const { renderItem: e, keyFunction: i } = t;
    e && (this._renderItem = (s, n) => e(s, n + this._first)), i && (this._keyFunction = (s, n) => i(s, n + this._first));
  }
  _makeVirtualizer(t, e) {
    this._virtualizer && this._virtualizer.disconnected();
    const { layout: i, scroller: s, items: n } = e;
    this._virtualizer = new Te({ hostElement: t, layout: i, scroller: s }), this._virtualizer.items = n, this._virtualizer.connected();
  }
  _initialize(t, e) {
    const i = t.parentNode;
    i && i.nodeType === 1 && (i.addEventListener("rangeChanged", (s) => {
      this._first = s.first, this._last = s.last, this.setValue(this.render());
    }), this._makeVirtualizer(i, e));
  }
  disconnected() {
    this._virtualizer?.disconnected();
  }
  reconnected() {
    this._virtualizer?.connected();
  }
}
const Be = Bt(Ue);
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
const je = { attribute: !0, type: String, converter: W, reflect: !1, hasChanged: ot }, Fe = (r = je, t, e) => {
  const { kind: i, metadata: s } = e;
  let n = globalThis.litPropertyMetadata.get(s);
  if (n === void 0 && globalThis.litPropertyMetadata.set(s, n = /* @__PURE__ */ new Map()), i === "setter" && ((r = Object.create(r)).wrapped = !0), n.set(e.name, r), i === "accessor") {
    const { name: o } = e;
    return { set(l) {
      const a = t.get.call(this);
      t.set.call(this, l), this.requestUpdate(o, a, r, !0, l);
    }, init(l) {
      return l !== void 0 && this.C(o, void 0, r, l), l;
    } };
  }
  if (i === "setter") {
    const { name: o } = e;
    return function(l) {
      const a = this[o];
      t.call(this, l), this.requestUpdate(o, a, r, !0, l);
    };
  }
  throw Error("Unsupported decorator location: " + i);
};
function dt(r) {
  return (t, e) => typeof e == "object" ? Fe(r, t, e) : ((i, s, n) => {
    const o = s.hasOwnProperty(n);
    return s.constructor.createProperty(n, i), o ? Object.getOwnPropertyDescriptor(s, n) : void 0;
  })(r, t, e);
}
/**
 * @license
 * Copyright 2017 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function y(r) {
  return dt({ ...r, state: !0, attribute: !1 });
}
class We {
  constructor(t, e) {
    this.hass = t, this.diag = e;
  }
  async call(t) {
    const e = this.hass();
    if (!e) throw new Error("no connection");
    const i = performance.now();
    try {
      const s = await e.connection.sendMessagePromise(t);
      return this.diag.call({
        type: String(t.type),
        ms: Math.round(performance.now() - i),
        bytes: JSON.stringify(s ?? null).length,
        ok: !0
      }), s;
    } catch (s) {
      const n = s;
      throw this.diag.call({
        type: String(t.type),
        ms: Math.round(performance.now() - i),
        bytes: 0,
        ok: !1,
        code: n?.code
      }), s;
    }
  }
  config() {
    return this.call({ type: "vigie/config" });
  }
  events(t, e, i) {
    return this.call({
      type: "vigie/events",
      limit: e,
      ...et(t),
      ...t.day_to ? { day_to: t.day_to } : {},
      ...i ? { before: i } : {}
    });
  }
  days(t, e, i) {
    return this.call(
      { type: "vigie/days", from: t, to: e, ...et(i) }
    );
  }
  sign(t, e) {
    return this.call({ type: "vigie/sign", key: t, what: e });
  }
  async subscribe(t, e) {
    const i = this.hass();
    if (!i) throw new Error("no connection");
    return i.connection.subscribeMessage(e, { type: "vigie/subscribe", ...et(t) });
  }
}
function et(r) {
  return {
    ...r.locations.length ? { locations: r.locations } : {},
    ...r.types.length ? { types: r.types } : {}
  };
}
const it = (r) => r.replace(/https?:\/\/\S+|\/api\/\S+|authSig=\S+/g, "[url]");
class Ze {
  constructor() {
    this.t0 = performance.now(), this.marks = {}, this.calls = [], this.errors = [], this.video = [], this.hevc = null, this.listeners = /* @__PURE__ */ new Set();
  }
  mark(t) {
    t in this.marks || (this.marks[t] = Math.round(performance.now() - this.t0)), this.changed();
  }
  call(t) {
    this.calls.push({ at: Date.now(), ...t }), this.calls.length > 30 && this.calls.shift(), this.changed();
  }
  error(t, e) {
    this.errors.push({ at: Date.now(), where: t, msg: it(String(e?.message ?? e)) }), this.errors.length > 20 && this.errors.shift(), this.changed();
  }
  videoEvent(t, e, i) {
    this.video.push({ at: Date.now(), key: t, ev: e, detail: i ? it(i) : void 0 }), this.video.length > 40 && this.video.shift(), this.changed();
  }
  onChange(t) {
    return this.listeners.add(t), () => this.listeners.delete(t);
  }
  changed() {
    for (const t of this.listeners) t();
  }
  report(t) {
    const e = (s) => new Date(s).toISOString().slice(11, 23), i = [
      "Vigie debug report",
      ...Object.entries(t).map(([s, n]) => `${s}: ${typeof n == "object" ? JSON.stringify(n) : n}`),
      `user agent: ${navigator.userAgent}`,
      `marks (ms since card start): ${JSON.stringify(this.marks)}`,
      `hevc: ${this.hevc ?? "not probed"}`,
      "-- last calls",
      ...this.calls.map((s) => `${e(s.at)} ${s.type} ${s.ms}ms ${s.bytes}B ${s.ok ? "ok" : `ERR ${s.code ?? ""}`}`),
      "-- errors",
      ...this.errors.map((s) => `${e(s.at)} [${s.where}] ${s.msg}`),
      "-- video",
      ...this.video.map((s) => `${e(s.at)} ${s.key} ${s.ev}${s.detail ? ` ${s.detail}` : ""}`)
    ];
    return it(i.join(`
`));
  }
}
function qe(r, t = /* @__PURE__ */ new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: r, year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
}
function Je(r, t) {
  const e = /* @__PURE__ */ new Date(`${r}T12:00:00Z`);
  return e.setUTCDate(e.getUTCDate() + t), e.toISOString().slice(0, 10);
}
function Lt(r, t, e, i) {
  if (r === t) return i("today");
  if (r === Je(t, -1)) return i("yesterday");
  const s = /* @__PURE__ */ new Date(`${r}T12:00:00Z`), n = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
  r.slice(0, 4) !== t.slice(0, 4) && (n.year = "numeric");
  const o = new Intl.DateTimeFormat(e === "fr" ? "fr-FR" : "en-GB", n).format(s);
  return o.charAt(0).toUpperCase() + o.slice(1);
}
function Ke(r, t) {
  return r.map((e) => t(`type.${e}`)).join(", ");
}
const ut = {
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
}, Ye = {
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
}, Ge = { fr: ut, en: Ye };
function Xe(r) {
  const t = Ge[r];
  return (e, i) => {
    let s = t[e] ?? ut[e] ?? e;
    if (i) for (const [n, o] of Object.entries(i)) s = s.replace(`{${n}}`, String(o));
    return s;
  };
}
function Qe(r, t) {
  return (r && r !== "auto" ? r : t ?? "fr").toLowerCase().startsWith("en") ? "en" : "fr";
}
function ti(r) {
  const t = r;
  return t?.translation_key && ut[t.translation_key] ? t.translation_key : t?.code === "unauthorized" ? "unauthorized" : t?.code === "not_ready" ? "not_ready" : "unknown_error";
}
var ei = "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z", Wt = "M5,11L6.5,6.5H17.5L19,11M17.5,16A1.5,1.5 0 0,1 16,14.5A1.5,1.5 0 0,1 17.5,13A1.5,1.5 0 0,1 19,14.5A1.5,1.5 0 0,1 17.5,16M6.5,16A1.5,1.5 0 0,1 5,14.5A1.5,1.5 0 0,1 6.5,13A1.5,1.5 0 0,1 8,14.5A1.5,1.5 0 0,1 6.5,16M18.92,6C18.72,5.42 18.16,5 17.5,5H6.5C5.84,5 5.28,5.42 5.08,6L3,12V20A1,1 0 0,0 4,21H5A1,1 0 0,0 6,20V19H18V20A1,1 0 0,0 19,21H20A1,1 0 0,0 21,20V12L18.92,6Z", Zt = "M6.03 12.03L8.03 15.5L5.5 18.68L2 12.62L6.03 12.03M17 18V15.29C17.88 14.9 18.5 14.03 18.5 13C18.5 12.43 18.3 11.9 17.97 11.5L19.94 10.35C20.95 9.76 21.3 8.47 20.71 7.46L19.33 5.06C18.74 4.05 17.45 3.7 16.44 4.28L8.31 9C7.36 9.53 7.03 10.75 7.58 11.71L9.08 14.31C9.63 15.26 10.86 15.59 11.81 15.04L13.69 13.96C13.94 14.55 14.41 15.03 15 15.29V18C15 19.1 15.9 20 17 20H22V18H17Z", ii = "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z", si = "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z", qt = "M12 10C10.9 10 10 10.9 10 12S10.9 14 12 14 14 13.1 14 12 13.1 10 12 10M16 2H8C6.9 2 6 2.9 6 4V20C6 21.1 6.9 22 8 22H16C17.1 22 18 21.1 18 20V4C18 2.9 17.1 2 16 2M16 20H8V4H16V20Z", ri = "M14 15C14 16.11 13.11 17 12 17S10 16.11 10 15 10.9 13 12 13 14 13.9 14 15M18 4V20C18 21.1 17.11 22 16 22H8C6.9 22 6 21.11 6 20V4C6 2.9 6.9 2 8 2H16C17.11 2 18 2.9 18 4M10.5 7C10.5 7.83 11.17 8.5 12 8.5S13.5 7.83 13.5 7 12.83 5.5 12 5.5 10.5 6.17 10.5 7M16 10H8V20H16V10Z", ni = "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z", oi = "M9 6V11H7V7H5V11H3V9H1V21H3V19H5V21H7V19H9V21H11V19H13V21H15V19H17V21H19V19H21V21H23V9H21V11H19V7H17V11H15V6H13V11H11V6H9M3 13H5V17H3V13M7 13H9V17H7V13M11 13H13V17H11V13M15 13H17V17H15V13M19 13H21V17H19V13Z", ai = "M19 16H22L12 7L2 16H5L12 9.69L19 16M7 8.81V7H4V11.5L7 8.81Z", Jt = "M10,0.2C9,0.2 8.2,1 8.2,2C8.2,3 9,3.8 10,3.8C11,3.8 11.8,3 11.8,2C11.8,1 11,0.2 10,0.2M15.67,1A7.33,7.33 0 0,0 23,8.33V7A6,6 0 0,1 17,1H15.67M18.33,1C18.33,3.58 20.42,5.67 23,5.67V4.33C21.16,4.33 19.67,2.84 19.67,1H18.33M21,1A2,2 0 0,0 23,3V1H21M7.92,4.03C7.75,4.03 7.58,4.06 7.42,4.11L2,5.8V11H3.8V7.33L5.91,6.67L2,22H3.8L6.67,13.89L9,17V22H10.8V15.59L8.31,11.05L9.04,8.18L10.12,10H15V8.2H11.38L9.38,4.87C9.08,4.37 8.54,4.03 7.92,4.03Z", Kt = "M21,16.5C21,16.88 20.79,17.21 20.47,17.38L12.57,21.82C12.41,21.94 12.21,22 12,22C11.79,22 11.59,21.94 11.43,21.82L3.53,17.38C3.21,17.21 3,16.88 3,16.5V7.5C3,7.12 3.21,6.79 3.53,6.62L11.43,2.18C11.59,2.06 11.79,2 12,2C12.21,2 12.41,2.06 12.57,2.18L20.47,6.62C20.79,6.79 21,7.12 21,7.5V16.5M12,4.15L10.11,5.22L16,8.61L17.96,7.5L12,4.15M6.04,7.5L12,10.85L13.96,9.75L8.08,6.35L6.04,7.5M5,15.91L11,19.29V12.58L5,9.21V15.91M19,15.91V9.21L13,12.58V19.29L19,15.91Z", Yt = "M8.35,3C9.53,2.83 10.78,4.12 11.14,5.9C11.5,7.67 10.85,9.25 9.67,9.43C8.5,9.61 7.24,8.32 6.87,6.54C6.5,4.77 7.17,3.19 8.35,3M15.5,3C16.69,3.19 17.35,4.77 17,6.54C16.62,8.32 15.37,9.61 14.19,9.43C13,9.25 12.35,7.67 12.72,5.9C13.08,4.12 14.33,2.83 15.5,3M3,7.6C4.14,7.11 5.69,8 6.5,9.55C7.26,11.13 7,12.79 5.87,13.28C4.74,13.77 3.2,12.89 2.41,11.32C1.62,9.75 1.9,8.08 3,7.6M21,7.6C22.1,8.08 22.38,9.75 21.59,11.32C20.8,12.89 19.26,13.77 18.13,13.28C17,12.79 16.74,11.13 17.5,9.55C18.31,8 19.86,7.11 21,7.6M19.33,18.38C19.37,19.32 18.65,20.36 17.79,20.75C16,21.57 13.88,19.87 11.89,19.87C9.9,19.87 7.76,21.64 6,20.75C5,20.26 4.31,18.96 4.44,17.88C4.62,16.39 6.41,15.59 7.47,14.5C8.88,13.09 9.88,10.44 11.89,10.44C13.89,10.44 14.95,13.05 16.3,14.5C17.41,15.72 19.26,16.75 19.33,18.38Z", li = "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z", hi = "M12 22H6A2 2 0 0 1 8 20V8H2V5H16V8H10V20A2 2 0 0 1 12 22M22 2V22H20V15H15V22H13V14A2 2 0 0 1 15 12H20V2Z", Gt = "M14.12,10H19V8.2H15.38L13.38,4.87C13.08,4.37 12.54,4.03 11.92,4.03C11.74,4.03 11.58,4.06 11.42,4.11L6,5.8V11H7.8V7.33L9.91,6.67L6,22H7.8L10.67,13.89L13,17V22H14.8V15.59L12.31,11.05L13.04,8.18M14,3.8C15,3.8 15.8,3 15.8,2C15.8,1 15,0.2 14,0.2C13,0.2 12.2,1 12.2,2C12.2,3 13,3.8 14,3.8Z";
const ci = {
  "mdi:walk": Gt,
  "mdi:car": Wt,
  "mdi:paw": Yt,
  "mdi:package-variant-closed": Kt,
  "mdi:doorbell": qt,
  "mdi:motion-sensor": Jt,
  "mdi:gate": oi,
  "mdi:home-roof": ai,
  "mdi:table-chair": hi,
  "mdi:doorbell-video": ri,
  "mdi:cctv": Zt
}, E = {
  chevronDown: ii,
  chevronUp: si,
  dots: ni,
  alert: ei,
  refresh: li
}, Pt = {
  person: Gt,
  car: Wt,
  cat: Yt,
  package: Kt,
  visitor: qt,
  motion: Jt
};
function x(r, t = 24) {
  return de`<svg class="i" viewBox="0 0 24 24" width=${t} height=${t} aria-hidden="true"><path d=${r}></path></svg>`;
}
function di(r, t = 24) {
  return x(ci[r ?? ""] ?? Zt, t);
}
const ui = Ht`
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
`, pi = Ht`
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

  .ev { position: relative; width: 100%; padding: 0 0 18px; outline: none; }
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
    background: var(--b-bg); color: var(--b-fg); box-shadow: 0 0 0 2px var(--vg-bg);
  }
  .ev.expanded .badge, .ev.selected .badge { box-shadow: 0 0 0 2px var(--vg-surface); }
  .badge + .badge { margin-top: -12px; }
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
    display: flex; gap: var(--vg-gap); overflow-x: auto; scroll-snap-type: x mandatory;
    scrollbar-width: none; padding: 14px var(--vg-gutter) 0 var(--vg-text-x);
  }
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
`, st = ["person", "car", "cat", "package", "visitor", "motion"];
var gi = Object.defineProperty, v = (r, t, e, i) => {
  for (var s = void 0, n = r.length - 1, o; n >= 0; n--)
    (o = r[n]) && (s = o(t, e, s) || s);
  return s && gi(t, e, s), s;
};
const _i = "0.1.0", fi = 720, mi = 150, vi = 320, pt = class pt extends D {
  constructor() {
    super(...arguments), this.isPanel = !1, this.config = { type: "custom:vigie-card" }, this.events = [], this.hasMore = !1, this.load = "init", this.showSkeleton = !1, this.filters = { locations: [], types: [] }, this.scrolled = !1, this.width = 0, this.fresh = /* @__PURE__ */ new Set(), this.pending = 0, this.connLost = !1, this.diag = new Ze(), this.api = new We(() => this.hass, this.diag), this.cursor = null, this.loadingMore = !1, this.started = !1, this.gen = 0, this.onFeedScroll = (t) => {
      const i = t.target.scrollTop > 4;
      i !== this.scrolled && (this.scrolled = i), !i && this.pending && this.showPending();
    }, this.onVisibility = (t) => {
      const { first: e, last: i } = t, s = this.items(), n = s[Math.max(0, e)];
      n && (this.topDay = n.kind === "day" ? n.day : n.ev.day), i >= s.length - 8 && this.loadMore();
    };
  }
  // bumps on every reload: late responses of older loads are dropped
  // ------------------------------------------------------------------ Lovelace API
  setConfig(t) {
    if (!t || typeof t != "object") throw new Error("Invalid configuration");
    for (const s of t.types ?? []) if (!st.includes(s)) throw new Error(`Unknown type: ${s}`);
    if (t.theme && !["netatmo", "ha"].includes(t.theme)) throw new Error("theme: netatmo | ha");
    if (t.layout && !["auto", "phone", "split"].includes(t.layout)) throw new Error("layout: auto | phone | split");
    if (t.page_size !== void 0 && !(t.page_size >= 10 && t.page_size <= 200))
      throw new Error("page_size: 10-200");
    const e = JSON.stringify(this.config) !== JSON.stringify(t);
    this.config = t;
    const i = t.default_filters ?? {};
    this.filters = { locations: [...i.locations ?? []], types: [...i.types ?? []] }, e && this.started && this.reload();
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
        { name: "types", selector: { select: { multiple: !0, options: st.map((t) => ({ value: t, label: t })) } } },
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
    super.connectedCallback(), performance.mark("vigie:connected"), this.diag.mark("connected"), this.ro = new ResizeObserver((t) => {
      const e = Math.round(t[0].contentRect.width);
      e !== this.width && (this.width = e);
    }), this.ro.observe(this), this.hass && !this.started && this.start();
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this.ro?.disconnect(), this.unsub?.().catch(() => {
    }), this.unsub = void 0, this.started = !1;
  }
  willUpdate(t) {
    t.has("hass") && this.hass && !this.started && this.isConnected && this.start();
    const e = this.config.theme ?? "netatmo";
    this.classList.toggle("theme-netatmo", e === "netatmo"), this.classList.toggle("theme-ha", e === "ha"), this.classList.toggle("light", e === "ha" && this.hass?.themes?.darkMode === !1);
  }
  updated() {
    !this.diag.marks.first_events && this.events.length && this.renderRoot.querySelector(".ev") && requestAnimationFrame(() => {
      this.diag.marks.first_events || (performance.mark("vigie:first_events"), this.diag.mark("first_events"));
    });
  }
  // ------------------------------------------------------------------ data
  get uiLang() {
    return Qe(this.config.language, this.hass?.locale?.language ?? this.hass?.language);
  }
  get t() {
    return Xe(this.uiLang);
  }
  get tz() {
    return this.sc?.time_zone ?? this.hass?.config?.time_zone ?? "Europe/Paris";
  }
  get pageSize() {
    return this.config.page_size ?? 40;
  }
  async start() {
    this.started = !0;
    const t = this.hass?.connection;
    t?.addEventListener?.("disconnected", () => {
      this.connLost = !0;
    }), t?.addEventListener?.("ready", () => {
      this.connLost && (this.connLost = !1, this.reload());
    }), await this.reload();
  }
  async reload() {
    const t = ++this.gen;
    this.load = "loading", this.loadError = void 0, this.showSkeleton = !1;
    const e = window.setTimeout(() => {
      this.load === "loading" && (this.showSkeleton = !0);
    }, mi);
    this.expanded = void 0, this.pending = 0;
    try {
      const [i, s] = await Promise.all([
        this.sc ? Promise.resolve(this.sc) : this.api.config(),
        this.api.events(this.filters, this.pageSize)
      ]);
      if (t !== this.gen) return;
      this.sc = i, this.events = s.events, this.cursor = s.next_cursor, this.hasMore = s.has_more, this.load = "ready", this.diag.mark("first_page"), this.resubscribe();
    } catch (i) {
      if (t !== this.gen) return;
      const s = i;
      this.loadError = s?.code === "unknown_command" ? "error.integration_missing" : ti(i), this.load = "error", this.diag.error("load", i);
    } finally {
      window.clearTimeout(e);
    }
  }
  async loadMore() {
    if (!this.hasMore || this.loadingMore || this.load !== "ready") return;
    this.loadingMore = !0;
    const t = this.gen;
    try {
      const e = await this.api.events(this.filters, this.pageSize, this.cursor);
      if (t !== this.gen) return;
      const i = new Set(this.events.map((s) => s.key));
      this.events = [...this.events, ...e.events.filter((s) => !i.has(s.key))], this.cursor = e.next_cursor ?? this.cursor, this.hasMore = e.has_more;
    } catch (e) {
      this.diag.error("load_more", e);
    } finally {
      this.loadingMore = !1;
    }
  }
  async resubscribe() {
    const t = this.unsub;
    this.unsub = void 0, t?.().catch(() => {
    });
    try {
      this.unsub = await this.api.subscribe(this.filters, (e) => this.onPush(e));
    } catch (e) {
      this.diag.error("subscribe", e);
    }
  }
  onPush(t) {
    if (t.kind === "index") {
      this.sc && (this.sc = { ...this.sc, index: { phase: t.phase ?? "", progress: t.progress ?? 0 } });
      return;
    }
    if (t.kind === "bulk") {
      !this.scrolled && !this.filters.day_to ? this.reload() : this.pending += 1;
      return;
    }
    if (t.kind === "removed" && t.key) {
      this.events = this.events.filter((s) => s.key !== t.key), this.expanded === t.key && (this.expanded = void 0);
      return;
    }
    const e = t.event;
    if (!e) return;
    const i = this.events.findIndex((s) => s.key === e.key);
    if (i >= 0) {
      const s = [...this.events];
      s[i] = e, this.events = s;
      return;
    }
    if (t.kind !== "added" || this.filters.day_to) {
      t.kind === "added" && (this.pending += 1);
      return;
    }
    if (this.scrolled) {
      this.pending += 1;
      return;
    }
    this.insertSorted(e), this.fresh = /* @__PURE__ */ new Set([...this.fresh, e.key]), window.setTimeout(() => {
      const s = new Set(this.fresh);
      s.delete(e.key), this.fresh = s;
    }, 1700);
  }
  insertSorted(t) {
    const e = [...this.events];
    let i = 0;
    for (; i < e.length && e[i].ts > t.ts; ) i++;
    e.splice(i, 0, t), this.events = e;
  }
  showPending() {
    this.pending = 0, this.feed?.scrollTo({ top: 0 }), this.reload();
  }
  // ------------------------------------------------------------------ derived
  get feed() {
    return this.renderRoot.querySelector(".feed");
  }
  get split() {
    const t = this.config.layout ?? "auto";
    return t === "split" || t === "auto" && this.width >= fi;
  }
  items() {
    const t = [];
    let e = "";
    for (const i of this.events)
      i.day !== e && (e = i.day, t.push({ kind: "day", id: `d-${e}`, day: e })), t.push({ kind: "event", id: `e-${i.key}`, ev: i });
    return t;
  }
  locName(t) {
    return this.sc?.locations.find((e) => e.key === t)?.name ?? t;
  }
  thumbSrc(t, e = vi) {
    return `${t}${t.includes("?") ? "&" : "?"}width=${e}`;
  }
  toggle(t) {
    if (this.split) {
      this.selected = t.key;
      return;
    }
    this.expanded = this.expanded === t.key ? void 0 : t.key;
  }
  toggleLocation(t) {
    const e = this.filters.locations;
    this.filters = { ...this.filters, locations: e.includes(t) ? e.filter((i) => i !== t) : [...e, t] }, this.reload();
  }
  toggleType(t) {
    const e = this.filters.types;
    this.filters = { ...this.filters, types: e.includes(t) ? e.filter((i) => i !== t) : [...e, t] }, this.reload();
  }
  resetFilters() {
    this.filters = { locations: [], types: [] }, this.reload();
  }
  // ------------------------------------------------------------------ render
  render() {
    const t = this.t, e = qe(this.tz), i = this.scrolled && this.topDay ? Lt(this.topDay, e, this.uiLang, t) : this.config.title ?? t("title"), s = this.config.height ?? (this.isPanel ? "calc(100dvh - var(--header-height, 56px))" : "80vh");
    return g`
      <ha-card class="card ${this.split ? "split" : ""}" style="--vg-height:${s}">
        <header>
          <div class="titlebar">
            <h1>${i}</h1>
          </div>
          ${this.renderChips()}
          <div class="divider"></div>
        </header>
        ${this.renderBanner()}
        <div class="body">
          ${this.renderFeed(e)}
          ${this.split ? this.renderDetail() : _}
        </div>
        ${this.pending && this.load === "ready" ? g`<button class="pill" @click=${this.showPending}>
              ${this.pending === 1 ? t("new_event") : t("new_events", { n: this.pending })}</button>` : _}
      </ha-card>`;
  }
  renderChips() {
    if (!this.sc) return g`<div class="chips"></div>`;
    const t = this.t, e = this.sc.locations.filter((s) => !this.config.locations || this.config.locations.includes(s.key));
    let i = this.config.types ?? st;
    return this.config.show_motion === !1 && (i = i.filter((s) => s !== "motion")), g`<div class="chips" role="toolbar" aria-label=${t("filters.label")}>
      ${e.map((s) => g`<button class="chip loc" aria-pressed=${this.filters.locations.includes(s.key)}
          @click=${() => this.toggleLocation(s.key)}>${di(s.icon, 18)}${s.name}</button>`)}
      <span class="chipsep"></span>
      ${i.map((s) => g`<button class="chip t-${s}" aria-pressed=${this.filters.types.includes(s)}
          @click=${() => this.toggleType(s)}>${x(Pt[s], 18)}${t(`type.${s}`)}</button>`)}
    </div>`;
  }
  renderBanner() {
    const t = this.t;
    if (this.connLost)
      return g`<div class="banner warn" role="status">${x(E.alert, 20)}${t("error.connection")}</div>`;
    const e = this.sc?.index;
    return e && e.phase === "scanning" ? g`<div class="banner" role="status"><span>${t("probing", { p: e.progress })}</span>
        <div class="bar"><div style="width:${e.progress}%"></div></div></div>` : _;
  }
  renderFeed(t) {
    const e = this.t;
    if (this.load === "error")
      return g`<div class="feed"><div class="error-card" role="alert">${x(E.alert, 24)}
        <div><div class="etitle">${e(this.loadError === "error.integration_missing" ? "error.integration_missing" : "error.load")}</div>
        ${this.loadError && this.loadError !== "error.integration_missing" ? g`<div class="esub">${e(this.loadError)}</div>` : _}
        <button class="btn" style="margin-top:14px" @click=${() => this.reload()}>${x(E.refresh, 20)}${e("retry")}</button>
        </div></div></div>`;
    if (this.load !== "ready")
      return g`<div class="feed" aria-busy="true">${this.showSkeleton ? this.renderSkeleton() : _}</div>`;
    if (!this.events.length) {
      const n = this.filters.locations.length || this.filters.types.length;
      return g`<div class="feed"><div class="state"><div class="spine"></div>
        ${n ? g`<h2>${e("empty.filters.title")}</h2>
                 <button class="btn" @click=${this.resetFilters}>${e("filters.reset")}</button>` : g`<h2>${e("empty.none.title")}</h2><p>${e("empty.none.body")}</p>`}
      </div></div>`;
    }
    const i = this.items(), s = /* @__PURE__ */ new Set();
    for (let n = 0; n < i.length; n++) {
      const o = i[n];
      o.kind === "event" && (n === i.length - 1 || i[n + 1].kind === "day") && s.add(o.ev.key);
    }
    return g`<div class="feed" role="feed" aria-busy=${this.loadingMore}
        @scroll=${this.onFeedScroll} @visibilityChanged=${this.onVisibility}>
      ${Be({
      scroller: !0,
      items: i,
      keyFunction: (n) => n.id,
      renderItem: (n) => n.kind === "day" ? g`<div class="dayhead" role="heading" aria-level="2">${Lt(n.day, t, this.uiLang, e)}</div>` : this.renderEvent(n.ev, s.has(n.ev.key))
    })}
    </div>`;
  }
  renderSkeleton() {
    return g`${[0, 1, 2, 3].map(() => g`<div class="ev skeleton shimmer" aria-hidden="true">
      <div class="badges"><span class="badge"></span></div>
      <div class="head"><div class="titles"><div class="bone" style="width:120px"></div>
        <div class="bone" style="width:160px;margin-top:10px"></div></div></div>
      <div class="thumbs"><div class="thumb"></div></div></div>`)}`;
  }
  renderEvent(t, e) {
    const i = this.t, s = !this.split && this.expanded === t.key, n = this.split && this.selected === t.key, l = 33 + (t.types.length - 1) * 21 + 4, a = Ke(t.types, i);
    return g`<div class="ev ${s ? "expanded" : ""} ${n ? "selected" : ""}
        ${e ? "last" : ""} ${this.fresh.has(t.key) ? "fresh" : ""}"
        role="article" aria-label="${a}, ${t.time}, ${this.locName(t.location)}" data-key=${t.key}>
      <div class="spine" style="--spine-top:${l}px"></div>
      <div class="badges">${t.types.map((h) => g`<span class="badge t-${h}">${x(Pt[h], 19)}</span>`)}</div>
      <div class="head">
        <div class="titles" @click=${() => this.toggle(t)}>
          <p class="etitle">${a}</p>
          <div class="esub">${t.time} • ${this.locName(t.location)}</div>
        </div>
        <div class="actions">
          ${!this.split && t.has_clip ? g`<button class="iconbtn" aria-expanded=${s} aria-label=${i(s ? "collapse" : "expand")}
                @click=${() => this.toggle(t)}>${x(s ? E.chevronUp : E.chevronDown)}</button>` : _}
          <button class="iconbtn" aria-label=${i("more")} aria-haspopup="menu">${x(E.dots)}</button>
        </div>
      </div>
      ${this.renderThumbs(t)}
    </div>`;
  }
  renderThumbs(t) {
    return t.thumbs.length ? g`<div class="thumbs">${t.thumbs.map((e) => g`<div class="thumb">
        <img src=${this.thumbSrc(e.src)} alt="" loading="lazy" decoding="async" width="82" height="82"
          @error=${(i) => this.onThumbError(i)} /></div>`)}</div>` : _;
  }
  onThumbError(t) {
    const e = t.target;
    e.style.visibility = "hidden", this.diag.error("thumb", "image failed to load");
  }
  renderDetail() {
    return this.events.find((e) => e.key === this.selected) ? g`<div class="detail"></div>` : g`<div class="detail"><div class="placeholder">${this.t("detail.empty")}</div></div>`;
  }
};
pt.styles = [ui, pi];
let f = pt;
v([
  dt({ attribute: !1 })
], f.prototype, "hass");
v([
  dt({ attribute: !1 })
], f.prototype, "isPanel");
v([
  y()
], f.prototype, "config");
v([
  y()
], f.prototype, "sc");
v([
  y()
], f.prototype, "events");
v([
  y()
], f.prototype, "hasMore");
v([
  y()
], f.prototype, "load");
v([
  y()
], f.prototype, "loadError");
v([
  y()
], f.prototype, "showSkeleton");
v([
  y()
], f.prototype, "filters");
v([
  y()
], f.prototype, "expanded");
v([
  y()
], f.prototype, "selected");
v([
  y()
], f.prototype, "scrolled");
v([
  y()
], f.prototype, "topDay");
v([
  y()
], f.prototype, "width");
v([
  y()
], f.prototype, "fresh");
v([
  y()
], f.prototype, "pending");
v([
  y()
], f.prototype, "connLost");
customElements.get("vigie-card") || (customElements.define("vigie-card", f), window.customCards ??= [], window.customCards.push({
  type: "vigie-card",
  name: "Vigie",
  description: "Fil d'actualité des caméras (clips Reolink), style Netatmo",
  preview: !1,
  documentationURL: "https://github.com/OWNER/vigie"
}), console.info(`%c VIGIE %c ${_i} `, "background:#0b0d12;color:#5aa9f5;font-weight:700", "color:inherit"));
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
class Vt {
  constructor(t) {
    this._map = /* @__PURE__ */ new Map(), this._roundAverageSize = !1, this.totalSize = 0, t?.roundAverageSize === !0 && (this._roundAverageSize = !0);
  }
  set(t, e) {
    const i = this._map.get(t) || 0;
    this._map.set(t, e), this.totalSize += e - i;
  }
  get averageSize() {
    if (this._map.size > 0) {
      const t = this.totalSize / this._map.size;
      return this._roundAverageSize ? Math.round(t) : t;
    }
    return 0;
  }
  getSize(t) {
    return this._map.get(t);
  }
  clear() {
    this._map.clear(), this.totalSize = 0;
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function Xt(r) {
  return r === "horizontal" ? "width" : "height";
}
class yi {
  _getDefaultConfig() {
    return {
      direction: "vertical"
    };
  }
  constructor(t, e) {
    this._latestCoords = { left: 0, top: 0 }, this._direction = null, this._viewportSize = { width: 0, height: 0 }, this.totalScrollSize = { width: 0, height: 0 }, this.offsetWithinScroller = { left: 0, top: 0 }, this._pendingReflow = !1, this._pendingLayoutUpdate = !1, this._pin = null, this._firstVisible = 0, this._lastVisible = 0, this._physicalMin = 0, this._physicalMax = 0, this._first = -1, this._last = -1, this._sizeDim = "height", this._secondarySizeDim = "width", this._positionDim = "top", this._secondaryPositionDim = "left", this._scrollPosition = 0, this._scrollError = 0, this._items = [], this._scrollSize = 1, this._overhang = 1e3, this._hostSink = t, Promise.resolve().then(() => this.config = e || this._getDefaultConfig());
  }
  set config(t) {
    Object.assign(this, Object.assign({}, this._getDefaultConfig(), t));
  }
  get config() {
    return {
      direction: this.direction
    };
  }
  /**
   * Maximum index of children + 1, to help estimate total height of the scroll
   * space.
   */
  get items() {
    return this._items;
  }
  set items(t) {
    this._setItems(t);
  }
  _setItems(t) {
    t !== this._items && (this._items = t, this._scheduleReflow());
  }
  /**
   * Primary scrolling direction.
   */
  get direction() {
    return this._direction;
  }
  set direction(t) {
    t = t === "horizontal" ? t : "vertical", t !== this._direction && (this._direction = t, this._sizeDim = t === "horizontal" ? "width" : "height", this._secondarySizeDim = t === "horizontal" ? "height" : "width", this._positionDim = t === "horizontal" ? "left" : "top", this._secondaryPositionDim = t === "horizontal" ? "top" : "left", this._triggerReflow());
  }
  /**
   * Height and width of the viewport.
   */
  get viewportSize() {
    return this._viewportSize;
  }
  set viewportSize(t) {
    const { _viewDim1: e, _viewDim2: i } = this;
    Object.assign(this._viewportSize, t), i !== this._viewDim2 ? this._scheduleLayoutUpdate() : e !== this._viewDim1 && this._checkThresholds();
  }
  /**
   * Scroll offset of the viewport.
   */
  get viewportScroll() {
    return this._latestCoords;
  }
  set viewportScroll(t) {
    Object.assign(this._latestCoords, t);
    const e = this._scrollPosition;
    this._scrollPosition = this._latestCoords[this._positionDim], Math.abs(e - this._scrollPosition) >= 1 && this._checkThresholds();
  }
  /**
   * Perform a reflow if one has been scheduled.
   */
  reflowIfNeeded(t = !1) {
    (t || this._pendingReflow) && (this._pendingReflow = !1, this._reflow());
  }
  set pin(t) {
    this._pin = t, this._triggerReflow();
  }
  get pin() {
    if (this._pin !== null) {
      const { index: t, block: e } = this._pin;
      return {
        index: Math.max(0, Math.min(t, this.items.length - 1)),
        block: e
      };
    }
    return null;
  }
  _clampScrollPosition(t) {
    return Math.max(-this.offsetWithinScroller[this._positionDim], Math.min(t, this.totalScrollSize[Xt(this.direction)] - this._viewDim1));
  }
  unpin() {
    this._pin !== null && (this._sendUnpinnedMessage(), this._pin = null);
  }
  _updateLayout() {
  }
  // protected _viewDim2Changed(): void {
  //   this._scheduleLayoutUpdate();
  // }
  /**
   * The height or width of the viewport, whichever corresponds to the scrolling direction.
   */
  get _viewDim1() {
    return this._viewportSize[this._sizeDim];
  }
  /**
   * The height or width of the viewport, whichever does NOT correspond to the scrolling direction.
   */
  get _viewDim2() {
    return this._viewportSize[this._secondarySizeDim];
  }
  _scheduleReflow() {
    this._pendingReflow = !0;
  }
  _scheduleLayoutUpdate() {
    this._pendingLayoutUpdate = !0, this._scheduleReflow();
  }
  // For triggering a reflow based on incoming changes to
  // the layout config.
  _triggerReflow() {
    this._scheduleLayoutUpdate(), Promise.resolve().then(() => this.reflowIfNeeded());
  }
  _reflow() {
    this._pendingLayoutUpdate && (this._updateLayout(), this._pendingLayoutUpdate = !1), this._updateScrollSize(), this._setPositionFromPin(), this._getActiveItems(), this._updateVisibleIndices(), this._sendStateChangedMessage();
  }
  /**
   * If we are supposed to be pinned to a particular
   * item or set of coordinates, we set `_scrollPosition`
   * accordingly and adjust `_scrollError` as needed
   * so that the virtualizer can keep the scroll
   * position in the DOM in sync
   */
  _setPositionFromPin() {
    if (this.pin !== null) {
      const t = this._scrollPosition, { index: e, block: i } = this.pin;
      this._scrollPosition = this._calculateScrollIntoViewPosition({
        index: e,
        block: i || "start"
      }) - this.offsetWithinScroller[this._positionDim], this._scrollError = t - this._scrollPosition;
    }
  }
  /**
   * Calculate the coordinates to scroll to, given
   * a request to scroll to the element at a specific
   * index.
   *
   * Supports the same positioning options (`start`,
   * `center`, `end`, `nearest`) as the standard
   * `Element.scrollIntoView()` method, but currently
   * only considers the provided value in the `block`
   * dimension, since we don't yet have any layouts
   * that support virtualization in two dimensions.
   */
  _calculateScrollIntoViewPosition(t) {
    const { block: e } = t, i = Math.min(this.items.length, Math.max(0, t.index)), s = this._getItemPosition(i)[this._positionDim];
    let n = s;
    if (e !== "start") {
      const o = this._getItemSize(i)[this._sizeDim];
      if (e === "center")
        n = s - 0.5 * this._viewDim1 + 0.5 * o;
      else {
        const l = s - this._viewDim1 + o;
        if (e === "end")
          n = l;
        else {
          const a = this._scrollPosition;
          n = Math.abs(a - s) < Math.abs(a - l) ? s : l;
        }
      }
    }
    return n += this.offsetWithinScroller[this._positionDim], this._clampScrollPosition(n);
  }
  getScrollIntoViewCoordinates(t) {
    return {
      [this._positionDim]: this._calculateScrollIntoViewPosition(t)
    };
  }
  _sendUnpinnedMessage() {
    this._hostSink({
      type: "unpinned"
    });
  }
  _sendVisibilityChangedMessage() {
    this._hostSink({
      type: "visibilityChanged",
      firstVisible: this._firstVisible,
      lastVisible: this._lastVisible
    });
  }
  _sendStateChangedMessage() {
    const t = /* @__PURE__ */ new Map();
    if (this._first !== -1 && this._last !== -1)
      for (let i = this._first; i <= this._last; i++)
        t.set(i, this._getItemPosition(i));
    const e = {
      type: "stateChanged",
      scrollSize: {
        [this._sizeDim]: this._scrollSize,
        [this._secondarySizeDim]: null
      },
      range: {
        first: this._first,
        last: this._last,
        firstVisible: this._firstVisible,
        lastVisible: this._lastVisible
      },
      childPositions: t
    };
    this._scrollError && (e.scrollError = {
      [this._positionDim]: this._scrollError,
      [this._secondaryPositionDim]: 0
    }, this._scrollError = 0), this._hostSink(e);
  }
  /**
   * Number of items to display.
   */
  get _num() {
    return this._first === -1 || this._last === -1 ? 0 : this._last - this._first + 1;
  }
  _checkThresholds() {
    if (this._viewDim1 === 0 && this._num > 0 || this._pin !== null)
      this._scheduleReflow();
    else {
      const t = Math.max(0, this._scrollPosition - this._overhang), e = Math.min(this._scrollSize, this._scrollPosition + this._viewDim1 + this._overhang);
      this._physicalMin > t || this._physicalMax < e ? this._scheduleReflow() : this._updateVisibleIndices({ emit: !0 });
    }
  }
  /**
   * Find the indices of the first and last items to intersect the viewport.
   * Emit a visibleindiceschange event when either index changes.
   */
  _updateVisibleIndices(t) {
    if (this._first === -1 || this._last === -1)
      return;
    let e = this._first;
    for (; e < this._last && Math.round(this._getItemPosition(e)[this._positionDim] + this._getItemSize(e)[this._sizeDim]) <= Math.round(this._scrollPosition); )
      e++;
    let i = this._last;
    for (; i > this._first && Math.round(this._getItemPosition(i)[this._positionDim]) >= Math.round(this._scrollPosition + this._viewDim1); )
      i--;
    (e !== this._firstVisible || i !== this._lastVisible) && (this._firstVisible = e, this._lastVisible = i, t && t.emit && this._sendVisibilityChangedMessage());
  }
}
/**
 * @license
 * Copyright 2021 Google LLC
 * SPDX-License-Identifier: BSD-3-Clause
 */
function It(r) {
  return r === "horizontal" ? "marginLeft" : "marginTop";
}
function bi(r) {
  return r === "horizontal" ? "marginRight" : "marginBottom";
}
function wi(r) {
  return r === "horizontal" ? "xOffset" : "yOffset";
}
function xi(r, t) {
  const e = [r, t].sort();
  return e[1] <= 0 ? Math.min(...e) : e[0] >= 0 ? Math.max(...e) : e[0] + e[1];
}
class $i {
  constructor() {
    this._childSizeCache = new Vt(), this._marginSizeCache = new Vt(), this._metricsCache = /* @__PURE__ */ new Map();
  }
  update(t, e) {
    const i = /* @__PURE__ */ new Set();
    Object.keys(t).forEach((s) => {
      const n = Number(s);
      this._metricsCache.set(n, t[n]), this._childSizeCache.set(n, t[n][Xt(e)]), i.add(n), i.add(n + 1);
    });
    for (const s of i) {
      const n = this._metricsCache.get(s)?.[It(e)] || 0, o = this._metricsCache.get(s - 1)?.[bi(e)] || 0;
      this._marginSizeCache.set(s, xi(n, o));
    }
  }
  get averageChildSize() {
    return this._childSizeCache.averageSize;
  }
  get totalChildSize() {
    return this._childSizeCache.totalSize;
  }
  get averageMarginSize() {
    return this._marginSizeCache.averageSize;
  }
  get totalMarginSize() {
    return this._marginSizeCache.totalSize;
  }
  getLeadingMarginValue(t, e) {
    return this._metricsCache.get(t)?.[It(e)] || 0;
  }
  getChildSize(t) {
    return this._childSizeCache.getSize(t);
  }
  getMarginSize(t) {
    return this._marginSizeCache.getSize(t);
  }
  clear() {
    this._childSizeCache.clear(), this._marginSizeCache.clear(), this._metricsCache.clear();
  }
}
class Si extends yi {
  constructor() {
    super(...arguments), this._itemSize = { width: 100, height: 100 }, this._physicalItems = /* @__PURE__ */ new Map(), this._newPhysicalItems = /* @__PURE__ */ new Map(), this._metricsCache = new $i(), this._anchorIdx = null, this._anchorPos = null, this._stable = !0, this._measureChildren = !0, this._estimate = !0;
  }
  // protected _defaultConfig: BaseLayoutConfig = Object.assign({}, super._defaultConfig, {
  // })
  // constructor(config: Layout1dConfig) {
  //   super(config);
  // }
  get measureChildren() {
    return this._measureChildren;
  }
  /**
   * Determine the average size of all children represented in the sizes
   * argument.
   */
  updateItemSizes(t) {
    this._metricsCache.update(t, this.direction), this._scheduleReflow();
  }
  /**
   * Set the average item size based on the total length and number of children
   * in range.
   */
  // _updateItemSize() {
  //   // Keep integer values.
  //   this._itemSize[this._sizeDim] = this._metricsCache.averageChildSize;
  // }
  _getPhysicalItem(t) {
    return this._newPhysicalItems.get(t) ?? this._physicalItems.get(t);
  }
  _getSize(t) {
    return this._getPhysicalItem(t) && this._metricsCache.getChildSize(t);
  }
  _getAverageSize() {
    return this._metricsCache.averageChildSize || this._itemSize[this._sizeDim];
  }
  _estimatePosition(t) {
    const e = this._metricsCache;
    if (this._first === -1 || this._last === -1)
      return e.averageMarginSize + t * (e.averageMarginSize + this._getAverageSize());
    if (t < this._first) {
      const i = this._first - t;
      return this._getPhysicalItem(this._first).pos - (e.getMarginSize(this._first - 1) || e.averageMarginSize) - (i * e.averageChildSize + (i - 1) * e.averageMarginSize);
    } else {
      const i = t - this._last;
      return this._getPhysicalItem(this._last).pos + (e.getChildSize(this._last) || e.averageChildSize) + (e.getMarginSize(this._last) || e.averageMarginSize) + i * (e.averageChildSize + e.averageMarginSize);
    }
  }
  /**
   * Returns the position in the scrolling direction of the item at idx.
   * Estimates it if the item at idx is not in the DOM.
   */
  _getPosition(t) {
    const e = this._getPhysicalItem(t), { averageMarginSize: i } = this._metricsCache;
    return t === 0 ? this._metricsCache.getMarginSize(0) ?? i : e ? e.pos : this._estimatePosition(t);
  }
  _calculateAnchor(t, e) {
    return t <= 0 ? 0 : e > this._scrollSize - this._viewDim1 ? this.items.length - 1 : Math.max(0, Math.min(this.items.length - 1, Math.floor((t + e) / 2 / this._delta)));
  }
  _getAnchor(t, e) {
    if (this._physicalItems.size === 0)
      return this._calculateAnchor(t, e);
    if (this._first < 0)
      return this._calculateAnchor(t, e);
    if (this._last < 0)
      return this._calculateAnchor(t, e);
    const i = this._getPhysicalItem(this._first), s = this._getPhysicalItem(this._last), n = i.pos;
    if (s.pos + this._metricsCache.getChildSize(this._last) < t)
      return this._calculateAnchor(t, e);
    if (n > e)
      return this._calculateAnchor(t, e);
    let a = this._firstVisible - 1, h = -1 / 0;
    for (; h < t; )
      h = this._getPhysicalItem(++a).pos + this._metricsCache.getChildSize(a);
    return a;
  }
  /**
   * Updates _first and _last based on items that should be in the current
   * viewed range.
   */
  _getActiveItems() {
    this._viewDim1 === 0 || this.items.length === 0 ? this._clearItems() : this._getItems();
  }
  /**
   * Sets the range to empty.
   */
  _clearItems() {
    this._first = -1, this._last = -1, this._physicalMin = 0, this._physicalMax = 0;
    const t = this._newPhysicalItems;
    this._newPhysicalItems = this._physicalItems, this._newPhysicalItems.clear(), this._physicalItems = t, this._stable = !0;
  }
  /*
   * Updates _first and _last based on items that should be in the given range.
   */
  _getItems() {
    const t = this._newPhysicalItems;
    this._stable = !0;
    let e, i;
    if (this.pin !== null) {
      const { index: h } = this.pin;
      this._anchorIdx = h, this._anchorPos = this._getPosition(h);
    }
    if (e = this._scrollPosition - this._overhang, i = this._scrollPosition + this._viewDim1 + this._overhang, i < 0 || e > this._scrollSize) {
      this._clearItems();
      return;
    }
    (this._anchorIdx === null || this._anchorPos === null) && (this._anchorIdx = this._getAnchor(e, i), this._anchorPos = this._getPosition(this._anchorIdx));
    let s = this._getSize(this._anchorIdx);
    s === void 0 && (this._stable = !1, s = this._getAverageSize());
    const n = this._metricsCache.getMarginSize(this._anchorIdx) ?? this._metricsCache.averageMarginSize, o = this._metricsCache.getMarginSize(this._anchorIdx + 1) ?? this._metricsCache.averageMarginSize;
    this._anchorIdx === 0 && (this._anchorPos = n), this._anchorIdx === this.items.length - 1 && (this._anchorPos = this._scrollSize - o - s);
    let l = 0;
    for (this._anchorPos + s + o < e && (l = e - (this._anchorPos + s + o)), this._anchorPos - n > i && (l = i - (this._anchorPos - n)), l && (this._scrollPosition -= l, e -= l, i -= l, this._scrollError += l), t.set(this._anchorIdx, { pos: this._anchorPos, size: s }), this._first = this._last = this._anchorIdx, this._physicalMin = this._anchorPos - n, this._physicalMax = this._anchorPos + s + o; this._physicalMin > e && this._first > 0; ) {
      let h = this._getSize(--this._first);
      h === void 0 && (this._stable = !1, h = this._getAverageSize());
      let d = this._metricsCache.getMarginSize(this._first);
      d === void 0 && (this._stable = !1, d = this._metricsCache.averageMarginSize), this._physicalMin -= h;
      const c = this._physicalMin;
      if (t.set(this._first, { pos: c, size: h }), this._physicalMin -= d, this._stable === !1 && this._estimate === !1)
        break;
    }
    for (; this._physicalMax < i && this._last < this.items.length - 1; ) {
      let h = this._getSize(++this._last);
      h === void 0 && (this._stable = !1, h = this._getAverageSize());
      let d = this._metricsCache.getMarginSize(this._last);
      d === void 0 && (this._stable = !1, d = this._metricsCache.averageMarginSize);
      const c = this._physicalMax;
      if (t.set(this._last, { pos: c, size: h }), this._physicalMax += h + d, !this._stable && !this._estimate)
        break;
    }
    const a = this._calculateError();
    a && (this._physicalMin -= a, this._physicalMax -= a, this._anchorPos -= a, this._scrollPosition -= a, t.forEach((h) => h.pos -= a), this._scrollError += a), this._stable && (this._newPhysicalItems = this._physicalItems, this._newPhysicalItems.clear(), this._physicalItems = t);
  }
  _calculateError() {
    return this._first === 0 ? this._physicalMin : this._physicalMin <= 0 ? this._physicalMin - this._first * this._delta : this._last === this.items.length - 1 ? this._physicalMax - this._scrollSize : this._physicalMax >= this._scrollSize ? this._physicalMax - this._scrollSize + (this.items.length - 1 - this._last) * this._delta : 0;
  }
  _reflow() {
    const { _first: t, _last: e } = this;
    super._reflow(), (this._first === -1 && this._last == -1 || this._first === t && this._last === e) && this._resetReflowState();
  }
  _resetReflowState() {
    this._anchorIdx = null, this._anchorPos = null, this._stable = !0;
  }
  _updateScrollSize() {
    const { averageMarginSize: t } = this._metricsCache;
    this._scrollSize = Math.max(1, this.items.length * (t + this._getAverageSize()) + t);
  }
  /**
   * Returns the average size (precise or estimated) of an item in the scrolling direction,
   * including any surrounding space.
   */
  get _delta() {
    const { averageMarginSize: t } = this._metricsCache;
    return this._getAverageSize() + t;
  }
  /**
   * Returns the top and left positioning of the item at idx.
   */
  _getItemPosition(t) {
    return {
      [this._positionDim]: this._getPosition(t),
      [this._secondaryPositionDim]: 0,
      [wi(this.direction)]: -(this._metricsCache.getLeadingMarginValue(t, this.direction) ?? this._metricsCache.averageMarginSize)
    };
  }
  /**
   * Returns the height and width of the item at idx.
   */
  _getItemSize(t) {
    return {
      [this._sizeDim]: this._getSize(t) || this._getAverageSize(),
      [this._secondarySizeDim]: this._itemSize[this._secondarySizeDim]
    };
  }
  _viewDim2Changed() {
    this._metricsCache.clear(), this._scheduleReflow();
  }
}
const Ci = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  FlowLayout: Si
}, Symbol.toStringTag, { value: "Module" }));
export {
  f as VigieCard
};
