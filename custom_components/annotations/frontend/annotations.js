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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: ee, getOwnPropertySymbols: te, getPrototypeOf: ne } = Object, f = globalThis, re = f.trustedTypes, ie = re ? re.emptyScript : "", ae = f.reactiveElementPolyfillSupport, p = (e, t) => e, m = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ie : null;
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
}, h = (e, t) => !l(e, t), oe = {
	attribute: !0,
	type: String,
	converter: m,
	reflect: !1,
	useDefault: !1,
	hasChanged: h
};
Symbol.metadata ??= Symbol("metadata"), f.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var g = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = oe) {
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
		return this.elementProperties.get(e) ?? oe;
	}
	static _$Ei() {
		if (this.hasOwnProperty(p("elementProperties"))) return;
		let e = ne(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(p("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(p("properties"))) {
			let e = this.properties, t = [...ee(e), ...te(e)];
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
			let i = (n.converter?.toAttribute === void 0 ? m : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? m : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? h)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
g.elementStyles = [], g.shadowRootOptions = { mode: "open" }, g[p("elementProperties")] = /* @__PURE__ */ new Map(), g[p("finalized")] = /* @__PURE__ */ new Map(), ae?.({ ReactiveElement: g }), (f.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var _ = globalThis, v = (e) => e, y = _.trustedTypes, se = y ? y.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, ce = "$lit$", b = `lit$${Math.random().toFixed(9).slice(2)}$`, le = "?" + b, ue = `<${le}>`, x = document, S = () => x.createComment(""), C = (e) => e === null || typeof e != "object" && typeof e != "function", w = Array.isArray, de = (e) => w(e) || typeof e?.[Symbol.iterator] == "function", T = "[ 	\n\f\r]", E = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, D = /-->/g, fe = />/g, O = RegExp(`>|${T}(?:([^\\s"'>=/]+)(${T}*=${T}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), pe = /'/g, k = /"/g, me = /^(?:script|style|textarea|title)$/i, he = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), A = he(1), j = he(2), M = Symbol.for("lit-noChange"), N = Symbol.for("lit-nothing"), ge = /* @__PURE__ */ new WeakMap(), P = x.createTreeWalker(x, 129);
function _e(e, t) {
	if (!w(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return se === void 0 ? t : se.createHTML(t);
}
var ve = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = E;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === E ? c[1] === "!--" ? o = D : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = O) : (me.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = O) : o = fe : o === O ? c[0] === ">" ? (o = i ?? E, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? O : c[3] === "\"" ? k : pe) : o === k || o === pe ? o = O : o === D || o === fe ? o = E : (o = O, i = void 0);
		let d = o === O && e[t + 1].startsWith("/>") ? " " : "";
		a += o === E ? n + ue : l >= 0 ? (r.push(s), n.slice(0, l) + ce + n.slice(l) + b + d) : n + b + (l === -2 ? t : d);
	}
	return [_e(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, F = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = ve(t, n);
		if (this.el = e.createElement(l, r), P.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = P.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(ce)) {
					let t = u[o++], n = i.getAttribute(e).split(b), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? be : r[1] === "?" ? xe : r[1] === "@" ? Se : R
					}), i.removeAttribute(e);
				} else e.startsWith(b) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (me.test(i.tagName)) {
					let e = i.textContent.split(b), t = e.length - 1;
					if (t > 0) {
						i.textContent = y ? y.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], S()), P.nextNode(), c.push({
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
function I(e, t, n = e, r) {
	if (t === M) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = C(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = I(e, i._$AS(e, t.values), i, r)), t;
}
var ye = class {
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
		P.currentNode = r;
		let i = P.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new L(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Ce(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = P.nextNode(), a++);
		}
		return P.currentNode = x, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, L = class e {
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
		e = I(this, e, t), C(e) ? e === N || e == null || e === "" ? (this._$AH !== N && this._$AR(), this._$AH = N) : e !== this._$AH && e !== M && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? de(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== N && C(this._$AH) ? this._$AA.nextSibling.data = e : this.T(x.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = F.createElement(_e(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new ye(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = ge.get(e.strings);
		return t === void 0 && ge.set(e.strings, t = new F(e)), t;
	}
	k(t) {
		w(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(S()), this.O(S()), this, this.options)) : r = n[i], r._$AI(a), i++;
		i < n.length && (this._$AR(r && r._$AB.nextSibling, i), n.length = i);
	}
	_$AR(e = this._$AA.nextSibling, t) {
		for (this._$AP?.(!1, !0, t); e !== this._$AB;) {
			let t = v(e).nextSibling;
			v(e).remove(), e = t;
		}
	}
	setConnected(e) {
		this._$AM === void 0 && (this._$Cv = e, this._$AP?.(e));
	}
}, R = class {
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
		if (i === void 0) e = I(this, e, t, 0), a = !C(e) || e !== this._$AH && e !== M, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = I(this, r[n + o], t, o), s === M && (s = this._$AH[o]), a ||= !C(s) || s !== this._$AH[o], s === N ? e = N : e !== N && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === N ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, be = class extends R {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === N ? void 0 : e;
	}
}, xe = class extends R {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== N);
	}
}, Se = class extends R {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = I(this, e, t, 0) ?? N) === M) return;
		let n = this._$AH, r = e === N && n !== N || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== N && (n === N || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Ce = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		I(this, e);
	}
}, we = _.litHtmlPolyfillSupport;
we?.(F, L), (_.litHtmlVersions ??= []).push("3.3.3");
var Te = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new L(t.insertBefore(S(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, z = globalThis, B = class extends g {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Te(t, this.renderRoot, this.renderOptions);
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
B._$litElement$ = !0, B.finalized = !0, z.litElementHydrateSupport?.({ LitElement: B });
var Ee = z.litElementPolyfillSupport;
Ee?.({ LitElement: B }), (z.litElementVersions ??= []).push("4.2.2");
// src/lib/api.ts
var V = "annotations", H = `${V}_changed`;
function U(e, t) {
	return e.connection.sendMessagePromise(t);
}
async function W(e, t = {}) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return (await U(e, {
		type: `${V}/list`,
		...n
	})).annotations ?? [];
}
function De(e) {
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
async function Oe(e, t) {
	return (t.id ? await U(e, {
		type: `${V}/update`,
		annotation_id: t.id,
		...De(t)
	}) : await U(e, {
		type: `${V}/create`,
		...De(t)
	})).annotation;
}
function ke(e, t) {
	return U(e, {
		type: `${V}/delete`,
		annotation_id: t
	});
}
async function Ae(e) {
	let t = await U(e, { type: `${V}/labels` });
	return {
		labels: t.labels ?? [],
		tags: t.tags ?? []
	};
}
async function je(e, t, n, r) {
	return (await U(e, {
		type: `${V}/propose`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).spans ?? [];
}
async function Me(e) {
	return (await U(e, { type: `${V}/pending` })).pending ?? [];
}
function Ne(e, t, n) {
	return U(e, {
		type: `${V}/answer`,
		pending_id: t,
		label: n.trim()
	});
}
function Pe(e, t) {
	return U(e, {
		type: `${V}/dismiss`,
		pending_id: t
	});
}
async function Fe(e) {
	return (await U(e, { type: `${V}/watched` })).watched ?? [];
}
async function Ie(e, t, n) {
	return (await U(e, {
		type: `${V}/set_watched`,
		entity_id: t,
		...n
	})).watched ?? [];
}
async function Le(e, t) {
	return (await U(e, {
		type: `${V}/import`,
		items: t
	})).result;
}
async function Re(e, t, n) {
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
async function ze(e, t, n, r) {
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
async function Be(e) {
	return (await U(e, { type: `${V}/library` })).library ?? {
		known: [],
		starters: []
	};
}
async function Ve(e, t, n, r, i) {
	let a = {
		type: `${V}/suggest`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: r === null ? null : Math.round(r)
	};
	return i != null && (a.amount = i), (await U(e, a)).suggestions ?? [];
}
async function He(e, t, n, r) {
	return (await U(e, {
		type: `${V}/changes`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).changes ?? [];
}
async function Ue(e, t, n, r) {
	return (await U(e, {
		type: `${V}/rename_label`,
		label: t,
		new_label: n,
		...r ? { entity_id: r } : {}
	})).renamed ?? 0;
}
async function We(e, t, n, r) {
	await U(e, {
		type: `${V}/forget`,
		entity_id: t,
		label: n,
		forgotten: r
	});
}
// src/lib/format.ts
function G(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function Ge(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function Ke(e, t) {
	let n = e.states[t]?.attributes.state_class;
	return n === "total" || n === "total_increasing";
}
function qe(e) {
	return Object.values(e.states).filter((e) => /^(sensor|number|input_number)\./.test(e.entity_id) && e.state !== "" && Number.isFinite(Number(e.state))).map((e) => e.entity_id).sort();
}
function Je(e, t) {
	let n = Math.round(e * 100) / 100;
	return t ? `${n} ${t}` : `${n}`;
}
function Ye(e, t, n) {
	return new Date(e).toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: n
	});
}
function K(e, t, n, r) {
	let i = new Date(e).toLocaleDateString(n, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: r
	}), a = Ye(e, n, r);
	return t === null || t <= e ? `${i}, ${a}` : `${i}, ${a}–${new Date(e).toDateString() === new Date(t).toDateString() ? Ye(t, n, r) : K(t, null, n, r)}`;
}
function Xe(e, t) {
	let n;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n;
}
function Ze(e, t, n) {
	let r = Xe(e, t), i = Xe(e, n);
	return r === void 0 || i === void 0 || i < r ? null : Math.round((i - r) * 1e3) / 1e3;
}
function Qe(e) {
	let t = /* @__PURE__ */ new Set(), n = [];
	for (let r of e.split(",")) {
		let e = r.trim().replace(/\s+/g, " ");
		e && !t.has(e.toLowerCase()) && (t.add(e.toLowerCase()), n.push(e));
	}
	return n;
}
function $e(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}T${n(t.getHours())}:${n(t.getMinutes())}`;
}
function et(e) {
	if (!e) return null;
	let t = new Date(e).getTime();
	return Number.isFinite(t) ? t : null;
}
function tt(e, t) {
	return t === "W" && Math.abs(e) >= 1e3 ? `${(e / 1e3).toFixed(1)} kW` : `${Math.round(e)} ${t}`.trim();
}
// src/lib/timeline.ts
var q = 36e5, nt = [
	{
		label: "6 h",
		ms: 6 * q
	},
	{
		label: "24 h",
		ms: 24 * q
	},
	{
		label: "7 d",
		ms: 168 * q
	},
	{
		label: "30 d",
		ms: 720 * q
	}
], rt = 6e5, it = 8784 * q;
function at(e, t, n) {
	let r = e.to - e.from, i = Math.min(it, Math.max(rt, r * t)), a = n ?? e.from + r / 2, o = a - i * ((a - e.from) / r);
	return {
		from: o,
		to: o + i
	};
}
function ot(e, t) {
	let n = (e.to - e.from) * t;
	return {
		from: e.from + n,
		to: e.to + n
	};
}
function J(e, t) {
	return {
		from: t - e,
		to: t
	};
}
var Y = (e, t, n) => (e - t.from) / Math.max(1, t.to - t.from) * n, st = (e, t, n) => t.from + e / Math.max(1, n) * (t.to - t.from);
function ct(e, t, n, r, i = 4) {
	let a = Math.max(0, Math.min(r, Math.min(e, t))), o = Math.max(0, Math.min(r, Math.max(e, t))), s = Math.round(st(a, n, r));
	return o - a < i ? {
		start: s,
		end: null
	} : {
		start: s,
		end: Math.round(st(o, n, r))
	};
}
function lt(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start - t.start)) for (let e of n.entity_ids) t.includes(e) || t.push(e);
	return t;
}
function ut(e, t, n) {
	return [...e, ...t.filter((t) => !e.includes(t))].filter((e) => !n.includes(e));
}
var dt = [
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
	return dt[Math.abs(t) % dt.length];
}
function ft(e, t) {
	let n = [];
	for (let r of e) r[0] <= t.to && n.push(r);
	let r = n.filter(([e]) => e >= t.from), i = n.filter(([e]) => e < t.from).pop();
	return i ? [i, ...r] : r;
}
function pt(e, t, n, r = 4) {
	let i = ft(e, t);
	if (!i.length) return null;
	let a = i.map(([, e]) => e), o = Math.min(...a), s = Math.max(...a);
	return (e) => s === o ? n / 2 : Math.round((r + (1 - (e - o) / (s - o)) * (n - 2 * r)) * 10) / 10;
}
function mt(e, t, n, r, i = 4) {
	let a = ft(e, t), o = pt(e, t, r, i);
	if (!a.length || !o) return "";
	let s = "";
	for (let [e, r] of a) {
		let i = Math.round(Math.max(0, Y(e, t, n)) * 10) / 10;
		s += s ? `H${i}V${o(r)}` : `M${i} ${o(r)}`;
	}
	return `${s}H${n}`;
}
function ht(e) {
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
`, gt = class extends B {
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
		this.hass && (this._items = await W(this.hass, {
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
                        · ${K(t.start, t.end, e.locale?.language)}
                        ${t.entity_ids.length ? `· ${t.entity_ids.map((t) => G(e, t)).join(", ")}` : ""}
                        ${t.tags.length ? `· #${t.tags.join(" #")}` : ""}
                      </span>
                    </span>
                  </li>`)}
            </ul>` : A`<div class="empty muted">No annotations match.</div>`}` : N;
	}
};
customElements.get("annotations-list") || customElements.define("annotations-list", gt);
// src/components/annotations-prompts.ts
var _t = class extends B {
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
			e && e.call(this.hass.connection, () => void this.refresh(), H).then((e) => this._unsubscribe = e).catch(() => void 0);
		}
	}
	async refresh() {
		if (this.hass) {
			try {
				this._items = await Me(this.hass), this._error = "";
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
		return !this.hass || !t.trim() ? Promise.resolve() : this._act(e, () => Ne(this.hass, e, t));
	}
	dismiss(e) {
		return this.hass ? this._act(e, () => Pe(this.hass, e)) : Promise.resolve();
	}
	_renderItem(e) {
		let t = this._busy.has(e.id), n = e.suggestions[0];
		return A`<div class="item" data-id=${e.id}>
      <div class="what">${e.description}</div>
      ${n && n.confidence >= .1 ? A`<div class="guess muted">
            Looks like:
            ${e.suggestions.map((e) => `${e.source === "typical" ? "maybe " : ""}${e.label} (${Math.round(e.confidence * 100)}%)`).join(", ")}
            ${n.why ? A`<div class="why">${n.why}</div>` : N}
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
customElements.get("annotations-prompts") || customElements.define("annotations-prompts", _t);
// src/components/annotations-settings.ts
var vt = class extends B {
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
		this.hass && (this._watched = await Fe(this.hass));
	}
	async _set(e, t) {
		this.hass && (this._watched = await Ie(this.hass, e, t));
	}
	async importDatapoints() {
		if (this.hass) {
			this._busy = !0, this._import = "Reading Data Points notes…";
			try {
				let e = await Re(this.hass, /* @__PURE__ */ new Date(0), new Date(Date.now() + 864e5));
				if (e === null) {
					this._import = "Data Points is not installed, so there is nothing to import.";
					return;
				}
				let { items: t, without_entities: n } = ht(e), r = t.length ? await Le(this.hass, t) : {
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
                      <td>${G(e, n.entity_id)}</td>
                      <td>
                        <input
                          type="checkbox"
                          aria-label="Ask about ${G(e, n.entity_id)}"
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
                          aria-label="Smallest change for ${G(e, n.entity_id)}"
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
customElements.get("annotations-settings") || customElements.define("annotations-settings", vt);
// src/components/annotations-library.ts
var yt = {
	gas: "Gas",
	water: "Water",
	electricity: "Electricity"
}, bt = class extends B {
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
		this.styles = [Z, o`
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
			this._unsubscribe = await e.call(this.hass.connection, () => void this.reload(), H);
		} catch {}
	}
	updated() {
		this.hass && !this._loaded && (this._loaded = !0, this.reload(), this._subscribe());
	}
	async reload() {
		if (this.hass) try {
			this._library = await Be(this.hass), this._error = "";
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
				let t = await Ue(this.hass, e.label, n, e.entity_id);
				this._message = `${t} annotation${t === 1 ? "" : "s"} now labelled “${n}”.`;
			} catch (e) {
				this._error = e?.message ?? String(e);
			}
			await this.reload();
		}
	}
	async forget(e, t) {
		this.hass && (await We(this.hass, e.entity_id, e.label, t), this._message = t ? `“${e.label}” won't be suggested for ${G(this.hass, e.entity_id)}. Its annotations are kept.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	async _show(e) {
		if (!this.hass) return;
		let [t] = await W(this.hass, {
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
		return A`<tr class=${e.forgotten ? "forgotten" : ""} data-key=${r}>
      <td class="count">×${e.count}</td>
      <td>
        ${this._renaming === r ? A`<input
              name="rename"
              aria-label="New label"
              .value=${e.label}
              @keydown=${(t) => {
			t.key === "Enter" && this.rename(e, t.target.value), t.key === "Escape" && (this._renaming = "");
		}}
              @blur=${(t) => void this.rename(e, t.target.value)}
            />` : A`<span class="label">${e.label}</span>`}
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
          ${i.length ? A`<select
                aria-label="Merge ${e.label} into"
                @change=${(t) => {
			let n = t.target, r = n.value;
			n.value = "", r && confirm(`Relabel every “${e.label}” here as “${r}”?`) && this.rename(e, r);
		}}
              >
                <option value="">Merge into…</option>
                ${i.map((e) => A`<option value=${e.label}>${e.label}</option>`)}
              </select>` : N}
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
		if (!e) return N;
		let t = this._library;
		if (!t) return A`<div class="intro muted">${this._error || "Loading…"}</div>`;
		let n = /* @__PURE__ */ new Map();
		for (let e of t.known) n.set(e.entity_id, [...n.get(e.entity_id) ?? [], e]);
		let r = [...new Set(t.starters.map((e) => e.family))];
		return A`
      <div class="intro muted">
        Known changes are learned from your annotations. New changes are
        compared with them to suggest what they were. Nothing is saved until you
        choose a label.
      </div>
      ${this._message ? A`<div class="message" role="status">${this._message}</div>` : N}
      ${this._error ? A`<div class="message error" role="alert">${this._error}</div>` : N}
      ${n.size ? [...n].map(([t, n]) => A`<section>
                <h3>${G(e, t)}</h3>
                <table>
                  ${n.map((e) => this._row(e, n))}
                </table>
              </section>`) : A`<section class="muted">
            No known changes yet. Annotate a change on the timeline and it
            appears here.
          </section>`}
      ${r.length ? A`<section class="starters">
            <h3>Starter guesses</h3>
            <div class="muted">
              Typical changes suggested as “maybe …” until you have your own.
            </div>
            ${r.map((e) => A`<h3>${yt[e]}</h3>
                  <ul>
                    ${t.starters.filter((t) => t.family === e).map((e) => A`<li>
                            ${e.label} <span class="muted">${e.typical}</span>
                          </li>`)}
                  </ul>`)}
          </section>` : N}
    `;
	}
};
customElements.get("annotations-library") || customElements.define("annotations-library", bt);
// src/components/annotation-chart.ts
var Q = 72, xt = class extends B {
	static {
		this.properties = {
			entityId: { attribute: "entity-id" },
			range: { attribute: !1 },
			points: { attribute: !1 },
			annotations: { attribute: !1 },
			highlight: { attribute: !1 },
			changes: { attribute: !1 },
			_drag: { state: !0 },
			_width: { state: !0 }
		};
	}
	constructor() {
		super(), this.entityId = "", this.range = {
			from: 0,
			to: 1
		}, this.points = [], this.annotations = [], this.highlight = null, this.changes = [], this._drag = null, this._width = 600;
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
    .change {
      cursor: pointer;
      fill: var(--warning-color, #ff9800);
      fill-opacity: 0.08;
      stroke: var(--warning-color, #ff9800);
      stroke-dasharray: 4 3;
    }
    .change.outline {
      pointer-events: none;
    }
    .hit {
      fill: transparent;
      cursor: pointer;
    }
    .change-label {
      fill: var(--secondary-text-color, #666);
      font-size: 11px;
      pointer-events: none;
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
		let { start: n, end: r } = ct(t.x0, t.x1, this.range, this._width);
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
	_annotateChange(e, t) {
		t.stopPropagation(), this.dispatchEvent(new CustomEvent("annotate", {
			detail: {
				entityId: this.entityId,
				start: e.start_ms,
				end: e.end_ms > e.start_ms ? e.end_ms : null,
				amount: e.amount ?? e.change ?? null
			},
			bubbles: !0,
			composed: !0
		}));
	}
	_band(e, t) {
		let n = Y(e, this.range, this._width), r = t === null ? n : Y(t, this.range, this._width);
		return {
			x: n,
			w: Math.max(3, r - n)
		};
	}
	render() {
		let e = this._width, t = mt(this.points, this.range, e, Q), n = pt(this.points, this.range, Q), r = this._drag;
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
      ${this.changes.map((e) => {
			let { x: t, w: r } = this._band(e.start_ms, e.end_ms), i = e.suggestions[0], a = i ? `${i.source === "typical" ? "maybe " : ""}${i.label}?` : "?", o = 1, s = 70;
			if (e.kind === "on_off" && n && e.base !== void 0 && e.step !== void 0) {
				let t = n(e.base), r = n(e.base + e.step);
				o = Math.min(t, r), s = Math.max(4, Math.abs(t - r));
			}
			let c = e.kind === "on_off";
			return j`<g data-change=${e.start_ms} @click=${(t) => this._annotateChange(e, t)}>
          <rect class="change ${c ? "" : "outline"}" x=${t} y=${o} width=${Math.max(6, r)} height=${s}></rect>
          <rect class="hit" x=${t} y=${c ? o : 0} width=${Math.max(6, r)} height=${c ? s : 16}>
            <title>What was this? ${i ? `Looks like ${i.label}` : ""}</title>
          </rect>
          <text class="change-label" x=${t > this._width - 90 ? t + Math.max(6, r) - 3 : t + 3}
            text-anchor=${t > this._width - 90 ? "end" : "start"} y=${Math.max(11, o - 3)}>${a}</text>
        </g>`;
		})}
      ${this.highlight ? (() => {
			let { x: e, w: t } = this._band(this.highlight.start, this.highlight.end);
			return j`<rect class="selection" x=${e} y="0" width=${t} height=${Q}></rect>`;
		})() : N}
      ${t ? j`<path class="line" d=${t}></path>` : j`<text class="empty" x="8" y=${Q / 2}>No numeric history in this period</text>`}
      ${r ? j`<rect class="selection" x=${Math.min(r.x0, r.x1)} y="0"
            width=${Math.max(1, Math.abs(r.x1 - r.x0))} height=${Q}></rect>` : N}
    </svg>`;
	}
};
customElements.get("annotation-chart") || customElements.define("annotation-chart", xt);
// src/components/annotation-editor.ts
var St = class extends B {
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
			_snapped: { state: !0 },
			_guesses: { state: !0 }
		};
	}
	constructor() {
		super(), this._guessFor = "", this._amount = null, this._loadedFor = null, this.labels = [], this._label = "", this._tags = "", this._note = "", this._start = 0, this._end = null, this._entities = [], this._busy = !1, this._error = "", this._snapped = "", this._guesses = [];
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
		this.draft || (this._loadedFor = null), this.draft && this.draft !== this._loadedFor && (this._loadedFor = this.draft, this._label = this.draft.label, this._tags = this.draft.tags.join(", "), this._note = this.draft.note, this._start = this.draft.start, this._end = this.draft.end, this._entities = [...this.draft.entity_ids], this._amount = this.draft.amount ?? null, this._error = "", this._snapped = "", this._guesses = [], this._guessFor = "");
	}
	updated() {
		this._loadGuesses();
	}
	async _loadGuesses() {
		if (!this.hass || !this.draft || this.draft.id || !this._entities.length) return;
		let e = `${this._entities[0]}|${this._start}|${this._end}|${this._amount}`;
		if (e !== this._guessFor) {
			this._guessFor = e;
			try {
				let t = await Ve(this.hass, this._entities[0], this._start, this._end, this._amount);
				e === this._guessFor && (this._guesses = t);
			} catch {
				this._guesses = [];
			}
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
					let e = await Oe(this.hass, {
						id: this.draft?.id,
						start: this._start,
						end: this._end,
						label: this._label,
						note: this._note,
						tags: Qe(this._tags),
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
				await ke(this.hass, e), this._emit("deleted", { id: e });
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
			let [r] = await je(this.hass, e, n, t);
			if (!r) {
				this._snapped = "No clear change in that span.";
				return;
			}
			this._start = r.start_ms, this._end = r.end_ms > r.start_ms ? r.end_ms : null;
			let i = r.amount ?? r.change;
			r.amount !== void 0 && (this._amount = r.amount), this._snapped = r.kind === "on_off" && r.step !== void 0 ? `Snapped to one appliance's on and off: ${tt(r.step, Ge(this.hass, e))} for ${Math.round((r.end_ms - r.start_ms) / 6e4)} min.` : i === void 0 ? `Snapped to the ${r.kind}.` : `Snapped to the ${r.kind}: ${Je(i, Ge(this.hass, e))}.`;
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
        ${K(this._start, this._end, e.locale?.language)}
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
        ${this._guesses.length ? A`<div class="chips wide guesses">
              <span class="muted">Looks like:</span>
              ${this._guesses.map((e) => A`<button
                    type="button"
                    class="chip guess"
                    title=${e.why ?? ""}
                    @click=${() => this._label = e.label}
                  >
                    ${e.source === "typical" ? "maybe " : ""}${e.label}
                    <span class="pct">${Math.round(e.confidence * 100)}%</span>
                  </button>`)}
              ${this._guesses[0].why ? A`<span class="muted why">${this._guesses[0].why}</span>` : N}
            </div>` : N}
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
            .value=${$e(this._start)}
            @change=${(e) => {
			let t = et(e.target.value);
			t !== null && (this._start = t);
		}}
          />
        </label>
        <label
          >End (empty for a moment)
          <input
            type="datetime-local"
            .value=${this._end === null ? "" : $e(this._end)}
            @change=${(e) => this._end = et(e.target.value)}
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
                ${G(e, t)} ✕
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
customElements.get("annotation-editor") || customElements.define("annotation-editor", St);
// src/components/annotations-timeline.ts
var Ct = class extends B {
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
			_showChanges: { state: !0 }
		};
	}
	constructor() {
		super(), this._loadedKey = "", this._subscribed = !1, this.entities = null, this.hours = 24, this.range = J(24 * q, Date.now()), this._annotations = [], this._history = {}, this._added = [], this._removed = [], this._draft = null, this._labels = [], this._adding = !1, this._loading = !1, this._changes = {}, this._showChanges = !0;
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
		e.has("hours") && !e.has("range") && this.hours && (this.range = J(this.hours * q, Date.now()));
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
			}, H);
		} catch {}
	}
	rows() {
		return this.entities ? this.entities : ut(lt(this._annotations), this._added, this._removed);
	}
	async reload() {
		if (!this.hass) return;
		let e = this.hass, { from: t, to: n } = this.range;
		this._loading = !0;
		try {
			let [r, i] = await Promise.all([W(e, {
				start_ms: Math.floor(t),
				end_ms: Math.ceil(n),
				entity_ids: this.entities ?? void 0,
				limit: 2e3
			}), Ae(e).catch(() => ({
				labels: [],
				tags: []
			}))]);
			this._annotations = r, this._labels = i.labels;
			let a = this.rows();
			this._history = await ze(e, a, t, n).catch(() => ({}));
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
		let r = this.rows(), i = await Promise.all(r.map((r) => He(e, r, t, Math.min(n, Date.now())).catch(() => [])));
		this._changes = Object.fromEntries(r.map((e, t) => [e, i[t]]));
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
		this.range = J(e, Date.now());
	}
	_onAnnotate(e) {
		let { entityId: t, start: n, end: r, amount: i } = e.detail, a = this.hass, o = this._history[t] ?? [], s = i ?? (a && r !== null && Ke(a, t) ? Ze(o, n, r) : null);
		this._draft = {
			start: n,
			end: r,
			label: "",
			note: "",
			tags: [],
			entity_ids: [t],
			amount: s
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
			let i = Math.max(0, Y(n.start, t, e)), a = Math.min(e, Y(n.end ?? n.start, t, e)), o = Math.max(3, a - i), s = 2 + r * 10;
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
        ${nt.map((e) => A`<button
              aria-pressed=${Math.abs(r - e.ms) < 6e4 ? "true" : "false"}
              @click=${() => this._period(e.ms)}
            >
              ${e.label}
            </button>`)}
        <span class="range">${i}</span>
        <button
          aria-label="Earlier"
          @click=${() => this.range = ot(t, -.5)}
        >
          ‹
        </button>
        <button
          aria-label="Zoom out"
          @click=${() => this.range = at(t, 2)}
        >
          −
        </button>
        <button
          aria-label="Zoom in"
          @click=${() => this.range = at(t, .5)}
        >
          +
        </button>
        <button
          aria-label="Later"
          @click=${() => this.range = ot(t, .5)}
        >
          ›
        </button>
      </nav>
      ${this._renderLane()}
      <annotation-editor
        ?hidden=${!this._draft}
        .hass=${e}
        .draft=${this._draft}
        .labels=${this._labelsFor(this._draft?.entity_ids[0])}
        @saved=${this._closeEditor}
        @deleted=${this._closeEditor}
        @cancel=${() => this._draft = null}
      ></annotation-editor>
      ${n.length ? n.map((n) => A`<div class="row">
                <header>
                  <span class="name">${G(e, n)}</span>
                  ${this.entities ? N : A`<button
                        class="quiet"
                        aria-label="Remove ${G(e, n)} from the graph"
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
                  .changes=${this._showChanges ? this._changes[n] ?? [] : []}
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
                    ${qe(e).map((t) => A`<option value=${t}>
                          ${G(e, t)}
                        </option>`)}
                  </datalist>` : A`<button @click=${() => this._adding = !0}>
                  + Add entity
                </button>`}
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
              dashed change to say what it was.</span
            >
          </div>`}`;
	}
};
customElements.get("annotations-timeline") || customElements.define("annotations-timeline", Ct);
// src/panel.ts
var wt = class extends B {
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
		let n = e.end ?? e.start, r = Math.max(2 * q, (n - e.start) * 2);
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
			case "library": return A`<annotations-library
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-library>`;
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
customElements.get("annotations-panel") || customElements.define("annotations-panel", wt);
// src/card.ts
var Tt = class extends B {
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
customElements.get("annotations-card") || customElements.define("annotations-card", Tt);
var $ = window;
$.customCards = $.customCards ?? [], $.customCards.some((e) => e.type === "annotations-card") || $.customCards.push({
	type: "annotations-card",
	name: "Annotations",
	description: "History with annotations as bands; drag to annotate."
});
