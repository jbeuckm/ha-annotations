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
}, ie = (e, t) => !l(e, t), _ = {
	attribute: !0,
	type: String,
	converter: g,
	reflect: !1,
	useDefault: !1,
	hasChanged: ie
};
Symbol.metadata ??= Symbol("metadata"), m.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var v = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = _) {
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
		return this.elementProperties.get(e) ?? _;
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
v.elementStyles = [], v.shadowRootOptions = { mode: "open" }, v[h("elementProperties")] = /* @__PURE__ */ new Map(), v[h("finalized")] = /* @__PURE__ */ new Map(), re?.({ ReactiveElement: v }), (m.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var y = globalThis, b = (e) => e, x = y.trustedTypes, ae = x ? x.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, oe = "$lit$", S = `lit$${Math.random().toFixed(9).slice(2)}$`, se = "?" + S, ce = `<${se}>`, C = document, w = () => C.createComment(""), T = (e) => e === null || typeof e != "object" && typeof e != "function", E = Array.isArray, le = (e) => E(e) || typeof e?.[Symbol.iterator] == "function", D = "[ 	\n\f\r]", O = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ue = /-->/g, de = />/g, k = RegExp(`>|${D}(?:([^\\s"'>=/]+)(${D}*=${D}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), fe = /'/g, pe = /"/g, me = /^(?:script|style|textarea|title)$/i, he = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), A = he(1), j = he(2), M = Symbol.for("lit-noChange"), N = Symbol.for("lit-nothing"), ge = /* @__PURE__ */ new WeakMap(), P = C.createTreeWalker(C, 129);
function F(e, t) {
	if (!E(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ae === void 0 ? t : ae.createHTML(t);
}
var _e = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = O;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === O ? c[1] === "!--" ? o = ue : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = k) : (me.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = k) : o = de : o === k ? c[0] === ">" ? (o = i ?? O, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? k : c[3] === "\"" ? pe : fe) : o === pe || o === fe ? o = k : o === ue || o === de ? o = O : (o = k, i = void 0);
		let d = o === k && e[t + 1].startsWith("/>") ? " " : "";
		a += o === O ? n + ce : l >= 0 ? (r.push(s), n.slice(0, l) + oe + n.slice(l) + S + d) : n + S + (l === -2 ? t : d);
	}
	return [F(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, I = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = _e(t, n);
		if (this.el = e.createElement(l, r), P.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = P.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(oe)) {
					let t = u[o++], n = i.getAttribute(e).split(S), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? ye : r[1] === "?" ? be : r[1] === "@" ? xe : z
					}), i.removeAttribute(e);
				} else e.startsWith(S) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (me.test(i.tagName)) {
					let e = i.textContent.split(S), t = e.length - 1;
					if (t > 0) {
						i.textContent = x ? x.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], w()), P.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], w());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === se) c.push({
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
		let n = C.createElement("template");
		return n.innerHTML = e, n;
	}
};
function L(e, t, n = e, r) {
	if (t === M) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = T(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = L(e, i._$AS(e, t.values), i, r)), t;
}
var ve = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? C).importNode(t, !0);
		P.currentNode = r;
		let i = P.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new R(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Se(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = P.nextNode(), a++);
		}
		return P.currentNode = C, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, R = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = N, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = L(this, e, t), T(e) ? e === N || e == null || e === "" ? (this._$AH !== N && this._$AR(), this._$AH = N) : e !== this._$AH && e !== M && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? le(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== N && T(this._$AH) ? this._$AA.nextSibling.data = e : this.T(C.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = I.createElement(F(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new ve(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ge.get(e.strings);
		return t === void 0 && ge.set(e.strings, t = new I(e)), t;
	}
	k(t) {
		E(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(w()), this.O(w()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = b(e).nextSibling;
			b(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, z = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = N, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = N;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = L(this, e, t, 0), a = !T(e) || e !== this._$AH && e !== M, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = L(this, r[n + o], t, o), s === M && (s = this._$AH[o]), a ||= !T(s) || s !== this._$AH[o], s === N ? e = N : e !== N && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === N ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, ye = class extends z {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === N ? void 0 : e;
	}
}, be = class extends z {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== N);
	}
}, xe = class extends z {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = L(this, e, t, 0) ?? N) === M) return;
		let n = this._$AH, r = e === N && n !== N || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== N && (n === N || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Se = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		L(this, e);
	}
}, Ce = y.litHtmlPolyfillSupport;
Ce?.(I, R), (y.litHtmlVersions ??= []).push("3.3.3");
var we = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new R(t.insertBefore(w(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, B = globalThis, V = class extends v {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = we(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return M;
	}
};
V._$litElement$ = !0, V.finalized = !0, B.litElementHydrateSupport?.({ LitElement: V });
var Te = B.litElementPolyfillSupport;
Te?.({ LitElement: V }), (B.litElementVersions ??= []).push("4.2.2");
// src/lib/api.ts
var H = "annotations", Ee = `${H}_changed`;
function U(e, t) {
	return e.connection.sendMessagePromise(t);
}
async function De(e, t = {}) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return (await U(e, {
		type: `${H}/list`,
		...n
	})).annotations ?? [];
}
function Oe(e) {
	let t = {
		start_ms: Math.round(e.start),
		end_ms: e.end === null ? null : Math.round(e.end),
		label: e.label.trim(),
		note: e.note,
		tags: e.tags,
		entity_ids: e.entity_ids
	};
	return e.amount !== void 0 && e.amount !== null && (t.amount = e.amount), t;
}
async function ke(e, t) {
	return (t.id ? await U(e, {
		type: `${H}/update`,
		annotation_id: t.id,
		...Oe(t)
	}) : await U(e, {
		type: `${H}/create`,
		...Oe(t)
	})).annotation;
}
function Ae(e, t) {
	return U(e, {
		type: `${H}/delete`,
		annotation_id: t
	});
}
async function je(e) {
	let t = await U(e, { type: `${H}/labels` });
	return {
		labels: t.labels ?? [],
		tags: t.tags ?? []
	};
}
async function Me(e, t, n, r) {
	return (await U(e, {
		type: `${H}/propose`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).spans ?? [];
}
async function Ne(e) {
	return (await U(e, { type: `${H}/pending` })).pending ?? [];
}
function Pe(e, t, n) {
	return U(e, {
		type: `${H}/answer`,
		pending_id: t,
		label: n.trim()
	});
}
function Fe(e, t) {
	return U(e, {
		type: `${H}/dismiss`,
		pending_id: t
	});
}
async function Ie(e) {
	return (await U(e, { type: `${H}/watched` })).watched ?? [];
}
async function Le(e, t, n) {
	return (await U(e, {
		type: `${H}/set_watched`,
		entity_id: t,
		...n
	})).watched ?? [];
}
async function Re(e, t) {
	return (await U(e, {
		type: `${H}/import`,
		items: t
	})).result;
}
async function ze(e, t, n) {
	try {
		return (await U(e, {
			type: "hass_datapoints/events",
			start_time: t.toISOString(),
			end_time: n.toISOString()
		})).events ?? [];
	} catch {
		return null;
	}
}
async function Be(e, t, n, r) {
	if (!t.length) return {};
	let i = await U(e, {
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
// src/lib/format.ts
function W(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function Ve(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function He(e, t) {
	let n = e.states[t]?.attributes.state_class;
	return n === "total" || n === "total_increasing";
}
function Ue(e) {
	return Object.values(e.states).filter((e) => /^(sensor|number|input_number)\./.test(e.entity_id) && e.state !== "" && Number.isFinite(Number(e.state))).map((e) => e.entity_id).sort();
}
function We(e, t) {
	let n = Math.round(e * 100) / 100;
	return t ? `${n} ${t}` : `${n}`;
}
function Ge(e, t, n) {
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
	}), a = Ge(e, n, r);
	return t === null || t <= e ? `${i}, ${a}` : `${i}, ${a}–${new Date(e).toDateString() === new Date(t).toDateString() ? Ge(t, n, r) : G(t, null, n, r)}`;
}
function Ke(e, t) {
	let n;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n;
}
function qe(e, t, n) {
	let r = Ke(e, t), i = Ke(e, n);
	return r === void 0 || i === void 0 || i < r ? null : Math.round((i - r) * 1e3) / 1e3;
}
function Je(e) {
	let t = /* @__PURE__ */ new Set(), n = [];
	for (let r of e.split(",")) {
		let e = r.trim().replace(/\s+/g, " ");
		e && !t.has(e.toLowerCase()) && (t.add(e.toLowerCase()), n.push(e));
	}
	return n;
}
function Ye(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}T${n(t.getHours())}:${n(t.getMinutes())}`;
}
function Xe(e) {
	if (!e) return null;
	let t = new Date(e).getTime();
	return Number.isFinite(t) ? t : null;
}
// src/lib/timeline.ts
var K = 36e5, Ze = [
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
], Qe = 6e5, $e = 8784 * K;
function et(e, t, n) {
	let r = e.to - e.from, i = Math.min($e, Math.max(Qe, r * t)), a = n ?? e.from + r / 2, o = a - i * ((a - e.from) / r);
	return {
		from: o,
		to: o + i
	};
}
function tt(e, t) {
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
var J = (e, t, n) => (e - t.from) / Math.max(1, t.to - t.from) * n, Y = (e, t, n) => t.from + e / Math.max(1, n) * (t.to - t.from);
function nt(e, t, n, r, i = 4) {
	let a = Math.max(0, Math.min(r, Math.min(e, t))), o = Math.max(0, Math.min(r, Math.max(e, t))), s = Math.round(Y(a, n, r));
	return o - a < i ? {
		start: s,
		end: null
	} : {
		start: s,
		end: Math.round(Y(o, n, r))
	};
}
function rt(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start - t.start)) for (let e of n.entity_ids) t.includes(e) || t.push(e);
	return t;
}
function it(e, t, n) {
	return [...e, ...t.filter((t) => !e.includes(t))].filter((e) => !n.includes(e));
}
var at = [
	"#3b82f6",
	"#f59e0b",
	"#10b981",
	"#ef4444",
	"#8b5cf6",
	"#ec4899",
	"#14b8a6",
	"#84cc16"
];
function X(e) {
	if (e.color) return e.color;
	let t = 0;
	for (let n of e.label.toLowerCase()) t = t * 31 + n.charCodeAt(0) | 0;
	return at[Math.abs(t) % at.length];
}
function ot(e, t, n, r, i = 4) {
	let a = [];
	for (let n of e) n[0] <= t.to && a.push(n);
	if (!a.length) return "";
	let o = a.filter(([e]) => e >= t.from), s = a.filter(([e]) => e < t.from).pop(), c = s ? [s, ...o] : o, l = c.map(([, e]) => e), u = Math.min(...l), d = Math.max(...l), f = (e) => d === u ? r / 2 : Math.round((i + (1 - (e - u) / (d - u)) * (r - 2 * i)) * 10) / 10, p = "";
	for (let [e, r] of c) {
		let i = Math.round(Math.max(0, J(e, t, n)) * 10) / 10;
		p += p ? `H${i}V${f(r)}` : `M${i} ${f(r)}`;
	}
	return `${p}H${n}`;
}
function st(e) {
	let t = [], n = 0;
	for (let r of e) {
		let e = Date.parse(r.timestamp);
		if (!Number.isFinite(e)) continue;
		if (!r.entity_ids?.length) {
			n += 1;
			continue;
		}
		let i = r.end_timestamp ? Date.parse(r.end_timestamp) : NaN, a = (r.message ?? "").trim(), o = (a || r.tags?.[0] || "Note").slice(0, 64), s = a.length > 64 ? a : "";
		t.push({
			source_id: `datapoints:${r.id}`,
			start_ms: e,
			end_ms: Number.isFinite(i) && i > e ? i : null,
			label: o,
			note: [s, r.annotation ?? ""].filter(Boolean).join("\n\n"),
			tags: r.tags ?? [],
			entity_ids: r.entity_ids,
			color: /^#[0-9a-fA-F]{6}$/.test(r.color ?? "") ? r.color : null
		});
	}
	return {
		items: t,
		without_entities: n
	};
}
// src/components/shared-styles.ts
var Z = o`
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
`, ct = class extends V {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_items: { state: !0 },
			_entity: { state: !0 },
			_label: { state: !0 },
			_tag: { state: !0 }
		};
	}
	constructor() {
		super(), this._key = "", this._items = null, this._entity = "", this._label = "", this._tag = "";
	}
	static {
		this.styles = [Z, o`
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
		let e = `${this._entity}|${this._label}|${this._tag}`;
		this.hass && e !== this._key && (this._key = e, this.refresh());
	}
	async refresh() {
		this.hass && (this._items = await De(this.hass, {
			entity_ids: this._entity ? [this._entity] : void 0,
			label: this._label || void 0,
			tag: this._tag || void 0,
			limit: 500
		}));
	}
	_filter(e, t) {
		return A`<input
      placeholder=${t}
      aria-label=${t}
      .value=${this[e]}
      @change=${(t) => this[e] = t.target.value.trim()}
    />`;
	}
	render() {
		let e = this.hass;
		return e ? A`<div class="filters">
        ${this._filter("_entity", "Entity id")}
        ${this._filter("_label", "Label")} ${this._filter("_tag", "Tag")}
      </div>
      ${this._items === null ? A`<div class="empty muted">Loading…</div>` : this._items.length ? A`<ul>
              ${this._items.map((t) => A`<li
                    @click=${() => this.dispatchEvent(new CustomEvent("show-annotation", {
			detail: { annotation: t },
			bubbles: !0,
			composed: !0
		}))}
                  >
                    <span class="dot" style="background:${X(t)}"></span>
                    <span class="meta">
                      <span class="label">${t.label}</span>
                      <span class="muted">
                        · ${G(t.start, t.end, e.locale?.language)}
                        ${t.entity_ids.length ? `· ${t.entity_ids.map((t) => W(e, t)).join(", ")}` : ""}
                        ${t.tags.length ? `· #${t.tags.join(" #")}` : ""}
                      </span>
                    </span>
                  </li>`)}
            </ul>` : A`<div class="empty muted">No annotations match.</div>`}` : N;
	}
};
customElements.get("annotations-list") || customElements.define("annotations-list", ct);
// src/components/annotations-prompts.ts
var lt = class extends V {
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
		this.styles = [Z, o`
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
			e && e.call(this.hass.connection, () => void this.refresh(), Ee).then((e) => this._unsubscribe = e).catch(() => void 0);
		}
	}
	async refresh() {
		if (this.hass) {
			try {
				this._items = await Ne(this.hass), this._error = "";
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
		return !this.hass || !t.trim() ? Promise.resolve() : this._act(e, () => Pe(this.hass, e, t));
	}
	dismiss(e) {
		return this.hass ? this._act(e, () => Fe(this.hass, e)) : Promise.resolve();
	}
	_renderItem(e) {
		let t = this._busy.has(e.id), n = e.suggestions[0];
		return A`<div class="item" data-id=${e.id}>
      <div class="what">${e.description}</div>
      ${n && n.confidence >= .3 ? A`<div class="guess muted">
            Looks like:
            ${e.suggestions.map((e) => `${e.label} (${Math.round(e.confidence * 100)}%)`).join(", ")}
          </div>` : N}
      <div class="chips">
        ${e.labels.length ? A`<span class="muted">Label as:</span>` : N}
        ${e.labels.map((n) => A`<button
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
		return this._items === null ? A`<div class="empty muted">Loading…</div>` : A`${this._error ? A`<div class="empty error" role="alert">${this._error}</div>` : N}
    ${this._items.length ? this._items.map((e) => this._renderItem(e)) : A`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
	}
};
customElements.get("annotations-prompts") || customElements.define("annotations-prompts", lt);
// src/components/annotations-settings.ts
var ut = class extends V {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_watched: { state: !0 },
			_import: { state: !0 },
			_busy: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this._watched = null, this._import = "", this._busy = !1;
	}
	static {
		this.styles = [Z, o`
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
        width: 5em;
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
		this.hass && (this._watched = await Ie(this.hass));
	}
	async _set(e, t) {
		this.hass && (this._watched = await Le(this.hass, e, t));
	}
	async importDatapoints() {
		if (this.hass) {
			this._busy = !0, this._import = "Reading Data Points notes…";
			try {
				let e = await ze(this.hass, /* @__PURE__ */ new Date(0), new Date(Date.now() + 864e5));
				if (e === null) {
					this._import = "Data Points is not installed, so there is nothing to import.";
					return;
				}
				let { items: t, without_entities: n } = st(e), r = t.length ? await Re(this.hass, t) : {
					imported: 0,
					skipped: 0,
					invalid: 0
				}, i = [`Imported ${r.imported}`];
				r.skipped && i.push(`${r.skipped} already imported`), r.invalid && i.push(`${r.invalid} invalid`), n && i.push(`${n} without entities left out`), this._import = `${i.join(", ")}. Data Points was not changed.`;
			} catch (e) {
				this._import = e?.message ?? String(e);
			} finally {
				this._busy = !1;
			}
		}
	}
	render() {
		let e = this.hass;
		if (!e) return N;
		let t = e.user?.is_admin !== !1;
		return A`<section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Prompts, phones,
          quiet hours and the default size are in Settings → Devices & services
          → Annotations → Configure.
        </p>
        ${this._watched === null ? A`<p class="muted">Loading…</p>` : this._watched.length ? A`<table>
                <tr>
                  <th>Entity</th>
                  <th>Ask</th>
                  <th>Smallest change (steps)</th>
                </tr>
                ${this._watched.map((n) => A`<tr>
                      <td>${W(e, n.entity_id)}</td>
                      <td>
                        <input
                          type="checkbox"
                          aria-label="Ask about ${W(e, n.entity_id)}"
                          .checked=${n.enabled}
                          ?disabled=${!t}
                          @change=${(e) => this._set(n.entity_id, { enabled: e.target.checked })}
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          placeholder="default"
                          aria-label="Smallest change for ${W(e, n.entity_id)}"
                          .value=${n.min_steps === null ? "" : String(n.min_steps)}
                          ?disabled=${!t}
                          @change=${(e) => {
			let t = e.target.value;
			this._set(n.entity_id, { min_steps: t === "" ? null : Number(t) });
		}}
                        />
                      </td>
                    </tr>`)}
              </table>` : A`<p class="muted">No entities annotated yet.</p>`}
      </section>
      <section>
        <h3>Import from Data Points</h3>
        <p class="muted">
          Copies your Data Points notes, including time ranges and tags, into
          Annotations. Running it again skips notes already copied.
        </p>
        <button
          class="import"
          ?disabled=${this._busy || !t}
          @click=${() => this.importDatapoints()}
        >
          Import Data Points notes
        </button>
        ${this._import ? A`<p role="status">${this._import}</p>` : N}
      </section>`;
	}
};
customElements.get("annotations-settings") || customElements.define("annotations-settings", ut);
// src/components/annotation-chart.ts
var Q = 72, dt = class extends V {
	static {
		this.properties = {
			entityId: { attribute: "entity-id" },
			range: { attribute: !1 },
			points: { attribute: !1 },
			annotations: { attribute: !1 },
			highlight: { attribute: !1 },
			_drag: { state: !0 },
			_width: { state: !0 }
		};
	}
	constructor() {
		super(), this.entityId = "", this.range = {
			from: 0,
			to: 1
		}, this.points = [], this.annotations = [], this.highlight = null, this._drag = null, this._width = 600;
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
      height: ${Q}px;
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
		if (e.button !== 0 || e.target.closest?.("[data-annotation]")) return;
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
		let { start: n, end: r } = nt(t.x0, t.x1, this.range, this._width);
		this.dispatchEvent(new CustomEvent("annotate", {
			detail: {
				entityId: this.entityId,
				start: n,
				end: r
			},
			bubbles: !0,
			composed: !0
		}));
	}
	_edit(e, t) {
		t.stopPropagation(), this.dispatchEvent(new CustomEvent("edit-annotation", {
			detail: { annotation: e },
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
	render() {
		let e = this._width, t = ot(this.points, this.range, e, Q), n = this._drag;
		return A`<svg
      viewBox="0 0 ${e} ${Q}"
      preserveAspectRatio="none"
      role="img"
      aria-label="History. Drag to annotate a span."
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => this._drag = null}
    >
      ${this.annotations.map((e) => {
			let { x: t, w: n } = this._band(e.start, e.end);
			return j`<rect class="band" data-annotation=${e.id} x=${t} y="0" width=${n} height=${Q}
          fill=${X(e)} fill-opacity="0.22" stroke=${X(e)} stroke-opacity="0.6"
          @click=${(t) => this._edit(e, t)}><title>${e.label}</title></rect>`;
		})}
      ${this.highlight ? (() => {
			let { x: e, w: t } = this._band(this.highlight.start, this.highlight.end);
			return j`<rect class="selection" x=${e} y="0" width=${t} height=${Q}></rect>`;
		})() : N}
      ${t ? j`<path class="line" d=${t}></path>` : j`<text class="empty" x="8" y=${Q / 2}>No numeric history in this period</text>`}
      ${n ? j`<rect class="selection" x=${Math.min(n.x0, n.x1)} y="0"
            width=${Math.max(1, Math.abs(n.x1 - n.x0))} height=${Q}></rect>` : N}
    </svg>`;
	}
};
customElements.get("annotation-chart") || customElements.define("annotation-chart", dt);
// src/components/annotation-editor.ts
var ft = class extends V {
	static {
		this.properties = {
			hass: { attribute: !1 },
			draft: { attribute: !1 },
			labels: { attribute: !1 },
			_label: { state: !0 },
			_tags: { state: !0 },
			_note: { state: !0 },
			_start: { state: !0 },
			_end: { state: !0 },
			_entities: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_snapped: { state: !0 }
		};
	}
	constructor() {
		super(), this._amount = null, this._loadedFor = null, this.labels = [], this._label = "", this._tags = "", this._note = "", this._start = 0, this._end = null, this._entities = [], this._busy = !1, this._error = "", this._snapped = "";
	}
	static {
		this.styles = [Z, o`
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
    `];
	}
	willUpdate() {
		this.draft || (this._loadedFor = null), this.draft && this.draft !== this._loadedFor && (this._loadedFor = this.draft, this._label = this.draft.label, this._tags = this.draft.tags.join(", "), this._note = this.draft.note, this._start = this.draft.start, this._end = this.draft.end, this._entities = [...this.draft.entity_ids], this._amount = this.draft.amount ?? null, this._error = "", this._snapped = "");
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
					let e = await ke(this.hass, {
						id: this.draft?.id,
						start: this._start,
						end: this._end,
						label: this._label,
						note: this._note,
						tags: Je(this._tags),
						entity_ids: this._entities,
						amount: this._amount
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
				await Ae(this.hass, e), this._emit("deleted", { id: e });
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
			let [r] = await Me(this.hass, e, n, t);
			if (!r) {
				this._snapped = "No clear change in that span.";
				return;
			}
			this._start = r.start_ms, this._end = r.end_ms > r.start_ms ? r.end_ms : null;
			let i = r.amount ?? r.change;
			r.amount !== void 0 && (this._amount = r.amount), this._snapped = i === void 0 ? `Snapped to the ${r.kind}.` : `Snapped to the ${r.kind}: ${We(i, Ve(this.hass, e))}.`;
		} catch (e) {
			this._snapped = e?.message ?? String(e);
		}
	}
	render() {
		let e = this.hass;
		if (!e || !this.draft) return N;
		let t = !!this.draft.id;
		return A`<form
      @submit=${(e) => {
			e.preventDefault(), this.save();
		}}
    >
      <div class="muted">
        ${t ? "Edit annotation" : "New annotation"} ·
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
        ${this.labels.length ? A`<div class="chips wide">
              <span class="muted">Label as:</span>
              ${this.labels.slice(0, 10).map((e) => A`<button
                      type="button"
                      class="chip"
                      @click=${() => this._label = e}
                    >
                      ${e}
                    </button>`)}
            </div>` : N}
        <label
          >Start
          <input
            type="datetime-local"
            .value=${Ye(this._start)}
            @change=${(e) => {
			let t = Xe(e.target.value);
			t !== null && (this._start = t);
		}}
          />
        </label>
        <label
          >End (empty for a moment)
          <input
            type="datetime-local"
            .value=${this._end === null ? "" : Ye(this._end)}
            @change=${(e) => this._end = Xe(e.target.value)}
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
        <div class="chips">
          ${this._entities.map((t) => A`<button
                type="button"
                class="quiet"
                title="Remove from this annotation"
                ?disabled=${this._entities.length === 1}
                @click=${() => this._entities = this._entities.filter((e) => e !== t)}
              >
                ${W(e, t)} ✕
              </button>`)}
        </div>
        <label class="wide"
          >Note
          <textarea
            name="note"
            .value=${this._note}
            @input=${(e) => this._note = e.target.value}
          ></textarea>
        </label>
      </div>
      ${this._error ? A`<div class="error" role="alert">${this._error}</div>` : N}
      ${this._snapped ? A`<div class="muted">${this._snapped}</div>` : N}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        <button
          type="button"
          @click=${() => this.snap()}
          ?disabled=${this._busy}
        >
          Snap to change
        </button>
        <button
          type="button"
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
        <span class="spacer"></span>
        ${t ? A`<button
              type="button"
              class="quiet error"
              @click=${() => this.remove()}
              ?disabled=${this._busy}
            >
              Delete
            </button>` : N}
      </div>
    </form>`;
	}
};
customElements.get("annotation-editor") || customElements.define("annotation-editor", ft);
// src/components/annotations-timeline.ts
var pt = class extends V {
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
			_loading: { state: !0 }
		};
	}
	constructor() {
		super(), this._loadedKey = "", this._subscribed = !1, this.entities = null, this.hours = 24, this.range = q(24 * K, Date.now()), this._annotations = [], this._history = {}, this._added = [], this._removed = [], this._draft = null, this._labels = [], this._adding = !1, this._loading = !1;
	}
	static {
		this.styles = [Z, o`
      :host {
        display: block;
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
      nav button[aria-pressed="true"] {
        border-color: var(--primary-color);
        color: var(--primary-color);
      }
      .lane {
        display: block;
        width: 100%;
        height: 40px;
      }
      .lane text {
        font-size: 11px;
        fill: var(--primary-text-color);
        pointer-events: none;
      }
      .lane rect {
        cursor: pointer;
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
      .add {
        display: flex;
        gap: 6px;
        padding: 8px 16px;
        align-items: center;
      }
      .add input {
        flex: 1;
      }
      .empty {
        padding: 16px;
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
		super.connectedCallback(), this._subscribed = !1;
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._unsubscribe?.(), this._unsubscribe = void 0;
	}
	willUpdate(e) {
		e.has("hours") && !e.has("range") && this.hours && (this.range = q(this.hours * K, Date.now()));
	}
	updated() {
		if (!this.hass) return;
		this._subscribed || (this._subscribed = !0, this._subscribe());
		let e = `${this.range.from}|${this.range.to}|${this.rows().join(",")}`;
		e !== this._loadedKey && (this._loadedKey = e, this.reload());
	}
	async _subscribe() {
		let e = this.hass?.connection.subscribeEvents;
		if (e) try {
			this._unsubscribe = await e.call(this.hass.connection, () => {
				this._loadedKey = "", this.reload();
			}, Ee);
		} catch {}
	}
	rows() {
		return this.entities ? this.entities : it(rt(this._annotations), this._added, this._removed);
	}
	async reload() {
		if (!this.hass) return;
		let e = this.hass, { from: t, to: n } = this.range;
		this._loading = !0;
		try {
			let [r, i] = await Promise.all([De(e, {
				start_ms: Math.floor(t),
				end_ms: Math.ceil(n),
				entity_ids: this.entities ?? void 0,
				limit: 2e3
			}), je(e).catch(() => ({
				labels: [],
				tags: []
			}))]);
			this._annotations = r, this._labels = i.labels;
			let a = this.rows();
			this._history = await Be(e, a, t, n).catch(() => ({}));
		} finally {
			this._loading = !1;
		}
	}
	setRange(e) {
		this.range = e;
	}
	_period(e) {
		this.range = q(e, Date.now());
	}
	_onAnnotate(e) {
		let { entityId: t, start: n, end: r } = e.detail, i = this.hass, a = this._history[t] ?? [], o = i && r !== null && He(i, t) ? qe(a, n, r) : null;
		this._draft = {
			start: n,
			end: r,
			label: "",
			note: "",
			tags: [],
			entity_ids: [t],
			amount: o
		};
	}
	_onEdit(e) {
		this.edit(e.detail.annotation);
	}
	edit(e) {
		this._draft = {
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
		this._draft = null, this._loadedKey = "", this.reload();
	}
	_addEntity(e) {
		let t = e.trim();
		t && this.hass?.states[t] && (this._removed = this._removed.filter((e) => e !== t), this._added.includes(t) || (this._added = [...this._added, t]), this._adding = !1);
	}
	_removeEntity(e) {
		this._added = this._added.filter((t) => t !== e), this._removed.includes(e) || (this._removed = [...this._removed, e]);
	}
	_renderLane() {
		let e = 1e3, t = this.range, n = [...this._annotations].sort((e, t) => e.start - t.start), r = [], i = n.map((e) => {
			let t = e.end ?? e.start, n = r.findIndex((t) => t < e.start);
			return n === -1 && (n = Math.min(r.length, 2)), r[n] = Math.max(r[n] ?? 0, t), {
				a: e,
				track: n
			};
		});
		return A`<svg
      class="lane"
      viewBox="0 0 ${e} 40"
      preserveAspectRatio="none"
      role="img"
      aria-label="All annotations in this period"
    >
      ${Array.from({ length: 7 }, (n, r) => {
			let i = t.from + (t.to - t.from) * r / 6, a = e * r / 6, o = new Date(i).toLocaleString(this.hass?.locale?.language, {
				hour: "2-digit",
				minute: "2-digit",
				...t.to - t.from > 1296e5 ? {
					day: "numeric",
					month: "short"
				} : {}
			});
			return j`<text class="axis" x=${Math.min(940, a + 2)} y="39">${o}</text>`;
		})}
      ${i.map(({ a: n, track: r }) => {
			let i = Math.max(0, J(n.start, t, e)), a = Math.min(e, J(n.end ?? n.start, t, e)), o = Math.max(3, a - i), s = 2 + r * 10;
			return j`<g @click=${() => this.edit(n)}>
          <rect x=${i} y=${s} width=${o} height="9" rx="2" fill=${X(n)} fill-opacity="0.8"><title>${n.label}</title></rect>
          ${o > 40 ? j`<text x=${i + 3} y=${s + 8}>${n.label}</text>` : N}
        </g>`;
		})}
    </svg>`;
	}
	render() {
		let e = this.hass;
		if (!e) return N;
		let t = this.range, n = this.rows(), r = t.to - t.from, i = `${new Date(t.from).toLocaleString(e.locale?.language, {
			dateStyle: "medium",
			timeStyle: "short"
		})} – ${new Date(t.to).toLocaleString(e.locale?.language, {
			dateStyle: new Date(t.from).toDateString() === new Date(t.to).toDateString() ? void 0 : "medium",
			timeStyle: "short"
		})}`;
		return A`<nav aria-label="Period">
        ${Ze.map((e) => A`<button
              aria-pressed=${Math.abs(r - e.ms) < 6e4 ? "true" : "false"}
              @click=${() => this._period(e.ms)}
            >
              ${e.label}
            </button>`)}
        <span class="range">${i}</span>
        <button
          aria-label="Earlier"
          @click=${() => this.range = tt(t, -.5)}
        >
          ‹
        </button>
        <button
          aria-label="Zoom out"
          @click=${() => this.range = et(t, 2)}
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          @click=${() => this.range = et(t, .5)}
        >
          +
        </button>
        <button
          aria-label="Later"
          @click=${() => this.range = tt(t, .5)}
        >
          ›
        </button>
      </nav>
      ${this._renderLane()}
      <annotation-editor
        ?hidden=${!this._draft}
        .hass=${e}
        .draft=${this._draft}
        .labels=${this._labels}
        @saved=${this._closeEditor}
        @deleted=${this._closeEditor}
        @cancel=${() => this._draft = null}
      ></annotation-editor>
      ${n.length ? n.map((n) => A`<div class="row">
                <header>
                  <span class="name">${W(e, n)}</span>
                  ${this.entities ? N : A`<button
                        class="quiet"
                        aria-label="Remove ${W(e, n)} from the graph"
                        @click=${() => this._removeEntity(n)}
                      >
                        ✕
                      </button>`}
                </header>
                <annotation-chart
                  entity-id=${n}
                  .range=${t}
                  .points=${this._history[n] ?? []}
                  .annotations=${this._annotations.filter((e) => e.entity_ids.includes(n))}
                  .highlight=${this._draft && this._draft.entity_ids.includes(n) ? {
			start: this._draft.start,
			end: this._draft.end
		} : null}
                  @annotate=${this._onAnnotate}
                  @edit-annotation=${this._onEdit}
                ></annotation-chart>
              </div>`) : A`<div class="empty muted">
            ${this._loading ? "Loading…" : "No annotations in this period. Add an entity below, then drag across its chart to annotate."}
          </div>`}
      ${this.entities ? N : A`<div class="add">
            ${this._adding ? A`<input
                    list="annotations-entities"
                    placeholder="sensor.…"
                    aria-label="Entity to add"
                    @keydown=${(e) => {
			e.key === "Enter" && this._addEntity(e.target.value);
		}}
                    @change=${(e) => this._addEntity(e.target.value)}
                  />
                  <datalist id="annotations-entities">
                    ${Ue(e).map((t) => A`<option value=${t}>
                          ${W(e, t)}
                        </option>`)}
                  </datalist>` : A`<button @click=${() => this._adding = !0}>
                  + Add entity
                </button>`}
            <span class="muted"
              >Drag across a chart to annotate a span; tap for a moment.</span
            >
          </div>`}`;
	}
};
customElements.get("annotations-timeline") || customElements.define("annotations-timeline", pt);
// src/panel.ts
var mt = class extends V {
	static {
		this.properties = {
			hass: { attribute: !1 },
			narrow: { type: Boolean },
			_tab: { state: !0 },
			_pending: { state: !0 }
		};
	}
	constructor() {
		super(), this.narrow = !1, this._tab = "timeline", this._pending = 0;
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
	_tabButton(e, t, n = 0) {
		return A`<button
      role="tab"
      aria-selected=${this._tab === e ? "true" : "false"}
      @click=${() => this._tab = e}
    >
      ${t} ${n ? A`<span class="badge">${n}</span>` : ""}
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
			case "prompts": return A`<annotations-prompts
          .hass=${this.hass}
        ></annotations-prompts>`;
			case "list": return A`<annotations-list
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-list>`;
			case "settings": return A`<annotations-settings
          .hass=${this.hass}
        ></annotations-settings>`;
			default: return A`<annotations-timeline
          .hass=${this.hass}
        ></annotations-timeline>`;
		}
	}
	render() {
		return A`<header>
        <h1>Annotations</h1>
        <div role="tablist">
          ${this._tabButton("timeline", "Timeline")}
          ${this._tabButton("prompts", "What was that?", this._pending)}
          ${this._tabButton("list", "List")}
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
customElements.get("annotations-panel") || customElements.define("annotations-panel", mt);
// src/card.ts
var ht = class extends V {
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
	render() {
		return A`<ha-card>
      ${this._config?.title ? A`<div class="header">${this._config.title}</div>` : ""}
      <annotations-timeline
        .hass=${this.hass}
        .entities=${this._config?.entities?.length ? this._config.entities : null}
        .hours=${this._config?.hours_to_show ?? 24}
      ></annotations-timeline>
    </ha-card>`;
	}
};
customElements.get("annotations-card") || customElements.define("annotations-card", ht);
var $ = window;
$.customCards = $.customCards ?? [], $.customCards.some((e) => e.type === "annotations-card") || $.customCards.push({
	type: "annotations-card",
	name: "Annotations",
	description: "History with annotations as bands; drag to annotate."
});
