// node_modules/.pnpm/@lit+reactive-element@2.1.2/node_modules/@lit/reactive-element/css-tag.js
var e = globalThis, t = e.ShadowRoot && (e.ShadyCSS === void 0 || e.ShadyCSS.nativeShadow) && "adoptedStyleSheets" in Document.prototype && "replace" in CSSStyleSheet.prototype, n = Symbol(), r = /* @__PURE__ */ new WeakMap(), i = class {
	constructor(e, t, r) {
		if (this._$cssResult$ = !0, r !== n) throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");
		this.cssText = e, this.t = t;
	}
	get styleSheet() {
		let e = this.o, n = this.t;
		if (t && e === void 0) {
			let t = n !== void 0 && n.length === 1;
			t && (e = r.get(n)), e === void 0 && ((this.o = e = new CSSStyleSheet()).replaceSync(this.cssText), t && r.set(n, e));
		}
		return e;
	}
	toString() {
		return this.cssText;
	}
}, a = (e) => new i(typeof e == "string" ? e : e + "", void 0, n), o = (e, ...t) => new i(e.length === 1 ? e[0] : t.reduce((t, n, r) => t + ((e) => {
	if (!0 === e._$cssResult$) return e.cssText;
	if (typeof e == "number") return e;
	throw Error("Value passed to 'css' function must be a 'css' function result: " + e + ". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.");
})(n) + e[r + 1], e[0]), e, n), s = (n, r) => {
	if (t) n.adoptedStyleSheets = r.map((e) => e instanceof CSSStyleSheet ? e : e.styleSheet);
	else for (let t of r) {
		let r = document.createElement("style"), i = e.litNonce;
		i !== void 0 && r.setAttribute("nonce", i), r.textContent = t.cssText, n.appendChild(r);
	}
}, c = t ? (e) => e : (e) => e instanceof CSSStyleSheet ? ((e) => {
	let t = "";
	for (let n of e.cssRules) t += n.cssText;
	return a(t);
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: ee } = Object, m = globalThis, te = m.trustedTypes, ne = te ? te.emptyScript : "", re = m.reactiveElementPolyfillSupport, h = (e, t) => e, g = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ne : null;
				break;
			case Object:
			case Array: e = e == null ? e : JSON.stringify(e);
		}
		return e;
	},
	fromAttribute(e, t) {
		let n = e;
		switch (t) {
			case Boolean:
				n = e !== null;
				break;
			case Number:
				n = e === null ? null : Number(e);
				break;
			case Object:
			case Array: try {
				n = JSON.parse(e);
			} catch {
				n = null;
			}
		}
		return n;
	}
}, ie = (e, t) => !l(e, t), ae = {
	attribute: !0,
	type: String,
	converter: g,
	reflect: !1,
	useDefault: !1,
	hasChanged: ie
};
Symbol.metadata ??= Symbol("metadata"), m.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var _ = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ae) {
		if (t.state && (t.attribute = !1), this._$Ei(), this.prototype.hasOwnProperty(e) && ((t = Object.create(t)).wrapped = !0), this.elementProperties.set(e, t), !t.noAccessor) {
			let n = Symbol(), r = this.getPropertyDescriptor(e, n, t);
			r !== void 0 && u(this.prototype, e, r);
		}
	}
	static getPropertyDescriptor(e, t, n) {
		let { get: r, set: i } = d(this.prototype, e) ?? {
			get() {
				return this[t];
			},
			set(e) {
				this[t] = e;
			}
		};
		return {
			get: r,
			set(t) {
				let a = r?.call(this);
				i?.call(this, t), this.requestUpdate(e, a, n);
			},
			configurable: !0,
			enumerable: !0
		};
	}
	static getPropertyOptions(e) {
		return this.elementProperties.get(e) ?? ae;
	}
	static _$Ei() {
		if (this.hasOwnProperty(h("elementProperties"))) return;
		let e = ee(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(h("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(h("properties"))) {
			let e = this.properties, t = [...f(e), ...p(e)];
			for (let n of t) this.createProperty(n, e[n]);
		}
		let e = this[Symbol.metadata];
		if (e !== null) {
			let t = litPropertyMetadata.get(e);
			if (t !== void 0) for (let [e, n] of t) this.elementProperties.set(e, n);
		}
		this._$Eh = /* @__PURE__ */ new Map();
		for (let [e, t] of this.elementProperties) {
			let n = this._$Eu(e, t);
			n !== void 0 && this._$Eh.set(n, e);
		}
		this.elementStyles = this.finalizeStyles(this.styles);
	}
	static finalizeStyles(e) {
		let t = [];
		if (Array.isArray(e)) {
			let n = new Set(e.flat(1 / 0).reverse());
			for (let e of n) t.unshift(c(e));
		} else e !== void 0 && t.push(c(e));
		return t;
	}
	static _$Eu(e, t) {
		let n = t.attribute;
		return !1 === n ? void 0 : typeof n == "string" ? n : typeof e == "string" ? e.toLowerCase() : void 0;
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
		let e = /* @__PURE__ */ new Map(), t = this.constructor.elementProperties;
		for (let n of t.keys()) this.hasOwnProperty(n) && (e.set(n, this[n]), delete this[n]);
		e.size > 0 && (this._$Ep = e);
	}
	createRenderRoot() {
		let e = this.shadowRoot ?? this.attachShadow(this.constructor.shadowRootOptions);
		return s(e, this.constructor.elementStyles), e;
	}
	connectedCallback() {
		this.renderRoot ??= this.createRenderRoot(), this.enableUpdating(!0), this._$EO?.forEach((e) => e.hostConnected?.());
	}
	enableUpdating(e) {}
	disconnectedCallback() {
		this._$EO?.forEach((e) => e.hostDisconnected?.());
	}
	attributeChangedCallback(e, t, n) {
		this._$AK(e, n);
	}
	_$ET(e, t) {
		let n = this.constructor.elementProperties.get(e), r = this.constructor._$Eu(e, n);
		if (r !== void 0 && !0 === n.reflect) {
			let i = (n.converter?.toAttribute === void 0 ? g : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? g : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? ie)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
			this.C(e, t, n);
		}
		!1 === this.isUpdatePending && (this._$ES = this._$EP());
	}
	C(e, t, { useDefault: n, reflect: r, wrapped: i }, a) {
		n && !(this._$Ej ??= /* @__PURE__ */ new Map()).has(e) && (this._$Ej.set(e, a ?? t ?? this[e]), !0 !== i || a !== void 0) || (this._$AL.has(e) || (this.hasUpdated || n || (t = void 0), this._$AL.set(e, t)), !0 === r && this._$Em !== e && (this._$Eq ??= /* @__PURE__ */ new Set()).add(e));
	}
	async _$EP() {
		this.isUpdatePending = !0;
		try {
			await this._$ES;
		} catch (e) {
			Promise.reject(e);
		}
		let e = this.scheduleUpdate();
		return e != null && await e, !this.isUpdatePending;
	}
	scheduleUpdate() {
		return this.performUpdate();
	}
	performUpdate() {
		if (!this.isUpdatePending) return;
		if (!this.hasUpdated) {
			if (this.renderRoot ??= this.createRenderRoot(), this._$Ep) {
				for (let [e, t] of this._$Ep) this[e] = t;
				this._$Ep = void 0;
			}
			let e = this.constructor.elementProperties;
			if (e.size > 0) for (let [t, n] of e) {
				let { wrapped: e } = n, r = this[t];
				!0 !== e || this._$AL.has(t) || r === void 0 || this.C(t, void 0, n, r);
			}
		}
		let e = !1, t = this._$AL;
		try {
			e = this.shouldUpdate(t), e ? (this.willUpdate(t), this._$EO?.forEach((e) => e.hostUpdate?.()), this.update(t)) : this._$EM();
		} catch (t) {
			throw e = !1, this._$EM(), t;
		}
		e && this._$AE(t);
	}
	willUpdate(e) {}
	_$AE(e) {
		this._$EO?.forEach((e) => e.hostUpdated?.()), this.hasUpdated || (this.hasUpdated = !0, this.firstUpdated(e)), this.updated(e);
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
		this._$Eq &&= this._$Eq.forEach((e) => this._$ET(e, this[e])), this._$EM();
	}
	updated(e) {}
	firstUpdated(e) {}
};
_.elementStyles = [], _.shadowRootOptions = { mode: "open" }, _[h("elementProperties")] = /* @__PURE__ */ new Map(), _[h("finalized")] = /* @__PURE__ */ new Map(), re?.({ ReactiveElement: _ }), (m.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var v = globalThis, oe = (e) => e, y = v.trustedTypes, b = y ? y.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, x = "$lit$", S = `lit$${Math.random().toFixed(9).slice(2)}$`, C = "?" + S, se = `<${C}>`, w = document, T = () => w.createComment(""), E = (e) => e === null || typeof e != "object" && typeof e != "function", D = Array.isArray, ce = (e) => D(e) || typeof e?.[Symbol.iterator] == "function", O = "[ 	\n\f\r]", k = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, A = /-->/g, j = />/g, M = RegExp(`>|${O}(?:([^\\s"'>=/]+)(${O}*=${O}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), N = /'/g, P = /"/g, F = /^(?:script|style|textarea|title)$/i, I = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), L = I(1), R = I(2), z = Symbol.for("lit-noChange"), B = Symbol.for("lit-nothing"), le = /* @__PURE__ */ new WeakMap(), V = w.createTreeWalker(w, 129);
function ue(e, t) {
	if (!D(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return b === void 0 ? t : b.createHTML(t);
}
var de = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = k;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === k ? c[1] === "!--" ? o = A : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = M) : (F.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = M) : o = j : o === M ? c[0] === ">" ? (o = i ?? k, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? M : c[3] === "\"" ? P : N) : o === P || o === N ? o = M : o === A || o === j ? o = k : (o = M, i = void 0);
		let d = o === M && e[t + 1].startsWith("/>") ? " " : "";
		a += o === k ? n + se : l >= 0 ? (r.push(s), n.slice(0, l) + x + n.slice(l) + S + d) : n + S + (l === -2 ? t : d);
	}
	return [ue(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, H = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = de(t, n);
		if (this.el = e.createElement(l, r), V.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = V.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(x)) {
					let t = u[o++], n = i.getAttribute(e).split(S), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? pe : r[1] === "?" ? me : r[1] === "@" ? he : G
					}), i.removeAttribute(e);
				} else e.startsWith(S) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (F.test(i.tagName)) {
					let e = i.textContent.split(S), t = e.length - 1;
					if (t > 0) {
						i.textContent = y ? y.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], T()), V.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], T());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === C) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(S, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += S.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = w.createElement("template");
		return n.innerHTML = e, n;
	}
};
function U(e, t, n = e, r) {
	if (t === z) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = E(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = U(e, i._$AS(e, t.values), i, r)), t;
}
var fe = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? w).importNode(t, !0);
		V.currentNode = r;
		let i = V.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new W(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new ge(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = V.nextNode(), a++);
		}
		return V.currentNode = w, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, W = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = B, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
	}
	get parentNode() {
		let e = this._$AA.parentNode, t = this._$AM;
		return t !== void 0 && e?.nodeType === 11 && (e = t.parentNode), e;
	}
	get startNode() {
		return this._$AA;
	}
	get endNode() {
		return this._$AB;
	}
	_$AI(e, t = this) {
		e = U(this, e, t), E(e) ? e === B || e == null || e === "" ? (this._$AH !== B && this._$AR(), this._$AH = B) : e !== this._$AH && e !== z && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? ce(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== B && E(this._$AH) ? this._$AA.nextSibling.data = e : this.T(w.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = H.createElement(ue(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new fe(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = le.get(e.strings);
		return t === void 0 && le.set(e.strings, t = new H(e)), t;
	}
	k(t) {
		D(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(T()), this.O(T()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = oe(e).nextSibling;
			oe(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, G = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = B, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = B;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = U(this, e, t, 0), a = !E(e) || e !== this._$AH && e !== z, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = U(this, r[n + o], t, o), s === z && (s = this._$AH[o]), a ||= !E(s) || s !== this._$AH[o], s === B ? e = B : e !== B && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === B ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, pe = class extends G {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === B ? void 0 : e;
	}
}, me = class extends G {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== B);
	}
}, he = class extends G {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = U(this, e, t, 0) ?? B) === z) return;
		let n = this._$AH, r = e === B && n !== B || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== B && (n === B || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, ge = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		U(this, e);
	}
}, _e = v.litHtmlPolyfillSupport;
_e?.(H, W), (v.litHtmlVersions ??= []).push("3.3.3");
var ve = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new W(t.insertBefore(T(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, K = globalThis, q = class extends _ {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = ve(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return z;
	}
};
q._$litElement$ = !0, q.finalized = !0, K.litElementHydrateSupport?.({ LitElement: q });
var ye = K.litElementPolyfillSupport;
ye?.({ LitElement: q }), (K.litElementVersions ??= []).push("4.2.2");
// src/lib/api.ts
var J = "household_activity", be = `${J}_events_changed`;
async function xe(e, t = "new", n = 50) {
	return (await e.connection.sendMessagePromise({
		type: `${J}/events`,
		status: t,
		limit: n
	})).events ?? [];
}
async function Se(e) {
	return (await e.connection.sendMessagePromise({ type: `${J}/labels` })).labels ?? [];
}
function Ce(e, t, n) {
	return e.connection.sendMessagePromise({
		type: `${J}/label`,
		event_id: t,
		label: n
	});
}
function we(e, t) {
	return e.connection.sendMessagePromise({
		type: `${J}/ignore`,
		event_id: t
	});
}
async function Te(e, t) {
	return (await e.connection.sendMessagePromise({
		type: `${J}/similar`,
		event_id: t
	})).events ?? [];
}
async function Ee(e, t, n) {
	return (await e.connection.sendMessagePromise({
		type: `${J}/label_many`,
		event_ids: t,
		label: n
	})).labelled ?? 0;
}
async function De(e, t) {
	return (await e.connection.sendMessagePromise({
		type: `${J}/ignore_many`,
		event_ids: t
	})).ignored ?? 0;
}
async function Oe(e, t, n) {
	try {
		return (await e.connection.sendMessagePromise({
			type: "hass_datapoints/events",
			start_time: t.toISOString(),
			end_time: n.toISOString()
		})).events ?? [];
	} catch {
		return [];
	}
}
async function ke(e, t, n, r) {
	let i = await e.connection.sendMessagePromise({
		type: "history/history_during_period",
		start_time: n.toISOString(),
		end_time: r.toISOString(),
		entity_ids: [t],
		minimal_response: !0,
		no_attributes: !0,
		include_start_time_state: !0
	}), a = [];
	for (let e of i[t] ?? []) {
		let t = Number(e.s), n = e.lu ?? e.lc;
		Number.isFinite(t) && typeof n == "number" && a.push([n * 1e3, t]);
	}
	return a;
}
// src/lib/format.ts
function Ae(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function je(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function Me(e, t) {
	let n = Math.round(e * 100) / 100;
	return t ? `${n} ${t}` : `${n}`;
}
function Ne(e, t, n) {
	return new Date(e).toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: n
	});
}
function Pe(e, t, n, r) {
	let i = new Date(e).toLocaleDateString(n, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: r
	}), a = Ne(e, n, r);
	return t <= e ? `${i}, ${a}` : `${i}, ${a}–${Ne(t, n, r)}`;
}
function Fe(e, t) {
	return Object.keys(t.meters).sort().map((n) => `${Ae(e, n)} ${Me(t.meters[n].amount, je(e, n))}`);
}
// src/lib/labels.ts
function Ie(e, t, n = 12) {
	let r = /* @__PURE__ */ new Set(), i = [], a = (e) => {
		let t = e.trim().replace(/\s+/g, " "), n = t.toLowerCase();
		t && !r.has(n) && (r.add(n), i.push(t));
	};
	e.forEach(a);
	let o = [...t].sort((e, t) => t.timestamp.localeCompare(e.timestamp));
	for (let e of o) (e.tags ?? []).forEach(a);
	return i.slice(0, n);
}
// src/lib/chart.ts
function Le(e, t, n, r, i, a) {
	let o = (e) => Math.round((e - t) / Math.max(1, n - t) * i * 10) / 10, s = [o(r[0]), Math.max(o(r[1]), o(r[0]) + 2)], c = e.filter(([e]) => e <= n);
	if (!c.length) return {
		path: "",
		spanX: s
	};
	let l = c.map(([, e]) => e), u = Math.min(...l), d = Math.max(...l), f = (e) => d === u ? a / 2 : Math.round((3 + (1 - (e - u) / (d - u)) * (a - 6)) * 10) / 10, p = "";
	for (let [e, t] of c) {
		let n = Math.max(0, o(e));
		p += p ? `H${n}V${f(t)}` : `M${n} ${f(t)}`;
	}
	return p += `H${i}`, {
		path: p,
		spanX: s
	};
}
// src/components/event-chart.ts
var Re = 240, Y = 48, X = 18e5, ze = class extends q {
	static {
		this.properties = {
			hass: { attribute: !1 },
			event: { attribute: !1 },
			entityId: { attribute: "entity-id" },
			_points: { state: !0 }
		};
	}
	constructor() {
		super(), this._loadedKey = "", this._points = null;
	}
	static {
		this.styles = o`
    :host {
      display: block;
    }
    svg {
      width: 100%;
      height: 48px;
      display: block;
    }
    .span {
      fill: var(--primary-color, #03a9f4);
      opacity: 0.18;
    }
    .line {
      fill: none;
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 1.5;
    }
  `;
	}
	updated() {
		if (!this.hass || !this.event || !this.entityId) return;
		let e = `${this.event.id}|${this.entityId}|${this.event.end}`;
		if (e === this._loadedKey) return;
		this._loadedKey = e;
		let t = /* @__PURE__ */ new Date(this.event.start - X), n = new Date(this.event.end + X);
		ke(this.hass, this.entityId, t, n).then((e) => {
			this._points = e;
		}).catch(() => {
			this._points = [];
		});
	}
	render() {
		if (!this.event) return B;
		let e = this.event.start - X, t = this.event.end + X, { path: n, spanX: r } = Le(this._points ?? [], e, t, [this.event.start, this.event.end], Re, Y);
		return L`<svg
      viewBox="0 0 ${Re} ${Y}"
      preserveAspectRatio="none"
      role="img"
      aria-label="Meter reading around the event"
    >
      ${R`<rect class="span" x=${r[0]} y="0" width=${r[1] - r[0]} height=${Y}></rect>`}
      ${n ? R`<path class="line" d=${n}></path>` : B}
    </svg>`;
	}
};
customElements.get("household-activity-event-chart") || customElements.define("household-activity-event-chart", ze);
// src/components/activity-inbox.ts
var Be = 90, Ve = class extends q {
	static {
		this.properties = {
			hass: { attribute: !1 },
			limit: { type: Number },
			_events: { state: !0 },
			_labels: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_drafts: { state: !0 },
			_offer: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this.limit = 20, this._events = null, this._labels = [], this._busy = /* @__PURE__ */ new Set(), this._error = "", this._drafts = {}, this._offer = null;
	}
	static {
		this.styles = o`
    :host {
      display: block;
    }
    .empty,
    .error {
      padding: 16px;
      color: var(--secondary-text-color);
    }
    .error {
      color: var(--error-color, #db4437);
    }
    .event {
      padding: 12px 16px;
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .event:last-child {
      border-bottom: 0;
    }
    .when {
      font-weight: 500;
    }
    .amounts {
      color: var(--secondary-text-color);
      font-size: 0.9em;
      margin: 2px 0 6px;
    }
    .offer {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      background: var(--secondary-background-color, #f5f5f5);
      border-bottom: 1px solid var(--divider-color, #e0e0e0);
    }
    .offer span {
      flex: 1 1 14em;
    }
    button.primary {
      background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4);
      color: var(--text-primary-color, #fff);
    }
    .suggest {
      color: var(--secondary-text-color);
      font-size: 0.9em;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
      align-items: center;
    }
    button {
      font: inherit;
      cursor: pointer;
      border-radius: 16px;
      border: 1px solid var(--divider-color, #ccc);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      padding: 4px 12px;
    }
    button.chip {
      border-style: dashed;
    }
    button.chip:hover,
    button.chip:focus-visible {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    button.ignore {
      border-color: transparent;
      color: var(--secondary-text-color);
    }
    button:disabled {
      opacity: 0.5;
      cursor: default;
    }
    input {
      font: inherit;
      padding: 4px 10px;
      border-radius: 16px;
      border: 1px solid var(--divider-color, #ccc);
      background: transparent;
      color: var(--primary-text-color);
      min-width: 0;
      width: 9em;
    }
  `;
	}
	connectedCallback() {
		super.connectedCallback(), this._started = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._unsubscribe?.(), this._unsubscribe = void 0;
	}
	updated() {
		this.hass && !this._started && (this._started = !0, this.refresh(), this._subscribe());
	}
	async _subscribe() {
		let e = this.hass?.connection.subscribeEvents;
		if (e) try {
			this._unsubscribe = await e.call(this.hass.connection, () => void this.refresh(), be);
		} catch {}
	}
	async refresh() {
		if (this.hass) try {
			let e = Date.now(), [t, n, r] = await Promise.all([
				xe(this.hass, "new", this.limit),
				Se(this.hass),
				Oe(this.hass, /* @__PURE__ */ new Date(e - Be * 864e5), new Date(e))
			]);
			this._events = t, this._labels = Ie(n, r), this._error = "";
		} catch (e) {
			this._error = e instanceof Error ? e.message : String(e), this._events = this._events ?? [];
		}
	}
	async _act(e, t) {
		this._busy = new Set(this._busy).add(e);
		try {
			await t(), this._events = (this._events ?? []).filter((t) => t.id !== e);
			let { [e]: n, ...r } = this._drafts;
			this._drafts = r, this._error = "";
		} catch (e) {
			let t = e?.message ?? String(e ?? "Failed");
			this._error = t;
		} finally {
			let t = new Set(this._busy);
			t.delete(e), this._busy = t;
		}
	}
	async label(e, t) {
		let n = t.trim();
		if (!n || !this.hass) return;
		let r = this.hass, i = !1;
		await this._act(e, async () => {
			await Ce(r, e, n), i = !0;
		}), i && await this._offerSimilar(e, "label", n);
	}
	ignore(e) {
		return this.hass ? this._act(e, () => we(this.hass, e)) : Promise.resolve();
	}
	async ignoreSimilar(e) {
		await this._offerSimilar(e, "ignore");
	}
	async _offerSimilar(e, t, n) {
		if (this.hass) try {
			let r = (await Te(this.hass, e)).map((e) => e.id);
			t === "ignore" && r.unshift(e), this._offer = r.length ? {
				kind: t,
				label: n,
				ids: r
			} : null;
		} catch {
			this._offer = null;
		}
	}
	async confirmOffer() {
		let e = this._offer;
		if (!e || !this.hass) return;
		this._offer = null;
		let t = this.hass, n = new Set(e.ids);
		this._busy = /* @__PURE__ */ new Set([...this._busy, ...n]);
		try {
			e.kind === "label" && e.label ? await Ee(t, e.ids, e.label) : await De(t, e.ids), this._events = (this._events ?? []).filter((e) => !n.has(e.id)), this._error = "";
		} catch (e) {
			this._error = e?.message ?? String(e ?? "Failed");
		} finally {
			this._busy = new Set([...this._busy].filter((e) => !n.has(e)));
		}
		this.refresh();
	}
	dismissOffer() {
		this._offer = null;
	}
	_renderOffer() {
		let e = this._offer;
		if (!e) return B;
		let t = e.ids.length, n = t === 1 ? "event" : "events";
		return L`<div class="offer" role="status">
      <span>${e.kind === "label" ? `${t} more ${n} look${t === 1 ? "s" : ""} like this. Label ${t === 1 ? "it" : "them"} "${e.label}" too?` : `Ignore this and ${t - 1} similar ${t - 1 == 1 ? "event" : "events"}?`}</span>
      <button class="primary confirm" @click=${() => this.confirmOffer()}>
        ${e.kind === "label" ? `Label ${t}` : `Ignore ${t}`}
      </button>
      <button class="dismiss" @click=${() => this.dismissOffer()}>
        No thanks
      </button>
    </div>`;
	}
	_onKey(e, t) {
		e.key === "Enter" && this.label(t, e.target.value);
	}
	_renderEvent(e) {
		let t = this.hass, n = this._busy.has(e.id), r = Object.keys(e.meters).sort();
		return L`<div class="event" data-event-id=${e.id}>
      <div class="when">
        ${Pe(e.start, e.end, t.locale?.language, t.config?.time_zone)}
      </div>
      <div class="amounts">${Fe(t, e).join(" · ")}</div>
      ${r.map((n) => L`<household-activity-event-chart
            .hass=${t}
            .event=${e}
            entity-id=${n}
          ></household-activity-event-chart>`)}
      <div class="chips">
        ${this._labels.length ? L`<span class="suggest">Label as:</span>` : B}
        ${this._labels.map((t) => L`<button
              class="chip"
              ?disabled=${n}
              @click=${() => this.label(e.id, t)}
            >
              ${t}
            </button>`)}
        <input
          aria-label="New label"
          placeholder="New label…"
          .value=${this._drafts[e.id] ?? ""}
          ?disabled=${n}
          @input=${(t) => {
			this._drafts = {
				...this._drafts,
				[e.id]: t.target.value
			};
		}}
          @keydown=${(t) => this._onKey(t, e.id)}
        />
        <button
          class="ignore"
          ?disabled=${n}
          @click=${() => this.ignore(e.id)}
        >
          Ignore
        </button>
        <button
          class="ignore ignore-similar"
          ?disabled=${n}
          @click=${() => this.ignoreSimilar(e.id)}
        >
          Ignore all like this
        </button>
      </div>
    </div>`;
	}
	render() {
		return this._events === null ? L`<div class="empty">Loading…</div>` : L`${this._error ? L`<div class="error" role="alert">${this._error}</div>` : B}
    ${this._renderOffer()}
    ${this._events.length ? this._events.map((e) => this._renderEvent(e)) : L`<div class="empty">
          Nothing to label. New usage shows up here.
        </div>`}`;
	}
};
customElements.get("household-activity-inbox") || customElements.define("household-activity-inbox", Ve);
// src/lib/lanes.ts
function He(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of e) {
		let e = i.tags?.[0]?.trim();
		if (!e || !i.end_timestamp) continue;
		let a = Date.parse(i.timestamp), o = Date.parse(i.end_timestamp);
		if (!Number.isFinite(a) || !Number.isFinite(o) || o < t || a > n) continue;
		let s = e.toLowerCase(), c = r.get(s);
		c || (c = {
			label: e,
			bars: []
		}, r.set(s, c)), c.bars.push({
			id: i.id,
			start: Math.max(a, t),
			end: Math.min(o, n),
			title: i.message || e
		});
	}
	let i = [...r.values()];
	for (let e of i) e.bars.sort((e, t) => e.start - t.start);
	return i.sort((e, t) => e.bars[0].start - t.bars[0].start), i;
}
function Z(e) {
	let t = new Date(e);
	t.setHours(0, 0, 0, 0);
	let n = new Date(t);
	return n.setDate(n.getDate() + 1), [t.getTime(), n.getTime()];
}
// src/components/activity-timeline.ts
var Ue = 1e3, We = 140, Q = 32, Ge = 24, Ke = class extends q {
	static {
		this.properties = {
			hass: { attribute: !1 },
			day: { attribute: !1 },
			_lanes: { state: !0 },
			_loading: { state: !0 }
		};
	}
	constructor() {
		super(), this._loadedKey = "", this.day = Date.now(), this._lanes = [], this._loading = !1;
	}
	static {
		this.styles = o`
    :host {
      display: block;
    }
    nav {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
    }
    nav .day {
      font-weight: 500;
      min-width: 12em;
      text-align: center;
    }
    button {
      font: inherit;
      cursor: pointer;
      border-radius: 16px;
      border: 1px solid var(--divider-color, #ccc);
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      padding: 4px 12px;
    }
    svg {
      width: 100%;
      display: block;
    }
    .empty {
      padding: 16px;
      color: var(--secondary-text-color);
    }
  `;
	}
	updated() {
		if (!this.hass) return;
		let [e] = Z(this.day), t = String(e);
		t !== this._loadedKey && (this._loadedKey = t, this.reload());
	}
	async reload() {
		if (!this.hass) return;
		let [e, t] = Z(this.day);
		this._loading = !0;
		let n = await Oe(this.hass, new Date(e), new Date(t));
		this._lanes = He(n, e, t), this._loading = !1;
	}
	_shift(e) {
		let t = new Date(this.day);
		t.setDate(t.getDate() + e), this.day = t.getTime();
	}
	_renderChart() {
		let [e, t] = Z(this.day), n = (n) => We + (n - e) / (t - e) * 852, r = Ge + this._lanes.length * Q + 8;
		return L`<svg
      viewBox="0 0 ${Ue} ${r}"
      role="img"
      aria-label="Activities by time of day"
    >
      ${[
			0,
			3,
			6,
			9,
			12,
			15,
			18,
			21,
			24
		].map((t) => {
			let i = n(e + t * 36e5);
			return R`<line x1=${i} x2=${i} y1=${20} y2=${r} stroke="var(--divider-color, #ddd)"></line>
          <text x=${i} y="14" text-anchor="middle" font-size="12" fill="var(--secondary-text-color)">${String(t).padStart(2, "0")}:00</text>`;
		})}
      ${this._lanes.map((e, t) => {
			let r = Ge + t * Q;
			return R`<g class="lane">
          <text x="8" y=${r + Q / 2 + 4} font-size="13" fill="var(--primary-text-color)">${e.label}</text>
          ${e.bars.map((e) => R`<rect x=${n(e.start)} y=${r + 6} width=${Math.max(3, n(e.end) - n(e.start))} height=${20} rx="4" fill="var(--primary-color, #03a9f4)" opacity="0.75"><title>${e.title}</title></rect>`)}
        </g>`;
		})}
    </svg>`;
	}
	render() {
		return L`<nav>
        <button @click=${() => this._shift(-1)} aria-label="Previous day">
          ‹
        </button>
        <span class="day">${new Date(this.day).toLocaleDateString(this.hass?.locale?.language, {
			weekday: "long",
			day: "numeric",
			month: "long"
		})}</span>
        <button @click=${() => this._shift(1)} aria-label="Next day">›</button>
        <button @click=${() => this.day = Date.now()}>Today</button>
      </nav>
      ${this._lanes.length ? this._renderChart() : this._loading ? B : L`<div class="empty">
              No labelled activities on this day. Labels from the inbox show up
              here.
            </div>`}`;
	}
};
customElements.get("household-activity-timeline") || customElements.define("household-activity-timeline", Ke);
// src/panel.ts
var qe = class extends q {
	static {
		this.properties = {
			hass: { attribute: !1 },
			narrow: { type: Boolean },
			_tab: { state: !0 }
		};
	}
	constructor() {
		super(), this.narrow = !1, this._tab = "inbox";
	}
	static {
		this.styles = o`
    :host {
      display: block;
      background: var(--primary-background-color);
      min-height: 100vh;
      color: var(--primary-text-color);
    }
    header {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 0 16px;
      height: 56px;
      background: var(--app-header-background-color, var(--primary-color));
      color: var(--app-header-text-color, #fff);
    }
    h1 {
      font-size: 20px;
      font-weight: 400;
      margin: 0;
    }
    [role="tablist"] {
      display: flex;
      gap: 4px;
      margin-left: auto;
    }
    [role="tab"] {
      font: inherit;
      background: none;
      border: 0;
      color: inherit;
      opacity: 0.75;
      padding: 8px 12px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
    }
    [role="tab"][aria-selected="true"] {
      opacity: 1;
      border-bottom-color: currentColor;
    }
    main {
      max-width: 960px;
      margin: 16px auto;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      overflow: hidden;
    }
  `;
	}
	_tabButton(e, t) {
		return L`<button
      role="tab"
      aria-selected=${this._tab === e ? "true" : "false"}
      @click=${() => this._tab = e}
    >
      ${t}
    </button>`;
	}
	render() {
		return L`<header>
        <h1>Activity</h1>
        <div role="tablist">
          ${this._tabButton("inbox", "Inbox")}
          ${this._tabButton("timeline", "Timeline")}
        </div>
      </header>
      <main>
        ${this._tab === "inbox" ? L`<household-activity-inbox
              .hass=${this.hass}
              .limit=${50}
            ></household-activity-inbox>` : L`<household-activity-timeline
              .hass=${this.hass}
            ></household-activity-timeline>`}
      </main>`;
	}
};
customElements.get("household-activity-panel") || customElements.define("household-activity-panel", qe);
// src/card.ts
var Je = class extends q {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_config: { state: !0 }
		};
	}
	static {
		this.styles = o`
    .header {
      padding: 16px 16px 0;
      font-size: 1.2em;
    }
  `;
	}
	static getStubConfig() {
		return { type: "custom:household-activity-inbox-card" };
	}
	setConfig(e) {
		if (!e) throw Error("Invalid configuration");
		this._config = e;
	}
	getCardSize() {
		return 4;
	}
	render() {
		return L`<ha-card>
      <div class="header">${this._config?.title ?? "What was that?"}</div>
      <household-activity-inbox
        .hass=${this.hass}
        .limit=${this._config?.limit ?? 5}
      ></household-activity-inbox>
    </ha-card>`;
	}
};
customElements.get("household-activity-inbox-card") || customElements.define("household-activity-inbox-card", Je);
var $ = window;
$.customCards = $.customCards ?? [], $.customCards.some((e) => e.type === "household-activity-inbox-card") || $.customCards.push({
	type: "household-activity-inbox-card",
	name: "Household Activity inbox",
	description: "Label recent usage events with one tap."
});
