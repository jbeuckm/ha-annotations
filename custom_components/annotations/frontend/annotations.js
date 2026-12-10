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
var v = globalThis, oe = (e) => e, y = v.trustedTypes, se = y ? y.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ce = "$lit$", b = `lit$${Math.random().toFixed(9).slice(2)}$`, le = "?" + b, ue = `<${le}>`, x = document, S = () => x.createComment(""), C = (e) => e === null || typeof e != "object" && typeof e != "function", w = Array.isArray, de = (e) => w(e) || typeof e?.[Symbol.iterator] == "function", T = "[ 	\n\f\r]", E = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, fe = /-->/g, pe = />/g, D = RegExp(`>|${T}(?:([^\\s"'>=/]+)(${T}*=${T}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), me = /'/g, he = /"/g, ge = /^(?:script|style|textarea|title)$/i, _e = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), O = _e(1), k = _e(2), A = Symbol.for("lit-noChange"), j = Symbol.for("lit-nothing"), ve = /* @__PURE__ */ new WeakMap(), M = x.createTreeWalker(x, 129);
function ye(e, t) {
	if (!w(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return se === void 0 ? t : se.createHTML(t);
}
var be = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = E;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === E ? c[1] === "!--" ? o = fe : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = D) : (ge.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = D) : o = pe : o === D ? c[0] === ">" ? (o = i ?? E, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? D : c[3] === "\"" ? he : me) : o === he || o === me ? o = D : o === fe || o === pe ? o = E : (o = D, i = void 0);
		let d = o === D && e[t + 1].startsWith("/>") ? " " : "";
		a += o === E ? n + ue : l >= 0 ? (r.push(s), n.slice(0, l) + ce + n.slice(l) + b + d) : n + b + (l === -2 ? t : d);
	}
	return [ye(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, N = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = be(t, n);
		if (this.el = e.createElement(l, r), M.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = M.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ce)) {
					let t = u[o++], n = i.getAttribute(e).split(b), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Se : r[1] === "?" ? Ce : r[1] === "@" ? we : I
					}), i.removeAttribute(e);
				} else e.startsWith(b) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ge.test(i.tagName)) {
					let e = i.textContent.split(b), t = e.length - 1;
					if (t > 0) {
						i.textContent = y ? y.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], S()), M.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], S());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === le) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(b, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += b.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = x.createElement("template");
		return n.innerHTML = e, n;
	}
};
function P(e, t, n = e, r) {
	if (t === A) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = C(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = P(e, i._$AS(e, t.values), i, r)), t;
}
var xe = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? x).importNode(t, !0);
		M.currentNode = r;
		let i = M.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new F(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Te(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = M.nextNode(), a++);
		}
		return M.currentNode = x, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, F = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = j, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = P(this, e, t), C(e) ? e === j || e == null || e === "" ? (this._$AH !== j && this._$AR(), this._$AH = j) : e !== this._$AH && e !== A && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? de(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== j && C(this._$AH) ? this._$AA.nextSibling.data = e : this.T(x.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = N.createElement(ye(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new xe(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ve.get(e.strings);
		return t === void 0 && ve.set(e.strings, t = new N(e)), t;
	}
	k(t) {
		w(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(S()), this.O(S()), this, this.options)) : r = n[i], r._$AI(a), i++;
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
}, I = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = j, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = j;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = P(this, e, t, 0), a = !C(e) || e !== this._$AH && e !== A, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = P(this, r[n + o], t, o), s === A && (s = this._$AH[o]), a ||= !C(s) || s !== this._$AH[o], s === j ? e = j : e !== j && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === j ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Se = class extends I {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === j ? void 0 : e;
	}
}, Ce = class extends I {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== j);
	}
}, we = class extends I {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = P(this, e, t, 0) ?? j) === A) return;
		let n = this._$AH, r = e === j && n !== j || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== j && (n === j || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Te = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		P(this, e);
	}
}, Ee = v.litHtmlPolyfillSupport;
Ee?.(N, F), (v.litHtmlVersions ??= []).push("3.3.3");
var De = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new F(t.insertBefore(S(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, L = globalThis, R = class extends _ {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = De(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return A;
	}
};
R._$litElement$ = !0, R.finalized = !0, L.litElementHydrateSupport?.({ LitElement: R });
var Oe = L.litElementPolyfillSupport;
Oe?.({ LitElement: R }), (L.litElementVersions ??= []).push("4.2.2");
// src/lib/api.ts
var z = "annotations", B = `${z}_changed`;
function V(e, t) {
	return e.connection.sendMessagePromise(t);
}
async function H(e, t = {}) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return (await V(e, {
		type: `${z}/list`,
		...n
	})).annotations ?? [];
}
function ke(e) {
	let t = {
		start_ms: Math.round(e.start),
		end_ms: e.end === null ? null : Math.round(e.end),
		label: e.label.trim(),
		note: e.note,
		tags: e.tags,
		entity_ids: e.entity_ids
	};
	if (e.amount !== void 0 && e.amount !== null && (t.amount = e.amount), e.parts) {
		let n = Object.fromEntries(Object.entries(e.parts).filter(([t]) => e.entity_ids.includes(t)));
		Object.keys(n).length && (t.parts = n);
	}
	return t;
}
async function Ae(e, t) {
	return (t.id ? await V(e, {
		type: `${z}/update`,
		annotation_id: t.id,
		...ke(t)
	}) : await V(e, {
		type: `${z}/create`,
		...ke(t)
	})).annotation;
}
function je(e, t) {
	return V(e, {
		type: `${z}/delete`,
		annotation_id: t
	});
}
async function Me(e) {
	let t = await V(e, { type: `${z}/labels` });
	return {
		labels: t.labels ?? [],
		tags: t.tags ?? []
	};
}
async function Ne(e, t, n, r) {
	return (await V(e, {
		type: `${z}/propose`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).spans ?? [];
}
async function Pe(e) {
	return (await V(e, { type: `${z}/pending` })).pending ?? [];
}
function Fe(e, t, n) {
	return V(e, {
		type: `${z}/answer`,
		pending_id: t,
		label: n.trim()
	});
}
function Ie(e, t) {
	return V(e, {
		type: `${z}/dismiss`,
		pending_id: t
	});
}
async function Le(e) {
	return (await V(e, { type: `${z}/watched` })).watched ?? [];
}
async function Re(e, t, n) {
	return (await V(e, {
		type: `${z}/set_watched`,
		entity_id: t,
		...n
	})).watched ?? [];
}
async function ze(e) {
	return V(e, { type: `${z}/datapoints_status` });
}
async function Be(e) {
	return (await V(e, { type: `${z}/datapoints_sync` })).status;
}
async function Ve(e) {
	return (await V(e, { type: `${z}/datapoints_export` })).events ?? [];
}
async function He(e, t, n, r) {
	if (!t.length) return {};
	let i = await V(e, {
		type: "history/history_during_period",
		start_time: new Date(n).toISOString(),
		end_time: new Date(r).toISOString(),
		entity_ids: t,
		minimal_response: !0,
		no_attributes: !0,
		include_start_time_state: !0
	}), a = {};
	for (let e of t) {
		let t = [];
		for (let n of i[e] ?? []) {
			let e = Number(n.s), r = n.lu ?? n.lc;
			n.s !== "" && Number.isFinite(e) && typeof r == "number" && t.push([r * 1e3, e]);
		}
		a[e] = t;
	}
	return a;
}
async function Ue(e) {
	return (await V(e, { type: `${z}/library` })).library ?? {
		known: [],
		starters: []
	};
}
async function We(e, t, n, r, i) {
	let a = {
		type: `${z}/suggest`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: r === null ? null : Math.round(r)
	};
	return i != null && (a.amount = i), (await V(e, a)).suggestions ?? [];
}
async function Ge(e, t, n, r) {
	return (await V(e, {
		type: `${z}/changes`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).changes ?? [];
}
function Ke(e, t, n, r) {
	return V(e, {
		type: `${z}/set_prompt`,
		entity_id: t,
		label: n,
		mode: r
	});
}
async function qe(e, t, n, r) {
	return t.length < 2 ? [] : (await V(e, {
		type: `${z}/changes_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).groups ?? [];
}
async function Je(e, t, n, r) {
	return (await V(e, {
		type: `${z}/suggest_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).suggestions ?? [];
}
async function Ye(e, t, n, r) {
	return (await V(e, {
		type: `${z}/rename_label`,
		label: t,
		new_label: n,
		...r ? { entity_id: r } : {}
	})).renamed ?? 0;
}
async function Xe(e, t, n, r) {
	await V(e, {
		type: `${z}/forget`,
		entity_id: t,
		label: n,
		forgotten: r
	});
}
// src/lib/format.ts
function U(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function W(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function Ze(e, t) {
	let n = e.states[t]?.attributes.state_class;
	return n === "total" || n === "total_increasing";
}
function Qe(e) {
	return Object.values(e.states).filter((e) => /^(sensor|number|input_number)\./.test(e.entity_id) && e.state !== "" && Number.isFinite(Number(e.state))).map((e) => e.entity_id).sort();
}
function $e(e, t) {
	let n = Math.round(e * 100) / 100;
	return t ? `${n} ${t}` : `${n}`;
}
function et(e, t, n) {
	return new Date(e).toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: n
	});
}
function G(e, t, n, r) {
	let i = new Date(e).toLocaleDateString(n, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: r
	}), a = et(e, n, r);
	return t === null || t <= e ? `${i}, ${a}` : `${i}, ${a}–${new Date(e).toDateString() === new Date(t).toDateString() ? et(t, n, r) : G(t, null, n, r)}`;
}
function tt(e, t) {
	let n;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n;
}
function nt(e, t, n) {
	let r = tt(e, t), i = tt(e, n);
	return r === void 0 || i === void 0 || i < r ? null : Math.round((i - r) * 1e3) / 1e3;
}
function rt(e) {
	let t = /* @__PURE__ */ new Set(), n = [];
	for (let r of e.split(",")) {
		let e = r.trim().replace(/\s+/g, " ");
		e && !t.has(e.toLowerCase()) && (t.add(e.toLowerCase()), n.push(e));
	}
	return n;
}
function it(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}T${n(t.getHours())}:${n(t.getMinutes())}`;
}
function at(e) {
	if (!e) return null;
	let t = new Date(e).getTime();
	return Number.isFinite(t) ? t : null;
}
function ot(e, t) {
	return t === "W" && Math.abs(e) >= 1e3 ? `${(e / 1e3).toFixed(1)} kW` : `${Math.round(e)} ${t}`.trim();
}
function st(e) {
	let [t, ...n] = e;
	return t ? [...t.why ? [t.why] : [], ...n.filter((e) => e.missing?.length && e.why).map((e) => `${e.label}: ${e.why}`)] : [];
}
function ct(e) {
	return e?.themes?.darkMode ? "dark" : "light";
}
// src/lib/timeline.ts
var K = 36e5, lt = [
	{
		label: "6 h",
		ms: 6 * K
	},
	{
		label: "24 h",
		ms: 24 * K
	},
	{
		label: "7 d",
		ms: 168 * K
	},
	{
		label: "30 d",
		ms: 720 * K
	}
], ut = 6e5, dt = 8784 * K;
function ft(e, t, n) {
	let r = e.to - e.from, i = Math.min(dt, Math.max(ut, r * t)), a = n ?? e.from + r / 2, o = a - i * ((a - e.from) / r);
	return {
		from: o,
		to: o + i
	};
}
function pt(e, t) {
	let n = (e.to - e.from) * t;
	return {
		from: e.from + n,
		to: e.to + n
	};
}
function q(e, t) {
	return {
		from: t - e,
		to: t
	};
}
var J = (e, t, n) => (e - t.from) / Math.max(1, t.to - t.from) * n, mt = (e, t, n) => t.from + e / Math.max(1, n) * (t.to - t.from);
function ht(e, t, n, r, i = 4) {
	let a = Math.max(0, Math.min(r, Math.min(e, t))), o = Math.max(0, Math.min(r, Math.max(e, t))), s = Math.round(mt(a, n, r));
	return o - a < i ? {
		start: s,
		end: null
	} : {
		start: s,
		end: Math.round(mt(o, n, r))
	};
}
var gt = (e) => e.entity_ids.length === 0;
function _t(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start - t.start)) for (let e of n.entity_ids) t.includes(e) || t.push(e);
	return t;
}
function vt(e, t, n) {
	return [...e, ...t.filter((t) => !e.includes(t))].filter((e) => !n.includes(e));
}
var yt = [
	"#3b82f6",
	"#f59e0b",
	"#10b981",
	"#ef4444",
	"#8b5cf6",
	"#ec4899",
	"#14b8a6",
	"#84cc16"
];
function Y(e) {
	if (e.color) return e.color;
	let t = 0;
	for (let n of e.label.toLowerCase()) t = t * 31 + n.charCodeAt(0) | 0;
	return yt[Math.abs(t) % yt.length];
}
function bt(e, t) {
	let n = [];
	for (let r of e) r[0] <= t.to && n.push(r);
	let r = n.filter(([e]) => e >= t.from), i = n.filter(([e]) => e < t.from).pop();
	return i ? [i, ...r] : r;
}
function xt(e, t, n, r = 4) {
	let i = bt(e, t);
	if (!i.length) return null;
	let a = i.map(([, e]) => e), o = Math.min(...a), s = Math.max(...a);
	return (e) => s === o ? n / 2 : Math.round((r + (1 - (e - o) / (s - o)) * (n - 2 * r)) * 10) / 10;
}
function St(e, t, n, r, i = 4) {
	let a = bt(e, t), o = xt(e, t, r, i);
	if (!a.length || !o) return "";
	let s = "";
	for (let [e, r] of a) {
		let i = Math.round(Math.max(0, J(e, t, n)) * 10) / 10;
		s += s ? `H${i}V${o(r)}` : `M${i} ${o(r)}`;
	}
	return `${s}H${n}`;
}
function Ct(e, t = 4, n = 4) {
	let r = [];
	return e.map(([e, i]) => {
		for (let a = 0; a < t; a++) {
			let t = r[a] ??= [];
			if (t.every(([t, r]) => i + n <= t || e >= r + n)) return t.push([e, i]), a;
		}
		return -1;
	});
}
// src/components/shared-styles.ts
var X = o`
  button {
    font: inherit;
    cursor: pointer;
    border-radius: 16px;
    border: 1px solid var(--divider-color, #ccc);
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
    padding: 4px 12px;
    touch-action: manipulation;
  }
  button:hover,
  button:focus-visible {
    border-color: var(--primary-color, #03a9f4);
  }
  button.primary {
    background: var(--primary-color, #03a9f4);
    border-color: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
  }
  button.quiet {
    border-color: transparent;
    color: var(--secondary-text-color);
  }
  button.chip {
    border-style: dashed;
  }
  button:disabled {
    opacity: 0.5;
    cursor: default;
  }
  input,
  textarea,
  select {
    font: inherit;
    padding: 4px 10px;
    border-radius: 8px;
    border: 1px solid var(--divider-color, #ccc);
    background: transparent;
    color: var(--primary-text-color);
    box-sizing: border-box;
  }
  .muted {
    color: var(--secondary-text-color);
  }
  .error {
    color: var(--error-color, #db4437);
  }
`, wt = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_items: { state: !0 },
			_entity: { state: !0 },
			_label: { state: !0 },
			_tag: { state: !0 },
			_general: { state: !0 }
		};
	}
	constructor() {
		super(), this._key = "", this._items = null, this._entity = "", this._label = "", this._tag = "", this._general = !1;
	}
	static {
		this.styles = [X, o`
      :host {
        display: block;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 12px 16px;
      }
      ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      li {
        display: flex;
        gap: 10px;
        align-items: baseline;
        padding: 8px 16px;
        border-top: 1px solid var(--divider-color, #eee);
        cursor: pointer;
      }
      li:hover {
        background: var(--secondary-background-color, #f7f7f7);
      }
      .dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex: none;
      }
      .label {
        font-weight: 500;
      }
      .meta {
        flex: 1;
      }
      .empty {
        padding: 16px;
      }
    `];
	}
	updated() {
		let e = `${this._entity}|${this._label}|${this._tag}|${this._general}`;
		this.hass && e !== this._key && (this._key = e, this.refresh());
	}
	async refresh() {
		this.hass && (this._items = await H(this.hass, {
			entity_ids: this._entity ? [this._entity] : void 0,
			label: this._label || void 0,
			tag: this._tag || void 0,
			general: this._general || void 0,
			limit: 500
		}));
	}
	_filter(e, t) {
		return O`<input
      placeholder=${t}
      aria-label=${t}
      .value=${this[e]}
      @change=${(t) => this[e] = t.target.value.trim()}
    />`;
	}
	render() {
		let e = this.hass;
		return e ? O`<div class="filters">
        ${this._filter("_entity", "Entity id")}
        ${this._filter("_label", "Label")} ${this._filter("_tag", "Tag")}
        <label class="muted">
          <input
            type="checkbox"
            class="general-only"
            .checked=${this._general}
            @change=${(e) => this._general = e.target.checked}
          />
          General only
        </label>
      </div>
      ${this._items === null ? O`<div class="empty muted">Loading…</div>` : this._items.length ? O`<ul>
              ${this._items.map((t) => O`<li
                    @click=${() => this.dispatchEvent(new CustomEvent("show-annotation", {
			detail: { annotation: t },
			bubbles: !0,
			composed: !0
		}))}
                  >
                    <span class="dot" style="background:${Y(t)}"></span>
                    <span class="meta">
                      <span class="label">${t.label}</span>
                      <span class="muted">
                        · ${G(t.start, t.end, e.locale?.language)}
                        ${t.entity_ids.length ? `· ${t.entity_ids.map((t) => U(e, t)).join(", ")}` : "· General"}
                        ${t.tags.length ? `· #${t.tags.join(" #")}` : ""}
                      </span>
                    </span>
                  </li>`)}
            </ul>` : O`<div class="empty muted">No annotations match.</div>`}` : j;
	}
};
customElements.get("annotations-list") || customElements.define("annotations-list", wt);
// src/components/annotations-prompts.ts
var Tt = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_items: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this._items = null, this._busy = /* @__PURE__ */ new Set(), this._error = "";
	}
	static {
		this.styles = [X, o`
      :host {
        display: block;
      }
      .item {
        padding: 12px 16px;
        border-bottom: 1px solid var(--divider-color, #eee);
      }
      .what {
        font-weight: 500;
      }
      .guess {
        margin: 4px 0;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 6px;
      }
      .empty {
        padding: 16px;
      }
      input {
        width: 10em;
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), this._started = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._unsubscribe?.();
	}
	updated() {
		if (this.hass && !this._started) {
			this._started = !0, this.refresh();
			let e = this.hass.connection.subscribeEvents;
			e && e.call(this.hass.connection, () => void this.refresh(), B).then((e) => this._unsubscribe = e).catch(() => void 0);
		}
	}
	async refresh() {
		if (this.hass) {
			try {
				this._items = await Pe(this.hass), this._error = "";
			} catch (e) {
				this._items = this._items ?? [], this._error = e?.message ?? String(e);
			}
			this.dispatchEvent(new CustomEvent("pending-count", {
				detail: { count: this._items.length },
				bubbles: !0,
				composed: !0
			}));
		}
	}
	async _act(e, t) {
		this._busy = new Set(this._busy).add(e);
		try {
			await t(), this._items = (this._items ?? []).filter((t) => t.id !== e), this._error = "";
		} catch (e) {
			this._error = e?.message ?? String(e);
		} finally {
			let t = new Set(this._busy);
			t.delete(e), this._busy = t;
		}
	}
	answer(e, t) {
		return !this.hass || !t.trim() ? Promise.resolve() : this._act(e, () => Fe(this.hass, e, t));
	}
	dismiss(e) {
		return this.hass ? this._act(e, () => Ie(this.hass, e)) : Promise.resolve();
	}
	_renderItem(e) {
		let t = this._busy.has(e.id), n = e.suggestions[0];
		return O`<div class="item" data-id=${e.id}>
      <div class="what">${e.description}</div>
      ${n && n.confidence >= .1 ? O`<div class="guess muted">
            Looks like:
            ${e.suggestions.map((e) => `${e.source === "typical" ? "maybe " : ""}${e.label} (${Math.round(e.confidence * 100)}%)`).join(", ")}
            ${st(e.suggestions).map((e) => O`<div class="why">${e}</div>`)}
          </div>` : j}
      <div class="chips">
        ${e.labels.length ? O`<span class="muted">Label as:</span>` : j}
        ${e.labels.map((n) => O`<button
              class="chip"
              ?disabled=${t}
              @click=${() => this.answer(e.id, n)}
            >
              ${n}
            </button>`)}
        <input
          aria-label="What was it?"
          placeholder="What was it?"
          ?disabled=${t}
          @keydown=${(t) => {
			t.key === "Enter" && this.answer(e.id, t.target.value);
		}}
        />
        <button
          class="quiet dismiss"
          ?disabled=${t}
          @click=${() => this.dismiss(e.id)}
        >
          Dismiss
        </button>
      </div>
    </div>`;
	}
	render() {
		return this._items === null ? O`<div class="empty muted">Loading…</div>` : O`${this._error ? O`<div class="empty error" role="alert">${this._error}</div>` : j}
    ${this._items.length ? this._items.map((e) => this._renderItem(e)) : O`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
	}
};
customElements.get("annotations-prompts") || customElements.define("annotations-prompts", Tt);
// src/components/annotations-settings.ts
var Et = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_watched: { state: !0 },
			_sync: { state: !0 },
			_message: { state: !0 },
			_syncError: { state: !0 },
			_busy: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this._watched = null, this._sync = null, this._message = "", this._syncError = "", this._busy = !1;
	}
	static {
		this.styles = [X, o`
      :host {
        display: block;
        padding: 8px 16px 16px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      td,
      th {
        text-align: left;
        padding: 6px 4px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      input[type="number"] {
        width: 7em;
      }
      section {
        margin-top: 20px;
      }
    `];
	}
	updated() {
		this.hass && !this._started && (this._started = !0, this.refresh());
	}
	async refresh() {
		if (!this.hass) return;
		let e = this.hass, [t, n] = await Promise.all([Le(e), ze(e).catch((e) => (this._syncError = `Could not check sync with Data Points: ${Dt(e)}`, null))]);
		this._watched = t, this._sync = n, n && (this._syncError = "");
	}
	async _set(e, t) {
		this.hass && (this._watched = await Re(this.hass, e, t));
	}
	async syncNow() {
		if (this.hass) {
			this._busy = !0;
			try {
				this._sync = await Be(this.hass), this._syncError = "";
			} catch (e) {
				this._syncError = `Could not sync with Data Points: ${Dt(e)}`;
			} finally {
				this._busy = !1;
			}
		}
	}
	async exportJson() {
		if (!this.hass) return "";
		let e = await Ve(this.hass), t = JSON.stringify({ events: e }, null, 2), n = URL.createObjectURL(new Blob([t], { type: "application/json" })), r = document.createElement("a");
		return r.href = n, r.download = "annotations-datapoints.json", r.click(), setTimeout(() => URL.revokeObjectURL(n), 1e3), this._message = `Exported ${e.length} annotations.`, t;
	}
	_syncLine() {
		let e = this._sync;
		if (!e?.installed && !this._syncError) return j;
		let t = e?.last_checked ? ` · last checked ${Ot(e.last_checked)}` : "";
		return O`<section class="datapoints">
      <h3>Data Points</h3>
      <p class="sync-status" role="status">
        ${this._syncError ? this._syncError : e?.state === "paused" ? "Sync with Data Points paused: Data Points isn't loaded" : e?.state === "limited" ? `New notes sync with Data Points; edits and deletes can't (see the log) · ${e.notes} notes${t}` : `In sync with Data Points · ${e?.notes ?? 0} notes${t}`}
        ${e?.state === "paused" && !this._syncError ? j : O`<button
              class="quiet sync-now"
              ?disabled=${this._busy}
              @click=${() => this.syncNow()}
            >
              Sync now
            </button>`}
      </p>
      ${e?.last_error ? O`<p class="muted">Last problem: ${e.last_error}</p>` : j}
    </section>`;
	}
	render() {
		let e = this.hass;
		if (!e) return j;
		let t = e.user?.is_admin !== !1;
		return O`<section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Prompts, phones,
          quiet hours and the default size are in Settings → Devices & services
          → Annotations → Configure.
        </p>
        ${this._watched === null ? O`<p class="muted">Loading…</p>` : this._watched.length ? O`<table>
                <tr>
                  <th>Entity</th>
                  <th>Ask</th>
                  <th>Smallest change</th>
                </tr>
                ${this._watched.map((n) => O`<tr>
                      <td>${U(e, n.entity_id)}</td>
                      <td>
                        <input
                          type="checkbox"
                          aria-label="Ask about ${U(e, n.entity_id)}"
                          .checked=${n.enabled}
                          ?disabled=${!t}
                          @change=${(e) => this._set(n.entity_id, { enabled: e.target.checked })}
                        />
                      </td>
                      <td>
                        ${kt(e, n.entity_id) ? O`<input
                                type="number"
                                min="0"
                                step="10"
                                placeholder="300"
                                aria-label="Smallest appliance to ask about on ${U(e, n.entity_id)}"
                                .value=${n.min_power == null ? "" : String(n.min_power)}
                                ?disabled=${!t}
                                @change=${(e) => {
			let t = e.target.value;
			this._set(n.entity_id, { min_power: t === "" ? null : Number(t) });
		}}
                              />
                              W` : O`<input
                                type="number"
                                min="1"
                                max="100"
                                placeholder="default"
                                aria-label="Smallest change for ${U(e, n.entity_id)}"
                                .value=${n.min_steps === null ? "" : String(n.min_steps)}
                                ?disabled=${!t}
                                @change=${(e) => {
			let t = e.target.value;
			this._set(n.entity_id, { min_steps: t === "" ? null : Number(t) });
		}}
                              />
                              steps`}
                      </td>
                    </tr>`)}
              </table>` : O`<p class="muted">No entities annotated yet.</p>`}
      </section>
      ${this._syncLine()}
      <section>
        <h3>Export in Data Points' format</h3>
        <p class="muted">
          Every annotation as a Data Points note, as JSON, for moving back to
          Data Points. Annotations already synced keep their Data Points id, so
          nothing is duplicated.
        </p>
        <button
          class="export"
          ?disabled=${!t}
          @click=${() => this.exportJson()}
        >
          Download JSON
        </button>
        ${this._message ? O`<p role="status">${this._message}</p>` : j}
      </section>`;
	}
};
function Dt(e) {
	return e?.message ?? String(e);
}
function Ot(e) {
	let t = Math.round((Date.now() - e) / 6e4);
	if (t < 1) return "just now";
	if (t < 60) return `${t} min ago`;
	let n = Math.round(t / 60);
	return n < 24 ? `${n} h ago` : `${Math.round(n / 24)} d ago`;
}
function kt(e, t) {
	let n = e.states[t]?.attributes ?? {}, r = String(n.unit_of_measurement ?? "").toLowerCase();
	return n.device_class === "power" || r === "w" || r === "kw";
}
customElements.get("annotations-settings") || customElements.define("annotations-settings", Et);
// src/components/annotations-library.ts
var At = {
	gas: "Gas",
	water: "Water",
	electricity: "Electricity"
}, jt = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_library: { state: !0 },
			_renaming: { state: !0 },
			_message: { state: !0 },
			_error: { state: !0 }
		};
	}
	constructor() {
		super(), this._loaded = !1, this._library = null, this._renaming = "", this._message = "", this._error = "";
	}
	static {
		this.styles = [X, o`
      :host {
        display: block;
      }
      .intro,
      .message {
        padding: 12px 16px 0;
      }
      section {
        padding: 8px 16px 12px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      h3 {
        margin: 8px 0;
        font-size: 1em;
        font-weight: 500;
      }
      table {
        width: 100%;
        border-collapse: collapse;
      }
      td {
        padding: 6px 8px 6px 0;
        vertical-align: middle;
      }
      td.count {
        white-space: nowrap;
        width: 3em;
      }
      .label {
        font-weight: 500;
      }
      tr.forgotten .label {
        text-decoration: line-through;
        opacity: 0.6;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        justify-content: flex-end;
      }
      .starters li {
        margin: 2px 0;
      }
      select,
      input {
        max-width: 12em;
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), this._subscribe();
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._unsubscribe?.(), this._unsubscribe = void 0;
	}
	async _subscribe() {
		let e = this.hass?.connection.subscribeEvents;
		if (e && !this._unsubscribe) try {
			this._unsubscribe = await e.call(this.hass.connection, () => void this.reload(), B);
		} catch {}
	}
	updated() {
		this.hass && !this._loaded && (this._loaded = !0, this.reload(), this._subscribe());
	}
	async reload() {
		if (this.hass) try {
			this._library = await Ue(this.hass), this._error = "";
		} catch (e) {
			this._error = e?.message ?? String(e);
		}
	}
	_key(e) {
		return `${e.entity_id}|${e.label.toLowerCase()}`;
	}
	async rename(e, t) {
		if (!this.hass) return;
		let n = t.trim();
		if (this._renaming = "", n && n !== e.label) {
			try {
				let t = await Ye(this.hass, e.label, n, e.entity_id);
				this._message = `${t} annotation${t === 1 ? "" : "s"} now labelled “${n}”.`;
			} catch (e) {
				this._error = e?.message ?? String(e);
			}
			await this.reload();
		}
	}
	async setPrompt(e, t) {
		this.hass && (await Ke(this.hass, e.entity_id, e.label, t === e.prompt_default ? null : t), this._message = t === "ask" ? `A change like “${e.label}” will ask “What was that?”.` : `A change like “${e.label}” will only be suggested, without asking.`, await this.reload());
	}
	async forget(e, t) {
		this.hass && (await Xe(this.hass, e.entity_id, e.label, t), this._message = t ? `“${e.label}” won't be suggested for ${U(this.hass, e.entity_id)}. Its annotations are kept.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	async _showGroup(e) {
		if (!this.hass) return;
		let [t] = await H(this.hass, {
			entity_ids: e.entity_ids,
			label: e.label,
			limit: 1
		});
		t && this.dispatchEvent(new CustomEvent("show-annotation", {
			detail: { annotation: t },
			bubbles: !0,
			composed: !0
		}));
	}
	async forgetGroup(e, t) {
		this.hass && (await Xe(this.hass, [...e.entity_ids].sort().join("+"), e.label, t), this._message = t ? `“${e.label}” won't be suggested for these meters together.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	_renderTogether(e) {
		let t = this.hass;
		return O`<section class="together">
      <h3>Changes together</h3>
      <div class="muted">
        Labels you gave to several meters at once. A new change on the same
        meters is compared with all of them together.
      </div>
      <table>
        ${e.map((e) => O`<tr class=${e.forgotten ? "forgotten" : ""}>
              <td class="count">×${e.count}</td>
              <td>
                <span class="label">${e.label}</span>
                <span class="muted">
                  ·
                  ${e.entity_ids.map((e) => U(t, e)).join(" + ")}</span
                >
                <div class="muted">
                  ${e.typical} · last
                  ${new Date(e.last).toLocaleDateString(t.locale?.language)}
                  ${e.forgotten ? " · not suggested" : ""}
                </div>
              </td>
              <td>
                <div class="actions">
                  <button class="quiet" @click=${() => this._showGroup(e)}>
                    Show
                  </button>
                  <button
                    class="quiet forget"
                    @click=${() => this.forgetGroup(e, !e.forgotten)}
                  >
                    ${e.forgotten ? "Suggest again" : "Don't suggest"}
                  </button>
                </div>
              </td>
            </tr>`)}
      </table>
    </section>`;
	}
	async _show(e) {
		if (!this.hass) return;
		let [t] = await H(this.hass, {
			entity_ids: [e.entity_id],
			label: e.label,
			limit: 1
		});
		t && this.dispatchEvent(new CustomEvent("show-annotation", {
			detail: { annotation: t },
			bubbles: !0,
			composed: !0
		}));
	}
	_row(e, t) {
		let n = this.hass, r = this._key(e), i = t.filter((t) => t !== e);
		return O`<tr class=${e.forgotten ? "forgotten" : ""} data-key=${r}>
      <td class="count">×${e.count}</td>
      <td>
        ${this._renaming === r ? O`<input
              name="rename"
              aria-label="New label"
              .value=${e.label}
              @keydown=${(t) => {
			t.key === "Enter" && this.rename(e, t.target.value), t.key === "Escape" && (this._renaming = "");
		}}
              @blur=${(t) => void this.rename(e, t.target.value)}
            />` : O`<span class="label">${e.label}</span>`}
        <div class="muted">
          ${e.typical || "no measurements yet"} · last
          ${new Date(e.last).toLocaleDateString(n.locale?.language)}
          ${e.forgotten ? " · not suggested" : ""}
        </div>
      </td>
      <td>
        <div class="actions">
          <button class="quiet" @click=${() => this._show(e)}>Show</button>
          <button class="quiet" @click=${() => this._renaming = r}>
            Rename
          </button>
          ${i.length ? O`<select
                aria-label="Merge ${e.label} into"
                @change=${(t) => {
			let n = t.target, r = n.value;
			n.value = "", r && confirm(`Relabel every “${e.label}” here as “${r}”?`) && this.rename(e, r);
		}}
              >
                <option value="">Merge into…</option>
                ${i.map((e) => O`<option value=${e.label}>${e.label}</option>`)}
              </select>` : j}
          ${e.prompt && !e.forgotten ? O`<select
                class="prompt"
                aria-label="When a change looks like ${e.label}"
                .value=${e.prompt}
                @change=${(t) => void this.setPrompt(e, t.target.value)}
              >
                <option value="ask">Ask when seen</option>
                <option value="suggest">Just suggest</option>
              </select>` : j}
          <button
            class="quiet forget"
            @click=${() => this.forget(e, !e.forgotten)}
          >
            ${e.forgotten ? "Suggest again" : "Don't suggest"}
          </button>
        </div>
      </td>
    </tr>`;
	}
	render() {
		let e = this.hass;
		if (!e) return j;
		let t = this._library;
		if (!t) return O`<div class="intro muted">${this._error || "Loading…"}</div>`;
		let n = /* @__PURE__ */ new Map();
		for (let e of t.known) n.set(e.entity_id, [...n.get(e.entity_id) ?? [], e]);
		let r = [...new Set(t.starters.map((e) => e.family))];
		return O`
      <div class="intro muted">
        Known changes are learned from your annotations. New changes are
        compared with them to suggest what they were. Nothing is saved until you
        choose a label.
      </div>
      ${this._message ? O`<div class="message" role="status">${this._message}</div>` : j}
      ${this._error ? O`<div class="message error" role="alert">${this._error}</div>` : j}
      ${t.together?.length ? this._renderTogether(t.together) : j}
      ${n.size ? [...n].map(([t, n]) => O`<section>
                <h3>${U(e, t)}</h3>
                <table>
                  ${n.map((e) => this._row(e, n))}
                </table>
              </section>`) : O`<section class="muted">
            No known changes yet. Annotate a change on the timeline and it
            appears here.
          </section>`}
      ${r.length ? O`<section class="starters">
            <h3>Starter guesses</h3>
            <div class="muted">
              Typical changes suggested as “maybe …” until you have your own.
            </div>
            ${r.map((e) => O`<h3>${At[e]}</h3>
                  <ul>
                    ${t.starters.filter((t) => t.family === e).map((e) => O`<li>
                            ${e.label} <span class="muted">${e.typical}</span>
                          </li>`)}
                  </ul>`)}
            ${t.starters_together?.length ? O`<h3>Together</h3>
                  <ul>
                    ${t.starters_together.map((e) => O`<li>
                          ${e.label} <span class="muted">${e.typical}</span>
                        </li>`)}
                  </ul>` : j}
          </section>` : j}
    `;
	}
};
customElements.get("annotations-library") || customElements.define("annotations-library", jt);
// src/components/annotation-chart.ts
var Z = 72, Mt = 36, Nt = 6.2, Pt = 12, Ft = 16, It = class extends R {
	static {
		this.properties = {
			entityId: { attribute: "entity-id" },
			range: { attribute: !1 },
			points: { attribute: !1 },
			annotations: { attribute: !1 },
			general: { attribute: !1 },
			lane: {
				type: Boolean,
				reflect: !0
			},
			highlight: { attribute: !1 },
			changes: { attribute: !1 },
			names: { attribute: !1 },
			_drag: { state: !0 },
			_width: { state: !0 }
		};
	}
	constructor() {
		super(), this.entityId = "", this.range = {
			from: 0,
			to: 1
		}, this.points = [], this.annotations = [], this.general = [], this.lane = !1, this.highlight = null, this.changes = [], this._drag = null, this._width = 600;
	}
	static {
		this.styles = o`
    :host {
      display: block;
      position: relative;
    }
    svg {
      display: block;
      width: 100%;
      height: ${Z}px;
      cursor: crosshair;
      /* Vertical swipes still scroll the page; horizontal ones select. */
      touch-action: pan-y;
      user-select: none;
    }
    .line {
      fill: none;
      stroke: var(--primary-text-color, #333);
      stroke-opacity: 0.75;
      stroke-width: 1.5;
    }
    .band {
      cursor: pointer;
    }
    .band:focus-visible,
    g[data-change]:focus-visible .change {
      outline: none;
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 3;
      stroke-opacity: 1;
      stroke-dasharray: none;
    }
    g[data-change]:focus-visible {
      outline: none;
    }
    :host([lane]) svg {
      height: ${Mt}px;
    }
    .band-label {
      font-size: 11px;
      fill: var(--primary-text-color, #333);
      pointer-events: none;
    }
    .general {
      pointer-events: none;
    }
    .change {
      cursor: pointer;
      fill: var(--warning-color, #ff9800);
      fill-opacity: 0.08;
      stroke: var(--warning-color, #ff9800);
      stroke-dasharray: 4 3;
    }
    .change.group {
      stroke-width: 2;
      fill-opacity: 0.14;
    }
    .change.g0 {
      stroke: #1e88e5;
      fill: #1e88e5;
    }
    .change.g1 {
      stroke: #8e24aa;
      fill: #8e24aa;
    }
    .change.g2 {
      stroke: #00897b;
      fill: #00897b;
    }
    .change.g3 {
      stroke: #e53935;
      fill: #e53935;
    }
    .change.g4 {
      stroke: #6d4c41;
      fill: #6d4c41;
    }
    .change.g5 {
      stroke: #3949ab;
      fill: #3949ab;
    }
    .change.outline {
      pointer-events: none;
    }
    .hit {
      fill: transparent;
      cursor: pointer;
    }
    .change-label,
    .band-label {
      fill: var(--secondary-text-color, #666);
      font-size: 11px;
      pointer-events: none;
      /* A halo keeps labels readable over the line and the bands. */
      paint-order: stroke;
      stroke: var(--card-background-color, #fff);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .band-label {
      fill: var(--primary-text-color, #222);
      font-weight: 500;
    }
    .selection {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.25;
      stroke: var(--primary-color, #03a9f4);
    }
    .empty {
      fill: var(--secondary-text-color);
      font-size: 12px;
    }
  `;
	}
	connectedCallback() {
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._observer = new ResizeObserver((e) => {
			let t = Math.round(e[0]?.contentRect.width ?? 0);
			t > 0 && t !== this._width && (this._width = t);
		}), this._observer.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._observer?.disconnect();
	}
	_x(e) {
		let t = e.currentTarget.getBoundingClientRect(), n = t.width ? this._width / t.width : 1;
		return (e.clientX - t.left) * n;
	}
	_down(e) {
		if (e.button !== 0 || e.target.closest?.("[data-annotation], [data-change]")) return;
		e.currentTarget.setPointerCapture?.(e.pointerId);
		let t = this._x(e);
		this._drag = {
			x0: t,
			x1: t
		};
	}
	_move(e) {
		this._drag &&= {
			...this._drag,
			x1: this._x(e)
		};
	}
	_up(e) {
		if (!this._drag) return;
		let t = {
			...this._drag,
			x1: this._x(e)
		};
		this._drag = null;
		let { start: n, end: r } = ht(t.x0, t.x1, this.range, this._width), i = r === null ? this._changeAt(t.x1) : void 0;
		i ? this._annotateChange(i, e) : this.dispatchEvent(new CustomEvent("annotate", {
			detail: {
				entityId: this.entityId,
				start: n,
				end: r
			},
			bubbles: !0,
			composed: !0
		}));
	}
	_hitBox(e) {
		let { x: t, w: n } = this._band(e.start_ms, e.end_ms), r = Math.max(Ft, n);
		return {
			x: t - (r - n) / 2,
			w: r
		};
	}
	_changeAt(e) {
		let t, n = Infinity;
		for (let r of this.changes) {
			let { x: i, w: a } = this._hitBox(r);
			e >= i && e <= i + a && a < n && (t = r, n = a);
		}
		return t;
	}
	_edit(e, t) {
		t.stopPropagation(), this.dispatchEvent(new CustomEvent("edit-annotation", {
			detail: { annotation: e },
			bubbles: !0,
			composed: !0
		}));
	}
	_annotateChange(e, t) {
		t.stopPropagation(), this.dispatchEvent(new CustomEvent("annotate", {
			detail: {
				entityId: this.entityId,
				start: e.start_ms,
				end: e.end_ms > e.start_ms ? e.end_ms : null,
				amount: e.amount ?? e.change ?? null,
				group: e.group,
				suggestions: e.group ? e.suggestions : void 0
			},
			bubbles: !0,
			composed: !0
		}));
	}
	_band(e, t) {
		let n = J(e, this.range, this._width), r = t === null ? n : J(t, this.range, this._width);
		return {
			x: n,
			w: Math.max(3, r - n)
		};
	}
	_labelSpan(e, t, n) {
		let r = this._band(e, t), i = Math.max(0, r.x), a = Math.min(this._width, r.x + r.w) - i, o = n.length * Nt, s = i + Math.max(6, a), c = i + 3 + o > this._width && i > this._width / 2;
		return {
			atEnd: c,
			span: c ? [s - 3 - o, s - 3] : [i + 3, i + 3 + o],
			x: c ? s - 3 : i + 3
		};
	}
	_labels() {
		let e = this.annotations.map((e) => ({
			a: e,
			...this._labelSpan(e.start, e.end, e.label)
		})), t = this._changeTexts().map((e) => ({
			...e,
			...this._labelSpan(e.c.start_ms, e.c.end_ms, e.text)
		})), n = Ct([...e.map((e) => e.span), ...t.map((e) => e.span)]);
		return {
			bands: e.map((e, t) => ({
				...e,
				line: n[t]
			})),
			changes: t.map((t, r) => ({
				...t,
				line: n[e.length + r]
			}))
		};
	}
	_changeTexts() {
		return this.changes.map((e) => {
			let t = e.suggestions[0], n = t ? `${t.source === "typical" ? "maybe " : ""}${t.label}?` : "?", r = e.group, i = r ? r.parts.filter((e) => e.entity_id !== this.entityId).map((e) => this.names?.[e.entity_id] ?? e.entity_id) : [];
			return r && (n = `${n} (with ${i.join(", ")})`), {
				c: e,
				text: n
			};
		});
	}
	_general(e) {
		return this.general.map((t) => {
			let n = Y(t);
			if (t.end === null) {
				let r = J(t.start, this.range, this._width);
				return k`<line class="general" data-general=${t.id} x1=${r} x2=${r} y1="0" y2=${e}
          stroke=${n} stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 2"><title>${t.label}</title></line>`;
			}
			let { x: r, w: i } = this._band(t.start, t.end);
			return k`<rect class="general" data-general=${t.id} x=${r} y="0" width=${i} height=${e}
        fill=${n} fill-opacity="0.08"><title>${t.label}</title></rect>`;
		});
	}
	render() {
		let e = this._width, t = this.lane ? Mt : Z;
		if (this.lane) return this._renderLane(e, t);
		let n = St(this.points, this.range, e, Z), r = xt(this.points, this.range, Z), i = this._drag, a = this._labels();
		return O`<svg
      viewBox="0 0 ${e} ${Z}"
      preserveAspectRatio="none"
      role="group"
      aria-label=${`${this.names?.[this.entityId] ?? this.entityId} history. Drag across it to annotate a span, or tap for a moment.`}
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => this._drag = null}
    >
      ${this._general(t)}
      ${this.annotations.map((e) => {
			let { x: t, w: n } = this._band(e.start, e.end);
			return k`<rect class="band" data-annotation=${e.id} x=${t} y="0" width=${n} height=${Z}
          fill=${Y(e)} fill-opacity="0.22" stroke=${Y(e)} stroke-opacity="0.6"
          tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${G(e.start, e.end)}`}
          @click=${(t) => this._edit(e, t)}
          @keydown=${(t) => Q(t, () => this._edit(e, t))}
          ><title>${e.label}</title></rect>`;
		})}
      ${a.changes.map(({ c: e, text: t, line: n, atEnd: i, x: a }) => {
			let { x: o, w: s } = this._band(e.start_ms, e.end_ms), c = this._hitBox(e), l = e.suggestions[0], u = e.group, d = 1, f = 70;
			if (e.kind === "on_off" && r && e.base !== void 0 && e.step !== void 0) {
				let t = r(e.base), n = r(e.base + e.step);
				d = Math.min(t, n), f = Math.max(4, Math.abs(t - n));
			}
			let p = e.kind === "on_off", ee = u ? `group g${u.index}` : "", m = `What was this? ${G(e.start_ms, e.end_ms > e.start_ms ? e.end_ms : null)}${l ? `, ${t}` : ""}`;
			return k`<g data-change=${e.start_ms} data-group=${u ? u.index : ""}
          tabindex="0" role="button" aria-label=${m}
          @click=${(t) => this._annotateChange(e, t)}
          @keydown=${(t) => Q(t, () => this._annotateChange(e, t))}>
          <rect class="change ${p ? "" : "outline"} ${ee}" x=${o} y=${d} width=${Math.max(6, s)} height=${f}></rect>
          <rect class="hit" x=${c.x} y=${p ? d : 0} width=${c.w} height=${p ? f : 16}>
            <title>What was this? ${l ? `Looks like ${l.label}` : ""}</title>
          </rect>
          ${n < 0 ? j : k`<text class="change-label" x=${a}
            text-anchor=${i ? "end" : "start"} y=${11 + Pt * n}>${t}</text>`}
        </g>`;
		})}
      ${a.bands.map(({ a: e, line: t, atEnd: n, x: r }) => t < 0 ? j : k`<text class="band-label" x=${r} text-anchor=${n ? "end" : "start"}
              y=${11 + Pt * t}>${e.label}</text>`)}
      ${this.highlight ? (() => {
			let { x: e, w: t } = this._band(this.highlight.start, this.highlight.end);
			return k`<rect class="selection" x=${e} y="0" width=${t} height=${Z}></rect>`;
		})() : j}
      ${n ? k`<path class="line" d=${n}></path>` : k`<text class="empty" x="8" y=${Z / 2}>No numeric history in this period</text>`}
      ${i ? k`<rect class="selection" x=${Math.min(i.x0, i.x1)} y="0"
            width=${Math.max(1, Math.abs(i.x1 - i.x0))} height=${Z}></rect>` : j}
    </svg>`;
	}
	_renderLane(e, t) {
		let n = this._drag;
		return O`<svg
      viewBox="0 0 ${e} ${t}"
      preserveAspectRatio="none"
      role="img"
      aria-label="General annotations, on no entity. Drag to add one for a span; tap for a moment."
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => this._drag = null}
    >
      ${this.annotations.map((e) => {
			let { x: n, w: r } = this._band(e.start, e.end);
			return k`<g>
          <rect class="band" data-annotation=${e.id} x=${n} y="4" width=${r} height=${t - 8} rx="3"
            fill=${Y(e)} fill-opacity="0.35" stroke=${Y(e)} stroke-opacity="0.8"
            tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${G(e.start, e.end)}`}
            @click=${(t) => this._edit(e, t)}
            @keydown=${(t) => Q(t, () => this._edit(e, t))}
            ><title>${e.label}</title></rect>
          ${e.end === null ? k`<text class="band-label" x=${n + 6} y=${t / 2 + 4}>${e.label}</text>` : r > e.label.length * Nt + 6 ? k`<text class="band-label" x=${n + 4} y=${t / 2 + 4}>${e.label}</text>` : j}
        </g>`;
		})}
      ${this.highlight ? (() => {
			let { x: e, w: n } = this._band(this.highlight.start, this.highlight.end);
			return k`<rect class="selection" x=${e} y="0" width=${n} height=${t}></rect>`;
		})() : j}
      ${n ? k`<rect class="selection" x=${Math.min(n.x0, n.x1)} y="0"
            width=${Math.max(1, Math.abs(n.x1 - n.x0))} height=${t}></rect>` : j}
    </svg>`;
	}
};
function Q(e, t) {
	(e.key === "Enter" || e.key === " ") && (e.preventDefault(), t());
}
customElements.get("annotation-chart") || customElements.define("annotation-chart", It);
// src/components/annotation-editor.ts
var Lt = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			draft: { attribute: !1 },
			labels: { attribute: !1 },
			candidates: { attribute: !1 },
			_label: { state: !0 },
			_tags: { state: !0 },
			_note: { state: !0 },
			_start: { state: !0 },
			_end: { state: !0 },
			_entities: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_snapped: { state: !0 },
			_guesses: { state: !0 }
		};
	}
	constructor() {
		super(), this._guessFor = "", this._amount = null, this._parts = void 0, this._loadedFor = null, this.labels = [], this.candidates = [], this._label = "", this._tags = "", this._note = "", this._start = 0, this._end = null, this._entities = [], this._busy = !1, this._error = "", this._snapped = "", this._guesses = [];
	}
	static {
		this.styles = [X, o`
      :host {
        display: block;
        padding: 12px 16px;
        border-top: 1px solid var(--divider-color, #e0e0e0);
        background: var(--secondary-background-color, #f7f7f7);
      }
      .grid {
        display: grid;
        gap: 8px;
        grid-template-columns: 1fr;
      }
      @media (min-width: 640px) {
        .grid {
          grid-template-columns: 1fr 1fr;
        }
        .wide {
          grid-column: 1 / -1;
        }
      }
      label {
        display: grid;
        gap: 4px;
        font-size: 0.9em;
      }
      .chips,
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .actions {
        margin-top: 10px;
      }
      .spacer {
        flex: 1;
      }
      textarea {
        min-height: 3em;
      }
      fieldset.entities {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        border: none;
        padding: 0;
        margin: 0;
      }
      fieldset.entities legend {
        padding: 0 8px 0 0;
        float: left;
      }
      input.attach {
        width: 12em;
      }
      label.check {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .guess {
        border-style: solid;
        border-color: var(--primary-color, #03a9f4);
      }
      .guess .pct {
        opacity: 0.7;
        font-size: 0.85em;
      }
    `];
	}
	willUpdate() {
		this.draft || (this._loadedFor = null), this.draft && this.draft !== this._loadedFor && (this._loadedFor = this.draft, this._label = this.draft.label, this._tags = this.draft.tags.join(", "), this._note = this.draft.note, this._start = this.draft.start, this._end = this.draft.end, this._entities = [...this.draft.entity_ids], this._amount = this.draft.amount ?? null, this._parts = this.draft.parts, this._error = "", this._snapped = "", this._guesses = [], this._guessFor = "");
	}
	updated() {
		this._loadGuesses();
	}
	async _loadGuesses() {
		if (!this.hass || !this.draft || this.draft.id || !this._entities.length) return;
		let e = `${this._entities.join(",")}|${this._start}|${this._end}|${this._amount}`;
		if (e === this._guessFor) return;
		this._guessFor = e;
		let t = this.draft;
		if (t.suggestions?.length && this._start === t.start && this._end === t.end && [...this._entities].sort().join() === [...t.entity_ids].sort().join()) this._guesses = t.suggestions;
		else try {
			let t = this._entities.length > 1 && this._end !== null ? await Je(this.hass, this._entities, this._start, this._end) : [];
			t.length || (t = await We(this.hass, this._entities[0], this._start, this._end, this._amount)), e === this._guessFor && (this._guesses = t);
		} catch {
			this._guesses = [];
		}
	}
	_emit(e, t = {}) {
		this.dispatchEvent(new CustomEvent(e, {
			detail: t,
			bubbles: !0,
			composed: !0
		}));
	}
	async save() {
		if (this.hass) {
			if (!this._label.trim()) this._error = "Add a label first.";
			else {
				this._busy = !0;
				try {
					let e = await Ae(this.hass, {
						id: this.draft?.id,
						start: this._start,
						end: this._end,
						label: this._label,
						note: this._note,
						tags: rt(this._tags),
						entity_ids: this._entities,
						amount: this._amount,
						parts: this._start === this.draft?.start && this._end === this.draft?.end ? this._parts : void 0
					});
					this._emit("saved", { annotation: e });
				} catch (e) {
					this._error = e?.message ?? String(e);
				} finally {
					this._busy = !1;
				}
			}
		}
	}
	async remove() {
		let e = this.draft?.id;
		if (this.hass && e && confirm(`Delete "${this.draft?.label}"?`)) {
			this._busy = !0;
			try {
				await je(this.hass, e), this._emit("deleted", { id: e });
			} catch (e) {
				this._error = e?.message ?? String(e);
			} finally {
				this._busy = !1;
			}
		}
	}
	async snap() {
		if (!this.hass || !this._entities.length) return;
		let e = this._entities[0], t = this._end ?? this._start + 18e5, n = this._end === null ? this._start - 18e5 : this._start;
		try {
			let [r] = await Ne(this.hass, e, n, t);
			if (!r) {
				this._snapped = "No clear change in that span.";
				return;
			}
			this._start = r.start_ms, this._end = r.end_ms > r.start_ms ? r.end_ms : null;
			let i = r.amount ?? r.change;
			r.amount !== void 0 && (this._amount = r.amount), this._snapped = r.kind === "on_off" && r.step !== void 0 ? `Snapped to one appliance's on and off: ${ot(r.step, W(this.hass, e))} for ${Math.round((r.end_ms - r.start_ms) / 6e4)} min.` : i === void 0 ? `Snapped to the ${r.kind}.` : `Snapped to the ${r.kind}: ${$e(i, W(this.hass, e))}.`;
		} catch (e) {
			this._snapped = e?.message ?? String(e);
		}
	}
	attach(e) {
		let t = e.trim();
		t && this.hass?.states[t] && !this._entities.includes(t) && (this._entities = [...this._entities, t]);
	}
	_partText(e) {
		let t = this._parts?.[e];
		if (!this.hass || !t || t.amount === null) return "";
		let n = W(this.hass, e);
		if (/^k?W$/.test(n) && t.end_ms > t.start_ms) {
			let e = (t.end_ms - t.start_ms) / 36e5;
			return ` · ${ot(t.amount / e, n)}`;
		}
		return ` · ${$e(t.amount, n)}`;
	}
	render() {
		let e = this.hass;
		if (!e || !this.draft) return j;
		let t = !!this.draft.id;
		return O`<form
      @submit=${(e) => {
			e.preventDefault(), this.save();
		}}
      @keydown=${(e) => {
			e.key === "Escape" && (e.stopPropagation(), this._emit("cancel"));
		}}
    >
      <div class="muted">
        ${t ? "Edit" : "New"}
        ${this._entities.length ? "annotation" : "general annotation"} ·
        ${G(this._start, this._end, e.locale?.language)}
      </div>
      <div class="grid">
        <label class="wide"
          >What happened?
          <input
            name="label"
            autofocus
            maxlength="64"
            .value=${this._label}
            @input=${(e) => this._label = e.target.value}
          />
        </label>
        ${this._guesses.length ? O`<div class="chips wide guesses">
              <span class="muted">Looks like:</span>
              ${this._guesses.map((e) => O`<button
                    type="button"
                    class="chip guess"
                    title=${e.why ?? ""}
                    @click=${() => this._label = e.label}
                  >
                    ${e.source === "typical" ? "maybe " : ""}${e.label}
                    <span class="pct">${Math.round(e.confidence * 100)}%</span>
                  </button>`)}
              ${st(this._guesses).map((e) => O`<span class="muted why">${e}</span>`)}
            </div>` : j}
        ${this.labels.length ? O`<div class="chips wide">
              <span class="muted">Label as:</span>
              ${this.labels.slice(0, 10).map((e) => O`<button
                      type="button"
                      class="chip"
                      @click=${() => this._label = e}
                    >
                      ${e}
                    </button>`)}
            </div>` : j}
        <label
          >Start
          <input
            type="datetime-local"
            .value=${it(this._start)}
            @change=${(e) => {
			let t = at(e.target.value);
			t !== null && (this._start = t);
		}}
          />
        </label>
        <label
          >End (empty for a moment)
          <input
            type="datetime-local"
            .value=${this._end === null ? "" : it(this._end)}
            @change=${(e) => this._end = at(e.target.value)}
          />
        </label>
        <label
          >Tags
          <input
            name="tags"
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e) => this._tags = e.target.value}
          />
        </label>
        <fieldset class="wide entities">
          <legend class="muted">On</legend>
          ${[...this._entities, ...this.candidates.filter((e) => !this._entities.includes(e))].map((t) => O`<label class="check">
                <input
                  type="checkbox"
                  .checked=${this._entities.includes(t)}
                  @change=${(e) => {
			let n = e.target.checked;
			this._entities = n ? [...this._entities, t] : this._entities.filter((e) => e !== t);
		}}
                />
                ${U(e, t)}${this._partText(t)}
              </label>`)}
          <input
            class="attach"
            list="annotation-editor-entities"
            placeholder="+ entity"
            aria-label="Attach an entity"
            @change=${(e) => {
			let t = e.target;
			this.attach(t.value), t.value = "";
		}}
          />
          <datalist id="annotation-editor-entities">
            ${Object.keys(e.states).filter((e) => !this._entities.includes(e)).sort().map((t) => O`<option value=${t}>${U(e, t)}</option>`)}
          </datalist>
          ${this._entities.length ? j : O`<span class="muted general-hint"
                >General: on no entity, shown across every chart.</span
              >`}
        </fieldset>
        <label class="wide"
          >Note
          <textarea
            name="note"
            .value=${this._note}
            @input=${(e) => this._note = e.target.value}
          ></textarea>
        </label>
      </div>
      ${this._error ? O`<div class="error" role="alert">${this._error}</div>` : j}
      ${this._snapped ? O`<div class="muted">${this._snapped}</div>` : j}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        ${this._entities.length ? O`<button
              type="button"
              @click=${() => this.snap()}
              ?disabled=${this._busy}
            >
              Snap to change
            </button>` : j}
        <button
          type="button"
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
        <span class="spacer"></span>
        ${t ? O`<button
              type="button"
              class="quiet error"
              @click=${() => this.remove()}
              ?disabled=${this._busy}
            >
              Delete
            </button>` : j}
      </div>
    </form>`;
	}
};
customElements.get("annotation-editor") || customElements.define("annotation-editor", Lt);
// src/components/annotations-timeline.ts
var Rt = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			entities: { attribute: !1 },
			hours: { type: Number },
			range: { attribute: !1 },
			_annotations: { state: !0 },
			_history: { state: !0 },
			_added: { state: !0 },
			_removed: { state: !0 },
			_draft: { state: !0 },
			_labels: { state: !0 },
			_adding: { state: !0 },
			_loading: { state: !0 },
			_changes: { state: !0 },
			_showChanges: { state: !0 },
			_editorAt: { state: !0 },
			_addError: { state: !0 }
		};
	}
	constructor() {
		super(), this._loadedKey = "", this._order = [], this._subscribed = !1, this._laneWidth = 1e3, this._openedEditor = !1, this.entities = null, this.hours = 24, this.range = q(24 * K, Date.now()), this._annotations = [], this._history = {}, this._added = [], this._removed = [], this._draft = null, this._labels = [], this._adding = !1, this._loading = !1, this._changes = {}, this._showChanges = !0, this._editorAt = null, this._addError = "";
	}
	static {
		this.styles = [X, o`
      :host {
        display: block;
        container-type: inline-size;
      }
      nav {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
      }
      nav .range {
        flex: 1 1 12em;
        text-align: center;
        font-weight: 500;
      }
      .steps {
        display: flex;
        gap: 6px;
      }
      /* In a card or on a phone: the period on its own line, the buttons
       * on one line under it. */
      @container (max-width: 600px) {
        nav .range {
          order: -1;
          flex-basis: 100%;
          text-align: left;
        }
        .steps {
          margin-left: auto;
        }
      }
      nav button[aria-pressed="true"] {
        border-color: var(--primary-color);
        color: var(--primary-color);
      }
      .lane {
        /* Lined up with the charts below, which sit inside 16px padding. */
        display: block;
        width: calc(100% - 32px);
        margin: 0 16px;
        height: 40px;
        overflow: visible;
      }
      .lane text {
        font-size: 11px;
        fill: var(--primary-text-color);
        pointer-events: none;
      }
      .lane rect {
        cursor: pointer;
      }
      .lane g:focus-visible {
        outline: none;
      }
      .lane g:focus-visible rect {
        stroke: var(--primary-color, #03a9f4);
        stroke-width: 2;
      }
      .row {
        padding: 4px 16px 8px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      .row header {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 0.9em;
      }
      .row header .name {
        flex: 1;
      }
      .general-row header .name {
        flex: none;
        font-weight: 500;
      }
      .general-row header .hint {
        flex: 1;
      }
      .add {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 8px 16px;
        align-items: center;
      }
      .add button {
        white-space: nowrap;
      }
      .add input {
        flex: 1;
      }
      .empty {
        padding: 16px;
      }
      .rows {
        display: flex;
        flex-direction: column;
      }
      [hidden] {
        display: none !important;
      }
      .axis {
        font-size: 11px;
        fill: var(--secondary-text-color);
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), this._subscribed = !1, typeof ResizeObserver < "u" && (this._laneObserver = new ResizeObserver((e) => {
			let t = Math.round((e[0]?.contentRect.width ?? 0) - 32);
			t > 0 && t !== this._laneWidth && (this._laneWidth = t, this.requestUpdate());
		}), this._laneObserver.observe(this)), this.entities || this._loadRows();
	}
	_loadRows() {
		try {
			let e = JSON.parse(window.localStorage.getItem(Vt) ?? "null");
			if (!e) return;
			this._added = e.added ?? [], this._removed = e.removed ?? [], this._order = e.order ?? [];
		} catch {}
	}
	_saveRows() {
		if (!this.entities) try {
			window.localStorage.setItem(Vt, JSON.stringify({
				added: this._added,
				removed: this._removed,
				order: this._order.slice(-50)
			}));
		} catch {}
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._laneObserver?.disconnect(), this._unsubscribe?.(), this._unsubscribe = void 0;
	}
	willUpdate(e) {
		let t = e.has("range") && e.get("range") !== void 0;
		e.has("hours") && !t && this.hours && (this.range = q(this.hours * K, Date.now()));
	}
	updated() {
		if (this._openedEditor && this._draft && (this._openedEditor = !1, this._focusEditor()), !this.hass) return;
		this._subscribed || (this._subscribed = !0, this._subscribe());
		let e = `${this.range.from}|${this.range.to}|${this.rows().join(",")}`;
		e !== this._loadedKey && (this._loadedKey = e, this.reload());
	}
	async _subscribe() {
		let e = this.hass?.connection.subscribeEvents;
		if (e) try {
			this._unsubscribe = await e.call(this.hass.connection, () => {
				this._loadedKey = "", this.reload();
			}, B);
		} catch {}
	}
	async _focusEditor() {
		let e = this.renderRoot.querySelector("annotation-editor");
		e && (await e.updateComplete, e.scrollIntoView?.({
			block: "nearest",
			behavior: "smooth"
		}), e.shadowRoot?.querySelector("input[name=label]")?.focus({ preventScroll: !0 }));
	}
	rows() {
		if (this.entities) return this.entities;
		let e = vt(_t(this._annotations), this._added, this._removed), t = e.filter((e) => !this._order.includes(e));
		return t.length && (this._order = [...this._order, ...t], this._saveRows()), e.sort((e, t) => this._order.indexOf(e) - this._order.indexOf(t));
	}
	async reload() {
		if (!this.hass) return;
		let e = this.hass, { from: t, to: n } = this.range;
		this._loading = !0;
		try {
			let [r, i] = await Promise.all([H(e, {
				start_ms: Math.floor(t),
				end_ms: Math.ceil(n),
				entity_ids: this.entities ?? void 0,
				include_general: this.entities ? !0 : void 0,
				limit: 2e3
			}), Me(e).catch(() => ({
				labels: [],
				tags: []
			}))]);
			this._annotations = r, this._labels = i.labels;
			let a = this.rows();
			this._history = await He(e, a, t, n).catch(() => ({}));
		} finally {
			this._loading = !1;
		}
		this._loadChanges();
	}
	async _loadChanges() {
		let e = this.hass, { from: t, to: n } = this.range;
		if (!e || !this._showChanges || n - t > 6912e5) {
			this._changes = {};
			return;
		}
		let r = this.rows(), i = Math.min(n, Date.now()), [a, o] = await Promise.all([Promise.all(r.map((n) => Ge(e, n, t, i).catch(() => []))), qe(e, r, t, i).catch(() => [])]);
		this._changes = Ht(Object.fromEntries(r.map((e, t) => [e, a[t]])), o);
	}
	_labelsFor(e) {
		if (!e) return this._labels;
		let t = new Set(this._annotations.filter((t) => t.entity_ids.includes(e)).map((e) => e.label.toLowerCase())), n = this._labels.filter((e) => t.has(e.toLowerCase()));
		return n.length ? n : this._labels;
	}
	setRange(e) {
		this.range = e;
	}
	_period(e) {
		this.range = q(e, Date.now());
	}
	_onAnnotate(e) {
		this._editorAt = e.detail.entityId, this._openedEditor = !0;
		let { entityId: t, start: n, end: r, amount: i, group: a, suggestions: o } = e.detail;
		if (!t) {
			this._draft = {
				start: n,
				end: r,
				label: "",
				note: "",
				tags: [],
				entity_ids: []
			};
			return;
		}
		if (a) {
			let e = a.parts[0];
			this._draft = {
				start: a.start_ms,
				end: a.end_ms > a.start_ms ? a.end_ms : null,
				label: "",
				note: "",
				tags: [],
				entity_ids: a.parts.map((e) => e.entity_id),
				amount: e?.amount ?? null,
				parts: Object.fromEntries(a.parts.map((e) => [e.entity_id, {
					amount: e.amount,
					start_ms: e.start_ms,
					end_ms: e.end_ms
				}])),
				suggestions: o
			};
			return;
		}
		let s = this.hass, c = this._history[t] ?? [], l = i ?? (s && r !== null && Ze(s, t) ? nt(c, n, r) : null);
		this._draft = {
			start: n,
			end: r,
			label: "",
			note: "",
			tags: [],
			entity_ids: [t],
			amount: l
		};
	}
	_newAnnotation(e) {
		this._editorAt = e, this._openedEditor = !0, this._draft = {
			start: Math.round(Math.min(Date.now(), this.range.to)),
			end: null,
			label: "",
			note: "",
			tags: [],
			entity_ids: [e],
			amount: null
		};
	}
	addGeneral() {
		this._editorAt = null, this._openedEditor = !0, this._draft = {
			start: Math.round(Date.now() / 6e4) * 6e4,
			end: null,
			label: "",
			note: "",
			tags: [],
			entity_ids: []
		};
	}
	_onEdit(e) {
		let t = e.target;
		this.edit(e.detail.annotation, t?.entityId);
	}
	edit(e, t) {
		let n = this.rows();
		this._editorAt = t && n.includes(t) ? t : e.entity_ids.find((e) => n.includes(e)) ?? null, this._openedEditor = !0, this._draft = {
			id: e.id,
			start: e.start,
			end: e.end,
			label: e.label,
			note: e.note,
			tags: e.tags,
			entity_ids: e.entity_ids,
			amount: e.amount ?? null
		};
	}
	_closeEditor() {
		this._draft = null, this._editorAt = null, this._loadedKey = "", this.reload();
	}
	_addEntity(e) {
		let t = e.trim();
		if (!t || !this.hass) return;
		let n = zt(this.hass, t);
		n ? (this._addError = "", this._removed = this._removed.filter((e) => e !== n), this._added.includes(n) || (this._added = [...this._added, n]), this._adding = !1, this._saveRows()) : this._addError = `No sensor called “${t}”. Pick one from the list.`;
	}
	_removeEntity(e) {
		this._added = this._added.filter((t) => t !== e), this._removed.includes(e) || (this._removed = [...this._removed, e]), this._saveRows();
	}
	_renderLane() {
		let e = Math.max(100, this._laneWidth), t = this.range, n = [...this._annotations].sort((e, t) => e.start - t.start), r = [], i = n.map((e) => {
			let t = e.end ?? e.start, n = r.findIndex((t) => t < e.start);
			return n === -1 && (n = Math.min(r.length, 2)), r[n] = Math.max(r[n] ?? 0, t), {
				a: e,
				track: n
			};
		}), a = Math.max(2, Math.min(6, Math.floor(e / 110)));
		return O`<svg
      class="lane"
      viewBox="0 0 ${e} 40"
      role="group"
      aria-label="All annotations in this period"
    >
      ${Array.from({ length: a + 1 }, (n, r) => {
			let i = t.from + (t.to - t.from) * r / a, o = e * r / a, s = new Date(i).toLocaleString(this.hass?.locale?.language, {
				hour: "2-digit",
				minute: "2-digit",
				...t.to - t.from > 1296e5 ? {
					day: "numeric",
					month: "short"
				} : {}
			});
			return k`<text class="axis" x=${o} y="39" text-anchor=${r === 0 ? "start" : r === a ? "end" : "middle"}>${s}</text>`;
		})}
      ${i.map(({ a: n, track: r }) => {
			let i = Math.max(0, J(n.start, t, e)), a = Math.min(e, J(n.end ?? n.start, t, e)), o = Math.max(3, a - i), s = 2 + r * 10;
			return k`<g tabindex="0" role="button"
          aria-label=${`Edit ${n.label}, ${G(n.start, n.end, this.hass?.locale?.language)}`}
          @click=${() => this.edit(n)}
          @keydown=${(e) => {
				(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this.edit(n));
			}}>
          <rect x=${i} y=${s} width=${o} height="9" rx="2" fill=${Y(n)} fill-opacity="0.8"><title>${n.label}</title></rect>
          ${o > n.label.length * 6.2 + 6 ? k`<text x=${i + 3} y=${s + 8}>${n.label}</text>` : j}
        </g>`;
		})}
    </svg>`;
	}
	_renderEditor(e) {
		let t = this._editorAt ? e.indexOf(this._editorAt) : -1;
		return O`<annotation-editor
      ?hidden=${!this._draft}
      style="order: ${t < 0 ? -1 : 2 * t + 1}"
      .hass=${this.hass}
      .draft=${this._draft}
      .labels=${this._labelsFor(this._draft?.entity_ids[0])}
      .candidates=${e}
      @saved=${this._closeEditor}
      @deleted=${this._closeEditor}
      @cancel=${() => {
			this._draft = null, this._editorAt = null;
		}}
    ></annotation-editor>`;
	}
	render() {
		let e = this.hass;
		if (!e) return j;
		let t = this.range, n = this.rows(), r = this._annotations.filter(gt), i = t.to - t.from, a = `${new Date(t.from).toLocaleString(e.locale?.language, {
			dateStyle: "medium",
			timeStyle: "short"
		})} – ${new Date(t.to).toLocaleString(e.locale?.language, {
			dateStyle: new Date(t.from).toDateString() === new Date(t.to).toDateString() ? void 0 : "medium",
			timeStyle: "short"
		})}`;
		return O`<nav aria-label="Period">
        ${lt.map((e) => O`<button
              aria-pressed=${Math.abs(i - e.ms) < 6e4 ? "true" : "false"}
              @click=${() => this._period(e.ms)}
            >
              ${e.label}
            </button>`)}
        <span class="range">${a}</span>
        <span class="steps">
          <button
            aria-label="Earlier"
            @click=${() => this.range = pt(t, -.5)}
          >
            ‹
          </button>
          <button
            aria-label="Zoom out"
            @click=${() => this.range = ft(t, 2)}
          >
            −
          </button>
          <button
            aria-label="Zoom in"
            @click=${() => this.range = ft(t, .5)}
          >
            +
          </button>
          <button
            aria-label="Later"
            @click=${() => this.range = pt(t, .5)}
          >
            ›
          </button>
        </span>
      </nav>
      ${this._renderLane()}
      ${this.entities ? j : O`<div class="row general-row">
            <header>
              <span class="name">General</span>
              <span class="muted hint">not on an entity</span>
              <button class="add-general" @click=${() => this.addGeneral()}>
                + Add annotation
              </button>
            </header>
            <annotation-chart
              lane
              entity-id=""
              .range=${t}
              .annotations=${r}
              .highlight=${this._draft && !this._draft.entity_ids.length ? {
			start: this._draft.start,
			end: this._draft.end
		} : null}
              @annotate=${this._onAnnotate}
              @edit-annotation=${this._onEdit}
            ></annotation-chart>
          </div>`}
      <div class="rows">
        ${this._renderEditor(n)}
        ${n.length ? n.map((i, a) => O`<div class="row" style="order: ${2 * a}">
                  <header>
                    <span class="name">${U(e, i)}</span>
                    ${this.entities ? j : O`<button
                          class="quiet"
                          aria-label="Remove ${U(e, i)} from the graph"
                          @click=${() => this._removeEntity(i)}
                        >
                          ✕
                        </button>`}
                  </header>
                  <annotation-chart
                    entity-id=${i}
                    .range=${t}
                    .points=${this._history[i] ?? []}
                    .annotations=${this._annotations.filter((e) => e.entity_ids.includes(i))}
                    .general=${r}
                    .highlight=${this._draft && this._draft.entity_ids.includes(i) ? {
			start: this._draft.start,
			end: this._draft.end
		} : null}
                    .changes=${this._showChanges ? this._changes[i] ?? [] : []}
                    .names=${Object.fromEntries(n.map((t) => [t, U(e, t)]))}
                    @annotate=${this._onAnnotate}
                    @edit-annotation=${this._onEdit}
                  ></annotation-chart>
                </div>`) : O`<div class="empty muted">
              ${this._loading ? "Loading…" : "No annotations in this period. Add an entity below, then drag across its chart to annotate."}
            </div>`}
      </div>
      ${this.entities ? j : O`<div class="add">
            ${this._adding ? O`<input
                    list="annotations-entities"
                    placeholder="sensor.…"
                    aria-label="Entity to add"
                    @keydown=${(e) => {
			e.key === "Enter" && this._addEntity(e.target.value);
		}}
                    @change=${(e) => this._addEntity(e.target.value)}
                  />
                  ${this._addError ? O`<span class="error" role="alert"
                        >${this._addError}</span
                      >` : j}
                  <datalist id="annotations-entities">
                    ${Qe(e).map((t) => O`<option value=${t}>
                          ${U(e, t)}
                        </option>`)}
                  </datalist>` : O`<button @click=${() => this._adding = !0}>
                  + Add entity
                </button>`}
            ${n.length ? O`<button @click=${() => this._newAnnotation(n[0])}>
                  + New annotation
                </button>` : j}
            <label class="muted toggle">
              <input
                type="checkbox"
                .checked=${this._showChanges}
                @change=${(e) => {
			this._showChanges = e.target.checked, this._loadChanges();
		}}
              />
              Show unlabeled changes
            </label>
            <span class="muted"
              >Drag across a chart to annotate a span; tap for a moment; tap a
              dashed change to say what it was. Use the General lane for things
              on no entity, like a holiday.</span
            >
          </div>`}`;
	}
};
function zt(e, t) {
	if (e.states[t]) return t;
	let n = t.toLowerCase(), r = Qe(e), i = r.filter((t) => U(e, t).toLowerCase() === n);
	if (i.length === 1) return i[0];
	let a = r.filter((t) => t.toLowerCase().includes(n) || U(e, t).toLowerCase().includes(n));
	return a.length === 1 ? a[0] : null;
}
var Bt = 6, Vt = "annotations.timeline.rows";
function Ht(e, t) {
	let n = {};
	for (let [t, r] of Object.entries(e)) n[t] = [...r];
	return t.forEach((e, t) => {
		for (let r of e.parts) {
			let i = n[r.entity_id];
			if (!i) continue;
			let a = i.filter((e) => e.group || e.end_ms < r.start_ms || e.start_ms > r.end_ms);
			a.push({
				start_ms: r.start_ms,
				end_ms: r.end_ms,
				kind: "together",
				amount: r.amount ?? void 0,
				suggestions: e.suggestions,
				group: {
					index: t % Bt,
					parts: e.parts,
					start_ms: e.start_ms,
					end_ms: e.end_ms
				}
			}), n[r.entity_id] = a.sort((e, t) => e.start_ms - t.start_ms);
		}
	}), n;
}
customElements.get("annotations-timeline") || customElements.define("annotations-timeline", Rt);
// src/panel.ts
var Ut = class extends R {
	static {
		this.properties = {
			hass: { attribute: !1 },
			narrow: { type: Boolean },
			_tab: { state: !0 },
			_pending: { state: !0 }
		};
	}
	constructor() {
		super(), this._synced = !1, this.narrow = !1, this._tab = "timeline", this._pending = 0;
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
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
      padding: 0 16px;
      min-height: 56px;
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
      gap: 2px;
      margin-left: auto;
      overflow-x: auto;
    }
    [role="tab"] {
      font: inherit;
      background: none;
      border: 0;
      color: inherit;
      opacity: 0.75;
      padding: 8px 10px;
      cursor: pointer;
      border-bottom: 2px solid transparent;
      white-space: nowrap;
    }
    [role="tab"][aria-selected="true"] {
      opacity: 1;
      border-bottom-color: currentColor;
    }
    .badge {
      display: inline-block;
      min-width: 1.4em;
      padding: 0 4px;
      border-radius: 10px;
      background: var(--accent-color, #ff9800);
      color: #fff;
      font-size: 0.8em;
      text-align: center;
    }
    main {
      max-width: 1200px;
      margin: 16px auto;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      overflow: hidden;
    }
  `;
	}
	willUpdate() {
		this.style.colorScheme = ct(this.hass);
	}
	updated() {
		this.hass && !this._synced && (this._synced = !0, Be(this.hass).catch(() => void 0));
	}
	_tabButton(e, t, n = 0) {
		return O`<button
      role="tab"
      aria-selected=${this._tab === e ? "true" : "false"}
      @click=${() => this._tab = e}
    >
      ${t} ${n ? O`<span class="badge">${n}</span>` : ""}
    </button>`;
	}
	async _show(e) {
		this._tab = "timeline", await this.updateComplete;
		let t = this.renderRoot.querySelector("annotations-timeline");
		if (!t) return;
		let n = e.end ?? e.start, r = Math.max(2 * K, (n - e.start) * 2);
		t.setRange({
			from: e.start - r,
			to: n + r
		}), t.edit(e);
	}
	_body() {
		switch (this._tab) {
			case "prompts": return O`<annotations-prompts
          .hass=${this.hass}
        ></annotations-prompts>`;
			case "list": return O`<annotations-list
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-list>`;
			case "library": return O`<annotations-library
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-library>`;
			case "settings": return O`<annotations-settings
          .hass=${this.hass}
        ></annotations-settings>`;
			default: return O`<annotations-timeline
          .hass=${this.hass}
        ></annotations-timeline>`;
		}
	}
	render() {
		return O`<header>
        ${this.narrow ? O`<ha-menu-button
              .hass=${this.hass}
              .narrow=${this.narrow}
            ></ha-menu-button>` : j}
        <h1>Annotations</h1>
        <div role="tablist">
          ${this._tabButton("timeline", "Timeline")}
          ${this._tabButton("prompts", "What was that?", this._pending)}
          ${this._tabButton("list", "List")}
          ${this._tabButton("library", "Library")}
          ${this._tabButton("settings", "Settings")}
        </div>
      </header>
      <main
        @pending-count=${(e) => this._pending = e.detail.count}
      >
        ${this._body()}
      </main>`;
	}
};
customElements.get("annotations-panel") || customElements.define("annotations-panel", Ut);
// src/card.ts
var Wt = class extends R {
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
		return {
			type: "custom:annotations-card",
			hours_to_show: 24
		};
	}
	setConfig(e) {
		if (!e) throw Error("Invalid configuration");
		if (e.entities && !Array.isArray(e.entities)) throw Error("entities must be a list of entity ids");
		this._config = e;
	}
	getCardSize() {
		return 2 + (this._config?.entities?.length ?? 2) * 2;
	}
	willUpdate() {
		this.style.colorScheme = ct(this.hass);
	}
	render() {
		return O`<ha-card>
      ${this._config?.title ? O`<div class="header">${this._config.title}</div>` : ""}
      <annotations-timeline
        .hass=${this.hass}
        .entities=${this._config?.entities?.length ? this._config.entities : null}
        .hours=${this._config?.hours_to_show ?? 24}
      ></annotations-timeline>
    </ha-card>`;
	}
};
customElements.get("annotations-card") || customElements.define("annotations-card", Wt);
var $ = window;
$.customCards = $.customCards ?? [], $.customCards.some((e) => e.type === "annotations-card") || $.customCards.push({
	type: "annotations-card",
	name: "Annotations",
	description: "History with annotations as bands; drag to annotate."
});
