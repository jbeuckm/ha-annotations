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
})(e) : e, { is: l, defineProperty: u, getOwnPropertyDescriptor: d, getOwnPropertyNames: f, getOwnPropertySymbols: p, getPrototypeOf: m } = Object, h = globalThis, g = h.trustedTypes, ee = g ? g.emptyScript : "", te = h.reactiveElementPolyfillSupport, _ = (e, t) => e, ne = {
	toAttribute(e, t) {
		switch (t) {
			case Boolean:
				e = e ? ee : null;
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
}, re = (e, t) => !l(e, t), ie = {
	attribute: !0,
	type: String,
	converter: ne,
	reflect: !1,
	useDefault: !1,
	hasChanged: re
};
Symbol.metadata ??= Symbol("metadata"), h.litPropertyMetadata ??= /* @__PURE__ */ new WeakMap();
var v = class extends HTMLElement {
	static addInitializer(e) {
		this._$Ei(), (this.l ??= []).push(e);
	}
	static get observedAttributes() {
		return this.finalize(), this._$Eh && [...this._$Eh.keys()];
	}
	static createProperty(e, t = ie) {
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
		return this.elementProperties.get(e) ?? ie;
	}
	static _$Ei() {
		if (this.hasOwnProperty(_("elementProperties"))) return;
		let e = m(this);
		e.finalize(), e.l !== void 0 && (this.l = [...e.l]), this.elementProperties = new Map(e.elementProperties);
	}
	static finalize() {
		if (this.hasOwnProperty(_("finalized"))) return;
		if (this.finalized = !0, this._$Ei(), this.hasOwnProperty(_("properties"))) {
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
			let i = (n.converter?.toAttribute === void 0 ? ne : n.converter).toAttribute(t, n.type);
			this._$Em = e, i == null ? this.removeAttribute(r) : this.setAttribute(r, i), this._$Em = null;
		}
	}
	_$AK(e, t) {
		let n = this.constructor, r = n._$Eh.get(e);
		if (r !== void 0 && this._$Em !== r) {
			let e = n.getPropertyOptions(r), i = typeof e.converter == "function" ? { fromAttribute: e.converter } : e.converter?.fromAttribute === void 0 ? ne : e.converter;
			this._$Em = r;
			let a = i.fromAttribute(t, e.type);
			this[r] = a ?? this._$Ej?.get(r) ?? a, this._$Em = null;
		}
	}
	requestUpdate(e, t, n, r = !1, i) {
		if (e !== void 0) {
			let a = this.constructor;
			if (!1 === r && (i = this[e]), n ??= a.getPropertyOptions(e), !((n.hasChanged ?? re)(i, t) || n.useDefault && n.reflect && i === this._$Ej?.get(e) && !this.hasAttribute(a._$Eu(e, n)))) return;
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
v.elementStyles = [], v.shadowRootOptions = { mode: "open" }, v[_("elementProperties")] = /* @__PURE__ */ new Map(), v[_("finalized")] = /* @__PURE__ */ new Map(), te?.({ ReactiveElement: v }), (h.reactiveElementVersions ??= []).push("2.1.2");
// node_modules/.pnpm/lit-html@3.3.3/node_modules/lit-html/lit-html.js
var ae = globalThis, oe = (e) => e, se = ae.trustedTypes, ce = se ? se.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, le = "$lit$", y = `lit$${Math.random().toFixed(9).slice(2)}$`, ue = "?" + y, de = `<${ue}>`, b = document, fe = () => b.createComment(""), pe = (e) => e === null || typeof e != "object" && typeof e != "function", me = Array.isArray, he = (e) => me(e) || typeof e?.[Symbol.iterator] == "function", ge = "[ 	\n\f\r]", x = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, _e = /-->/g, ve = />/g, S = RegExp(`>|${ge}(?:([^\\s"'>=/]+)(${ge}*=${ge}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), ye = /'/g, be = /"/g, xe = /^(?:script|style|textarea|title)$/i, Se = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), C = Se(1), w = Se(2), T = Symbol.for("lit-noChange"), E = Symbol.for("lit-nothing"), Ce = /* @__PURE__ */ new WeakMap(), D = b.createTreeWalker(b, 129);
function we(e, t) {
	if (!me(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ce === void 0 ? t : ce.createHTML(t);
}
var Te = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = x;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === x ? c[1] === "!--" ? o = _e : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = S) : (xe.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = S) : o = ve : o === S ? c[0] === ">" ? (o = i ?? x, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? S : c[3] === "\"" ? be : ye) : o === be || o === ye ? o = S : o === _e || o === ve ? o = x : (o = S, i = void 0);
		let d = o === S && e[t + 1].startsWith("/>") ? " " : "";
		a += o === x ? n + de : l >= 0 ? (r.push(s), n.slice(0, l) + le + n.slice(l) + y + d) : n + y + (l === -2 ? t : d);
	}
	return [we(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, Ee = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Te(t, n);
		if (this.el = e.createElement(l, r), D.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = D.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(le)) {
					let t = u[o++], n = i.getAttribute(e).split(y), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Ae : r[1] === "?" ? je : r[1] === "@" ? Me : ke
					}), i.removeAttribute(e);
				} else e.startsWith(y) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (xe.test(i.tagName)) {
					let e = i.textContent.split(y), t = e.length - 1;
					if (t > 0) {
						i.textContent = se ? se.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], fe()), D.nextNode(), c.push({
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
function O(e, t, n = e, r) {
	if (t === T) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = pe(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = O(e, i._$AS(e, t.values), i, r)), t;
}
var De = class {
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
		D.currentNode = r;
		let i = D.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Oe(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new Ne(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = D.nextNode(), a++);
		}
		return D.currentNode = b, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Oe = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = E, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = O(this, e, t), pe(e) ? e === E || e == null || e === "" ? (this._$AH !== E && this._$AR(), this._$AH = E) : e !== this._$AH && e !== T && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? he(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== E && pe(this._$AH) ? this._$AA.nextSibling.data = e : this.T(b.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = Ee.createElement(we(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new De(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = Ce.get(e.strings);
		return t === void 0 && Ce.set(e.strings, t = new Ee(e)), t;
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
}, ke = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = E, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = E;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = O(this, e, t, 0), a = !pe(e) || e !== this._$AH && e !== T, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = O(this, r[n + o], t, o), s === T && (s = this._$AH[o]), a ||= !pe(s) || s !== this._$AH[o], s === E ? e = E : e !== E && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === E ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Ae = class extends ke {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === E ? void 0 : e;
	}
}, je = class extends ke {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== E);
	}
}, Me = class extends ke {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = O(this, e, t, 0) ?? E) === T) return;
		let n = this._$AH, r = e === E && n !== E || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== E && (n === E || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, Ne = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		O(this, e);
	}
}, Pe = ae.litHtmlPolyfillSupport;
Pe?.(Ee, Oe), (ae.litHtmlVersions ??= []).push("3.3.3");
var Fe = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Oe(t.insertBefore(fe(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Ie = globalThis, k = class extends v {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Fe(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return T;
	}
};
k._$litElement$ = !0, k.finalized = !0, Ie.litElementHydrateSupport?.({ LitElement: k });
var Le = Ie.litElementPolyfillSupport;
Le?.({ LitElement: k }), (Ie.litElementVersions ??= []).push("4.2.2");
// src/lib/picker.ts
var Re = {
	areas: {},
	devices: {},
	entities: {},
	labels: {}
}, ze = /^(sensor|number|input_number|counter)\./, Be = [
	[/^(k|M|G)?Wh$/, "energy"],
	[/^(k|M|G)?W$/, "power"],
	[/^(gal|L|mL)$/, "water"],
	[/^(ft³|m³|CCF|MCF)$/, "gas"],
	[/^°[CF]$/, "temperature"],
	[/^(V|mV)$/, "voltage"],
	[/^(A|mA)$/, "current"]
], Ve = {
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
function He(e) {
	return Ve[e] ?? e.charAt(0).toUpperCase() + e.slice(1).replace(/_/g, " ");
}
function Ue(e) {
	let t = e.attributes.device_class;
	if (typeof t == "string" && t) return t;
	let n = e.attributes.unit_of_measurement;
	if (typeof n == "string") {
		for (let [e, t] of Be) if (e.test(n)) return t;
	}
	return "other";
}
var We = /* @__PURE__ */ new Set([
	"unavailable",
	"unknown",
	""
]);
function Ge(e) {
	return ze.test(e.entity_id) ? We.has(e.state) ? !!(e.attributes.unit_of_measurement || e.attributes.state_class) : Number.isFinite(Number(e.state)) : !1;
}
function Ke(e, t, n) {
	let r = [];
	for (let i of Object.values(e.states)) {
		if (!Ge(i)) continue;
		let e = i.entity_id, a = t.entities[e];
		if (a?.hidden) continue;
		let o = a?.device_id ?? null, s = o ? t.devices[o] : void 0, c = a?.area_id ?? s?.area_id ?? null, l = i.attributes.friendly_name, u = i.attributes.unit_of_measurement, d = i.attributes.state_class;
		r.push({
			id: e,
			name: typeof l == "string" && l ? l.replace(/_/g, " ") : e,
			areaId: c,
			area: c ? t.areas[c]?.name ?? null : null,
			deviceId: o,
			device: s ? s.name_by_user ?? s.name ?? null : null,
			labels: (a?.labels ?? []).map((e) => ({
				id: e,
				name: t.labels[e]?.name ?? e
			})),
			kind: Ue(i),
			unit: typeof u == "string" ? u : "",
			meter: d === "total" || d === "total_increasing",
			available: !We.has(i.state),
			annotated: n.annotated.has(e),
			energy: n.energy.has(e),
			watched: n.watched.has(e),
			recent: n.recent.indexOf(e)
		});
	}
	return qe(r);
}
function qe(e) {
	let t = (e) => e.annotated ? 0 : e.energy ? 1 : 2, n = (e) => e.recent < 0 ? Infinity : e.recent;
	return [...e].sort((e, r) => t(e) - t(r) || n(e) - n(r) || e.name.localeCompare(r.name) || e.id.localeCompare(r.id));
}
function Je(e, t) {
	let n = (t.text ?? "").toLowerCase().split(/\s+/).filter((e) => e);
	return e.filter((e) => {
		if (!t.unavailable && !e.available || t.area && e.areaId !== t.area || t.kind && e.kind !== t.kind || t.device && e.deviceId !== t.device || t.label && !e.labels.some((e) => e.id === t.label)) return !1;
		if (!n.length) return !0;
		let r = [
			e.name,
			e.id,
			e.area ?? "",
			e.device ?? "",
			He(e.kind),
			...e.labels.map((e) => e.name)
		].join(" ").toLowerCase();
		return n.every((e) => r.includes(e));
	});
}
function Ye(e) {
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
		kinds: t(e.map((e) => [e.kind, He(e.kind)])),
		devices: t(e.map((e) => [e.deviceId, e.device])),
		labels: t(e.flatMap((e) => e.labels.map((e) => [e.id, e.name])))
	};
}
function Xe(e) {
	let t = (t) => e.filter((e) => e.available && t(e)).map((e) => e.id);
	return [
		{
			id: "energy",
			name: "Energy dashboard sensors",
			ids: t((e) => e.energy)
		},
		{
			id: "annotated",
			name: "Everything with annotations",
			ids: t((e) => e.annotated)
		},
		{
			id: "meters",
			name: "Meters (gas, water, energy)",
			ids: t((e) => e.meter && [
				"gas",
				"water",
				"energy"
			].includes(e.kind))
		},
		{
			id: "watched",
			name: "Watched entities",
			ids: t((e) => e.watched)
		}
	].filter((e) => e.ids.length);
}
var Ze = /^[a-z_]+\.[a-z0-9_]+$/;
function Qe(e) {
	let t = /* @__PURE__ */ new Set(), n = (e) => {
		if (Array.isArray(e)) e.forEach(n);
		else if (e && typeof e == "object") for (let [r, i] of Object.entries(e)) r.startsWith("stat_") && typeof i == "string" && Ze.test(i) ? t.add(i) : n(i);
	};
	return n(e), t;
}
function $e(e) {
	let t = (e, t) => Object.fromEntries((e ?? []).map((e) => [t(e), e]));
	return {
		areas: t(e.areas, (e) => e.area_id),
		devices: t(e.devices, (e) => e.id),
		entities: t(e.entities, (e) => e.entity_id),
		labels: t(e.labels, (e) => e.label_id)
	};
}
var et = "annotations.picker.recent", tt = "annotations.views", nt = "annotations.views.last", rt = (e) => e ?? window.localStorage;
function it(e, t, n) {
	try {
		return JSON.parse(rt(n).getItem(e) ?? "null") ?? t;
	} catch {
		return t;
	}
}
function at(e, t, n) {
	try {
		rt(n).setItem(e, JSON.stringify(t));
	} catch {}
}
function ot(e) {
	let t = it(et, [], e);
	return Array.isArray(t) ? t.filter((e) => typeof e == "string") : [];
}
function st(e, t) {
	let n = [...e, ...ot(t).filter((t) => !e.includes(t))].slice(0, 30);
	return at(et, n, t), n;
}
function ct(e) {
	let t = it(tt, [], e);
	return Array.isArray(t) ? t.filter((e) => !!e && typeof e.name == "string" && Array.isArray(e.rows)) : [];
}
function lt(e, t) {
	let n = e.name.trim();
	if (!n) return ct(t);
	let r = ct(t).filter((e) => e.name.toLowerCase() !== n.toLowerCase());
	return r.push({
		name: n,
		rows: [...e.rows]
	}), r.sort((e, t) => e.name.localeCompare(t.name)), at(tt, r, t), r;
}
function ut(e, t) {
	let n = ct(t).filter((t) => t.name !== e);
	return at(tt, n, t), dt(t) === e && ft(null, t), n;
}
function dt(e) {
	let t = it(nt, null, e);
	return typeof t == "string" ? t : null;
}
function ft(e, t) {
	at(nt, e, t);
}
// src/lib/api.ts
var A = "annotations", pt = `${A}_changed`;
function j(e, t) {
	return e.connection.sendMessagePromise(t);
}
async function mt(e, t = {}) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return (await j(e, {
		type: `${A}/list`,
		...n
	})).annotations ?? [];
}
function ht(e) {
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
async function gt(e, t) {
	return (t.id ? await j(e, {
		type: `${A}/update`,
		annotation_id: t.id,
		...ht(t)
	}) : await j(e, {
		type: `${A}/create`,
		...ht(t)
	})).annotation;
}
function _t(e, t) {
	return j(e, {
		type: `${A}/delete`,
		annotation_id: t
	});
}
async function vt(e) {
	let t = await j(e, { type: `${A}/labels` });
	return {
		labels: t.labels ?? [],
		tags: t.tags ?? []
	};
}
async function yt(e, t, n, r) {
	return (await j(e, {
		type: `${A}/propose`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).spans ?? [];
}
async function bt(e) {
	return (await j(e, { type: `${A}/pending` })).pending ?? [];
}
function xt(e, t, n) {
	return j(e, {
		type: `${A}/answer`,
		pending_id: t,
		label: n.trim()
	});
}
function St(e, t) {
	return j(e, {
		type: `${A}/dismiss`,
		pending_id: t
	});
}
async function Ct(e) {
	return (await j(e, { type: `${A}/watched` })).watched ?? [];
}
async function wt(e, t, n) {
	return (await j(e, {
		type: `${A}/set_watched`,
		entity_id: t,
		...n
	})).watched ?? [];
}
async function Tt(e) {
	return j(e, { type: `${A}/datapoints_status` });
}
async function Et(e) {
	return (await j(e, { type: `${A}/datapoints_sync` })).status;
}
async function Dt(e) {
	return (await j(e, { type: `${A}/datapoints_export` })).events ?? [];
}
async function Ot(e, t, n, r) {
	if (!t.length) return {};
	let i = await j(e, {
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
async function kt(e) {
	return (await j(e, { type: `${A}/library` })).library ?? {
		known: [],
		starters: []
	};
}
async function At(e, t, n, r, i) {
	let a = {
		type: `${A}/suggest`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: r === null ? null : Math.round(r)
	};
	return i != null && (a.amount = i), (await j(e, a)).suggestions ?? [];
}
async function jt(e, t, n, r, i) {
	return (await j(e, {
		type: `${A}/changes`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r),
		...i ? { limit: i } : {}
	})).changes ?? [];
}
function Mt(e, t, n, r) {
	return j(e, {
		type: `${A}/set_prompt`,
		entity_id: t,
		label: n,
		mode: r
	});
}
async function Nt(e, t, n, r) {
	return t.length < 2 ? [] : (await j(e, {
		type: `${A}/changes_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).groups ?? [];
}
async function Pt(e, t, n, r) {
	return t.length ? (await j(e, {
		type: `${A}/parts`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).parts ?? {} : {};
}
async function Ft(e, t, n, r) {
	return (await j(e, {
		type: `${A}/suggest_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).suggestions ?? [];
}
async function It(e, t, n, r) {
	return (await j(e, {
		type: `${A}/rename_label`,
		label: t,
		new_label: n,
		...r ? { entity_id: r } : {}
	})).renamed ?? 0;
}
async function Lt(e, t, n, r) {
	await j(e, {
		type: `${A}/forget`,
		entity_id: t,
		label: n,
		forgotten: r
	});
}
async function Rt(e) {
	return (await j(e, { type: `${A}/options` })).options;
}
async function zt(e, t) {
	return (await j(e, {
		type: `${A}/set_options`,
		...t
	})).options;
}
async function Bt(e) {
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
	]), o = $e({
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
async function Vt(e) {
	try {
		return Qe(await e.connection.sendMessagePromise({ type: "energy/get_prefs" }));
	} catch {
		return /* @__PURE__ */ new Set();
	}
}
// src/lib/timeline.ts
var M = 36e5, Ht = [
	{
		label: "6 h",
		ms: 6 * M
	},
	{
		label: "24 h",
		ms: 24 * M
	},
	{
		label: "7 d",
		ms: 168 * M
	},
	{
		label: "30 d",
		ms: 720 * M
	}
], Ut = 6e5, Wt = 8784 * M;
function N(e, t, n) {
	let r = e.to - e.from, i = Math.min(Wt, Math.max(Ut, r * t)), a = n ?? e.from + r / 2, o = a - i * ((a - e.from) / r);
	return {
		from: o,
		to: o + i
	};
}
function Gt(e, t) {
	let n = (e.to - e.from) * t;
	return {
		from: e.from + n,
		to: e.to + n
	};
}
function Kt(e, t) {
	return {
		from: t - e,
		to: t
	};
}
var P = (e, t, n) => (e - t.from) / Math.max(1, t.to - t.from) * n, F = (e, t, n) => t.from + e / Math.max(1, n) * (t.to - t.from);
function qt(e, t, n, r, i = 4) {
	let a = Math.max(0, Math.min(r, Math.min(e, t))), o = Math.max(0, Math.min(r, Math.max(e, t))), s = Math.round(F(a, n, r));
	return o - a < i ? {
		start: s,
		end: null
	} : {
		start: s,
		end: Math.round(F(o, n, r))
	};
}
var Jt = (e) => e.entity_ids.length === 0;
function Yt(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start - t.start)) for (let e of n.entity_ids) t.includes(e) || t.push(e);
	return t;
}
function Xt(e, t, n) {
	return [...e, ...t.filter((t) => !e.includes(t))].filter((e) => !n.includes(e));
}
var Zt = [
	"#3b82f6",
	"#f59e0b",
	"#10b981",
	"#ef4444",
	"#8b5cf6",
	"#ec4899",
	"#14b8a6",
	"#84cc16"
];
function I(e) {
	if (e.color) return e.color;
	let t = 0;
	for (let n of e.label.toLowerCase()) t = t * 31 + n.charCodeAt(0) | 0;
	return Zt[Math.abs(t) % Zt.length];
}
function L(e, t) {
	let n = [];
	for (let r of e) r[0] <= t.to && n.push(r);
	let r = n.filter(([e]) => e >= t.from), i = n.filter(([e]) => e < t.from).pop();
	return i ? [i, ...r] : r;
}
function Qt(e, t, n, r = 4) {
	let i = L(e, t);
	if (!i.length) return null;
	let a = i.map(([, e]) => e), o = Math.min(...a), s = Math.max(...a);
	return (e) => s === o ? n / 2 : Math.round((r + (1 - (e - o) / (s - o)) * (n - 2 * r)) * 10) / 10;
}
function $t(e, t, n, r, i = 4, a) {
	let o = L(e, t), s = a ?? Qt(e, t, r, i);
	if (!o.length || !s) return "";
	let c = "";
	for (let [e, r] of o) {
		let i = Math.round(Math.max(0, P(e, t, n)) * 10) / 10;
		c += c ? `H${i}V${s(r)}` : `M${i} ${s(r)}`;
	}
	return `${c}H${n}`;
}
function en(e, t, n, r) {
	let i = n.map((e, t) => ({
		start: e,
		end: n[t + 1] ?? e + r,
		amount: 0
	})), a = L(e, t);
	for (let e = 1; e < a.length; e++) {
		let [t, n] = a[e], r = n - a[e - 1][1];
		if (r <= 0) continue;
		let o = i.find((e) => t >= e.start && t < e.end);
		o && (o.amount += r);
	}
	for (let e of i) e.amount = Math.round(e.amount * 1e3) / 1e3;
	return i;
}
function tn(e, t) {
	if (e.to - e.from > 6912e5) {
		let n = t(e);
		return {
			starts: [(n[0] ?? e.from) - 24 * M, ...n].filter((t) => t + 24 * M > e.from),
			size: 24 * M
		};
	}
	let n = [];
	for (let t = Math.floor(e.from / M) * M; t < e.to; t += M) n.push(t);
	return {
		starts: n,
		size: M
	};
}
// src/lib/axis.ts
function R(e) {
	let t = e?.locale, n = t?.time_format, r = n === "12" ? !0 : n === "24" ? !1 : n === "system" ? new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 : void 0, i = t?.time_zone === "local" ? void 0 : e?.config?.time_zone;
	return {
		language: t?.language,
		timeZone: i,
		hour12: r
	};
}
var nn = /* @__PURE__ */ new Map();
function z(e, t) {
	let n = JSON.stringify([e, t]), r = nn.get(n);
	if (!r) {
		let i = t.hour ? t.hourCycle ? {} : rn(e) ? { hour12: !0 } : {
			hourCycle: "h23",
			hour: "2-digit"
		} : {};
		r = new Intl.DateTimeFormat(e.language, {
			...t,
			...i,
			timeZone: e.timeZone
		}), nn.set(n, r);
	}
	return r;
}
function rn(e) {
	return e.hour12 === void 0 ? !!new Intl.DateTimeFormat(e.language, { hour: "numeric" }).resolvedOptions().hour12 : e.hour12;
}
function B(e, t) {
	let n = z({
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
function an(e, t) {
	let n = B(e, t);
	return Date.UTC(n.y, n.mo - 1, n.d, n.h, n.mi) - Math.floor(e / 6e4) * 6e4;
}
function on(e, t, n, r, i) {
	let a = Date.UTC(e, t - 1, n, r), o = an(a, i), s = a - o, c = an(s, i);
	return c === o ? s : a - c;
}
function sn(e, t) {
	let n = [], r = B(e.from, t);
	for (let i = Date.UTC(r.y, r.mo - 1, r.d);; i += 24 * M) {
		let r = new Date(i), a = on(r.getUTCFullYear(), r.getUTCMonth() + 1, r.getUTCDate(), 0, t);
		if (a > e.to || (a >= e.from && n.push(a), n.length > 400)) break;
	}
	return n;
}
var cn = 5.6, V = 10, ln = [
	1,
	2,
	3,
	6,
	12
], un = [
	1,
	2,
	7,
	14
], H = {
	hour: "numeric",
	minute: "2-digit"
}, dn = [{
	weekday: "short",
	month: "short",
	day: "numeric"
}, {
	month: "short",
	day: "numeric"
}], U = (e) => e.length * cn;
function fn(e, t, n = {}, r) {
	let i = Math.max(1, e.to - e.from), a = i <= 53568e5 ? sn(e, n.timeZone) : [], o = (e) => e / i * t, s = i <= 50 * M, c = z(n, H).format(on(2026, 12, 9, 22, n.timeZone)), l = z(n, dn[1]), u = l.format(Date.UTC(2026, 11, 29, 12)), d, f, p = l;
	if (s) {
		let t = Math.max(U(c), U(u)), r = ln.find((e) => o(e * 36e5) >= t + V) ?? 24;
		d = r * M, f = mn(e, r, n.timeZone);
	} else {
		let e = un.find((e) => o(e * 24 * 36e5) >= U(u) + V) ?? Math.ceil(i / 864e5 / Math.max(1, t / 80));
		d = e * 24 * M, f = a.filter((t) => pn(t, n.timeZone) % e === 0);
		let r = z(n, dn[0]), s = r.format(Date.UTC(2026, 11, 30, 12));
		o(d) >= U(s) + V && (p = r);
	}
	let m = f.map((r) => {
		let i = a.includes(r);
		return {
			ms: r,
			day: i,
			label: i || !s ? p.format(r) : z(n, H).format(r),
			x: P(r, e, t),
			anchor: "middle"
		};
	}), h = null, g = [], ee = (e, n) => e >= 0 && n <= t && g.every(([t, r]) => n + V / 2 <= t || e >= r + V / 2);
	if (r !== void 0 && r >= e.from && r <= e.to) {
		let n = P(r, e, t), i = U("now"), a = n + i / 2 > t ? "end" : n - i / 2 < 0 ? "start" : "middle", o = a === "end" ? n - i : a === "start" ? n : n - i / 2;
		g.push([o, o + i]), h = {
			x: n,
			label: "now",
			anchor: a
		};
	}
	let te = [...m.keys()].sort((e, t) => Number(m[t].day) - Number(m[e].day) || e - t);
	for (let e of te) {
		let n = m[e], r = U(n.label), i = n.x - r / 2;
		i < 0 && n.x >= 0 && n.x < r / 2 + 2 ? (i = n.x, n.anchor = "start") : i + r > t && n.x <= t && n.x > t - r / 2 - 2 && (i = n.x - r, n.anchor = "end"), ee(i, i + r) ? g.push([i, i + r]) : n.label = "";
	}
	return {
		ticks: m,
		days: a,
		now: h,
		step: d
	};
}
function pn(e, t) {
	let n = B(e, t);
	return Math.round(Date.UTC(n.y, n.mo - 1, n.d) / (24 * M)) + 3;
}
function mn(e, t, n) {
	let r = [], i = B(e.from, n);
	for (let a = Date.UTC(i.y, i.mo - 1, i.d); a <= e.to + 24 * M; a += 24 * M) {
		let i = new Date(a), [o, s, c] = [
			i.getUTCFullYear(),
			i.getUTCMonth() + 1,
			i.getUTCDate()
		];
		for (let i = 0; i < 24; i += t) {
			let t = on(o, s, c, i, n);
			if (t < e.from || t > e.to) continue;
			let a = B(t, n);
			a.h === i && a.d === c && (r.includes(t) || r.push(t));
		}
	}
	return r.sort((e, t) => e - t);
}
function hn(e, t, n = 5) {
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
			let l = gn(o), u = [];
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
function gn(e) {
	let t = 0;
	for (; t < 8 && Math.abs(Math.round(e * 10 ** t) - e * 10 ** t) > 1e-6;) t++;
	return t;
}
function _n(e, t, n, r, i = {}) {
	let a = L(e, t);
	if (!a.length) return null;
	let o = i.cumulative ? a[0][1] : 0, s = a.map(([, e]) => e - o), c = Math.min(...s), l = Math.max(...s), u = Math.max(3, Math.min(r > 100 ? Math.min(12, Math.floor(r / 30) + 1) : 5, Math.floor(r / 18) + 1)), { ticks: d, decimals: f } = hn(i.cumulative ? Math.min(0, c) : c, l, u), p = d[0], m = d[d.length - 1], h = (e) => Math.round((n + (1 - (e - o - p) / (m - p)) * r) * 10) / 10, g = new Intl.NumberFormat(i.language, {
		minimumFractionDigits: f,
		maximumFractionDigits: f
	});
	return {
		y: h,
		base: o,
		ticks: d.map((e) => ({
			value: e,
			y: h(e + o),
			label: i.cumulative && e > 0 ? `+${g.format(e)}` : g.format(e)
		}))
	};
}
function W(e, t = {}) {
	return z(t, H).format(e);
}
function vn(e, t = {}) {
	return z(t, {
		weekday: "short",
		month: "short",
		day: "numeric",
		...H
	}).format(e);
}
function G(e, t, n = {}) {
	if (t === null || t <= e) return W(e, n);
	let r = B(e, n.timeZone), i = B(t, n.timeZone);
	if (r.y !== i.y || r.mo !== i.mo || r.d !== i.d) return `${W(e, n)}–${vn(t, n)}`;
	let a = z(n, H), o = (e) => a.formatToParts(e).find((e) => e.type === "dayPeriod")?.value;
	return `${o(e) && o(e) === o(t) ? a.formatToParts(e).filter((e) => e.type === "hour" || e.type === "minute" || e.type === "literal").map((e) => e.value).join("").trim() : W(e, n)}–${W(t, n)}`;
}
function K(e) {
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
function yn(e, t, n) {
	let r = new Intl.NumberFormat(n, { maximumFractionDigits: Math.abs(e) >= 100 ? 1 : 2 }).format(e);
	return t ? `${r} ${t}` : r;
}
function bn(e, t = {}) {
	return z(t, { weekday: "short" }).format(e);
}
function xn(e, t, n, r) {
	let i = G(e, t, n);
	return r ? `${bn(e, n)} ${i}` : i;
}
function Sn(e) {
	return e.to - e.from > 26 * M;
}
function Cn(e, t = {}) {
	return z(t, {
		weekday: "short",
		month: "short",
		day: "numeric",
		...B(e, t.timeZone).y === B(Date.now(), t.timeZone).y ? {} : { year: "numeric" }
	}).format(e);
}
// src/lib/format.ts
function q(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function J(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function wn(e, t) {
	let n = e.states[t]?.attributes.state_class;
	return n === "total" || n === "total_increasing";
}
function Tn(e) {
	return Object.values(e.states).filter((e) => /^(sensor|number|input_number)\./.test(e.entity_id) && e.state !== "" && Number.isFinite(Number(e.state))).map((e) => e.entity_id).sort();
}
function Y(e, t) {
	let n = Math.round(e * 100) / 100;
	return t ? `${n} ${t}` : `${n}`;
}
function En(e, t, n) {
	return new Date(e).toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: n
	});
}
function Dn(e, t, n, r) {
	let i = new Date(e).toLocaleDateString(n, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: r
	}), a = En(e, n, r);
	return t === null || t <= e ? `${i}, ${a}` : `${i}, ${a}–${new Date(e).toDateString() === new Date(t).toDateString() ? En(t, n, r) : Dn(t, null, n, r)}`;
}
function On(e, t) {
	let n;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n;
}
function kn(e, t, n) {
	let r = On(e, t), i = On(e, n);
	return r === void 0 || i === void 0 || i < r ? null : Math.round((i - r) * 1e3) / 1e3;
}
function An(e) {
	let t = /* @__PURE__ */ new Set(), n = [];
	for (let r of e.split(",")) {
		let e = r.trim().replace(/\s+/g, " ");
		e && !t.has(e.toLowerCase()) && (t.add(e.toLowerCase()), n.push(e));
	}
	return n;
}
function jn(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}T${n(t.getHours())}:${n(t.getMinutes())}`;
}
function Mn(e) {
	if (!e) return null;
	let t = new Date(e).getTime();
	return Number.isFinite(t) ? t : null;
}
function Nn(e, t) {
	return t === "W" && Math.abs(e) >= 1e3 ? `${(e / 1e3).toFixed(1)} kW` : `${Math.round(e)} ${t}`.trim();
}
function Pn(e) {
	let [t, ...n] = e;
	return t ? [...t.why ? [t.why] : [], ...n.filter((e) => e.missing?.length && e.why).map((e) => `${e.label}: ${e.why}`)] : [];
}
function Fn(e) {
	return e?.themes?.darkMode ? "dark" : "light";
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
`, In = class extends k {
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
		this.hass && (this._items = await mt(this.hass, {
			entity_ids: this._entity ? [this._entity] : void 0,
			label: this._label || void 0,
			tag: this._tag || void 0,
			general: this._general || void 0,
			limit: 500
		}));
	}
	_filter(e, t) {
		return C`<input
      placeholder=${t}
      aria-label=${t}
      .value=${this[e]}
      @change=${(t) => this[e] = t.target.value.trim()}
    />`;
	}
	render() {
		let e = this.hass;
		return e ? C`<div class="filters">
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
      ${this._items === null ? C`<div class="empty muted">Loading…</div>` : this._items.length ? C`<ul>
              ${this._items.map((t) => C`<li
                    @click=${() => this.dispatchEvent(new CustomEvent("show-annotation", {
			detail: { annotation: t },
			bubbles: !0,
			composed: !0
		}))}
                  >
                    <span class="dot" style="background:${I(t)}"></span>
                    <span class="meta">
                      <span class="label">${t.label}</span>
                      <span class="muted">
                        · ${Ln(e, t)}
                        ${t.entity_ids.length ? t.entity_ids.map((n) => `· ${Rn(e, t, n)}`).join(" ") : "· General"}
                        ${t.tags.length ? `· #${t.tags.join(" #")}` : ""}
                      </span>
                    </span>
                  </li>`)}
            </ul>` : C`<div class="empty muted">No annotations match.</div>`}` : E;
	}
};
function Ln(e, t) {
	let n = R(e);
	return `${Cn(t.start, n)}, ${G(t.start, t.end, n)}`;
}
function Rn(e, t, n) {
	let r = q(e, n);
	if (t.end === null) return r;
	let i = J(e, n), a = t.parts?.[n], o = t.entity_ids[0] === n;
	if (t.entity_ids.length > 1 && a?.amount === 0 && a.start === null) return `${r} no change`;
	let s = a?.amount ?? (o ? t.amount : null) ?? null, c = s ?? t.estimated?.[n] ?? null;
	if (c == null) return r;
	let l = s == null ? "≈" : "";
	if (/^k?W$/.test(i)) {
		let e = a?.start ?? t.start, n = a?.end ?? t.end;
		return n === null || n <= e ? r : `${r} ${l}${Nn(c / ((n - e) / 36e5), i)}`;
	}
	return `${r} ${l}${Y(c, i)}`;
}
customElements.get("annotations-list") || customElements.define("annotations-list", In);
// src/components/annotations-prompts.ts
var zn = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_items: { state: !0 },
			_busy: { state: !0 },
			_error: { state: !0 },
			_on: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this._items = null, this._busy = /* @__PURE__ */ new Set(), this._error = "", this._on = null;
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
			e && e.call(this.hass.connection, () => void this.refresh(), pt).then((e) => this._unsubscribe = e).catch(() => void 0);
		}
	}
	async refresh() {
		if (!this.hass) return;
		let e = await Rt(this.hass).catch(() => null);
		this._on = e ? e.detect : null;
		try {
			this._items = await bt(this.hass), this._error = "";
		} catch (e) {
			this._items = this._items ?? [], this._error = e?.message ?? String(e);
		}
		this.dispatchEvent(new CustomEvent("pending-count", {
			detail: { count: this._items.length },
			bubbles: !0,
			composed: !0
		}));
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
		return !this.hass || !t.trim() ? Promise.resolve() : this._act(e, () => xt(this.hass, e, t));
	}
	dismiss(e) {
		return this.hass ? this._act(e, () => St(this.hass, e)) : Promise.resolve();
	}
	_renderItem(e) {
		let t = this._busy.has(e.id), n = e.suggestions[0];
		return C`<div class="item" data-id=${e.id}>
      <div class="what">${this._what(e)}</div>
      ${n && n.confidence >= .1 ? C`<div class="guess muted">
            Looks like:
            ${e.suggestions.map((e) => `${e.source === "typical" ? "maybe " : ""}${e.label} (${Math.round(e.confidence * 100)}%)`).join(", ")}
            ${Pn(e.suggestions).map((e) => C`<div class="why">${e}</div>`)}
          </div>` : E}
      <div class="chips">
        ${e.labels.length ? C`<span class="muted">Label as:</span>` : E}
        ${e.labels.map((n) => C`<button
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
	_what(e) {
		if (!this.hass || !e.what) return e.description;
		let t = R(this.hass);
		return `${e.what} · ${Cn(e.start, t)}, ${G(e.start, e.end, t)}`;
	}
	async turnOn() {
		if (!this.hass) return;
		let e = await zt(this.hass, { detect: !0 });
		this._on = e.detect, this.refresh();
	}
	render() {
		return this._items === null ? C`<div class="empty muted">Loading…</div>` : this._on === !1 ? C`<div class="empty off">
        <p>
          <strong>“What was that?” is off.</strong> Nothing is queued here while
          it is off, and you are never asked. Turn it on to have changes on the
          entities you have annotated collected here (and, if you choose phones
          in the options, sent as notifications).
        </p>
        ${this.hass?.user?.is_admin === !1 ? C`<p class="muted">An administrator can turn it on.</p>` : C`<button class="turn-on" @click=${() => this.turnOn()}>
              Turn on “What was that?”
            </button>`}
      </div>` : C`${this._error ? C`<div class="empty error" role="alert">${this._error}</div>` : E}
    ${this._items.length ? this._items.map((e) => this._renderItem(e)) : C`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
	}
};
customElements.get("annotations-prompts") || customElements.define("annotations-prompts", zn);
// src/components/annotations-settings.ts
var Bn = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_watched: { state: !0 },
			_sync: { state: !0 },
			_message: { state: !0 },
			_syncError: { state: !0 },
			_busy: { state: !0 },
			_options: { state: !0 }
		};
	}
	constructor() {
		super(), this._started = !1, this._watched = null, this._sync = null, this._message = "", this._syncError = "", this._busy = !1, this._options = null;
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
	updated() {
		this.hass && !this._started && (this._started = !0, this.refresh());
	}
	async refresh() {
		if (!this.hass) return;
		let e = this.hass, [t, n, r] = await Promise.all([
			Ct(e),
			Tt(e).catch((e) => (this._syncError = `Could not check sync with Data Points: ${Vn(e)}`, null)),
			Rt(e).catch(() => null)
		]);
		this._options = r, this._watched = t, this._sync = n, n && (this._syncError = "");
	}
	async _set(e, t) {
		this.hass && (this._watched = await wt(this.hass, e, t));
	}
	async _setOption(e) {
		this.hass && (this._options = await zt(this.hass, e));
	}
	_suggestions(e) {
		let t = this._options;
		return t ? C`<section class="suggestions">
      <h3>Suggestions</h3>
      <label>
        <input
          type="checkbox"
          name="suggest_starters"
          .checked=${t.suggest_starters}
          ?disabled=${!e}
          @change=${(e) => this._setOption({ suggest_starters: e.target.checked })}
        />
        Suggest common appliances (starter guesses)
      </label>
      <p class="muted">
        Off: only your own labels are suggested, once you have labelled a few
        changes like it. On: also guesses like "maybe furnace cycle?" in the
        editor and in prompts.
      </p>
      <label>
        <input
          type="checkbox"
          name="detect"
          .checked=${t.detect}
          ?disabled=${!e}
          @change=${(e) => this._setOption({ detect: e.target.checked })}
        />
        Ask "What was that?" about new changes
      </label>
      <p class="muted">
        ${t.detect ? "On: changes on the entities ticked under Ask below are collected in the What was that? tab (and sent to the phones chosen in Configure)." : "Off: nothing is collected or asked, and the What was that? tab stays empty. The entities below keep their choices for when you turn it on."}
      </p>
    </section>` : E;
	}
	async syncNow() {
		if (this.hass) {
			this._busy = !0;
			try {
				this._sync = await Et(this.hass), this._syncError = "";
			} catch (e) {
				this._syncError = `Could not sync with Data Points: ${Vn(e)}`;
			} finally {
				this._busy = !1;
			}
		}
	}
	async exportJson() {
		if (!this.hass) return "";
		let e = await Dt(this.hass), t = JSON.stringify({ events: e }, null, 2), n = URL.createObjectURL(new Blob([t], { type: "application/json" })), r = document.createElement("a");
		return r.href = n, r.download = "annotations-datapoints.json", r.click(), setTimeout(() => URL.revokeObjectURL(n), 1e3), this._message = `Exported ${e.length} annotations.`, t;
	}
	_syncLine() {
		let e = this._sync;
		if (!e?.installed && !this._syncError) return E;
		let t = e?.last_checked ? ` · last checked ${Hn(e.last_checked)}` : "";
		return C`<section class="datapoints">
      <h3>Data Points</h3>
      <p class="sync-status" role="status">
        ${this._syncError ? this._syncError : e?.state === "paused" ? "Sync with Data Points paused: Data Points isn't loaded" : e?.state === "limited" ? `New notes sync with Data Points; edits and deletes can't (see the log) · ${e.notes} notes${t}` : `In sync with Data Points · ${e?.notes ?? 0} notes${t}`}
        ${e?.state === "paused" && !this._syncError ? E : C`<button
              class="quiet sync-now"
              ?disabled=${this._busy}
              @click=${() => this.syncNow()}
            >
              Sync now
            </button>`}
      </p>
      ${e?.last_error ? C`<p class="muted">Last problem: ${e.last_error}</p>` : E}
    </section>`;
	}
	render() {
		let e = this.hass;
		if (!e) return E;
		let t = e.user?.is_admin !== !1, n = this._options?.detect !== !1;
		return C`${this._suggestions(t)}
      <section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Prompts, phones,
          quiet hours and the default size are in Settings → Devices & services
          → Annotations → Configure.
        </p>
        ${n ? E : C`<p class="prompts-off" role="note">
              “What was that?” is off, so these don't apply. Turn it on above to
              choose which entities to ask about.
            </p>`}
        ${this._watched === null ? C`<p class="muted">Loading…</p>` : this._watched.length ? C`<div class="table">
                <table>
                  <tr>
                    <th>Entity</th>
                    <th>Ask</th>
                    <th>Smallest change</th>
                  </tr>
                  ${this._watched.map((r) => C`<tr class=${n ? "" : "off"}>
                        <td>${q(e, r.entity_id)}</td>
                        <td>
                          <input
                            type="checkbox"
                            aria-label="Ask about ${q(e, r.entity_id)}"
                            .checked=${r.enabled}
                            ?disabled=${!t || !n}
                            @change=${(e) => this._set(r.entity_id, { enabled: e.target.checked })}
                          />
                        </td>
                        <td>
                          ${Un(e, r.entity_id) ? C`<input
                                  type="number"
                                  min="0"
                                  step="10"
                                  placeholder="300"
                                  aria-label="Smallest appliance to ask about on ${q(e, r.entity_id)}"
                                  .value=${r.min_power == null ? "" : String(r.min_power)}
                                  ?disabled=${!t || !n}
                                  @change=${(e) => {
			let t = e.target.value;
			this._set(r.entity_id, { min_power: t === "" ? null : Number(t) });
		}}
                                />
                                W` : C`<input
                                  type="number"
                                  min="1"
                                  max="100"
                                  placeholder="default"
                                  aria-label="Smallest change for ${q(e, r.entity_id)}"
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
              </div>` : C`<p class="muted">No entities annotated yet.</p>`}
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
        ${this._message ? C`<p role="status">${this._message}</p>` : E}
      </section>`;
	}
};
function Vn(e) {
	return e?.message ?? String(e);
}
function Hn(e) {
	let t = Math.round((Date.now() - e) / 6e4);
	if (t < 1) return "just now";
	if (t < 60) return `${t} min ago`;
	let n = Math.round(t / 60);
	return n < 24 ? `${n} h ago` : `${Math.round(n / 24)} d ago`;
}
function Un(e, t) {
	let n = e.states[t]?.attributes ?? {}, r = String(n.unit_of_measurement ?? "").toLowerCase();
	return n.device_class === "power" || r === "w" || r === "kw";
}
customElements.get("annotations-settings") || customElements.define("annotations-settings", Bn);
// src/components/annotations-library.ts
var Wn = {
	gas: "Gas",
	water: "Water",
	electricity: "Electricity"
}, Gn = class extends k {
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
			this._unsubscribe = await e.call(this.hass.connection, () => void this.reload(), pt);
		} catch {}
	}
	updated() {
		this.hass && !this._loaded && (this._loaded = !0, this.reload(), this._subscribe());
	}
	async reload() {
		if (this.hass) try {
			this._library = await kt(this.hass), this._error = "";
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
				let t = await It(this.hass, e.label, n, e.entity_id);
				this._message = `${t} annotation${t === 1 ? "" : "s"} now labelled “${n}”.`;
			} catch (e) {
				this._error = e?.message ?? String(e);
			}
			await this.reload();
		}
	}
	async setPrompt(e, t) {
		this.hass && (await Mt(this.hass, e.entity_id, e.label, t === e.prompt_default ? null : t), this._message = t === "ask" ? `A change like “${e.label}” will ask “What was that?”.` : `A change like “${e.label}” will only be suggested, without asking.`, await this.reload());
	}
	async forget(e, t) {
		this.hass && (await Lt(this.hass, e.entity_id, e.label, t), this._message = t ? `“${e.label}” won't be suggested for ${q(this.hass, e.entity_id)}. Its annotations are kept.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	async _showGroup(e) {
		if (!this.hass) return;
		let [t] = await mt(this.hass, {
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
		this.hass && (await Lt(this.hass, [...e.entity_ids].sort().join("+"), e.label, t), this._message = t ? `“${e.label}” won't be suggested for these meters together.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	_renderTogether(e) {
		let t = this.hass;
		return C`<section class="together">
      <h3>Changes together</h3>
      <div class="muted">
        Labels you gave to several meters at once. A new change on the same
        meters is compared with all of them together.
      </div>
      <table>
        ${e.map((e) => C`<tr class=${e.forgotten ? "forgotten" : ""}>
              <td class="count">×${e.count}</td>
              <td>
                <span class="label">${e.label}</span>
                <span class="muted">
                  ·
                  ${e.entity_ids.map((e) => q(t, e)).join(" + ")}</span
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
		let [t] = await mt(this.hass, {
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
		return C`<tr class=${e.forgotten ? "forgotten" : ""} data-key=${r}>
      <td class="count">×${e.count}</td>
      <td>
        ${this._renaming === r ? C`<input
              name="rename"
              aria-label="New label"
              .value=${e.label}
              @keydown=${(t) => {
			t.key === "Enter" && this.rename(e, t.target.value), t.key === "Escape" && (this._renaming = "");
		}}
              @blur=${(t) => void this.rename(e, t.target.value)}
            />` : C`<span class="label">${e.label}</span>`}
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
          ${i.length ? C`<select
                aria-label="Merge ${e.label} into"
                @change=${(t) => {
			let n = t.target, r = n.value;
			n.value = "", r && confirm(`Relabel every “${e.label}” here as “${r}”?`) && this.rename(e, r);
		}}
              >
                <option value="">Merge into…</option>
                ${i.map((e) => C`<option value=${e.label}>${e.label}</option>`)}
              </select>` : E}
          ${e.prompt && !e.forgotten ? C`<select
                class="prompt"
                aria-label="When a change looks like ${e.label}"
                .value=${e.prompt}
                @change=${(t) => void this.setPrompt(e, t.target.value)}
              >
                <option value="ask">Ask when seen</option>
                <option value="suggest">Just suggest</option>
              </select>` : E}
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
		if (!e) return E;
		let t = this._library;
		if (!t) return C`<div class="intro muted">${this._error || "Loading…"}</div>`;
		let n = /* @__PURE__ */ new Map();
		for (let e of t.known) n.set(e.entity_id, [...n.get(e.entity_id) ?? [], e]);
		let r = [...new Set(t.starters.map((e) => e.family))];
		return C`
      <div class="intro muted">
        Known changes are learned from your annotations. New changes are
        compared with them to suggest what they were. Nothing is saved until you
        choose a label.
      </div>
      ${this._message ? C`<div class="message" role="status">${this._message}</div>` : E}
      ${this._error ? C`<div class="message error" role="alert">${this._error}</div>` : E}
      ${t.together?.length ? this._renderTogether(t.together) : E}
      ${n.size ? [...n].map(([t, n]) => C`<section>
                <h3>${q(e, t)}</h3>
                <table>
                  ${n.map((e) => this._row(e, n))}
                </table>
              </section>`) : C`<section class="muted">
            No known changes yet. Annotate a change on the timeline and it
            appears here.
          </section>`}
      ${r.length ? C`<section class="starters">
            <h3>Starter guesses</h3>
            <div class="muted">
              Typical changes suggested as “maybe …” until you have your own.
            </div>
            ${r.map((e) => C`<h3>${Wn[e]}</h3>
                  <ul>
                    ${t.starters.filter((t) => t.family === e).map((e) => C`<li>
                            ${e.label} <span class="muted">${e.typical}</span>
                          </li>`)}
                  </ul>`)}
            ${t.starters_together?.length ? C`<h3>Together</h3>
                  <ul>
                    ${t.starters_together.map((e) => C`<li>
                          ${e.label} <span class="muted">${e.typical}</span>
                        </li>`)}
                  </ul>` : E}
          </section>` : E}
    `;
	}
};
customElements.get("annotations-library") || customElements.define("annotations-library", Gn);
// src/lib/zoom.ts
var Kn = 6e4;
function qn(e) {
	let t = e.to - e.from, n = Math.min(Wt, Math.max(Ut, t));
	if (n === t) return e;
	let r = e.from + t / 2;
	return {
		from: r - n / 2,
		to: r + n / 2
	};
}
function Jn(e, t = 0) {
	let n = e * (t === 1 ? 16 : t === 2 ? 400 : 1);
	return Math.exp(Math.max(-300, Math.min(300, n)) * .002);
}
function Yn(e, t, n) {
	let r = -t / Math.max(1, n) * (e.to - e.from);
	return {
		from: e.from + r,
		to: e.to + r
	};
}
function Xn(e, t, n, r, i, a) {
	if (Math.abs(n - t) < 12 || Math.abs(i - r) < 12) return Yn(e, (r + i) / 2 - (t + n) / 2, a);
	let o = F(t, e, a), s = (F(n, e, a) - o) / (i - r);
	if (!(s > 0)) return Yn(e, (r + i) / 2 - (t + n) / 2, a);
	let c = o - r * s;
	return qn({
		from: c,
		to: c + a * s
	});
}
function Zn(e, t, n = .5, r = 10 * Kn) {
	let i = t !== null && t > e ? t : e, a = Math.max(r, (i - e) * n);
	return qn({
		from: e - a,
		to: i + a
	});
}
function Qn(e, t, n, r) {
	let i = Math.max(0, Math.min(r, Math.min(t, n))), a = Math.max(0, Math.min(r, Math.max(t, n)));
	return a - i < 6 ? null : qn({
		from: F(i, e, r),
		to: F(a, e, r)
	});
}
var $n = (e, t) => e.from >= t.from && e.to <= t.to;
function er(e, t) {
	let n = e.to - e.from;
	return {
		from: Math.floor(e.from - n / 2),
		to: Math.ceil(Math.max(e.to, Math.min(e.to + n / 2, t)))
	};
}
// src/lib/heights.ts
var tr = [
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
], nr = 1200, rr = "annotations.chart.heights", Z = (e) => Math.round(Math.max(56, Math.min(nr, e)));
function ir(e) {
	if (typeof e == "number" && Number.isFinite(e) && e > 0) return Z(e);
	if (typeof e != "string") return null;
	let t = e.trim().toUpperCase(), n = tr.find((e) => e.name === t);
	if (n) return n.px;
	let r = /^(\d+(?:\.\d+)?)\s*(PX)?$/.exec(t);
	return r ? Z(Number(r[1])) : null;
}
function ar(e) {
	return tr.find((t) => t.px === e)?.name ?? null;
}
function or(e, t = 46) {
	return Z(Math.max(200, e * .6 - t));
}
function sr(e) {
	try {
		let t = JSON.parse((e ?? window.localStorage).getItem("annotations.chart.heights") ?? "{}");
		if (!t || typeof t != "object" || Array.isArray(t)) return {};
		let n = {};
		for (let [e, r] of Object.entries(t)) {
			let t = ir(r);
			t !== null && (n[e] = t);
		}
		return n;
	} catch {
		return {};
	}
}
function cr(e, t, n) {
	let r = sr(n);
	t === null ? delete r[e] : r[e] = Z(t);
	try {
		(n ?? window.localStorage).setItem(rr, JSON.stringify(r));
	} catch {}
	return r;
}
// src/lib/deeplink.ts
var lr = {
	s: 1e3,
	m: 6e4,
	min: 6e4,
	h: 36e5,
	d: 864e5
};
function ur(e, t) {
	if (e === null) return null;
	let n = e.trim();
	if (!n) return null;
	if (n.toLowerCase() === "now") return t;
	let r = /^([+-])\s*(\d+(?:\.\d+)?)\s*(s|m|min|h|d)$/i.exec(n);
	if (r) {
		let e = Number(r[2]) * lr[r[3].toLowerCase()];
		return Math.round(r[1] === "-" ? t - e : t + e);
	}
	if (/^\d{9,13}$/.test(n)) {
		let e = Number(n);
		return e < 1e11 ? e * 1e3 : e;
	}
	let i = Date.parse(n);
	return Number.isFinite(i) ? i : null;
}
var dr = /^[a-z_]+\.[a-z0-9_]+$/;
function fr(e, t) {
	let n = new URLSearchParams(e), r = n.get("entity") ?? n.get("entity_id"), i = r && dr.test(r.trim()) ? r.trim() : null, a = ur(n.get("start"), t), o = ur(n.get("end"), t);
	a !== null && o !== null && o < a && ([a, o] = [o, a]), a === null && o !== null && ([a, o] = [o, null]), o !== null && a !== null && o === a && (o = null);
	let s = (n.get("new") ?? "").toLowerCase(), c = s === "1" || s === "true" || s === "yes", l = (n.get("label") ?? "").slice(0, 64), u = (n.get("note") ?? "").slice(0, 2e3);
	return !i && a === null && !c ? null : {
		entity: i,
		start: a,
		end: o,
		create: c,
		label: l,
		note: u
	};
}
function pr(e) {
	return e.start === null ? null : e.end === null ? Zn(e.start, null, .5, 36e5) : Zn(e.start, e.end);
}
function mr(e) {
	let t = new URLSearchParams();
	e.entity && t.set("entity", e.entity), e.start != null && t.set("start", hr(e.start)), e.end != null && t.set("end", hr(e.end)), e.create && t.set("new", "1"), e.label && t.set("label", e.label), e.note && t.set("note", e.note);
	let n = t.toString();
	return `/annotations${n ? `?${n}` : ""}`;
}
var hr = (e) => new Date(e).toISOString().replace(/:\d\d\.\d{3}Z$/, "Z");
function gr(e) {
	let t = new URLSearchParams();
	e.range && (t.set("from", String(Math.round(e.range.from))), t.set("to", String(Math.round(e.range.to)))), e.focus && t.set("focus", e.focus);
	let n = t.toString();
	return n ? `#${n}` : "";
}
function _r(e) {
	let t = new URLSearchParams(e.replace(/^#/, "")), n = Number(t.get("from")), r = Number(t.get("to")), i = t.get("focus");
	return {
		range: t.has("from") && t.has("to") && Number.isFinite(n) && Number.isFinite(r) && r > n ? {
			from: n,
			to: r
		} : null,
		focus: i && dr.test(i) ? i : null
	};
}
// src/lib/labels.ts
var vr = (e) => /^(m|k|M)?W$/.test(e);
function yr(e, t) {
	if (vr(t)) {
		if (e.step !== void 0) return Nn(e.step, t);
		let n = e.end_ms === null ? 0 : (e.end_ms - e.start_ms) / 36e5;
		return e.amount == null || n <= 0 ? null : Nn(e.amount / n, t);
	}
	if (e.kind === "rise" || e.kind === "drop") {
		let n = e.change ?? e.amount;
		return n == null ? null : `${n > 0 ? "+" : n < 0 ? "−" : ""}${Y(Math.abs(n), t)}`;
	}
	let n = e.amount ?? e.change;
	return n == null ? null : Y(n, t);
}
var br = 6.2;
function xr(e, t, { rows: n = 2, char: r = br, gap: i = 6 } = {}) {
	let a = (e) => e.length * r, o = e.map((e) => ({
		text: null,
		row: -1,
		x: Math.max(0, Math.min(t, e.x0)),
		width: 0
	})), s = (e, t, n, r) => o.every((a, o) => o === r || a.row !== e || n + i <= a.x || t >= a.x + a.width + i), c = (n, r, o) => {
		let c = e[n], l = a(r);
		if (l > t) return null;
		let u = Math.max(0, Math.min(t, c.x0)), d = Math.min(t, Math.max(c.x1, u)), f = [u, d - l].map((e) => Math.max(0, Math.min(t - l, e))).filter((e) => e <= d + i && e + l >= u - i);
		for (let e of o) for (let t of f) if (s(e, t, t + l, n)) return {
			row: e,
			x: t,
			width: l
		};
		return null;
	}, l = [...Array(n).keys()];
	return e.forEach((e, t) => {
		let n = e.variants[e.variants.length - 1], r = n ? c(t, n, l) : null;
		r && (o[t] = {
			text: n,
			...r
		});
	}), e.forEach((e, t) => {
		if (o[t].text) for (let n of e.variants) {
			if (n === o[t].text) break;
			let e = o[t].row, r = c(t, n, [e, ...l.filter((t) => t !== e)]);
			if (r) {
				o[t] = {
					text: n,
					...r
				};
				break;
			}
		}
	}), o;
}
function Sr(e) {
	return e.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0] || e;
}
function Cr(e, t, n, r = "") {
	let i = e.endsWith("?") ? `${Sr(e.slice(0, -1))}?` : Sr(e), a = (...e) => e.filter((e) => e).join(" · "), o = [
		r ? a(`${e} ${r}`, t, n) : "",
		a(e, t, n),
		a(e, t),
		a(i, t),
		e,
		i
	];
	return o.filter((e, t) => e && o.indexOf(e) === t);
}
function wr(e, { examples: t = 3, confidence: n = .6 } = {}) {
	let r = e[0];
	return !r || r.source !== "yours" || r.confidence < n || (r.count ?? r.examples.length) < t ? null : r;
}
function Q(e) {
	return Math.abs(e.amount ?? e.change ?? 0);
}
var Tr = 36e5;
function Er(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start_ms - t.start_ms)) {
		let e = t[t.length - 1];
		e && n.start_ms - e.end <= Tr ? (e.end = Math.max(e.end, n.end_ms), e.count++) : t.push({
			start: n.start_ms,
			end: n.end_ms,
			count: 1
		});
	}
	return t;
}
function Dr(e) {
	return e.length ? {
		count: e.length,
		start: Math.min(...e.map((e) => e.start_ms)),
		end: Math.max(...e.map((e) => e.end_ms)),
		typical: kr(e.map(Q)),
		items: e,
		stretches: Er(e)
	} : null;
}
function Or(e, { cap: t = 8, all: n = !1, background: r = 6, labelled: i = (e) => !!wr(e.suggestions) } = {}) {
	let a = e.filter((e) => i(e)), o = e.filter((e) => !i(e)), s = o.filter((e) => !e.group && Q(e) > 0), c = null;
	if (e.some((e) => e.background !== void 0)) c = Dr(o.filter((e) => e.background && !e.group));
	else if (s.length >= r) {
		let t = kr(s.map(Q)), n = s.filter((e) => Q(e) <= t * 2.5 && Q(e) >= t / 2.5), i = Math.max(...e.map(Q)), a = kr(n.map(Q)) <= i / 2;
		n.length >= r && (a || n.length >= 2 * r) && (c = Dr(n));
	}
	let l = new Set(c?.items ?? []), u = o.filter((e) => !l.has(e)).sort((e, t) => Q(t) - Q(e)), d = n ? u.length : Math.max(0, t - a.length);
	return {
		shown: [...a, ...u.slice(0, d)].sort((e, t) => e.start_ms - t.start_ms),
		background: c,
		hidden: Math.max(0, u.length - d)
	};
}
function kr(e) {
	if (!e.length) return 0;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : (t[n - 1] + t[n]) / 2;
}
// src/lib/handles.ts
var Ar = 6e4;
function jr(e, t) {
	let n = Math.abs(e);
	return n < 4 || t < 300 && n < 12;
}
function Mr(e) {
	return e.altKey ? "free" : e.shiftKey ? "change" : "reading";
}
function Nr(e, t, n, r, i) {
	let a = P(t, n, r), o = null, s = Infinity;
	for (let t of e) {
		let e = Math.abs(P(t, n, r) - a);
		e <= i && e < s && (o = t, s = e);
	}
	return o;
}
function Pr(e, t) {
	if (t.mode === "free") return Math.round(e);
	let n = t.points.map(([e]) => e);
	if (t.mode === "change") {
		let n = Nr(t.edges ?? [], e, t.range, t.width, 40);
		if (n !== null) return n;
	}
	return Nr(n, e, t.range, t.width, 8) ?? Math.round(e);
}
function Fr(e, t, n, r = e.start) {
	let { start: i, end: a } = e;
	switch (t) {
		case "start": return {
			start: a === null ? n : Math.min(n, a - Ar),
			end: a
		};
		case "end": return {
			start: i,
			end: Math.max(n, i + Ar)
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
function Ir(e, t, n, r) {
	let i = n ? 10 : 1, a = r.map(([e]) => e).sort((e, t) => e - t).filter((n) => t > 0 ? n > e : n < e);
	return a.length >= i ? t > 0 ? a[i - 1] : a[a.length - i] : e + t * i * 6e4;
}
// src/components/annotation-chart.ts
var $ = 28, Lr = 18, Rr = 36, zr = 11, Br = 13, Vr = 16, Hr = 450, Ur = 8, Wr = typeof matchMedia == "function" && matchMedia("(pointer: coarse)").matches ? 44 : 24, Gr = class extends k {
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
			unit: {},
			cumulative: { type: Boolean },
			rate: { type: Boolean },
			time: { attribute: !1 },
			plotHeight: {
				type: Number,
				attribute: "plot-height"
			},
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
			this._safari && t && this._requestRange(N(this._safari.start, 1 / t, this._safari.at));
		}, this._pressAt = 0, this._gripEscape = (e) => {
			if (e.key !== "Escape" || !this._grip) return;
			e.preventDefault(), e.stopPropagation();
			let { was: t } = this._grip;
			this._endGrip(), this._emitSpan(t, !1);
		}, this.entityId = "", this.range = {
			from: 0,
			to: 1
		}, this.points = [], this.annotations = [], this.general = [], this.lane = !1, this.highlight = null, this.changes = [], this.unit = "", this.cumulative = !1, this.rate = !1, this.time = {}, this.plotHeight = 76, this._drag = null, this._brush = null, this._width = 600, this._cursor = null, this._all = !1;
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
    .line {
      fill: none;
      stroke: var(--primary-text-color, #333);
      stroke-opacity: 0.85;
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
      height: ${Rr}px;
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
      font-size: 10px;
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
      fill: var(--primary-text-color, #333);
      fill-opacity: 0.55;
      pointer-events: none;
    }
    .background-tick {
      stroke: var(--secondary-text-color, #777);
      stroke-opacity: 0.6;
      pointer-events: none;
    }
    .change-label,
    .band-label {
      fill: var(--secondary-text-color, #666);
      font-size: 11px;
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
      fill: var(--primary-text-color, #333);
      fill-opacity: 0.8;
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
      top: ${$}px;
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
		return Math.max(40, this._width - 44);
	}
	willUpdate(e) {
		(!this._layout || [
			"range",
			"points",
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
	get _h() {
		return $ + this.plotHeight + Lr;
	}
	get _days() {
		return Sn(this.range);
	}
	_makeLayout() {
		let e = this._pw, t = fn(this.range, e, this.time, Date.now()), n = this._buckets(), r = n ? _n([[this.range.from, 0], ...n.map((e) => [e.start, e.amount])], this.range, 32, this.plotHeight - 8, { language: this.time.language }) : _n(this.points, this.range, 32, this.plotHeight - 8, {
			cumulative: this.cumulative,
			language: this.time.language
		}), i = Or(this.changes, {
			cap: Ur,
			all: this._all
		}), a = this.annotations.map((t) => {
			let n = t.end !== null && P(t.end, this.range, e) - P(t.start, this.range, e) < 16;
			return {
				a: t,
				variants: Cr(t.label, this._annotationAmount(t), n && t.end !== null ? K(t.end - t.start) : null),
				...this._band(t.start, t.end)
			};
		}), o = i.shown.map((e) => {
			let t = wr(e.suggestions), n = yr(e, this.unit), r = this._days ? `${bn(e.start_ms, this.time)} ${W(e.start_ms, this.time)}` : W(e.start_ms, this.time), i = e.group ? e.group.parts.filter((e) => e.entity_id !== this.entityId).map((e) => this.names?.[e.entity_id] ?? e.entity_id) : [], a = i.length ? `(with ${i.join(", ")})` : "", o = t ? `${t.label}?` : null;
			return {
				c: e,
				guess: o,
				variants: o ? Cr(o, n, r, a) : [],
				...this._band(e.start_ms, e.end_ms)
			};
		}), s = o.filter((e) => e.variants.length), c = xr([...a, ...s].map((e) => ({
			x0: e.x,
			x1: e.x + e.w,
			variants: e.variants
		})), e), l = a.map((e, t) => ({
			a: e.a,
			label: c[t]
		})), u = o.map((e) => {
			let t = s.indexOf(e);
			return {
				c: e.c,
				guess: e.guess,
				label: t < 0 ? null : c[a.length + t],
				full: e.variants[0] ?? ""
			};
		}), d = n ? [] : L(this.points, this.range).filter(([e]) => e >= this.range.from);
		return {
			axis: t,
			values: r,
			calm: i,
			bands: l,
			changes: u,
			buckets: n,
			dots: d.length <= e / 8 ? d : []
		};
	}
	_buckets() {
		if (!this.rate || !this.cumulative || !this.points.length) return null;
		let { starts: e, size: t } = tn(this.range, (e) => sn(e, this.time.timeZone));
		return en(this.points, this.range, e, t);
	}
	_annotationAmount(e) {
		if (e.end === null) return null;
		let t = e.parts?.[this.entityId], n = t?.amount ?? (e.entity_ids.length <= 1 ? e.amount ?? null : null), r = "";
		if (n == null && e.estimated?.[this.entityId] != null && (n = e.estimated[this.entityId], r = "≈"), n == null) return null;
		let i = yr({
			kind: "usage",
			amount: n,
			start_ms: t?.start ?? e.start,
			end_ms: t?.end ?? e.end
		}, this.unit);
		return i && r + i;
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
		return F(Math.max(0, Math.min(n, e)), t, n);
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
			this._requestRange(N(n, Jn(e.deltaY, e.deltaMode), t));
		} else if (e.shiftKey || t) {
			e.preventDefault();
			let r = (t ? e.deltaX : e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 16 : 1);
			this._requestRange(Yn(n, -r, this._pw));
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
		if (!this.lane && this._y(e) > $ + this.plotHeight) {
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
			annotation: r ? [...this.annotations].find((e) => e.id === r.getAttribute("data-annotation")) : void 0,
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
			}, Hr)
		}), e.currentTarget.setPointerCapture?.(e.pointerId), this._drag = {
			x0: a,
			x1: a
		};
	}
	_move(e) {
		let t = this._x(e);
		if (this._touches.has(e.pointerId) && this._touches.set(e.pointerId, t), this._pinch) {
			let { ids: e, a0: t, b0: n, start: r } = this._pinch, i = this._touches.get(e[0]), a = this._touches.get(e[1]);
			i !== void 0 && a !== void 0 && this._requestRange(Xn(r, t, n, i, a, this._pw));
		} else if (!this._gesture) {
			if (this._grip) {
				let { grip: n, from: r, was: i } = this._grip, a = this._msAt(t), o = Fr(i, n, n === "body" ? a : Pr(a, {
					mode: Mr(e),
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
				} : this._requestRange(Yn(n, t - e, this._pw));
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
				let r = Qn(n, t, this._x(e), this._pw);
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
		let r = jr(n.x1 - n.x0, Date.now() - this._pressAt);
		if (r) {
			if (t?.annotation) return this._edit(t.annotation, e);
			if (t?.change) return this._annotateChange(t.change, e);
		}
		let { start: i, end: a } = r ? {
			start: Math.round(this._msAt(n.x0)),
			end: null
		} : qt(n.x0, n.x1, this.range, this._pw, 0), o = a === null ? this._changeAt(n.x1) : void 0;
		o ? this._annotateChange(o, e) : this._emitAnnotate(i, a);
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
		let t = (e) => this._days ? `${bn(e, this.time)} ${W(e, this.time)}` : W(e, this.time);
		return e.end === null ? `At ${t(e.start)}` : `${t(e.start)} to ${t(e.end)}, ${K(e.end - e.start)}`;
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
		}, r = e.key === "ArrowRight" ? 1 : -1, i = t === "end" ? n.end ?? n.start : n.start, a = Ir(i, r, e.shiftKey, this.points);
		this._emitSpan(Fr(n, t, t === "body" ? i + (a - i) : a, i), !0);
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
			e.preventDefault(), this._requestRange(N(this._base, .5, this._cursor?.ms));
			return;
		} else if (e.key === "-" || e.key === "_") {
			e.preventDefault(), this._requestRange(N(this._base, 2, this._cursor?.ms));
			return;
		} else if (e.key === "[" || e.key === "PageUp") {
			e.preventDefault(), this._requestRange(Gt(this._base, -.25));
			return;
		} else if (e.key === "]" || e.key === "PageDown") {
			e.preventDefault(), this._requestRange(Gt(this._base, .25));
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
		this._requestRange(Zn(e.start, e.end));
	}
	_hitBox(e) {
		let { x: t, w: n } = this._band(e.start_ms, e.end_ms), r = Math.max(Vr, n);
		return {
			x: t - (r - n) / 2,
			w: r
		};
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
		let n = this._pw, r = P(e, this.range, n), i = t === null ? r : P(t, this.range, n);
		return {
			x: r,
			w: Math.max(4, i - r)
		};
	}
	_describe(e, t, n, r) {
		let i = xn(t, n, this.time, this._days), a = n !== null && n > t ? K(n - t) : null;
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
		let t = P(e, this.range, this._pw), n = this._layout, r = null, i = null, a = [], o = this._changeAt(t), s = this.annotations.filter((t) => e >= t.start && e <= (t.end ?? t.start) + 1).sort((e, t) => (e.end ?? e.start) - e.start - ((t.end ?? t.start) - t.start));
		if (o) {
			let e = n.changes.find((e) => e.c === o);
			r = this._describe(e?.guess ?? null, o.start_ms, o.end_ms, yr(o, this.unit)), i = {
				start: o.start_ms,
				end: o.end_ms
			}, a = (o.group?.parts ?? []).map((e) => e.entity_id).filter((e) => e !== this.entityId && !this.names?.[e]);
		} else if (s[0]) {
			let e = s[0];
			r = this._describe(e.label, e.start, e.end, this._annotationAmount(e)), i = {
				start: e.start,
				end: e.end
			}, a = e.entity_ids.filter((e) => e !== this.entityId && !this.names?.[e]);
		} else {
			let t = n.calm.background?.stretches.find((t) => e >= t.start && e <= t.end);
			t && (i = {
				start: t.start,
				end: t.end
			}), t && (r = `${t.count} small ${t.count === 1 ? "change" : "changes"} · ${xn(t.start, t.end, this.time, this._days)}`);
		}
		let c = On(this.points, e), l = "", u = n.buckets?.find((t) => e >= t.start && e < t.end);
		if (u) l = `${Y(u.amount, this.unit)} used ${G(u.start, u.end - u.start > 72e5 ? null : u.end, this.time)}`;
		else if (c !== void 0 && (l = yn(c, this.unit, this.time.language), this.cumulative && n.values)) {
			let e = Math.max(0, c - n.values.base), t = this._days ? `${bn(this.range.from, this.time)} ${W(this.range.from, this.time)}` : W(this.range.from, this.time);
			l += ` (+${Y(e, this.unit)} since ${t})`;
		}
		return {
			what: r,
			when: [vn(e, this.time), l].filter((e) => e).join(" · "),
			span: i,
			missing: a
		};
	}
	_backgroundText() {
		let e = this._layout?.calm.background;
		if (!e) return "";
		let t = yr({
			kind: "usage",
			amount: e.typical,
			start_ms: 0,
			end_ms: null
		}, this.unit);
		return `${e.count} small ${e.count === 1 ? "one is" : "ones are"} shaded grey${t ? `, about ${t} each` : ""}`;
	}
	_general(e, t) {
		return this.general.map((n) => {
			let r = I(n);
			if (n.end === null) {
				let i = P(n.start, this.range, this._pw);
				return w`<line class="general" data-general=${n.id} x1=${i} x2=${i} y1=${e} y2=${e + t}
          stroke=${r} stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 2"><title>${n.label}</title></line>`;
			}
			let { x: i, w: a } = this._band(n.start, n.end);
			return w`<rect class="general" data-general=${n.id} x=${i} y=${e} width=${a} height=${t}
        fill=${r} fill-opacity="0.08"><title>${n.label}</title></rect>`;
		});
	}
	_renderAxes(e) {
		let t = this._pw, n = $ + this.plotHeight, { axis: r, values: i } = e, a = r.now ? Math.min(t - .75, r.now.x) : 0;
		return w`
      ${r.days.map((e) => {
			let r = Math.round(P(e, this.range, t)) + .5;
			return w`<line class="day" x1=${r} x2=${r} y1=${$} y2=${n}></line>`;
		})}
      ${(i?.ticks ?? []).map((e) => {
			let n = Math.round(e.y) + .5;
			return w`<line class="grid" x1="0" x2=${t} y1=${n} y2=${n}></line>`;
		})}
      <line class="grid" x1="0" x2=${t} y1=${n - .5} y2=${n - .5}></line>
      ${r.ticks.map((e) => w`
          <line class="tick" x1=${e.x} x2=${e.x} y1=${n} y2=${n + (e.day ? 5 : 3)}></line>
          ${e.label ? w`<text class="axis ${e.day ? "day-label" : ""}" x=${e.x} y=${this._h - 3}
                  text-anchor=${e.anchor}>${e.label}</text>` : E}`)}
      ${r.now ? w`
            ${r.now.x < t - 1 ? w`<rect class="future" x=${r.now.x} y=${$} width=${t - r.now.x} height=${this.plotHeight}></rect>` : E}
            <line class="now" x1=${a} x2=${a} y1=${$} y2=${n + 4}></line>
            <text class="axis now-label" x=${r.now.x} y=${this._h - 3}
              text-anchor=${r.now.anchor}>${r.now.label}</text>` : E}`;
	}
	_renderBars(e, t) {
		let n = this._pw, r = t.y(0);
		return e.filter((e) => e.amount > 0).map((e) => {
			let i = Math.max(0, P(e.start, this.range, n)), a = Math.min(n, P(e.end, this.range, n)), o = t.y(e.amount);
			return w`<rect class="bar" x=${i + .5} y=${o}
          width=${Math.max(1, a - i - 1)} height=${Math.max(1, r - o)}></rect>`;
		});
	}
	_renderValues(e) {
		if (!e) return E;
		let t = this._layout?.buckets ? this._layout.buckets[0] && this._layout.buckets[0].end - this._layout.buckets[0].start > 72e5 ? "/day" : "/h" : "";
		return w`
      ${this.unit ? w`<text class="unit" x=${38} y=${22} text-anchor="end">${this.unit}${t}</text>` : E}
      ${e.ticks.map((e) => w`<text class="value" x=${38} y=${e.y + 3.5} text-anchor="end">${e.label}</text>`)}`;
	}
	_renderChanges(e) {
		let t = e.values?.y ?? null;
		return e.changes.map(({ c: e, label: n, full: r, guess: i }, a) => {
			let { x: o, w: s } = this._band(e.start_ms, e.end_ms), c = this._hitBox(e), l = e.group, u = 29, d = this.plotHeight - 2;
			if (e.kind === "on_off" && t && e.base !== void 0 && e.step !== void 0) {
				let n = t(e.base), r = t(e.base + e.step);
				u = Math.min(n, r), d = Math.max(4, Math.abs(n - r));
			}
			let f = e.kind === "on_off", p = l ? `group g${l.index}` : i ? "yours" : "", m = this._describe(i, e.start_ms, e.end_ms, yr(e, this.unit));
			return w`<g data-change=${e.start_ms} data-i=${a} data-group=${l ? l.index : ""}
        tabindex="0" role="button" aria-label=${`What was this? ${m}`}
        @click=${(t) => Kr(t) && this._annotateChange(e, t)}
        @keydown=${(t) => Jr(t, () => this._annotateChange(e, t))}>
        <rect class="change ${f ? "" : "outline"} ${p}" x=${o} y=${u} width=${Math.max(6, s)} height=${d}></rect>
        <rect class="hit" x=${c.x} y=${f ? u : $} width=${c.w} height=${f ? d : 16}>
          <title>${r || m}</title>
        </rect>
        ${n?.text ? w`<text class="change-label" x=${n.x} y=${zr + Br * n.row}>${n.text}</text>` : n ? w`<path class="marker" d="M${o + s / 2 - 3} ${23}h6l-3 4z"></path>` : E}
      </g>`;
		});
	}
	_renderBackground(e) {
		let t = e.calm.background;
		if (!t) return E;
		let n = $ + this.plotHeight - 5, r = this._pw;
		return w`<g class="background-strip">
      ${t.stretches.map((e) => {
			let { x: t, w: r } = this._band(e.start, e.end);
			return w`<rect class="background-wash" x=${t} y=${$} width=${r} height=${this.plotHeight}></rect>
          <rect class="background" x=${t} y=${n} width=${r} height="4" rx="2">
            <title>${e.count} small ${e.count === 1 ? "change" : "changes"}</title>
          </rect>`;
		})}
      ${t.items.length <= r / 6 ? t.items.map((e) => {
			let t = P(e.start_ms, this.range, r);
			return w`<line class="background-tick" x1=${t} x2=${t} y1=${n - 2} y2=${n + 6}></line>`;
		}) : E}
    </g>`;
	}
	_renderReadout() {
		let e = this._cursor;
		if (!e || !this._layout) return {
			line: E,
			box: E
		};
		let t = this._pw, n = P(e.ms, this.range, t), r = this._layout.buckets ? this._layout.buckets.find((t) => e.ms >= t.start && e.ms < t.end)?.amount : On(this.points, e.ms), i = r !== void 0 && this._layout.values ? this._layout.values.y(r) : null, { what: a, when: o, span: s, missing: c } = this._readout(e.ms), l = s && e.via !== "hover", u = n > t / 2 ? `right: ${Math.max(0, this._width - (44 + n) + 8)}px` : `left: ${44 + n + 8}px`, d = e.via === "key";
		return {
			line: w`<line class="cursor" x1=${n} x2=${n} y1=${$} y2=${$ + this.plotHeight}></line>
        ${i === null ? E : w`<circle class="cursor-dot" cx=${n} cy=${i} r="3"></circle>`}`,
			box: C`<div
        class="readout"
        style=${u}
        role=${d ? "status" : E}
        aria-live=${d ? "polite" : E}
      >
        ${a ? C`<div class="what">${a}</div>` : E}
        <div class="muted">${o}</div>
        ${l ? C`<button
              class="zoom-to"
              title="Zoom to this (Z)"
              @click=${() => {
				this._cursor = null, this._zoomTo(s);
			}}
            >
              Zoom to this
            </button>` : E}
        ${l ? c.map((e) => C`<button
                  class="zoom-to show-entity"
                  @click=${() => this.dispatchEvent(new CustomEvent("show-entity", {
				detail: { entityId: e },
				bubbles: !0,
				composed: !0
			}))}
                >
                  + Chart ${e}
                </button>`) : E}
      </div>`
		};
	}
	updated() {
		let e = this.renderRoot.querySelector(".readout");
		e && qr(e, this._width);
		let t = this.renderRoot.querySelector(".edge-tip");
		if (t) {
			let e = Number(t.dataset.x);
			t.style.left = `${e - t.offsetWidth / 2}px`, t.style.right = "", qr(t, this._width);
		}
	}
	_renderSummary(e) {
		let { background: t, hidden: n, shown: r } = e.calm;
		if (!t && !n && !this._all) return E;
		let i = r.length;
		return C`<div class="summary">
      <span class="background-text"
        >${n ? `The ${i} biggest changes are marked` : `${i} ${i === 1 ? "change is" : "changes are"} marked`}${t ? `; ${this._backgroundText()}` : ""}.</span
      >
      ${n ? C`<button class="more" @click=${() => this._all = !0}>
            Mark ${n} more
          </button>` : this._all ? C`<button class="more" @click=${() => this._all = !1}>
              Mark fewer
            </button>` : E}
    </div>`;
	}
	render() {
		if (this.lane) return this._renderLane(this._width, Rr);
		let e = this._width, t = this._pw, n = this._layout ?? this._makeLayout(), r = n.values && !n.buckets ? $t(this.points, this.range, t, this._h, 0, n.values.y) : "", i = this._drag, a = this._renderReadout(), o = this.names?.[this.entityId] ?? this.entityId, s = this.time;
		return C`<svg
        viewBox="0 0 ${e} ${this._h}"
        style="height: ${this._h}px"
        preserveAspectRatio="none"
        role="group"
        tabindex="0"
        aria-label=${`${o} history. Drag across it to annotate a span, or tap for a moment. Drag the time axis to pan. Arrow keys read the value at a time; Enter notes a moment there; + and − zoom, [ and ] pan, Z zooms to what the readout is on.`}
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
        ${this._renderValues(n.values)}
        <g transform="translate(${44} 0)">
          ${this._general($, this.plotHeight)} ${this._renderAxes(n)}
          ${this.annotations.map((e) => {
			if (e.end === null) return this._moment(e, $, this.plotHeight);
			let { x: t, w: n } = this._band(e.start, e.end);
			return w`<rect class="band" data-annotation=${e.id} x=${t} y=${$} width=${n} height=${this.plotHeight}
            fill=${I(e)} fill-opacity="0.22" stroke=${I(e)} stroke-opacity="0.6"
            tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${Dn(e.start, e.end, s.language, s.timeZone)}`}
            @click=${(t) => Kr(t) && this._edit(e, t)}
            @keydown=${(t) => Jr(t, () => this._edit(e, t))}
            ><title>${this._describe(e.label, e.start, e.end, this._annotationAmount(e))}</title></rect>`;
		})}
          ${this._renderBackground(n)} ${this._renderChanges(n)}
          ${n.bands.map(({ a: e, label: t }) => {
			if (t.text) return w`<text class="band-label" x=${t.x} y=${zr + Br * t.row}>${t.text}</text>`;
			let { x: n, w: r } = this._band(e.start, e.end);
			return e.end === null ? E : w`<path class="marker" d="M${n + r / 2 - 3} ${23}h6l-3 4z"
              fill=${I(e)}></path>`;
		})}
          ${n.buckets && n.values ? this._renderBars(n.buckets, n.values) : r ? w`<path class="line" d=${r}></path>` : w`<text class="empty" x="8" y=${$ + this.plotHeight / 2}>No numeric history in this period</text>`}
          ${n.dots.map(([e, r]) => w`<circle class="dot" cx=${P(e, this.range, t)} cy=${n.values?.y(r) ?? 0} r="2.5"></circle>`)}
          ${a.line}
          ${i ? w`<rect class="selection" x=${Math.min(i.x0, i.x1)} y=${$}
              width=${Math.max(1, Math.abs(i.x1 - i.x0))} height=${this.plotHeight}></rect>` : E}
          ${this._renderSelection($, this.plotHeight)}
          <rect
            class="axis-hit"
            x="0"
            y=${$ + this.plotHeight}
            width=${t}
            height=${Lr}
          >
            <title>Drag to pan; Shift+drag to zoom to a span</title>
          </rect>
          ${this._brush ? w`<rect class="brush" x=${Math.min(this._brush.x0, this._brush.x1)} y=${$}
              width=${Math.max(1, Math.abs(this._brush.x1 - this._brush.x0))} height=${this.plotHeight + Lr}></rect>` : E}
        </g>
      </svg>
      ${a.box} ${this._renderEdgeTip()} ${this._renderSummary(n)}`;
	}
	_moment(e, t, n) {
		let r = P(e.start, this.range, this._pw), i = I(e), a = this.time;
		return w`<g class="moment" data-annotation=${e.id} tabindex="0" role="button"
      aria-label=${`Edit ${e.label}, a moment at ${Dn(e.start, null, a.language, a.timeZone)}`}
      @click=${(t) => Kr(t) && this._edit(e, t)}
      @keydown=${(t) => Jr(t, () => this._edit(e, t))}>
      <rect class="moment-hit" x=${r - Wr / 2} y=${t} width=${Wr} height=${n}></rect>
      <line x1=${r} x2=${r} y1=${t} y2=${t + n} stroke=${i} stroke-width="2" stroke-dasharray="5 3"></line>
      <path d="M${r} ${t - 6}l5 5-5 5-5-5z" fill=${i}></path>
      <title>${this._describe(e.label, e.start, null, null)}</title>
    </g>`;
	}
	_renderSelection(e, t) {
		let n = this.highlight;
		if (!n) return E;
		let r = this._grip?.now ?? n, i = this._pw, a = P(r.start, this.range, i), o = (e) => this._days ? `${bn(e, this.time)} ${W(e, this.time)}` : W(e, this.time), s = (n, r, i, a) => w`<g class="grip" data-grip=${n} tabindex="0" role="slider"
        aria-label=${i} aria-valuetext=${o(a)} aria-valuenow=${Math.round(a / 1e3)}
        @keydown=${(e) => this._gripKey(e, n)}>
        <rect class="grip-hit" x=${r - Wr / 2} y=${e} width=${Wr} height=${t}></rect>
        <line class="grip-line" x1=${r} x2=${r} y1=${e} y2=${e + t}></line>
        <rect class="grip-knob" x=${r - 4} y=${e + t / 2 - 12} width="8" height="24" rx="4"></rect>
      </g>`;
		if (r.end === null) return w`<g class="selection-moment">
        ${s("at", a, "Moment: arrow keys move it; Shift+drag pulls it into a range", r.start)}
        <path class="grip-head" d="M${a} ${e - 6}l5 5-5 5-5-5z"></path>
      </g>`;
		let c = P(r.end, this.range, i), l = this._grip ? null : n.part, u = l ? P(l.start, this.range, i) : 0, d = l && l.end !== null ? P(l.end, this.range, i) : u;
		return w`
      <rect class="selection" data-grip="body" x=${a} y=${e} width=${Math.max(2, c - a)} height=${t}>
        <title>Drag to move the selection; drag an edge to change it</title>
      </rect>
      ${l && d > u ? w`<rect class="part" x=${u} y=${e + t - 4} width=${d - u} height="4"><title>This meter's own change</title></rect>` : E}
      ${s("start", a, "Start of the selection", r.start)}
      ${s("end", c, "End of the selection", r.end)}`;
	}
	_renderEdgeTip() {
		let e = this._grip, t = C`<div class="sr" aria-live="polite">
      ${e ? "" : this._said}
    </div>`;
		if (!e) return t;
		let n = 44 + P(e.grip === "end" ? e.now.end ?? e.now.start : e.now.start, this.range, this._pw);
		return C`${t}
      <div class="edge-tip" data-x=${Math.round(n)}>${this._said}</div>`;
	}
	_renderLane(e, t) {
		let n = this._drag, r = this._pw, i = this.time;
		return C`<svg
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
          ${this.annotations.map((e) => {
			let { x: n, w: a } = this._band(e.start, e.end), o = e.end === null ? r - n - 6 : a - 6;
			return e.end === null ? w`<g>${this._moment(e, 6, t - 6)}
              ${o > e.label.length * 6.2 ? w`<text class="band-label" x=${n + 7} y=${t / 2 + 4}>${e.label}</text>` : E}</g>` : w`<g>
            <rect class="band" data-annotation=${e.id} x=${n} y="4" width=${a} height=${t - 8} rx="3"
              fill=${I(e)} fill-opacity="0.35" stroke=${I(e)} stroke-opacity="0.8"
              tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${Dn(e.start, e.end, i.language, i.timeZone)}`}
              @click=${(t) => Kr(t) && this._edit(e, t)}
              @keydown=${(t) => Jr(t, () => this._edit(e, t))}
              ><title>${e.label}</title></rect>
            ${o > e.label.length * 6.2 ? w`<text class="band-label" x=${n + (e.end === null ? 6 : 4)} y=${t / 2 + 4}>${e.label}</text>` : E}
          </g>`;
		})}
          ${n ? w`<rect class="selection" x=${Math.min(n.x0, n.x1)} y="0"
              width=${Math.max(1, Math.abs(n.x1 - n.x0))} height=${t}></rect>` : E}
          ${this._renderSelection(0, t)}
        </g>
      </svg>
      ${this._renderEdgeTip()}`;
	}
};
function Kr(e) {
	return !e.detail;
}
function qr(e, t) {
	let n = e.offsetWidth;
	if (!n || !t) return;
	let r = e.style.left ? parseFloat(e.style.left) : t - parseFloat(e.style.right || "0") - n, i = Math.max(0, Math.min(t - n, r));
	(i !== r || e.style.right) && (e.style.left = `${i}px`, e.style.right = "auto");
}
function Jr(e, t) {
	(e.key === "Enter" || e.key === " ") && (e.preventDefault(), t());
}
customElements.get("annotation-chart") || customElements.define("annotation-chart", Gr);
// src/components/annotation-editor.ts
var Yr = class extends k {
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
			_guesses: { state: !0 },
			_confirming: { state: !0 },
			_hints: { state: !0 }
		};
	}
	constructor() {
		super(), this._hintAnchor = null, this._guessFor = "", this._amount = null, this._parts = void 0, this._loadedFor = null, this._sentState = "", this.labels = [], this.candidates = [], this._label = "", this._tags = "", this._note = "", this._start = 0, this._end = null, this._entities = [], this._busy = !1, this._error = "", this._snapped = "", this._guesses = [], this._confirming = !1, this._hints = [];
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
      .guess .pct {
        opacity: 0.7;
        font-size: 0.85em;
      }
    `];
	}
	willUpdate() {
		this.draft || (this._loadedFor = null), this.draft && this.draft !== this._loadedFor && (this._loadedFor = this.draft, this._label = this.draft.label, this._tags = this.draft.tags.join(", "), this._note = this.draft.note, this._start = this.draft.start, this._end = this.draft.end, this._entities = [...this.draft.entity_ids], this._amount = this.draft.amount ?? null, this._parts = this.draft.parts, this._error = "", this._snapped = "", this._guesses = [], this._guessFor = "", this._confirming = !1, this._sentState = "", this._hints = [], this._hintAnchor = null, this._loadHints(this.draft));
	}
	updated() {
		this._loadGuesses(), this._sendState();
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
			let r = await Pt(this.hass, [t, ...n], e.start, e.end);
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
		let n = { ...this._parts ?? {} }, [r] = this._entities;
		r && !n[r] && this._hintAnchor?.start_ms != null && (n[r] = Xr({ [r]: this._hintAnchor })[r]), n[e] = Xr({ [e]: t.part })[e], this._parts = n, this._entities = [...this._entities, e];
	}
	async _loadGuesses() {
		if (!this.hass || !this.draft || this.draft.id || !this._entities.length) return;
		let e = `${this._entities.join(",")}|${this._start}|${this._end}|${this._amount}`;
		if (e === this._guessFor) return;
		this._guessFor = e;
		let t = this.draft;
		if (t.suggestions?.length && this._start === t.start && this._end === t.end && [...this._entities].sort().join() === [...t.entity_ids].sort().join()) this._guesses = t.suggestions;
		else try {
			let t = this._entities.length > 1 && this._end !== null ? await Ft(this.hass, this._entities, this._start, this._end) : [];
			t.length || (t = await At(this.hass, this._entities[0], this._start, this._end, this._amount)), e === this._guessFor && (this._guesses = t);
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
					let e = await gt(this.hass, {
						id: this.draft?.id,
						start: this._start,
						end: this._end,
						label: this._label,
						note: this._note,
						tags: An(this._tags),
						entity_ids: this._entities,
						amount: this._amount,
						parts: this._parts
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
		if (this.hass && e) {
			if (!this._confirming) this._confirming = !0, await this.updateComplete, this.renderRoot.querySelector("button.confirm-delete")?.focus();
			else {
				this._confirming = !1, this._busy = !0;
				try {
					await _t(this.hass, e), this._emit("deleted", { id: e });
				} catch (e) {
					this._error = e?.message ?? String(e);
				} finally {
					this._busy = !1;
				}
			}
		}
	}
	async snap() {
		if (!this.hass || !this._entities.length) return;
		let e = this._entities[0], t = this._end ?? this._start + 18e5, n = this._end === null ? this._start - 18e5 : this._start;
		try {
			let [r] = await yt(this.hass, e, n, t);
			if (this._entities.length > 1) {
				let e = r && r.end_ms > r.start_ms;
				await this._snapParts(e ? r.start_ms : n, e ? r.end_ms : t);
			} else if (r) {
				this._start = r.start_ms, this._end = r.end_ms > r.start_ms ? r.end_ms : null;
				let t = r.amount ?? r.change;
				r.amount !== void 0 && (this._amount = r.amount), this._snapped = r.kind === "on_off" && r.step !== void 0 ? `Snapped to one appliance's on and off: ${Nn(r.step, J(this.hass, e))} for ${Math.round((r.end_ms - r.start_ms) / 6e4)} min.` : t === void 0 ? `Snapped to the ${r.kind}.` : `Snapped to the ${r.kind}: ${Y(t, J(this.hass, e))}.`;
			} else {
				this._snapped = "No clear change in that span.";
				return;
			}
		} catch (e) {
			this._snapped = e?.message ?? String(e);
		}
		await this.updateComplete, this.focusLabel();
	}
	async _snapParts(e, t) {
		if (!this.hass) return;
		let n = await Pt(this.hass, this._entities, e, t), r = Object.values(n).filter((e) => e.amount && e.start_ms !== null && e.end_ms !== null);
		r.length ? (this._parts = Xr(n), this._start = Math.min(...r.map((e) => e.start_ms)), this._end = Math.max(...r.map((e) => e.end_ms)), this._amount = n[this._entities[0]]?.amount ?? null, this._snapped = `Snapped to each meter's own change: ${this._entities.map((e) => `${q(this.hass, e)} ${this._partAmount(e)}`).join(" · ")}.`) : this._snapped = "No clear change in that span.";
	}
	async _tick(e, t) {
		if (this._entities = t ? [...this._entities, e] : this._entities.filter((t) => t !== e), !t || !this.hass || this._end === null || this._entities.length < 2) return;
		let n = this._entities.filter((e) => !this._parts?.[e]);
		if (!n.length) return;
		let r = [this._start, this._end];
		try {
			let e = await Pt(this.hass, this._entities, this._start, this._end);
			if (r[0] !== this._start || r[1] !== this._end) return;
			let t = Xr(e), i = { ...this._parts ?? {} };
			for (let e of n) t[e] && (i[e] = t[e]);
			this._parts = i, this.requestUpdate();
		} catch {}
	}
	setSpan(e, t, n) {
		(e !== this._start || t !== this._end || n) && (this._start = Math.round(e), this._end = t === null ? null : Math.round(t), n && (this._amount = null, this._parts = void 0, this._snapped = "", this._remeasure()));
	}
	async _remeasure() {
		let e = this.hass;
		if (!e || this._end === null || !this._entities.length) return;
		let t = [this._start, this._end];
		try {
			let n = await Pt(e, this._entities, this._start, this._end);
			if (t[0] !== this._start || t[1] !== this._end) return;
			this._entities.length > 1 && (this._parts = Xr(n)), this._amount = n[this._entities[0]]?.amount ?? null, this.requestUpdate();
		} catch {}
	}
	_setMoment(e) {
		this._amount = null, this._parts = void 0, e ? this._end = null : (this._end = this._start + 6e5, this._remeasure());
	}
	_measured() {
		if (!this.hass || this._end === null || this._entities.length !== 1 || this._amount === null || this._amount === void 0) return "";
		let e = this._entities[0], t = {
			amount: this._amount,
			start_ms: this._start,
			end_ms: this._end
		}, n = this._partAmount(e, t);
		return n ? ` · ≈${n}` : "";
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
		if (t.amount === 0 && t.start_ms === null) return "no change";
		let n = J(this.hass, e);
		if (/^k?W$/.test(n) && t.start_ms !== null && t.end_ms !== null && t.end_ms > t.start_ms) {
			let e = (t.end_ms - t.start_ms) / 36e5;
			return Nn(t.amount / e, n);
		}
		return Y(t.amount, n);
	}
	_partText(e) {
		let t = this._partAmount(e);
		return t ? ` · ${t}` : "";
	}
	render() {
		let e = this.hass;
		if (!e || !this.draft) return E;
		let t = !!this.draft.id;
		return C`<form
      @submit=${(e) => {
			e.preventDefault(), this.save();
		}}
      @keydown=${(e) => {
			e.key === "Escape" && (e.stopPropagation(), this._emit("cancel"));
		}}
    >
      <div class="muted heading">
        ${t ? "Edit" : "New"}
        ${this._entities.length ? "annotation" : "general annotation"} ·
        ${this._end === null ? "Moment · " : ""}${Cn(this._start, R(e))},
        ${G(this._start, this._end, R(e))}${this._measured()}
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
        ${this._guesses.length ? C`<div class="chips wide guesses">
              <span class="muted">Looks like:</span>
              ${this._guesses.map((e) => C`<button
                    type="button"
                    class="chip guess"
                    title=${e.why ?? ""}
                    @click=${() => this._label = e.label}
                  >
                    ${e.source === "typical" ? "maybe " : ""}${e.label}
                    <span class="pct">${Math.round(e.confidence * 100)}%</span>
                  </button>`)}
              ${Pn(this._guesses).map((e) => C`<span class="muted why">${e}</span>`)}
            </div>` : E}
        ${this.labels.length ? C`<div class="chips wide">
              <span class="muted">Label as:</span>
              ${this.labels.slice(0, 10).map((e) => C`<button
                      type="button"
                      class="chip"
                      @click=${() => this._label = e}
                    >
                      ${e}
                    </button>`)}
            </div>` : E}
        <label
          >${this._end === null ? "At" : "Start"}
          <input
            name="start"
            type="datetime-local"
            .value=${jn(this._start)}
            @change=${(e) => {
			let t = Mn(e.target.value);
			t !== null && t !== this._start && (this._start = t, this._amount = null, this._parts = void 0);
		}}
          />
        </label>
        ${this._end === null ? C`<div class="moment-kind">
              <span class="muted">A moment: one time, no length.</span>
              <button
                type="button"
                class="make-range"
                @click=${() => this._setMoment(!1)}
              >
                Make it a range
              </button>
            </div>` : C`<label
              >End
              <span class="end-row">
                <input
                  name="end"
                  type="datetime-local"
                  .value=${jn(this._end)}
                  @change=${(e) => {
			let t = Mn(e.target.value);
			t !== null && (t !== this._end && (this._amount = null, this._parts = void 0), this._end = t);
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
          ${[...this._entities, ...this.candidates.filter((e) => !this._entities.includes(e))].map((t) => C`<label class="check">
                  <input
                    type="checkbox"
                    .checked=${this._entities.includes(t)}
                    @change=${(e) => void this._tick(t, e.target.checked)}
                  />
                  ${q(e, t)}${this._partText(t)} </label
                >${this.candidates.includes(t) ? E : C`<button
                      type="button"
                      class="quiet show-entity"
                      title="Add a chart for ${q(e, t)}"
                      @click=${() => this._emit("show-entity", { entityId: t })}
                    >
                      Chart
                    </button>`}`)}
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
            ${Object.keys(e.states).filter((e) => !this._entities.includes(e)).sort().map((t) => C`<option value=${t}>${q(e, t)}</option>`)}
          </datalist>
          ${this._entities.length ? E : C`<span class="muted general-hint"
                >General: on no entity, shown across every chart.</span
              >`}
        </fieldset>
        ${this._hints.filter((e) => !this._entities.includes(e.id)).map((t) => C`<div class="wide muted together-hint" role="note">
                <span
                  >${q(e, t.id)} changed too
                  (${this._partAmount(t.id, t.part)},
                  ${G(t.part.start_ms, t.part.end_ms, R(e))})</span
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
        <label class="wide"
          >Note
          <textarea
            name="note"
            .value=${this._note}
            @input=${(e) => this._note = e.target.value}
          ></textarea>
        </label>
      </div>
      ${this._error ? C`<div class="error" role="alert">${this._error}</div>` : E}
      ${this._snapped ? C`<div class="muted">${this._snapped}</div>` : E}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        ${this._entities.length ? C`<button
              type="button"
              @click=${() => this.snap()}
              ?disabled=${this._busy}
            >
              Snap to change
            </button>` : E}
        <button
          type="button"
          class="zoom-to"
          title="Show this span with a little either side"
          @click=${() => this._emit("zoom-to", {
			start: this._start,
			end: this._end
		})}
        >
          Zoom to selection
        </button>
        <button
          type="button"
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
        <span class="spacer"></span>
        ${t && this._confirming ? C`<span class="confirm" role="alert"
              >Delete “${this.draft.label}”? This can't be undone.
              <button
                type="button"
                class="error confirm-delete"
                @click=${() => this.remove()}
                ?disabled=${this._busy}
              >
                Delete
              </button>
              <button
                type="button"
                class="quiet keep"
                @click=${() => this._confirming = !1}
              >
                Keep
              </button></span
            >` : t ? C`<button
                type="button"
                class="quiet error delete"
                @click=${() => this.remove()}
                ?disabled=${this._busy}
              >
                Delete
              </button>` : E}
      </div>
    </form>`;
	}
};
function Xr(e) {
	return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, {
		amount: t.amount,
		start_ms: t.start_ms,
		end_ms: t.end_ms
	}]));
}
customElements.get("annotation-editor") || customElements.define("annotation-editor", Yr);
// src/components/entity-picker.ts
var Zr = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
			shown: { attribute: !1 },
			annotated: { attribute: !1 },
			_registries: { state: !0 },
			_energy: { state: !0 },
			_watched: { state: !0 },
			_known: { state: !0 },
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
		super(), this.shown = [], this.annotated = [], this._registries = Re, this._energy = /* @__PURE__ */ new Set(), this._watched = [], this._known = /* @__PURE__ */ new Set(), this._text = "", this._area = "", this._kind = "", this._device = "", this._label = "", this._unavailable = !1, this._ticked = [], this._active = -1;
	}
	static {
		this.styles = [X, o`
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
    `];
	}
	connectedCallback() {
		super.connectedCallback(), this._load();
	}
	async _load() {
		let e = this.hass;
		if (!e) return;
		let [t, n, r, i] = await Promise.all([
			Bt(e).catch(() => Re),
			Vt(e),
			Ct(e).catch(() => []),
			kt(e).catch(() => null)
		]);
		this._registries = t, this._energy = n, this._watched = r, this._known = new Set(i?.known.map((e) => e.entity_id) ?? []);
	}
	_items() {
		if (!this.hass) return [];
		let e = /* @__PURE__ */ new Set([
			...this.annotated,
			...this._known,
			...this._watched.map((e) => e.entity_id)
		]);
		return Ke(this.hass, this._registries, {
			annotated: e,
			energy: this._energy,
			watched: new Set(this._watched.filter((e) => e.enabled).map((e) => e.entity_id)),
			recent: ot()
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
		return n.length ? C`<select
      aria-label=${e}
      class=${t ? "set" : ""}
      @change=${(e) => {
			r(e.target.value), this._active = -1;
		}}
    >
      <option value="" ?selected=${!t}>${e}: all</option>
      ${n.map((e) => C`<option value=${e.id} ?selected=${t === e.id}>
            ${e.name} (${e.count})
          </option>`)}
    </select>` : E;
	}
	render() {
		let e = this._items(), t = Je(e, { unavailable: this._unavailable }), n = Je(e, {
			text: this._text,
			area: this._area,
			kind: this._kind,
			device: this._device,
			label: this._label,
			unavailable: this._unavailable
		}), r = Ye(t), i = Xe(e).map((e) => ({
			...e,
			ids: e.ids.filter((e) => !this.shown.includes(e))
		})), a = n.filter((e) => !this.shown.includes(e.id)), o = r.areas.find((e) => e.id === this._area)?.name, s = e.length - t.length, c = n[this._active];
		return C`<input
        class="search"
        type="search"
        placeholder="Search by name, entity id, area or device"
        aria-label="Search entities"
        role="combobox"
        aria-expanded="true"
        aria-controls="entity-list"
        aria-activedescendant=${c ? `pick-${c.id}` : ""}
        autofocus
        .value=${this._text}
        @input=${(e) => {
			this._text = e.target.value, this._active = -1;
		}}
        @keydown=${(e) => this._key(e, n)}
      />
      ${i.length ? C`<div class="presets" role="group" aria-label="Presets">
            ${i.map((e) => C`<button
                  class="chip preset"
                  ?disabled=${!e.ids.length}
                  title="Add ${e.ids.length}"
                  @click=${() => this._emitAdd(e.ids)}
                >
                  ${e.name} (${e.ids.length})
                </button>`)}
          </div>` : E}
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
          Show unavailable${s ? ` (${s})` : ""}</label
        >
      </div>
      ${(this._area || this._kind) && a.length ? C`<div class="bulk">
            <button
              class="add-group"
              @click=${() => this._emitAdd(a.map((e) => e.id))}
            >
              Add all ${this._kind ? He(this._kind).toLowerCase() : ""}
              ${o ? `in ${o}` : ""} (${a.length})
            </button>
          </div>` : E}
      <ul
        id="entity-list"
        role="listbox"
        aria-multiselectable="true"
        aria-label="Entities"
      >
        ${n.length ? n.slice(0, 200).map((e, t) => {
			let n = this.shown.includes(e.id), r = this._ticked.includes(e.id);
			return C`<li
                id="pick-${e.id}"
                role="option"
                class=${t === this._active ? "active" : ""}
                aria-selected=${r ? "true" : "false"}
                aria-disabled=${n ? "true" : "false"}
                @click=${() => this._toggle(e.id)}
                @dblclick=${() => this._emitAdd([e.id])}
              >
                <input
                  type="checkbox"
                  tabindex="-1"
                  aria-hidden="true"
                  .checked=${r || n}
                  ?disabled=${n}
                />
                <span class="item">
                  <span>${e.name}</span>
                  <span class="sub"
                    >${[
				e.id,
				e.area,
				e.device,
				`${He(e.kind)}${e.unit ? ` · ${e.unit}` : ""}`,
				e.available ? null : "unavailable"
			].filter((e) => e).join(" · ")}</span
                  >
                </span>
                ${n ? C`<span class="badge">shown</span>` : e.annotated ? C`<span class="badge">annotated</span>` : e.energy ? C`<span class="badge">energy</span>` : E}
              </li>`;
		}) : C`<li aria-disabled="true">No entities match.</li>`}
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
        <span class="spacer"></span>
        <span class="muted"
          >${n.length} of ${t.length} · ↑ ↓ move, Space ticks, Enter
          adds</span
        >
      </div>`;
	}
};
customElements.get("annotations-entity-picker") || customElements.define("annotations-entity-picker", Zr);
// src/components/annotations-timeline.ts
var Qr = class extends k {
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
			_rate: { state: !0 },
			_hint: { state: !0 },
			_live: { state: !0 }
		};
	}
	constructor() {
		super(), this._fetched = null, this._fetchedRows = "", this._preset = 24 * M, this._hash = "", this._pushedAt = 0, this._reloads = 0, this._order = [], this._subscribed = !1, this._laneWidth = 1e3, this._onPopState = () => this._readHash(), this._onFullscreen = () => {
			!document.fullscreenElement && this._full && (this._full = !1);
		}, this._onEscape = (e) => {
			e.key === "Escape" && this._full && !this._draft && this._setFull(!1);
		}, this._openedEditor = !1, this.entities = null, this.hours = 24, this.range = Kt(24 * M, Date.now()), this.chartHeight = null, this.syncUrl = !1, this._focus = null, this._heights = {}, this._focusHeight = null, this._full = !1, this._annotations = [], this._history = {}, this._added = [], this._removed = [], this._draft = null, this._live = null, this._labels = [], this._adding = !1, this._views = [], this._view = null, this._viewRows = null, this._naming = !1, this._loading = !1, this._changes = {}, this._showChanges = !1, this._editorAt = null, this._addError = "", this._rate = [], this._hint = !1;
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
      .row header button.rate {
        white-space: nowrap;
      }
      @media (max-width: 480px) {
        .row header {
          flex-wrap: wrap;
        }
        .row header .period {
          order: 3;
          flex-basis: 100%;
        }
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
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        margin: 0 16px 8px;
        padding: 6px 10px;
        border-radius: 6px;
        font-size: 0.9em;
        background: var(--secondary-background-color, #f3f3f3);
      }
      button.rate[aria-pressed="true"] {
        color: var(--primary-color);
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
		if (super.connectedCallback(), this._subscribed = !1, typeof ResizeObserver < "u" && (this._laneObserver = new ResizeObserver((e) => {
			let t = Math.round((e[0]?.contentRect.width ?? 0) - 32 - 44);
			t > 0 && t !== this._laneWidth && (this._laneWidth = t, this.requestUpdate());
		}), this._laneObserver.observe(this)), !this.entities) {
			this._loadRows(), this._views = ct();
			let e = dt();
			e && this._useView(e);
		}
		this._heights = sr(), this.syncUrl && (window.addEventListener("popstate", this._onPopState), this._readHash()), document.addEventListener("fullscreenchange", this._onFullscreen), this.addEventListener("keydown", this._onEscape);
	}
	_loadRows() {
		try {
			let e = JSON.parse(window.localStorage.getItem(ni) ?? "null");
			if (this._hint = window.localStorage.getItem(ri) === null, !e) return;
			this._rate = e.rate ?? [], this._added = e.added ?? [], this._removed = e.removed ?? [], this._order = e.order ?? [], this._showChanges = e.changes === !0;
		} catch {}
	}
	_saveRows() {
		if (!this.entities) try {
			window.localStorage.setItem(ni, JSON.stringify({
				added: this._added,
				removed: this._removed,
				order: this._order.slice(-50),
				changes: this._showChanges,
				rate: this._rate
			}));
		} catch {}
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._laneObserver?.disconnect(), this._unsubscribe?.(), this._unsubscribe = void 0, clearTimeout(this._reloadTimer), this._reloadTimer = void 0, window.removeEventListener("popstate", this._onPopState), document.removeEventListener("fullscreenchange", this._onFullscreen), this.removeEventListener("keydown", this._onEscape);
	}
	go(e, t = this._focus) {
		let n = t !== this._focus;
		this.range = e, this._focus = t, this._writeHash(n);
	}
	_writeHash(e) {
		if (!this.syncUrl) return;
		let t = gr({
			range: this.range,
			focus: this._focus
		});
		if (t === this._hash) return;
		this._hash = t;
		let n = `${window.location.pathname}${window.location.search}${t}`, r = Date.now();
		try {
			e || r - this._pushedAt > 1500 ? window.history.pushState(window.history.state, "", n) : window.history.replaceState(window.history.state, "", n);
		} catch {}
		this._pushedAt = r;
	}
	_readHash() {
		let e = window.location.hash;
		if (e === this._hash) return;
		this._hash = e;
		let t = _r(e);
		t.range && (this.range = t.range), this._focus = t.focus, t.focus && this._plot(t.focus);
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
		let t = pr(e);
		e.entity && this._plot(e.entity), this.go(t ?? this.range, e.entity ?? this._focus), e.create && (this._editorAt = e.entity, this._openedEditor = !0, this._draft = {
			start: e.start ?? Math.round(Date.now() / 6e4) * 6e4,
			end: e.end,
			label: e.label,
			note: e.note,
			tags: [],
			entity_ids: e.entity ? [e.entity] : [],
			amount: null
		});
	}
	_onRangeRequest(e) {
		e.stopPropagation(), this.go(e.detail.range);
	}
	_zoomTo(e, t) {
		this.go(Zn(e, t));
	}
	plotFor(e) {
		if (this._focus === e) {
			let t = window.innerHeight || 800;
			return this._full ? Z(t * .8 - 120) : this._focusHeight ?? Math.max(this._chosen(e), or(t));
		}
		return this._chosen(e);
	}
	_chosen(e) {
		return this._heights[e] ?? this.chartHeight ?? 76;
	}
	_setHeight(e, t, n = !0) {
		this._focus === e ? this._focusHeight = Z(t) : this._heights = n ? cr(e, t) : {
			...this._heights,
			[e]: Z(t)
		};
	}
	_resizeStart(e, t) {
		if (e.button !== 0) return;
		e.preventDefault();
		let n = e.currentTarget;
		n.setPointerCapture?.(e.pointerId);
		let r = e.clientY, i = this.plotFor(t), a = i, o = (e) => {
			a = Z(i + e.clientY - r), this._setHeight(t, a, !1);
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
		e.has("hours") && !t && this.hours && (this.range = Kt(this.hours * M, Date.now()), this._preset = this.hours * M);
	}
	updated() {
		this.toggleAttribute("full", this._full), this._openedEditor && this._draft && (this._openedEditor = !1, this._focusEditor()), this.hass && (this._subscribed || (this._subscribed = !0, this._subscribe()), this._fetched ? this._stale() && !this._reloadTimer && (this._reloadTimer = setTimeout(() => {
			this._reloadTimer = void 0, this._stale() && this.reload();
		}, 200)) : this.reload());
	}
	_stale() {
		let e = this._fetched, t = this.range.to - this.range.from;
		return !e || !$n(this.range, e) || e.to - e.from > 8 * t || this.rows().join(",") !== this._fetchedRows;
	}
	_invalidate() {
		this._fetched = null;
	}
	async _subscribe() {
		let e = this.hass?.connection.subscribeEvents;
		if (e) try {
			this._unsubscribe = await e.call(this.hass.connection, () => {
				this._invalidate(), this.reload();
			}, pt);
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
		if (this._viewRows) return Xt(this._viewRows, this._added, this._removed);
		let e = Xt(Yt(this._inView()), this._added, this._removed), t = e.filter((e) => !this._order.includes(e));
		return t.length && (this._order = [...this._order, ...t], this._saveRows()), e.sort((e, t) => this._order.indexOf(e) - this._order.indexOf(t));
	}
	_inView(e = this._annotations) {
		let { from: t, to: n } = this.range;
		return e.filter((e) => e.start <= n && (e.end ?? e.start) >= t);
	}
	async reload() {
		if (!this.hass) return;
		let e = this.hass;
		clearTimeout(this._reloadTimer), this._reloadTimer = void 0;
		let t = er(this.range, Date.now());
		this._fetched = t, this._fetchedRows = this.rows().join(",");
		let { from: n, to: r } = t, i = ++this._reloads;
		this._loading = !0;
		try {
			let [t, a] = await Promise.all([mt(e, {
				start_ms: Math.floor(n),
				end_ms: Math.ceil(r),
				entity_ids: this.entities ?? void 0,
				include_general: this.entities ? !0 : void 0,
				limit: 2e3
			}), vt(e).catch(() => ({
				labels: [],
				tags: []
			}))]);
			if (i !== this._reloads) return;
			this._annotations = t, this._labels = a.labels;
			let o = this.rows();
			this._fetchedRows = o.join(",");
			let s = await Ot(e, o, n, r).catch(() => ({}));
			if (i !== this._reloads) return;
			this._history = s;
		} finally {
			i === this._reloads && (this._loading = !1);
		}
		this._loadChanges(t);
	}
	async _loadChanges(e = this._fetched ?? this.range) {
		let t = this.hass, { from: n, to: r } = e;
		if (!t || !this._showChanges || this.range.to - this.range.from > 6912e5) {
			this._changes = {};
			return;
		}
		let i = this.rows(), a = Math.min(r, Date.now()), [o, s] = await Promise.all([Promise.all(i.map((e) => jt(t, e, n, a, 100).catch(() => []))), Nt(t, i, n, a).catch(() => [])]);
		this._changes = ii(Object.fromEntries(i.map((e, t) => [e, o[t]])), s);
	}
	_labelsFor(e) {
		if (!e) return this._labels;
		let t = new Set(this._annotations.filter((t) => t.entity_ids.includes(e)).map((e) => e.label.toLowerCase())), n = this._labels.filter((e) => t.has(e.toLowerCase()));
		return n.length ? n : this._labels;
	}
	setRange(e) {
		this.go(e);
	}
	_period(e) {
		this._preset = e, this.go(Kt(e, Date.now()));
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
		let s = this.hass, c = this._history[t] ?? [], l = i ?? (s && r !== null && wn(s, t) ? kn(c, n, r) : null);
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
			amount: e.amount ?? null,
			parts: e.parts ? Object.fromEntries(Object.entries(e.parts).map(([e, t]) => [e, {
				amount: t.amount,
				start_ms: t.start,
				end_ms: t.end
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
	_closeEditor() {
		this._draft = null, this._editorAt = null, this._invalidate(), this.reload();
	}
	addEntity(e) {
		let t = e.trim();
		if (!t || !this.hass) return;
		let n = $r(this.hass, t);
		n ? (this._addError = "", this.addEntities([n])) : this._addError = `No sensor called “${t}”. Pick one from the list.`;
	}
	_removeEntity(e) {
		this._viewRows && this._view ? (this._viewRows = this._viewRows.filter((t) => t !== e), this._added = this._added.filter((t) => t !== e), this._views = lt({
			name: this._view,
			rows: this._viewRows
		})) : (this._added = this._added.filter((t) => t !== e), this._removed.includes(e) || (this._removed = [...this._removed, e]), this._saveRows());
	}
	addEntities(e) {
		if (st(e), this._viewRows && this._view) {
			let t = this._viewRows;
			this._viewRows = [...t, ...e.filter((e) => !t.includes(e))], this._views = lt({
				name: this._view,
				rows: this._viewRows
			});
		} else this._removed = this._removed.filter((t) => !e.includes(t)), this._added = [...this._added, ...e.filter((e) => !this._added.includes(e))], this._saveRows();
		this._adding = !1;
	}
	showEntity(e) {
		this.entities || this.rows().includes(e) || (st([e]), this._plot(e), this._saveRows());
	}
	_useView(e) {
		let t = e ? this._views.find((t) => t.name === e) : void 0;
		this._view = t ? t.name : null, this._viewRows = t ? [...t.rows] : null, t ? (this._added = [], this._removed = []) : this._loadRows(), ft(this._view);
	}
	_saveAsView(e) {
		let t = e.trim();
		if (!t) return;
		this._views = lt({
			name: t,
			rows: this.rows()
		}), this._naming = !1;
		let n = this._views.find((e) => e.name.toLowerCase() === t.toLowerCase());
		this._useView(n?.name ?? t);
	}
	_renderViews() {
		return C`<span class="views">
      <select
        aria-label="View"
        title="Saved views: named sets of charts, kept in this browser"
        @change=${(e) => {
			let t = e.target;
			t.value === ti ? (this._naming = !0, t.value = this._view ?? "") : this._useView(t.value || null);
		}}
      >
        <option value="" ?selected=${!this._view}>
          View: with annotations
        </option>
        ${this._views.map((e) => C`<option value=${e.name} ?selected=${this._view === e.name}>
              View: ${e.name} (${e.rows.length})
            </option>`)}
        <option value=${ti}>Save these charts as a view…</option>
      </select>
      ${this._naming ? C`<input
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
            </button>` : this._view ? C`<button
              class="quiet delete-view"
              title="Delete the view “${this._view}” (the charts stay)"
              @click=${() => {
			this._views = ut(this._view), this._useView(null);
		}}
            >
              Delete view
            </button>` : E}
    </span>`;
	}
	_renderLane() {
		let e = Math.max(100, this._laneWidth), t = this.range, n = this._inView().sort((e, t) => e.start - t.start), r = [], i = n.map((e) => {
			let t = e.end ?? e.start, n = r.findIndex((t) => t < e.start);
			return n === -1 && (n = Math.min(r.length, 2)), r[n] = Math.max(r[n] ?? 0, t), {
				a: e,
				track: n
			};
		}), a = fn(t, e, R(this.hass), Date.now());
		return C`<svg
      class="lane"
      viewBox="0 0 ${e} 40"
      role="group"
      aria-label="All annotations in this period"
    >
      ${a.ticks.map((e) => e.label ? w`<text class="axis ${e.day ? "day" : ""}" x=${e.x} y="39" text-anchor=${e.anchor}>${e.label}</text>` : E)}
      ${a.now ? w`<text class="axis now" x=${a.now.x} y="39" text-anchor=${a.now.anchor}>now</text>` : E}
      ${i.map(({ a: n, track: r }) => {
			let i = Math.max(0, P(n.start, t, e)), a = Math.min(e, P(n.end ?? n.start, t, e)), o = Math.max(3, a - i), s = 2 + r * 10;
			return w`<g tabindex="0" role="button"
          aria-label=${`Edit ${n.label}, ${Dn(n.start, n.end, this.hass?.locale?.language)}`}
          @click=${() => this.edit(n)}
          @keydown=${(e) => {
				(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this.edit(n));
			}}>
          ${n.end === null ? w`<path d="M${i} ${s - 1}l5.5 5.5-5.5 5.5-5.5-5.5z" fill=${I(n)}><title>${n.label}</title></path>
              <rect class="moment-hit" x=${i - 12} y=${s} width="24" height="9"></rect>` : w`<rect x=${i} y=${s} width=${o} height="9" rx="2" fill=${I(n)} fill-opacity="0.8"><title>${n.label}</title></rect>`}
          ${n.end === null ? E : o > n.label.length * 6.2 + 6 ? w`<text x=${i + 3} y=${s + 8}>${n.label}</text>` : E}
        </g>`;
		})}
    </svg>`;
	}
	_periodNote(e) {
		let t = this.hass;
		if (!t || !wn(t, e)) return E;
		let n = L(this._history[e] ?? [], this.range);
		if (!n.length) return E;
		let r = J(t, e), i = n[0][1], a = n[n.length - 1][1];
		return C`<span class="muted period"
      >+${yn(Math.max(0, a - i), r, t.locale?.language)}
      in this period · reads
      ${yn(a, r, t.locale?.language)}</span
    >`;
	}
	_rateToggle(e) {
		let t = this.hass;
		if (!t || !wn(t, e)) return E;
		let n = this._rate.includes(e), r = this.range.to - this.range.from > 6912e5 ? "day" : "hour";
		return C`<button
      class="quiet rate"
      aria-pressed=${n ? "true" : "false"}
      title=${n ? "Show the running total" : `Show the usage per ${r}`}
      @click=${() => {
			this._rate = n ? this._rate.filter((t) => t !== e) : [...this._rate, e], this._saveRows();
		}}
    >
      Per ${r}
    </button>`;
	}
	_legend() {
		return C`<div class="legend muted" role="note">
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
			window.localStorage.setItem(ri, "1");
		} catch {}
	}
	_renderEditor(e, t) {
		let n = this._editorAt ? e.indexOf(this._editorAt) : -1;
		return C`<annotation-editor
      ?hidden=${!this._draft}
      style="order: ${n < 0 ? -1 : 2 * n + 1}"
      .hass=${this.hass}
      .draft=${this._draft}
      .labels=${this._labelsFor(this._draft?.entity_ids[0])}
      .candidates=${t}
      @editor-change=${(e) => this._live = e.detail}
      @show-entity=${(e) => this.showEntity(e.detail.entityId)}
      @zoom-to=${(e) => {
			let { start: t, end: n } = e.detail;
			this._zoomTo(t, n);
		}}
      @saved=${this._closeEditor}
      @deleted=${this._closeEditor}
      @cancel=${() => {
			this._draft = null, this._editorAt = null;
		}}
    ></annotation-editor>`;
	}
	_rowTools(e, t) {
		let n = this._focus === e, r = n && this._focusHeight === null ? null : ar(this.plotFor(e));
		return C`<select
        class="size"
        aria-label="Height of ${t}"
        title="Chart height"
        @change=${(t) => {
			let n = t.target.value, r = tr.find((e) => e.name === n);
			r && this._setHeight(e, r.px);
		}}
      >
        ${r ? E : C`<option value="" selected>
              ${n ? "Tall" : "Custom"}
            </option>`}
        ${tr.map((e) => C`<option value=${e.name} ?selected=${r === e.name}>
              ${e.name}
            </option>`)}
      </select>
      ${n ? C`<button
            class="full"
            aria-pressed=${this._full ? "true" : "false"}
            title=${this._full ? "Leave full screen" : "Fill the screen"}
            @click=${() => void this._setFull(!this._full)}
          >
            ${this._full ? "Exit full screen" : "Full screen"}
          </button>` : C`<button
            class="focus"
            aria-label="Focus on ${t}"
            title="Show only ${t}, tall"
            @click=${() => this.focusOn(e)}
          >
            Focus
          </button>`}`;
	}
	_resizeBar(e, t) {
		return C`<div
      class="resize"
      role="separator"
      aria-orientation="horizontal"
      tabindex="0"
      aria-label="Height of ${t}: drag, or press the up and down arrow keys"
      aria-valuenow=${this.plotFor(e)}
      aria-valuemin=${56}
      aria-valuemax=${nr}
      title="Drag to make the chart taller or shorter"
      @pointerdown=${(t) => this._resizeStart(t, e)}
      @keydown=${(t) => this._resizeKey(t, e)}
    >
      <span></span>
    </div>`;
	}
	_renderStrip(e, t) {
		let n = this.hass, r = q(n, e), i = Math.max(100, this._laneWidth), a = this.range, o = $t(this._history[e] ?? [], a, i, 22, 3), s = t.filter((t) => t.entity_ids.includes(e)), c = (this._showChanges ? this._changes[e] ?? [] : []).filter((e) => e.start_ms <= a.to && e.end_ms >= a.from), l = (e) => P(e, a, i);
		return C`<div class="strip" style="order: ${1e4}">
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
			return w`<rect x=${t} y="0" width=${Math.max(2, Math.min(i, l(e.end ?? e.start)) - t)} height=${22} fill=${I(e)} fill-opacity="0.3"><title>${e.label}</title></rect>`;
		})}
        ${c.map((e) => {
			let t = l(e.start_ms);
			return w`<rect class="strip-change" x=${t} y="1" width=${Math.max(2, l(e.end_ms) - t)} height=${20}></rect>`;
		})}
        ${o ? w`<path class="strip-line" d=${o}></path>` : E}
      </svg>
    </div>`;
	}
	render() {
		let e = this.hass;
		if (!e) return E;
		let t = this.range, n = this.rows(), r = this._focus && n.includes(this._focus) ? this._focus : null, i = r ? [r] : n, a = this._inView(), o = a.filter(Jt), s = t.to - t.from, c = Ht.some((e) => Math.abs(s - e.ms) < 6e4), l = R(e), u = (e, t) => new Date(e).toLocaleString(l.language, {
			...t ? {
				weekday: "short",
				month: "short",
				day: "numeric"
			} : {},
			hour: "numeric",
			minute: "2-digit",
			hour12: l.hour12,
			timeZone: l.timeZone
		}), [d, f] = [B(t.from, l.timeZone), B(t.to, l.timeZone)], p = d.y === f.y && d.mo === f.mo && d.d === f.d, m = `${u(t.from, !0)} – ${u(t.to, !p)}`, h = (e) => e.start_ms <= t.to && e.end_ms >= t.from;
		return C`<nav aria-label="Period">
        ${Ht.map((e) => C`<button
              aria-pressed=${Math.abs(s - e.ms) < 6e4 ? "true" : "false"}
              @click=${() => this._period(e.ms)}
            >
              ${e.label}
            </button>`)}
        <span class="range">${m}</span>
        <span class="steps">
          ${c ? E : C`<button
                class="reset"
                title="Back to the last ${K(this._preset)}"
                @click=${() => this._period(this._preset)}
              >
                Reset zoom
              </button>`}
          <button
            aria-label="Back ${K(s / 2)}"
            title="Back ${K(s / 2)}"
            @click=${() => this.go(Gt(t, -.5))}
          >
            ‹
          </button>
          <button
            class="zoom-out"
            aria-label="Zoom out to ${K(s * 2)}"
            title="Zoom out to ${K(s * 2)} (Ctrl/⌘ + scroll, or pinch)"
            @click=${() => this.go(N(t, 2))}
          >
            −
          </button>
          <button
            class="zoom-in"
            aria-label="Zoom in to ${K(s / 2)}"
            title="Zoom in to ${K(s / 2)} (Ctrl/⌘ + scroll, or pinch)"
            @click=${() => this.go(N(t, .5))}
          >
            +
          </button>
          <button
            aria-label="Forward ${K(s / 2)}"
            title="Forward ${K(s / 2)}"
            @click=${() => this.go(Gt(t, .5))}
          >
            ›
          </button>
        </span>
      </nav>
      ${r ? C`<div class="focus-bar">
            <button class="back" @click=${() => this.focusOn(null)}>
              ‹ All charts
            </button>
            <span class="muted"
              >${q(e, r)} · Ctrl/⌘ + scroll or pinch to zoom,
              drag the time axis to pan</span
            >
          </div>` : E}
      ${this._renderLane()}
      ${this.entities ? E : C`<div class="row general-row">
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
              .time=${l}
              .annotations=${o}
              .highlight=${this.highlightFor("")}
              @annotate=${this._onAnnotate}
              @edit-annotation=${this._onEdit}
              @edge-change=${this._onEdge}
            ></annotation-chart>
          </div>`}
      ${this._hint && !this.entities ? C`<div class="hint" role="note">
            <span
              >Drag across a chart to annotate. Hover, or press and hold on a
              phone, to read the values. Ctrl/⌘ + scroll or pinch to zoom; drag
              the time axis to pan.</span
            >
            <button class="quiet" @click=${() => this._dismissHint()}>
              Got it
            </button>
          </div>` : E}
      <div class="rows">
        ${this._renderEditor(i, n)}
        ${i.length ? i.map((i, s) => {
			let c = q(e, i);
			return C`<div
                class="row ${r ? "focused" : ""}"
                style="order: ${2 * s}"
              >
                <header>
                  <span class="name">${c}</span>
                  ${this._periodNote(i)} ${this._rateToggle(i)}
                  ${this._rowTools(i, c)}
                  ${this.entities || r ? E : C`<button
                        class="quiet remove"
                        aria-label="Remove ${c} from the graph"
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
                  .annotations=${a.filter((e) => e.entity_ids.includes(i))}
                  .general=${o}
                  .highlight=${this.highlightFor(i)}
                  .changes=${this._showChanges ? (this._changes[i] ?? []).filter(h) : []}
                  .names=${Object.fromEntries(n.map((t) => [t, q(e, t)]))}
                  .unit=${J(e, i)}
                  .cumulative=${wn(e, i)}
                  .rate=${this._rate.includes(i)}
                  .time=${l}
                  @annotate=${this._onAnnotate}
                  @edit-annotation=${this._onEdit}
                  @range-request=${this._onRangeRequest}
                  @edge-change=${this._onEdge}
                  @show-entity=${(e) => this.showEntity(e.detail.entityId)}
                ></annotation-chart>
                ${this._resizeBar(i, c)}
              </div>`;
		}) : C`<div class="empty muted">
              ${this._loading ? "Loading…" : "No annotations in this period. Add an entity below, then drag across its chart to annotate."}
            </div>`}
        ${r ? n.filter((e) => e !== r).map((e) => this._renderStrip(e, a)) : E}
      </div>
      ${this.entities ? C`<div class="add card-add">
            ${i.length ? C`<button
                  class="add-annotation"
                  @click=${() => this._newAnnotation(i[0])}
                >
                  + Add annotation
                </button>` : E}
            <span class="muted"
              >Drag across a chart to annotate; Ctrl/⌘ + scroll or pinch to
              zoom.</span
            >
          </div>` : C`${this._adding ? C`<annotations-entity-picker
                  .hass=${e}
                  .shown=${n}
                  .annotated=${Yt(this._annotations)}
                  @add-entities=${(e) => this.addEntities(e.detail.ids)}
                  @close=${() => this._adding = !1}
                ></annotations-entity-picker>` : E}
            <div class="add">
              ${this._adding ? E : C`<button
                    class="add-entity"
                    @click=${() => this._openPicker()}
                  >
                    + Add entity
                  </button>`}
              ${this._renderViews()}
              ${this._addError ? C`<span class="error" role="alert"
                    >${this._addError}</span
                  >` : E}
              ${i.length ? C`<button @click=${() => this._newAnnotation(i[0])}>
                    + New annotation
                  </button>` : E}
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
              ${this._showChanges ? this._legend() : E}
              <span class="muted"
                >Drag across a chart to annotate a span; tap for a moment; tap a
                dashed change to say what it was. Use the General lane for
                things on no entity, like a holiday.</span
              >
            </div>`}`;
	}
};
function $r(e, t) {
	if (e.states[t]) return t;
	let n = t.toLowerCase(), r = Tn(e), i = r.filter((t) => q(e, t).toLowerCase() === n);
	if (i.length === 1) return i[0];
	let a = r.filter((t) => t.toLowerCase().includes(n) || q(e, t).toLowerCase().includes(n));
	return a.length === 1 ? a[0] : null;
}
var ei = 6, ti = "\0save", ni = "annotations.timeline.rows", ri = "annotations.timeline.hint";
function ii(e, t) {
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
					index: t % ei,
					parts: e.parts,
					start_ms: e.start_ms,
					end_ms: e.end_ms
				}
			}), n[r.entity_id] = a.sort((e, t) => e.start_ms - t.start_ms);
		}
	}), n;
}
customElements.get("annotations-timeline") || customElements.define("annotations-timeline", Qr);
// src/panel.ts
var ai = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
			narrow: { type: Boolean },
			route: { attribute: !1 },
			_tab: { state: !0 },
			_pending: { state: !0 }
		};
	}
	constructor() {
		super(), this._synced = !1, this._link = "", this.narrow = !1, this._tab = "timeline", this._pending = 0;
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
    /* A phone: the five tabs fit on one line (none cut off at the edge). */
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
        font-size: 0.92em;
      }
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
		this.style.colorScheme = Fn(this.hass);
	}
	async _openLink() {
		let e = window.location.search;
		if (!e) {
			this._link = "";
			return;
		}
		if (e === this._link) return;
		this._link = e;
		let t = fr(e, Date.now());
		if (!t) return;
		this._tab = "timeline", await this.updateComplete;
		let n = this.renderRoot.querySelector("annotations-timeline");
		if (n) {
			try {
				window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash);
			} catch {}
			n.openLink(t);
		}
	}
	updated() {
		this._openLink(), this.hass && !this._synced && (this._synced = !0, Et(this.hass).catch(() => void 0));
	}
	_tabButton(e, t, n = 0) {
		return C`<button
      role="tab"
      aria-selected=${this._tab === e ? "true" : "false"}
      @click=${() => this._tab = e}
    >
      ${t} ${n ? C`<span class="badge">${n}</span>` : ""}
    </button>`;
	}
	async _show(e) {
		this._tab = "timeline", await this.updateComplete;
		let t = this.renderRoot.querySelector("annotations-timeline");
		if (!t) return;
		for (let n of e.entity_ids) t.showEntity(n);
		let n = e.end ?? e.start, r = Math.max(2 * M, (n - e.start) * 2);
		t.setRange({
			from: e.start - r,
			to: n + r
		}), t.edit(e);
	}
	_body() {
		switch (this._tab) {
			case "prompts": return C`<annotations-prompts
          .hass=${this.hass}
        ></annotations-prompts>`;
			case "list": return C`<annotations-list
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-list>`;
			case "library": return C`<annotations-library
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-library>`;
			case "settings": return C`<annotations-settings
          .hass=${this.hass}
        ></annotations-settings>`;
			default: return C`<annotations-timeline
          sync-url
          .hass=${this.hass}
        ></annotations-timeline>`;
		}
	}
	render() {
		return C`<header>
        ${this.narrow ? C`<ha-menu-button
              .hass=${this.hass}
              .narrow=${this.narrow}
            ></ha-menu-button>` : E}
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
customElements.get("annotations-panel") || customElements.define("annotations-panel", ai);
// src/card.ts
var oi = class extends k {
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
		if (e.chart_height !== void 0 && ir(e.chart_height) === null) throw Error("chart_height must be S, M, L, XL or a number of px");
		this._config = e;
	}
	getCardSize() {
		let e = ir(this._config?.chart_height) ?? 76, t = Math.max(3, Math.ceil((e + 70) / 50));
		return 2 + (this._config?.entities?.length ?? 2) * t;
	}
	willUpdate() {
		this.style.colorScheme = Fn(this.hass);
	}
	render() {
		return C`<ha-card>
      ${this._config?.title ? C`<div class="header">${this._config.title}</div>` : ""}
      <annotations-timeline
        .hass=${this.hass}
        .entities=${this._config?.entities?.length ? this._config.entities : null}
        .hours=${this._config?.hours_to_show ?? 24}
        .chartHeight=${ir(this._config?.chart_height)}
      ></annotations-timeline>
    </ha-card>`;
	}
};
customElements.get("annotations-card") || customElements.define("annotations-card", oi);
var si = window;
si.customCards = si.customCards ?? [], si.customCards.some((e) => e.type === "annotations-card") || si.customCards.push({
	type: "annotations-card",
	name: "Annotations",
	description: "History with annotations as bands; drag to annotate."
});
// src/components/quick-annotate.ts
async function ci(e, t, n = Date.now()) {
	let r = R(e);
	if (/^(sensor|number|input_number)\./.test(t)) try {
		let i = [...await jt(e, t, n - 216e5, n, 50)].sort((e, t) => t.end_ms - e.end_ms)[0];
		if (i) {
			let n = i.amount ?? i.change ?? null, a = J(e, t), o = i.end_ms > i.start_ms ? i.end_ms : null;
			return {
				start: i.start_ms,
				end: o,
				amount: n,
				text: [n === null ? null : Y(Math.abs(n), a), G(i.start_ms, o, r)].filter((e) => e).join(" · ")
			};
		}
	} catch {}
	let i = e.states[t]?.last_changed, a = i ? Date.parse(i) : NaN;
	if (!Number.isFinite(a)) return null;
	let o = e.states[t]?.state;
	return {
		start: a,
		end: null,
		amount: null,
		text: `${o ? `${o} since ` : ""}${W(a, r)}`
	};
}
var li = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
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
	constructor() {
		super(), this.entityId = null, this.label = "", this._when = "now", this._last = void 0;
		let e = Math.round(Date.now() / 6e4) * 6e4;
		this._start = e - 18e5, this._end = e, this._labels = [], this._busy = !1, this._error = "", this._note = "", this._tags = "";
	}
	static {
		this.styles = [X, o`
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
      .range {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
        margin-top: 4px;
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
    `];
	}
	async show() {
		await this.updateComplete, this.renderRoot.querySelector("dialog")?.showModal?.(), this.renderRoot.querySelector("input[name=label]")?.focus();
		let e = this.hass;
		e && (vt(e).then((e) => this._labels = e.labels.slice(0, 8)).catch(() => void 0), this._last = this.entityId ? await ci(e, this.entityId).catch(() => null) : null);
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
			start: Math.round(e),
			end: null,
			amount: null
		};
	}
	async save() {
		let e = this.hass;
		if (!e) return;
		let t = this.label.trim();
		if (!t) this._error = "Add a label first.";
		else {
			this._busy = !0, this._error = "";
			try {
				let { start: n, end: r, amount: i } = this.span();
				await gt(e, {
					start: n,
					end: r,
					label: t,
					note: this._note,
					tags: An(this._tags),
					entity_ids: this.entityId ? [this.entityId] : [],
					amount: i
				}), di(`Annotated “${t}”`), this.close();
			} catch (e) {
				this._error = e?.message ?? "Couldn't save.";
			} finally {
				this._busy = !1;
			}
		}
	}
	_panelLink() {
		let { start: e, end: t } = this.span();
		return mr({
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
		this.close(), ui(t);
	}
	render() {
		let e = this.hass;
		if (!e) return E;
		let t = this.entityId ? q(e, this.entityId) : null, n = this._last;
		return C`<dialog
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
            maxlength="64"
            autocomplete="off"
            .value=${this.label}
            @input=${(e) => this.label = e.target.value}
          />
        </label>
        ${this._labels.length ? C`<div class="chips">
              ${this._labels.map((e) => C`<button
                    type="button"
                    class="chip"
                    @click=${() => this.label = e}
                  >
                    ${e}
                  </button>`)}
            </div>` : E}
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
          ${this.entityId ? C`<label class="choice"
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
              >` : E}
          <label class="choice"
            ><input
              type="radio"
              name="when"
              value="range"
              .checked=${this._when === "range"}
              @change=${() => this._when = "range"}
            />A time range</label
          >
          ${this._when === "range" ? C`<div class="range">
                <label class="field"
                  >From
                  <input
                    type="datetime-local"
                    name="start"
                    .value=${jn(this._start)}
                    @change=${(e) => {
			let t = Mn(e.target.value);
			t !== null && (this._start = t);
		}}
                /></label>
                <label class="field"
                  >To
                  <input
                    type="datetime-local"
                    name="end"
                    .value=${jn(this._end)}
                    @change=${(e) => {
			let t = Mn(e.target.value);
			t !== null && (this._end = t);
		}}
                /></label>
              </div>` : E}
        </fieldset>
        <label class="field"
          >Note
          <textarea
            name="note"
            rows="2"
            .value=${this._note}
            @input=${(e) => this._note = e.target.value}
          ></textarea>
        </label>
        <label class="field"
          >Tags
          <input
            name="tags"
            placeholder="comma, separated"
            .value=${this._tags}
            @input=${(e) => this._tags = e.target.value}
          />
        </label>
        ${this._error ? C`<div class="error" role="alert">${this._error}</div>` : E}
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
function ui(e) {
	window.history.pushState(null, "", e), window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: !1 } }));
}
function di(e) {
	document.querySelector("home-assistant")?.dispatchEvent(new CustomEvent("hass-notification", {
		detail: { message: e },
		bubbles: !0,
		composed: !0
	}));
}
customElements.get("annotations-quick-annotate") || customElements.define("annotations-quick-annotate", li);
function fi(e, t, n = "") {
	let r = document.createElement("annotations-quick-annotate");
	return r.hass = e, r.entityId = t, r.label = n, document.body.appendChild(r), r.show(), r;
}
// src/features.ts
var pi = "annotations-annotate-feature", mi = "annotations-annotate-card", hi = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
			context: { attribute: !1 },
			_config: { state: !0 }
		};
	}
	static getStubConfig() {
		return { type: `custom:${pi}` };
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
		e.stopPropagation(), this.hass && fi(this.hass, this.context?.entity_id ?? null, this._config?.label ?? "");
	}
	render() {
		let e = this.context?.entity_id, t = this.hass && e ? q(this.hass, e) : "";
		return C`<button
      aria-label=${t ? `Annotate ${t}` : "Annotate"}
      @click=${this._open}
    >
      <ha-icon icon="mdi:tag-plus-outline"></ha-icon>
      Annotate
    </button>`;
	}
}, gi = class extends k {
	static {
		this.properties = {
			hass: { attribute: !1 },
			_config: { state: !0 }
		};
	}
	static getStubConfig() {
		return { type: `custom:${mi}` };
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
		if (!e || !t) return E;
		let n = t.entity ?? null, r = t.name ?? (n ? q(e, n) : "Something happened");
		return C`<ha-card>
      <button
        aria-label="Annotate ${r}"
        @click=${() => fi(e, n, t.label ?? "")}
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
customElements.get("annotations-annotate-feature") || customElements.define(pi, hi), customElements.get("annotations-annotate-card") || customElements.define(mi, gi);
function _i(e = window) {
	let t = e.customCardFeatures ??= [];
	t.some((e) => e.type === "annotations-annotate-feature") || t.push({
		type: pi,
		name: "Annotate",
		configurable: !1,
		isSupported: (e, t) => !!t?.entity_id,
		supported: (e) => !!e
	});
	let n = e.customCards ??= [];
	n.some((e) => e.type === "annotations-annotate-card") || n.push({
		type: mi,
		name: "Annotate button",
		description: "One button to annotate an entity (or add a general annotation) from any dashboard."
	});
}
_i();
