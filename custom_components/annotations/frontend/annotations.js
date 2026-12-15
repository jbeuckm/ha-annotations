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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, _ = g ? g.emptyScript : "", ee = h.reactiveElementPolyfillSupport, v = (e, t) => e, te = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? _ : null;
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
}, ne = (e, t) => !l(e, t), re = {
	attribute: !0,
	type: String,
	converter: te,
	reflect: !1,
	useDefault: !1,
	hasChanged: ne
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var ie = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = re) {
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
		return this.elementProperties.get(e) ?? re;
	}
	static _$Ei() {
		if (this.hasOwnProperty(v("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(v("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(v("properties"))) {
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
			let i = (n.converter?.toAttribute === void 0 ? te : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? te : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? ne)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
ie.elementStyles = [], ie.shadowRootOptions = { mode: "open" }, ie[v("elementProperties")] = /* @__PURE__ */ new Map(), ie[v("finalized")] = /* @__PURE__ */ new Map(), ee?.({ ReactiveElement: ie }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var ae = globalThis, oe = (e) => e, se = ae.trustedTypes, ce = se ? se.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, le = "$lit$", y = `lit$${Math.random().toFixed(9).slice(2)}$`, ue = "?" + y, de = `<${ue}>`, b = document, fe = () => b.createComment(""), pe = (e) => e === null || typeof e != "object" && typeof e != "function", me = Array.isArray, he = (e) => me(e) || typeof e?.[Symbol.iterator] == "function", ge = "[ 	\n\f\r]", _e = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, ve = /-->/g, ye = />/g, be = RegExp(`>|${ge}(?:([^\\s"'>=/]+)(${ge}*=${ge}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), xe = /'/g, Se = /"/g, Ce = /^(?:script|style|textarea|title)$/i, we = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), x = we(1), S = we(2), C = Symbol.for("lit-noChange"), w = Symbol.for("lit-nothing"), Te = /* @__PURE__ */ new WeakMap(), Ee = b.createTreeWalker(b, 129);
function De(e, t) {
	if (!me(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ce === void 0 ? t : ce.createHTML(t);
}
var Oe = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = _e;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === _e ? c[1] === "!--" ? o = ve : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = be) : (Ce.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = be) : o = ye : o === be ? c[0] === ">" ? (o = i ?? _e, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? be : c[3] === "\"" ? Se : xe) : o === Se || o === xe ? o = be : o === ve || o === ye ? o = _e : (o = be, i = void 0);
		let d = o === be && e[t + 1].startsWith("/>") ? " " : "";
		a += o === _e ? n + de : l >= 0 ? (r.push(s), n.slice(0, l) + le + n.slice(l) + y + d) : n + y + (l === -2 ? t : d);
	}
	return [De(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, ke = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Oe(t, n);
		if (this.el = e.createElement(l, r), Ee.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = Ee.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(le)) {
					let t = u[o++], n = i.getAttribute(e).split(y), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Pe : r[1] === "?" ? Fe : r[1] === "@" ? Ie : Ne
					}), i.removeAttribute(e);
				} else e.startsWith(y) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (Ce.test(i.tagName)) {
					let e = i.textContent.split(y), t = e.length - 1;
					if (t > 0) {
						i.textContent = se ? se.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], fe()), Ee.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], fe());
					}
				}
			} else if (i.nodeType === 8) {
				if (i.data === ue) c.push({
					type: 2,
					index: a
				});
				else {
					let e = -1;
					for (; (e = i.data.indexOf(y, e + 1)) !== -1;) c.push({
						type: 7,
						index: a
					}), e += y.length - 1;
				}
			}
			a++;
		}
	}
	static createElement(e, t) {
		let n = b.createElement("template");
		return n.innerHTML = e, n;
	}
};
function Ae(e, t, n = e, r) {
	if (t === C) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = pe(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = Ae(e, i._$AS(e, t.values), i, r)), t;
}
var je = class {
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
		let { el: { content: t }, parts: n } = this._$AD, r = (e?.creationScope ?? b).importNode(t, !0);
		Ee.currentNode = r;
		let i = Ee.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Me(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Le(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = Ee.nextNode(), a++);
		}
		return Ee.currentNode = b, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Me = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = w, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = Ae(this, e, t), pe(e) ? e === w || e == null || e === "" ? (this._$AH !== w && this._$AR(), this._$AH = w) : e !== this._$AH && e !== C && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? he(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== w && pe(this._$AH) ? this._$AA.nextSibling.data = e : this.T(b.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = ke.createElement(De(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new je(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = Te.get(e.strings);
		return t === void 0 && Te.set(e.strings, t = new ke(e)), t;
	}
	k(t) {
		me(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(fe()), this.O(fe()), this, this.options)) : r = n[i], r._$AI(a), i++;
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
}, Ne = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = w, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = w;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = Ae(this, e, t, 0), a = !pe(e) || e !== this._$AH && e !== C, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = Ae(this, r[n + o], t, o), s === C && (s = this._$AH[o]), a ||= !pe(s) || s !== this._$AH[o], s === w ? e = w : e !== w && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === w ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Pe = class extends Ne {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === w ? void 0 : e;
	}
}, Fe = class extends Ne {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== w);
	}
}, Ie = class extends Ne {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = Ae(this, e, t, 0) ?? w) === C) return;
		let n = this._$AH, r = e === w && n !== w || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== w && (n === w || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Le = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		Ae(this, e);
	}
}, Re = {
	M: le,
	P: y,
	A: ue,
	C: 1,
	L: Oe,
	R: je,
	D: he,
	V: Ae,
	I: Me,
	H: Ne,
	N: Fe,
	U: Ie,
	B: Pe,
	F: Le
}, ze = ae.litHtmlPolyfillSupport;
ze?.(ke, Me), (ae.litHtmlVersions ??= []).push("3.3.3");
var Be = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Me(t.insertBefore(fe(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Ve = globalThis, T = class extends ie {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Be(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return C;
	}
};
T._$litElement$ = !0, T.finalized = !0, Ve.litElementHydrateSupport?.({ LitElement: T });
var He = Ve.litElementPolyfillSupport;
He?.({ LitElement: T }), (Ve.litElementVersions ??= []).push("4.2.2");
// src/lib/rank.ts
var Ue = [
	"favourite",
	"meter",
	"annotated",
	"recent",
	"other"
], We = {
	favourite: "Favourites",
	meter: "Meters: energy, power, gas, water",
	annotated: "With annotations",
	recent: "Recent",
	other: "Other entities"
}, Ge = /export|return|feed[\s_-]?in|production|produced|generat|yield|sold|surplus/i, Ke = /solar|(^|[\s_.])pv([\s_]|$)|inverter/i, qe = /consum|import|usage|load/i;
function Je(e) {
	return Ge.test(e) || Ke.test(e) && !qe.test(e);
}
var Ye = /* @__PURE__ */ new Set([
	"energy",
	"power",
	"gas",
	"water"
]);
function Xe(e, t) {
	if (!e) return !1;
	let n = e.entity_id;
	if (t.consumers.includes(n)) return !0;
	if (t.producers.has(n) || !ut(e) || !Ye.has(ct(e))) return !1;
	let r = e.attributes.friendly_name;
	return !Je(`${n} ${typeof r == "string" ? r : ""}`);
}
function Ze(e, t, n) {
	return n.favourites.includes(t) ? "favourite" : Xe(e.states[t], n) ? "meter" : n.annotated.includes(t) ? "annotated" : n.recent.includes(t) ? "recent" : "other";
}
function Qe(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n : t;
}
function $e(e, t, n) {
	let r = (e, t) => {
		let n = e.indexOf(t);
		return n < 0 ? Infinity : n;
	}, i = (t, n) => Qe(e, t).localeCompare(Qe(e, n)) || t.localeCompare(n), a = (t) => {
		let n = e.states[t];
		if (!n) return 3;
		if (ct(n) === "power") return 2;
		let r = n.attributes.state_class;
		return r === "total" || r === "total_increasing" ? 0 : 1;
	};
	switch (t) {
		case "favourite": return (e, t) => r(n.favourites, e) - r(n.favourites, t);
		case "meter": return (e, t) => r(n.consumers, e) - r(n.consumers, t) || a(e) - a(t) || i(e, t);
		case "annotated": return (e, t) => r(n.annotated, e) - r(n.annotated, t) || i(e, t);
		case "recent": return (e, t) => r(n.recent, e) - r(n.recent, t) || i(e, t);
		default: return i;
	}
}
function et(e, t, n) {
	let r = /* @__PURE__ */ new Map();
	for (let i of new Set(t)) {
		let t = Ze(e, i, n);
		r.set(t, [...r.get(t) ?? [], i]);
	}
	return Ue.filter((e) => r.get(e)?.length).map((t) => ({
		group: t,
		title: We[t],
		ids: [...r.get(t)].sort($e(e, t, n))
	}));
}
function tt(e, t) {
	return Object.keys(e.states).filter((n) => Xe(e.states[n], t)).sort($e(e, "meter", t));
}
function nt(e, t, n = 20) {
	let r = /* @__PURE__ */ new Map();
	for (let t of e) {
		let e = r.get(t.id);
		(!e || t.at > e.at) && r.set(t.id, {
			...t,
			why: "viewed"
		});
	}
	for (let e of t) {
		let t = r.get(e.entity_id);
		(!t || e.updated_ms > t.at) && r.set(e.entity_id, {
			id: e.entity_id,
			at: e.updated_ms,
			why: "annotated"
		});
	}
	return [...r.values()].sort((e, t) => t.at - e.at).slice(0, n);
}
// src/lib/picker.ts
var rt = {
	areas: {},
	devices: {},
	entities: {},
	labels: {}
}, it = /^(sensor|number|input_number|counter)\./, at = [
	[/^(k|M|G)?Wh$/, "energy"],
	[/^(k|M|G)?W$/, "power"],
	[/^(gal|L|mL)$/, "water"],
	[/^(ft³|m³|CCF|MCF)$/, "gas"],
	[/^°[CF]$/, "temperature"],
	[/^(V|mV)$/, "voltage"],
	[/^(A|mA)$/, "current"]
], ot = {
	energy: "Energy",
	power: "Power",
	gas: "Gas",
	water: "Water",
	temperature: "Temperature",
	humidity: "Humidity",
	voltage: "Voltage",
	current: "Current",
	monetary: "Cost",
	battery: "Battery",
	illuminance: "Light",
	pressure: "Pressure",
	other: "Other"
};
function st(e) {
	return ot[e] ?? e.charAt(0).toUpperCase() + e.slice(1).replace(/_/g, " ");
}
function ct(e) {
	let t = e.attributes.device_class;
	if (typeof t == "string" && t) return t;
	let n = e.attributes.unit_of_measurement;
	if (typeof n == "string") {
		for (let [e, t] of at) if (e.test(n)) return t;
	}
	return "other";
}
var lt = /* @__PURE__ */ new Set([
	"unavailable",
	"unknown",
	""
]);
function ut(e) {
	return it.test(e.entity_id) ? lt.has(e.state) ? !!(e.attributes.unit_of_measurement || e.attributes.state_class) : Number.isFinite(Number(e.state)) : !1;
}
function dt(e, t, n) {
	let r = [], i = ft(n);
	for (let a of Object.values(e.states)) {
		if (!ut(a)) continue;
		let o = a.entity_id, s = t.entities[o];
		if (s?.hidden) continue;
		let c = s?.device_id ?? null, l = c ? t.devices[c] : void 0, u = s?.area_id ?? l?.area_id ?? null, d = a.attributes.friendly_name, f = a.attributes.unit_of_measurement, p = a.attributes.state_class;
		r.push({
			id: o,
			name: typeof d == "string" && d ? d.replace(/_/g, " ") : o,
			areaId: u,
			area: u ? t.areas[u]?.name ?? null : null,
			deviceId: c,
			device: l ? l.name_by_user ?? l.name ?? null : null,
			labels: (s?.labels ?? []).map((e) => ({
				id: e,
				name: t.labels[e]?.name ?? e
			})),
			kind: ct(a),
			unit: typeof f == "string" ? f : "",
			meter: p === "total" || p === "total_increasing",
			available: !lt.has(a.state),
			annotated: n.annotated.has(o),
			energy: n.energy.has(o),
			watched: n.watched.has(o),
			recent: n.recent.indexOf(o),
			favourite: i.favourites.includes(o),
			usage: Xe(a, i),
			group: Ze(e, o, i)
		});
	}
	return pt(r, e, i);
}
function ft(e) {
	return {
		favourites: e.favourites ?? [],
		consumers: e.consumers ?? [],
		producers: e.producers ?? /* @__PURE__ */ new Set(),
		annotated: [...e.annotated],
		recent: e.recent
	};
}
function pt(e, t, n) {
	let r = (e) => Ue.indexOf(e.group), i = (e) => e.recent < 0 ? Infinity : e.recent;
	return [...e].sort((e, a) => r(e) - r(a) || (t && n && e.group === a.group ? $e(t, e.group, n)(e.id, a.id) : 0) || i(e) - i(a) || e.name.localeCompare(a.name) || e.id.localeCompare(a.id));
}
function mt(e) {
	return We[e];
}
function ht(e, t) {
	let n = (t.text ?? "").toLowerCase().split(/\s+/).filter((e) => e);
	return e.filter((e) => {
		if (!t.unavailable && !e.available || t.area && e.areaId !== t.area || t.kind && e.kind !== t.kind || t.device && e.deviceId !== t.device || t.label && !e.labels.some((e) => e.id === t.label)) return !1;
		if (!n.length) return !0;
		let r = [
			e.name,
			e.id,
			e.area ?? "",
			e.device ?? "",
			st(e.kind),
			...e.labels.map((e) => e.name)
		].join(" ").toLowerCase();
		return n.every((e) => r.includes(e));
	});
}
function gt(e) {
	let t = (e) => {
		let t = /* @__PURE__ */ new Map();
		for (let [n, r] of e) {
			if (!n) continue;
			let e = t.get(n) ?? {
				id: n,
				name: r ?? n,
				count: 0
			};
			e.count += 1, t.set(n, e);
		}
		return [...t.values()].sort((e, t) => e.name.localeCompare(t.name));
	};
	return {
		areas: t(e.map((e) => [e.areaId, e.area])),
		kinds: t(e.map((e) => [e.kind, st(e.kind)])),
		devices: t(e.map((e) => [e.deviceId, e.device])),
		labels: t(e.flatMap((e) => e.labels.map((e) => [e.id, e.name])))
	};
}
function _t(e) {
	let t = (t) => e.filter((e) => e.available && t(e)).map((e) => e.id);
	return [
		{
			id: "favourites",
			name: "★ Favourites",
			ids: t((e) => e.favourite)
		},
		{
			id: "meters",
			name: "Meters (energy, power, gas, water)",
			ids: t((e) => e.usage)
		},
		{
			id: "annotated",
			name: "Everything with annotations",
			ids: t((e) => e.annotated)
		},
		{
			id: "energy",
			name: "Energy dashboard sensors",
			ids: t((e) => e.energy)
		},
		{
			id: "watched",
			name: "Watched entities",
			ids: t((e) => e.watched)
		}
	].filter((e) => e.ids.length);
}
function vt(e) {
	let t = /* @__PURE__ */ new Map();
	for (let n of e) if (n.available) for (let e of n.labels) {
		let r = t.get(e.id) ?? {
			id: e.id,
			name: e.name,
			ids: []
		};
		r.ids.push(n.id), t.set(e.id, r);
	}
	return [...t.values()].sort((e, t) => e.name.localeCompare(t.name));
}
var yt = /^[a-z_]+\.[a-z0-9_]+$/;
function bt(e) {
	let t = /* @__PURE__ */ new Set(), n = (e) => {
		if (Array.isArray(e)) e.forEach(n);
		else if (e && typeof e == "object") for (let [r, i] of Object.entries(e)) r.startsWith("stat_") && typeof i == "string" && yt.test(i) ? t.add(i) : n(i);
	};
	return n(e), t;
}
function xt(e) {
	let t = [], n = (e) => {
		typeof e == "string" && yt.test(e) && !t.includes(e) && t.push(e);
	}, r = e ?? {};
	for (let e of r.energy_sources ?? []) if ([
		"grid",
		"gas",
		"water"
	].includes(e.type ?? "")) {
		n(e.stat_energy_from);
		for (let t of e.flow_from ?? []) n(t.stat_energy_from);
	}
	for (let e of r.device_consumption ?? []) n(e.stat_consumption);
	return t;
}
function St(e) {
	let t = /* @__PURE__ */ new Set(), n = (e) => bt(e).forEach((e) => t.add(e)), r = (e) => {
		if (Array.isArray(e)) e.forEach(r);
		else if (e && typeof e == "object") for (let [n, i] of Object.entries(e)) n === "stat_energy_to" && typeof i == "string" && yt.test(i) ? t.add(i) : r(i);
	}, i = e ?? {};
	for (let e of i.energy_sources ?? []) ["solar", "battery"].includes(e.type ?? "") ? n(e) : r(e);
	return t;
}
function Ct(e) {
	let t = (e, t) => Object.fromEntries((e ?? []).map((e) => [t(e), e]));
	return {
		areas: t(e.areas, (e) => e.area_id),
		devices: t(e.devices, (e) => e.id),
		entities: t(e.entities, (e) => e.entity_id),
		labels: t(e.labels, (e) => e.label_id)
	};
}
var wt = "annotations.picker.recent", Tt = "annotations.views", Et = "annotations.views.last", Dt = (e) => e ?? window.localStorage;
function Ot(e, t, n) {
	try {
		return JSON.parse(Dt(n).getItem(e) ?? "null") ?? t;
	} catch {
		return t;
	}
}
function kt(e, t, n) {
	try {
		Dt(n).setItem(e, JSON.stringify(t));
	} catch {}
}
function At(e) {
	let t = Ot(wt, [], e);
	if (!Array.isArray(t)) return [];
	let n = [];
	for (let e of t) typeof e == "string" ? n.push({
		id: e,
		at: 0
	}) : e && typeof e.id == "string" && typeof e.at == "number" && n.push(e);
	return n;
}
function jt(e, t, n = Date.now()) {
	let r = [...e.map((e) => ({
		id: e,
		at: n
	})), ...At(t).filter((t) => !e.includes(t.id))].slice(0, 30);
	return kt(wt, r, t), r.map((e) => e.id);
}
function Mt(e) {
	let t = Ot(Tt, [], e);
	return Array.isArray(t) ? t.filter((e) => !!e && typeof e.name == "string" && Array.isArray(e.rows)) : [];
}
function Nt(e, t) {
	let n = e.name.trim();
	if (!n) return Mt(t);
	let r = Mt(t).filter((e) => e.name.toLowerCase() !== n.toLowerCase());
	return r.push({
		name: n,
		rows: [...e.rows]
	}), r.sort((e, t) => e.name.localeCompare(t.name)), kt(Tt, r, t), r;
}
function Pt(e, t) {
	kt(Tt, e, t);
}
var Ft = "annotations.views.imported";
function It(e) {
	return Ot(Ft, !1, e) === !0;
}
function Lt(e) {
	kt(Ft, !0, e);
}
function Rt(e, t) {
	let n = new Set(e.map((e) => e.name.toLowerCase()));
	return [...e, ...t.filter((e) => !n.has(e.name.toLowerCase()))].sort((e, t) => e.name.localeCompare(t.name));
}
function zt(e, t) {
	let n = Mt(t).filter((t) => t.name !== e);
	return kt(Tt, n, t), Bt(t) === e && Vt(null, t), n;
}
function Bt(e) {
	let t = Ot(Et, null, e);
	return typeof t == "string" ? t : null;
}
function Vt(e, t) {
	kt(Et, e, t);
}
// src/lib/api.ts
var E = "annotations", Ht = `${E}_changed`;
function D(e, t) {
	return e.connection.sendMessagePromise(t);
}
async function Ut(e, t = {}) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return (await D(e, {
		type: `${E}/list`,
		...n
	})).annotations ?? [];
}
function Wt(e) {
	let t = {
		start_ms: Math.round(e.start),
		end_ms: e.end === null ? null : Math.round(e.end),
		label: e.label.trim(),
		note: e.note,
		tags: e.tags,
		entity_ids: e.entity_ids
	};
	if (e.amount !== void 0 && e.amount !== null && (t.amount = e.amount), e.one_off !== void 0 && (t.one_off = e.one_off), e.parts) {
		let n = Object.fromEntries(Object.entries(e.parts).filter(([t]) => e.entity_ids.includes(t)));
		Object.keys(n).length && (t.parts = n);
	}
	return t;
}
async function Gt(e, t) {
	return (t.id ? await D(e, {
		type: `${E}/update`,
		annotation_id: t.id,
		...Wt(t)
	}) : await D(e, {
		type: `${E}/create`,
		...Wt(t)
	})).annotation;
}
function Kt(e, t) {
	return D(e, {
		type: `${E}/delete`,
		annotation_id: t
	});
}
async function qt(e) {
	let t = await D(e, { type: `${E}/labels` });
	return {
		labels: t.labels ?? [],
		tags: t.tags ?? [],
		uses: t.uses ?? []
	};
}
async function Jt(e, t, n, r) {
	return (await D(e, {
		type: `${E}/propose`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).spans ?? [];
}
async function Yt(e) {
	return (await D(e, { type: `${E}/pending` })).pending ?? [];
}
async function Xt(e) {
	let t = await D(e, { type: `${E}/pending` });
	return {
		pending: t.pending ?? [],
		groups: t.groups ?? []
	};
}
async function Zt(e, t, n) {
	let r = await D(e, {
		type: `${E}/answer_many`,
		pending_ids: t,
		label: n.trim()
	});
	return {
		annotations: r.annotations ?? [],
		closed: r.closed ?? []
	};
}
async function Qt(e, t, n) {
	await D(e, {
		type: `${E}/undo_answers`,
		annotation_ids: t,
		pending_ids: n
	});
}
function $t(e, t, n) {
	return D(e, {
		type: `${E}/answer`,
		pending_id: t,
		label: n.trim()
	});
}
function en(e, t) {
	return D(e, {
		type: `${E}/dismiss`,
		pending_id: t
	});
}
async function tn(e) {
	return (await D(e, { type: `${E}/watched` })).watched ?? [];
}
async function nn(e, t, n) {
	return (await D(e, {
		type: `${E}/set_watched`,
		entity_id: t,
		...n
	})).watched ?? [];
}
async function rn(e) {
	return D(e, { type: `${E}/datapoints_status` });
}
async function an(e) {
	return (await D(e, { type: `${E}/datapoints_sync` })).status;
}
async function on(e) {
	return (await D(e, { type: `${E}/datapoints_export` })).events ?? [];
}
async function sn(e, t, n, r) {
	if (!t.length) return {};
	let i = await D(e, {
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
async function cn(e, t, n, r, i) {
	if (!t.length) return {};
	let a = await D(e, {
		type: "recorder/statistics_during_period",
		start_time: new Date(n - ln).toISOString(),
		end_time: new Date(r).toISOString(),
		statistic_ids: t,
		period: "hour",
		types: [
			"sum",
			"state",
			"mean"
		]
	}), o = {};
	for (let e of t) {
		let t = i(e), n = [];
		for (let r of a[e] ?? []) {
			let e = typeof r.start == "number" ? r.start : Date.parse(r.start), i = t ? r.sum ?? r.state : r.mean;
			typeof i == "number" && Number.isFinite(e) && n.push([t ? e + ln : e, i]);
		}
		o[e] = n;
	}
	return o;
}
var ln = 36e5;
async function un(e) {
	return (await D(e, { type: `${E}/library` })).library ?? {
		known: [],
		starters: []
	};
}
async function dn(e, t, n, r, i) {
	let a = {
		type: `${E}/suggest`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: r === null ? null : Math.round(r)
	};
	return i != null && (a.amount = i), (await D(e, a)).suggestions ?? [];
}
async function fn(e, t, n, r, i) {
	return (await D(e, {
		type: `${E}/changes`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r),
		...i ? { limit: i } : {}
	})).changes ?? [];
}
function pn(e, t, n, r) {
	return D(e, {
		type: `${E}/set_prompt`,
		entity_id: t,
		label: n,
		mode: r
	});
}
async function mn(e, t, n, r) {
	return t.length < 2 ? [] : (await D(e, {
		type: `${E}/changes_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).groups ?? [];
}
async function hn(e, t, n, r) {
	return t.length ? (await D(e, {
		type: `${E}/parts`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).parts ?? {} : {};
}
async function gn(e, t, n, r) {
	return (await D(e, {
		type: `${E}/suggest_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).suggestions ?? [];
}
async function _n(e, t, n, r) {
	return (await D(e, {
		type: `${E}/rename_label`,
		label: t,
		new_label: n,
		...r ? { entity_id: r } : {}
	})).renamed ?? 0;
}
async function vn(e, t, n, r) {
	await D(e, {
		type: `${E}/forget`,
		entity_id: t,
		label: n,
		forgotten: r
	});
}
async function yn(e, t, n, r) {
	await D(e, {
		type: `${E}/reject_guess`,
		entity_ids: t,
		start_ms: Math.round(n),
		label: r
	});
}
async function bn(e) {
	return (await D(e, { type: `${E}/options` })).options;
}
async function xn(e, t) {
	return (await D(e, {
		type: `${E}/set_options`,
		...t
	})).options;
}
async function Sn(e) {
	let t = async (t) => {
		try {
			return await e.connection.sendMessagePromise({ type: t });
		} catch {
			return;
		}
	}, [n, r, i, a] = await Promise.all([
		e.areas ? void 0 : t("config/area_registry/list"),
		e.devices ? void 0 : t("config/device_registry/list"),
		e.entities ? void 0 : t("config/entity_registry/list"),
		t("config/label_registry/list")
	]), o = Ct({
		areas: n,
		devices: r,
		entities: i,
		labels: a
	});
	return {
		areas: e.areas ?? o.areas,
		devices: e.devices ?? o.devices,
		entities: e.entities ?? o.entities,
		labels: o.labels
	};
}
async function Cn(e, t) {
	return (await wn(e, t)).costs;
}
async function wn(e, t, n) {
	if (!t.length) return {
		costs: [],
		reasons: [],
		total: null
	};
	let r = await D(e, {
		type: `${E}/price`,
		items: t.map((e) => ({
			...e,
			start_ms: Math.round(e.start_ms),
			end_ms: e.end_ms == null ? null : Math.round(e.end_ms)
		})),
		...n?.trim() ? { label: n.trim() } : {}
	}), i = r.costs ?? [];
	return {
		costs: i,
		reasons: r.reasons ?? i.map(() => null),
		total: r.total ?? null
	};
}
async function Tn(e, t, n) {
	await D(e, {
		type: `${E}/set_price_meter`,
		label: t,
		entity_id: n
	});
}
function En(e, t) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return D(e, {
		type: `${E}/totals`,
		...n
	});
}
async function Dn(e) {
	let t = await D(e, { type: `${E}/entities` });
	return {
		entities: t.entities ?? [],
		favourites: t.favourites ?? []
	};
}
async function On(e, t, n) {
	return (await D(e, {
		type: `${E}/set_favourites`,
		entity_id: t,
		favourite: n
	})).favourites ?? [];
}
async function kn(e) {
	let t = await D(e, { type: `${E}/views` });
	return {
		views: t.views ?? [],
		stored: !!t.stored
	};
}
async function An(e, t) {
	return {
		views: (await D(e, {
			type: `${E}/set_views`,
			views: t
		})).views ?? t,
		stored: !0
	};
}
async function jn(e) {
	try {
		return await e.connection.sendMessagePromise({ type: "energy/get_prefs" });
	} catch {
		return null;
	}
}
function Mn(e, t) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0));
	return D(e, {
		type: `${E}/compare`,
		...n,
		start_ms: Math.round(t.start_ms),
		end_ms: Math.round(t.end_ms)
	});
}
async function Nn(e) {
	return (await D(e, { type: `${E}/weather` })).weather;
}
async function Pn(e, t) {
	return (await D(e, {
		type: `${E}/set_weather`,
		...t
	})).weather;
}
async function Fn(e, t, n) {
	let r = await D(e, {
		type: `${E}/outdoor_temperature`,
		start_ms: Math.round(t),
		end_ms: Math.round(n)
	});
	return {
		entity_id: r.entity_id ?? null,
		unit: r.unit ?? "",
		points: r.points ?? []
	};
}
// src/lib/timeline.ts
var O = 36e5, In = [
	{
		label: "6 h",
		ms: 6 * O
	},
	{
		label: "24 h",
		ms: 24 * O
	},
	{
		label: "7 d",
		ms: 168 * O
	},
	{
		label: "30 d",
		ms: 720 * O
	}
], Ln = 6e5, Rn = 8784 * O;
function k(e, t, n) {
	let r = e.to - e.from, i = Math.min(Rn, Math.max(Ln, r * t)), a = n ?? e.from + r / 2, o = a - i * ((a - e.from) / r);
	return {
		from: o,
		to: o + i
	};
}
function zn(e, t) {
	let n = (e.to - e.from) * t;
	return {
		from: e.from + n,
		to: e.to + n
	};
}
function Bn(e, t) {
	return {
		from: t - e,
		to: t
	};
}
var A = (e, t, n) => (e - t.from) / Math.max(1, t.to - t.from) * n, Vn = (e, t, n) => t <= 2 * n ? t / 2 : Math.min(t - n, Math.max(n, e)), Hn = (e, t, n) => t.from + e / Math.max(1, n) * (t.to - t.from);
function Un(e, t, n, r, i = 4) {
	let a = Math.max(0, Math.min(r, Math.min(e, t))), o = Math.max(0, Math.min(r, Math.max(e, t))), s = Math.round(Hn(a, n, r));
	return o - a < i ? {
		start: s,
		end: null
	} : {
		start: s,
		end: Math.round(Hn(o, n, r))
	};
}
var Wn = (e) => e.entity_ids.length === 0;
function Gn(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start - t.start)) for (let e of n.entity_ids) t.includes(e) || t.push(e);
	return t;
}
function Kn(e, t, n) {
	return [...e, ...t.filter((t) => !e.includes(t))].filter((e) => !n.includes(e));
}
var qn = [
	"#3b82f6",
	"#f59e0b",
	"#06b6d4",
	"#a16207",
	"#8b5cf6",
	"#ec4899",
	"#64748b",
	"#1e3a8a"
];
function Jn(e) {
	let t = /^#([0-9a-f]{6})$/i.exec(e.trim());
	if (!t) return null;
	let n = parseInt(t[1], 16);
	return [
		n >> 16 & 255,
		n >> 8 & 255,
		n & 255
	];
}
function Yn([e, t, n]) {
	let [r, i, a] = [
		e / 255,
		t / 255,
		n / 255
	], o = Math.max(r, i, a), s = Math.min(r, i, a), c = (o + s) / 2, l = o - s;
	if (l === 0) return [
		0,
		0,
		c
	];
	let u = l / (1 - Math.abs(2 * c - 1)), d;
	return d = o === r ? (i - a) / l % 6 : o === i ? (a - r) / l + 2 : (r - i) / l + 4, [
		(d * 60 + 360) % 360,
		u,
		c
	];
}
function Xn(e) {
	let t = Jn(e);
	if (!t) return null;
	let [n, r, i] = Yn(t);
	return r < .25 || i < .12 || i > .9 ? null : n < 15 || n >= 335 ? "red" : n >= 70 && n < 165 ? "green" : null;
}
function Zn(e) {
	return Xn(e) !== null;
}
var Qn = {
	red: "#8b5cf6",
	green: "#3b82f6"
};
function $n(e) {
	let t = Xn(e);
	if (t) return Qn[t];
	let n = Jn(e);
	if (!n) return qn[0];
	let r = qn[0], i = Infinity;
	for (let e of qn) {
		let [t, a, o] = Jn(e), s = (n[0] + t) / 2, c = (2 + s / 256) * (n[0] - t) ** 2 + 4 * (n[1] - a) ** 2 + (2 + (255 - s) / 256) * (n[2] - o) ** 2;
		c < i && (i = c, r = e);
	}
	return r;
}
function j(e) {
	if (e.color) return Zn(e.color) ? $n(e.color) : e.color;
	let t = 0;
	for (let n of e.label.toLowerCase()) t = t * 31 + n.charCodeAt(0) | 0;
	return qn[Math.abs(t) % qn.length];
}
function er(e, t) {
	let n = [];
	for (let r of e) r[0] <= t.to && n.push(r);
	let r = n.filter(([e]) => e >= t.from), i = n.filter(([e]) => e < t.from).pop();
	return i ? [i, ...r] : r;
}
function tr(e, t, n, r = 4) {
	let i = er(e, t);
	if (!i.length) return null;
	let a = i.map(([, e]) => e), o = Math.min(...a), s = Math.max(...a);
	return (e) => s === o ? n / 2 : Math.round((r + (1 - (e - o) / (s - o)) * (n - 2 * r)) * 10) / 10;
}
function nr(e, t, n, r, i = 4, a) {
	let o = er(e, t), s = a ?? tr(e, t, r, i);
	if (!o.length || !s) return "";
	let c = "";
	for (let [e, r] of o) {
		let i = Math.round(Math.max(0, A(e, t, n)) * 10) / 10;
		c += c ? `H${i}V${s(r)}` : `M${i} ${s(r)}`;
	}
	return `${c}H${n}`;
}
function rr(e, t, n, r) {
	let i = n.map((e, t) => ({
		start: e,
		end: n[t + 1] ?? e + r,
		amount: 0
	})), a = er(e, t);
	for (let e = 1; e < a.length; e++) {
		let [t, n] = a[e], r = n - a[e - 1][1];
		if (r <= 0) continue;
		let o = i.find((e) => t >= e.start && t < e.end);
		o && (o.amount += r);
	}
	for (let e of i) e.amount = Math.round(e.amount * 1e3) / 1e3;
	return i;
}
var ir = 168 * O - 6e4, ar = (e) => e.to - e.from >= ir;
function or(e, t) {
	if (ar(e)) {
		let n = t(e);
		return {
			starts: [(n[0] ?? e.from) - 24 * O, ...n].filter((t) => t + 24 * O > e.from),
			size: 24 * O
		};
	}
	let n = [];
	for (let t = Math.floor(e.from / O) * O; t < e.to; t += O) n.push(t);
	return {
		starts: n,
		size: O
	};
}
function sr(e, t, n) {
	let r = Math.max(1, t - e), i = e, a = t;
	for (let [o] of n) if (o <= e && e - o <= r) i = o;
	else if (o > e && o <= t) a = o;
	else if (o > t) break;
	return a > i ? {
		start: i,
		end: a
	} : {
		start: e,
		end: t
	};
}
// src/lib/axis.ts
function M(e) {
	let t = e?.locale, n = t?.time_format, r = n === "12" ? !0 : n === "24" ? !1 : n === "system" ? new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 : void 0, i = t?.time_zone === "local" ? void 0 : e?.config?.time_zone;
	return {
		language: t?.language,
		timeZone: i,
		hour12: r
	};
}
var cr = /* @__PURE__ */ new Map();
function N(e, t) {
	let n = JSON.stringify([e, t]), r = cr.get(n);
	if (!r) {
		let i = t.hour ? t.hourCycle ? {} : lr(e) ? { hour12: !0 } : {
			hourCycle: "h23",
			hour: "2-digit"
		} : {};
		r = new Intl.DateTimeFormat(e.language, {
			...t,
			...i,
			timeZone: e.timeZone
		}), cr.set(n, r);
	}
	return r;
}
function lr(e) {
	return e.hour12 === void 0 ? !!new Intl.DateTimeFormat(e.language, { hour: "numeric" }).resolvedOptions().hour12 : e.hour12;
}
function P(e, t) {
	let n = N({
		language: "en-US",
		timeZone: t
	}, {
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		hourCycle: "h23"
	}).formatToParts(e), r = (e) => Number(n.find((t) => t.type === e)?.value ?? 0);
	return {
		y: r("year"),
		mo: r("month"),
		d: r("day"),
		h: r("hour") % 24,
		mi: r("minute")
	};
}
function ur(e, t) {
	let n = P(e, t);
	return Date.UTC(n.y, n.mo - 1, n.d, n.h, n.mi) - Math.floor(e / 6e4) * 6e4;
}
function dr(e, t, n, r, i) {
	let a = Date.UTC(e, t - 1, n, r), o = ur(a, i), s = a - o, c = ur(s, i);
	return c === o ? s : a - c;
}
function fr(e, t) {
	let n = [], r = P(e.from, t);
	for (let i = Date.UTC(r.y, r.mo - 1, r.d);; i += 24 * O) {
		let r = new Date(i), a = dr(r.getUTCFullYear(), r.getUTCMonth() + 1, r.getUTCDate(), 0, t);
		if (a > e.to || (a >= e.from && n.push(a), n.length > 400)) break;
	}
	return n;
}
var pr = 6.7, mr = 10, hr = [
	1,
	2,
	3,
	6,
	12
], gr = [
	1,
	2,
	7,
	14
], _r = {
	hour: "numeric",
	minute: "2-digit"
}, vr = [{
	weekday: "short",
	month: "short",
	day: "numeric"
}, {
	month: "short",
	day: "numeric"
}], yr = (e) => e.length * pr;
function br(e, t, n = {}, r, i = 0) {
	let a = Math.max(1, e.to - e.from), o = a <= 53568e5 ? fr(e, n.timeZone) : [], s = (e) => e / a * t, c = a <= 50 * O, l = N(n, _r).format(dr(2026, 12, 9, 22, n.timeZone)), u = N(n, vr[1]), d = u.format(Date.UTC(2026, 11, 29, 12)), f, p, m = u;
	if (c) {
		let t = Math.max(yr(l), yr(d)), r = hr.find((e) => s(e * 36e5) >= t + mr) ?? 24;
		f = r * O, p = Sr(e, r, n.timeZone);
	} else {
		let e = gr.find((e) => s(e * 24 * 36e5) >= yr(d) + mr) ?? Math.ceil(a / 864e5 / Math.max(1, t / 80));
		f = e * 24 * O, p = o.filter((t) => xr(t, n.timeZone) % e === 0);
		let r = N(n, vr[0]), i = r.format(Date.UTC(2026, 11, 30, 12));
		s(f) >= yr(i) + mr && (m = r);
	}
	let h = p.map((r) => {
		let i = o.includes(r);
		return {
			ms: r,
			day: i,
			label: i || !c ? m.format(r) : N(n, _r).format(r),
			x: A(r, e, t),
			anchor: "middle"
		};
	}), g = null, _ = [], ee = (e, n, r = 0) => e >= 0 && n <= t + r && _.every(([t, r]) => n + mr / 2 <= t || e >= r + mr / 2), v = Math.max(6e5, a * .02);
	if (r !== void 0 && r >= e.from && r <= e.to + v) {
		let n = A(Math.min(r, e.to), e, t), a = yr("now"), o = n + a / 2 > t + i ? "end" : n - a / 2 < 0 ? "start" : "middle", s = o === "end" ? n - a : o === "start" ? n : n - a / 2;
		_.push([s, s + a]), g = {
			x: n,
			label: "now",
			anchor: o
		};
	}
	let te = [...h.keys()].sort((e, t) => Number(h[t].day) - Number(h[e].day) || e - t);
	for (let e of te) {
		let n = h[e], r = yr(n.label), i = n.x - r / 2;
		i < 0 && n.x >= 0 && n.x < r / 2 + 2 ? (i = n.x, n.anchor = "start") : i + r > t && n.x <= t && n.x > t - r / 2 - 2 && (i = n.x - r, n.anchor = "end"), ee(i, i + r) ? _.push([i, i + r]) : n.label = "";
	}
	return {
		ticks: h,
		days: o,
		now: g,
		step: f
	};
}
function xr(e, t) {
	let n = P(e, t);
	return Math.round(Date.UTC(n.y, n.mo - 1, n.d) / (24 * O)) + 3;
}
function Sr(e, t, n) {
	let r = [], i = P(e.from, n);
	for (let a = Date.UTC(i.y, i.mo - 1, i.d); a <= e.to + 24 * O; a += 24 * O) {
		let i = new Date(a), [o, s, c] = [
			i.getUTCFullYear(),
			i.getUTCMonth() + 1,
			i.getUTCDate()
		];
		for (let i = 0; i < 24; i += t) {
			let t = dr(o, s, c, i, n);
			if (t < e.from || t > e.to) continue;
			let a = P(t, n);
			a.h === i && a.d === c && (r.includes(t) || r.push(t));
		}
	}
	return r.sort((e, t) => e - t);
}
function Cr(e, t, n = 5) {
	if (!(t > e)) {
		let n = Math.abs(e) * .05 || 1;
		e -= n, t += n;
	}
	let r = (t - e) / Math.max(1, n - 1), i = 10 ** Math.floor(Math.log10(r));
	for (let a = 0; a < 20; a++) {
		for (let a of [
			1,
			2,
			2.5,
			5
		]) {
			let o = a * i;
			if (o < r * .999) continue;
			let s = Math.floor(e / o + 1e-9), c = Math.ceil(t / o - 1e-9);
			if (c - s + 1 > n) continue;
			let l = wr(o), u = [];
			for (let e = s; e <= c; e++) u.push(Number((e * o).toFixed(l)) || 0);
			return {
				ticks: u,
				step: o,
				decimals: l
			};
		}
		i *= 10;
	}
	return {
		ticks: [e, t],
		step: t - e,
		decimals: 2
	};
}
function wr(e) {
	let t = 0;
	for (; t < 8 && Math.abs(Math.round(e * 10 ** t) - e * 10 ** t) > 1e-6;) t++;
	return t;
}
function Tr(e, t, n, r, i = {}) {
	let a = er(e, t);
	if (!a.length) return null;
	let o = i.cumulative ? a[0][1] : 0, s = a.map(([, e]) => e - o), c = Math.min(...s), l = Math.max(...s), u = Math.max(3, Math.min(r > 100 ? Math.min(12, Math.floor(r / 30) + 1) : 5, Math.floor(r / 18) + 1)), d = i.cumulative || i.usage, { ticks: f, decimals: p } = Cr(d ? Math.min(0, c) : c, d && c >= 0 && l <= 0 ? 1 : l, u), m = f[0], h = f[f.length - 1], g = (e) => Math.round((n + (1 - (e - o - m) / (h - m)) * r) * 10) / 10, _ = new Intl.NumberFormat(i.language, {
		minimumFractionDigits: p,
		maximumFractionDigits: p
	});
	return {
		y: g,
		base: o,
		ticks: f.map((e) => ({
			value: e,
			y: g(e + o),
			label: i.cumulative && e > 0 ? `+${_.format(e)}` : _.format(e)
		}))
	};
}
function F(e, t = {}) {
	return N(t, _r).format(e);
}
function Er(e, t = {}) {
	return N(t, {
		weekday: "short",
		month: "short",
		day: "numeric",
		..._r
	}).format(e);
}
function Dr(e, t = {}) {
	return N(t, {
		month: "short",
		day: "numeric",
		..._r
	}).format(e);
}
function I(e, t, n = {}) {
	if (t === null || t <= e) return F(e, n);
	let r = P(e, n.timeZone), i = P(t, n.timeZone);
	if (r.y !== i.y || r.mo !== i.mo || r.d !== i.d) return `${F(e, n)}–${Er(t, n)}`;
	let a = N(n, _r), o = (e) => a.formatToParts(e).find((e) => e.type === "dayPeriod")?.value;
	return `${o(e) && o(e) === o(t) ? a.formatToParts(e).filter((e) => e.type === "hour" || e.type === "minute" || e.type === "literal").map((e) => e.value).join("").trim() : F(e, n)}–${F(t, n)}`;
}
function L(e) {
	let t = Math.max(0, Math.round(e / 6e4));
	if (t < 60) return `${t} min`;
	let n = Math.floor(t / 60);
	if (n < 24) {
		let e = t % 60;
		return e ? `${n} h ${e} min` : `${n} h`;
	}
	let r = Math.floor(n / 24), i = n % 24;
	return i ? `${r} d ${i} h` : `${r} d`;
}
function Or(e, t, n) {
	let r = Math.abs(e), i = new Intl.NumberFormat(n, r > 0 && r < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: r >= 100 ? 1 : 2 }).format(e);
	return t ? `${i} ${t}` : i;
}
function kr(e, t = {}) {
	return N(t, { weekday: "short" }).format(e);
}
function Ar(e, t, n, r) {
	let i = I(e, t, n);
	return r ? `${kr(e, n)} ${i}` : i;
}
function jr(e) {
	return e.to - e.from > 26 * O;
}
function R(e, t = {}) {
	return N(t, {
		weekday: "short",
		month: "short",
		day: "numeric",
		...P(e, t.timeZone).y === P(Date.now(), t.timeZone).y ? {} : { year: "numeric" }
	}).format(e);
}
function Mr(e, t, n = 0) {
	let r = P(e, t), i = new Date(Date.UTC(r.y, r.mo - 1, r.d + n));
	return dr(i.getUTCFullYear(), i.getUTCMonth() + 1, i.getUTCDate(), 0, t);
}
function Nr(e, t, n) {
	let r = Mr(t, n);
	return e === "today" ? {
		from: r,
		to: t
	} : {
		from: Mr(t, n, -1),
		to: r
	};
}
function Pr(e, t, n) {
	let r = (e, t) => Math.abs(e - t) < 9e4, i = Nr("today", t, n);
	if (r(e.from, i.from) && r(e.to, t)) return "today";
	let a = Nr("yesterday", t, n);
	return r(e.from, a.from) && r(e.to, a.to) ? "yesterday" : null;
}
// src/lib/format.ts
function z(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function B(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function V(e, t) {
	let n = e.states[t]?.attributes.state_class;
	return n === "total" || n === "total_increasing";
}
function Fr(e) {
	return Object.values(e.states).filter((e) => /^(sensor|number|input_number)\./.test(e.entity_id) && e.state !== "" && Number.isFinite(Number(e.state))).map((e) => e.entity_id).sort();
}
function Ir(e, t, n) {
	return new Intl.NumberFormat(n, { maximumFractionDigits: t }).format(e);
}
function H(e, t, n) {
	let r = Ir(Math.round(e * 100) / 100, 2, n);
	return t ? `${r} ${t}` : r;
}
function Lr(e, t, n) {
	return new Date(e).toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: n
	});
}
function Rr(e, t, n, r) {
	let i = new Date(e).toLocaleDateString(n, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: r
	}), a = Lr(e, n, r);
	return t === null || t <= e ? `${i}, ${a}` : `${i}, ${a}–${new Date(e).toDateString() === new Date(t).toDateString() ? Lr(t, n, r) : Rr(t, null, n, r)}`;
}
function zr(e, t) {
	let n;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n;
}
function Br(e, t, n) {
	let r = zr(e, t), i = zr(e, n);
	return r === void 0 || i === void 0 || i < r ? null : Math.round((i - r) * 1e3) / 1e3;
}
function Vr(e) {
	let t = /* @__PURE__ */ new Set(), n = [];
	for (let r of e.split(",")) {
		let e = r.trim().replace(/\s+/g, " ");
		e && !t.has(e.toLowerCase()) && (t.add(e.toLowerCase()), n.push(e));
	}
	return n;
}
function Hr(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}T${n(t.getHours())}:${n(t.getMinutes())}`;
}
function Ur(e) {
	if (!e) return null;
	let t = new Date(e).getTime();
	return Number.isFinite(t) ? t : null;
}
function U(e) {
	return /^(k|M)?W$/.test(e);
}
function Wr(e, t, n) {
	let r = t === "W" ? e / 1e3 : t === "MW" ? e * 1e3 : e, i = Math.abs(r), a = i >= 100 ? 0 : i >= 10 ? 1 : 2;
	return `${Ir(Number(r.toFixed(a)), a, n)} kWh`;
}
function Gr(e, t, n, r, i, a) {
	let o = (n - t) / 36e5, s = [Wr(e, r, a)];
	return o > 0 && s.push(`avg ${Kr(e / o, r, a)}`), i != null && Number.isFinite(i) && s.push(`peak ${Kr(i, r, a)}`), s.join(" · ");
}
function Kr(e, t, n) {
	return t === "W" && Math.abs(e) >= 1e3 ? `${new Intl.NumberFormat(n, {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1
	}).format(e / 1e3)} kW` : `${Ir(Math.round(e), 0, n)} ${t}`.trim();
}
function qr(e) {
	let [t, ...n] = e;
	return t ? [...t.why ? [t.why] : [], ...n.filter((e) => e.missing?.length && e.why).map((e) => `${e.label}: ${e.why}`)] : [];
}
function Jr(e) {
	return e?.themes?.darkMode ? "dark" : "light";
}
function W(e, t, n, r = 2) {
	try {
		return new Intl.NumberFormat(n, {
			style: "currency",
			currency: t,
			minimumFractionDigits: r,
			maximumFractionDigits: r
		}).format(e);
	} catch {
		return `${e.toFixed(r)} ${t}`;
	}
}
function Yr(e, t) {
	let n = W(e.cost, e.currency, t);
	return [
		e.approx ? `≈${n}` : n,
		e.grid_price ? " at grid price" : "",
		e.approx === "earliest" ? " (earliest known price)" : ""
	].join("");
}
function Xr(e, t) {
	return e ? ` · ${Yr(e, t)}` : "";
}
function Zr(e, t = {}) {
	switch (e?.reason) {
		case "unmatched": return "not matched to an Energy source";
		case "no_price": return "no price configured";
		case "no_price_before": return e.since == null ? "no price then" : `no price before ${Dr(e.since, t)}`;
		case "no_price_then": return "no price recorded then";
		default: return "no price";
	}
}
function Qr(e, t = Date.now()) {
	if (!e) return "earlier";
	let n = Math.max(0, t - e) / 1e3;
	return n < 60 ? "just now" : n < 3600 ? `${Math.floor(n / 60)} min ago` : n < 86400 ? `${Math.floor(n / 3600)} h ago` : `${Math.floor(n / 86400)} d ago`;
}
// src/components/no-cost.ts
function $r(e) {
	return x`<button
    type="button"
    class="no-cost"
    title=${e}
    aria-label=${`No cost: ${e}`}
    @click=${(e) => {
		e.preventDefault(), e.stopPropagation(), e.currentTarget.toggleAttribute("open");
	}}
  >
    —<span class="why">${e}</span>
  </button>`;
}
var ei = o`
  button.no-cost {
    all: unset;
    cursor: help;
    border-bottom: 1px dotted currentColor;
  }
  button.no-cost:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
  }
  button.no-cost .why {
    display: none;
    margin-left: 4px;
    font-size: 0.9em;
    color: var(--secondary-text-color);
  }
  button.no-cost[open] .why {
    display: inline;
  }
`, G = o`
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
    /* Still readable on a light card: a muted colour, not see-through. */
    color: var(--disabled-text-color, #8a8a8a);
    border-color: var(--divider-color, #ccc);
    cursor: default;
  }
  /* Two or three choices side by side, the one in use filled in. */
  .seg {
    display: inline-flex;
    flex: none;
    border: 1px solid var(--divider-color, #ccc);
    border-radius: 18px;
    overflow: hidden;
  }
  .seg button {
    border: 0;
    border-radius: 0;
    padding: 4px 12px;
    white-space: nowrap;
  }
  .seg button + button {
    border-left: 1px solid var(--divider-color, #ccc);
  }
  .seg button[aria-pressed="true"] {
    background: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
    font-weight: 500;
  }
  .seg button:focus-visible {
    outline: 2px solid var(--primary-color, #03a9f4);
    outline-offset: -2px;
  }
  /* A menu behind an icon button (see lib/ha menu). */
  details.menu {
    position: relative;
    display: inline-block;
  }
  details.menu > summary {
    list-style: none;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    cursor: pointer;
    color: var(--secondary-text-color);
  }
  details.menu > summary::-webkit-details-marker {
    display: none;
  }
  details.menu > summary:hover,
  details.menu > summary:focus-visible,
  details.menu[open] > summary {
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    outline: none;
  }
  details.menu > summary:focus-visible {
    box-shadow: 0 0 0 2px var(--primary-color, #03a9f4);
  }
  .menu-items {
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    z-index: 6;
    display: flex;
    flex-direction: column;
    min-width: 180px;
    padding: 4px 0;
    border-radius: 8px;
    background: var(--card-background-color, #fff);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  }
  .menu-items .menu-item {
    border: 0;
    border-radius: 0;
    text-align: left;
    padding: 10px 16px;
    min-height: 44px;
    white-space: nowrap;
    background: transparent;
  }
  .menu-items .menu-item:hover,
  .menu-items .menu-item:focus-visible {
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
  }
  .menu-items .tick {
    display: inline-block;
    width: 1.4em;
    color: var(--primary-color, #03a9f4);
  }
  label.toggle {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    cursor: pointer;
  }
  /* A tip or note in Home Assistant's alert style, where ha-alert is not
   * loaded: a tinted box with a coloured edge, readable on either theme. */
  .alert {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 12px;
    padding: 8px 12px;
    border-radius: 4px;
    border-left: 4px solid var(--info-color, #039be5);
    background: color-mix(in srgb, var(--info-color, #039be5) 12%, transparent);
    color: var(--primary-text-color);
  }
  .alert.warning {
    border-left-color: var(--warning-color, #ffa600);
    background: color-mix(
      in srgb,
      var(--warning-color, #ffa600) 12%,
      transparent
    );
  }
  /* On a phone, everything tapped is at least 44 px tall. */
  @media (max-width: 600px) {
    button,
    select,
    input:not([type="checkbox"]):not([type="radio"]),
    ha-button,
    ha-select {
      min-height: 44px;
    }
    .seg button {
      min-height: 44px;
      min-width: 44px;
    }
    /* Home Assistant's chips are 32 px: the space around one is tapped
     * too. */
    ha-assist-chip,
    ha-filter-chip {
      padding: 6px 0;
    }
    summary {
      min-height: 44px;
    }
    label:has(> input[type="checkbox"]) {
      min-height: 44px;
    }
    label.cell-check {
      display: inline-grid;
      place-items: center;
      min-width: 44px;
      min-height: 44px;
    }
    input[type="checkbox"] {
      width: 22px;
      height: 22px;
    }
    label.toggle,
    label.check {
      min-height: 44px;
    }
    details.menu > summary {
      width: 44px;
      height: 44px;
    }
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
`, ti = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_items: { state: !0 },
			_query: { state: !0 },
			_from: { state: !0 },
			_to: { state: !0 },
			_general: { state: !0 }
		};
	}
	constructor() {
		super(), this._key = "", this._items = null, this._query = "", this._from = "", this._to = "", this._general = !1;
	}
	static {
		this.styles = [
			G,
			ei,
			o`
      :host {
        display: block;
      }
      .filters {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        align-items: center;
        padding: 12px 16px;
      }
      .filters input.search {
        flex: 1 1 14em;
        min-width: 0;
      }
      .filters label.range {
        display: inline-flex;
        gap: 4px;
        align-items: center;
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
      li:hover,
      li:focus-within {
        background: var(--secondary-background-color, #f7f7f7);
      }
      .meta:focus-visible {
        outline: 2px solid var(--primary-color, #03a9f4);
        outline-offset: 2px;
        border-radius: 2px;
      }
      mark {
        background: color-mix(
          in srgb,
          var(--primary-color, #03a9f4) 28%,
          transparent
        );
        color: inherit;
        border-radius: 2px;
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
      @media (max-width: 600px) {
        .meta {
          min-height: 44px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
      }
      .note {
        display: block;
        font-size: 0.9em;
      }
      .empty {
        padding: 16px;
      }
    `
		];
	}
	updated() {
		let e = `${this._from}|${this._to}|${this._general}`;
		this.hass && e !== this._key && (this._key = e, this.refresh());
	}
	async refresh() {
		if (!this.hass) return;
		let e = (e, t) => {
			if (!e) return;
			let n = (/* @__PURE__ */ new Date(`${e}T00:00`)).getTime();
			return Number.isFinite(n) ? n + (t ? 864e5 : 0) : void 0;
		};
		this._items = await Ut(this.hass, {
			start_ms: e(this._from, !1),
			end_ms: e(this._to, !0),
			general: this._general || void 0,
			limit: 2e3
		});
	}
	render() {
		let e = this.hass;
		if (!e) return w;
		let t = ni(this._query), n = (this._items ?? []).filter((n) => ii(e, n, t));
		return x`<div class="filters">
        <input
          class="search"
          type="search"
          placeholder="Search labels, notes, tags, entities"
          aria-label="Search"
          .value=${this._query}
          @input=${(e) => this._query = e.target.value}
        />
        <label class="range muted"
          >From
          <input
            class="from"
            type="date"
            aria-label="From"
            .value=${this._from}
            @change=${(e) => this._from = e.target.value}
          />
        </label>
        <label class="range muted"
          >to
          <input
            class="to"
            type="date"
            aria-label="To"
            .value=${this._to}
            @change=${(e) => this._to = e.target.value}
          />
        </label>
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
      ${this._items === null ? x`<div class="empty muted">Loading…</div>` : n.length ? x`<ul>
              ${n.map((n) => {
			let r = n.entity_ids.length ? n.entity_ids.map((r) => {
				let i = n.cost_missing?.[r];
				return x`·
                      ${si(li(e, n, r), t)}${i && n.end !== null ? x` · ${$r(Zr(i, M(e)))}` : w} `;
			}) : "· General", i = () => this.dispatchEvent(new CustomEvent("show-annotation", {
				detail: { annotation: n },
				bubbles: !0,
				composed: !0
			}));
			return x`<li @click=${i}>
                  <span class="dot" style="background:${j(n)}"></span>
                  <span
                    class="meta"
                    role="button"
                    tabindex="0"
                    @keydown=${(e) => {
				(e.key === "Enter" || e.key === " ") && (e.preventDefault(), i());
			}}
                  >
                    <span class="label">${si(n.label, t)}</span>
                    <span class="muted">
                      · ${ci(e, n)}
                      ${r}${n.entity_ids.length ? ui(e, n) : ""}
                      ${n.tags.length ? si(`· #${n.tags.join(" #")}`, t) : ""}
                      ${ai(n, t)}
                    </span>
                    ${n.note ? x`<span class="note muted"
                          >${si(oi(n.note, t), t)}</span
                        >` : w}
                  </span>
                </li>`;
		})}
            </ul>` : x`<div class="empty muted">No annotations match.</div>`}`;
	}
};
function ni(e) {
	return e.toLowerCase().split(/\s+/).map((e) => e.trim()).filter(Boolean);
}
function ri(e, t) {
	let n = e.toLowerCase();
	return t.some((e) => n.includes(e));
}
function ii(e, t, n) {
	if (!n.length) return !0;
	let r = [
		t.label,
		t.note,
		...t.tags,
		...t.entity_ids,
		...t.entity_ids.map((t) => z(e, t)),
		t.entity_ids.length ? "" : "general"
	].join("\n").toLowerCase();
	return n.every((e) => r.includes(e));
}
function ai(e, t) {
	if (!t.length) return "";
	let n = e.entity_ids.filter((e) => ri(e, t));
	return n.length ? si(` · ${n.join(", ")}`, t) : "";
}
function oi(e, t, n = 140) {
	let r = e.replace(/\s+/g, " ").trim();
	if (r.length <= n) return r;
	let i = r.toLowerCase(), a = Math.min(...t.map((e) => i.indexOf(e)).filter((e) => e >= 0), 2 ** 53 - 1);
	if (a === 2 ** 53 - 1) return `${r.slice(0, n)}…`;
	let o = Math.max(0, a - 40), s = r.slice(o, o + n);
	return `${o ? "…" : ""}${s}${o + n < r.length ? "…" : ""}`;
}
function si(e, t) {
	if (!t.length || !e) return e;
	let n = t.map((e) => e.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), r = RegExp(`(${n.join("|")})`, "gi");
	return e.split(r).map((e, t) => t % 2 == 1 ? x`<mark>${e}</mark>` : e);
}
function ci(e, t) {
	let n = M(e);
	return `${R(t.start, n)}, ${I(t.start, t.end, n)}`;
}
function li(e, t, n) {
	let r = z(e, n);
	if (t.end === null) return r;
	let i = B(e, n), a = t.parts?.[n], o = t.entity_ids[0] === n;
	if (t.entity_ids.length > 1 && a?.amount === 0) return `${r} no change`;
	let s = a?.amount ?? (o ? t.amount : null) ?? null, c = s ?? t.estimated?.[n] ?? null;
	if (c == null) return r;
	let l = s == null ? "≈" : "", u = t.costs?.[n], d = u?.counted === !1 ? "" : Xr(u, e.locale?.language);
	return U(i) ? `${r} ${l}${Wr(c, i, e.locale?.language)}${d}` : `${r} ${l}${H(c, i, e.locale?.language)}${d}`;
}
function ui(e, t) {
	let n = Object.values(t.costs ?? {});
	if (!t.cost || n.length < 2) return "";
	let r = W(t.cost.total, t.cost.currency, e.locale?.language), i = n.filter((e) => e.counted !== !1).length, a = t.cost.priced_by ?? [];
	if (i < n.length && a.length) {
		let t = a.map((t) => z(e, t)).join(", ");
		return i > 1 ? ` · total ${r}, priced from: ${t}` : ` · priced from: ${t}`;
	}
	return ` · total ${r}`;
}
customElements.get("annotations-list") || customElements.define("annotations-list", ti);
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directive.js
var di = {
	ATTRIBUTE: 1,
	CHILD: 2,
	PROPERTY: 3,
	BOOLEAN_ATTRIBUTE: 4,
	EVENT: 5,
	ELEMENT: 6
}, fi = (e) => (...t) => ({
	_$litDirective$: e,
	values: t
}), pi = class {
	constructor(e) {}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AT(e, t, n) {
		this._$Ct = e, this._$AM = t, this._$Ci = n;
	}
	_$AS(e, t) {
		return this.update(e, t);
	}
	update(e, t) {
		return this.render(...t);
	}
}, { I: mi } = Re, hi = (e) => e, gi = (e) => e.strings === void 0, _i = () => document.createComment(""), vi = (e, t, n) => {
	let r = e._$AA.parentNode, i = t === void 0 ? e._$AB : t._$AA;
	if (n === void 0) n = new mi(r.insertBefore(_i(), i), r.insertBefore(_i(), i), e, e.options);
	else {
		let t = n._$AB.nextSibling, a = n._$AM, o = a !== e;
		if (o) {
			let t;
			n._$AQ?.(e), n._$AM = e, n._$AP !== void 0 && (t = e._$AU) !== a._$AU && n._$AP(t);
		}
		if (t !== i || o) {
			let e = n._$AA;
			for (; e !== t;) {
				let t = hi(e).nextSibling;
				hi(r).insertBefore(e, i), e = t;
			}
		}
	}
	return n;
}, yi = (e, t, n = e) => (e._$AI(t, n), e), bi = {}, xi = (e, t = bi) => e._$AH = t, Si = (e) => e._$AH, Ci = (e) => {
	e._$AR(), e._$AA.remove();
}, wi = (e, t, n) => {
	let r = /* @__PURE__ */ new Map();
	for (let i = t; i <= n; i++) r.set(e[i], i);
	return r;
}, Ti = fi(class extends pi {
	constructor(e) {
		if (super(e), e.type !== di.CHILD) throw Error("repeat() can only be used in text expressions");
	}
	dt(e, t, n) {
		let r;
		n === void 0 ? n = t : t !== void 0 && (r = t);
		let i = [], a = [], o = 0;
		for (let t of e) i[o] = r ? r(t, o) : o, a[o] = n(t, o), o++;
		return {
			values: a,
			keys: i
		};
	}
	render(e, t, n) {
		return this.dt(e, t, n).values;
	}
	update(e, [t, n, r]) {
		let i = Si(e), { values: a, keys: o } = this.dt(t, n, r);
		if (!Array.isArray(i)) return this.ut = o, a;
		let s = this.ut ??= [], c = [], l, u, d = 0, f = i.length - 1, p = 0, m = a.length - 1;
		for (; d <= f && p <= m;) if (i[d] === null) d++;
		else if (i[f] === null) f--;
		else if (s[d] === o[p]) c[p] = yi(i[d], a[p]), d++, p++;
		else if (s[f] === o[m]) c[m] = yi(i[f], a[m]), f--, m--;
		else if (s[d] === o[m]) c[m] = yi(i[d], a[m]), vi(e, c[m + 1], i[d]), d++, m--;
		else if (s[f] === o[p]) c[p] = yi(i[f], a[p]), vi(e, i[d], i[f]), f--, p++;
		else if (l === void 0 && (l = wi(o, p, m), u = wi(s, d, f)), l.has(s[d])) {
			if (l.has(s[f])) {
				let t = u.get(o[p]), n = t === void 0 ? null : i[t];
				if (n === null) {
					let t = vi(e, i[d]);
					yi(t, a[p]), c[p] = t;
				} else c[p] = yi(n, a[p]), vi(e, i[d], n), i[t] = null;
				p++;
			} else Ci(i[f]), f--;
		} else Ci(i[d]), d++;
		for (; p <= m;) {
			let t = vi(e, c[m + 1]);
			yi(t, a[p]), c[p++] = t;
		}
		for (; d <= f;) {
			let e = i[d++];
			e !== null && Ci(e);
		}
		return this.ut = o, xi(e, c), C;
	}
}), Ei = "hass-notification";
function Di(e, t, n) {
	e.dispatchEvent(new CustomEvent(Ei, {
		detail: {
			message: t,
			...n ? {
				action: n,
				duration: 8e3
			} : {}
		},
		bubbles: !0,
		composed: !0
	}));
}
// src/components/annotations-prompts.ts
var Oi = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_items: { state: !0 },
			_groups: { state: !0 },
			_open: { state: !0 },
			_offer: { state: !0 },
			_done: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_on: { state: !0 }
		};
	}
	constructor() {
		super(), this._closed = /* @__PURE__ */ new Set(), this._refreshes = 0, this._started = !1, this._items = null, this._groups = [], this._open = /* @__PURE__ */ new Set(), this._offer = null, this._done = null, this._busy = /* @__PURE__ */ new Set(), this._error = "", this._on = null;
	}
	static {
		this.styles = [G, o`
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
      .group {
        padding: 12px 16px;
        border-bottom: 1px solid var(--divider-color, #eee);
        border-left: 4px solid var(--primary-color, #03a9f4);
      }
      .group .what {
        font-size: 1.05em;
      }
      .group .members {
        margin: 8px 0 0 8px;
      }
      .group .members .item {
        padding: 8px 0 8px 8px;
      }
      .offer,
      .done {
        margin: 8px 0;
        padding: 8px 12px;
        border-radius: 8px;
        background: var(--secondary-background-color, #f5f5f5);
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .done {
        margin: 8px 16px;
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
			e && e.call(this.hass.connection, () => void this.refresh(), Ht).then((e) => this._unsubscribe = e).catch(() => void 0);
		}
	}
	async refresh() {
		if (!this.hass) return;
		let e = ++this._refreshes, t = await bn(this.hass).catch(() => null);
		if (e === this._refreshes) {
			this._on = t ? t.detect : null;
			try {
				let t = await Xt(this.hass);
				if (e !== this._refreshes) return;
				let n = (e) => !this._closed.has(e);
				this._items = t.pending.filter((e) => n(e.id)), this._groups = t.groups.map((e) => ({
					...e,
					item_ids: e.item_ids.filter(n)
				})).filter((e) => e.item_ids.length > 1), this._offer && !this._offer.ids.some((e) => this._items.some((t) => t.id === e)) && (this._offer = null), this._error = "";
			} catch (t) {
				if (e !== this._refreshes) return;
				this._items = this._items ?? [], this._error = t?.message ?? String(t);
			}
			this._count();
		}
	}
	_count() {
		this.dispatchEvent(new CustomEvent("pending-count", {
			detail: { count: (this._items ?? []).length },
			bubbles: !0,
			composed: !0
		}));
	}
	async _act(e, t) {
		this._busy = new Set(this._busy).add(e);
		try {
			await t(), this._closed.add(e), this._items = (this._items ?? []).filter((t) => t.id !== e), this._count(), this._error = "";
		} catch (e) {
			this._error = e?.message ?? String(e);
		} finally {
			let t = new Set(this._busy);
			t.delete(e), this._busy = t;
		}
	}
	async answer(e, t) {
		if (!this.hass || !t.trim()) return;
		let n = this._groups.find((t) => t.item_ids.includes(e));
		if (await this._act(e, () => $t(this.hass, e, t)), !n || this._error) return;
		let r = n.item_ids.filter((t) => t !== e && (this._items ?? []).some((e) => e.id === t));
		this._offer = r.length ? {
			group: n.id,
			label: t.trim(),
			ids: r
		} : null;
	}
	async labelAll(e, t) {
		if (!this.hass || !t.trim() || !e.length) return;
		let n = `all:${e[0]}`;
		this._busy = new Set(this._busy).add(n);
		try {
			let n = await Zt(this.hass, e, t), r = new Set(n.annotations.map((e) => e.pending_id));
			for (let e of [...r, ...n.closed]) this._closed.add(e);
			this._items = (this._items ?? []).filter((e) => !this._closed.has(e.id)), this._count(), this._offer = null;
			let i = {
				label: t.trim(),
				annotationIds: n.annotations.map((e) => e.id),
				closed: n.closed
			};
			this._done = i;
			let a = i.annotationIds.length;
			Di(this, `${a} labelled “${i.label}”.`, {
				text: "Undo",
				action: () => void this.undo(i)
			}), this._error = "", this.refresh();
		} catch (e) {
			this._error = e?.message ?? String(e);
		} finally {
			let e = new Set(this._busy);
			e.delete(n), this._busy = e;
		}
	}
	async undo(e = this._done) {
		if (this.hass && e) try {
			await Qt(this.hass, e.annotationIds, e.closed);
			for (let t of e.closed) this._closed.delete(t);
			this._done === e && (this._done = null), this._error = "", await this.refresh();
		} catch (e) {
			this._error = e?.message ?? String(e);
		}
	}
	dismiss(e) {
		return this.hass ? this._act(e, () => en(this.hass, e)) : Promise.resolve();
	}
	_renderItem(e) {
		let t = this._busy.has(e.id), n = e.suggestions[0];
		return x`<div class="item" data-id=${e.id}>
      <div class="what">${this._what(e)}</div>
      ${n && n.confidence >= .1 ? x`<div class="guess muted">
            Looks like:
            ${e.suggestions.map((e) => `${e.source === "typical" ? "maybe " : ""}${e.label} (${Math.round(e.confidence * 100)}%)`).join(", ")}
            ${qr(e.suggestions).map((e) => x`<div class="why">${e}</div>`)}
          </div>` : w}
      <div class="chips">
        ${e.labels.length ? x`<span class="muted">Label as:</span>` : w}
        ${e.labels.map((n) => x`<button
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
	_groupAmounts(e, t) {
		let n = this.hass, r = n.locale?.language, i = e.entity_ids.map((i, a) => {
			let o = e.units[i] ?? "", s = e.amounts[i] ?? 0, c = U(o) ? `${Wr(s, o, r)} used` : H(s, o, r), l = t.filter((e) => (e.entity_ids ?? [e.entity_id]).includes(i)).length, u = l < t.length ? `, in ${l} of ${t.length}` : "";
			return `${e.entity_ids.length > 1 ? `${z(n, i)} ${c}` : c}${a === 0 && !u ? " in all" : ""}${u}`;
		}), a = e.cost ? `${e.cost.priced < e.count ? "at least " : ""}${W(e.cost.total, e.cost.currency, r)}` : "";
		return [...i, a].filter((e) => e).join(" · ");
	}
	_renderGroup(e, t) {
		let n = this.hass, r = M(n), i = e.item_ids.some((e) => this._open.has(e)), a = t.map((e) => e.id), o = this._busy.has(`all:${a[0]}`), s = [...new Set([e.guess, ...t.flatMap((e) => e.labels)].filter((e) => !!e))].slice(0, 4), c = this._offer && this._offer.ids.some((t) => e.item_ids.includes(t)) ? this._offer : null, l = R(e.start, r) === R(e.end, r) ? I(e.start, e.end, r) : `${F(e.start, r)} – ${R(e.end, r)}, ${F(e.end, r)}`;
		return x`<div class="group" data-group=${e.id}>
      <div class="what">${e.title}</div>
      <div class="muted when">
        ${R(e.start, r)}, ${l} · ${this._groupAmounts(e, t)}
        ${e.guess ? x` · looks like ${e.guess}` : w}
      </div>
      ${c ? x`<div class="offer" role="status">
            Labelled “${c.label}”. And the ${c.ids.length}
            other${c.ids.length === 1 ? "" : "s"} like it?
            <button
              class="primary label-others"
              ?disabled=${o}
              @click=${() => this.labelAll(c.ids, c.label)}
            >
              Label ${c.ids.length} as “${c.label}”
            </button>
            <button class="quiet" @click=${() => this._offer = null}>
              No thanks
            </button>
          </div>` : w}
      <div class="chips">
        <span class="muted">Label all ${t.length} as:</span>
        ${s.map((e) => x`<button
              class="chip label-all"
              ?disabled=${o}
              @click=${() => this.labelAll(a, e)}
            >
              ${e}
            </button>`)}
        <input
          aria-label="What were they?"
          placeholder="What were they?"
          ?disabled=${o}
          @keydown=${(e) => {
			e.key === "Enter" && this.labelAll(a, e.target.value);
		}}
        />
        <button
          class="quiet expand"
          aria-expanded=${i ? "true" : "false"}
          @click=${() => {
			let t = new Set(this._open);
			for (let n of e.item_ids) i ? t.delete(n) : t.add(n);
			this._open = t;
		}}
        >
          ${i ? "Hide each" : `Show each (${t.length})`}
        </button>
      </div>
      ${i ? x`<div class="members">
            ${Ti(t, (e) => e.id, (e) => this._renderItem(e))}
          </div>` : w}
    </div>`;
	}
	_rows() {
		let e = this._items ?? [], t = new Map(e.map((e) => [e.id, e])), n = /* @__PURE__ */ new Set(), r = [];
		for (let e of this._groups) {
			let i = e.item_ids.map((e) => t.get(e)).filter((e) => !!e);
			i.length < 2 || (i.forEach((e) => n.add(e.id)), r.push({
				end: e.end,
				key: `g:${i[0].id}`,
				row: this._renderGroup(e, i)
			}));
		}
		for (let t of e) n.has(t.id) || r.push({
			end: t.end,
			key: t.id,
			row: this._renderItem(t)
		});
		return Ti(r.sort((e, t) => t.end - e.end), (e) => e.key, (e) => e.row);
	}
	_what(e) {
		if (!this.hass || !e.what) return e.description;
		let t = M(this.hass);
		return `${e.what} · ${R(e.start, t)}, ${I(e.start, e.end, t)}`;
	}
	async turnOn() {
		if (!this.hass) return;
		let e = await xn(this.hass, { detect: !0 });
		this._on = e.detect, this.refresh();
	}
	render() {
		if (this._items === null) return x`<div class="empty muted">Loading…</div>`;
		if (this._on === !1) return x`<div class="empty off">
        <p>
          <strong>“What was that?” is off.</strong> Nothing is queued here while
          it is off, and you are never asked. Turn it on to have changes on the
          entities you have annotated collected here (and, if you choose phones
          in the options, sent as notifications).
        </p>
        ${this.hass?.user?.is_admin === !1 ? x`<p class="muted">An administrator can turn it on.</p>` : x`<button class="turn-on" @click=${() => this.turnOn()}>
              Turn on “What was that?”
            </button>`}
      </div>`;
		let e = this._done;
		return x`${this._error ? x`<div class="empty error" role="alert">${this._error}</div>` : w}
    ${e ? x`<div class="done" role="status">
          ${e.annotationIds.length} labelled “${e.label}”.
          <button class="undo" @click=${() => this.undo(e)}>Undo</button>
          <button class="quiet" @click=${() => this._done = null}>OK</button>
        </div>` : w}
    ${this._items.length ? this._rows() : x`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
	}
};
customElements.get("annotations-prompts") || customElements.define("annotations-prompts", Oi);
// src/lib/ha.ts
var ki = (e) => typeof customElements < "u" && !!customElements.get(e);
function Ai(e, t) {
	if (typeof customElements < "u") for (let n of t) ki(n) || customElements.whenDefined(n).then(() => e.requestUpdate());
}
var ji = [
	"ha-switch",
	"ha-button",
	"ha-icon-button",
	"ha-filter-chip",
	"ha-assist-chip",
	"ha-alert"
];
function Mi(e) {
	let t = (t) => e.onChange(t.target.checked);
	return ki("ha-switch") ? x`<label class="toggle" @click=${(t) => {
		let n = t.currentTarget.querySelector("ha-switch");
		n && !t.composedPath().includes(n) && (t.preventDefault(), e.disabled || (n.checked = !n.checked, e.onChange(n.checked)));
	}}>
        <ha-switch
          name=${e.name}
          aria-label=${e.label}
          .ariaLabel=${e.label}
          .label=${e.label}
          .checked=${e.checked}
          ?disabled=${e.disabled}
          @change=${t}
        ></ha-switch>
        <span>${e.label}</span>
      </label>` : x`<label class="toggle">
        <input
          type="checkbox"
          name=${e.name}
          .checked=${e.checked}
          ?disabled=${e.disabled}
          @change=${t}
        />
        <span>${e.label}</span>
      </label>`;
}
function Ni(e, t, n) {
	return ki("ha-alert") ? x`<ha-alert alert-type=${e}
        >${t}${n ? x`<span slot="action">${n}</span>` : ""}</ha-alert
      >` : x`<div class="alert ${e}" role="note">
        <span>${t}</span>${n ?? ""}
      </div>`;
}
var Pi = "M13,9V15H16L12,19L8,15H11V9H8L12,5L16,9H13M4,2H20V4H4V2M4,20H20V22H4V20Z", Fi = (e) => {
	let t = e?.closest("details");
	t && (t.open = !1);
};
function Ii(e) {
	return x`<details
    class="menu ${e.className ?? ""}"
    @keydown=${(e) => {
		if (e.key === "Escape") {
			let t = e.currentTarget;
			t.open && (e.stopPropagation(), t.open = !1, t.querySelector("summary")?.focus());
		}
	}}
    @focusout=${(e) => {
		let t = e.currentTarget;
		t.contains(e.relatedTarget) || (t.open = !1);
	}}
  >
    <summary aria-label=${e.label} title=${e.label} aria-haspopup="menu">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d=${e.icon ?? "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z"} fill="currentColor"></path>
      </svg>
    </summary>
    <div class="menu-items" role="menu" aria-label=${e.label}>
      ${e.items.map((e) => x`<button
            type="button"
            role=${e.checked === void 0 ? "menuitem" : "menuitemradio"}
            aria-checked=${e.checked === void 0 ? "" : e.checked ? "true" : "false"}
            class="menu-item ${e.cls ?? ""}"
            data-value=${e.value ?? ""}
            ?disabled=${e.disabled}
            @click=${(t) => {
		Fi(t.currentTarget), e.action();
	}}
          >
            ${e.checked === void 0 ? "" : x`<span class="tick" aria-hidden="true"
                  >${e.checked ? "✓" : ""}</span
                >`}${e.text}
          </button>`)}
    </div>
  </details>`;
}
function Li(e) {
	return ki("ha-assist-chip") ? x`<ha-assist-chip
        class=${e.cls}
        .label=${e.label}
        aria-label=${e.label}
        title=${e.title ?? ""}
        ?disabled=${e.disabled}
        aria-expanded=${e.expanded === void 0 ? w : e.expanded ? "true" : "false"}
        aria-controls=${e.controls ?? w}
        @click=${e.onClick}
      ></ha-assist-chip>` : x`<button
        class="${e.cls} chip"
        title=${e.title ?? ""}
        ?disabled=${e.disabled}
        aria-expanded=${e.expanded === void 0 ? w : e.expanded ? "true" : "false"}
        aria-controls=${e.controls ?? w}
        @click=${e.onClick}
      >
        ${e.label}
      </button>`;
}
// src/components/annotations-settings.ts
var Ri = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_watched: { state: !0 },
			_sync: { state: !0 },
			_message: { state: !0 },
			_syncError: { state: !0 },
			_busy: { state: !0 },
			_options: { state: !0 },
			_weather: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this._watched = null, this._sync = null, this._message = "", this._syncError = "", this._busy = !1, this._options = null, this._weather = null;
	}
	static {
		this.styles = [G, o`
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
        width: 5.5em;
        max-width: 100%;
      }
      section {
        margin-top: 20px;
      }
      .table {
        overflow-x: auto;
      }
      label {
        display: inline-flex;
        gap: 6px;
        align-items: baseline;
      }
      p,
      td {
        overflow-wrap: anywhere;
      }
      tr.off td {
        opacity: 0.55;
      }
      /* A phone: each entity's settings under its name. */
      @media (max-width: 480px) {
        :host {
          padding: 4px 12px 12px;
        }
        td,
        th {
          padding: 6px 2px;
        }
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), Ai(this, ["ha-switch"]);
	}
	updated() {
		this.hass && !this._started && (this._started = !0, this.refresh());
	}
	async refresh() {
		if (!this.hass) return;
		let e = this.hass, [t, n, r, i] = await Promise.all([
			tn(e),
			rn(e).catch((e) => (this._syncError = `Could not check sync with Data Points: ${zi(e)}`, null)),
			bn(e).catch(() => null),
			Nn(e).catch(() => null)
		]);
		this._options = r, this._weather = i, r && this._announce(r), this._watched = t, this._sync = n, n && (this._syncError = "");
	}
	async _set(e, t) {
		this.hass && (this._watched = await nn(this.hass, e, t));
	}
	async _setOption(e) {
		this.hass && (this._options = await xn(this.hass, e), this._announce(this._options));
	}
	_announce(e) {
		this.dispatchEvent(new CustomEvent("options-changed", {
			detail: e,
			bubbles: !0,
			composed: !0
		}));
	}
	_suggestions(e) {
		let t = this._options;
		return t ? x`<section class="suggestions">
      <h3>Guesses</h3>
      ${Mi({
			name: "guesses",
			label: "Offer guesses from your own labels (\"Looks like: Shower?\")",
			checked: t.guesses !== !1,
			disabled: !e,
			onChange: (e) => void this._setOption({ guesses: e })
		})}
      <p class="muted">
        Shown only on a change you tap, drag across or list, from a label you
        have used at least 3 times on that meter. Yes fills it in and you still
        save; nothing is labeled or sent for you. Off: no guesses anywhere.
      </p>
      ${Mi({
			name: "suggest_starters",
			label: "Also suggest common appliances (starter guesses)",
			checked: t.suggest_starters,
			disabled: !e,
			onChange: (e) => void this._setOption({ suggest_starters: e })
		})}
      <p class="muted">
        Off: only your own labels are suggested, once you have labeled a few
        changes like it. On: also guesses like "maybe furnace cycle?" in the
        editor and in prompts.
      </p>
      <h3 id="prompts">"What was that?" prompts</h3>
      ${Mi({
			name: "detect",
			label: "Ask \"What was that?\" about new changes",
			checked: t.detect,
			disabled: !e,
			onChange: (e) => void this._setOption({ detect: e })
		})}
      <p class="muted">
        ${t.detect ? "On: changes on the entities ticked under Ask below are collected in the What was that? tab (and sent to the phones chosen in Configure)." : "Off: nothing is collected or asked, and the What was that? tab is hidden. Turn this on to bring it back. The entities below keep their choices for when you turn it on."}
      </p>
    </section>` : w;
	}
	_weatherSection(e) {
		let t = this.hass, n = this._weather;
		if (!n) return w;
		let r = n.detected ? z(t, n.detected) : "", i = async (e) => {
			try {
				this._weather = await Pn(t, e), this._message = "";
			} catch (e) {
				this._message = zi(e);
			}
		};
		return x`<section class="weather">
      <h3>Outdoor temperature</h3>
      <p class="muted">
        For heating and cooling degree-days in Totals and Compare, and the faint
        outdoor line on the charts (⋮ → Show outdoor temperature).
      </p>
      <label
        >Outdoor temperature
        <select
          class="weather-source"
          aria-label="Outdoor temperature"
          ?disabled=${!e}
          @change=${(e) => void i({ source: e.target.value })}
        >
          <option value="auto" ?selected=${n.source === "auto"}>
            ${r ? `Automatic (${r})` : "Automatic (none found)"}
          </option>
          ${(n.candidates ?? []).map((e) => x`<option value=${e} ?selected=${n.source === e}>
                ${z(t, e)}${e.startsWith("weather.") ? " (weather)" : ""}
              </option>`)}
          <option value="none" ?selected=${n.source === "none"}>None</option>
        </select></label
      >
      <p class="muted weather-used">
        ${n.entity_id ? n.entity_id.startsWith("weather.") ? `Using ${z(t, n.entity_id)}'s temperature, from its recorded history (kept as long as the recorder keeps history).` : `Using ${z(t, n.entity_id)}, from its hourly statistics where it has them.` : n.source === "none" ? "Off: no degree-days or outdoor line." : "No outdoor temperature found: pick one above. Automatic takes the one temperature sensor named or placed outdoor or outside, or a single weather entity."}
      </p>
      <label
        >Degree-day base
        <input
          type="number"
          class="weather-base"
          step="0.5"
          aria-label="Degree-day base temperature"
          ?disabled=${!e}
          .value=${String(n.base)}
          @change=${(e) => {
			let t = e.target.value.trim();
			i({ base: t === "" ? null : Number(t) });
		}}
        />
        ${n.unit}</label
      >
      ${n.base_set && e ? x`<button
            class="quiet weather-default"
            @click=${() => void i({ base: null })}
          >
            Use ${n.default_base} ${n.unit}
          </button>` : x`<span class="muted"
            >(the usual ${n.default_base} ${n.unit})</span
          >`}
    </section>`;
	}
	async syncNow() {
		if (this.hass) {
			this._busy = !0;
			try {
				this._sync = await an(this.hass), this._syncError = "";
			} catch (e) {
				this._syncError = `Could not sync with Data Points: ${zi(e)}`;
			} finally {
				this._busy = !1;
			}
		}
	}
	async exportJson() {
		if (!this.hass) return "";
		let e = await on(this.hass), t = JSON.stringify({ events: e }, null, 2), n = URL.createObjectURL(new Blob([t], { type: "application/json" })), r = document.createElement("a");
		return r.href = n, r.download = "annotations-datapoints.json", r.click(), setTimeout(() => URL.revokeObjectURL(n), 1e3), this._message = `Exported ${e.length} annotations.`, t;
	}
	_syncLine() {
		let e = this._sync;
		if (!e?.installed && !this._syncError) return w;
		let t = e?.last_checked ? ` · last checked ${Bi(e.last_checked)}` : "";
		return x`<section class="datapoints">
      <h3>Data Points</h3>
      <p class="sync-status" role="status">
        ${this._syncError ? this._syncError : e?.state === "paused" ? "Sync with Data Points paused: Data Points isn't loaded" : e?.state === "limited" ? `New notes sync with Data Points; edits and deletes can't (see the log) · ${e.notes} notes${t}` : `In sync with Data Points · ${e?.notes ?? 0} notes${t}`}
        ${e?.state === "paused" && !this._syncError ? w : x`<button
              class="quiet sync-now"
              ?disabled=${this._busy}
              @click=${() => this.syncNow()}
            >
              Sync now
            </button>`}
      </p>
      ${e?.last_error ? x`<p class="muted">Last problem: ${e.last_error}</p>` : w}
    </section>`;
	}
	render() {
		let e = this.hass;
		if (!e) return w;
		let t = e.user?.is_admin !== !1, n = this._options?.detect !== !1;
		return x`${this._suggestions(t)} ${this._weatherSection(t)}
      <section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Phones, quiet
          hours, the default size, the sidebar and the more-info button are in
          the integration's options.
          ${t ? x`<button class="more-options" @click=${() => Hi()}>
                More options…
              </button>` : w}
        </p>
        ${n ? w : x`<p class="prompts-off" role="note">
              “What was that?” is off, so these don't apply. Turn it on above to
              choose which entities to ask about.
            </p>`}
        ${this._watched === null ? x`<p class="muted">Loading…</p>` : this._watched.length ? x`<div class="table">
                <table>
                  <tr>
                    <th>Entity</th>
                    <th>Ask</th>
                    <th>Smallest change</th>
                  </tr>
                  ${this._watched.map((r) => x`<tr class=${n ? "" : "off"}>
                        <td>${z(e, r.entity_id)}</td>
                        <td>
                          <label class="cell-check"
                            ><input
                              type="checkbox"
                              aria-label="Ask about ${z(e, r.entity_id)}"
                              .checked=${r.enabled}
                              ?disabled=${!t || !n}
                              @change=${(e) => this._set(r.entity_id, { enabled: e.target.checked })}
                          /></label>
                        </td>
                        <td>
                          ${Vi(e, r.entity_id) ? x`<input
                                  type="number"
                                  min="0"
                                  step="10"
                                  placeholder="300"
                                  aria-label="Smallest appliance to ask about on ${z(e, r.entity_id)}"
                                  .value=${r.min_power == null ? "" : String(r.min_power)}
                                  ?disabled=${!t || !n}
                                  @change=${(e) => {
			let t = e.target.value;
			this._set(r.entity_id, { min_power: t === "" ? null : Number(t) });
		}}
                                />
                                W` : x`<input
                                  type="number"
                                  min="1"
                                  max="100"
                                  placeholder="auto"
                                  aria-label="Smallest change for ${z(e, r.entity_id)}"
                                  .value=${r.min_steps === null ? "" : String(r.min_steps)}
                                  ?disabled=${!t || !n}
                                  @change=${(e) => {
			let t = e.target.value;
			this._set(r.entity_id, { min_steps: t === "" ? null : Number(t) });
		}}
                                />
                                steps`}
                        </td>
                      </tr>`)}
                </table>
              </div>` : x`<p class="muted">No entities annotated yet.</p>`}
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
        ${this._message ? x`<p role="status">${this._message}</p>` : w}
      </section>`;
	}
};
function zi(e) {
	return e?.message ?? String(e);
}
function Bi(e) {
	let t = Math.round((Date.now() - e) / 6e4);
	if (t < 1) return "just now";
	if (t < 60) return `${t} min ago`;
	let n = Math.round(t / 60);
	return n < 24 ? `${n} h ago` : `${Math.round(n / 24)} d ago`;
}
function Vi(e, t) {
	let n = e.states[t]?.attributes ?? {}, r = String(n.unit_of_measurement ?? "").toLowerCase();
	return n.device_class === "power" || r === "w" || r === "kw";
}
function Hi() {
	window.history.pushState(null, "", "/config/integrations/integration/annotations"), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
customElements.get("annotations-settings") || customElements.define("annotations-settings", Ri);
// src/components/annotations-library.ts
var Ui = {
	gas: "Gas",
	water: "Water",
	electricity: "Electricity"
}, Wi = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_library: { state: !0 },
			_startersOn: { state: !0 },
			_renaming: { state: !0 },
			_message: { state: !0 },
			_error: { state: !0 }
		};
	}
	constructor() {
		super(), this._loaded = !1, this._library = null, this._startersOn = !1, this._renaming = "", this._message = "", this._error = "";
	}
	static {
		this.styles = [G, o`
      :host {
        display: block;
      }
      .intro,
      .message {
        padding: 12px 16px 0;
      }
      section,
      details.starters {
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
      .starters summary {
        cursor: pointer;
      }
      .starters summary h3 {
        display: inline;
      }
      .starters li {
        margin: 2px 0;
      }
      select,
      input {
        max-width: 12em;
      }
      /* The meter's whole name: "Automatic (Roof heat cable power)". */
      select.price-meter {
        max-width: min(24em, 100%);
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
			this._unsubscribe = await e.call(this.hass.connection, () => void this.reload(), Ht);
		} catch {}
	}
	updated() {
		this.hass && !this._loaded && (this._loaded = !0, this.reload(), this._subscribe());
	}
	async reload() {
		if (this.hass) try {
			let [e, t] = await Promise.all([un(this.hass), bn(this.hass).catch(() => null)]);
			this._library = e, this._startersOn = t?.suggest_starters === !0, this._error = "";
		} catch (e) {
			this._error = e?.message ?? String(e);
		}
	}
	async setPriceMeter(e, t) {
		if (this.hass) try {
			await Tn(this.hass, e.label, t || null);
			let n = z(this.hass, t || e.automatic || "");
			this._message = t ? `“${e.label}” is now priced from ${n}.` : `“${e.label}” is priced automatically again, from the most specific meter (${n}).`, await this.reload();
		} catch (e) {
			this._error = e?.message ?? String(e);
		}
	}
	_renderPrices(e) {
		let t = this.hass, n = t.user?.is_admin !== !1;
		return x`<section class="prices">
      <h3>Priced from</h3>
      <div class="muted">
        A label on more than one meter of the same kind (an EV charge on the
        charger and on grid import) has one price, from one meter: automatically
        the most specific (a device before a circuit before the whole house), or
        the one you choose.
      </div>
      <table>
        ${e.map((e) => {
			let r = e.automatic ? z(t, e.automatic) : "";
			return x`<tr data-label=${e.label.toLowerCase()}>
            <td><span class="label">${e.label}</span></td>
            <td>
              <div class="actions">
                <select
                  class="price-meter"
                  aria-label="Price ${e.label} from"
                  ?disabled=${!n}
                  .value=${e.chosen ?? ""}
                  @change=${(t) => void this.setPriceMeter(e, t.target.value)}
                >
                  <option value="" ?selected=${!e.chosen}>
                    Automatic${r ? ` (${r})` : ""}
                  </option>
                  ${e.meters.map((n) => x`<option value=${n} ?selected=${e.chosen === n}>
                        ${z(t, n)}
                      </option>`)}
                </select>
              </div>
            </td>
          </tr>`;
		})}
      </table>
    </section>`;
	}
	_key(e) {
		return `${e.entity_id}|${e.label.toLowerCase()}`;
	}
	async rename(e, t) {
		if (!this.hass) return;
		let n = t.trim();
		if (this._renaming = "", n && n !== e.label) {
			try {
				let t = await _n(this.hass, e.label, n, e.entity_id);
				this._message = `${t} annotation${t === 1 ? "" : "s"} now labeled “${n}”.`;
			} catch (e) {
				this._error = e?.message ?? String(e);
			}
			await this.reload();
		}
	}
	async setPrompt(e, t) {
		this.hass && (await pn(this.hass, e.entity_id, e.label, t === e.prompt_default ? null : t), this._message = t === "ask" ? `A change like “${e.label}” will ask “What was that?”.` : `A change like “${e.label}” will only be suggested, without asking.`, await this.reload());
	}
	async forget(e, t) {
		this.hass && (await vn(this.hass, e.entity_id, e.label, t), this._message = t ? `“${e.label}” won't be suggested for ${z(this.hass, e.entity_id)}. Its annotations are kept.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	async _showGroup(e) {
		if (!this.hass) return;
		let [t] = await Ut(this.hass, {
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
		this.hass && (await vn(this.hass, [...e.entity_ids].sort().join("+"), e.label, t), this._message = t ? `“${e.label}” won't be suggested for these meters together.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	_renderTogether(e) {
		let t = this.hass;
		return x`<section class="together">
      <h3>Changes together</h3>
      <div class="muted">
        Labels you gave to several meters at once. A new change on the same
        meters is compared with all of them together.
      </div>
      <table>
        ${e.map((e) => x`<tr class=${e.forgotten ? "forgotten" : ""}>
              <td class="count">×${e.count}</td>
              <td>
                <span class="label">${e.label}</span>
                <span class="muted">
                  ·
                  ${e.entity_ids.map((e) => z(t, e)).join(" + ")}</span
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
		let [t] = await Ut(this.hass, {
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
		return x`<tr class=${e.forgotten ? "forgotten" : ""} data-key=${r}>
      <td class="count">×${e.count}</td>
      <td>
        ${this._renaming === r ? x`<input
              name="rename"
              aria-label="New label"
              .value=${e.label}
              @keydown=${(t) => {
			t.key === "Enter" && this.rename(e, t.target.value), t.key === "Escape" && (this._renaming = "");
		}}
              @blur=${(t) => void this.rename(e, t.target.value)}
            />` : x`<span class="label">${e.label}</span>`}
        <div class="muted">
          ${e.typical || "no measurements yet"}${e.typical_cost ? ` · about ${W(e.typical_cost.cost, e.typical_cost.currency, n.locale?.language)} each at the current ${e.typical_cost.grid_price ? "grid " : ""}price` : e.priced_from ? ` · priced from ${z(n, e.priced_from)}` : ""}
          · last ${new Date(e.last).toLocaleDateString(n.locale?.language)}
          ${e.forgotten ? " · not suggested" : ""}
        </div>
      </td>
      <td>
        <div class="actions">
          <button class="quiet" @click=${() => this._show(e)}>Show</button>
          <button class="quiet" @click=${() => this._renaming = r}>
            Rename
          </button>
          ${i.length ? x`<select
                aria-label="Merge ${e.label} into"
                @change=${(t) => {
			let n = t.target, r = n.value;
			n.value = "", r && confirm(`Relabel every “${e.label}” here as “${r}”?`) && this.rename(e, r);
		}}
              >
                <option value="">Merge into…</option>
                ${i.map((e) => x`<option value=${e.label}>${e.label}</option>`)}
              </select>` : w}
          ${e.prompt && !e.forgotten ? x`<select
                class="prompt"
                aria-label="When a change looks like ${e.label}"
                .value=${e.prompt}
                @change=${(t) => void this.setPrompt(e, t.target.value)}
              >
                <option value="ask">Ask when seen</option>
                <option value="suggest">Just suggest</option>
              </select>` : w}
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
		if (!e) return w;
		let t = this._library;
		if (!t) return x`<div class="intro muted">${this._error || "Loading…"}</div>`;
		let n = /* @__PURE__ */ new Map();
		for (let e of t.known) n.set(e.entity_id, [...n.get(e.entity_id) ?? [], e]);
		let r = [...new Set(t.starters.map((e) => e.family))];
		return x`
      <div class="intro muted">
        Each label is learned from your annotations: what it looks like on each
        meter. An unlabeled change you look at is compared with your labels to
        guess what it was. Nothing is saved until you choose a label.
      </div>
      ${this._message ? x`<div class="message" role="status">${this._message}</div>` : w}
      ${this._error ? x`<div class="message error" role="alert">${this._error}</div>` : w}
      ${t.prices?.length ? this._renderPrices(t.prices) : w}
      ${t.together?.length ? this._renderTogether(t.together) : w}
      ${n.size ? [...n].map(([t, n]) => x`<section>
                <h3>${z(e, t)}</h3>
                <table>
                  ${n.map((e) => this._row(e, n))}
                </table>
              </section>`) : x`<section class="muted">
            No labels yet. Label a change on the timeline and it appears here.
          </section>`}
      ${r.length ? x`<details class="starters" ?open=${this._startersOn}>
            <summary>
              <h3>
                ${this._startersOn ? "Common appliances, suggested until you have your own" : x`Common appliances
                      <span class="muted">(a built-in list; not in use)</span>`}
              </h3>
            </summary>
            <div class="muted">
              ${this._startersOn ? "Typical changes, suggested as “maybe …” until you have labeled your own." : "A built-in list of typical changes. It isn't used, and you don't need it: guesses come from your own labels. To have these suggested as “maybe …” too, turn on “Also suggest common appliances” in Settings."}
            </div>
            ${r.map((e) => x`<h3>${Ui[e]}</h3>
                  <ul>
                    ${t.starters.filter((t) => t.family === e).map((e) => x`<li>
                            ${e.label} <span class="muted">${e.typical}</span>
                          </li>`)}
                  </ul>`)}
            ${t.starters_together?.length ? x`<h3>Together</h3>
                  <ul>
                    ${t.starters_together.map((e) => x`<li>
                          ${e.label} <span class="muted">${e.typical}</span>
                        </li>`)}
                  </ul>` : w}
          </details>` : w}
    `;
	}
};
customElements.get("annotations-library") || customElements.define("annotations-library", Wi);
// src/lib/totals.ts
function Gi(e, t, n, r) {
	let i = [
		"gal",
		"L",
		"ft³",
		"m³",
		"CCF",
		"kWh"
	], a = (e) => t[e] ?? "", o = Object.entries(e).filter(([, e]) => e > 0), s = /* @__PURE__ */ new Map();
	for (let [e] of o) s.set(a(e), (s.get(a(e)) ?? 0) + 1);
	return o.sort(([e], [t]) => (i.indexOf(a(e)) + 1 || 99) - (i.indexOf(a(t)) + 1 || 99) || a(e).localeCompare(a(t)) || e.localeCompare(t)).map(([e, t]) => {
		let i = `${t.toLocaleString(r, { maximumFractionDigits: t >= 100 ? 0 : t >= 10 ? 1 : 2 })} ${a(e)}`.trim();
		return (s.get(a(e)) ?? 0) > 1 ? `${n(e)} ${i}` : i;
	}).join(" · ");
}
function Ki(e, t) {
	if (e.cost == null || !e.currency) return "";
	let n = W(e.cost, e.currency, t);
	return e.partial_since ? `≥ ${n}` : e.approx ? `≈ ${n}` : n;
}
function qi(e, t, n) {
	if (!e) return "";
	if (!n) return e.abs ? "new" : "";
	if (e.abs === 0) return "no change";
	let r = e.abs > 0 ? "+" : "−", i = e.pct == null ? "" : ` (${e.pct > 0 ? "up" : "down"} ${Math.abs(e.pct).toLocaleString(void 0, { maximumFractionDigits: 0 })}%)`;
	return `${t(Math.abs(e.abs))} ${r === "+" ? "more" : "less"}${i}`;
}
function Ji(e, t) {
	let n = e.rows, r = n.find((e) => e.cost != null)?.currency ?? e.currency ?? "USD";
	if (n.some((e) => e.cost != null || e.previous.cost != null)) return {
		kind: "cost",
		title: `Cost (${r})`,
		value: (e) => e.cost ?? 0,
		format: (e) => W(e, r, t),
		tick: (e, n) => W(e, r, t, n ? 0 : 2)
	};
	let i = new Set(n.flatMap((e) => [...Object.keys(e.amounts), ...Object.keys(e.previous.amounts)]));
	if (i.size === 1) {
		let [n] = [...i], r = e.units?.[n] ?? "";
		return {
			kind: "amount",
			title: `Used (${r})`,
			value: (e) => e.amounts[n] ?? 0,
			format: (e) => `${e.toLocaleString(t, { maximumFractionDigits: 1 })} ${r}`,
			tick: (e) => e.toLocaleString(t, { maximumFractionDigits: 1 })
		};
	}
	return {
		kind: "count",
		title: "Times annotated",
		value: (e) => e.count,
		format: (e) => e.toLocaleString(t),
		tick: (e) => e.toLocaleString(t)
	};
}
function Yi(e, t) {
	let { ticks: n } = Cr(0, Math.max(0, ...e.flatMap((e) => [t.value(e), t.value(e.previous)])) || 1, 5), r = n.filter((e) => e >= 0);
	return {
		ticks: r,
		max: r[r.length - 1] || 1
	};
}
var Xi = {
	electricity: "Electricity",
	gas: "Gas",
	water: "Water"
};
function Zi(e, t) {
	if (t == null || t <= 0) return "";
	let n = (e - t) / t * 100, r = Math.round(Math.abs(n));
	return r === 0 ? "about the same" : `${r}% ${n > 0 ? "more" : "less"}`;
}
function K(e) {
	return !!(e && (e.from_ms != null || e.gap && e.gap.length === 2));
}
function Qi(e, t) {
	return e.from_ms == null ? e.gap ? `${Math.round((e.gap[1] - e.gap[0]) / 36e5)} h from ${t(e.gap[0])} not recorded` : "" : `readings begin ${t(e.from_ms)}`;
}
function $i(e, t, n) {
	if (!e) return "";
	let r = e.amount;
	return `${r.toLocaleString(n, { maximumFractionDigits: r >= 100 ? 0 : r >= 10 ? 1 : 2 })} ${t}`.trim();
}
function ea(e, t) {
	if (!e || e.cost == null || !e.currency) return "";
	let n = W(e.cost, e.currency, t);
	return e.partial_since || K(e) ? `≥ ${n}` : e.approx ? `≈ ${n}` : n;
}
function ta(e, t, n, r = (e) => new Date(e).toLocaleString(n)) {
	let i = e.filter((e) => e.now || e.previous);
	if (!i.length) return null;
	let a = /* @__PURE__ */ new Map();
	for (let e of i) a.set(e.kind ?? e.entity_id, (a.get(e.kind ?? e.entity_id) ?? 0) + 1);
	let o = i.map((e) => {
		let i = (a.get(e.kind ?? e.entity_id) ?? 0) > 1, o = e.kind ? Xi[e.kind] : void 0, s = !o || i ? t(e.entity_id) : o, c = (t) => [K(t) ? `≥ ${$i(t, e.unit, n)}` : t?.hourly ? `≈ ${$i(t, e.unit, n)}` : $i(t, e.unit, n), ea(t, n)].filter((e) => e).join(" · "), { now: l, previous: u } = e, d = !!l && !!u && !K(l) && !K(u), f = d && l.cost != null && u.cost != null && l.currency === u.currency && !l.partial_since && !u.partial_since, p = f ? "cost" : d ? "amount" : "", m = !l || !u || d ? "" : [K(l) ? Qi(l, r) : "", K(u) ? `then, ${Qi(u, r)}` : ""].filter((e) => e).join("; "), h = f ? l.cost : l?.amount ?? 0, g = p ? f ? u.cost : u.amount : null;
		return {
			kind: e.kind,
			name: s,
			entity_id: e.entity_id,
			now: c(l) || "—",
			before: c(u),
			change: Zi(h, g),
			basis: p,
			use: f && Zi(l.amount, u.amount) !== Zi(h, g) ? Zi(l.amount, u.amount) : "",
			why: m,
			direction: g == null ? 0 : Math.sign(h - g)
		};
	}), s = (e) => {
		let t = i.filter((t) => t[e]?.cost != null);
		if (!t.length) return null;
		let n = t[0][e].currency;
		return !n || t.some((t) => t[e].currency !== n) ? null : {
			cost: t.reduce((t, n) => t + (n[e].cost ?? 0), 0),
			currency: n,
			partial: t.some((t) => t[e].partial_since || K(t[e])),
			approx: t.some((t) => t[e].approx || t[e].hourly)
		};
	}, c = s("now"), l = s("previous"), u = (e) => e ? `${e.partial ? "≥ " : e.approx ? "≈ " : ""}${W(e.cost, e.currency, n)}` : "", d = i.filter((e) => e.previous), f = d.map((e) => e.previous.from_ms ?? null).filter((e) => e != null), p = (e) => i[e].now?.cost != null || i[e].previous?.cost != null, m = o.every((e, t) => e.basis === "cost" || !p(t)), h = o.filter((e, t) => p(t) && i[t].now && !i[t].previous), g = l ? m ? "" : h.length ? `${h.map((e) => e.name).join(" and ")} had no readings then` : o.filter((e) => e.why).map((e) => `${e.name}: ${e.why}`)[0] ?? (o.some((e) => e.basis === "amount") ? "part of it has no price" : "") : "";
	return {
		now: u(c),
		before: u(l),
		change: m && c && l ? Zi(c.cost, l.cost) : "",
		why: g,
		direction: m && c && l ? Math.sign(c.cost - l.cost) : 0,
		lines: o,
		beforeReason: l ? "" : d.length ? "no price" : "no readings",
		beforeNote: {
			hourly: d.some((e) => e.previous.hourly),
			approx: d.some((e) => !!e.previous.approx),
			from: f.length ? Math.max(...f) : null
		}
	};
}
// src/lib/meters.ts
var na = {
	electricity: "var(--energy-grid-consumption-color, #488fc2)",
	gas: "var(--energy-gas-color, #8e021b)",
	water: "var(--energy-water-color, #00bcd4)"
}, ra = /^(m|k|M|G)?W(h)?$/;
function ia(e, t) {
	let n = e.states[t]?.attributes ?? {}, r = n.device_class;
	if (r === "energy" || r === "power") return "electricity";
	if (r === "gas") return "gas";
	if (r === "water") return "water";
	if (r) return null;
	let i = typeof n.unit_of_measurement == "string" ? n.unit_of_measurement : "";
	return ra.test(i) ? "electricity" : i === "gal" || i === "L" ? "water" : null;
}
function aa(e, t) {
	if (!e) return "var(--primary-color, #03a9f4)";
	let n = na[e];
	return t && e === "gas" ? `color-mix(in srgb, ${n} 60%, white)` : !t && e === "water" ? `color-mix(in srgb, ${n} 72%, black)` : n;
}
// src/lib/weather.ts
var oa = {
	hdd: {
		name: "heating degree-days",
		up: "colder",
		down: "milder"
	},
	cdd: {
		name: "cooling degree-days",
		up: "hotter",
		down: "cooler"
	}
};
function sa(e, t, n = 0) {
	return e.toLocaleString(t, { maximumFractionDigits: n });
}
function ca(e, t) {
	return t ? (e - t) / t * 100 : null;
}
function la(e) {
	return !e || !e.of_hours || e.hours >= e.of_hours * .95 ? "" : ` (readings for ${Math.round(e.hours / e.of_hours * 100)}% of it)`;
}
function ua(e, t, n, r) {
	if (!e || !e.hours) return "no readings";
	let i = e.mean == null ? "" : ` (avg ${sa(e.mean, r)} ${n})`;
	return `${sa(e[t], r)}${i}${la(e)}`;
}
function da(e, t, n, r) {
	if (!e) return null;
	let i = {
		seasons: [],
		meters: [],
		sentences: e.sentences ?? [],
		missing: ""
	};
	if (e.missing === "no_source") return i.missing = "No outdoor temperature: pick one in Settings to see degree-days.", i;
	if (e.missing === "no_data" || !e.now?.hours && !e.then?.hours) return i.missing = `No outdoor temperature readings (${e.entity_id ? t(e.entity_id) : "none"}) for these periods.`, i;
	let a = e.season === "heating" ? ["hdd"] : e.season === "cooling" ? ["cdd"] : e.season === "both" ? ["hdd", "cdd"] : [];
	if (!a.length) {
		let t = e.now?.mean;
		return i.missing = `Mild weather: few degree-days against the ${sa(e.base, r, 1)} ${e.unit} base${t == null ? "" : ` (avg ${sa(t, r)} ${e.unit})`}.`, i;
	}
	for (let t of a) {
		let a = oa[t], o = e.now?.hours && e.then?.hours ? ca(e.now[t] / e.now.hours, e.then[t] / e.then.hours) : null, s = o === null || Math.round(Math.abs(o)) === 0 ? "" : ` · ${Math.round(Math.abs(o))}% ${o > 0 ? a.up : a.down}`;
		i.seasons.push(`${a.name[0].toUpperCase()}${a.name.slice(1)}: ${ua(e.now, t, e.unit, r)} vs ${ua(e.then, t, e.unit, r)} ${n}${s}`);
	}
	for (let n of e.per_degree_day ?? []) i.meters.push(fa(n, t, r));
	return i;
}
function fa(e, t, n) {
	let r = e.unit.replace(/^Wh$/, "kWh"), i = e.unit === "Wh" ? 1 / 1e3 : 1, a = (e) => e == null ? "—" : sa(e * i, n, e * i >= 10 ? 1 : 2), o = e.per === "hdd" ? "heating degree-day" : e.per === "cdd" ? "cooling degree-day" : "degree-day", s = e.change?.pct, c = s == null ? "" : Math.round(Math.abs(s)) === 0 ? " (about the same)" : ` (${Math.round(Math.abs(s))}% ${s > 0 ? "more" : "less"})`;
	return `${t(e.entity_id)}: ${a(e.now)} ${r} per ${o} vs ${a(e.then)}${c}`;
}
// src/components/annotations-totals.ts
var pa = 864e5, ma = [
	{
		id: "today",
		period: "day",
		text: "Today",
		back: 0
	},
	{
		id: "yesterday",
		period: "day",
		text: "Yesterday",
		back: 1
	},
	{
		id: "week",
		period: "week",
		text: "Week"
	},
	{
		id: "month",
		period: "month",
		text: "Month"
	},
	{
		id: "custom",
		period: "custom",
		text: "Custom"
	}
];
function ha(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}`;
}
var ga = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_period: { state: !0 },
			_anchor: { state: !0 },
			_from: { state: !0 },
			_to: { state: !0 },
			_oneOffs: { state: !0 },
			_whole: { state: !0 },
			_totals: { state: !0 },
			_error: { state: !0 }
		};
	}
	constructor() {
		super(), this._asked = "", this._period = "week", this._anchor = Date.now(), this._to = ha(Date.now()), this._from = ha(Date.now() - 29 * pa), this._oneOffs = !0, this._whole = !1, this._totals = null, this._error = "";
	}
	static {
		this.styles = [
			G,
			ei,
			o`
      :host {
        display: block;
        padding: 12px 16px 16px;
        container-type: inline-size;
      }
      .controls {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 12px;
        align-items: center;
      }
      [role="radiogroup"] {
        display: inline-flex;
        gap: 4px;
      }
      [role="radio"][aria-checked="true"] {
        background: var(--primary-color, #03a9f4);
        border-color: var(--primary-color, #03a9f4);
        color: var(--text-primary-color, #fff);
      }
      .nav {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .nav .range {
        min-width: 9em;
        text-align: center;
        font-weight: 500;
      }
      label.check {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      .note {
        margin: 8px 0 0;
        font-size: 0.9em;
      }
      figure {
        margin: 16px 0 8px;
      }
      figcaption {
        font-weight: 500;
        margin-bottom: 6px;
      }
      .legend {
        display: flex;
        gap: 12px;
        font-size: 0.85em;
        margin-bottom: 6px;
      }
      .swatch {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 2px;
        margin-right: 4px;
        vertical-align: -1px;
      }
      .chart {
        display: grid;
        grid-template-columns: minmax(5em, 9em) 1fr;
        column-gap: 8px;
        row-gap: 6px;
        align-items: center;
      }
      .chart .name {
        text-align: right;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 0.9em;
      }
      .track {
        position: relative;
        height: 22px;
      }
      .bar,
      .before {
        position: absolute;
        left: 0;
        border-radius: 0 4px 4px 0;
      }
      .bar {
        top: 0;
        height: 14px;
        background: var(--primary-color, #03a9f4);
      }
      .before {
        top: 16px;
        height: 4px;
        background: var(--secondary-text-color, #888);
        opacity: 0.55;
      }
      .unlabeled .bar {
        background: var(--disabled-text-color, #bdbdbd);
      }
      .value {
        position: absolute;
        top: -1px;
        font-size: 0.8em;
        white-space: nowrap;
        padding-left: 4px;
      }
      .axis {
        position: relative;
        height: 1.4em;
        border-top: 1px solid var(--divider-color, #ccc);
        font-size: 0.78em;
        color: var(--secondary-text-color);
      }
      .axis span {
        position: absolute;
        top: 2px;
        transform: translateX(-50%);
        white-space: nowrap;
      }
      .axis span:first-child {
        transform: none;
      }
      .axis span:last-child {
        transform: translateX(-100%);
      }
      .axis-title {
        grid-column: 2;
        text-align: center;
        font-size: 0.8em;
        color: var(--secondary-text-color);
      }
      .y-title {
        font-size: 0.8em;
        color: var(--secondary-text-color);
        text-align: right;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 12px;
      }
      th,
      td {
        padding: 6px 8px 6px 0;
        text-align: left;
        vertical-align: top;
      }
      th {
        font-weight: 500;
        font-size: 0.85em;
        color: var(--secondary-text-color);
        border-bottom: 1px solid var(--divider-color, #ddd);
      }
      td.num,
      th.num {
        text-align: right;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      /* A right-aligned count beside left-aligned use: room between them,
         or "1" and "4.45 kWh" read as one number. */
      td.num + td.used-col,
      th.num + th.used-col {
        padding-left: 24px;
      }
      td.change,
      th.change {
        white-space: normal;
      }
      td.num .sub {
        white-space: normal;
      }
      tr.unlabeled td {
        color: var(--secondary-text-color);
        font-style: italic;
      }
      .sub {
        display: block;
        font-size: 0.85em;
        color: var(--secondary-text-color);
        font-style: normal;
      }
      .used-inline {
        display: none;
      }
      .weather {
        margin: 8px 0;
        padding: 8px 16px;
        border-radius: var(--ha-card-border-radius, 12px);
        border: 1px solid var(--divider-color, #ddd);
      }
      .weather h3 {
        margin: 4px 0;
        font-size: 1em;
        font-weight: 500;
      }
      .weather ul {
        margin: 4px 0;
        padding-left: 18px;
      }
      .weather p {
        margin: 4px 0;
      }
      .weather-sentence {
        font-weight: 500;
      }
      .headline {
        margin: 12px 0 4px;
        padding: 12px 16px;
        border-radius: var(--ha-card-border-radius, 12px);
        border: 1px solid var(--divider-color, #ddd);
        background: var(--card-background-color, #fff);
      }
      .headline .lead {
        margin: 0 0 8px;
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 4px 8px;
        font-size: 1.05em;
      }
      .headline .lead-before {
        margin: -4px 0 10px;
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
      }
      .headline .how {
        flex-basis: 100%;
      }
      .headline .figure {
        font-size: 1.35em;
        font-variant-numeric: tabular-nums;
      }
      .headline .figure.prev-figure {
        font-size: 1.1em;
        font-weight: 500;
      }
      .kinds {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 4px;
      }
      .kind {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
        font-variant-numeric: tabular-nums;
      }
      .kind .dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        align-self: center;
        background: var(--secondary-text-color, #888);
      }

      .kind-name {
        font-weight: 500;
        min-width: 6.5em;
      }
      .headline .small {
        margin: 6px 0 0;
        font-size: 0.8em;
      }
      .new-chip {
        display: inline-block;
        padding: 0 8px;
        border-radius: 10px;
        font-size: 0.8em;
        font-style: normal;
        border: 1px solid var(--divider-color, #ccc);
        color: var(--secondary-text-color);
      }
      .up {
        color: var(--error-color, #db4437);
      }
      .down {
        color: var(--success-color, #43a047);
      }
      /* A phone: what was used goes under the label. */
      @container (max-width: 560px) {
        .used-col {
          display: none;
        }
        .used-inline {
          display: block;
        }
        .chart {
          grid-template-columns: minmax(4em, 6.5em) 1fr;
        }
      }
    `
		];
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
			this._unsubscribe = await e.call(this.hass.connection, () => void this.reload(!0), Ht);
		} catch {}
	}
	_query() {
		if (this._period === "custom") {
			let e = this._periodOpts().timeZone, t = (t, n = 0) => {
				let [r, i, a] = t.split("-").map(Number);
				return dr(r, i, a + n, 0, e);
			}, n = t(this._from), r = t(this._to, 1);
			return {
				period: this._period,
				start_ms: n,
				end_ms: Math.max(r, t(this._from, 1)),
				include_one_offs: this._oneOffs,
				compare: this._compareMode()
			};
		}
		return {
			period: this._period,
			anchor_ms: Math.round(this._anchor),
			include_one_offs: this._oneOffs,
			compare: this._compareMode()
		};
	}
	_compareMode() {
		return this._whole ? "previous" : "elapsed";
	}
	_lastText() {
		let e = this._totals;
		return this._period === "day" ? e && e.start <= Date.now() && Date.now() < e.end ? "yesterday" : "the day before" : this._period === "custom" ? "the period before" : `last ${this._periodWord()}`;
	}
	_soFarText() {
		return this._period === "day" ? "Today so far" : `This ${this._periodWord()} so far`;
	}
	_compareSwitch(e) {
		if (!e || e.end <= Date.now()) return w;
		let t = this._lastText(), n = t[0].toUpperCase() + t.slice(1);
		return x`<div
      class="compare-switch"
      role="radiogroup"
      aria-label="Compare with"
    >
      <button
        role="radio"
        class="so-far-switch"
        aria-checked=${this._whole ? "false" : "true"}
        @click=${() => this._whole = !1}
      >
        ${n}, same time
      </button>
      <button
        role="radio"
        class="whole-switch"
        aria-checked=${this._whole ? "true" : "false"}
        @click=${() => this._whole = !0}
      >
        All of ${t}
      </button>
    </div>`;
	}
	updated() {
		this._unsubscribe || this._subscribe(), this.reload();
	}
	async reload(e = !1) {
		if (!this.hass) return;
		let t = this._query(), n = JSON.stringify(t);
		if (n !== this._asked || e) {
			this._asked = n;
			try {
				let e = await En(this.hass, t);
				if (n !== this._asked) return;
				this._totals = e, this._error = "";
			} catch (e) {
				this._error = e instanceof Error ? e.message : String(e);
			}
		}
	}
	_step(e) {
		let t = this._totals;
		t && (this._anchor = e < 0 ? (t.previous_start + t.previous_end) / 2 : t.end + (t.end - t.start) / 2);
	}
	_periodOpts() {
		let e = M(this.hass);
		return {
			...e,
			timeZone: this.hass?.config?.time_zone ?? e.timeZone
		};
	}
	_rangeText(e, t) {
		let n = this._periodOpts(), r = t - 1;
		if (this._period === "day") return R(e, n);
		if (this._period === "month") return new Intl.DateTimeFormat(n.language, {
			month: "long",
			year: "numeric",
			timeZone: n.timeZone
		}).format(e);
		let i = R(e, n), a = R(r, n);
		return i === a ? i : `${i} – ${a}`;
	}
	_periodWord() {
		return {
			day: "day",
			week: "week",
			month: "month",
			custom: "period"
		}[this._period];
	}
	_isChosen(e) {
		if (this._period !== e.period) return !1;
		if (e.back === void 0) return !0;
		let t = this._totals, n = Date.now() - e.back * pa;
		return t ? t.start <= n && n < t.end : e.back === 0;
	}
	_controls() {
		let e = this._totals, t = Date.now();
		return x`<div class="controls">
      <div role="radiogroup" aria-label="Period">
        ${ma.map((e) => x`<button
              role="radio"
              class="period-${e.id}"
              aria-checked=${this._isChosen(e) ? "true" : "false"}
              @click=${() => {
			this._period = e.period, this._anchor = Date.now() - (e.back ?? 0) * pa;
		}}
            >
              ${e.text}
            </button>`)}
      </div>
      ${this._period === "custom" ? x`<label
              >From
              <input
                type="date"
                .value=${this._from}
                max=${this._to}
                @change=${(e) => this._from = e.target.value}
            /></label>
            <label
              >to
              <input
                type="date"
                .value=${this._to}
                min=${this._from}
                @change=${(e) => this._to = e.target.value}
            /></label>` : x`<div class="nav">
            <button
              class="quiet"
              title=${`Previous ${this._periodWord()}`}
              aria-label=${`Previous ${this._periodWord()}`}
              @click=${() => this._step(-1)}
            >
              ‹
            </button>
            <span class="range"
              >${e ? this._rangeText(e.start, e.end) : "…"}${e && e.end > t ? x` <span class="muted so-far">· so far</span>` : w}</span
            >
            <button
              class="quiet"
              title=${`Next ${this._periodWord()}`}
              aria-label=${`Next ${this._periodWord()}`}
              ?disabled=${!e || e.end > t}
              @click=${() => this._step(1)}
            >
              ›
            </button>
          </div>`}
      <label class="check"
        ><input
          type="checkbox"
          class="one-offs"
          .checked=${this._oneOffs}
          @change=${(e) => this._oneOffs = e.target.checked}
        />Include one-offs</label
      >
      ${this._compareSwitch(e)}
    </div>`;
	}
	_chart(e, t) {
		let n = e.rows.filter((e) => !e.unlabeled && (t.value(e) > 0 || t.value(e.previous) > 0));
		if (!n.length) return w;
		let { ticks: r, max: i } = Yi(n, t), a = (e) => `${Math.min(100, e / i * 100)}%`, o = this._periodWord(), s = n.some((e) => t.value(e) > 0), c = n.some((e) => t.value(e.previous) > 0);
		return x`<figure aria-label=${`${t.title} per label`}>
      <figcaption>${t.title} per label</figcaption>
      <div class="legend" aria-hidden="true">
        ${s ? x`<span
              ><span
                class="swatch"
                style="background: var(--primary-color, #03a9f4)"
              ></span
              >This ${o}</span
            >` : w}
        ${c ? x`<span
              ><span
                class="swatch"
                style="background: var(--secondary-text-color, #888); opacity: 0.55"
              ></span
              >${e.so_far ? `Previous ${o}, same point` : `Previous ${o}`}</span
            >` : w}
      </div>
      <div class="chart">
        <span class="y-title">Label</span><span></span>
        ${n.map((e) => {
			let n = t.value(e), r = t.value(e.previous), i = `${e.label}: ${t.format(n)} this ${o}, ${t.format(r)} the ${o} before`;
			return x`<span class="name" title=${e.label}>${e.label}</span>
            <div
              class="track ${e.unlabeled ? "unlabeled" : ""}"
              title=${i}
              role="img"
              aria-label=${i}
            >
              <div class="bar" style="width: ${a(n)}"></div>
              <div class="before" style="width: ${a(r)}"></div>
              <span
                class="value"
                style="left: min(${a(n)}, calc(100% - 4.5em))"
                >${t.format(n)}</span
              >
            </div>`;
		})}
        <span></span>
        <div class="axis" aria-hidden="true">
          ${r.map((e) => x`<span style="left: ${a(e)}"
                >${t.tick(e, r.every((e) => Number.isInteger(e)))}</span
              >`)}
        </div>
        <span class="axis-title">${t.title}</span>
      </div>
    </figure>`;
	}
	_row(e) {
		let t = this.hass?.locale?.language, n = e.previous.count > 0 || e.previous.cost != null || Object.values(e.previous.amounts ?? {}).some((e) => e > 0), r = e.count > 0 || e.cost != null || Object.values(e.amounts ?? {}).some((e) => e > 0), i = Ki(e, t), a = n ? e.change.cost && e.previous.cost != null ? qi(e.change.cost, (n) => W(n, e.currency ?? e.previous.currency ?? "USD", t), !0) : e.unlabeled ? "" : qi(e.change.count, (e) => `${e}×`, !0) : "", o = (e.change.cost?.abs ?? e.change.count?.abs ?? 0) > 0 ? "up" : "down", s = this._totals?.units ?? {}, c = (e) => z(this.hass, e), l = (e, t) => t && e.hourly ? `${t} (≈ hourly)` : t, u = l(e, Gi(e.amounts, s, c, t)), d = M(this.hass), f = n ? [
			e.unlabeled || !e.previous.count ? "" : `${e.previous.count}×`,
			l(e.previous, Gi(e.previous.amounts, s, c, t)),
			Ki(e.previous, t)
		].filter((e) => e).join(" · ") : "";
		return x`<tr class=${e.unlabeled ? "unlabeled" : ""}>
      <td>
        ${e.label}
        ${e.one_offs ? x`<span class="sub"
              >${e.one_offs} one-off${e.one_offs === 1 ? "" : "s"}</span
            >` : w}
        ${e.unlabeled ? x`<span class="sub"
              >meters' use outside any annotation (the whole house less what
              each label's own meter measured)</span
            >` : w}
        ${(e.jumps ?? []).map((e) => x`<span class="sub jump"
              >includes a jump of
              ${e.amount.toLocaleString(t, { maximumFractionDigits: 1 })}
              ${e.unit} on ${Dr(e.at, d)} ·
              <a
                href=${`/annotations?entity=${encodeURIComponent(e.entity_id)}&start=${e.at - 18e5}&end=${e.at + 18e5}`}
                @click=${(t) => {
			t.preventDefault(), this.dispatchEvent(new CustomEvent("show-span", {
				detail: {
					entity_id: e.entity_id,
					start: e.at - 18e5,
					end: e.at + 18e5
				},
				bubbles: !0,
				composed: !0
			}));
		}}
                >View</a
              ></span
            >`)}
        <span class="sub used-inline">${u}</span>
      </td>
      <td class="num">${e.unlabeled ? "" : e.count}</td>
      <td class="used-col">${u || x`<span class="muted">—</span>`}</td>
      <td class="num">
        ${i || (e.why ? $r(Zr(e.why, d)) : x`<span class="muted">—</span>`)}
        ${e.partial_since ? x`<span class="sub partial"
              >(partial: no price before
              ${Dr(e.partial_since, d)})</span
            >` : w}
        ${_a(e, c) ? x`<span class="sub priced-from"
              >${_a(e, c)}</span
            >` : w}
        ${e.unpriced && i ? x`<span
              class="sub"
              title=${e.why ? Zr(e.why, d) : "Some have no price"}
              >+${e.unpriced} unpriced</span
            >` : w}
      </td>
      <td class="num change">
        ${!n && r ? x`<span class="new-chip" title="Nothing ${this._lastText()}"
              >new</span
            >` : a ? x`<span
                class=${e.change.cost && a !== "no change" ? o : "new-or-same"}
                >${a}</span
              >` : w}
        ${f ? x`<span class="sub"
              >${this._lastText()}${this._totals?.so_far ? ", same time" : ""}:
              ${f}</span
            >` : w}
      </td>
    </tr>`;
	}
	_headline(e) {
		let t = this.hass, n = t.locale?.language, r = M(t), i = ta(e.meters ?? [], (e) => z(t, e), n, (e) => `${R(e, r)}, ${F(e, r)}`);
		if (!i) return w;
		let a = e.end > Date.now(), o = this._periodWord(), s = this._period === "day" ? a ? "Today so far" : this._rangeText(e.start, e.end) : a ? this._soFarText() : this._period === "custom" ? "This period" : `This ${o}`, c = `${this._lastText()}${e.so_far ? " by now" : ""}`, l = `${c[0].toUpperCase()}${c.slice(1)}`, u = [
			...i.beforeNote.hourly ? ["≈ from hourly statistics"] : [],
			...i.beforeNote.approx ? ["≈ at the earliest known price"] : [],
			...i.beforeNote.from == null ? [] : [`readings only from ${R(i.beforeNote.from, M(t))}`]
		], d = (e) => e > 0 ? "up" : e < 0 ? "down" : "";
		return x`<section class="headline" aria-label="Totals headline">
      <p class="lead">
        <span class="this">${s}:</span>
        <strong class="figure">${i.now || "—"}</strong>
      </p>
      <p class="lead-before">
        ${i.before && i.change ? x`<span class="pct ${d(i.direction)}"
                >${i.change}</span
              >
              <span class="muted">than ${c}</span>
              <span class="prev-figure">(${i.before})</span>` : i.before ? x`<span class="muted">${l}:</span>
                <strong class="figure prev-figure">${i.before}</strong>
                ${i.why ? x`<span class="muted reason"
                      >— not compared: ${i.why}</span
                    >` : w}` : x`<span class="muted">${l}:</span>
                <span class="reason"
                  >${i.beforeReason === "no price" ? "no price to compare (amounts below)" : "no readings"}</span
                >`}
        ${u.length ? x`<span class="muted small how">${u.join(" · ")}</span>` : w}
      </p>
      <ul class="kinds">
        ${i.lines.map((e) => x`<li class="kind ${e.kind ?? "other"}">
              <span
                class="dot"
                aria-hidden="true"
                style="background: ${aa(e.kind ?? null, Jr(t) === "dark")}"
              ></span>
              <span class="kind-name">${e.name}</span>
              <span class="kind-now">${e.now}</span>
              ${e.before && e.change ? x`<span class="muted kind-before"
                    >—
                    ${e.use ? x`<span class="pct-use">${e.use} use,</span> ` : w}<span class="pct ${d(e.direction)}"
                      >${e.change}${e.basis === "amount" ? " use" : e.use ? " cost" : " use and cost"}</span
                    >
                    than
                    ${e.before}${e.basis === "amount" ? " (cost not compared: part of it has no price)" : ""}</span
                  >` : e.before ? x`<span class="muted kind-before"
                      >vs
                      ${e.before}${e.why ? ` (not compared: ${e.why})` : ""}</span
                    >` : x`<span class="muted kind-before"
                      >${c}: no readings</span
                    >`}
            </li>`)}
      </ul>
      <p class="muted small">Labeled and unlabeled use together.</p>
    </section>`;
	}
	_weather(e) {
		let t = this.hass, n = da(e.weather, (e) => z(t, e), `${this._lastText()}${e.so_far ? " by now" : ""}`, t.locale?.language);
		return n ? x`<section class="weather" aria-label="Weather">
      <h3>Weather</h3>
      ${n.missing ? x`<p class="muted weather-missing">${n.missing}</p>` : x`<ul class="weather-lines">
              ${n.seasons.map((e) => x`<li class="weather-season">${e}</li>`)}
              ${n.meters.map((e) => x`<li class="weather-meter">${e}</li>`)}
            </ul>
            ${n.sentences.map((e) => x`<p class="weather-sentence">${e}</p>`)}`}
    </section>` : w;
	}
	render() {
		if (!this.hass) return w;
		let e = this._totals, t = this.hass.locale?.language, n = this._periodWord();
		return x`${this._controls()}
    ${this._error ? x`<p class="error">${this._error}</p>` : e ? x`<p class="note muted">
              ${e.so_far ? `${this._soFarText()}, compared with ${this._lastText()} to the same time: ${this._rangeText(e.previous_start, e.previous_end)} until ${F(e.previous_end, this._periodOpts())}` : e.end > Date.now() ? `${this._soFarText()}, compared with all of ${this._lastText()}: ${this._rangeText(e.previous_start, e.previous_end)}` : `Compared with ${this._rangeText(e.previous_start, e.previous_end)}`}.
              ${e.priced ? "Costs are at the Energy dashboard's prices when each happened (grid price for electricity)." : "Set prices in the Energy dashboard to see costs."}
            </p>
            ${this._headline(e)} ${this._weather(e)}
            ${e.rows.length ? x`${this._chart(e, Ji(e, t))}
                  <table>
                    <thead>
                      <tr>
                        <th>Label</th>
                        <th class="num">Times</th>
                        <th class="used-col">Used</th>
                        <th class="num">Cost</th>
                        <th class="num change">
                          vs ${this._lastText()}${e.so_far ? ", same time" : ""}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      ${e.rows.map((e) => this._row(e))}
                    </tbody>
                  </table>` : x`<p class="muted">
                  Nothing annotated this ${n} or the one before.
                </p>`}` : x`<p class="muted">Loading…</p>`}`;
	}
};
function _a(e, t) {
	let n = Object.entries(e.priced_by ?? {});
	if (e.unlabeled || !n.length) return "";
	let r = Object.keys(e.amounts ?? {});
	return r.length < 2 || r.every((t) => e.priced_by?.[t] === e.count) ? "" : n.every(([, t]) => t === e.count) ? `priced from: ${n.map(([e]) => t(e)).join(" + ")}` : `priced from: ${n.sort((e, t) => t[1] - e[1]).map(([e, n]) => `${t(e)} ${n}`).join(", ")}`;
}
customElements.get("annotations-totals") || customElements.define("annotations-totals", ga);
// src/lib/labels.ts
var va = (e) => /^(m|k|M)?W$/.test(e);
function q(e, t, n) {
	if (va(t)) {
		if (e.step !== void 0) return Kr(e.step, t, n);
		let r = e.end_ms === null ? 0 : (e.end_ms - e.start_ms) / 36e5;
		return e.amount == null || r <= 0 ? null : Kr(e.amount / r, t, n);
	}
	if (e.kind === "rise" || e.kind === "drop") {
		let r = e.change ?? e.amount;
		return r == null ? null : `${r > 0 ? "+" : r < 0 ? "−" : ""}${H(Math.abs(r), t, n)}`;
	}
	let r = e.amount ?? e.change;
	return r == null ? null : H(r, t, n);
}
var ya = 6.8;
function ba(e, t, { rows: n = 2, char: r = ya, gap: i = 6, anchor: a = "either" } = {}) {
	let o = (e) => e.length * r, s = e.map((e) => ({
		text: null,
		row: -1,
		x: Math.max(0, Math.min(t, e.x0)),
		width: 0
	})), c = (n) => e[n].leader ? Math.max(0, Math.min(t, e[n].x0)) + 1 : null, l = (e, t, n) => e !== null && e > t - 1 && e < n + 1, u = (e, t, n, r) => s.every((a, o) => o === r || !a.text ? !0 : a.row === e ? n + i <= a.x || t >= a.x + a.width + i : a.row < e ? !l(c(o), t, n) : !l(c(r), a.x, a.x + a.width)), d = (n, r, s) => {
		let c = e[n], l = o(r);
		if (l > t) return null;
		let d = Math.max(0, Math.min(t, c.x0)), f = Math.min(t, Math.max(c.x1, d)), p = (a === "start" ? [d] : [d, f - l]).map((e) => Math.max(0, Math.min(t - l, e))).filter((e) => e <= f + i && e + l >= d - i);
		for (let e of s) for (let t of p) if (u(e, t, t + l, n)) return {
			row: e,
			x: t,
			width: l
		};
		return null;
	}, f = [...Array(n).keys()];
	return e.forEach((e, t) => {
		let n = e.variants[e.variants.length - 1], r = n ? d(t, n, f) : null;
		r && (s[t] = {
			text: n,
			...r
		});
	}), e.forEach((e, t) => {
		if (s[t].text) for (let n of e.variants) {
			if (n === s[t].text) break;
			let e = s[t].row, r = d(t, n, [e, ...f.filter((t) => t !== e)]);
			if (r) {
				s[t] = {
					text: n,
					...r
				};
				break;
			}
		}
	}), s;
}
function xa(e, t) {
	return e.length > t ? `${e.slice(0, Math.max(1, t - 1))}…` : e;
}
function Sa(e, t, n, r = null) {
	let i = e.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim() || e, a = (...e) => e.filter((e) => e).join(" · "), o = (e) => n ? `${e} ${n}` : e, s = [
		a(e, t, n, r),
		a(e, t, n),
		a(e, n),
		o(i),
		o(xa(i, 14)),
		o(xa(i, 10)),
		o(xa(i, 7)),
		o(xa(i, 4))
	];
	return s.filter((e, t) => e && s.indexOf(e) === t);
}
function Ca(e, t, n, r = "") {
	let i = (e) => xa(e.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim() || e, 11), a = e.endsWith("?") ? `${i(e.slice(0, -1))}?` : i(e), o = (...e) => e.filter((e) => e).join(" · "), s = [
		r ? o(`${e} ${r}`, t, n) : "",
		o(e, t, n),
		o(e, t),
		o(a, t),
		e,
		a
	];
	return s.filter((e, t) => e && s.indexOf(e) === t);
}
function wa(e, { examples: t = 3, confidence: n = .6 } = {}) {
	let r = e[0];
	return !r || r.source !== "yours" || r.confidence < n || (r.count ?? r.examples.length) < t ? null : r;
}
function J(e) {
	return Math.abs(e.amount ?? e.change ?? 0);
}
var Ta = 36e5;
function Ea(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start_ms - t.start_ms)) {
		let e = t[t.length - 1];
		e && n.start_ms - e.end <= Ta ? (e.end = Math.max(e.end, n.end_ms), e.count++) : t.push({
			start: n.start_ms,
			end: n.end_ms,
			count: 1
		});
	}
	return t;
}
function Da(e) {
	return e.length ? {
		count: e.length,
		start: Math.min(...e.map((e) => e.start_ms)),
		end: Math.max(...e.map((e) => e.end_ms)),
		typical: ka(e.map(J)),
		items: e,
		stretches: Ea(e)
	} : null;
}
function Oa(e, { cap: t = 8, all: n = !1, background: r = 6, labeled: i = (e) => !!wa(e.suggestions) } = {}) {
	let a = e.filter((e) => i(e)).sort((e, t) => J(t) - J(e)).slice(0, n ? void 0 : t), o = e.filter((e) => !a.includes(e)), s = o.filter((e) => !e.group && J(e) > 0), c = null;
	if (e.some((e) => e.background !== void 0)) c = Da(o.filter((e) => e.background && !e.group));
	else if (s.length >= r) {
		let t = ka(s.map(J)), n = s.filter((e) => J(e) <= t * 2.5 && J(e) >= t / 2.5), i = Math.max(...e.map(J)), a = ka(n.map(J)) <= i / 2;
		n.length >= r && (a || n.length >= 2 * r) && (c = Da(n));
	}
	let l = new Set(c?.items ?? []), u = o.filter((e) => !l.has(e)).sort((e, t) => J(t) - J(e)), d = n ? u.length : Math.max(0, t - a.length);
	return {
		shown: [...a, ...u.slice(0, d)].sort((e, t) => e.start_ms - t.start_ms),
		background: c,
		hidden: Math.max(0, u.length - d)
	};
}
function ka(e) {
	if (!e.length) return 0;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : (t[n - 1] + t[n]) / 2;
}
function Aa(e, t) {
	let n = /* @__PURE__ */ new Map();
	for (let e of t) {
		if (e.one_off) continue;
		let t = e.label.trim().toLowerCase();
		if (!t) continue;
		let r = n.get(t);
		r ? r.n++ : n.set(t, {
			label: e.label.trim(),
			n: 1
		});
	}
	let r = [...n.values()].sort((e, t) => t.n - e.n).map((t) => e.find((e) => e.toLowerCase() === t.label.toLowerCase()) ?? t.label), i = new Set(r.map((e) => e.toLowerCase()));
	return [...r, ...e.filter((e) => !i.has(e.toLowerCase()))];
}
function ja(e, t, n, r = 6) {
	let i = new Set(t.map(n).filter((e) => e !== null)), a = (e) => t.length ? e.entity_ids.some((e) => t.includes(e) || i.has(n(e) ?? "")) : e.entity_ids.length === 0;
	return e.filter((e) => e.label.length <= 30 && a(e)).sort((e, t) => t.count - e.count || t.last_ms - e.last_ms).slice(0, r).map((e) => e.label);
}
// src/lib/zoom.ts
var Ma = 6e4;
function Na(e) {
	let t = e.to - e.from, n = Math.min(Rn, Math.max(Ln, t));
	if (n === t) return e;
	let r = e.from + t / 2;
	return {
		from: r - n / 2,
		to: r + n / 2
	};
}
function Pa(e, t = 0) {
	let n = e * (t === 1 ? 16 : t === 2 ? 400 : 1);
	return Math.exp(Math.max(-300, Math.min(300, n)) * .002);
}
function Fa(e, t, n) {
	let r = -t / Math.max(1, n) * (e.to - e.from);
	return {
		from: e.from + r,
		to: e.to + r
	};
}
function Ia(e, t, n, r, i, a) {
	if (Math.abs(n - t) < 12 || Math.abs(i - r) < 12) return Fa(e, (r + i) / 2 - (t + n) / 2, a);
	let o = Hn(t, e, a), s = (Hn(n, e, a) - o) / (i - r);
	if (!(s > 0)) return Fa(e, (r + i) / 2 - (t + n) / 2, a);
	let c = o - r * s;
	return Na({
		from: c,
		to: c + a * s
	});
}
function La(e, t, n = .5, r = 10 * Ma) {
	let i = t !== null && t > e ? t : e, a = Math.max(r, (i - e) * n);
	return Na({
		from: e - a,
		to: i + a
	});
}
function Ra(e, t, n, r) {
	let i = Math.max(0, Math.min(r, Math.min(t, n))), a = Math.max(0, Math.min(r, Math.max(t, n)));
	return a - i < 6 ? null : Na({
		from: Hn(i, e, r),
		to: Hn(a, e, r)
	});
}
var za = (e, t) => e.from >= t.from && e.to <= t.to;
function Ba(e, t) {
	let n = e.to - e.from;
	return {
		from: Math.floor(e.from - n / 2),
		to: Math.ceil(Math.max(e.to, Math.min(e.to + n / 2, t)))
	};
}
// src/lib/heights.ts
var Va = [
	{
		name: "S",
		px: 76
	},
	{
		name: "M",
		px: 140
	},
	{
		name: "L",
		px: 240
	},
	{
		name: "XL",
		px: 400
	}
], Ha = 1200, Ua = "annotations.chart.heights", Y = (e) => Math.round(Math.max(56, Math.min(Ha, e)));
function Wa(e) {
	if (typeof e == "number" && Number.isFinite(e) && e > 0) return Y(e);
	if (typeof e != "string") return null;
	let t = e.trim().toUpperCase(), n = Va.find((e) => e.name === t);
	if (n) return n.px;
	let r = /^(\d+(?:\.\d+)?)\s*(PX)?$/.exec(t);
	return r ? Y(Number(r[1])) : null;
}
function Ga(e) {
	return Va.find((t) => t.px === e)?.name ?? null;
}
function Ka(e, t = 46) {
	return Y(Math.max(200, e * .6 - t));
}
function qa(e) {
	try {
		let t = JSON.parse((e ?? window.localStorage).getItem("annotations.chart.heights") ?? "{}");
		if (!t || typeof t != "object" || Array.isArray(t)) return {};
		let n = {};
		for (let [e, r] of Object.entries(t)) {
			let t = Wa(r);
			t !== null && (n[e] = t);
		}
		return n;
	} catch {
		return {};
	}
}
function Ja(e, t, n) {
	let r = qa(n);
	t === null ? delete r[e] : r[e] = Y(t);
	try {
		(n ?? window.localStorage).setItem(Ua, JSON.stringify(r));
	} catch {}
	return r;
}
// src/lib/deeplink.ts
var Ya = {
	s: 1e3,
	m: 6e4,
	min: 6e4,
	h: 36e5,
	d: 864e5
};
function Xa(e, t) {
	if (e === null) return null;
	let n = e.trim();
	if (!n) return null;
	if (n.toLowerCase() === "now") return t;
	let r = /^([+-])\s*(\d+(?:\.\d+)?)\s*(s|m|min|h|d)$/i.exec(n);
	if (r) {
		let e = Number(r[2]) * Ya[r[3].toLowerCase()];
		return Math.round(r[1] === "-" ? t - e : t + e);
	}
	if (/^\d{9,13}$/.test(n)) {
		let e = Number(n);
		return e < 1e11 ? e * 1e3 : e;
	}
	let i = Date.parse(n);
	return Number.isFinite(i) ? i : null;
}
var Za = /^[a-z_]+\.[a-z0-9_]+$/;
function Qa(e, t) {
	let n = new URLSearchParams(e), r = [...n.getAll("entity"), ...n.getAll("entity_id")].flatMap((e) => e.split(",")).map((e) => e.trim()).filter((e) => Za.test(e)), i = [...new Set(r)].slice(0, 20), a = i[0] ?? null, o = Xa(n.get("start"), t), s = Xa(n.get("end"), t);
	o !== null && s !== null && s < o && ([o, s] = [s, o]), o === null && s !== null && ([o, s] = [s, null]), s !== null && o !== null && s === o && (s = null);
	let c = (n.get("new") ?? "").toLowerCase(), l = c === "1" || c === "true" || c === "yes", u = (n.get("label") ?? "").slice(0, 64), d = (n.get("note") ?? "").slice(0, 2e3), f = (n.get("annotation") ?? "").trim(), p = /^[A-Za-z0-9_-]{1,64}$/.test(f) ? f : null;
	return !a && o === null && !l && !p ? null : {
		entity: a,
		entities: i,
		start: o,
		end: s,
		create: l,
		label: u,
		note: d,
		annotation: p
	};
}
function $a(e, t = Date.now()) {
	if (e.start === null) return null;
	if (e.end === null) return La(e.start, null, .5, 36e5);
	if (e.end >= t - 6e4) {
		let n = Math.max(6e5, (t - e.start) * .05);
		return Na({
			from: e.start - n,
			to: t
		});
	}
	return La(e.start, e.end);
}
function eo(e, t = "") {
	return `${t}/annotations?annotation=${encodeURIComponent(e)}`;
}
function to(e) {
	let t = new URLSearchParams();
	e.entity && t.set("entity", e.entity), e.start != null && t.set("start", no(e.start)), e.end != null && t.set("end", no(e.end)), e.create && t.set("new", "1"), e.label && t.set("label", e.label), e.note && t.set("note", e.note);
	let n = t.toString();
	return `/annotations${n ? `?${n}` : ""}`;
}
var no = (e) => new Date(e).toISOString().replace(/:\d\d\.\d{3}Z$/, "Z");
function ro(e) {
	let t = new URLSearchParams();
	e.day ? t.set("day", e.day) : e.last ? t.set("last", String(Math.round(e.last))) : e.range && (t.set("from", String(Math.round(e.range.from))), t.set("to", String(Math.round(e.range.to)))), e.focus && t.set("focus", e.focus);
	let n = t.toString();
	return n ? `#${n}` : "";
}
function io(e, t = Date.now()) {
	let n = new URLSearchParams(e.replace(/^#/, ""));
	if (n.get("day") === "today") {
		let e = n.get("focus");
		return {
			range: null,
			focus: e && Za.test(e) ? e : null,
			day: "today"
		};
	}
	let r = Number(n.get("last"));
	if (n.has("last") && Number.isFinite(r) && r > 0) {
		let e = n.get("focus");
		return {
			range: Bn(r, t),
			focus: e && Za.test(e) ? e : null,
			last: r
		};
	}
	let i = Number(n.get("from")), a = Number(n.get("to")), o = n.get("focus");
	return {
		range: n.has("from") && n.has("to") && Number.isFinite(i) && Number.isFinite(a) && a > i ? {
			from: i,
			to: a
		} : null,
		focus: o && Za.test(o) ? o : null
	};
}
function ao(e, t, n, r = 14, i = 0) {
	let a = (e) => e.end === null || i > 0 && A(e.end, t, n) - A(e.start, t, n) < i, o = e.filter((e) => a(e) && e.start >= t.from && e.start <= t.to).sort((e, t) => e.start - t.start), s = e.filter((e) => e.end !== null && !o.includes(e)), c = [], l = [], u = () => {
		if (l.length === 1) s.push(l[0]);
		else if (l.length > 1) {
			let e = A(l[0].start, t, n), r = A(l[l.length - 1].start, t, n);
			c.push({
				items: l,
				x: (e + r) / 2,
				start: l[0].start,
				end: l[l.length - 1].start
			});
		}
		l = [];
	};
	for (let e of o) {
		let i = l[l.length - 1];
		i && A(e.start, t, n) - A(i.start, t, n) >= r && u(), l.push(e);
	}
	return u(), {
		others: s,
		clusters: c
	};
}
// src/lib/handles.ts
var oo = 6e4;
function so(e, t, n) {
	let r = n / 2;
	if (t - e >= n) return {
		start: [e - r, e + r],
		end: [t - r, t + r]
	};
	let i = (e + t) / 2;
	return {
		start: [Math.min(e - r, i - n), i],
		end: [i, Math.max(t + r, i + n)]
	};
}
function co(e, t, n = !1) {
	let r = Math.abs(e);
	return n ? r < 8 : r < 4 || t < 300 && r < 12;
}
function lo(e) {
	return e.altKey ? "free" : e.shiftKey ? "change" : "reading";
}
function uo(e, t, n, r, i) {
	let a = A(t, n, r), o = null, s = Infinity;
	for (let t of e) {
		let e = Math.abs(A(t, n, r) - a);
		e <= i && e < s && (o = t, s = e);
	}
	return o;
}
function fo(e, t) {
	if (t.mode === "free") return Math.round(e);
	let n = t.points.map(([e]) => e);
	if (t.mode === "change") {
		let n = uo(t.edges ?? [], e, t.range, t.width, 40);
		if (n !== null) return n;
	}
	return uo(n, e, t.range, t.width, 8) ?? Math.round(e);
}
function po(e, t, n, r = e.start) {
	let { start: i, end: a } = e;
	switch (t) {
		case "start": return {
			start: a === null ? n : Math.min(n, a - oo),
			end: a
		};
		case "end": return {
			start: i,
			end: Math.max(n, i + oo)
		};
		case "at": return {
			start: n,
			end: null
		};
		case "extend": return Math.abs(n - i) < 6e4 ? {
			start: i,
			end: null
		} : n > i ? {
			start: i,
			end: n
		} : {
			start: n,
			end: i
		};
		case "body": {
			let e = n - r;
			return {
				start: i + e,
				end: a === null ? null : a + e
			};
		}
	}
}
function mo(e, t, n, r) {
	let i = n ? 10 : 1, a = r.map(([e]) => e).sort((e, t) => e - t).filter((n) => t > 0 ? n > e : n < e);
	return a.length >= i ? t > 0 ? a[i - 1] : a[a.length - i] : e + t * i * 6e4;
}
// src/components/annotation-chart.ts
var ho = 12, go = 15, _o = 3, vo = 6, yo = 36;
function bo(e) {
	return new Set(e.map((e) => e.label.toLowerCase())).size === 1 ? `${e.length}× ${e[0].label}` : e.every((e) => e.end === null) ? `${e.length} moments` : `${e.length} annotations`;
}
var xo = (e) => ho + go * (Math.max(1, e) - 1) + 8, So = 20, Co = 36, wo = 16, To = 450, Eo = 8, Do = typeof matchMedia == "function" && matchMedia("(pointer: coarse)").matches ? 44 : 24, Oo = class extends T {
	static {
		this.properties = {
			entityId: { attribute: "entity-id" },
			range: { attribute: !1 },
			points: { attribute: !1 },
			ghost: { attribute: !1 },
			annotations: { attribute: !1 },
			general: { attribute: !1 },
			lane: {
				type: Boolean,
				reflect: !0
			},
			highlight: { attribute: !1 },
			changes: { attribute: !1 },
			names: { attribute: !1 },
			unit: {},
			cumulative: { type: Boolean },
			rate: { type: Boolean },
			time: { attribute: !1 },
			plotHeight: {
				type: Number,
				attribute: "plot-height"
			},
			color: {},
			ghostName: { attribute: !1 },
			outdoor: { attribute: !1 },
			outdoorUnit: { attribute: !1 },
			unitPrice: { attribute: !1 },
			flash: { attribute: !1 },
			_drag: { state: !0 },
			_brush: { state: !0 },
			_grip: { state: !0 },
			_said: { state: !0 },
			_width: { state: !0 },
			_cursor: { state: !0 },
			_all: { state: !0 }
		};
	}
	constructor() {
		super(), this._asked = null, this._touches = /* @__PURE__ */ new Map(), this._gesture = !1, this._gestureStart = (e) => {
			e.preventDefault();
			let t = e.clientX - this.getBoundingClientRect().left;
			this._safari = {
				start: this._base,
				at: this._msAt(t * (this._width / (this.offsetWidth || this._width)) - 44)
			};
		}, this._gestureChange = (e) => {
			e.preventDefault();
			let t = e.scale;
			this._safari && t && this._requestRange(k(this._safari.start, 1 / t, this._safari.at));
		}, this._pressAt = 0, this._gripEscape = (e) => {
			if (e.key !== "Escape" || !this._grip) return;
			e.preventDefault(), e.stopPropagation();
			let { was: t } = this._grip;
			this._endGrip(), this._emitSpan(t, !1);
		}, this.entityId = "", this.range = {
			from: 0,
			to: 1
		}, this.points = [], this.ghost = [], this.annotations = [], this.general = [], this.lane = !1, this.highlight = null, this.changes = [], this.unit = "", this.cumulative = !1, this.rate = !1, this.time = {}, this.plotHeight = 76, this.color = "var(--primary-color, #03a9f4)", this.ghostName = "", this.outdoor = [], this.outdoorUnit = "", this.unitPrice = null, this.flash = null, this._drag = null, this._brush = null, this._width = 600, this._cursor = null, this._all = !1;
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
      cursor: crosshair;
      /* Vertical swipes still scroll the page; horizontal ones select. */
      touch-action: pan-y;
      user-select: none;
      -webkit-user-select: none;
      -webkit-touch-callout: none;
    }
    svg:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
      outline-offset: 2px;
    }
    /* The outdoor temperature: faint, dotted, on its own right axis. */
    .outdoor {
      fill: none;
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.55;
      stroke-width: 1.25;
      stroke-dasharray: 1 3;
      stroke-linecap: round;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }
    .outdoor-value {
      fill: var(--secondary-text-color, #777);
      font-size: 10px;
      opacity: 0.8;
    }
    /* The past interval: the same hue, muted and dashed. */
    .ghost {
      fill: none;
      /* Muted toward the text colour, so it shows over this period's bars
       * of the same hue too. */
      stroke: color-mix(
        in srgb,
        var(--meter-color, var(--primary-color, #03a9f4)) 55%,
        var(--primary-text-color, #222)
      );
      stroke-opacity: 0.75;
      stroke-width: 1.75;
      stroke-dasharray: 5 3;
    }
    .line {
      fill: none;
      stroke: var(--meter-color, var(--primary-color, #03a9f4));
      stroke-width: 1.75;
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
      height: ${Co}px;
    }
    .general {
      pointer-events: none;
    }
    .grid,
    .day {
      stroke: var(--secondary-text-color, #666);
      stroke-opacity: 0.18;
      stroke-width: 1;
      shape-rendering: crispEdges;
      pointer-events: none;
    }
    .day {
      stroke-opacity: 0.35;
      stroke-dasharray: 2 3;
    }
    .tick {
      stroke: var(--secondary-text-color, #666);
      stroke-opacity: 0.5;
    }
    .axis,
    .value,
    .unit {
      font-size: 12px;
      fill: var(--secondary-text-color, #666);
      pointer-events: none;
    }
    .axis.day-label,
    .unit {
      font-weight: 600;
    }
    .now {
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 1.5;
      pointer-events: none;
    }
    .axis.now-label {
      fill: var(--primary-color, #03a9f4);
      font-weight: 600;
    }
    .future {
      fill: var(--secondary-text-color, #666);
      fill-opacity: 0.06;
      pointer-events: none;
    }
    .change {
      cursor: pointer;
      fill: var(--secondary-text-color, #777);
      fill-opacity: 0.04;
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.55;
      stroke-dasharray: 3 3;
    }
    .change.yours {
      fill: var(--warning-color, #ff9800);
      fill-opacity: 0.08;
      stroke: var(--warning-color, #ff9800);
      stroke-opacity: 1;
      stroke-dasharray: 4 3;
    }
    .change.group {
      stroke-width: 2;
      stroke-opacity: 0.9;
      fill-opacity: 0.12;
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
    .marker {
      fill: var(--secondary-text-color, #777);
      pointer-events: none;
    }
    .background {
      fill: var(--secondary-text-color, #777);
      fill-opacity: 0.4;
    }
    .background-wash {
      fill: var(--secondary-text-color, #777);
      fill-opacity: 0.09;
      pointer-events: none;
    }
    .bar {
      fill: var(--meter-color, var(--primary-color, #03a9f4));
      fill-opacity: 0.85;
      pointer-events: none;
    }
    .band-edge {
      pointer-events: none;
    }
    .band.flash,
    .moment.flash line {
      animation: flash 0.7s ease-in-out 4 alternate;
    }
    @keyframes flash {
      to {
        fill-opacity: 0.6;
        stroke-width: 4;
      }
    }
    .leader {
      stroke-width: 1;
      pointer-events: none;
    }
    .badge-letter {
      fill: #fff;
      font-size: 10px;
      font-weight: 700;
      pointer-events: none;
    }
    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 2px 14px;
      margin-left: ${44}px;
      font-size: 12px;
      color: var(--secondary-text-color, #666);
    }
    .legend i {
      display: inline-block;
      width: 18px;
      height: 0;
      margin-right: 6px;
      vertical-align: middle;
      border-top: 2px solid var(--meter-color, var(--primary-color));
    }
    .legend i.outdoor {
      border-top: 2px dotted var(--secondary-text-color, #777);
      opacity: 0.7;
    }
    .legend i.past {
      border-top-style: dashed;
      border-top-color: color-mix(
        in srgb,
        var(--meter-color, var(--primary-color)) 55%,
        var(--primary-text-color, #222)
      );
      opacity: 0.75;
    }
    .drag-tip {
      position: absolute;
      top: 0;
      z-index: 2;
      padding: 2px 8px;
      border-radius: 6px;
      font-size: 12px;
      white-space: nowrap;
      color: var(--primary-text-color);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--meter-color, var(--primary-color));
      pointer-events: none;
      font-variant-numeric: tabular-nums;
    }
    .background-tick {
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.6;
      pointer-events: none;
    }
    .change-label,
    .band-label {
      fill: var(--secondary-text-color, #666);
      font-size: 12px;
      pointer-events: none;
      /* A halo keeps labels readable over bands and gridlines. */
      paint-order: stroke;
      stroke: var(--card-background-color, #fff);
      stroke-width: 3px;
      stroke-linejoin: round;
    }
    .band-label {
      fill: var(--primary-text-color, #222);
      font-weight: 500;
      /* Tap a label (cut short on a phone) to open it, full text and all. */
      pointer-events: auto;
      cursor: pointer;
    }
    .cluster-count {
      fill: #fff;
      font-size: 10px;
      font-weight: 700;
      pointer-events: none;
    }
    .moment {
      cursor: pointer;
    }
    .moment-hit,
    .grip-hit {
      fill: transparent;
    }
    .moment:focus-visible {
      outline: none;
    }
    .moment:focus-visible line {
      stroke-width: 3;
    }
    .grip {
      cursor: ew-resize;
      touch-action: none;
    }
    .grip:focus-visible {
      outline: none;
    }
    .grip-line {
      stroke: var(--primary-color, #03a9f4);
      stroke-width: 2;
    }
    .grip-knob,
    .grip-head {
      fill: var(--primary-color, #03a9f4);
      stroke: var(--card-background-color, #fff);
      stroke-width: 1.5;
    }
    .grip:hover .grip-knob,
    .grip:focus-visible .grip-knob {
      stroke: var(--primary-text-color, #222);
    }
    .grip-head {
      pointer-events: none;
    }
    rect.selection[data-grip="body"] {
      cursor: move;
    }
    .part {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.7;
      pointer-events: none;
    }
    .edge-tip {
      position: absolute;
      top: 0;
      z-index: 2;
      padding: 2px 6px;
      border-radius: 6px;
      font-size: 12px;
      white-space: nowrap;
      color: var(--text-primary-color, #fff);
      background: var(--primary-color, #03a9f4);
      pointer-events: none;
    }
    .sr {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .axis-hit {
      fill: transparent;
      cursor: grab;
    }
    .axis-hit:active {
      cursor: grabbing;
    }
    .brush {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.12;
      stroke: var(--primary-color, #03a9f4);
      stroke-dasharray: 4 3;
      pointer-events: none;
    }
    .dot {
      fill: var(--meter-color, var(--primary-color, #03a9f4));
      fill-opacity: 0.9;
      pointer-events: none;
    }
    .readout .zoom-to {
      pointer-events: auto;
      margin-top: 4px;
      font: inherit;
      color: var(--primary-color, #03a9f4);
      background: none;
      border: 1px solid var(--divider-color, #ddd);
      border-radius: 12px;
      padding: 2px 10px;
      cursor: pointer;
    }
    .selection {
      fill: var(--primary-color, #03a9f4);
      fill-opacity: 0.25;
      stroke: var(--primary-color, #03a9f4);
    }
    .cursor {
      stroke: var(--primary-text-color, #333);
      stroke-opacity: 0.5;
      stroke-dasharray: 2 2;
      pointer-events: none;
    }
    .cursor-dot {
      fill: var(--primary-color, #03a9f4);
      stroke: var(--card-background-color, #fff);
      stroke-width: 1.5;
      pointer-events: none;
    }
    .readout {
      position: absolute;
      top: 28px;
      z-index: 1;
      box-sizing: border-box;
      max-width: min(320px, 100%);
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 12px;
      line-height: 1.35;
      color: var(--primary-text-color, #222);
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, #ddd);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
      pointer-events: none;
      overflow-wrap: anywhere;
    }
    .readout .what {
      font-weight: 500;
    }
    .readout .muted {
      color: var(--secondary-text-color, #666);
    }
    .summary {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 8px;
      align-items: center;
      margin-left: ${44}px;
      font-size: 12px;
      color: var(--secondary-text-color, #666);
    }
    .summary button {
      font: inherit;
      color: var(--primary-color, #03a9f4);
      background: none;
      border: none;
      padding: 2px 0;
      cursor: pointer;
    }
    @media (max-width: 600px) {
      .summary button {
        min-height: 44px;
        padding: 0 8px;
      }
    }
    .empty {
      fill: var(--secondary-text-color);
      font-size: 12px;
    }
  `;
	}
	connectedCallback() {
		super.connectedCallback(), this.lane || (this.addEventListener("gesturestart", this._gestureStart), this.addEventListener("gesturechange", this._gestureChange)), typeof ResizeObserver < "u" && (this._observer = new ResizeObserver((e) => {
			let t = Math.round(e[0]?.contentRect.width ?? 0);
			t > 0 && t !== this._width && (this._width = t);
		}), this._observer.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._observer?.disconnect(), this._cancelHold(), this.removeEventListener("gesturestart", this._gestureStart), this.removeEventListener("gesturechange", this._gestureChange);
	}
	get _pw() {
		return Math.max(40, this._width - 44 - 28);
	}
	willUpdate(e) {
		(!this._layout || [
			"range",
			"points",
			"ghost",
			"annotations",
			"changes",
			"unit",
			"cumulative",
			"rate",
			"time",
			"names",
			"_width",
			"_all",
			"lane",
			"plotHeight"
		].some((t) => e.has(t))) && (this._layout = this._makeLayout()), e.has("range") && (this._asked = null);
	}
	get _strip() {
		return this._layout?.strip ?? xo(1);
	}
	get _h() {
		return this._strip + this.plotHeight + So;
	}
	get _days() {
		return jr(this.range);
	}
	_makeLayout() {
		let e = this._pw, t = br(this.range, e, this.time, Date.now(), 28), n = this._buckets(this.points), r = n && this.ghost.length ? this._buckets(this.ghost) : null, i = Oa(this.changes, {
			cap: Eo,
			all: this._all
		}), { others: a, clusters: o } = ao(this.annotations, this.range, e, void 0, vo), s = o.map((e) => {
			let t = bo(e.items), n = [...new Set(e.items.map((e) => e.label))];
			return {
				a: {
					...e.items[0],
					id: `cluster:${e.items[0].id}`,
					label: t
				},
				variants: [
					...n.length > 1 ? [`${t}: ${n.join(", ")}`] : [],
					t,
					`${e.items.length}`
				],
				x: e.x,
				w: 0
			};
		}), c = a.map((t) => {
			let n = t.end !== null && A(t.end, this.range, e) - A(t.start, this.range, e) < 16, { amount: r, cost: i } = this._annotationParts(t);
			return {
				a: t,
				variants: Sa(t.label, r, i, n && t.end !== null ? L(t.end - t.start) : null),
				...this._band(t.start, t.end)
			};
		});
		c.push(...s);
		let l = i.shown.map((e) => {
			let t = wa(e.suggestions), n = q(e, this.unit, this.time?.language), r = this._days ? `${kr(e.start_ms, this.time)} ${F(e.start_ms, this.time)}` : F(e.start_ms, this.time), i = e.group ? e.group.parts.filter((e) => e.entity_id !== this.entityId).map((e) => this.names?.[e.entity_id] ?? e.entity_id) : [], a = i.length ? `(with ${i.join(", ")})` : "", o = t ? `${t.label}?` : null;
			return {
				c: e,
				guess: o,
				variants: o ? Ca(o, n, r, a) : [],
				...this._band(e.start_ms, e.end_ms)
			};
		}), u = l.filter((e) => e.variants.length), d = [...c.map((e) => ({
			...e,
			leader: !0
		})), ...u.map((e) => ({
			...e,
			leader: !1
		}))].map((e) => ({
			x0: e.x,
			x1: e.x + e.w,
			variants: e.variants,
			leader: e.leader
		})), f = this._days ? 2 : _o, p = ba(d, e + 28, {
			rows: f,
			anchor: "start"
		}), m = p.filter((e, t) => !e.text && t < c.length);
		m.length && (p = ba(d, e + 28 - yo, {
			rows: f,
			anchor: "start"
		})), m = p.filter((e, t) => !e.text && t < c.length);
		let h = m.length ? c.filter((e, t) => !p[t].text).map((e) => e.a.label) : [], g = xo(Math.max(1, ...p.filter((e) => e.text).map((e) => e.row + 1))), _ = c.map((e, t) => ({
			a: e.a,
			label: p[t]
		})), ee = l.map((e) => {
			let t = u.indexOf(e);
			return {
				c: e.c,
				guess: e.guess,
				label: t < 0 ? null : p[c.length + t],
				full: e.variants[0] ?? ""
			};
		}), v = n ? Tr([[this.range.from, 0], ...[...n, ...r ?? []].map((e) => [Math.max(e.start, this.range.from), e.amount])], this.range, g + 4, this.plotHeight - 8, {
			usage: !0,
			language: this.time.language
		}) : Tr(this.ghost.length ? [...this.points, ...this.ghost].sort((e, t) => e[0] - t[0]) : this.points, this.range, g + 4, this.plotHeight - 8, {
			cumulative: this.cumulative,
			language: this.time.language
		}), te = n ? [] : er(this.points, this.range).filter(([e]) => e >= this.range.from);
		return {
			axis: t,
			values: v,
			calm: i,
			bands: _,
			changes: ee,
			buckets: n,
			dots: te.length <= e / 8 ? te : [],
			clusters: o,
			ghostBuckets: r,
			strip: g,
			more: h
		};
	}
	_buckets(e) {
		if (!this.rate || !this.cumulative || !e.length) return null;
		let { starts: t, size: n } = or(this.range, (e) => fr(e, this.time.timeZone));
		return rr(e, this.range, t, n);
	}
	_annotationParts(e) {
		let t = this._annotationAmount(e), n = this._costSuffix(e);
		return t ? n && t.endsWith(n) ? {
			amount: t.slice(0, -n.length) || null,
			cost: n.slice(3)
		} : {
			amount: t,
			cost: null
		} : {
			amount: null,
			cost: null
		};
	}
	_annotationAmount(e) {
		if (e.end === null) return null;
		let t = e.parts?.[this.entityId], n = t?.amount ?? (e.entity_ids.length <= 1 ? e.amount ?? null : null), r = "";
		if (n == null && e.estimated?.[this.entityId] != null && (n = e.estimated[this.entityId], r = "≈"), n == null) return null;
		let i = this._costSuffix(e);
		if (U(this.unit)) return r + Wr(n, this.unit, this.time?.language) + i;
		let a = q({
			kind: "usage",
			amount: n,
			start_ms: t?.start ?? e.start,
			end_ms: t?.end ?? e.end
		}, this.unit, this.time?.language);
		return a && r + a + i;
	}
	_powerReadout(e) {
		if (e.end === null || !U(this.unit)) return null;
		let t = e.parts?.[this.entityId], n = t?.start ?? e.start, r = t?.end ?? e.end, i = t?.amount ?? (e.entity_ids.length <= 1 ? e.amount ?? null : null) ?? e.estimated?.[this.entityId] ?? null;
		if (i == null || r <= n) return null;
		let a = zr(this.points, n) ?? null;
		for (let [e, t] of this.points) {
			if (e > r) break;
			e >= n && (a === null || t > a) && (a = t);
		}
		return Gr(i, n, r, this.unit, a, this.time?.language) + this._costSuffix(e) + this._pricedFrom(e);
	}
	_costSuffix(e) {
		let t = e.costs?.[this.entityId];
		return !t || t.counted === !1 ? "" : Xr(t, this.time?.language);
	}
	_pricedFrom(e) {
		let t = e.costs?.[this.entityId];
		if (!t || t.counted !== !1 || !e.cost?.priced_by?.length) return "";
		let n = e.cost.priced_by.map((e) => this.names?.[e] ?? e).join(", ");
		return ` · ${W(e.cost.total, e.cost.currency, this.time?.language)} priced from ${n}`;
	}
	_x(e) {
		let t = e.currentTarget.getBoundingClientRect(), n = t.width ? this._width / t.width : 1;
		return (e.clientX - t.left) * n - 44;
	}
	_y(e) {
		let t = e.currentTarget.getBoundingClientRect(), n = t.height ? this._h / t.height : 1;
		return (e.clientY - t.top) * n;
	}
	_msAt(e, t = this.range) {
		let n = this._pw;
		return Hn(Math.max(0, Math.min(n, e)), t, n);
	}
	get _base() {
		return this._asked ?? this.range;
	}
	_requestRange(e) {
		this._asked = e, this.dispatchEvent(new CustomEvent("range-request", {
			detail: { range: e },
			bubbles: !0,
			composed: !0
		}));
	}
	_wheel(e) {
		let t = Math.abs(e.deltaX) > Math.abs(e.deltaY), n = this._base;
		if (e.ctrlKey || e.metaKey) {
			e.preventDefault();
			let t = this._msAt(this._x(e), n);
			this._requestRange(k(n, Pa(e.deltaY, e.deltaMode), t));
		} else if (e.shiftKey || t) {
			e.preventDefault();
			let r = (t ? e.deltaX : e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 16 : 1);
			this._requestRange(Fa(n, -r, this._pw));
		}
	}
	_cancelHold() {
		this._hold && clearTimeout(this._hold.timer), this._hold = void 0;
	}
	_down(e) {
		if (e.pointerType === "touch" && (this._touches.set(e.pointerId, this._x(e)), this._touches.size >= 2)) {
			this._cancelHold(), this._drag = null, this._axisDrag = void 0, this._brush = null, this._press = void 0, this._cursor?.via === "hold" && (this._cursor = null), this._gesture = !0;
			let [[t, n], [r, i]] = [...this._touches.entries()];
			this._pinch = {
				start: this._base,
				ids: [t, r],
				a0: n,
				b0: i
			}, e.currentTarget.setPointerCapture?.(e.pointerId);
			return;
		}
		if (e.button !== 0) return;
		this._cursor?.via === "hold" && (this._cursor = null), this._pressAt = Date.now();
		let t = e.target.closest?.("[data-grip]");
		if (t && this.highlight) {
			e.stopPropagation(), e.currentTarget.setPointerCapture?.(e.pointerId);
			let n = t.getAttribute("data-grip");
			n === "at" && e.shiftKey && (n = "extend");
			let r = {
				start: this.highlight.start,
				end: this.highlight.end
			};
			this._grip = {
				grip: n,
				from: this._msAt(this._x(e)),
				was: r,
				now: r
			}, this._cursor = null, window.addEventListener("keydown", this._gripEscape, !0);
			return;
		}
		if (!this.lane && this._y(e) > this._strip + this.plotHeight) {
			e.currentTarget.setPointerCapture?.(e.pointerId);
			let t = this._x(e);
			this._axisDrag = {
				x0: t,
				start: this._base,
				brush: e.shiftKey
			}, e.shiftKey && (this._brush = {
				x0: t,
				x1: t
			}), this._cursor = null;
			return;
		}
		let n = e.target, r = n.closest?.("[data-annotation]"), i = n.closest?.("[data-change]");
		this._press = {
			annotation: r ? [...this.annotations].find((e) => e.id === r.getAttribute("data-annotation")) : i ? void 0 : this._annotationAt(this._x(e), e.pointerType === "touch"),
			change: i ? this._layout?.changes[Number(i.getAttribute("data-i"))]?.c : void 0
		};
		let a = this._x(e);
		e.pointerType === "touch" && (this._cancelHold(), this._hold = {
			x: a,
			timer: setTimeout(() => {
				this._hold = void 0, this._drag = null, this._cursor = {
					ms: this._msAt(a),
					via: "hold"
				};
			}, To)
		}), e.currentTarget.setPointerCapture?.(e.pointerId), this._drag = {
			x0: a,
			x1: a
		};
	}
	_move(e) {
		let t = this._x(e);
		if (this._touches.has(e.pointerId) && this._touches.set(e.pointerId, t), this._pinch) {
			let { ids: e, a0: t, b0: n, start: r } = this._pinch, i = this._touches.get(e[0]), a = this._touches.get(e[1]);
			i !== void 0 && a !== void 0 && this._requestRange(Ia(r, t, n, i, a, this._pw));
		} else if (!this._gesture) {
			if (this._grip) {
				let { grip: n, from: r, was: i } = this._grip, a = this._msAt(t), o = po(i, n, n === "body" ? a : fo(a, {
					mode: lo(e),
					points: this.points,
					edges: this.changes.flatMap((e) => [e.start_ms, e.end_ms]),
					range: this.range,
					width: this._pw
				}), r);
				this._grip = {
					...this._grip,
					now: o
				}, this._emitSpan(o, !1);
			} else if (this._axisDrag) {
				let { x0: e, start: n, brush: r } = this._axisDrag;
				r ? this._brush = {
					x0: e,
					x1: t
				} : this._requestRange(Fa(n, t - e, this._pw));
			} else this._hold && Math.abs(t - this._hold.x) > 8 && this._cancelHold(), this._cursor?.via === "hold" ? this._cursor = {
				ms: this._msAt(t),
				via: "hold"
			} : this._drag ? this._drag = {
				...this._drag,
				x1: t
			} : (e.pointerType === "mouse" || e.pointerType === "pen") && (this._cursor = {
				ms: this._msAt(t),
				via: "hover"
			});
		}
	}
	_up(e) {
		if (this._cancelHold(), this._touches.delete(e.pointerId), this._gesture) {
			this._pinch = void 0, this._drag = null, this._touches.size || (this._gesture = !1);
			return;
		}
		if (this._grip) {
			let { now: e, was: t } = this._grip;
			this._endGrip(), (e.start !== t.start || e.end !== t.end) && this._emitSpan(e, !0);
			return;
		}
		if (this._axisDrag) {
			let { x0: t, start: n, brush: r } = this._axisDrag;
			if (this._axisDrag = void 0, this._brush = null, r) {
				let r = Ra(n, t, this._x(e), this._pw);
				r && this._requestRange(r);
			}
			return;
		}
		let t = this._press;
		if (this._press = void 0, this._cursor?.via === "hold") {
			this._drag = null;
			return;
		}
		if (!this._drag) return;
		let n = {
			...this._drag,
			x1: this._x(e)
		};
		this._drag = null;
		let r = e.currentTarget?.getBoundingClientRect?.(), i = r && r.width ? this._width / r.width : 1, a = co((n.x1 - n.x0) / i, Date.now() - this._pressAt, e.pointerType === "touch");
		if (a) {
			if (t?.annotation) return this._edit(t.annotation, e);
			if (t?.change) return this._annotateChange(t.change, e);
		}
		let { start: o, end: s } = a ? {
			start: Math.round(this._msAt(n.x0)),
			end: null
		} : this._dragSpan(n.x0, n.x1), c = s === null ? this._changeAt(n.x1) : void 0;
		c ? this._annotateChange(c, e) : this._emitAnnotate(o, s);
	}
	_emitSpan(e, t) {
		this._said = this._edgeText(e), this.dispatchEvent(new CustomEvent("edge-change", {
			detail: {
				start: e.start,
				end: e.end,
				done: t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	_edgeText(e) {
		let t = (e) => this._days ? `${kr(e, this.time)} ${F(e, this.time)}` : F(e, this.time);
		return e.end === null ? `At ${t(e.start)}` : `${t(e.start)} to ${t(e.end)}, ${L(e.end - e.start)}`;
	}
	_endGrip() {
		this._grip = null, window.removeEventListener("keydown", this._gripEscape, !0);
	}
	_gripKey(e, t) {
		if (!this.highlight || e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
		e.preventDefault(), e.stopPropagation();
		let n = {
			start: this.highlight.start,
			end: this.highlight.end
		}, r = e.key === "ArrowRight" ? 1 : -1, i = t === "end" ? n.end ?? n.start : n.start, a = mo(i, r, e.shiftKey, this.points);
		this._emitSpan(po(n, t, t === "body" ? i + (a - i) : a, i), !0);
	}
	_cancel(e) {
		if (this._grip) {
			let { was: e } = this._grip;
			this._endGrip(), this._emitSpan(e, !1);
		}
		this._touches.delete(e.pointerId), this._touches.size || (this._gesture = !1), this._pinch = void 0, this._axisDrag = void 0, this._brush = null, this._grip = null, this._said = "", this._drag = null, this._cancelHold();
	}
	_leave() {
		this._cursor?.via === "hover" && (this._cursor = null);
	}
	_emitAnnotate(e, t) {
		this.dispatchEvent(new CustomEvent("annotate", {
			detail: {
				entityId: this.entityId,
				start: e,
				end: t
			},
			bubbles: !0,
			composed: !0
		}));
	}
	_key(e) {
		if (e.target !== e.currentTarget) return;
		let t = this.range.to - this.range.from, n = this._cursor?.ms ?? Math.min(Date.now(), this.range.to), r = e.shiftKey ? t / 8 : t / 48, i = null;
		if (e.key === "ArrowLeft") i = n - r;
		else if (e.key === "ArrowRight") i = n + r;
		else if (e.key === "+" || e.key === "=") {
			e.preventDefault(), this._requestRange(k(this._base, .5, this._cursor?.ms));
			return;
		} else if (e.key === "-" || e.key === "_") {
			e.preventDefault(), this._requestRange(k(this._base, 2, this._cursor?.ms));
			return;
		} else if (e.key === "[" || e.key === "PageUp") {
			e.preventDefault(), this._requestRange(zn(this._base, -.25));
			return;
		} else if (e.key === "]" || e.key === "PageDown") {
			e.preventDefault(), this._requestRange(zn(this._base, .25));
			return;
		} else if ((e.key === "z" || e.key === "Z") && this._cursor) {
			let t = this._readout(this._cursor.ms).span;
			t && (e.preventDefault(), this._zoomTo(t));
			return;
		} else if (e.key === "Home") i = this.range.from;
		else if (e.key === "End") i = this.range.to;
		else if (e.key === "Escape") {
			this._cursor = null;
			return;
		} else if (e.key === "Enter" && this._cursor) {
			e.preventDefault(), this._emitAnnotate(Math.round(this._cursor.ms), null);
			return;
		}
		i !== null && (e.preventDefault(), this._cursor = {
			ms: Math.max(this.range.from, Math.min(this.range.to, i)),
			via: "key"
		});
	}
	_zoomTo(e) {
		this._requestRange(La(e.start, e.end));
	}
	_hitBox(e) {
		let { x: t, w: n } = this._band(e.start_ms, e.end_ms), r = Math.max(wo, n);
		return {
			x: t - (r - n) / 2,
			w: r
		};
	}
	_annotationAt(e, t) {
		let n, r = Infinity, i = t ? 12 : 6;
		for (let t of this.annotations) {
			if (t.end === null) {
				let a = Math.abs(A(t.start, this.range, this._pw) - e);
				a <= i && a < r && (n = t, r = a);
				continue;
			}
			let { x: a, w: o } = this._band(t.start, t.end);
			e >= a && e <= a + o && o < r && (n = t, r = o);
		}
		return n;
	}
	_changeAt(e) {
		let t, n = Infinity;
		for (let r of this._layout?.calm.shown ?? []) {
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
		let n = this._pw, r = A(e, this.range, n), i = t === null ? r : A(t, this.range, n);
		return {
			x: r,
			w: Math.max(vo, i - r)
		};
	}
	_describe(e, t, n, r) {
		let i = Ar(t, n, this.time, this._days), a = n !== null && n > t ? L(n - t) : null;
		return (e ? [
			e,
			i,
			a,
			r
		] : [
			r ?? "Change",
			i,
			a
		]).filter((e) => e).join(" · ");
	}
	_readout(e) {
		let t = A(e, this.range, this._pw), n = this._layout, r = null, i = null, a = [], o = this._changeAt(t), s = this.annotations.filter((t) => e >= t.start && e <= (t.end ?? t.start) + 1).sort((e, t) => (e.end ?? e.start) - e.start - ((t.end ?? t.start) - t.start));
		if (o) {
			let e = n.changes.find((e) => e.c === o);
			r = this._describe(e?.guess ?? null, o.start_ms, o.end_ms, q(o, this.unit, this.time?.language)), i = {
				start: o.start_ms,
				end: o.end_ms
			}, a = (o.group?.parts ?? []).map((e) => e.entity_id).filter((e) => e !== this.entityId && !this.names?.[e]);
		} else if (s[0]) {
			let e = s[0];
			r = this._describe(e.label, e.start, e.end, this._powerReadout(e) ?? (this._annotationAmount(e) === null ? null : `${this._annotationAmount(e)}${this._pricedFrom(e)}`)), i = {
				start: e.start,
				end: e.end
			}, a = e.entity_ids.filter((e) => e !== this.entityId && !this.names?.[e]);
		} else {
			let t = n.calm.background?.stretches.find((t) => e >= t.start && e <= t.end);
			t && (i = {
				start: t.start,
				end: t.end
			}), t && (r = `${t.count} small ${t.count === 1 ? "change" : "changes"} · ${Ar(t.start, t.end, this.time, this._days)}`);
		}
		let c = zr(this.points, e), l = "", u = n.buckets?.find((t) => e >= t.start && e < t.end);
		if (u) l = `${H(u.amount, this.unit, this.time?.language)} used ${I(u.start, u.end - u.start > 72e5 ? null : u.end, this.time)}`;
		else if (c !== void 0 && (l = Or(c, this.unit, this.time.language), this.cumulative && n.values)) {
			let e = Math.max(0, c - n.values.base), t = this._days ? `${kr(this.range.from, this.time)} ${F(this.range.from, this.time)}` : F(this.range.from, this.time);
			l += ` (+${H(e, this.unit, this.time?.language)} since ${t})`;
		}
		return {
			what: r,
			when: [Er(e, this.time), l].filter((e) => e).join(" · "),
			span: i,
			missing: a
		};
	}
	_backgroundText() {
		let e = this._layout?.calm.background;
		if (!e) return "";
		let t = q({
			kind: "usage",
			amount: e.typical,
			start_ms: 0,
			end_ms: null
		}, this.unit, this.time?.language), n = e.count;
		return `${n} small ${n === 1 ? "use" : "uses"}${t ? ` (about ${t} each)` : ""} ${n === 1 ? "isn't" : "aren't"} labeled — shaded grey`;
	}
	_general(e, t) {
		return this.general.map((n) => {
			let r = j(n);
			if (n.end === null) {
				let i = Vn(A(n.start, this.range, this._pw), this._pw, 1);
				return S`<line class="general" data-general=${n.id} x1=${i} x2=${i} y1=${e} y2=${e + t}
          stroke=${r} stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 2"><title>${n.label}</title></line>`;
			}
			let { x: i, w: a } = this._band(n.start, n.end);
			return S`<rect class="general" data-general=${n.id} x=${i} y=${e} width=${a} height=${t}
        fill=${r} fill-opacity="0.08"><title>${n.label}</title></rect>`;
		});
	}
	_renderAxes(e) {
		let t = this._pw, n = this._strip + this.plotHeight, { axis: r, values: i } = e, a = r.now ? Math.min(t - .75, r.now.x) : 0;
		return S`
      ${r.days.map((e) => {
			let r = Math.round(A(e, this.range, t)) + .5;
			return S`<line class="day" x1=${r} x2=${r} y1=${this._strip} y2=${n}></line>`;
		})}
      ${(i?.ticks ?? []).map((e) => {
			let n = Math.round(e.y) + .5;
			return S`<line class="grid" x1="0" x2=${t} y1=${n} y2=${n}></line>`;
		})}
      <line class="grid" x1="0" x2=${t} y1=${n - .5} y2=${n - .5}></line>
      ${r.ticks.map((e) => S`
          <line class="tick" x1=${e.x} x2=${e.x} y1=${n} y2=${n + (e.day ? 5 : 3)}></line>
          ${e.label ? S`<text class="axis ${e.day ? "day-label" : ""}" x=${e.x} y=${this._h - 3}
                  text-anchor=${e.anchor}>${e.label}</text>` : w}`)}
      ${r.now ? S`
            ${r.now.x < t - 1 ? S`<rect class="future" x=${r.now.x} y=${this._strip} width=${t - r.now.x} height=${this.plotHeight}></rect>` : w}
            <line class="now" x1=${a} x2=${a} y1=${this._strip} y2=${n + 4}></line>

            <text class="axis now-label" x=${r.now.x} y=${this._h - 3}
              text-anchor=${r.now.anchor}>${r.now.label}</text>` : w}`;
	}
	_renderBars(e, t) {
		let n = this._pw, r = t.y(0);
		return e.filter((e) => e.amount > 0).map((e) => {
			let i = Math.max(0, A(e.start, this.range, n)), a = Math.min(n, A(e.end, this.range, n)), o = t.y(e.amount);
			return S`<rect class="bar" x=${i + .5} y=${o}
          width=${Math.max(1, a - i - 1)} height=${Math.max(1, r - o)}></rect>`;
		});
	}
	_ghostBars(e, t) {
		let n = this._pw, r = "";
		for (let i of e) {
			let e = Math.max(0, A(i.start, this.range, n)), a = Math.min(n, A(i.end, this.range, n));
			if (a <= e) continue;
			let o = Math.round(t.y(i.amount) * 10) / 10;
			r += r ? `H${e}V${o}H${a}` : `M${e} ${o}H${a}`;
		}
		return r;
	}
	_renderValues(e) {
		if (!e) return w;
		let t = this._layout?.buckets ? this._layout.buckets[0] && this._layout.buckets[0].end - this._layout.buckets[0].start > 72e5 ? "/day" : "/h" : "";
		return S`
      ${this.unit ? S`<text class="unit" x="2" y=${this._strip - 6} text-anchor="start">${this.unit}${t}</text>` : w}
      ${e.ticks.map((e) => S`<text class="value" x=${38} y=${e.y + 3.5} text-anchor="end">${e.label}</text>`)}`;
	}
	_renderChanges(e) {
		let t = e.values?.y ?? null;
		return e.changes.map(({ c: e, label: n, full: r, guess: i }, a) => {
			let { x: o, w: s } = this._band(e.start_ms, e.end_ms), c = this._hitBox(e), l = e.group, u = this._strip + 1, d = this.plotHeight - 2;
			if (e.kind === "on_off" && t && e.base !== void 0 && e.step !== void 0) {
				let n = t(e.base), r = t(e.base + e.step);
				u = Math.min(n, r), d = Math.max(4, Math.abs(n - r));
			}
			let f = e.kind === "on_off", p = l ? `group g${l.index}` : i ? "yours" : "", m = this._describe(i, e.start_ms, e.end_ms, q(e, this.unit, this.time?.language));
			return S`<g data-change=${e.start_ms} data-i=${a} data-group=${l ? l.index : ""}
        tabindex="0" role="button" aria-label=${`What was this? ${m}`}
        @click=${(t) => ko(t) && this._annotateChange(e, t)}
        @keydown=${(t) => jo(t, () => this._annotateChange(e, t))}>
        <rect class="change ${f ? "" : "outline"} ${p}" x=${o} y=${u} width=${Math.max(6, s)} height=${d}></rect>
        <rect class="hit" x=${c.x} y=${f ? u : this._strip} width=${c.w} height=${f ? d : 16}>
          <title>${r || m}</title>
        </rect>
        ${n?.text ? S`<text class="change-label" x=${n.x} y=${ho + go * n.row}>${n.text}</text>` : n ? S`<path class="marker" d="M${o + s / 2 - 3} ${this._strip - 5}h6l-3 4z"></path>` : w}
      </g>`;
		});
	}
	_renderBackground(e) {
		let t = e.calm.background;
		if (!t) return w;
		let n = this._strip + this.plotHeight - 5, r = this._pw;
		return S`<g class="background-strip">
      ${t.stretches.map((e) => {
			let { x: t, w: r } = this._band(e.start, e.end);
			return S`<rect class="background-wash" x=${t} y=${this._strip} width=${r} height=${this.plotHeight}></rect>
          <rect class="background" x=${t} y=${n} width=${r} height="4" rx="2">
            <title>${e.count} small ${e.count === 1 ? "change" : "changes"}</title>
          </rect>`;
		})}
      ${t.items.length <= r / 6 ? t.items.map((e) => {
			let t = A(e.start_ms, this.range, r);
			return S`<line class="background-tick" x1=${t} x2=${t} y1=${n - 2} y2=${n + 6}></line>`;
		}) : w}
    </g>`;
	}
	_outdoorAxis() {
		if (!this.outdoor?.length) return null;
		let e = Tr(this.outdoor, this.range, this._strip, this.plotHeight, { language: this.time.language });
		if (!e) return null;
		let t = nr(this.outdoor, this.range, this._pw, this._h, 0, e.y);
		if (!t) return null;
		let n = Math.max(1, Math.ceil(e.ticks.length / 4));
		return {
			path: t,
			ticks: e.ticks.filter((e, t) => t % n === 0).map((e) => ({
				y: e.y,
				label: `${e.label}°`
			}))
		};
	}
	_renderOutdoorAxis(e) {
		if (!e) return w;
		let t = this._width - 2;
		return S`<g class="outdoor-axis" aria-hidden="true">
      ${e.ticks.map((e) => S`<text class="outdoor-value" x=${t} y=${e.y + 3.5} text-anchor="end">${e.label}</text>`)}
    </g>`;
	}
	_outdoorAt(e) {
		if (!this.outdoor?.length) return w;
		let t = zr(this.outdoor, e);
		return t === void 0 ? w : x`<div class="muted outdoor-readout">
      Outdoor
      ${t.toLocaleString(this.time.language, { maximumFractionDigits: 0 })}
      ${this.outdoorUnit}
    </div>`;
	}
	_renderReadout() {
		let e = this._cursor;
		if (!e || !this._layout) return {
			line: w,
			box: w
		};
		let t = this._pw, n = A(e.ms, this.range, t), r = this._layout.buckets ? this._layout.buckets.find((t) => e.ms >= t.start && e.ms < t.end)?.amount : zr(this.points, e.ms), i = r !== void 0 && this._layout.values ? this._layout.values.y(r) : null, { what: a, when: o, span: s, missing: c } = this._readout(e.ms), l = s && e.via !== "hover", u = `top: ${this._strip}px; ${n > t / 2 ? `right: ${Math.max(0, this._width - (44 + n) + 8)}px` : `left: ${44 + n + 8}px`}`, d = e.via === "key";
		return {
			line: S`<line class="cursor" x1=${n} x2=${n} y1=${this._strip} y2=${this._strip + this.plotHeight}></line>
        ${i === null ? w : S`<circle class="cursor-dot" cx=${n} cy=${i} r="3"></circle>`}`,
			box: x`<div
        class="readout"
        style=${u}
        role=${d ? "status" : w}
        aria-live=${d ? "polite" : w}
      >
        ${a ? x`<div class="what">${a}</div>` : w}
        <div class="muted">${o}</div>
        ${this._outdoorAt(e.ms)}
        ${l ? x`<button
              class="zoom-to"
              title="Zoom to this (Z)"
              @click=${() => {
				this._cursor = null, this._zoomTo(s);
			}}
            >
              Zoom to this
            </button>` : w}
        ${l ? c.map((e) => x`<button
                  class="zoom-to show-entity"
                  @click=${() => this.dispatchEvent(new CustomEvent("show-entity", {
				detail: { entityId: e },
				bubbles: !0,
				composed: !0
			}))}
                >
                  + Chart ${e}
                </button>`) : w}
      </div>`
		};
	}
	updated() {
		let e = this.renderRoot.querySelector(".readout");
		e && Ao(e, this._width), this.style.setProperty("--meter-color", this.color);
		for (let e of this.renderRoot.querySelectorAll(".drag-tip")) e.style.left = `${Number(e.dataset.x) - e.offsetWidth / 2}px`, Ao(e, this._width);
		let t = this.renderRoot.querySelector(".edge-tip");
		if (t) {
			let e = Number(t.dataset.x);
			t.style.left = `${e - t.offsetWidth / 2}px`, t.style.right = "", Ao(t, this._width);
		}
	}
	_renderSummary(e) {
		let { background: t, hidden: n, shown: r } = e.calm;
		if (!t && !n && !this._all) return w;
		let i = r.length, a = [n ? `The ${i} biggest unlabeled uses are outlined` : i ? `${i} unlabeled ${i === 1 ? "use is" : "uses are"} outlined` : "", t ? this._backgroundText() : ""].filter((e) => e).join("; ");
		return x`<div class="summary">
      <span class="background-text"
        >${a ? `${a[0].toUpperCase()}${a.slice(1)}.` : ""}</span
      >
      ${n ? x`<button class="more" @click=${() => this._all = !0}>
            Mark ${n} more
          </button>` : this._all ? x`<button class="more" @click=${() => this._all = !1}>
              Mark fewer
            </button>` : w}
    </div>`;
	}
	render() {
		if (this.lane) return this._renderLane(this._width, Co);
		let e = this._width, t = this._pw, n = this._layout ?? this._makeLayout(), r = n.values && !n.buckets ? nr(this.points, this.range, t, this._h, 0, n.values.y) : "", i = n.values && n.ghostBuckets ? this._ghostBars(n.ghostBuckets, n.values) : n.values && !n.buckets && this.ghost.length ? nr(this.ghost, this.range, t, this._h, 0, n.values.y) : "", a = this._outdoorAxis(), o = this._drag, s = this._renderReadout(), c = this.names?.[this.entityId] ?? this.entityId, l = this._strip, u = i && this.ghostName;
		return x`${u || a ? x`<div class="legend" aria-label="Legend">
            ${u ? x`<span><i></i>This period</span>
                  <span><i class="past"></i>${this.ghostName}</span>` : w}
            ${a ? x`<span class="outdoor-legend"
                  ><i class="outdoor"></i>Outdoor temperature
                  (${this.outdoorUnit || "°"}, right axis)</span
                >` : w}
          </div>` : w}<svg
        viewBox="0 0 ${e} ${this._h}"
        style="height: ${this._h}px; --meter-color: ${this.color}"
        preserveAspectRatio="none"
        role="group"
        tabindex="0"
        aria-label=${`${c} history. Drag across it to annotate a span, or tap for a moment. Drag the time axis to pan. Arrow keys read the value at a time; Enter notes a moment there; + and − zoom, [ and ] pan, Z zooms to what the readout is on.`}
        @pointerdown=${this._down}
        @pointermove=${this._move}
        @pointerup=${this._up}
        @pointerleave=${this._leave}
        @pointercancel=${(e) => this._cancel(e)}
        @wheel=${this._wheel}
        @contextmenu=${(e) => e.preventDefault()}
        @keydown=${this._key}
        @blur=${() => {
			this._cursor?.via === "key" && (this._cursor = null);
		}}
      >
        ${this._renderValues(n.values)} ${this._renderOutdoorAxis(a)}
        <g transform="translate(${44} 0)">
          ${this._general(l, this.plotHeight)} ${this._renderAxes(n)}
          ${n.clusters.map((e) => this._cluster(e, l, this.plotHeight))}
          ${this.annotations.map((e) => n.clusters.some((t) => t.items.includes(e)) ? w : e.end === null ? this._moment(e, l, this.plotHeight) : this._bandShape(e, l))}
          ${this._renderBackground(n)} ${this._renderChanges(n)}
          ${n.bands.map(({ a: e, label: t }) => this._bandLabel(e, t))}
          ${n.more.length ? S`<text class="band-label more-labels" x=${t + 28 - 2} y=${ho} text-anchor="end"
                >+${n.more.length}<title>${`Not written here (zoom in to see them): ${n.more.join(", ")}`}</title></text>` : w}
          ${n.buckets && n.values ? this._renderBars(n.buckets, n.values) : r ? S`<path class="line" d=${r}></path>` : S`<text class="empty" x="8" y=${l + this.plotHeight / 2}>No numeric history in this period</text>`}
          ${i ? S`<path class="ghost" d=${i}></path>` : w}
          ${a ? S`<path class="outdoor" d=${a.path}></path>` : w}
          ${n.dots.map(([e, r]) => S`<circle class="dot" cx=${A(e, this.range, t)} cy=${n.values?.y(r) ?? 0} r="2.5"></circle>`)}
          ${s.line}
          ${o ? S`<rect class="selection" x=${Math.min(o.x0, o.x1)} y=${l}
              width=${Math.max(1, Math.abs(o.x1 - o.x0))} height=${this.plotHeight}></rect>` : w}
          ${this._renderSelection(l, this.plotHeight)}
          <rect
            class="axis-hit"
            x="0"
            y=${l + this.plotHeight}
            width=${t}
            height=${So}
          >
            <title>Drag to pan; Shift+drag to zoom to a span</title>
          </rect>
          ${this._brush ? S`<rect class="brush" x=${Math.min(this._brush.x0, this._brush.x1)} y=${l}
              width=${Math.max(1, Math.abs(this._brush.x1 - this._brush.x0))} height=${this.plotHeight + So}></rect>` : w}
        </g>
      </svg>
      ${s.box} ${this._renderEdgeTip()} ${this._renderDragTip()}
      ${this._renderSummary(n)}`;
	}
	_bandShape(e, t) {
		let { x: n, w: r } = this._band(e.start, e.end), i = j(e), a = i, o = this.time, s = this.plotHeight;
		return S`<g>
      <rect class="band ${this.flash === e.id ? "flash" : ""}" data-annotation=${e.id} x=${n} y=${t} width=${r} height=${s}
        fill=${i} fill-opacity="0.2" stroke=${a} stroke-opacity="0" stroke-width="0"
        tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${Rr(e.start, e.end, o.language, o.timeZone)}`}
        @click=${(t) => ko(t) && this._edit(e, t)}
        @keydown=${(t) => jo(t, () => this._edit(e, t))}
        ><title>${this._describe(e.label, e.start, e.end, this._annotationAmount(e))}</title></rect>
      <line class="band-edge" x1=${n + 1} x2=${n + 1} y1=${t} y2=${t + s} stroke=${a} stroke-width="2"></line>
      ${r > 6 ? S`<line class="band-edge" x1=${n + r - .5} x2=${n + r - .5} y1=${t} y2=${t + s} stroke=${a} stroke-width="1"></line>` : w}
    </g>`;
	}
	_bandLabel(e, t) {
		let n = j(e), { x: r } = this._band(e.start, e.end), i = e.id.startsWith("cluster:") ? void 0 : e.id;
		if (t.text) {
			let e = ho + go * t.row;
			return S`<g>
        <line class="leader" x1=${r + 1} x2=${r + 1} y1=${e + 3} y2=${this._strip} stroke=${n}></line>
        <text class="band-label" data-annotation=${i ?? w} x=${t.x} y=${e}>${t.text}</text>
      </g>`;
		}
		if (e.end === null) return w;
		let a = Math.min(this._pw + 28 - 7, Math.max(7, r + 1)), o = this._strip + 8;
		return S`<g class="badge" data-annotation=${i ?? w}>
      <circle cx=${a} cy=${o} r="7" fill=${n}></circle>
      <text class="badge-letter" x=${a} y=${o + 3.5} text-anchor="middle">${(e.label.trim()[0] ?? "•").toUpperCase()}</text>
      <title>${e.label}</title>
    </g>`;
	}
	_renderDragTip() {
		let e = this._drag;
		if (!e || !this.cumulative || Math.abs(e.x1 - e.x0) < 6) return w;
		let t = this._dragSpan(e.x0, e.x1), n = Br(this.points, t.start, t.end);
		if (n === null) return w;
		let r = this.unitPrice, i = r && n > 0 ? ` · ≈${W(n * r.price, r.currency, this.time.language)}` : "", a = 44 + (e.x0 + e.x1) / 2;
		return x`<div class="drag-tip" data-x=${Math.round(a)} role="status">
      ${H(n, this.unit, this.time?.language)}${i} ·
      ${I(t.start, t.end, this.time)}
    </div>`;
	}
	_dragSpan(e, t) {
		let { start: n, end: r } = Un(e, t, this.range, this._pw, 0), i = r ?? n;
		return this._layout?.buckets ? sr(n, i, this.points) : {
			start: n,
			end: i
		};
	}
	_moment(e, t, n) {
		let r = Vn(A(e.start, this.range, this._pw), this._pw + 28, 6), i = j(e), a = this.time;
		return S`<g class="moment ${this.flash === e.id ? "flash" : ""}" data-annotation=${e.id} tabindex="0" role="button"
      aria-label=${`Edit ${e.label}, a moment at ${Rr(e.start, null, a.language, a.timeZone)}`}
      @click=${(t) => ko(t) && this._edit(e, t)}
      @keydown=${(t) => jo(t, () => this._edit(e, t))}>
      <rect class="moment-hit" x=${r - Do / 2} y=${t} width=${Do} height=${n}></rect>
      <line x1=${r} x2=${r} y1=${t} y2=${t + n} stroke=${i} stroke-width="2" stroke-dasharray="5 3"></line>
      <path d="M${r} ${t - 6}l5 5-5 5-5-5z" fill=${i}></path>
      <title>${this._describe(e.label, e.start, null, null)}</title>
    </g>`;
	}
	_cluster(e, t, n) {
		let r = j(e.items[0]), i = String(e.items.length), a = () => this._requestRange(La(e.start, e.end > e.start ? e.end : null, .5, 9e5));
		return S`<g class="moment cluster" data-cluster=${e.items.length} tabindex="0" role="button"
      aria-label=${`${i} moments: ${e.items.map((e) => e.label).join(", ")}. Zoom in to tell them apart`}
      @click=${(e) => {
			e.stopPropagation(), a();
		}}
      @pointerdown=${(e) => e.stopPropagation()}
      @keydown=${(e) => jo(e, a)}>
      <rect class="moment-hit" x=${e.x - Do / 2} y=${t} width=${Do} height=${n}></rect>
      <line x1=${e.x} x2=${e.x} y1=${t} y2=${t + n} stroke=${r} stroke-width="2" stroke-dasharray="5 3"></line>
      <circle cx=${Vn(e.x, this._pw, 9)} cy=${t + 2} r="8" fill=${r}></circle>
      <text class="cluster-count" x=${Vn(e.x, this._pw, 9)} y=${t + 6} text-anchor="middle">${i}</text>
      <title>${e.items.map((e) => this._describe(e.label, e.start, null, null)).join("\n")}</title>
    </g>`;
	}
	_renderSelection(e, t) {
		let n = this.highlight;
		if (!n) return w;
		let r = this._grip?.now ?? n, i = this._pw, a = A(r.start, this.range, i), o = (e) => this._days ? `${kr(e, this.time)} ${F(e, this.time)}` : F(e, this.time), s = (n, r, i, a, s = [r - Do / 2, r + Do / 2]) => S`<g class="grip" data-grip=${n} tabindex="0" role="slider"
        aria-label=${i} aria-valuetext=${o(a)} aria-valuenow=${Math.round(a / 1e3)}
        @keydown=${(e) => this._gripKey(e, n)}>
        <rect class="grip-hit" x=${s[0]} y=${e} width=${s[1] - s[0]} height=${t}></rect>
        <line class="grip-line" x1=${r} x2=${r} y1=${e} y2=${e + t}></line>
        <rect class="grip-knob" x=${r - 4} y=${e + t / 2 - 12} width="8" height="24" rx="4"></rect>
      </g>`;
		if (r.end === null) return S`<g class="selection-moment">
        ${s("at", a, "Moment: arrow keys move it; Shift+drag pulls it into a range", r.start)}
        <path class="grip-head" d="M${a} ${e - 6}l5 5-5 5-5-5z"></path>
      </g>`;
		let c = A(r.end, this.range, i), l = so(a, c, Do), u = this._grip ? null : n.part, d = u ? A(u.start, this.range, i) : 0, f = u && u.end !== null ? A(u.end, this.range, i) : d;
		return S`
      <rect class="selection" data-grip="body" x=${a} y=${e} width=${Math.max(2, c - a)} height=${t}>
        <title>Drag to move the selection; drag an edge to change it</title>
      </rect>
      ${u && f > d ? S`<rect class="part" x=${d} y=${e + t - 4} width=${f - d} height="4"><title>This meter's own change</title></rect>` : w}
      ${s("start", a, "Start of the selection", r.start, l.start)}
      ${s("end", c, "End of the selection", r.end, l.end)}`;
	}
	_renderEdgeTip() {
		let e = this._grip, t = x`<div class="sr" aria-live="polite">
      ${e ? "" : this._said}
    </div>`;
		if (!e) return t;
		let n = 44 + A(e.grip === "end" ? e.now.end ?? e.now.start : e.now.start, this.range, this._pw);
		return x`${t}
      <div class="edge-tip" data-x=${Math.round(n)}>${this._said}</div>`;
	}
	_renderLane(e, t) {
		let n = this._drag, r = this._pw, i = ao(this.annotations, this.range, r), a = Mo(i.others.map((e) => {
			let { x: t, w: n } = this._band(e.start, e.end);
			return {
				a: e,
				x: t,
				w: n,
				text: e.label
			};
		}), r), o = this.time;
		return x`<svg
        viewBox="0 0 ${e} ${t}"
        preserveAspectRatio="none"
        role="img"
        aria-label="General annotations, on no entity. Drag to add one for a span; tap for a moment."
        @pointerdown=${this._down}
        @pointermove=${this._move}
        @pointerup=${this._up}
        @pointercancel=${(e) => this._cancel(e)}
      >
        <g transform="translate(${44} 0)">
          ${i.clusters.map((e) => this._cluster(e, 6, t - 6))}
          ${i.others.map((e) => {
			let { x: n, w: r } = this._band(e.start, e.end), i = a.get(e);
			return e.end === null ? S`<g>${this._moment(e, 6, t - 6)}
              ${i ? S`<text class="band-label" x=${n + 7} y=${t / 2 + 4}>${i}</text>` : w}</g>` : S`<g>
            <rect class="band ${this.flash === e.id ? "flash" : ""}" data-annotation=${e.id} x=${n} y="4" width=${r} height=${t - 8} rx="3"
              fill=${j(e)} fill-opacity="0.35" stroke=${j(e)} stroke-opacity="0.8"
              tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${Rr(e.start, e.end, o.language, o.timeZone)}`}
              @click=${(t) => ko(t) && this._edit(e, t)}
              @keydown=${(t) => jo(t, () => this._edit(e, t))}
              ><title>${e.label}</title></rect>
            ${i ? S`<text class="band-label" x=${n + 4} y=${t / 2 + 4}>${i}</text>` : w}
          </g>`;
		})}
          ${n ? S`<rect class="selection" x=${Math.min(n.x0, n.x1)} y="0"
              width=${Math.max(1, Math.abs(n.x1 - n.x0))} height=${t}></rect>` : w}
          ${this._renderSelection(0, t)}
        </g>
      </svg>
      ${this._renderEdgeTip()}`;
	}
};
function ko(e) {
	return !e.detail;
}
function Ao(e, t) {
	let n = e.offsetWidth;
	if (!n || !t) return;
	let r = e.style.left ? parseFloat(e.style.left) : t - parseFloat(e.style.right || "0") - n, i = Math.max(0, Math.min(t - n, r));
	(i !== r || e.style.right) && (e.style.left = `${i}px`, e.style.right = "auto");
}
function jo(e, t) {
	(e.key === "Enter" || e.key === " ") && (e.preventDefault(), t());
}
function Mo(e, t, n = 6.2) {
	let r = [...e].sort((e, t) => e.x - t.x), i = /* @__PURE__ */ new Map(), a = -Infinity;
	return r.forEach((e, o) => {
		let s = e.x + (e.w > 0 ? 4 : 7), c = r[o + 1]?.x ?? t, l = e.w > 0 ? e.w - 6 : Math.min(c, t) - s - 4, u = Math.floor(l / n), d = u >= e.text.length ? e.text : u >= 4 ? xa(e.text, u) : null;
		s >= a && d && (i.set(e.a, d), a = s + d.length * n + 6);
	}), i;
}
customElements.get("annotation-chart") || customElements.define("annotation-chart", Oo);
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/directives/live.js
var No = fi(class extends pi {
	constructor(e) {
		if (super(e), e.type !== di.PROPERTY && e.type !== di.ATTRIBUTE && e.type !== di.BOOLEAN_ATTRIBUTE) throw Error("The `live` directive is not allowed on child or event bindings");
		if (!gi(e)) throw Error("`live` bindings can only contain a single expression");
	}
	render(e) {
		return e;
	}
	update(e, [t]) {
		if (t === C || t === w) return t;
		let n = e.element, r = e.name;
		if (e.type === di.PROPERTY) {
			if (t === n[r]) return C;
		} else if (e.type === di.BOOLEAN_ATTRIBUTE) {
			if (!!t === n.hasAttribute(r)) return C;
		} else if (e.type === di.ATTRIBUTE && n.getAttribute(r) === t + "") return C;
		return xi(e), t;
	}
}), X = "annotations-entity-context", Po = {
	favourites: [],
	activity: [],
	consumers: [],
	energy: /* @__PURE__ */ new Set(),
	producers: /* @__PURE__ */ new Set()
}, Fo = null, Io = null, Z = Po;
function Lo() {
	return Z;
}
function Ro() {
	window.dispatchEvent(new CustomEvent(X, { detail: Z }));
}
function Q(e, t = !1) {
	return Fo && !t && Io === e.connection || (Io = e.connection, Fo = (async () => {
		let [t, n] = await Promise.all([Dn(e).catch(() => ({
			entities: [],
			favourites: []
		})), jn(e)]);
		return Z = {
			favourites: t.favourites,
			activity: t.entities,
			consumers: xt(n),
			energy: bt(n),
			producers: St(n)
		}, Ro(), Z;
	})()), Fo;
}
async function zo(e, t, n) {
	let r = Z.favourites;
	Z = {
		...Z,
		favourites: n ? [...r.filter((e) => e !== t), t] : r.filter((e) => e !== t)
	}, Ro();
	try {
		let r = await On(e, t, n);
		Z = {
			...Z,
			favourites: r
		};
	} catch (e) {
		throw Z = {
			...Z,
			favourites: r
		}, e;
	} finally {
		Ro();
	}
	return Z.favourites;
}
function Bo(e = Z, t = 20) {
	return nt(At(), e.activity, t);
}
function Vo(e = Z, t = []) {
	let n = [...e.activity.map((e) => e.entity_id), ...t.filter((t) => !e.activity.some((e) => e.entity_id === t))];
	return {
		favourites: e.favourites,
		consumers: e.consumers,
		producers: e.producers,
		annotated: n,
		recent: Bo(e, 30).map((e) => e.id)
	};
}
function Ho(e) {
	return !!e?.user?.is_admin;
}
// src/components/star-button.ts
var Uo = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			entityId: { attribute: "entity-id" },
			_error: { state: !0 }
		};
	}
	constructor() {
		super(), this._onContext = () => this.requestUpdate(), this.entityId = "", this._error = "";
	}
	static {
		this.styles = o`
    :host {
      display: inline-flex;
    }
    button {
      font: inherit;
      font-size: 1.1em;
      line-height: 1;
      background: none;
      border: none;
      padding: 2px 4px;
      min-width: 28px;
      min-height: 28px;
      border-radius: 6px;
      cursor: pointer;
      color: var(--secondary-text-color);
    }
    button[aria-pressed="true"] {
      color: var(--accent-color, #ff9800);
    }
    @media (max-width: 600px) {
      button {
        min-width: 44px;
        min-height: 44px;
      }
    }
    button:hover:not(:disabled) {
      background: var(--secondary-background-color, #eee);
    }
    button:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
    }
    button:disabled {
      cursor: default;
      opacity: 0.6;
    }
  `;
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener(X, this._onContext), this.hass && Q(this.hass);
	}
	disconnectedCallback() {
		window.removeEventListener(X, this._onContext), super.disconnectedCallback();
	}
	get on() {
		return Lo().favourites.includes(this.entityId);
	}
	async toggle() {
		if (this.hass && this.entityId && Ho(this.hass)) try {
			await zo(this.hass, this.entityId, !this.on), this._error = "";
		} catch (e) {
			this._error = e?.message ?? String(e);
		}
	}
	render() {
		let e = this.on, t = this.hass ? z(this.hass, this.entityId) : "", n = Ho(this.hass), r = n ? this._error ? `Couldn't change: ${this._error}` : e ? `Remove ${t} from favourites` : `Add ${t} to favourites` : e ? `${t} is a favourite (only an administrator can change favourites)` : "Only an administrator can change favourites";
		return x`<button
      type="button"
      class="star"
      aria-pressed=${e ? "true" : "false"}
      aria-label=${e ? `Favourite: ${t}` : `Add ${t} to favourites`}
      title=${r}
      ?disabled=${!n}
      @click=${(e) => {
			e.stopPropagation(), this.toggle();
		}}
    >
      ${e ? "★" : "☆"}
    </button>`;
	}
};
customElements.get("annotations-star") || customElements.define("annotations-star", Uo);
// src/lib/compare.ts
function Wo(e, t) {
	switch (e) {
		case "previous": return t ? `Previous ${t}` : "The interval before";
		case "week": return "Same time last week";
		case "month": return "Same time last month";
		case "year": return "Same time last year";
		default: return "A custom start";
	}
}
function Go(e) {
	return {
		previous: "vs before",
		week: "vs last week",
		month: "vs last month",
		year: "vs last year",
		custom: "vs then"
	}[e];
}
var Ko = [
	"previous",
	"week",
	"month",
	"year",
	"custom"
];
function qo(e, t, n = !1) {
	if (/^[^1-9]*$/.test(e) || !t) return "about the same";
	let [r, i] = n ? ["higher", "lower"] : ["more", "less"];
	return `${e} ${t > 0 ? r : i}`;
}
function Jo(e) {
	let t = Math.abs(Math.round(e));
	return t === 0 ? "" : ` (${e > 0 ? "up" : "down"} ${t}%)`;
}
function Yo(e, t, n) {
	let r = Math.abs(e);
	if (t.kind === "power" || U(t.unit)) return Wr(r, t.unit.replace(/h$/, ""), n);
	let i = r.toLocaleString(n, { maximumFractionDigits: r >= 100 ? 0 : r >= 10 ? 1 : 2 });
	return t.unit ? `${i} ${t.unit}` : i;
}
function Xo(e, t, n = e.counted !== !1) {
	let r = e.change.amount, i = [];
	if (r) {
		let n = e.kind === "level", a = qo(Yo(r.abs, e, t), r.abs, n), o = r.pct === null || a === "about the same" ? "" : Jo(r.pct);
		i.push(`${n ? "avg " : ""}${a}${o}`);
	}
	let a = e.change.cost, o = e.now.currency ?? e.then.currency;
	if (a && o && e.kind !== "money" && n) {
		let n = e.now.approx || e.then.approx ? "≈" : "";
		i.push(n + qo(W(Math.abs(a.abs), o, t), a.abs)), i.length === 2 && i[0] === i[1] && i.pop();
	}
	return i.length && (e.now.hourly || e.then.hourly) && i.push("≈ hourly"), i.join(" · ");
}
function Zo(e, t) {
	return t.kind === "level" ? e.mean == null : e.amount == null;
}
function Qo(e) {
	return {
		previous: "No readings for the interval before",
		week: "No readings for last week",
		month: "No readings for last month",
		year: "No readings for last year",
		custom: "No readings then"
	}[e];
}
function $o(e, t) {
	let n = (n) => {
		if (e.kind === "level") return n.mean == null ? "no readings" : `${n.hourly ? "≈" : ""}avg ${Math.round(n.mean * 10) / 10} ${e.unit}`;
		if (n.amount == null) return "no readings";
		let r = (n.hourly ? "≈" : "") + Yo(n.amount, e, t);
		return n.cost != null && n.currency ? `${r} · ${W(n.cost, n.currency, t)}` : r;
	};
	return `${n(e.now)} vs ${n(e.then)}`;
}
function es(e, t) {
	let n = null;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n ?? (e.length ? e[0][1] : null);
}
function ts(e, t, n) {
	let r = e.map(([e, n]) => [e + t, n]);
	if (!n.cumulative) return r;
	let i = es(n.current, n.from), a = es(r, n.from);
	if (i === null || a === null) return [];
	let o = i - a;
	return r.map(([e, t]) => [e, t + o]);
}
function ns(e, t, n) {
	let r = e?.change;
	if (!e || !r) return "";
	let i = qo(W(Math.abs(r.abs), e.currency, n), r.abs);
	return `${i}${r.pct === null || i === "about the same" ? "" : Jo(r.pct)} · priced from: ${e.priced_by.map(t).join(", ")}`;
}
// src/components/annotation-editor.ts
var $ = "Add a label first.", rs = {
	favourite: "★ Favourite",
	meter: "Meter",
	annotated: "Annotated",
	recent: "Recent",
	other: ""
}, is = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			draft: { attribute: !1 },
			labels: { attribute: !1 },
			uses: { attribute: !1 },
			candidates: { attribute: !1 },
			_guessesOff: { state: !0 },
			_label: { state: !0 },
			_tags: { state: !0 },
			_note: { state: !0 },
			_start: { state: !0 },
			_end: { state: !0 },
			_entities: { state: !0 },
			_against: { state: !0 },
			_compareStart: { state: !0 },
			_compared: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_snapped: { state: !0 },
			_guesses: { state: !0 },
			_hints: { state: !0 },
			_biggest: { state: !0 },
			_oneOff: { state: !0 },
			_copied: { state: !0 },
			_costs: { state: !0 },
			_total: { state: !0 },
			_missing: { state: !0 },
			_beyond: { state: !0 }
		};
	}
	constructor() {
		super(), this._hintAnchor = null, this._guessFor = "", this._amount = null, this._costKey = "", this._peak = null, this._parts = void 0, this._loadedFor = null, this._sentState = "", this._comparedFor = "", this._compareAsk = 0, this._onContext = () => this.requestUpdate(), this._choiceOrder = [], this._noGuessSaid = null, this.labels = [], this.candidates = [], this._label = "", this._tags = "", this._note = "", this._start = 0, this._end = null, this._entities = [], this._against = "", this._compareStart = null, this._compared = null, this._busy = !1, this._error = "", this._snapped = "", this._guesses = [], this.uses = [], this._guessesOff = !1, this._hints = [], this._biggest = null, this._oneOff = !1, this._copied = "", this._costs = {}, this._total = null, this._missing = {}, this._beyond = {};
	}
	static {
		this.styles = [
			G,
			ei,
			o`
      :host {
        display: block;
        /* Laid out by its own width, not the window's: in a narrow card on
           a wide screen it stays in one column. */
        container-type: inline-size;
        box-sizing: border-box;
        max-width: 100%;
        overflow-wrap: anywhere;
        padding: 12px 16px;
        margin: 4px 16px 12px;
        /* A card on the card: the page's own background, so secondary
           text and field borders keep their contrast (on the grey
           secondary background they fell below 4.5:1). */
        background: var(--card-background-color, #fff);
        border: 1px solid var(--divider-color, #e0e0e0);
        border-left: 4px solid var(--primary-color, #03a9f4);
        border-radius: var(--ha-card-border-radius, 12px);
        box-shadow: var(--ha-card-box-shadow, 0 1px 3px rgba(0, 0, 0, 0.12));
      }
      .heading {
        margin-bottom: 8px;
      }
      .heading .kind {
        color: var(--primary-text-color);
        font-weight: 500;
      }
      .when-tools {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      input,
      textarea,
      select {
        border-color: var(--outline-color, var(--divider-color, #ccc));
      }
      .grid {
        display: grid;
        gap: 8px;
        grid-template-columns: 1fr;
      }
      input,
      textarea,
      select {
        box-sizing: border-box;
        min-width: 0;
        max-width: 100%;
      }
      .grid > label > input:not([type="checkbox"]),
      .grid > label > textarea {
        width: 100%;
      }
      @container (min-width: 640px) {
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
      .compare {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
      }
      .compare-row {
        font-variant-numeric: tabular-nums;
      }
      .entity-choice {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      label.check {
        display: inline-flex;
        gap: 4px;
        align-items: center;
      }
      /* A long entity name wraps; its checkbox keeps its size. */
      label.check input {
        flex: none;
      }
      .guess {
        border-style: solid;
        border-color: var(--primary-color, #03a9f4);
      }
      .together-hint {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 8px;
        align-items: baseline;
      }
      .together-hint button {
        padding: 0 6px;
      }
      .end-row,
      .moment-kind {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .end-row input {
        flex: 1;
      }
      .label-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .label-field .question {
        font-size: 1.1em;
        font-weight: 500;
        color: var(--primary-text-color);
      }
      .label-field input {
        font-size: 1.05em;
        padding: 8px 12px;
      }
      .label-field input[aria-invalid="true"] {
        border-color: var(--error-color, #db4437);
      }
      .field-error {
        font-size: 0.9em;
      }
      .guesses {
        display: flex;
        flex-direction: column;
        gap: 4px;
        position: relative;
        padding: 8px 40px 8px 12px;
        border-radius: 8px;
        border: 1px solid var(--divider-color, #ccc);
        border-left: 3px solid var(--primary-color, #03a9f4);
      }
      .guess-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 8px;
      }
      .guess-text {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 2px 8px;
      }
      .guess-actions {
        display: flex;
        gap: 4px;
      }
      .guess .pct,
      .guess-text .pct {
        color: var(--secondary-text-color);
        font-size: 0.9em;
      }
      .why {
        font-size: 0.9em;
      }
      .guess-menu {
        position: absolute;
        top: 4px;
        right: 4px;
      }
      .guess-menu summary {
        list-style: none;
        cursor: pointer;
        min-width: 32px;
        min-height: 32px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        font-size: 1.2em;
      }
      .guess-menu summary::-webkit-details-marker {
        display: none;
      }
      .guess-menu .menu {
        position: absolute;
        right: 0;
        z-index: 3;
        padding: 4px;
        border-radius: 8px;
        background: var(--card-background-color, #fff);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
        white-space: nowrap;
      }
      .chip[aria-pressed="true"],
      .guess[aria-pressed="true"] {
        border-style: solid;
        border-color: var(--primary-color, #03a9f4);
        background: color-mix(
          in srgb,
          var(--primary-color, #03a9f4) 15%,
          transparent
        );
      }
      .secondary {
        font-size: 0.92em;
      }
      @media (max-width: 600px) {
        .guess-menu summary {
          min-width: 44px;
          min-height: 44px;
        }
      }
    `
		];
	}
	willUpdate() {
		this.draft || (this._loadedFor = null), this.draft && this.draft !== this._loadedFor && (this._loadedFor = this.draft, this._label = this.draft.label, this._tags = this.draft.tags.join(", "), this._note = this.draft.note, this._start = this.draft.start, this._end = this.draft.end, this._entities = [...this.draft.entity_ids], this._choiceOrder = [], this._amount = this.draft.amount ?? null, this._peak = null, this._parts = this.draft.parts, this._error = "", this._snapped = "", this._biggest = null, this._oneOff = this.draft.one_off ?? !1, this._guesses = [], this._guessFor = "", this._sentState = "", this._hints = [], this._hintAnchor = null, this._copied = "", this._beyond = {}, this._loadHints(this.draft), !this.draft.id && this.draft.end !== null && this.draft.entity_ids.length && (this.draft.amount == null && !this.draft.parts || this.draft.entity_ids.length > 1) && this._remeasure());
	}
	updated() {
		this._loadGuesses(), this._loadCosts(), this._sendState();
		let e = `${this._start}|${this._end}|${this._entities.join()}`;
		this._against && e !== this._comparedFor && (this._comparedFor = e, this.compare(this._against, this._compareStart ?? void 0));
	}
	_sendState() {
		if (!this.draft) {
			this._sentState = "";
			return;
		}
		let e = this._parts ? Object.fromEntries(Object.entries(this._parts).filter(([e]) => this._entities.includes(e))) : void 0, t = JSON.stringify([
			this._start,
			this._end,
			this._entities,
			e
		]);
		t !== this._sentState && (this._sentState = t, this._emit("editor-change", {
			draft: this.draft,
			start: this._start,
			end: this._end,
			entity_ids: this._entities,
			parts: e
		}));
	}
	async _loadHints(e) {
		if (!this.hass || e.id || e.end === null || e.entity_ids.length !== 1 || e.parts) return;
		let [t] = e.entity_ids, n = this.candidates.filter((e) => e !== t);
		if (n.length) try {
			let r = await hn(this.hass, [t, ...n], e.start, e.end);
			if (this.draft !== e) return;
			this._hintAnchor = r[t] ?? null, this._hints = n.map((e) => ({
				id: e,
				part: r[e]
			})).filter(({ part: e }) => e?.together && !!e.amount && e.start_ms !== null && e.end_ms !== null);
		} catch {
			this._hints = [];
		}
	}
	addHinted(e) {
		let t = this._hints.find((t) => t.id === e);
		if (!t || this._entities.includes(e)) return;
		this._entities = [...this._entities, e];
		let n = [t.part, this._hintAnchor].filter((e) => e?.start_ms != null && e.end_ms != null);
		this._end !== null && n.length && (this._start = Math.min(this._start, ...n.map((e) => e.start_ms)), this._end = Math.max(this._end, ...n.map((e) => e.end_ms))), this._remeasure();
	}
	async _loadGuesses() {
		if (!this.hass || !this.draft || this.draft.id || !this._entities.length) return;
		let e = `${this._entities.join(",")}|${this._start}|${this._end}|${this._amount}`;
		if (e === this._guessFor) return;
		this._guessFor = e;
		let t = this.draft;
		if (t.suggestions?.length && this._start === t.start && this._end === t.end && [...this._entities].sort().join() === [...t.entity_ids].sort().join()) this._guesses = t.suggestions;
		else try {
			let t = this._entities.length > 1 && this._end !== null ? await gn(this.hass, this._entities, this._start, this._end) : [];
			t.length || (t = await dn(this.hass, this._entities[0], this._start, this._end, this._amount)), e === this._guessFor && (this._guesses = t);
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
			if (!this._label.trim()) this._error = $, this.renderRoot.querySelector("input[name=label]")?.focus();
			else {
				this._busy = !0;
				try {
					let e = await Gt(this.hass, {
						id: this.draft?.id,
						start: this._start,
						end: this._end,
						label: this._label,
						note: this._note,
						tags: Vr(this._tags),
						entity_ids: this._entities,
						amount: this._amount,
						one_off: this._oneOff,
						parts: this._parts
					}), t = this._undoSave(e), n = new CustomEvent("saved", {
						detail: {
							annotation: e,
							undo: t
						},
						bubbles: !0,
						composed: !0,
						cancelable: !0
					});
					this.dispatchEvent(n) && t && Di(this, `Saved “${e.label}”`, {
						text: "Undo",
						action: t
					});
				} catch (e) {
					this._error = e?.message ?? String(e);
				} finally {
					this._busy = !1;
				}
			}
		}
	}
	_undoSave(e) {
		let t = this.hass, n = this.draft;
		return !t || !n ? null : () => void (n.id ? Gt(t, n) : Kt(t, e.id)).catch(() => void 0).then(() => Q(t, !0)).catch(() => void 0).then(() => this._emit("undone", { id: e.id }));
	}
	async copyLink() {
		let e = this.draft?.id;
		if (!e) return;
		let t = eo(e, window.location.origin);
		try {
			await navigator.clipboard.writeText(t), this._copied = "Link copied";
		} catch {
			this._copied = t;
		}
	}
	async remove() {
		let e = this.draft?.id, t = this.hass, n = this.draft;
		if (t && e && n) {
			this._busy = !0;
			try {
				await Kt(t, e), this._emit("deleted", { id: e }), Di(this, `Deleted “${n.label}”`, {
					text: "Undo",
					action: () => void Gt(t, {
						...n,
						id: void 0
					}).catch(() => void 0).then(() => Q(t, !0)).catch(() => void 0)
				});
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
		this._biggest = null;
		try {
			let r = await Jt(this.hass, e, n, t), [i] = r;
			i && this._end !== null && os(i, this._end - this._start) ? (this._biggest = r.find((e) => e.biggest_inside && e.end_ms > e.start_ms) ?? null, this._snapped = "No single change covers this selection, so it is kept as it is.") : await this._snapTo(i, n, t);
		} catch (e) {
			this._snapped = e?.message ?? String(e);
		}
		await this.updateComplete, this.focusLabel();
	}
	async snapToBiggest() {
		let e = this._biggest;
		e && (this._biggest = null, await this._snapTo(e, this._start, this._end ?? this._start), await this.updateComplete, this.focusLabel());
	}
	async _snapTo(e, t, n) {
		if (!this.hass) return;
		let r = this._entities[0];
		if (this._entities.length > 1) {
			let r = e && e.end_ms > e.start_ms;
			await this._snapParts(r ? e.start_ms : t, r ? e.end_ms : n);
			return;
		}
		if (!e) {
			this._snapped = "No clear change in that span.";
			return;
		}
		let i = B(this.hass, r);
		this._start = e.start_ms, this._end = e.end_ms > e.start_ms ? e.end_ms : null;
		let a = e.amount ?? e.change;
		e.amount !== void 0 && (this._amount = e.amount), this._peak = null, this._snapped = e.kind === "on_off" && e.step !== void 0 ? `Snapped to one appliance's on and off: ${Kr(e.step, i, this.hass.locale?.language)} for ${L(e.end_ms - e.start_ms)}.` : a === void 0 ? `Snapped to the ${e.kind}.` : `Snapped to the ${e.kind}: ${H(a, i, this.hass.locale?.language)}.`, U(i) && this._end !== null && await this._remeasure();
	}
	async _snapParts(e, t) {
		if (!this.hass) return;
		let n = await hn(this.hass, this._entities, e, t), r = Object.values(n).filter((e) => e.amount && e.start_ms !== null && e.end_ms !== null);
		r.length ? (this._start = Math.min(...r.map((e) => e.start_ms)), this._end = Math.max(...r.map((e) => e.end_ms)), this._parts = void 0, await this._remeasure(), this._snapped = `Snapped to cover each meter's change: ${this._entities.map((e) => `${z(this.hass, e)} ${this._partAmount(e)}`).join(" · ")}.`) : this._snapped = "No clear change in that span.";
	}
	async _tick(e, t) {
		if (this._entities = t ? [...this._entities, e] : this._entities.filter((t) => t !== e), this.hass && this._end !== null && this._entities.length) {
			if (t) await this._remeasure();
			else {
				let { [e]: t, ...n } = this._beyond;
				this._beyond = n;
			}
		}
	}
	extendTo(e) {
		let t = this._beyond[e];
		t && this._end !== null && (this._start = Math.min(this._start, t.start_ms), this._end = Math.max(this._end, t.end_ms), this._snapped = "", this._remeasure());
	}
	setSpan(e, t, n) {
		(e !== this._start || t !== this._end || n) && (this._start = Math.round(e), this._end = t === null ? null : Math.round(t), n && (this._amount = null, this._peak = null, this._parts = void 0, this._beyond = {}, this._snapped = "", this._remeasure()));
	}
	async _remeasure() {
		let e = this.hass;
		if (!e || this._end === null || !this._entities.length) return;
		let t = [this._start, this._end], n = [...this._entities];
		try {
			let r = await hn(e, n, this._start, this._end);
			if (t[0] !== this._start || t[1] !== this._end) return;
			let i = ss(r, this._start, this._end);
			if (!Object.keys(i).length) return;
			n.length > 1 && (this._parts = {
				...this._parts,
				...i
			});
			let a = i[n[0]];
			a && (this._amount = a.amount, this._peak = a.peak ?? null), this._beyond = Object.fromEntries(n.filter((e) => n.length > 1 && r[e]?.beyond).map((e) => [e, r[e].beyond])), this.requestUpdate();
		} catch {}
	}
	_setMoment(e) {
		this._amount = null, this._peak = null, this._parts = void 0, this._beyond = {}, e ? this._end = null : (this._end = this._start + 6e5, this._remeasure());
	}
	_priceable() {
		if (this._end === null) return [];
		let e = [];
		for (let t of this._entities) {
			let n = this._parts?.[t]?.amount ?? (this._entities.length === 1 ? this._amount : null) ?? null;
			n == null || n <= 0 || e.push({
				entity_id: t,
				amount: n,
				start_ms: this._start,
				end_ms: this._end
			});
		}
		return e;
	}
	async _loadCosts() {
		if (!this.hass || !this.draft) return;
		let e = this._priceable(), t = e.length > 1 ? this._label.trim().toLowerCase() : "", n = JSON.stringify([e, t]);
		if (n !== this._costKey) {
			if (this._costKey = n, !e.length) this._costs = {}, this._missing = {}, this._total = null;
			else try {
				let r = await wn(this.hass, e, t);
				if (n !== this._costKey) return;
				this._total = r.total;
				let i = {}, a = {};
				e.forEach((e, t) => {
					let n = r.costs[t], o = r.reasons[t];
					n ? i[e.entity_id] = n : o && (a[e.entity_id] = o);
				}), this._costs = i, this._missing = a;
			} catch {
				this._costs = {}, this._missing = {}, this._total = null;
			}
		}
	}
	_costTotal() {
		let e = this.hass, t = this._entities.map((e) => this._costs[e]).filter((e) => !!e);
		if (t.length < 2 || !e) return "";
		let n = t.filter((e) => e.counted !== !1), r = this._total?.total ?? ls(t);
		if (r === null) return "";
		let i = W(r, t[0].currency, e.locale?.language), a = this._entities.filter((e) => this._costs[e] && this._costs[e].counted !== !1), o = t.length > n.length;
		return x`${n.length > 1 ? ` · total ${i}` : ""}${o ? x` ·
          <span class="priced-from"
            >${n.length > 1 ? "" : `${i} `}priced from:
            ${a.map((t) => z(e, t)).join(", ")}</span
          >` : ""}`;
	}
	_measured() {
		if (!this.hass || this._end === null || this._entities.length !== 1 || this._amount === null || this._amount === void 0) return "";
		let e = this._entities[0], t = {
			amount: this._amount,
			start_ms: this._start,
			end_ms: this._end,
			peak: this._peak
		}, n = this._partAmount(e, t);
		return n ? ` · ≈${n}${Xr(this._costs[e], this.hass.locale?.language)}` : "";
	}
	async compare(e, t) {
		this._against = e, e === "custom" && (this._compareStart = t ?? this._compareStart ?? this._start - 6048e5), this._comparedFor = `${this._start}|${this._end}|${this._entities.join()}`;
		let n = ++this._compareAsk;
		if (!e || !this.hass || this._end === null || !this._entities.length) this._compared = null;
		else try {
			let t = await Mn(this.hass, {
				entity_ids: this._entities,
				start_ms: this._start,
				end_ms: this._end,
				against: e,
				compare_start_ms: e === "custom" ? this._compareStart ?? void 0 : void 0,
				label: this._label.trim() || void 0
			});
			n === this._compareAsk && (this._compared = t);
		} catch {
			n === this._compareAsk && (this._compared = null);
		}
	}
	_renderCompare() {
		let e = this.hass;
		if (!e || this._end === null || !this._entities.length) return w;
		let t = this._compared, n = this._against;
		return x`<div class="wide compare">
      <select
        class="compare-with"
        aria-label="Compare this span with"
        @change=${(e) => void this.compare(e.target.value)}
      >
        <option value="" ?selected=${!n}>Compare with…</option>
        ${Ko.map((e) => x`<option value=${e} ?selected=${n === e}>
              ${Wo(e, "span")}${e === "custom" ? "…" : ""}
            </option>`)}
      </select>
      ${n === "custom" ? x`<input
            type="datetime-local"
            class="compare-start"
            aria-label="Compare with the span starting"
            .value=${Hr(this._compareStart ?? this._start)}
            @change=${(e) => {
			let t = Ur(e.target.value);
			t !== null && this.compare("custom", t);
		}}
          />` : w}
      ${n && t?.total && t.rows.some((e) => e.counted === !1) ? x`<span class="muted compare-row compare-total"
            >Cost ${Go(n)}:
            ${ns(t.total, (t) => z(e, t), e.locale?.language) || "no change to compare"}</span
          >` : w}
      ${n && t?.weather ? (() => {
			let r = da(t.weather, (t) => z(e, t), Go(n).replace(/^vs /, ""), e.locale?.language);
			return (r?.missing ? [r.missing] : r?.sentences.length ? r.sentences : r?.seasons ?? []).map((e) => x`<span class="muted compare-row compare-weather"
                  >${e}</span
                >`);
		})() : w}
      ${n && t ? t.rows.map((t) => {
			let r = Xo(t, e.locale?.language);
			return !r && Zo(t.then, t) ? x`<span class="muted compare-row none"
                >${z(e, t.entity_id)}:
                ${Qo(n)}</span
              >` : x`<span
              class="muted compare-row"
              title=${$o(t, e.locale?.language)}
              >${z(e, t.entity_id)} ${Go(n)}:
              ${r || "no change to compare"}</span
            >`;
		}) : w}
    </div>`;
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener(X, this._onContext), this.hass && Q(this.hass).catch(() => void 0);
	}
	disconnectedCallback() {
		window.removeEventListener(X, this._onContext), super.disconnectedCallback();
	}
	entityChoices() {
		let e = this.hass, t = Lo().favourites.filter((t) => e?.states[t]), n = /* @__PURE__ */ new Set([
			...this._entities,
			...t,
			...this.candidates
		]), r = this._choiceOrder;
		return this._choiceOrder = [...r, ...[...n].filter((e) => !r.includes(e))], this._choiceOrder;
	}
	focusLabel() {
		this.renderRoot.querySelector("input[name=label]")?.focus({ preventScroll: !0 });
	}
	attach(e) {
		let t = e.trim();
		t && this.hass?.states[t] && !this._entities.includes(t) && (this._entities = [...this._entities, t]);
	}
	_partAmount(e, t = this._parts?.[e]) {
		if (!this.hass || !t || t.amount === null) return "";
		if (t.amount === 0) return "no change";
		let n = B(this.hass, e);
		if (U(n)) {
			let e = t.start_ms ?? this._start, r = t.end_ms ?? this._end, i = this.hass.locale?.language;
			return r === null || r <= e ? Wr(t.amount, n, i) : Gr(t.amount, e, r, n, t.peak, i);
		}
		return H(t.amount, n, this.hass.locale?.language);
	}
	_partText(e) {
		let t = this._partAmount(e);
		if (!t) return "";
		if (!this._entities.includes(e)) return ` · ${t}`;
		let n = this._costs[e], r = n?.counted === !1 ? "" : Xr(n, this.hass?.locale?.language), i = this._missing[e];
		return r || !i ? ` · ${t}${r}` : x` · ${t} · ${$r(Zr(i, M(this.hass)))}`;
	}
	_beyondHints() {
		let e = this.hass;
		return !e || this._end === null ? w : Object.entries(this._beyond).filter(([e]) => this._entities.includes(e)).map(([t, n]) => {
			let r = M(e), i = B(e, t), a = U(i) ? Wr(n.extra, i, e.locale?.language) : H(n.extra, i, e.locale?.language), o = n.end_ms > this._end, s = n.start_ms < this._start, c = o && s ? `ran ${I(n.start_ms, n.end_ms, r)}` : o ? `continued until ${F(n.end_ms, r)}` : `started at ${F(n.start_ms, r)}`;
			return x`<div class="wide muted together-hint beyond" role="note">
          <span>${z(e, t)} ${c} (+${a})</span>
          ·
          <button
            type="button"
            class="quiet extend"
            @click=${() => this.extendTo(t)}
          >
            Extend
          </button>
        </div>`;
		});
	}
	_renderNoGuessesYet() {
		let e = this._entities.filter((e) => this.hass && V(this.hass, e));
		if (!e.length || (this.uses ?? []).some((t) => t.count >= us && t.entity_ids.some((t) => e.includes(t)))) return w;
		if (this._noGuessSaid === null) {
			if (fs()) return w;
			this._noGuessSaid = !0, ps();
		}
		return x`<div class="wide muted small no-guesses-yet" role="note">
      Guesses start after you've labeled the same thing ${us} times
      on a meter.
    </div>`;
	}
	_renderGuesses() {
		if (this._guessesOff) return x`<div class="wide muted guesses-off" role="status">
        Guesses are off. Turn them on again in Settings.
      </div>`;
		let e = this._guesses;
		if (!e.length) return this._renderNoGuessesYet();
		let t = qr(e).filter((t) => e.some((e) => e.missing?.length && t.startsWith(`${e.label}:`)));
		return x`<div class="wide guesses" role="group" aria-label="Guesses">
      <span class="muted looks">Looks like:</span>
      ${e.map((e) => {
			let t = Math.round(e.confidence * 100), n = e.likelihood ?? (e.confidence >= .6 ? "likely" : "maybe"), r = this._label.trim().toLowerCase() === e.label.toLowerCase();
			return x`<div class="guess-row">
          <span class="guess-text"
            ><b>${e.label}?</b>
            <span class="pct">${n} · ${t}%</span>
            ${e.reason ?? e.why ? x`<span class="muted why">${e.reason ?? e.why}</span>` : w}</span
          >
          <span class="guess-actions">
            <button
              type="button"
              class="guess yes"
              aria-pressed=${r ? "true" : "false"}
              aria-label="Yes, ${e.label}"
              @click=${() => this._acceptGuess(e)}
            >
              Yes
            </button>
            <button
              type="button"
              class="quiet no"
              aria-label="No, not ${e.label}"
              @click=${() => void this._rejectGuess(e)}
            >
              No
            </button>
          </span>
        </div>`;
		})}
      ${t.map((e) => x`<span class="muted why">${e}</span>`)}
      ${Ho(this.hass) ? x`<details class="guess-menu">
            <summary aria-label="Guess options" title="Guess options">
              ⋮
            </summary>
            <div class="menu" role="menu">
              <button
                type="button"
                role="menuitem"
                class="quiet"
                @click=${() => void this._turnOffGuesses()}
              >
                Turn off guesses
              </button>
            </div>
          </details>` : w}
    </div>`;
	}
	_acceptGuess(e) {
		this._label = e.label, this._error === $ && (this._error = ""), this.renderRoot.querySelector("input[name=label]")?.focus();
	}
	async _rejectGuess(e) {
		this._guesses = this._guesses.filter((t) => t !== e), this._label === e.label && (this._label = ""), this.hass && this._entities.length && (await yn(this.hass, this._entities, this._start, e.label).catch(() => void 0), this._emit("guess-rejected", {
			entity_ids: this._entities,
			start: this._start,
			label: e.label
		}));
	}
	async _turnOffGuesses() {
		if (this.hass) try {
			await xn(this.hass, { guesses: !1 }), this._guesses = [], this._guessesOff = !0, this._emit("guesses-off");
		} catch (e) {
			this._error = e?.message ?? String(e);
		}
	}
	_chips() {
		let e = this.hass;
		return e && this.uses?.length ? ja(this.uses, this._entities, (t) => ia(e, t)) : this.labels.filter((e) => e.length <= 30).slice(0, 6);
	}
	_renderChips() {
		let e = this._chips().filter((e) => !this._guesses.some((t) => t.label.toLowerCase() === e.toLowerCase()));
		return e.length ? x`<div
      class="chips wide label-chips"
      role="group"
      aria-label="Your labels"
    >
      ${e.map((e) => x`<button
            type="button"
            class="chip"
            aria-pressed=${this._label.trim().toLowerCase() === e.toLowerCase() ? "true" : "false"}
            @click=${() => {
			this._label = e, this._error === $ && (this._error = "");
		}}
          >
            ${e}
          </button>`)}
    </div>` : w;
	}
	render() {
		let e = this.hass;
		if (!e || !this.draft) return w;
		let t = !!this.draft.id;
		return x`<form
      @submit=${(e) => {
			e.preventDefault(), this.save();
		}}
      @keydown=${(e) => {
			e.key === "Escape" && (e.stopPropagation(), this._emit("cancel"));
		}}
    >
      <div class="muted heading" role="heading" aria-level="3">
        <span class="kind"
          >${t ? "Edit" : "New"}
          ${this._entities.length ? "annotation" : "general annotation"}</span
        >
        ·
        ${this._end === null ? "Moment · " : ""}${R(this._start, M(e))},
        ${I(this._start, this._end, M(e))}${this._measured()}${this._costTotal()}
      </div>
      <div class="grid">
        <div class="wide label-field">
          <label for="label" class="question">What happened?</label>
          <input
            id="label"
            name="label"
            aria-label="What happened?"
            autofocus
            maxlength="64"
            placeholder="e.g. Shower"
            aria-invalid=${this._error === $ ? "true" : "false"}
            aria-describedby=${this._error === $ ? "label-error" : w}
            .value=${this._label}
            @input=${(e) => {
			this._label = e.target.value, this._error === $ && (this._error = "");
		}}
          />
          ${this._error === $ ? x`<div id="label-error" class="error field-error" role="alert">
                ${$}
              </div>` : w}
        </div>
        ${this._renderGuesses()} ${this._renderChips()}
        <fieldset class="wide entities">
          <legend class="muted">On</legend>
          ${Ti(this.entityChoices(), (e) => e, (t) => x`<span class="entity-choice"
                ><annotations-star
                  .hass=${e}
                  entity-id=${t}
                ></annotations-star
                ><label class="check">
                  <input
                    type="checkbox"
                    .checked=${No(this._entities.includes(t))}
                    @change=${(e) => void this._tick(t, e.target.checked)}
                  />
                  ${z(e, t)}${this._partText(t)} </label
                >${this.candidates.includes(t) ? w : x`<button
                      type="button"
                      class="quiet show-entity"
                      title="Add a chart for ${z(e, t)}"
                      @click=${() => this._emit("show-entity", { entityId: t })}
                    >
                      Chart
                    </button>`}</span
              >`)}
          <input
            class="attach"
            list="annotation-editor-entities"
            placeholder="+ another entity"
            aria-label="Attach an entity"
            @keydown=${(e) => {
			if (e.key !== "Enter") return;
			e.preventDefault();
			let t = e.target;
			this.attach(t.value), t.value = "";
		}}
            @change=${(e) => {
			let t = e.target;
			this.attach(t.value), t.value = "";
		}}
          />
          <datalist id="annotation-editor-entities">
            ${et(e, Object.keys(e.states).filter((e) => !this._entities.includes(e)), Vo()).flatMap((t) => t.ids.map((n) => x`<option value=${n}>
                    ${rs[t.group] ? `${rs[t.group]} · ` : ""}${z(e, n)}
                  </option>`))}
          </datalist>
          ${this._entities.length ? w : x`<span class="muted general-hint"
                >General: on no entity, shown across every chart.</span
              >`}
        </fieldset>
        ${this._hints.filter((e) => !this._entities.includes(e.id)).map((t) => x`<div class="wide muted together-hint" role="note">
                <span
                  >${z(e, t.id)} changed too
                  (${this._partAmount(t.id, t.part)},
                  ${I(t.part.start_ms, t.part.end_ms, M(e))})</span
                >
                ·
                <button
                  type="button"
                  class="quiet add-hinted"
                  @click=${() => this.addHinted(t.id)}
                >
                  Add
                </button>
              </div>`)}
        ${this._beyondHints()}
        <label
          >${this._end === null ? "At" : "Start"}
          <input
            name="start"
            type="datetime-local"
            aria-label=${this._end === null ? "At" : "Start"}
            .value=${Hr(this._start)}
            @change=${(e) => {
			let t = Ur(e.target.value);
			t !== null && t !== this._start && (this._start = t, this._amount = null, this._peak = null, this._parts = void 0);
		}}
          />
        </label>
        ${this._end === null ? x`<div class="moment-kind">
              <span class="muted">A moment: one time, no length.</span>
              <button
                type="button"
                class="make-range"
                @click=${() => this._setMoment(!1)}
              >
                Make it a range
              </button>
            </div>` : x`<label
              >End
              <span class="end-row">
                <input
                  name="end"
                  type="datetime-local"
                  aria-label="End"
                  .value=${Hr(this._end)}
                  @change=${(e) => {
			let t = Ur(e.target.value);
			t !== null && (t !== this._end && (this._amount = null, this._peak = null, this._parts = void 0), this._end = t);
		}}
                />
                <button
                  type="button"
                  class="quiet make-moment"
                  title="Keep only the start: a moment"
                  @click=${() => this._setMoment(!0)}
                >
                  Make it a moment
                </button>
              </span>
            </label>`}
        <div class="wide when-tools">
          ${this._entities.length ? x`<button
                type="button"
                class="snap"
                title="Fit the start and end to the change the meters made"
                @click=${() => this.snap()}
                ?disabled=${this._busy}
              >
                Snap to change
              </button>` : w}
          <button
            type="button"
            class="quiet zoom-to"
            title="Show this on the charts with a little either side"
            @click=${() => this._emit("zoom-to", {
			start: this._start,
			end: this._end
		})}
          >
            Zoom to it
          </button>
          ${this._snapped ? x`<span class="muted snapped">
                ${this._snapped}
                ${this._biggest ? x`<button
                      type="button"
                      class="quiet snap-biggest"
                      @click=${() => this.snapToBiggest()}
                    >
                      Snap to the biggest change inside
                    </button>` : w}
              </span>` : w}
        </div>
        ${this._renderCompare()}
        <label class="wide"
          >Note
          <textarea
            name="note"
            aria-label="Note"
            .value=${this._note}
            @input=${(e) => this._note = e.target.value}
          ></textarea>
        </label>
        <label class="secondary"
          >Tags
          <input
            name="tags"
            aria-label="Tags"
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e) => this._tags = e.target.value}
          />
        </label>
        ${this._entities.length ? x`<label
              class="check wide one-off secondary"
              title="Saved and shown, but kept out of the Library and its guesses, and never offered for merging: the plumber's visit, say"
            >
              <input
                type="checkbox"
                .checked=${this._oneOff}
                @change=${(e) => this._oneOff = e.target.checked}
              />
              One-off (don't learn from it)
            </label>` : w}
      </div>
      ${this._error && this._error !== $ ? x`<div class="error" role="alert">${this._error}</div>` : w}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        <button
          type="button"
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
        ${t ? x`<button
              type="button"
              class="quiet copy-link"
              title="Copy a link that opens the panel on this annotation"
              @click=${() => this.copyLink()}
            >
              Link to this annotation
            </button>` : w}
        ${this._copied ? x`<span class="muted copied" role="status"
              >${this._copied}</span
            >` : w}
        <span class="spacer"></span>
        ${t ? x`<button
              type="button"
              class="quiet error delete"
              title="Delete this annotation (Undo is offered)"
              @click=${() => this.remove()}
              ?disabled=${this._busy}
            >
              Delete
            </button>` : w}
      </div>
    </form>`;
	}
}, as = 54e5;
function os(e, t) {
	return t > as && (e.cover ?? 1) < .5;
}
function ss(e, t, n) {
	return Object.fromEntries(Object.entries(e).map(([e, r]) => [e, {
		amount: r.span ? r.span.amount ?? null : r.amount,
		start_ms: t,
		end_ms: n,
		...(r.span?.peak ?? r.peak) == null ? {} : { peak: r.span?.peak ?? r.peak }
	}]));
}
function cs(e, t) {
	return e.source ? e.source.startsWith("cost:") ? e.source : e.source.split(":")[0] : `#${t}`;
}
function ls(e) {
	if (!e.length) return null;
	let t = e[0].currency;
	if (e.some((e) => e.currency !== t)) return null;
	if (e.some((e) => e.counted !== void 0)) return e.filter((e) => e.counted !== !1).reduce((e, t) => e + t.cost, 0);
	let n = new Set(e.filter((e) => e.via !== "cost_meter").map(cs)), r = (e) => [
		e.specific?.depth ?? 0,
		+(e.specific?.level === "device"),
		+(e.via === "cost_meter"),
		+!!e.source_meter,
		+!e.grid_price,
		e.cost
	], i = (e, t) => {
		let [n, i] = [r(e), r(t)];
		for (let e = 0; e < n.length; e++) if (n[e] !== i[e]) return n[e] > i[e];
		return !1;
	}, a = /* @__PURE__ */ new Map();
	return e.forEach((e, t) => {
		let r = cs(e, t);
		r.startsWith("cost:") && n.size === 1 && ([r] = [...n]);
		let o = a.get(r);
		(!o || i(e, o)) && a.set(r, e);
	}), [...a.values()].reduce((e, t) => e + t.cost, 0);
}
var us = 3, ds = "annotations.editor.no-guesses-said";
function fs() {
	try {
		return window.localStorage.getItem(ds) === "1";
	} catch {
		return !1;
	}
}
function ps() {
	try {
		window.localStorage.setItem(ds, "1");
	} catch {}
}
customElements.get("annotation-editor") || customElements.define("annotation-editor", is);
// src/components/entity-picker.ts
var ms = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			shown: { attribute: !1 },
			annotated: { attribute: !1 },
			_registries: { state: !0 },
			_watched: { state: !0 },
			_text: { state: !0 },
			_area: { state: !0 },
			_kind: { state: !0 },
			_device: { state: !0 },
			_label: { state: !0 },
			_unavailable: { state: !0 },
			_ticked: { state: !0 },
			_active: { state: !0 }
		};
	}
	constructor() {
		super(), this._onContext = () => this.requestUpdate(), this.shown = [], this.annotated = [], this._registries = rt, this._watched = [], this._text = "", this._area = "", this._kind = "", this._device = "", this._label = "", this._unavailable = !1, this._ticked = [], this._active = -1;
	}
	static {
		this.styles = [G, o`
      :host {
        display: block;
        margin: 0 16px 8px;
        padding: 12px;
        border: 1px solid var(--divider-color, #ddd);
        border-radius: 12px;
        background: var(--card-background-color, #fff);
      }
      .search {
        width: 100%;
      }
      .presets,
      .filters,
      .bulk,
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 8px;
      }
      .filters select {
        max-width: 11em;
      }
      ul {
        list-style: none;
        margin: 8px 0 0;
        padding: 0;
        max-height: min(50vh, 420px);
        overflow: auto;
        border: 1px solid var(--divider-color, #eee);
        border-radius: 8px;
      }
      li {
        display: flex;
        gap: 8px;
        align-items: center;
        padding: 6px 8px;
        cursor: pointer;
        border-bottom: 1px solid var(--divider-color, #f0f0f0);
      }
      li input {
        /* The whole row ticks; the box only shows it. */
        pointer-events: none;
      }
      li[aria-selected="true"] {
        background: color-mix(
          in srgb,
          var(--primary-color, #03a9f4) 10%,
          transparent
        );
      }
      li.active {
        outline: 2px solid var(--primary-color, #03a9f4);
        outline-offset: -2px;
      }
      li[aria-disabled="true"] {
        opacity: 0.55;
        cursor: default;
      }
      .item {
        display: grid;
        min-width: 0;
        flex: 1;
      }
      .item .sub {
        font-size: 0.82em;
        color: var(--secondary-text-color);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .badge {
        font-size: 0.75em;
        padding: 0 6px;
        border-radius: 8px;
        background: var(--secondary-background-color, #eee);
        white-space: nowrap;
      }
      .spacer {
        flex: 1;
      }
      li.group-title {
        cursor: default;
        position: sticky;
        top: 0;
        z-index: 1;
        padding: 4px 8px;
        font-size: 0.8em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
        background: var(--secondary-background-color, #f3f3f3);
      }
      details.ha-labels {
        margin-top: 8px;
      }
      details.ha-labels summary {
        cursor: pointer;
        color: var(--secondary-text-color);
      }
    `];
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener(X, this._onContext), this._load();
	}
	disconnectedCallback() {
		window.removeEventListener(X, this._onContext), super.disconnectedCallback();
	}
	async _load() {
		let e = this.hass;
		if (!e) return;
		let [t, , n] = await Promise.all([
			Sn(e).catch(() => rt),
			Q(e, !0),
			tn(e).catch(() => [])
		]);
		this._registries = t, this._watched = n;
	}
	_items() {
		if (!this.hass) return [];
		let e = Lo(), t = Vo(e, this.annotated);
		return dt(this.hass, this._registries, {
			annotated: new Set(t.annotated),
			energy: e.energy,
			watched: new Set(this._watched.filter((e) => e.enabled).map((e) => e.entity_id)),
			recent: t.recent,
			favourites: t.favourites,
			consumers: t.consumers,
			producers: t.producers
		});
	}
	_emitAdd(e) {
		let t = e.filter((e) => !this.shown.includes(e));
		t.length && (this.dispatchEvent(new CustomEvent("add-entities", {
			detail: { ids: t },
			bubbles: !0,
			composed: !0
		})), this._ticked = []);
	}
	_toggle(e) {
		this.shown.includes(e) || (this._ticked = this._ticked.includes(e) ? this._ticked.filter((t) => t !== e) : [...this._ticked, e]);
	}
	_key(e, t) {
		if (e.key === "ArrowDown" || e.key === "ArrowUp") {
			e.preventDefault();
			let n = e.key === "ArrowDown" ? 1 : -1;
			this._active = Math.max(0, Math.min(t.length - 1, this._active + n)), this.updateComplete.then(() => this.renderRoot.querySelector("li.active")?.scrollIntoView?.({ block: "nearest" }));
		} else if (e.key === " " && this._active >= 0) {
			e.preventDefault();
			let n = t[this._active];
			n && this._toggle(n.id);
		} else if (e.key === "Enter") {
			e.preventDefault();
			let n = t.filter((e) => !this.shown.includes(e.id));
			this._ticked.length ? this._emitAdd(this._ticked) : this._active >= 0 && t[this._active] ? this._emitAdd([t[this._active].id]) : n.length === 1 && this._emitAdd([n[0].id]);
		} else e.key === "Escape" ? (e.preventDefault(), this.dispatchEvent(new CustomEvent("close"))) : e.key.length === 1 && (this._active = -1);
	}
	_select(e, t, n, r) {
		return n.length ? x`<select
      aria-label=${e}
      class=${t ? "set" : ""}
      @change=${(e) => {
			r(e.target.value), this._active = -1;
		}}
    >
      <option value="" ?selected=${!t}>${e}: all</option>
      ${n.map((e) => x`<option value=${e.id} ?selected=${t === e.id}>
            ${e.name} (${e.count})
          </option>`)}
    </select>` : w;
	}
	render() {
		let e = this._items(), t = ht(e, { unavailable: this._unavailable }), n = ht(e, {
			text: this._text,
			area: this._area,
			kind: this._kind,
			device: this._device,
			label: this._label,
			unavailable: this._unavailable
		}), r = gt(t), i = _t(e).map((e) => ({
			...e,
			ids: e.ids.filter((e) => !this.shown.includes(e))
		})), a = vt(e).map((e) => ({
			...e,
			ids: e.ids.filter((e) => !this.shown.includes(e))
		})).filter((e) => e.ids.length), o = n.filter((e) => !this.shown.includes(e.id)), s = r.areas.find((e) => e.id === this._area)?.name, c = e.length - t.length, l = n[this._active];
		return x`<input
        class="search"
        type="search"
        placeholder="Search by name, entity id, area or device"
        aria-label="Search entities"
        role="combobox"
        aria-expanded="true"
        aria-controls="entity-list"
        aria-activedescendant=${l ? `pick-${l.id}` : ""}
        autofocus
        .value=${this._text}
        @input=${(e) => {
			this._text = e.target.value, this._active = -1;
		}}
        @keydown=${(e) => this._key(e, n)}
      />
      ${i.length ? x`<div class="presets" role="group" aria-label="Presets">
            ${i.map((e) => x`<button
                  class="chip preset"
                  ?disabled=${!e.ids.length}
                  title="Add ${e.ids.length}"
                  @click=${() => this._emitAdd(e.ids)}
                >
                  ${e.name} (${e.ids.length})
                </button>`)}
          </div>` : w}
      ${a.length ? x`<details class="ha-labels" ?open=${a.length <= 8}>
            <summary>Home Assistant labels (${a.length})</summary>
            <div class="presets" role="group" aria-label="Labels">
              ${a.map((e) => x`<button
                    class="chip open-label"
                    ?disabled=${!e.ids.length}
                    title="Open all ${e.ids.length} with the label ${e.name}"
                    @click=${() => this._emitAdd(e.ids)}
                  >
                    ${e.name}: open all (${e.ids.length})
                  </button>`)}
            </div>
          </details>` : w}
      <div class="filters" role="group" aria-label="Filters">
        ${this._select("Area", this._area, r.areas, (e) => this._area = e)}
        ${this._select("Type", this._kind, r.kinds, (e) => this._kind = e)}
        ${this._select("Device", this._device, r.devices, (e) => this._device = e)}
        ${this._select("Label", this._label, r.labels, (e) => this._label = e)}
        <label class="muted"
          ><input
            type="checkbox"
            .checked=${this._unavailable}
            @change=${(e) => this._unavailable = e.target.checked}
          />
          Show unavailable${c ? ` (${c})` : ""}</label
        >
      </div>
      ${(this._area || this._kind) && o.length ? x`<div class="bulk">
            <button
              class="add-group"
              @click=${() => this._emitAdd(o.map((e) => e.id))}
            >
              Add all ${this._kind ? st(this._kind).toLowerCase() : ""}
              ${s ? `in ${s}` : ""} (${o.length})
            </button>
          </div>` : w}
      <ul
        id="entity-list"
        role="listbox"
        aria-multiselectable="true"
        aria-label="Entities"
      >
        ${n.length ? n.slice(0, 200).map((e, t) => {
			let r = this.shown.includes(e.id), i = this._ticked.includes(e.id);
			return x`${t === 0 || n[t - 1].group !== e.group ? x`<li role="presentation" class="group-title">
                      ${mt(e.group)}
                    </li>` : w}
                <li
                  id="pick-${e.id}"
                  role="option"
                  class=${t === this._active ? "active" : ""}
                  aria-selected=${i ? "true" : "false"}
                  aria-disabled=${r ? "true" : "false"}
                  @click=${() => this._toggle(e.id)}
                  @dblclick=${() => this._emitAdd([e.id])}
                >
                  <!-- The row is the control (an option, selected or not);
                    the box is named too, for any tool that finds it. -->
                  <input
                    type="checkbox"
                    tabindex="-1"
                    aria-hidden="true"
                    aria-label=${e.name}
                    .checked=${i || r}
                    ?disabled=${r}
                  />
                  <span class="item">
                    <span>${e.name}</span>
                    <span class="sub"
                      >${[
				e.id,
				e.area,
				e.device,
				`${st(e.kind)}${e.unit ? ` · ${e.unit}` : ""}`,
				e.available ? null : "unavailable"
			].filter((e) => e).join(" · ")}</span
                    >
                  </span>
                  ${r ? x`<span class="badge">shown</span>` : e.annotated ? x`<span class="badge">annotated</span>` : e.energy ? x`<span class="badge">energy</span>` : w}
                  <annotations-star
                    .hass=${this.hass}
                    entity-id=${e.id}
                  ></annotations-star>
                </li>`;
		}) : x`<li aria-disabled="true">No entities match.</li>`}
      </ul>
      <div class="actions">
        <button
          class="primary add-ticked"
          ?disabled=${!this._ticked.length}
          @click=${() => this._emitAdd(this._ticked)}
        >
          Add${this._ticked.length ? ` ${this._ticked.length}` : ""}
        </button>
        <button
          class="quiet"
          @click=${() => this.dispatchEvent(new CustomEvent("close"))}
        >
          Close
        </button>
        ${this._ticked.length ? x`<button
              class="quiet untick-all"
              @click=${() => this._ticked = []}
            >
              Untick all
            </button>` : w}
        ${this.shown.length ? x`<button
              class="quiet clear-charts"
              title="Take every chart away"
              @click=${() => this.dispatchEvent(new CustomEvent("clear-charts"))}
            >
              Clear charts (${this.shown.length})
            </button>` : w}
        <span class="spacer"></span>
        <span class="muted"
          >${n.length} of ${t.length} · ↑ ↓ move, Space ticks, Enter
          adds</span
        >
      </div>`;
	}
};
customElements.get("annotations-entity-picker") || customElements.define("annotations-entity-picker", ms);
// src/lib/recall.ts
var hs = "annotations_recalled", gs = "annotations-recalled";
function _s(e) {
	return !e || e.state === "unavailable" || e.state === "unknown";
}
var vs = /* @__PURE__ */ new WeakMap(), ys = /* @__PURE__ */ new WeakMap(), bs = /* @__PURE__ */ new WeakMap(), xs = /* @__PURE__ */ new WeakMap();
function Ss(e) {
	let t = vs.get(e.connection);
	return t || vs.set(e.connection, t = /* @__PURE__ */ new Map()), t;
}
function Cs(e, t = []) {
	let n = ys.get(e.connection) ?? /* @__PURE__ */ new Set();
	ys.set(e.connection, n);
	let r = !n.has("*"), i = t.filter((t) => !n.has(t) && _s(e.states[t]));
	if (!r && !i.length) return Promise.resolve(!1);
	n.add("*"), i.forEach((e) => n.add(e));
	let a = (xs.get(e.connection) ?? Promise.resolve(!1)).then(async () => {
		try {
			let t = await e.connection.sendMessagePromise({
				type: "annotations/recall",
				...i.length ? { entity_ids: i } : {}
			}), n = Ss(e), r = !1;
			for (let [e, i] of Object.entries(t?.entities ?? {})) n.has(e) || (n.set(e, {
				entity_id: e,
				state: i.state,
				attributes: {
					...i.attributes,
					[hs]: !0
				},
				last_changed: i.last_changed == null ? void 0 : new Date(i.last_changed).toISOString()
			}), r = !0);
			return r && window.dispatchEvent(new CustomEvent(gs)), r;
		} catch {
			return r && n.delete("*"), i.forEach((e) => n.delete(e)), Ds(e, t), !1;
		}
	});
	return xs.set(e.connection, a), a;
}
var ws = 5e3, Ts = 24, Es = /* @__PURE__ */ new WeakMap();
function Ds(e, t) {
	let n = (Es.get(e.connection) ?? 0) + 1;
	Es.set(e.connection, n), n > Ts || setTimeout(() => void Cs(e, t), ws);
}
function Os(e) {
	if (!e?.connection) return e;
	let t = vs.get(e.connection);
	if (!t?.size) return e;
	let n = [...t.values()].filter((t) => _s(e.states[t.entity_id]));
	if (!n.length) return e;
	let r = bs.get(e);
	if (r && r.size === n.length) return r.hass;
	let i = { ...e.states };
	for (let e of n) i[e.entity_id] = e;
	let a = Object.assign(Object.create(Object.getPrototypeOf(e)), e, { states: i });
	return bs.set(e, {
		size: n.length,
		hass: a
	}), a;
}
function ks(e, t) {
	return !!e?.states[t]?.attributes?.[hs];
}
// src/components/annotations-timeline.ts
var As = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			entities: { attribute: !1 },
			hours: { type: Number },
			range: { attribute: !1 },
			chartHeight: { attribute: !1 },
			syncUrl: {
				type: Boolean,
				attribute: "sync-url"
			},
			_focus: { state: !0 },
			_heights: { state: !0 },
			_focusHeight: { state: !0 },
			_full: { state: !0 },
			_annotations: { state: !0 },
			_history: { state: !0 },
			_added: { state: !0 },
			_removed: { state: !0 },
			_draft: { state: !0 },
			_labels: { state: !0 },
			_adding: { state: !0 },
			_views: { state: !0 },
			_view: { state: !0 },
			_viewRows: { state: !0 },
			_naming: { state: !0 },
			_loading: { state: !0 },
			_changes: { state: !0 },
			_showChanges: { state: !0 },
			_editorAt: { state: !0 },
			_addError: { state: !0 },
			_totals: { state: !0 },
			_prices: { state: !0 },
			_flash: { state: !0 },
			_saved: { state: !0 },
			_uses: { state: !0 },
			_hint: { state: !0 },
			_live: { state: !0 },
			_confirmClear: { state: !0 },
			_recentOpen: { state: !0 },
			_compare: { state: !0 },
			_compared: { state: !0 },
			_showOutdoor: { state: !0 },
			_outdoor: { state: !0 },
			_ghost: { state: !0 }
		};
	}
	constructor() {
		super(), this._changesFor = null, this._changeLoads = 0, this._fetched = null, this._fetchedRows = "", this._preset = 24 * O, this._hash = "", this._pushedAt = 0, this._reloads = 0, this._order = [], this._subscribed = !1, this._laneWidth = 1e3, this._onContext = () => this.requestUpdate(), this._energyLoaded = !1, this._energyReady = !1, this._rolling = !0, this._rolled = !1, this._roll = () => {
			if (!this._rolling || this._draft) return;
			let e = Date.now(), t = e - this.range.to;
			if (t < 3e4) return;
			this._rolled = !0;
			let n = M(this.hass).timeZone;
			this.range = Math.abs(this.range.from - Mr(this.range.to, n)) < 6e4 ? {
				from: Mr(e, n),
				to: e
			} : {
				from: this.range.from + t,
				to: e
			};
		}, this._onPopState = () => this._readHash(), this._restored = !1, this._onFullscreen = () => {
			!document.fullscreenElement && this._full && (this._full = !1);
		}, this._onEscape = (e) => {
			e.key === "Escape" && this._full && !this._draft && this._setFull(!1);
		}, this._openedEditor = !1, this._compares = 0, this._outdoors = 0, this._onSaved = (e) => {
			e.preventDefault();
			let { annotation: t, undo: n } = e.detail;
			this._closeEditor(), window.clearTimeout(this._savedTimer), this._saved = {
				annotation: t,
				undo: n
			}, this._savedTimer = window.setTimeout(() => {
				this._saved = null, this._savedGoneAt = Date.now();
			}, 8e3), this._flashOn(t.id);
		}, this._savedGoneAt = 0, this.entities = null, this.hours = 24, this.range = Bn(24 * O, Date.now()), this.chartHeight = null, this.syncUrl = !1, this._focus = null, this._heights = {}, this._focusHeight = null, this._full = !1, this._annotations = [], this._history = {}, this._added = [], this._removed = [], this._draft = null, this._live = null, this._labels = [], this._adding = !1, this._views = [], this._view = null, this._viewRows = null, this._naming = !1, this._loading = !1, this._changes = {}, this._showChanges = !1, this._editorAt = null, this._addError = "", this._totals = [], this._prices = {}, this._flash = null, this._saved = null, this._uses = [], this._hint = !1, this._confirmClear = !1, this._recentOpen = !1, this._compare = null, this._compared = null, this._showOutdoor = !1, this._outdoor = null, this._ghost = {};
	}
	static {
		this.styles = [G, o`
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
        background: var(--card-background-color, #fff);
        border-bottom: 1px solid var(--divider-color, #e0e0e0);
      }
      /* The toolbar and the save note under it, kept in view while the
       * charts scroll under them: the note never covers a form's Save. */
      .top-bar {
        position: sticky;
        top: 0;
        z-index: 4;
      }
      nav .period-select {
        display: none;
      }
      nav details.more .phone-only {
        display: none;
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
        /* On a phone: one row of period, Bars | Total and Compare; moving
         * and zooming are in the ⋮ menu (and on the chart, by touch). */
        nav {
          flex-wrap: nowrap;
          gap: 4px;
          padding: 4px 8px;
        }
        nav .range,
        nav > button,
        nav .steps {
          display: none;
        }
        nav .period-select {
          display: inline-block;
        }
        nav details.more .phone-only {
          display: revert;
        }
        nav .period-select {
          /* "Yesterday" whole, with its arrow. */
          min-width: 8.5em;
          flex: 1 0 auto;
        }
        nav .compare select {
          max-width: 34vw;
        }
        nav details.more .menu-items {
          right: 0;
        }
      }
      nav button[aria-pressed="true"] {
        border-color: var(--primary-color);
        color: var(--primary-color);
      }
      .lane {
        /* Lined up with the charts' plots below, which sit inside 16px
         * padding and right of their value labels. */
        display: block;
        width: calc(100% - 32px - ${44}px);
        margin: 0 16px 0 ${60}px;
        height: 40px;
        overflow: visible;
      }
      .lane text {
        font-size: 11px;
        fill: var(--primary-text-color);
        pointer-events: none;
      }
      .lane rect,
      .lane path {
        cursor: pointer;
      }
      .lane .moment-hit {
        fill: transparent;
      }
      .lane g:focus-visible {
        outline: none;
      }
      .lane g:focus-visible rect {
        stroke: var(--primary-color, #03a9f4);
        stroke-width: 2;
      }
      :host([full]) {
        position: fixed;
        inset: 0;
        z-index: 8;
        overflow: auto;
        background: var(--card-background-color, #fff);
      }
      :host(:fullscreen) {
        overflow: auto;
        background: var(--card-background-color, #fff);
      }
      .compare-weather {
        display: flex;
        flex-wrap: wrap;
        gap: 4px 16px;
        padding: 4px 16px;
        font-size: 0.92em;
      }
      .focus-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        padding: 0 16px 8px;
      }
      .resize {
        height: 12px;
        margin: 2px 0 0 ${44}px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: ns-resize;
        touch-action: none;
        border-radius: 6px;
      }
      .resize span {
        width: 40px;
        height: 4px;
        border-radius: 2px;
        background: var(--divider-color, #ccc);
      }
      .resize:hover span,
      .resize:focus-visible span {
        background: var(--primary-color, #03a9f4);
      }
      .resize:focus-visible {
        outline: none;
      }
      select.size {
        padding: 2px 4px;
        border-radius: 12px;
      }
      .strip {
        padding: 2px 16px 4px;
        border-top: 1px solid var(--divider-color, #eee);
      }
      .strip-name {
        padding: 0 4px;
        font-size: 0.85em;
      }
      .strip-plot {
        display: block;
        width: calc(100% - ${44}px);
        margin-left: ${44}px;
        height: 22px;
      }
      .strip-line {
        fill: none;
        stroke: var(--secondary-text-color, #666);
        stroke-width: 1.2;
        vector-effect: non-scaling-stroke;
      }
      .strip-change {
        fill: none;
        stroke: var(--secondary-text-color, #777);
        stroke-dasharray: 2 2;
        vector-effect: non-scaling-stroke;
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
      .row header .period {
        font-size: 0.9em;
      }
      /* As narrow as a phone, a phone or a card in a dashboard column:
       * the name, then Bars | Total, height and ✕ on one line; the
       * period's figures on their own line under it. */
      @container (max-width: 480px) {
        .row header {
          flex-wrap: wrap;
          gap: 4px;
        }
        .row header .name {
          flex: 1 1 0;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .row header .period,
        .row header .compare-note {
          order: 3;
          flex-basis: 100%;
        }
      }
      .general-row header .name {
        flex: none;
        font-weight: 500;
      }
      .general-row header .lane-note {
        flex: 1;
        font-size: 0.9em;
      }
      .general-row annotation-chart[lane] {
        display: block;
        border-radius: 6px;
        outline: 1px dashed var(--divider-color, #ccc);
        margin-top: 2px;
      }
      .first-run {
        padding: 24px 16px;
      }
      .first-run p {
        margin: 0 0 8px;
        max-width: 40em;
      }
      .first-run .lead {
        font-size: 1.15em;
        font-weight: 500;
      }
      .first-run .small {
        font-size: 0.85em;
      }
      .compare {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .compare select,
      .compare input {
        font: inherit;
        font-size: 0.9em;
      }
      .compare-span {
        font-size: 0.85em;
      }
      .compare-note {
        font-size: 0.85em;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .openers {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .recent-list {
        list-style: none;
        margin: 4px 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
        flex-basis: 100%;
      }
      .recent-list li {
        display: flex;
        gap: 8px;
        align-items: baseline;
        flex-wrap: wrap;
      }
      .first-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin: 12px 0 8px;
      }
      .confirm {
        display: inline-flex;
        align-items: center;
        gap: 6px;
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
        font-size: 10px;
        fill: var(--secondary-text-color);
      }
      .axis.day {
        font-weight: 600;
      }
      .axis.now {
        fill: var(--primary-color);
        font-weight: 600;
      }
      .hint {
        margin: 8px 16px;
        font-size: 0.95em;
      }
      .hint button {
        white-space: nowrap;
      }
      .guess-list {
        flex-basis: 100%;
      }
      .guess-list h3 {
        margin: 8px 0 4px;
        font-size: 1em;
        font-weight: 500;
      }
      .guess-list ul {
        list-style: none;
        margin: 0;
        padding: 0;
      }
      .guess-list li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 4px 12px;
        padding: 6px 0;
        border-top: 1px solid var(--divider-color, #ddd);
      }
      .guess-list .what {
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .guess-list .what > span:last-child {
        display: flex;
        flex-wrap: wrap;
        gap: 2px 8px;
        align-items: baseline;
      }
      .guess-list .actions {
        display: flex;
        gap: 4px;
      }
      .snackbar {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        right: 0;
        z-index: 5;
        display: flex;
        align-items: center;
        gap: 4px 8px;
        width: fit-content;
        max-width: calc(100% - 32px);
        margin: 8px auto;
        padding: 4px 8px 4px 16px;
        border-radius: 8px;
        background: var(--inverse-surface-color, #323232);
        color: var(--inverse-on-surface-color, #f1f1f1);
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
      }
      .snackbar button.quiet {
        background: transparent;
        color: var(--inverse-primary-color, #8ecbff);
        font-weight: 500;
      }
      .legend {
        flex-basis: 100%;
        display: flex;
        flex-wrap: wrap;
        gap: 4px 14px;
        font-size: 0.85em;
      }
      .legend .key {
        display: inline-block;
        width: 14px;
        height: 10px;
        margin-right: 4px;
        vertical-align: middle;
        box-sizing: border-box;
      }
      .key.range {
        background: rgba(59, 130, 246, 0.25);
        border-left: 1px solid #3b82f6;
        border-right: 1px solid #3b82f6;
      }
      .key.moment {
        width: 2px;
        margin: 0 8px 0 6px;
        background: #3b82f6;
      }
      .key.dashed {
        border: 1px dashed var(--secondary-text-color, #777);
      }
      .key.yours {
        border: 1px dashed var(--warning-color, #ff9800);
        background: rgba(255, 152, 0, 0.12);
      }
      .key.together {
        border: 2px dotted #1e88e5;
        background: rgba(30, 136, 229, 0.15);
      }
      .key.shaded {
        background: var(--secondary-text-color, #777);
        opacity: 0.35;
      }
    `];
	}
	connectedCallback() {
		if (super.connectedCallback(), Ai(this, ji), this._subscribed = !1, typeof ResizeObserver < "u" && (this._laneObserver = new ResizeObserver((e) => {
			let t = Math.round((e[0]?.contentRect.width ?? 0) - 32 - 44);
			t > 0 && t !== this._laneWidth && (this._laneWidth = t, this.requestUpdate());
		}), this._laneObserver.observe(this)), !this.entities) {
			this._loadEnergy(), this._loadRows(), this._views = Mt();
			let e = Bt();
			e && this._useView(e), this._loadServerViews(), window.addEventListener(X, this._onContext);
		}
		this._heights = qa(), this.syncUrl && (window.addEventListener("popstate", this._onPopState), this._readHash(), this._restored || this._restoreSavedPeriod()), document.addEventListener("fullscreenchange", this._onFullscreen), this.addEventListener("keydown", this._onEscape), this._tick = setInterval(this._roll, 6e4);
	}
	_loadEnergy() {
		let e = this.hass;
		e && !this._energyLoaded && (this._energyLoaded = !0, Q(e).then(() => {
			this._energyReady = !0, this.requestUpdate();
		}).catch(() => void 0));
	}
	_energyMeters() {
		let e = this.hass;
		if (!e || !this._energyReady) return [];
		let t = Lo(), n = Ms(e, t.consumers);
		return n.length ? n : Ms(e, tt(e, Vo(t)));
	}
	async _loadServerViews() {
		let e = this.hass;
		if (!e) return;
		let t;
		try {
			let n = await kn(e);
			t = n.views;
			let r = Mt();
			if (Ho(e) && !It() && r.length) t = (await An(e, Rt(t, r))).views, Lt();
			else if (!n.stored) return;
		} catch {
			return;
		}
		Pt(t), this._views = t;
		let n = Bt();
		n && !this._view && t.some((e) => e.name === n) && this._useView(n);
	}
	_persistViews(e) {
		this._views = e;
		let t = this.hass;
		t && Ho(t) && An(t, e).then(() => Lt()).catch(() => void 0);
	}
	_renderOpeners(e) {
		let t = this.hass;
		if (!t) return w;
		let n = Lo(), r = (e) => !!t.states[e], i = new Set(this.rows()), a = (e) => e.filter((e) => !i.has(e)), o = n.favourites.filter(r), s = this._energyMeters().filter(r), c = [.../* @__PURE__ */ new Set([...n.activity.map((e) => e.entity_id), ...Gn(this._annotations)])].filter(r), l = Bo(n, 12).filter((e) => r(e.id)), u = (e) => e.map((e) => z(t, e)).join(", "), d = (e, t, n) => Li({
			cls: e,
			label: `${t} (${n.length})`,
			disabled: !a(n).length,
			title: `${t} (${n.length}): ${a(n).length ? `opens ${u(a(n))}` : "all shown already"}`,
			onClick: () => this.addEntities(a(n))
		});
		return x`<span
        class="openers ${e ? "first-actions" : ""}"
        role="group"
        aria-label="Open charts"
      >
        ${e ? w : x`<span class="muted">Open:</span>`}
        ${o.length ? d("open-favourites", "★ Favourites", o) : w}
        ${s.length || e ? d("show-energy", "Energy meters", s) : w}
        ${c.length || e ? d("open-annotated", "Entities with annotations", c) : w}
        ${l.length || e ? Li({
			cls: "open-recent",
			label: `Recent ${this._recentOpen ? "▴" : "▾"}`,
			expanded: this._recentOpen,
			controls: "recent-list",
			disabled: !l.length,
			title: l.length ? "Entities viewed or annotated lately, newest first" : "Nothing viewed or annotated yet",
			onClick: () => this._recentOpen = !this._recentOpen
		}) : w}
        ${e ? x`<button
              class=${s.length || o.length ? "choose" : "primary choose"}
              @click=${() => this._openPicker()}
            >
              Choose entities…
            </button>` : w}
      </span>
      ${this._recentOpen && l.length ? x`<ul id="recent-list" class="recent-list" aria-label="Recent">
            ${l.map((e) => x`<li>
                  <button
                    class="quiet open-one"
                    ?disabled=${i.has(e.id)}
                    @click=${() => this.addEntities([e.id])}
                  >
                    ${z(t, e.id)}
                  </button>
                  <span class="muted"
                    >${e.why === "annotated" ? "annotated" : "viewed"}
                    ${Qr(e.at)}${i.has(e.id) ? " · shown" : ""}</span
                  >
                </li>`)}
          </ul>` : w}`;
	}
	_renderEmpty() {
		let e = this.hass;
		if (!e) return w;
		!this.entities && !this._energyLoaded && this._loadEnergy();
		let t = this._energyMeters().filter((t) => e.states[t]), n = t.map((t) => z(e, t)).join(", ");
		return x`<div class="empty first-run">
      <p class="lead">Pick what to look at.</p>
      <p class="muted">
        Each entity gets a chart of its history. Drag across a chart to note
        what happened then ("that was the shower"), or tap for a moment.
      </p>
      ${this._renderOpeners(!0)}
      ${t.length ? x`<p class="muted small">
            Energy meters:
            ${n}${Lo().consumers.length ? ", from the Energy dashboard" : ""}.
          </p>` : w}
    </div>`;
	}
	_loadRows() {
		try {
			let e = JSON.parse(window.localStorage.getItem(Hs) ?? "null");
			if (this._hint = window.localStorage.getItem(Us) === null, !e) return;
			this._totals = e.totals ?? [], this._added = e.added ?? [], this._removed = e.removed ?? [], this._order = e.order ?? [], this._showChanges = e.changes === !0, this._showOutdoor = e.outdoor === !0;
		} catch {}
	}
	_saveRows() {
		if (!this.entities) try {
			window.localStorage.setItem(Hs, JSON.stringify({
				added: this._added,
				removed: this._removed,
				order: this._order.slice(-50),
				changes: this._showChanges,
				totals: this._totals,
				outdoor: this._showOutdoor
			}));
		} catch {}
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._laneObserver?.disconnect(), this._unsubscribe?.(), this._unsubscribe = void 0, clearTimeout(this._reloadTimer), this._reloadTimer = void 0, clearInterval(this._tick), this._tick = void 0, window.removeEventListener(X, this._onContext), window.removeEventListener("popstate", this._onPopState), document.removeEventListener("fullscreenchange", this._onFullscreen), this.removeEventListener("keydown", this._onEscape);
	}
	go(e, t = this._focus) {
		let n = t !== this._focus;
		this.range = e, this._focus = t, this._rolling = Ks(e, Date.now()), this._writeHash(n);
	}
	_writeHash(e) {
		if (!this.syncUrl) return;
		let t = Pr(this.range, Date.now(), M(this.hass).timeZone) === "today", n = ro({
			range: this.range,
			focus: this._focus,
			...this._rolling ? { last: this.range.to - this.range.from } : {},
			...t ? { day: "today" } : {}
		});
		if (n === this._hash) return;
		this._hash = n;
		let r = `${window.location.pathname}${window.location.search}${n}`, i = Date.now();
		try {
			e || i - this._pushedAt > 1500 ? window.history.pushState(window.history.state, "", r) : window.history.replaceState(window.history.state, "", r);
		} catch {}
		this._pushedAt = i;
	}
	_readHash() {
		let e = window.location.hash;
		if (e === this._hash) return;
		this._hash = e;
		let t = Date.now(), n = io(e, t);
		n.day === "today" && (n.range = Nr("today", t, M(this.hass).timeZone)), n.range && (this.range = n.range, this._restored = !0, n.last && (this._preset = n.last)), this._rolling = n.range ? Ks(n.range, t) : this._rolling, this._focus = n.focus, n.focus && this._plot(n.focus);
	}
	_restoreSavedPeriod() {
		let e = Rs();
		if (!e) return;
		let t = Date.now();
		if (e.day) this.range = Nr(e.day, t, M(this.hass).timeZone);
		else if (e.last) this.range = Bn(e.last, t), this._preset = e.last;
		else return;
		this._rolling = Ks(this.range, t), this._restored = !0;
	}
	async _setFull(e) {
		this._full = e;
		try {
			e && document.fullscreenEnabled && !document.fullscreenElement ? await this.requestFullscreen() : !e && document.fullscreenElement === this && await document.exitFullscreen();
		} catch {}
	}
	_plot(e) {
		this.entities || (this._removed.includes(e) && (this._removed = this._removed.filter((t) => t !== e)), this._added.includes(e) || (this._added = [...this._added, e]));
	}
	async _openPicker() {
		this._adding = !0, await this.updateComplete, this.renderRoot.querySelector("annotations-entity-picker")?.scrollIntoView?.({
			block: "nearest",
			behavior: "smooth"
		});
	}
	focusOn(e) {
		e && this._plot(e), this._focusHeight = null, !e && this._full && this._setFull(!1), this.go(this.range, e);
	}
	openLink(e) {
		let t = $a(e), n = e.entities?.length ? e.entities : e.entity ? [e.entity] : [];
		for (let e of n) this._plot(e);
		this.go(t ?? this.range, n.length === 1 ? n[0] : this._focus), e.create && (this._editorAt = e.entity, this._openedEditor = !0, this._draft = {
			start: e.start ?? Math.floor(Date.now() / 6e4) * 6e4,
			end: e.end,
			label: e.label,
			note: e.note,
			tags: [],
			entity_ids: n,
			amount: null
		});
	}
	_onRangeRequest(e) {
		e.stopPropagation(), this.go(e.detail.range);
	}
	_zoomTo(e, t) {
		this.go(La(e, t));
	}
	plotFor(e) {
		if (this._focus === e) {
			let t = window.innerHeight || 800;
			return this._full ? Y(t * .8 - 120) : this._focusHeight ?? Math.max(this._chosen(e), Ka(t));
		}
		return this._chosen(e);
	}
	_chosen(e) {
		return this._heights[e] ?? this.chartHeight ?? 76;
	}
	_setHeight(e, t, n = !0) {
		this._focus === e ? this._focusHeight = Y(t) : this._heights = n ? Ja(e, t) : {
			...this._heights,
			[e]: Y(t)
		};
	}
	_resizeStart(e, t) {
		if (e.button !== 0) return;
		e.preventDefault();
		let n = e.currentTarget;
		n.setPointerCapture?.(e.pointerId);
		let r = e.clientY, i = this.plotFor(t), a = i, o = (e) => {
			a = Y(i + e.clientY - r), this._setHeight(t, a, !1);
		}, s = () => {
			n.removeEventListener("pointermove", o), n.removeEventListener("pointerup", s), n.removeEventListener("pointercancel", s), a !== i && this._setHeight(t, a);
		};
		n.addEventListener("pointermove", o), n.addEventListener("pointerup", s), n.addEventListener("pointercancel", s);
	}
	_resizeKey(e, t) {
		let n = e.shiftKey ? 80 : 20, r = this.plotFor(t);
		if (e.key === "ArrowDown") this._setHeight(t, r + n);
		else if (e.key === "ArrowUp") this._setHeight(t, r - n);
		else return;
		e.preventDefault();
	}
	willUpdate(e) {
		let t = e.has("range") && e.get("range") !== void 0;
		e.has("hours") && !t && this.hours && !this._restored && (this.range = Bn(this.hours * O, Date.now()), this._preset = this.hours * O);
		let n = this.hass;
		if (n && e.has("hass")) {
			let e = this.rows().filter((e) => _s(n.states[e]));
			e.length && Cs(n, e);
		}
	}
	updated() {
		if (this.toggleAttribute("full", this._full), this._openedEditor && this._draft && (this._openedEditor = !1, this._focusEditor()), this.hass) {
			if (this._subscribed || (this._subscribed = !0, this._subscribe()), !this._fetched) this.reload();
			else if (this._stale() && !this._reloadTimer) {
				let e = !this._rolled;
				this._reloadTimer = setTimeout(() => {
					this._reloadTimer = void 0, this._stale() && this.reload(e);
				}, 200);
			}
			this._rolled = !1;
		}
	}
	_stale() {
		let e = this._fetched, t = this.range.to - this.range.from;
		return !e || !za(this.range, e) || e.to - e.from > 8 * t || this.rows().join(",") !== this._fetchedRows;
	}
	_invalidate() {
		this._fetched = null;
	}
	async _subscribe() {
		let e = this.hass?.connection.subscribeEvents;
		if (e) try {
			this._unsubscribe = await e.call(this.hass.connection, () => {
				this._invalidate(), this.reload(!1);
			}, Ht);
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
		if (this._viewRows) return Kn(this._viewRows, this._added, this._removed);
		let e = Fs(), t = Kn(e, this._added, this._removed);
		this.isConnected && t.some((t) => !e.includes(t)) && Is([.../* @__PURE__ */ new Set([...e, ...t])]);
		let n = t.filter((e) => !this._order.includes(e));
		return n.length && (this._order = [...this._order, ...n], this._saveRows()), t.sort((e, t) => this._order.indexOf(e) - this._order.indexOf(t));
	}
	_adopt() {
		let e = Fs(), t = Gn(this._inView()).filter((e) => !this._removed.includes(e)).filter((t) => !e.includes(t));
		t.length && this.isConnected && Is([...e, ...t]);
	}
	_inView(e = this._annotations) {
		let { from: t, to: n } = this.range;
		return e.filter((e) => e.start <= n && (e.end ?? e.start) >= t);
	}
	async reload(e = !0) {
		if (!this.hass) return;
		let t = this.hass;
		clearTimeout(this._reloadTimer), this._reloadTimer = void 0;
		let n = Ba(this.range, Date.now());
		this._fetched = n, this._fetchedRows = this.rows().join(",");
		let { from: r, to: i } = n, a = ++this._reloads;
		this._loading = !0;
		try {
			let [n, o] = await Promise.all([Ut(t, {
				start_ms: Math.floor(r),
				end_ms: Math.ceil(i),
				entity_ids: this.entities ?? void 0,
				include_general: this.entities ? !0 : void 0,
				limit: 2e3
			}), qt(t).catch(() => ({
				labels: [],
				tags: [],
				uses: []
			}))]);
			if (a !== this._reloads) return;
			this._annotations = n, this._labels = o.labels, this._uses = o.uses, e && !this.entities && !this._viewRows && this._adopt();
			let s = this.rows();
			this._fetchedRows = s.join(",");
			let c = await sn(t, s, r, i).catch(() => ({}));
			if (a !== this._reloads) return;
			this._history = c, this._loadPrices(s), this._loadOutdoor({
				from: r,
				to: i
			});
		} finally {
			a === this._reloads && (this._loading = !1);
		}
		this._loadChanges(n), this._loadCompare();
	}
	async _loadCompare() {
		let e = this.hass, t = this._compare, n = this.rows(), r = ++this._compares;
		if (!e || !t || !n.length) {
			this._compared = null, this._ghost = {};
			return;
		}
		if (t.against === "custom" && t.start === void 0) return;
		let { from: i, to: a } = this.range, o = M(e).timeZone, s = Pr(this.range, Date.now(), o) === "today";
		try {
			let c = await Mn(e, {
				entity_ids: n,
				start_ms: i,
				end_ms: s ? Mr(i + 12 * O, o, 1) : a,
				against: t.against,
				compare_start_ms: t.start
			});
			if (r !== this._compares) return;
			let l = c.start - c.compare_start, u = c.compare_start + (a - i), d = await sn(e, n, c.compare_start, u).catch(() => ({})), f = n.filter((e) => !(d[e] ?? []).some(([e]) => e <= c.compare_start));
			if (f.length) {
				let t = await cn(e, f, c.compare_start, u, (t) => V(e, t)).catch(() => ({}));
				for (let e of f) t[e]?.length && (d[e] = t[e]);
			}
			if (r !== this._compares) return;
			this._compared = c, this._ghost = Object.fromEntries(n.map((t) => [t, ts(d[t] ?? [], l, {
				cumulative: V(e, t),
				current: this._history[t] ?? [],
				from: i
			})]));
		} catch {
			if (r !== this._compares) return;
			this._compared = null, this._ghost = {};
		}
	}
	async _loadOutdoor(e = this._fetched) {
		let t = this.hass;
		if (!t || !this._showOutdoor || !e) {
			this._outdoor = null;
			return;
		}
		let n = ++this._outdoors;
		try {
			let r = await Fn(t, e.from, Math.min(e.to, Date.now()));
			if (n !== this._outdoors) return;
			this._outdoor = r.entity_id ? {
				points: r.points,
				unit: r.unit
			} : {
				points: [],
				unit: ""
			};
		} catch {
			n === this._outdoors && (this._outdoor = null);
		}
	}
	compareWith(e) {
		this._compare = e, this._loadCompare();
	}
	_renderCompare() {
		if (!this.hass || this.entities) return w;
		let e = this._compare;
		return x`<span class="compare">
      <select
        aria-label="Compare with"
        title="Compare the period with a past one as long: each chart draws it faintly and says the difference"
        @change=${(t) => {
			let n = t.target.value;
			this.compareWith(n ? {
				against: n,
				start: n === "custom" ? e?.start ?? this.range.from - 6048e5 : void 0
			} : null);
		}}
      >
        <option value="" ?selected=${!e}>Compare with…</option>
        ${Ko.map((t) => x`<option value=${t} ?selected=${e?.against === t}>
              ${this._againstLabel(t)}${t === "custom" ? "…" : ""}
            </option>`)}
      </select>
      ${e?.against === "custom" ? x`<input
            type="datetime-local"
            class="compare-start"
            aria-label="Compare with the interval starting"
            .value=${Hr(e.start ?? this.range.from)}
            @change=${(e) => {
			let t = Ur(e.target.value);
			t !== null && this.compareWith({
				against: "custom",
				start: t
			});
		}}
          />` : w}
    </span>`;
	}
	_againstLabel(e) {
		let t = this.hass, n = this.range.to - this.range.from, r = t ? Pr(this.range, Date.now(), M(t).timeZone) : null;
		return e === "previous" && r ? r === "today" ? "Yesterday, same time" : "The day before" : Wo(e, Gs(n));
	}
	_ghostName() {
		let e = this._compare, t = this._compared, n = this.hass;
		if (!e || !n) return "";
		let r = this._againstLabel(e.against);
		if (!t) return r;
		let i = M(n);
		return `${r} · ${R(t.compare_start, i)}, ${I(t.compare_start, t.compare_end, i)}`;
	}
	_againstShort(e) {
		if (e !== "previous") return Go(e);
		let t = Pr(this.range, Date.now(), M(this.hass).timeZone);
		return t === "today" ? "vs yesterday" : t === "yesterday" ? "vs the day before" : Go(e);
	}
	_compareWeather() {
		let e = this.hass, t = this._compared;
		if (!e || !this._compare || !t?.weather) return w;
		let n = da(t.weather, (t) => z(e, t), this._againstShort(this._compare.against).replace(/^vs /, ""), e.locale?.language);
		if (!n) return w;
		let r = n.missing ? [n.missing] : n.sentences.length ? n.sentences : n.seasons;
		return r.length ? x`<div class="compare-weather muted" role="note">
      ${r.map((e) => x`<span>${e}</span>`)}
    </div>` : w;
	}
	_compareNote(e) {
		let t = this.hass, n = this._compared?.rows.find((t) => t.entity_id === e);
		if (!t || !this._compare || !n) return w;
		let r = Xo(n, t.locale?.language, !0);
		return !r && Zo(n.then, n) ? x`<span class="compare-note none"
        >${Qo(this._compare.against)}</span
      >` : r ? x`<span
      class="compare-note"
      title=${$o(n, t.locale?.language)}
      >${this._againstShort(this._compare.against)}: ${r}</span
    >` : w;
	}
	async _loadChanges(e = this._fetched ?? this.range) {
		let t = this.hass, { from: n, to: r } = e;
		if (!t || !this._showChanges || this.range.to - this.range.from > 6912e5) {
			this._changeLoads++, this._changes = {};
			return;
		}
		let i = this.rows(), a = Math.min(r, Date.now()), o = ++this._changeLoads, [s, c] = await Promise.all([Promise.all(i.map((e) => fn(t, e, n, a, 100).catch(() => []))), mn(t, i, n, a).catch(() => [])]);
		o === this._changeLoads && (this._changesFor = {
			from: n,
			to: a
		}, this._changes = Ws(Object.fromEntries(i.map((e, t) => [e, s[t]])), c));
	}
	_changesOf(e) {
		let t = this._changesFor, { from: n, to: r } = this.range;
		return !this._showChanges || !t || t.from > n || t.to < Math.min(r, Date.now()) - 9e5 ? [] : this._changes[e] ?? [];
	}
	_labelsFor(e) {
		if (!e) return this._labels;
		let t = new Set(this._annotations.filter((t) => t.entity_ids.includes(e) && !t.one_off).map((e) => e.label.toLowerCase())), n = this._labels.filter((e) => t.has(e.toLowerCase()));
		return n.length ? n : this._labels;
	}
	setRange(e) {
		this.go(e);
	}
	_period(e) {
		this._preset = e, this.syncUrl && zs({ last: e }), this.go(Bn(e, Date.now()));
	}
	_day(e) {
		this.syncUrl && zs({ day: e }), this.go(Nr(e, Date.now(), M(this.hass).timeZone));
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
		let s = this.hass, c = this._history[t] ?? [], l = i ?? (s && r !== null && V(s, t) ? Br(c, n, r) : null);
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
	_renderGuessList(e) {
		let t = this.hass;
		if (!t || !this._showChanges) return w;
		let n = /* @__PURE__ */ new Set(), r = e.flatMap((e) => this._changesOf(e).filter((e) => !e.background && e.start_ms >= this.range.from && e.start_ms <= this.range.to && e.suggestions.some((e) => e.source === "yours")).map((t) => ({
			id: e,
			c: t
		}))).filter(({ c: e }) => {
			let t = e.group ? `g${e.group.start_ms}` : `${e.start_ms}`;
			return !n.has(t) && (n.add(t), !0);
		}).sort((e, t) => t.c.start_ms - e.c.start_ms).slice(0, 8);
		if (!r.length) return w;
		let i = M(t);
		return x`<section
      class="guess-list"
      aria-label="Unlabeled changes that look like your labels"
    >
      <h3>Unlabeled, and looks like…</h3>
      <ul>
        ${r.map(({ id: e, c: n }) => {
			let r = n.suggestions.find((e) => e.source === "yours"), a = r.likelihood ?? (r.confidence >= .6 ? "likely" : "maybe"), o = n.group ? n.group.parts.map((e) => z(t, e.entity_id)).join(" + ") : z(t, e);
			return x`<li>
            <span class="what"
              ><span class="muted"
                >${R(n.start_ms, i)},
                ${I(n.start_ms, n.end_ms > n.start_ms ? n.end_ms : null, i)}
                · ${o} ·
                ${q(n, B(t, e), t.locale?.language)}</span
              >
              <span
                ><b>${r.label}?</b>
                <span class="muted"
                  >${a} · ${Math.round(r.confidence * 100)}%</span
                >
                ${r.reason ? x`<span class="muted">${r.reason}</span>` : w}</span
              ></span
            >
            <span class="actions">
              <button
                class="yes"
                aria-label="Yes, ${r.label}: open it to save"
                @click=${() => this._acceptListed(e, n, r.label)}
              >
                Yes
              </button>
              <button
                class="quiet no"
                aria-label="No, not ${r.label}"
                @click=${() => void this._rejectListed(e, n, r.label)}
              >
                No
              </button>
            </span>
          </li>`;
		})}
      </ul>
    </section>`;
	}
	_acceptListed(e, t, n) {
		this._onAnnotate(new CustomEvent("annotate", { detail: {
			entityId: e,
			start: t.start_ms,
			end: t.end_ms > t.start_ms ? t.end_ms : null,
			amount: t.amount ?? null,
			group: t.group,
			suggestions: t.suggestions
		} })), this._draft &&= {
			...this._draft,
			label: n
		};
	}
	async _rejectListed(e, t, n) {
		let r = this.hass;
		if (!r) return;
		let i = t.group ? t.group.parts.map((e) => e.entity_id) : [e], a = (e) => (t.group ? e.group?.start_ms === t.group.start_ms : e === t) ? {
			...e,
			suggestions: e.suggestions.filter((e) => e.label !== n)
		} : e;
		this._changes = Object.fromEntries(Object.entries(this._changes).map(([e, t]) => [e, t.map(a)])), await yn(r, i, t.group?.start_ms ?? t.start_ms, n).catch(() => void 0);
	}
	_newAnnotation(e) {
		this._editorAt = e, this._openedEditor = !0, this._draft = {
			start: qs(this.range, Date.now()),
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
			start: Math.floor(Date.now() / 6e4) * 6e4,
			end: null,
			label: "",
			note: "",
			tags: [],
			entity_ids: []
		};
	}
	_onEdit(e) {
		if (Date.now() - this._savedGoneAt < 700) return;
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
			amount: e.amount ?? null,
			one_off: e.one_off ?? !1,
			parts: e.parts ? Object.fromEntries(Object.entries(e.parts).map(([t, n]) => [t, {
				amount: n.amount ?? e.estimated?.[t] ?? null,
				start_ms: n.start ?? e.start,
				end_ms: n.end ?? e.end
			}])) : void 0
		};
	}
	highlightFor(e) {
		let t = this._draft;
		if (!t) return null;
		let n = this._live && this._live.draft === t ? this._live : {
			start: t.start,
			end: t.end,
			entity_ids: t.entity_ids,
			parts: t.parts
		};
		if (e === "") return n.entity_ids.length ? null : {
			start: n.start,
			end: n.end
		};
		if (!n.entity_ids.includes(e)) return null;
		let r = n.parts?.[e], i = r && r.start_ms !== null && r.end_ms !== null && r.end_ms > r.start_ms ? {
			start: r.start_ms,
			end: r.end_ms
		} : null;
		return {
			start: n.start,
			end: n.end,
			part: i
		};
	}
	_onEdge(e) {
		e.stopPropagation();
		let { start: t, end: n, done: r } = e.detail;
		this.renderRoot.querySelector("annotation-editor")?.setSpan?.(t, n, r);
	}
	_flashOn(e) {
		window.clearTimeout(this._flashTimer), this._flash = e, this._flashTimer = window.setTimeout(() => this._flash = null, 3e3);
	}
	_showSaved() {
		let e = this._saved?.annotation;
		if (!e) return;
		let t = e.end ?? e.start;
		(e.start < this.range.from || t > this.range.to) && this.go(La(e.start, e.end)), this._flashOn(e.id), window.clearTimeout(this._savedTimer), this._saved = null, this.updateComplete.then(() => this._scrollToFlash(e.id));
	}
	async _scrollToFlash(e) {
		for (let t of this.renderRoot.querySelectorAll("annotation-chart")) if (await t.updateComplete, t.shadowRoot?.querySelector(`[data-annotation="${CSS.escape(e)}"]`)) {
			t.scrollIntoView?.({
				block: "nearest",
				behavior: "smooth"
			});
			return;
		}
	}
	_renderSaved() {
		let e = this._saved;
		return e ? x`<div class="snackbar" role="status">
      <span>Saved “${e.annotation.label}”</span>
      <button class="quiet" @click=${() => this._showSaved()}>Show</button>
      ${e.undo ? x`<button
            class="quiet"
            @click=${() => {
			e.undo?.(), this._saved = null;
		}}
          >
            Undo
          </button>` : w}
    </div>` : w;
	}
	_closeEditor() {
		this._draft = null, this._editorAt = null, this._invalidate(), this.reload(), this.hass && Q(this.hass, !0).catch(() => void 0);
	}
	addEntity(e) {
		let t = e.trim();
		if (!t || !this.hass) return;
		let n = js(this.hass, t);
		n ? (this._addError = "", this.addEntities([n])) : this._addError = `No sensor called “${t}”. Pick one from the list.`;
	}
	_removeEntity(e) {
		this._viewRows && this._view ? (this._viewRows = this._viewRows.filter((t) => t !== e), this._added = this._added.filter((t) => t !== e)) : (this._added = this._added.filter((t) => t !== e), this._removed.includes(e) || (this._removed = [...this._removed, e]), this._saveRows());
	}
	addEntities(e) {
		if (jt(e), this._viewRows && this._view) {
			let t = this._viewRows;
			this._viewRows = [...t, ...e.filter((e) => !t.includes(e))];
		} else this._removed = this._removed.filter((t) => !e.includes(t)), this._added = [...this._added, ...e.filter((e) => !this._added.includes(e))], this._saveRows();
		this._adding = !1;
	}
	showEntity(e) {
		this.entities || this.rows().includes(e) || (jt([e]), this._plot(e), this._saveRows());
	}
	_useView(e) {
		let t = e ? this._views.find((t) => t.name === e) : void 0;
		this._view = t ? t.name : null, this._viewRows = t ? [...t.rows] : null, t ? (this._added = [], this._removed = []) : this._loadRows(), Vt(this._view);
	}
	viewModified() {
		if (!this._view || !this._viewRows) return !1;
		let e = this._views.find((e) => e.name === this._view);
		if (!e) return !1;
		let t = this.rows();
		return t.length !== e.rows.length || t.some((t) => !e.rows.includes(t));
	}
	saveViewChanges() {
		this._view && (this._viewRows = this.rows(), this._persistViews(Nt({
			name: this._view,
			rows: this._viewRows
		})));
	}
	revertView() {
		this._view && this._useView(this._view);
	}
	clearCharts() {
		if (this._viewRows && this._view) {
			this._viewRows = [], this._added = [];
			return;
		}
		let e = this.rows();
		this._added = [], Is([]), this._removed = [.../* @__PURE__ */ new Set([...this._removed, ...e])], this._focus = null, this._saveRows();
	}
	_saveAsView(e) {
		let t = e.trim();
		if (!t) return;
		this._persistViews(Nt({
			name: t,
			rows: this.rows()
		})), this._naming = !1;
		let n = this._views.find((e) => e.name.toLowerCase() === t.toLowerCase());
		this._useView(n?.name ?? t);
	}
	_renderViews() {
		return x`<span class="views">
      <select
        aria-label="View"
        title="Saved views: named sets of charts, kept in Home Assistant so they follow you to any browser"
        @change=${(e) => {
			let t = e.target;
			t.value === Vs ? (this._naming = !0, t.value = this._view ?? "") : this._useView(t.value || null);
		}}
      >
        <option value="" ?selected=${!this._view}>
          View: with annotations
        </option>
        ${this._views.map((e) => x`<option value=${e.name} ?selected=${this._view === e.name}>
              View: ${e.name} (${e.rows.length})
            </option>`)}
        <option value=${Vs}>Save these charts as a view…</option>
      </select>
      ${this._naming ? x`<input
              class="view-name"
              aria-label="Name for this view"
              placeholder="e.g. Utilities"
              autofocus
              @keydown=${(e) => {
			e.key === "Enter" && this._saveAsView(e.target.value), e.key === "Escape" && (this._naming = !1);
		}}
            /><button
              class="save-view"
              @click=${(e) => this._saveAsView(e.target.previousElementSibling.value)}
            >
              Save view
            </button>` : this._view ? x`${this.viewModified() ? x`<span class="muted view-modified"
                    >modified ·
                    <button
                      class="quiet save-view-changes"
                      title="Save these charts as “${this._view}”"
                      @click=${() => this.saveViewChanges()}
                    >
                      Save
                    </button>
                    /
                    <button
                      class="quiet revert-view"
                      title="Back to the charts “${this._view}” was saved with"
                      @click=${() => this.revertView()}
                    >
                      Revert
                    </button></span
                  >` : w}<button
                class="quiet delete-view"
                title="Delete the view “${this._view}” (the charts stay)"
                @click=${() => {
			this._persistViews(zt(this._view)), this._useView(null);
		}}
              >
                Delete view
              </button>` : w}
    </span>`;
	}
	_renderLane() {
		let e = Math.max(100, this._laneWidth), t = this.range, n = this._inView().sort((e, t) => e.start - t.start), r = [], i = n.map((e) => {
			let t = e.end ?? e.start, n = r.findIndex((t) => t < e.start);
			return n === -1 && (n = Math.min(r.length, 2)), r[n] = Math.max(r[n] ?? 0, t), {
				a: e,
				track: n
			};
		}), a = [], o = /* @__PURE__ */ new Set();
		for (let { a: n, track: r } of i) {
			if (n.end === null) continue;
			let i = Math.max(0, A(n.start, t, e)), s = Math.min(e, A(n.end, t, e)), c = n.label.length * 6.2 + 6;
			s - i > c && i >= (a[r] ?? -Infinity) ? (o.add(n), a[r] = i + c) : a[r] = Math.max(a[r] ?? -Infinity, i + 3);
		}
		let s = br(t, e, M(this.hass), Date.now());
		return x`<svg
      class="lane"
      viewBox="0 0 ${e} 40"
      role="group"
      aria-label="All annotations in this period"
    >
      ${s.ticks.map((e) => e.label ? S`<text class="axis ${e.day ? "day" : ""}" x=${e.x} y="39" text-anchor=${e.anchor}>${e.label}</text>` : w)}
      ${s.now ? S`<text class="axis now" x=${s.now.x} y="39" text-anchor=${s.now.anchor}>now</text>` : w}
      ${i.map(({ a: n, track: r }) => {
			let i = n.end === null ? Vn(A(n.start, t, e), e, 6) : Math.max(0, A(n.start, t, e)), a = Math.min(e, A(n.end ?? n.start, t, e)), s = Math.max(3, a - i), c = 2 + r * 10;
			return S`<g tabindex="0" role="button"
          aria-label=${`Edit ${n.label}, ${Rr(n.start, n.end, this.hass?.locale?.language)}`}
          @click=${() => this.edit(n)}
          @keydown=${(e) => {
				(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this.edit(n));
			}}>
          ${n.end === null ? S`<path d="M${i} ${c - 1}l5.5 5.5-5.5 5.5-5.5-5.5z" fill=${j(n)}><title>${n.label}</title></path>
              <rect class="moment-hit" x=${i - 12} y=${c} width="24" height="9"></rect>` : S`<rect x=${i} y=${c} width=${s} height="9" rx="2" fill=${j(n)} fill-opacity="0.8"><title>${n.label}</title></rect>`}
          ${n.end === null ? w : o.has(n) ? S`<text x=${i + 3} y=${c + 8}>${n.label}</text>` : w}
        </g>`;
		})}
    </svg>`;
	}
	_periodNote(e) {
		let t = this.hass;
		if (!t || !V(t, e)) return w;
		let n = er(this._history[e] ?? [], this.range);
		if (!n.length) return w;
		let r = B(t, e), i = n[0][1], a = n[n.length - 1][1];
		return x`<span class="muted period"
      >+${Or(Math.max(0, a - i), r, t.locale?.language)}
      in this period · reads
      ${Or(a, r, t.locale?.language)}</span
    >`;
	}
	_bars(e) {
		return !!this.hass && V(this.hass, e) && !this._totals.includes(e);
	}
	_setBars(e, t) {
		let n = t ? [t] : this.rows();
		this._totals = e ? this._totals.filter((e) => !n.includes(e)) : [.../* @__PURE__ */ new Set([...this._totals, ...n])], this._saveRows();
	}
	_barsToggle(e) {
		let t = this.hass;
		if (!t) return w;
		let n = (e ? [e] : this.rows()).filter((e) => V(t, e));
		if (!n.length) return w;
		let r = n.every((e) => this._bars(e)), i = n.every((e) => !this._bars(e)), a = ar(this.range) ? "day" : "hour";
		return x`<span
      class="seg"
      role="group"
      aria-label=${e ? `Show ${z(t, e)} as` : "Show meters as"}
    >
      <button
        aria-pressed=${r ? "true" : "false"}
        title="Usage per ${a}, as bars"
        @click=${() => this._setBars(!0, e)}
      >
        Bars
      </button>
      <button
        aria-pressed=${i ? "true" : "false"}
        title="The meter's running total, as a line"
        @click=${() => this._setBars(!1, e)}
      >
        Total
      </button>
    </span>`;
	}
	async _loadPrices(e) {
		let t = this.hass;
		if (!t) return;
		let n = e.filter((e) => !(e in this._prices) && V(t, e));
		if (!n.length) return;
		let r = Date.now(), { costs: i } = await wn(t, n.map((e) => ({
			entity_id: e,
			amount: 1,
			start_ms: r - O,
			end_ms: r
		}))).catch(() => ({ costs: n.map(() => null) })), a = { ...this._prices };
		n.forEach((e, t) => {
			let n = i[t];
			a[e] = n && Number.isFinite(n.cost) && n.currency ? {
				price: n.cost,
				currency: n.currency
			} : null;
		}), this._prices = a;
	}
	_legend() {
		return x`<div class="legend muted" role="note">
      <span><i class="key range"></i>an annotated range (two edges)</span>
      <span><i class="key moment"></i>an annotated moment (one time)</span>
      <span
        ><i class="key dashed"></i>an unlabeled change: tap it to say what it
        was</span
      >
      <span><i class="key yours"></i>looks like one of your labels</span>
      <span
        ><i class="key together"></i>changed with another meter (one colour
        each)</span
      >
      <span
        ><i class="key shaded"></i>many small changes, shaded instead of
        marked</span
      >
    </div>`;
	}
	_dismissHint() {
		this._hint = !1;
		try {
			window.localStorage.setItem(Us, "1");
		} catch {}
	}
	_renderEditor(e, t) {
		let n = this._editorAt ? e.indexOf(this._editorAt) : -1;
		return x`<annotation-editor
      ?hidden=${!this._draft}
      style="order: ${n < 0 ? -1 : 2 * n + 1}"
      .hass=${this.hass}
      .draft=${this._draft}
      .labels=${this._labelsFor(this._draft?.entity_ids[0])}
      .uses=${this._uses}
      @guesses-off=${() => void this._loadChanges()}
      .candidates=${t}
      @editor-change=${(e) => this._live = e.detail}
      @show-entity=${(e) => this.showEntity(e.detail.entityId)}
      @zoom-to=${(e) => {
			let { start: t, end: n } = e.detail;
			this._zoomTo(t, n);
		}}
      @saved=${this._onSaved}
      @deleted=${this._closeEditor}
      @cancel=${() => {
			this._draft = null, this._editorAt = null;
		}}
    ></annotation-editor>`;
	}
	_rowTools(e, t) {
		let n = this._focus === e, r = n && this._focusHeight === null ? null : Ga(this.plotFor(e)), i = {
			S: "Small",
			M: "Medium",
			L: "Large",
			XL: "Extra large"
		};
		return x`${Ii({
			label: `Height of ${t}`,
			icon: Pi,
			className: "size",
			items: Va.map((t) => ({
				text: i[t.name] ?? t.name,
				value: t.name,
				checked: r === t.name,
				action: () => this._setHeight(e, t.px)
			}))
		})}
    ${n ? x`<button
          class="full"
          aria-pressed=${this._full ? "true" : "false"}
          title=${this._full ? "Leave full screen" : "Fill the screen"}
          @click=${() => void this._setFull(!this._full)}
        >
          ${this._full ? "Exit full screen" : "Full screen"}
        </button>` : x`<button
          class="focus"
          aria-label="Focus on ${t}"
          title="Show only ${t}, tall"
          @click=${() => this.focusOn(e)}
        >
          Focus
        </button>`}`;
	}
	_resizeBar(e, t) {
		return x`<div
      class="resize"
      role="separator"
      aria-orientation="horizontal"
      tabindex="0"
      aria-label="Height of ${t}: drag, or press the up and down arrow keys"
      aria-valuenow=${this.plotFor(e)}
      aria-valuemin=${56}
      aria-valuemax=${Ha}
      title="Drag to make the chart taller or shorter"
      @pointerdown=${(t) => this._resizeStart(t, e)}
      @keydown=${(t) => this._resizeKey(t, e)}
    >
      <span></span>
    </div>`;
	}
	_renderStrip(e, t) {
		let n = this.hass, r = z(n, e), i = Math.max(100, this._laneWidth), a = this.range, o = nr(this._history[e] ?? [], a, i, 22, 3), s = t.filter((t) => t.entity_ids.includes(e)), c = this._changesOf(e).filter((e) => e.start_ms <= a.to && e.end_ms >= a.from), l = (e) => A(e, a, i);
		return x`<div class="strip" style="order: ${1e4}">
      <button
        class="quiet strip-name"
        title="Focus on ${r}"
        @click=${() => this.focusOn(e)}
      >
        ${r}
      </button>
      <svg
        class="strip-plot"
        viewBox="0 0 ${i} ${22}"
        preserveAspectRatio="none"
        role="img"
        aria-label="${r}: ${s.length} ${s.length === 1 ? "annotation" : "annotations"} and ${c.length} unlabeled ${c.length === 1 ? "change" : "changes"} in view"
      >
        ${s.map((e) => {
			let t = Math.max(0, l(e.start));
			return S`<rect x=${t} y="0" width=${Math.max(2, Math.min(i, l(e.end ?? e.start)) - t)} height=${22} fill=${j(e)} fill-opacity="0.3"><title>${e.label}</title></rect>`;
		})}
        ${c.map((e) => {
			let t = l(e.start_ms);
			return S`<rect class="strip-change" x=${t} y="1" width=${Math.max(2, l(e.end_ms) - t)} height=${20}></rect>`;
		})}
        ${o ? S`<path class="strip-line" d=${o}></path>` : w}
      </svg>
    </div>`;
	}
	render() {
		let e = this.hass;
		if (!e) return w;
		let t = this.range, n = this.rows(), r = this._focus && n.includes(this._focus) ? this._focus : null, i = r ? [r] : n, a = this._inView(), o = a.filter(Wn), s = t.to - t.from, c = M(e), l = Pr(t, Date.now(), c.timeZone), u = l !== null || In.some((e) => Math.abs(s - e.ms) < 6e4), d = (e, t) => new Date(e).toLocaleString(c.language, {
			...t ? {
				weekday: "short",
				month: "short",
				day: "numeric"
			} : {},
			hour: "numeric",
			minute: "2-digit",
			hour12: c.hour12,
			timeZone: c.timeZone
		}), [f, p] = [P(t.from, c.timeZone), P(t.to, c.timeZone)], m = f.y === p.y && f.mo === p.mo && f.d === p.d, h = l === "today" ? `Today · ${d(t.from, !0)} – now` : Ks(t, Date.now()) ? `Last ${Gs(s)} · ${d(t.from, !0)} – now` : `${d(t.from, !0)} – ${d(t.to, !m)}`, g = (e) => e.start_ms <= t.to && e.end_ms >= t.from, _ = l ?? (u ? String(s) : ""), ee = n.filter((t) => V(e, t)), v = [
			{
				text: `Back ${L(s / 2)}`,
				cls: "more-back phone-only",
				action: () => this.go(zn(t, -.5))
			},
			{
				text: `Forward ${L(s / 2)}`,
				cls: "more-forward phone-only",
				action: () => this.go(zn(t, .5))
			},
			{
				text: `Zoom out to ${L(s * 2)}`,
				cls: "phone-only",
				action: () => this.go(k(t, 2))
			},
			{
				text: `Zoom in to ${L(s / 2)}`,
				cls: "phone-only",
				action: () => this.go(k(t, .5))
			},
			...this.entities || !ee.length ? [] : [{
				text: "All meters as bars",
				cls: "all-bars",
				checked: ee.every((e) => this._bars(e)),
				action: () => this._setBars(!0)
			}, {
				text: "All meters as running totals",
				cls: "all-totals",
				checked: ee.every((e) => !this._bars(e)),
				action: () => this._setBars(!1)
			}],
			...u ? [] : [{
				text: `Reset zoom (last ${L(this._preset)})`,
				action: () => this._period(this._preset)
			}],
			{
				text: this._showChanges ? "Hide unlabeled changes" : "Show unlabeled changes",
				action: () => {
					this._showChanges = !this._showChanges, this._saveRows(), this._loadChanges();
				}
			},
			...this.entities || !n.length ? [] : [{
				text: "Show outdoor temperature",
				cls: "outdoor",
				checked: this._showOutdoor,
				action: () => {
					this._showOutdoor = !this._showOutdoor, this._saveRows(), this._loadOutdoor();
				}
			}],
			{
				text: "How to annotate",
				action: () => this._hint = !0
			}
		];
		return x`<div class="top-bar">
        <nav aria-label="Period">
          <select
            class="period-select"
            aria-label="Period"
            @change=${(e) => {
			let t = e.target.value;
			t === "today" || t === "yesterday" ? this._day(t) : t && this._period(Number(t));
		}}
          >
            ${_ ? w : x`<option value="" selected>${L(s)}</option>`}
            <option value="today" ?selected=${l === "today"}>Today</option>
            <option value="yesterday" ?selected=${l === "yesterday"}>
              Yesterday
            </option>
            ${In.map((e) => x`<option
                  value=${String(e.ms)}
                  ?selected=${!l && Math.abs(s - e.ms) < 6e4}
                >
                  ${e.label}
                </option>`)}
          </select>
          ${["today", "yesterday"].map((e) => x`<button
                class="day-${e}"
                aria-pressed=${l === e ? "true" : "false"}
                @click=${() => this._day(e)}
              >
                ${e === "today" ? "Today" : "Yesterday"}
              </button>`)}
          ${In.map((e) => x`<button
                aria-pressed=${!l && Math.abs(s - e.ms) < 6e4 ? "true" : "false"}
                @click=${() => this._period(e.ms)}
              >
                ${e.label}
              </button>`)}
          <span class="range">${h}</span>
          ${this._renderCompare()}
          ${Ii({
			label: "More: all meters as bars or totals, unlabeled changes",
			className: "more",
			items: v
		})}
          <span class="steps">
            ${u ? w : x`<button
                  class="reset"
                  title="Back to the last ${L(this._preset)}"
                  @click=${() => this._period(this._preset)}
                >
                  Reset zoom
                </button>`}
            <button
              aria-label="Back ${L(s / 2)}"
              title="Back ${L(s / 2)}"
              @click=${() => this.go(zn(t, -.5))}
            >
              ‹
            </button>
            <button
              class="zoom-out"
              aria-label="Zoom out to ${L(s * 2)}"
              title="Zoom out to ${L(s * 2)} (Ctrl/⌘ + scroll, or pinch)"
              @click=${() => this.go(k(t, 2))}
            >
              −
            </button>
            <button
              class="zoom-in"
              aria-label="Zoom in to ${L(s / 2)}"
              title="Zoom in to ${L(s / 2)} (Ctrl/⌘ + scroll, or pinch)"
              @click=${() => this.go(k(t, .5))}
            >
              +
            </button>
            <button
              aria-label="Forward ${L(s / 2)}"
              title="Forward ${L(s / 2)}"
              @click=${() => this.go(zn(t, .5))}
            >
              ›
            </button>
          </span>
        </nav>
        ${this._renderSaved()}
      </div>
      ${this._compareWeather()}
      ${r ? x`<div class="focus-bar">
            <button class="back" @click=${() => this.focusOn(null)}>
              ‹ All charts
            </button>
            <span class="muted"
              >${z(e, r)} · Ctrl/⌘ + scroll or pinch to zoom,
              drag the time axis to pan</span
            >
          </div>` : w}
      ${this._renderLane()}
      ${this.entities ? w : x`<div class="row general-row">
            <header>
              <span class="name">General</span>
              <span class="muted lane-note"
                >${o.length ? "on no entity" : "drag or tap here for something on no entity, like a holiday"}</span
              >
              <button class="add-general" @click=${() => this.addGeneral()}>
                + Add annotation
              </button>
            </header>
            <annotation-chart
              lane
              entity-id=""
              .range=${t}
              .time=${c}
              .annotations=${o}
              .flash=${this._flash}
              .highlight=${this.highlightFor("")}
              @annotate=${this._onAnnotate}
              @edit-annotation=${this._onEdit}
              @edge-change=${this._onEdge}
            ></annotation-chart>
          </div>`}
      ${this._hint && !this.entities && i.length ? x`<div class="hint">
            ${Ni("info", x`<b>Drag across a chart</b> to annotate a range, or
                <b>tap</b> for a moment; tap an annotation to edit it. Hover, or
                press and hold on a phone, to read a value. Ctrl/⌘ + scroll or
                pinch to zoom; drag the time axis to pan.`, x`<button class="quiet" @click=${() => this._dismissHint()}>
                Got it
              </button>`)}
          </div>` : w}
      <div class="rows">
        ${this._renderEditor(i, n)}
        ${i.length ? i.map((i, s) => {
			let l = z(e, i);
			return x`<div
                class="row ${r ? "focused" : ""}"
                style="order: ${2 * s}"
              >
                <header>
                  ${this.entities ? w : x`<annotations-star
                        .hass=${e}
                        entity-id=${i}
                      ></annotations-star>`}
                  <span class="name">${l}</span>
                  ${ks(e, i) ? x`<span
                        class="muted waiting"
                        title="Home Assistant has no state for it yet (its integration may still be starting); its history is shown"
                        >waiting for the next reading</span
                      >` : w}
                  ${this._periodNote(i)} ${this._compareNote(i)}
                  ${this._barsToggle(i)} ${this._rowTools(i, l)}
                  ${this.entities || r ? w : x`<button
                        class="quiet remove"
                        aria-label="Remove ${l} from the graph"
                        @click=${() => this._removeEntity(i)}
                      >
                        ✕
                      </button>`}
                </header>
                <annotation-chart
                  entity-id=${i}
                  .range=${t}
                  .plotHeight=${this.plotFor(i)}
                  .points=${this._history[i] ?? []}
                  .ghost=${this._compare ? this._ghost[i] ?? [] : []}
                  .annotations=${a.filter((e) => e.entity_ids.includes(i))}
                  .general=${o}
                  .highlight=${this.highlightFor(i)}
                  .changes=${this._changesOf(i).filter(g)}
                  .names=${Object.fromEntries([...n, ...a.flatMap((e) => e.cost?.priced_by ?? [])].map((t) => [t, z(e, t)]))}
                  .unit=${B(e, i)}
                  .cumulative=${V(e, i)}
                  .rate=${this._bars(i)}
                  .color=${aa(ia(e, i), Jr(e) === "dark")}
                  .ghostName=${this._ghostName()}
                  .outdoor=${this._showOutdoor && !/°|^K$/.test(B(e, i)) ? this._outdoor?.points ?? [] : []}
                  .outdoorUnit=${this._outdoor?.unit ?? ""}
                  .unitPrice=${this._prices[i] ?? null}
                  .flash=${this._flash}
                  .time=${c}
                  @annotate=${this._onAnnotate}
                  @edit-annotation=${this._onEdit}
                  @range-request=${this._onRangeRequest}
                  @edge-change=${this._onEdge}
                  @show-entity=${(e) => this.showEntity(e.detail.entityId)}
                ></annotation-chart>
                ${this._resizeBar(i, l)}
              </div>`;
		}) : this._loading ? x`<div class="empty muted">Loading…</div>` : this._renderEmpty()}
        ${r ? n.filter((e) => e !== r).map((e) => this._renderStrip(e, a)) : w}
      </div>
      ${this.entities ? x`<div class="add card-add">
            ${i.length ? x`<button
                  class="add-annotation"
                  @click=${() => this._newAnnotation(i[0])}
                >
                  + Add annotation
                </button>` : w}
            <span class="muted"
              >Drag across a chart to annotate; Ctrl/⌘ + scroll or pinch to
              zoom.</span
            >
          </div>` : x`${this._adding ? x`<annotations-entity-picker
                  .hass=${e}
                  .shown=${n}
                  .annotated=${Gn(this._annotations)}
                  @add-entities=${(e) => this.addEntities(e.detail.ids)}
                  @clear-charts=${() => this.clearCharts()}
                  @close=${() => this._adding = !1}
                ></annotations-entity-picker>` : w}
            <div class="add">
              ${this._adding ? w : x`<button
                    class="add-entity"
                    @click=${() => this._openPicker()}
                  >
                    + Add entity
                  </button>`}
              ${this._renderViews()}
              ${i.length ? this._renderOpeners(!1) : w}
              ${i.length ? this._confirmClear ? x`<span class="confirm" role="alert"
                      >Remove all ${i.length} charts?
                      <button
                        class="confirm-clear"
                        @click=${() => {
			this._confirmClear = !1, this.clearCharts();
		}}
                      >
                        Remove
                      </button>
                      <button
                        class="quiet"
                        @click=${() => this._confirmClear = !1}
                      >
                        Keep
                      </button></span
                    >` : x`<button
                      class="quiet clear-charts"
                      title="Take every chart away (annotations are kept)"
                      @click=${() => this._confirmClear = !0}
                    >
                      Clear charts
                    </button>` : w}
              ${this._addError ? x`<span class="error" role="alert"
                    >${this._addError}</span
                  >` : w}
              <label class="muted toggle">
                <input
                  type="checkbox"
                  .checked=${this._showChanges}
                  @change=${(e) => {
			this._showChanges = e.target.checked, this._saveRows(), this._loadChanges();
		}}
                />
                Show unlabeled changes
              </label>
              ${this._showChanges ? this._legend() : w}
              ${this._renderGuessList(i)}
              ${i.length && !this._hint ? x`<button
                    class="quiet how-to"
                    @click=${() => this._hint = !0}
                  >
                    How to annotate
                  </button>` : w}
            </div>`} `;
	}
};
function js(e, t) {
	if (e.states[t]) return t;
	let n = t.toLowerCase(), r = Fr(e), i = r.filter((t) => z(e, t).toLowerCase() === n);
	if (i.length === 1) return i[0];
	let a = r.filter((t) => t.toLowerCase().includes(n) || z(e, t).toLowerCase().includes(n));
	return a.length === 1 ? a[0] : null;
}
function Ms(e, t) {
	let n = new Set(Fr(e)), r = [...t].filter((t) => n.has(t) && e.states[t]?.attributes.device_class !== "monetary"), i = r.filter((t) => V(e, t));
	return [...i, ...r.filter((e) => !i.includes(e))].slice(0, 4);
}
var Ns = "annotations.timeline.shown";
function Ps() {
	try {
		if (window.localStorage) return window.localStorage;
	} catch {}
	return window.sessionStorage;
}
function Fs() {
	try {
		let e = JSON.parse(Ps().getItem(Ns) ?? "[]");
		return Array.isArray(e) ? e.filter((e) => typeof e == "string") : [];
	} catch {
		return [];
	}
}
function Is(e) {
	try {
		Ps().setItem(Ns, JSON.stringify(e));
	} catch {}
}
var Ls = "annotations.timeline.period";
function Rs() {
	try {
		let e = JSON.parse(window.localStorage.getItem(Ls) ?? "null");
		if (e?.day === "today" || e?.day === "yesterday") return { day: e.day };
		if (typeof e?.last == "number" && e.last > 0) return { last: e.last };
	} catch {}
	return null;
}
function zs(e) {
	try {
		window.localStorage.setItem(Ls, JSON.stringify(e));
	} catch {}
}
var Bs = 6, Vs = "\0save", Hs = "annotations.timeline.rows", Us = "annotations.timeline.hint";
function Ws(e, t) {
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
					index: t % Bs,
					parts: e.parts,
					start_ms: e.start_ms,
					end_ms: e.end_ms
				}
			}), n[r.entity_id] = a.sort((e, t) => e.start_ms - t.start_ms);
		}
	}), n;
}
function Gs(e) {
	let t = Math.round(e / 36e5);
	return t >= 48 && t % 24 == 0 ? `${t / 24} d` : t >= 1 && Math.abs(e - t * 36e5) < 6e4 ? `${t} h` : L(e);
}
function Ks(e, t) {
	return Math.abs(e.to - t) < 9e4;
}
function qs(e, t) {
	let n = t >= e.from && t <= e.to + 3e5 ? t : e.to;
	return Math.floor(Math.min(n, t) / 6e4) * 6e4;
}
customElements.get("annotations-timeline") || customElements.define("annotations-timeline", As);
var Js = [
	["timeline", "Timeline"],
	["list", "List"],
	["totals", "Totals"],
	["library", "Library"],
	["prompts", "What was that?"],
	["settings", "Settings"]
], Ys = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			narrow: { type: Boolean },
			route: { attribute: !1 },
			_tab: { state: !0 },
			_pending: { state: !0 },
			_promptsOn: { state: !0 }
		};
	}
	constructor() {
		super(), this._optionsRead = !1, this._pendingReads = 0, this._synced = !1, this._recalled = () => this.requestUpdate(), this._link = "", this.narrow = !1, this._tab = "timeline", this._pending = 0, this._promptsOn = null;
	}
	get tabs() {
		let e = this._promptsOn === !0 || this._pending > 0 || !1;
		return Js.filter(([t]) => t !== "prompts" || e);
	}
	async _readOptions() {
		if (!this.hass) return;
		let e = await bn(this.hass).catch(() => null);
		this._promptsOn = e?.detect ?? null, await this._readPending();
		let t = this.hass.connection.subscribeEvents;
		t && !this._unsubscribe && t.call(this.hass.connection, (e) => {
			e?.data?.action === "pending" && this._readPending();
		}, Ht).then((e) => this._unsubscribe = e).catch(() => void 0);
	}
	async _readPending() {
		if (!this.hass) return;
		let e = ++this._pendingReads, t = await Yt(this.hass).catch(() => null);
		t && e === this._pendingReads && (this._pending = t.length);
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
    .queue {
      font: inherit;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      border-radius: 16px;
      padding: 4px 12px;
      min-height: 32px;
      cursor: pointer;
      background: var(--accent-color, #ff9800);
      color: #fff;
      font-weight: 500;
    }
    .queue .count {
      font-variant-numeric: tabular-nums;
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
    /* A phone: the six tabs fit on one line (none cut off at the edge). */
    @media (max-width: 480px) {
      header {
        padding: 0 4px;
      }
      [role="tablist"] {
        margin-left: 0;
        width: 100%;
        justify-content: space-between;
        overflow-x: visible;
      }
      [role="tab"] {
        padding: 8px 4px;
        min-height: 44px;
        font-size: 0.92em;
      }
    }
    main {
      max-width: 1200px;
      margin: 16px auto;
      background: var(--card-background-color, #fff);
      border-radius: var(--ha-card-border-radius, 12px);
      /* Clipped to the rounded corners, but not a scroll box: the
       * timeline's toolbar stays in view while the page scrolls. */
      overflow: clip;
    }
  `;
	}
	willUpdate() {
		this.style.colorScheme = Jr(this.hass), this.hass && Cs(this.hass);
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener(gs, this._recalled);
	}
	disconnectedCallback() {
		window.removeEventListener(gs, this._recalled), this._unsubscribe?.(), this._unsubscribe = void 0, this._optionsRead = !1, super.disconnectedCallback();
	}
	async _openLink() {
		let e = window.location.search;
		if (!e) {
			this._link = "";
			return;
		}
		if (e === this._link) return;
		this._link = e;
		let t = Qa(e, Date.now());
		if (!t) return;
		this._tab = "timeline", await this.updateComplete;
		let n = this.renderRoot.querySelector("annotations-timeline");
		if (n) {
			try {
				window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
			} catch {}
			if (t.annotation && this.hass) {
				let [e] = await Ut(this.hass, { annotation_id: t.annotation }).catch(() => []);
				e && await this._show(e);
			} else n.openLink(t);
		}
	}
	updated() {
		this._openLink(), this.hass && !this._optionsRead && (this._optionsRead = !0, this._readOptions()), this.tabs.some(([e]) => e === this._tab) || (this._tab = "timeline"), this.hass && !this._synced && (this._synced = !0, an(this.hass).catch(() => void 0));
	}
	_tabButton(e, t, n = 0) {
		let r = this._tab === e;
		return x`<button
      role="tab"
      id="tab-${e}"
      aria-selected=${r ? "true" : "false"}
      aria-controls="panel"
      tabindex=${r ? "0" : "-1"}
      @click=${() => this._tab = e}
    >
      ${t}
      ${n ? x`<span class="badge" aria-label="${n} waiting"
            >${n}</span
          >` : ""}
    </button>`;
	}
	async _tabKey(e) {
		let t = this.tabs, n = t.findIndex(([e]) => e === this._tab), r = e.key === "ArrowRight" ? (n + 1) % t.length : e.key === "ArrowLeft" ? (n - 1 + t.length) % t.length : e.key === "Home" ? 0 : e.key === "End" ? t.length - 1 : -1;
		r < 0 || (e.preventDefault(), this._tab = t[r][0], await this.updateComplete, this.renderRoot.querySelector(`#tab-${this._tab}`)?.focus());
	}
	async _show(e) {
		this._tab = "timeline", await this.updateComplete;
		let t = this.renderRoot.querySelector("annotations-timeline");
		if (!t) return;
		for (let n of e.entity_ids) t.showEntity(n);
		let n = e.end ?? e.start, r = Math.max(2 * O, (n - e.start) * 2);
		t.setRange({
			from: e.start - r,
			to: n + r
		}), t.edit(e);
	}
	async _showSpan(e) {
		this._tab = "timeline", await this.updateComplete;
		let t = this.renderRoot.querySelector("annotations-timeline");
		t && (t.showEntity(e.entity_id), t.setRange({
			from: e.start,
			to: e.end
		}));
	}
	_body() {
		let e = Os(this.hass);
		switch (this._tab) {
			case "prompts": return x`<annotations-prompts .hass=${e}></annotations-prompts>`;
			case "list": return x`<annotations-list
          .hass=${e}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-list>`;
			case "library": return x`<annotations-library
          .hass=${e}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-library>`;
			case "totals": return x`<annotations-totals
          .hass=${e}
          @show-span=${(e) => this._showSpan(e.detail)}
        ></annotations-totals>`;
			case "settings": return x`<annotations-settings
          .hass=${e}
          @options-changed=${(e) => this._promptsOn = e.detail.detect}
        ></annotations-settings>`;
			default: return x`<annotations-timeline
          sync-url
          .hass=${e}
        ></annotations-timeline>`;
		}
	}
	render() {
		return x`<header>
        ${this.narrow ? x`<ha-menu-button
              .hass=${this.hass}
              .narrow=${this.narrow}
            ></ha-menu-button>` : w}
        <h1>Annotations</h1>
        ${this._pending > 0 && this._tab !== "prompts" ? x`<button
              class="queue"
              title="Changes nobody has explained yet"
              @click=${() => this._tab = "prompts"}
            >
              What was that?
              <span class="count">${this._pending} to explain</span>
            </button>` : w}
        <div
          role="tablist"
          aria-label="Annotations"
          @keydown=${(e) => void this._tabKey(e)}
        >
          ${this.tabs.map(([e, t]) => this._tabButton(e, t, e === "prompts" ? this._pending : 0))}
        </div>
      </header>
      <main
        id="panel"
        role="tabpanel"
        aria-labelledby="tab-${this._tab}"
        @pending-count=${(e) => {
			this._pendingReads++, this._pending = e.detail.count;
		}}
      >
        ${this._body()}
      </main>`;
	}
};
customElements.get("annotations-panel") || customElements.define("annotations-panel", Ys);
// src/card.ts
var Xs = class extends T {
	constructor(...e) {
		super(...e), this._recalled = () => this.requestUpdate();
	}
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
		if (e.chart_height !== void 0 && Wa(e.chart_height) === null) throw Error("chart_height must be S, M, L, XL or a number of px");
		this._config = e;
	}
	getCardSize() {
		let e = Wa(this._config?.chart_height) ?? 76, t = Math.max(3, Math.ceil((e + 70) / 50));
		return 2 + (this._config?.entities?.length ?? 2) * t;
	}
	willUpdate() {
		this.style.colorScheme = Jr(this.hass), this.hass && Cs(this.hass, this._config?.entities ?? []);
	}
	connectedCallback() {
		super.connectedCallback(), window.addEventListener(gs, this._recalled);
	}
	disconnectedCallback() {
		window.removeEventListener(gs, this._recalled), super.disconnectedCallback();
	}
	render() {
		return x`<ha-card>
      ${this._config?.title ? x`<div class="header">${this._config.title}</div>` : ""}
      <annotations-timeline
        .hass=${Os(this.hass)}
        .entities=${this._config?.entities?.length ? this._config.entities : null}
        .hours=${this._config?.hours_to_show ?? 24}
        .chartHeight=${Wa(this._config?.chart_height)}
      ></annotations-timeline>
    </ha-card>`;
	}
};
customElements.get("annotations-card") || customElements.define("annotations-card", Xs);
var Zs = window;
Zs.customCards = Zs.customCards ?? [], Zs.customCards.some((e) => e.type === "annotations-card") || Zs.customCards.push({
	type: "annotations-card",
	name: "Annotations",
	description: "History with annotations as bands; drag to annotate."
});
// src/components/quick-annotate.ts
var Qs = "Add a label first.";
async function $s(e, t, n = Date.now()) {
	let r = M(e), i = (e, t, n) => [e, I(t, n, r)].filter((e) => e).join(" · ");
	if (/^(sensor|number|input_number)\./.test(t)) {
		for (let r of ec) {
			let a = await tc(e, t, n - r, n, i);
			if (a) return a;
		}
		return null;
	}
	let a = e.states[t]?.last_changed, o = a ? Date.parse(a) : NaN;
	if (!Number.isFinite(o)) return null;
	let s = e.states[t]?.state;
	return {
		start: o,
		end: null,
		amount: null,
		text: `${s ? `${s} since ` : ""}${F(o, r)}`
	};
}
var ec = [216e5, 1728e5];
async function tc(e, t, n, r, i) {
	let a = B(e, t);
	try {
		let o = [...await fn(e, t, n, r, 50)].sort((e, t) => t.end_ms - e.end_ms)[0];
		if (o) {
			let n = o.amount ?? o.change ?? null, r = o.end_ms > o.start_ms ? o.end_ms : null, s = q(o, a, e.locale?.language), c = await nc(e, t, n, o.start_ms, r);
			return {
				start: o.start_ms,
				end: r,
				amount: n,
				text: i(s && s + c, o.start_ms, r)
			};
		}
	} catch {}
	try {
		let o = ac((await sn(e, [t], n, r))[t] ?? [], V(e, t));
		if (o) {
			let n = V(e, t) ? H(o.amount, a, e.locale?.language) : `${o.amount > 0 ? "+" : "−"}${H(Math.abs(o.amount), a, e.locale?.language)}`, r = V(e, t) ? await nc(e, t, o.amount, o.start, o.end) : "";
			return {
				...o,
				text: i(n + r, o.start, o.end)
			};
		}
	} catch {}
	return null;
}
async function nc(e, t, n, r, i) {
	if (n == null || n <= 0 || i === null) return "";
	try {
		let [a] = await Cn(e, [{
			entity_id: t,
			amount: n,
			start_ms: r,
			end_ms: i
		}]);
		return Xr(a, e.locale?.language);
	} catch {
		return "";
	}
}
var rc = 6e5, ic = 36e5;
function ac(e, t) {
	let n = e.length - 1;
	if (t) {
		let t = [];
		for (let n = 1; n < e.length; n++) e[n][1] > e[n - 1][1] && t.push(n);
		if (!t.length) return null;
		let n = t.length - 1, r = t[n], i = e[r][0];
		for (; n > 0 && e[t[n]][0] - e[t[n - 1]][0] <= rc && i - e[t[n - 1]][0] <= ic;) n--;
		let a = t[n], o = e[a - 1], s = e[a][0] - o[0] <= rc ? o[0] : e[a][0], c = Math.round((e[r][1] - o[1]) * 1e3) / 1e3;
		return c > 0 ? {
			start: s,
			end: i,
			amount: c
		} : null;
	}
	for (; n > 0 && e[n][1] === e[n - 1][1];) n--;
	return n <= 0 ? null : {
		start: e[n][0],
		end: null,
		amount: Math.round((e[n][1] - e[n - 1][1]) * 1e3) / 1e3
	};
}
var oc = class extends T {
	static {
		this.properties = {
			entityId: { attribute: !1 },
			label: { attribute: !1 },
			_when: { state: !0 },
			_last: { state: !0 },
			_start: { state: !0 },
			_end: { state: !0 },
			_labels: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_note: { state: !0 },
			_tags: { state: !0 }
		};
	}
	get hass() {
		return Os(this._hass);
	}
	set hass(e) {
		let t = this._hass;
		this._hass = e, this.requestUpdate("hass", t);
	}
	constructor() {
		super(), this._onContext = () => this.requestUpdate(), this.entityId = null, this.label = "", this._when = "now", this._last = void 0;
		let e = Math.floor(Date.now() / 6e4) * 6e4;
		this._start = e - 18e5, this._end = e, this._labels = [], this._busy = !1, this._error = "", this._note = "", this._tags = "";
	}
	static {
		this.styles = [G, o`
      dialog {
        width: min(420px, calc(100vw - 24px));
        box-sizing: border-box;
        border: none;
        border-radius: var(--ha-dialog-border-radius, 24px);
        padding: 20px;
        background: var(
          --ha-dialog-surface-background,
          var(--card-background-color, #fff)
        );
        color: var(--primary-text-color, #222);
        font-family: var(--ha-font-family-body, Roboto, sans-serif);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35);
        /* Within what a phone shows (not under its browser's bars), and
         * scrolled inside. */
        max-height: calc(100dvh - 24px);
        overflow: auto;
      }
      dialog::backdrop {
        background: rgba(0, 0, 0, 0.4);
      }
      h2 {
        margin: 0 0 12px;
        font-size: 1.25em;
        font-weight: 400;
      }
      form {
        display: grid;
        /* No field (a date and time) widens the dialog past the screen. */
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
      }
      label.field {
        display: grid;
        gap: 4px;
        font-size: 0.9em;
      }
      fieldset {
        border: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 6px;
      }
      legend {
        font-size: 0.9em;
        padding: 0 0 4px;
      }
      .choice {
        display: flex;
        gap: 6px;
        align-items: baseline;
      }
      /* From and To side by side, or one under the other on a phone. */
      .range {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 13em), 1fr));
        gap: 6px;
      }
      .range input {
        min-width: 0;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      /* Save and Cancel kept in view at the dialog's foot while the form
       * scrolls under them on a short screen. */
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin: 4px -20px -20px;
        padding: 8px 20px 20px;
        position: sticky;
        bottom: 0;
        z-index: 1;
        background: var(
          --ha-dialog-surface-background,
          var(--card-background-color, #fff)
        );
      }
      .spacer {
        flex: 1;
      }
      a {
        color: var(--primary-color, #03a9f4);
        font-size: 0.9em;
      }
      input,
      textarea {
        width: 100%;
      }
      input[type="radio"] {
        width: auto;
      }
      .on-row {
        display: flex;
        align-items: flex-end;
        gap: 4px;
      }
      .on-row .field {
        flex: 1;
      }
      select {
        width: 100%;
        font: inherit;
      }
    `];
	}
	async show() {
		await this.updateComplete, this.renderRoot.querySelector("dialog")?.showModal?.(), this.renderRoot.querySelector("input[name=label]")?.focus();
		let e = this.hass;
		e && (window.addEventListener(X, this._onContext), window.addEventListener(gs, this._onContext), Cs(e, this.entityId ? [this.entityId] : []), Q(e).catch(() => void 0), await this._loadFor());
	}
	disconnectedCallback() {
		window.removeEventListener(X, this._onContext), window.removeEventListener(gs, this._onContext), super.disconnectedCallback();
	}
	async choose(e) {
		e !== this.entityId && (this.entityId = e, this._last = void 0, this._when === "last" && (this._when = "now"), await this._loadFor());
	}
	async _loadFor() {
		let e = this.hass;
		e && (Promise.all([qt(e), this.entityId ? Ut(e, {
			entity_ids: [this.entityId],
			limit: 200
		}) : Promise.resolve([])]).then(([t, n]) => this._labels = t.uses.length ? ja(t.uses, this.entityId ? [this.entityId] : [], (t) => ia(e, t)) : Aa(t.labels, n).filter((e) => e.length <= 30).slice(0, 6)).catch(() => void 0), this.entityId ? (this._last = await $s(e, this.entityId).catch(() => null), this._when === "now" && this._last?.amount != null && Date.now() - (this._last.end ?? this._last.start) <= 9e5 && (this._when = "last")) : this._last = null);
	}
	close() {
		this.renderRoot.querySelector("dialog")?.close?.(), this.remove();
	}
	span(e = Date.now()) {
		return this._when === "last" && this._last ? {
			start: this._last.start,
			end: this._last.end,
			amount: this._last.amount
		} : this._when === "range" ? {
			start: Math.min(this._start, this._end),
			end: Math.max(this._start, this._end),
			amount: null
		} : {
			start: Math.floor(e / 6e4) * 6e4,
			end: null,
			amount: null
		};
	}
	async save() {
		let e = this.hass;
		if (!e) return;
		let t = this.label.trim();
		if (!t) this._error = Qs;
		else {
			this._busy = !0, this._error = "";
			try {
				let { start: n, end: r, amount: i } = this.span();
				await Gt(e, {
					start: n,
					end: r,
					label: t,
					note: this._note,
					tags: Vr(this._tags),
					entity_ids: this.entityId ? [this.entityId] : [],
					amount: i
				}), cc(`Annotated “${t}”`), this.close();
			} catch (e) {
				this._error = e?.message ?? "Couldn't save.";
			} finally {
				this._busy = !1;
			}
		}
	}
	_panelLink() {
		let { start: e, end: t } = this.span();
		return to({
			entity: this.entityId,
			start: e,
			end: t,
			create: !0,
			label: this.label.trim(),
			note: this._note
		});
	}
	_openPanel(e) {
		e.preventDefault();
		let t = this._panelLink();
		this.close(), sc(t);
	}
	updated() {
		let e = this.renderRoot.querySelector("select[name=entity]");
		e && (e.value = this.entityId ?? "");
	}
	_renderOn(e) {
		let t = Object.values(e.states).filter((e) => ut(e)).map((e) => e.entity_id);
		this.entityId && !t.includes(this.entityId) && t.push(this.entityId);
		let n = et(e, t, Vo());
		return x`<div class="on-row">
      <label class="field on"
        >On
        <select
          name="entity"
          aria-label="On"
          @change=${(e) => void this.choose(e.target.value || null)}
        >
          <option value="" ?selected=${!this.entityId}>
            No entity (a general annotation)
          </option>
          ${n.map((t) => x`<optgroup label=${t.title}>
                ${t.ids.map((n) => x`<option value=${n} ?selected=${n === this.entityId}>
                      ${t.group === "favourite" ? "★ " : ""}${z(e, n)}
                    </option>`)}
              </optgroup>`)}
        </select>
      </label>
      ${this.entityId ? x`<annotations-star
            .hass=${e}
            entity-id=${this.entityId}
          ></annotations-star>` : w}
    </div>`;
	}
	render() {
		let e = this.hass;
		if (!e) return w;
		let t = this.entityId ? z(e, this.entityId) : null, n = this._last;
		return x`<dialog
      aria-labelledby="title"
      @cancel=${(e) => {
			e.preventDefault(), this.close();
		}}
      @click=${(e) => {
			e.target === e.currentTarget && this.close();
		}}
    >
      <h2 id="title">
        ${t ? `Annotate ${t}` : "Add a general annotation"}
      </h2>
      <form
        @submit=${(e) => {
			e.preventDefault(), this.save();
		}}
      >
        <label class="field"
          >What happened?
          <input
            name="label"
            aria-label="What happened?"
            placeholder="e.g. Shower"
            maxlength="64"
            autocomplete="off"
            aria-invalid=${this._error === Qs ? "true" : "false"}
            .value=${this.label}
            @input=${(e) => {
			this.label = e.target.value, this._error === Qs && (this._error = "");
		}}
          />
        </label>
        ${this._error === Qs ? x`<div class="error field-error" role="alert">${Qs}</div>` : w}
        ${this._labels.length ? x`<div class="chips">
              ${this._labels.map((e) => x`<button
                    type="button"
                    class="chip"
                    @click=${() => this.label = e}
                  >
                    ${e}
                  </button>`)}
            </div>` : w}
        ${this._renderOn(e)}
        <fieldset>
          <legend class="muted">When</legend>
          <label class="choice"
            ><input
              type="radio"
              name="when"
              value="now"
              .checked=${this._when === "now"}
              @change=${() => this._when = "now"}
            />Now</label
          >
          ${this.entityId ? x`<label class="choice"
                ><input
                  type="radio"
                  name="when"
                  value="last"
                  ?disabled=${!n}
                  .checked=${this._when === "last"}
                  @change=${() => this._when = "last"}
                />Its last change
                <span class="muted last"
                  >${n === void 0 ? "looking…" : n ? n.text : "none found"}</span
                ></label
              >` : w}
          <label class="choice"
            ><input
              type="radio"
              name="when"
              value="range"
              .checked=${this._when === "range"}
              @change=${() => this._when = "range"}
            />A time range</label
          >
          ${this._when === "range" ? x`<div class="range">
                <label class="field"
                  >From
                  <input
                    type="datetime-local"
                    name="start"
                    aria-label="From"
                    .value=${Hr(this._start)}
                    @change=${(e) => {
			let t = Ur(e.target.value);
			t !== null && (this._start = t);
		}}
                /></label>
                <label class="field"
                  >To
                  <input
                    type="datetime-local"
                    name="end"
                    aria-label="To"
                    .value=${Hr(this._end)}
                    @change=${(e) => {
			let t = Ur(e.target.value);
			t !== null && (this._end = t);
		}}
                /></label>
              </div>` : w}
        </fieldset>
        <label class="field"
          >Note
          <textarea
            name="note"
            aria-label="Note"
            rows="2"
            .value=${this._note}
            @input=${(e) => this._note = e.target.value}
          ></textarea>
        </label>
        <label class="field"
          >Tags
          <input
            name="tags"
            aria-label="Tags"
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e) => this._tags = e.target.value}
          />
        </label>
        ${this._error && this._error !== Qs ? x`<div class="error" role="alert">${this._error}</div>` : w}
        <div class="actions">
          <button class="primary" type="submit" ?disabled=${this._busy}>
            Save
          </button>
          <button type="button" class="quiet" @click=${() => this.close()}>
            Cancel
          </button>
          <span class="spacer"></span>
          <a
            href=${this._panelLink()}
            @click=${(e) => this._openPanel(e)}
            title="Open the Annotations panel on this, to see its chart"
            >Open in Annotations</a
          >
        </div>
      </form>
    </dialog>`;
	}
};
function sc(e) {
	window.history.pushState(null, "", e), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
function cc(e) {
	document.querySelector("home-assistant")?.dispatchEvent(new CustomEvent("hass-notification", {
		detail: { message: e },
		bubbles: !0,
		composed: !0
	}));
}
customElements.get("annotations-quick-annotate") || customElements.define("annotations-quick-annotate", oc);
function lc(e, t, n = "") {
	let r = document.createElement("annotations-quick-annotate");
	return r.hass = e, r.entityId = t, r.label = n, document.body.appendChild(r), r.show(), r;
}
// src/features.ts
var uc = "annotations-annotate-feature", dc = "annotations-annotate-card", fc = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			context: { attribute: !1 },
			_config: { state: !0 }
		};
	}
	static getStubConfig() {
		return { type: `custom:${uc}` };
	}
	setConfig(e) {
		if (!e) throw Error("Invalid configuration");
		this._config = e;
	}
	static {
		this.styles = o`
    :host {
      display: block;
      height: var(--feature-height, 42px);
    }
    button {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      font: inherit;
      font-weight: 500;
      color: var(--primary-text-color);
      background: color-mix(
        in srgb,
        var(--feature-color, var(--primary-color, #03a9f4)) 20%,
        transparent
      );
      border: none;
      border-radius: var(--feature-border-radius, 12px);
      cursor: pointer;
      touch-action: manipulation;
    }
    button:focus-visible {
      outline: 2px solid var(--feature-color, var(--primary-color, #03a9f4));
    }
    ha-icon {
      --mdc-icon-size: 20px;
    }
  `;
	}
	_open(e) {
		e.stopPropagation(), this.hass && lc(this.hass, this.context?.entity_id ?? null, this._config?.label ?? "");
	}
	render() {
		let e = this.context?.entity_id, t = this.hass && e ? z(this.hass, e) : "";
		return x`<button
      aria-label=${t ? `Annotate ${t}` : "Annotate"}
      @click=${this._open}
    >
      <ha-icon icon="mdi:tag-plus-outline"></ha-icon>
      Annotate
    </button>`;
	}
}, pc = class extends T {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_config: { state: !0 }
		};
	}
	static getStubConfig() {
		return { type: `custom:${dc}` };
	}
	setConfig(e) {
		if (!e) throw Error("Invalid configuration");
		if (e.entity && typeof e.entity != "string") throw Error("entity must be an entity id");
		this._config = e;
	}
	getCardSize() {
		return 1;
	}
	getGridOptions() {
		return {
			columns: 6,
			rows: 1,
			min_columns: 3,
			min_rows: 1
		};
	}
	static {
		this.styles = o`
    ha-card {
      height: 100%;
      box-sizing: border-box;
    }
    button {
      width: 100%;
      height: 100%;
      min-height: 56px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      font: inherit;
      color: var(--primary-text-color);
      background: none;
      border: none;
      border-radius: var(--ha-card-border-radius, 12px);
      cursor: pointer;
      text-align: left;
    }
    button:focus-visible {
      outline: 2px solid var(--primary-color, #03a9f4);
    }
    ha-icon {
      color: var(--primary-color, #03a9f4);
    }
    .what {
      display: grid;
    }
    .sub {
      font-size: 0.85em;
      color: var(--secondary-text-color);
    }
  `;
	}
	render() {
		let e = this.hass, t = this._config;
		if (!e || !t) return w;
		let n = t.entity ?? null, r = t.name ?? (n ? z(e, n) : "Something happened");
		return x`<ha-card>
      <button
        aria-label="Annotate ${r}"
        @click=${() => lc(e, n, t.label ?? "")}
      >
        <ha-icon icon=${t.icon ?? "mdi:tag-plus-outline"}></ha-icon>
        <span class="what"
          ><span>${r}</span
          ><span class="sub"
            >${n ? "Annotate" : "Add a general annotation"}</span
          ></span
        >
      </button>
    </ha-card>`;
	}
};
customElements.get("annotations-annotate-feature") || customElements.define(uc, fc), customElements.get("annotations-annotate-card") || customElements.define(dc, pc);
function mc(e = window) {
	let t = e.customCardFeatures ??= [];
	t.some((e) => e.type === "annotations-annotate-feature") || t.push({
		type: uc,
		name: "Annotate",
		configurable: !1,
		isSupported: (e, t) => !!t?.entity_id,
		supported: (e) => !!e
	});
	let n = e.customCards ??= [];
	n.some((e) => e.type === "annotations-annotate-card") || n.push({
		type: dc,
		name: "Annotate button",
		description: "One button to annotate an entity (or add a general annotation) from any dashboard."
	});
}
mc();
