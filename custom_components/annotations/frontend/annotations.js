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
var ae = globalThis, oe = (e) => e, se = ae.trustedTypes, ce = se ? se.createPolicy("lit-html", { createHTML: (e) => e }) : void 0, le = "$lit$", y = `lit$${Math.random().toFixed(9).slice(2)}$`, ue = "?" + y, de = `<${ue}>`, b = document, x = () => b.createComment(""), S = (e) => e === null || typeof e != "object" && typeof e != "function", fe = Array.isArray, pe = (e) => fe(e) || typeof e?.[Symbol.iterator] == "function", me = "[ 	\n\f\r]", C = /<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g, he = /-->/g, ge = />/g, w = RegExp(`>|${me}(?:([^\\s"'>=/]+)(${me}*=${me}*(?:[^ \t\n\f\r"'\`<>=]|("|')|))|$)`, "g"), _e = /'/g, ve = /"/g, ye = /^(?:script|style|textarea|title)$/i, be = (e) => (t, ...n) => ({
	_$litType$: e,
	strings: t,
	values: n
}), T = be(1), E = be(2), D = Symbol.for("lit-noChange"), O = Symbol.for("lit-nothing"), xe = /* @__PURE__ */ new WeakMap(), k = b.createTreeWalker(b, 129);
function Se(e, t) {
	if (!fe(e) || !e.hasOwnProperty("raw")) throw Error("invalid template strings array");
	return ce === void 0 ? t : ce.createHTML(t);
}
var Ce = (e, t) => {
	let n = e.length - 1, r = [], i, a = t === 2 ? "<svg>" : t === 3 ? "<math>" : "", o = C;
	for (let t = 0; t < n; t++) {
		let n = e[t], s, c, l = -1, u = 0;
		for (; u < n.length && (o.lastIndex = u, c = o.exec(n), c !== null);) u = o.lastIndex, o === C ? c[1] === "!--" ? o = he : c[1] === void 0 ? c[2] === void 0 ? c[3] !== void 0 && (o = w) : (ye.test(c[2]) && (i = RegExp("</" + c[2], "g")), o = w) : o = ge : o === w ? c[0] === ">" ? (o = i ?? C, l = -1) : c[1] === void 0 ? l = -2 : (l = o.lastIndex - c[2].length, s = c[1], o = c[3] === void 0 ? w : c[3] === "\"" ? ve : _e) : o === ve || o === _e ? o = w : o === he || o === ge ? o = C : (o = w, i = void 0);
		let d = o === w && e[t + 1].startsWith("/>") ? " " : "";
		a += o === C ? n + de : l >= 0 ? (r.push(s), n.slice(0, l) + le + n.slice(l) + y + d) : n + y + (l === -2 ? t : d);
	}
	return [Se(e, a + (e[n] || "<?>") + (t === 2 ? "</svg>" : t === 3 ? "</math>" : "")), r];
}, we = class e {
	constructor({ strings: t, _$litType$: n }, r) {
		let i;
		this.parts = [];
		let a = 0, o = 0, s = t.length - 1, c = this.parts, [l, u] = Ce(t, n);
		if (this.el = e.createElement(l, r), k.currentNode = this.el.content, n === 2 || n === 3) {
			let e = this.el.content.firstChild;
			e.replaceWith(...e.childNodes);
		}
		for (; (i = k.nextNode()) !== null && c.length < s;) {
			if (i.nodeType === 1) {
				if (i.hasAttributes()) for (let e of i.getAttributeNames()) if (e.endsWith(le)) {
					let t = u[o++], n = i.getAttribute(e).split(y), r = /([.?@])?(.*)/.exec(t);
					c.push({
						type: 1,
						index: a,
						name: r[2],
						strings: n,
						ctor: r[1] === "." ? Oe : r[1] === "?" ? ke : r[1] === "@" ? Ae : De
					}), i.removeAttribute(e);
				} else e.startsWith(y) && (c.push({
					type: 6,
					index: a
				}), i.removeAttribute(e));
				if (ye.test(i.tagName)) {
					let e = i.textContent.split(y), t = e.length - 1;
					if (t > 0) {
						i.textContent = se ? se.emptyScript : "";
						for (let n = 0; n < t; n++) i.append(e[n], x()), k.nextNode(), c.push({
							type: 2,
							index: ++a
						});
						i.append(e[t], x());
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
function A(e, t, n = e, r) {
	if (t === D) return t;
	let i = r === void 0 ? n._$Cl : n._$Co?.[r], a = S(t) ? void 0 : t._$litDirective$;
	return i?.constructor !== a && (i?._$AO?.(!1), a === void 0 ? i = void 0 : (i = new a(e), i._$AT(e, n, r)), r === void 0 ? n._$Cl = i : (n._$Co ??= [])[r] = i), i !== void 0 && (t = A(e, i._$AS(e, t.values), i, r)), t;
}
var Te = class {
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
		k.currentNode = r;
		let i = k.nextNode(), a = 0, o = 0, s = n[0];
		for (; s !== void 0;) {
			if (a === s.index) {
				let t;
				s.type === 2 ? t = new Ee(i, i.nextSibling, this, e) : s.type === 1 ? t = new s.ctor(i, s.name, s.strings, this, e) : s.type === 6 && (t = new je(i, this, e)), this._$AV.push(t), s = n[++o];
			}
			a !== s?.index && (i = k.nextNode(), a++);
		}
		return k.currentNode = b, r;
	}
	p(e) {
		let t = 0;
		for (let n of this._$AV) n !== void 0 && (n.strings === void 0 ? n._$AI(e[t]) : (n._$AI(e, n, t), t += n.strings.length - 2)), t++;
	}
}, Ee = class e {
	get _$AU() {
		return this._$AM?._$AU ?? this._$Cv;
	}
	constructor(e, t, n, r) {
		this.type = 2, this._$AH = O, this._$AN = void 0, this._$AA = e, this._$AB = t, this._$AM = n, this.options = r, this._$Cv = r?.isConnected ?? !0;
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
		e = A(this, e, t), S(e) ? e === O || e == null || e === "" ? (this._$AH !== O && this._$AR(), this._$AH = O) : e !== this._$AH && e !== D && this._(e) : e._$litType$ === void 0 ? e.nodeType === void 0 ? pe(e) ? this.k(e) : this._(e) : this.T(e) : this.$(e);
	}
	O(e) {
		return this._$AA.parentNode.insertBefore(e, this._$AB);
	}
	T(e) {
		this._$AH !== e && (this._$AR(), this._$AH = this.O(e));
	}
	_(e) {
		this._$AH !== O && S(this._$AH) ? this._$AA.nextSibling.data = e : this.T(b.createTextNode(e)), this._$AH = e;
	}
	$(e) {
		let { values: t, _$litType$: n } = e, r = typeof n == "number" ? this._$AC(e) : (n.el === void 0 && (n.el = we.createElement(Se(n.h, n.h[0]), this.options)), n);
		if (this._$AH?._$AD === r) this._$AH.p(t);
		else {
			let e = new Te(r, this), n = e.u(this.options);
			e.p(t), this.T(n), this._$AH = e;
		}
	}
	_$AC(e) {
		let t = xe.get(e.strings);
		return t === void 0 && xe.set(e.strings, t = new we(e)), t;
	}
	k(t) {
		fe(this._$AH) || (this._$AH = [], this._$AR());
		let n = this._$AH, r, i = 0;
		for (let a of t) i === n.length ? n.push(r = new e(this.O(x()), this.O(x()), this, this.options)) : r = n[i], r._$AI(a), i++;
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
}, De = class {
	get tagName() {
		return this.element.tagName;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	constructor(e, t, n, r, i) {
		this.type = 1, this._$AH = O, this._$AN = void 0, this.element = e, this.name = t, this._$AM = r, this.options = i, n.length > 2 || n[0] !== "" || n[1] !== "" ? (this._$AH = Array(n.length - 1).fill(/* @__PURE__ */ new String()), this.strings = n) : this._$AH = O;
	}
	_$AI(e, t = this, n, r) {
		let i = this.strings, a = !1;
		if (i === void 0) e = A(this, e, t, 0), a = !S(e) || e !== this._$AH && e !== D, a && (this._$AH = e);
		else {
			let r = e, o, s;
			for (e = i[0], o = 0; o < i.length - 1; o++) s = A(this, r[n + o], t, o), s === D && (s = this._$AH[o]), a ||= !S(s) || s !== this._$AH[o], s === O ? e = O : e !== O && (e += (s ?? "") + i[o + 1]), this._$AH[o] = s;
		}
		a && !r && this.j(e);
	}
	j(e) {
		e === O ? this.element.removeAttribute(this.name) : this.element.setAttribute(this.name, e ?? "");
	}
}, Oe = class extends De {
	constructor() {
		super(...arguments), this.type = 3;
	}
	j(e) {
		this.element[this.name] = e === O ? void 0 : e;
	}
}, ke = class extends De {
	constructor() {
		super(...arguments), this.type = 4;
	}
	j(e) {
		this.element.toggleAttribute(this.name, !!e && e !== O);
	}
}, Ae = class extends De {
	constructor(e, t, n, r, i) {
		super(e, t, n, r, i), this.type = 5;
	}
	_$AI(e, t = this) {
		if ((e = A(this, e, t, 0) ?? O) === D) return;
		let n = this._$AH, r = e === O && n !== O || e.capture !== n.capture || e.once !== n.once || e.passive !== n.passive, i = e !== O && (n === O || r);
		r && this.element.removeEventListener(this.name, this, n), i && this.element.addEventListener(this.name, this, e), this._$AH = e;
	}
	handleEvent(e) {
		typeof this._$AH == "function" ? this._$AH.call(this.options?.host ?? this.element, e) : this._$AH.handleEvent(e);
	}
}, je = class {
	constructor(e, t, n) {
		this.element = e, this.type = 6, this._$AN = void 0, this._$AM = t, this.options = n;
	}
	get _$AU() {
		return this._$AM._$AU;
	}
	_$AI(e) {
		A(this, e);
	}
}, Me = ae.litHtmlPolyfillSupport;
Me?.(we, Ee), (ae.litHtmlVersions ??= []).push("3.3.3");
var Ne = (e, t, n) => {
	let r = n?.renderBefore ?? t, i = r._$litPart$;
	if (i === void 0) {
		let e = n?.renderBefore ?? null;
		r._$litPart$ = i = new Ee(t.insertBefore(x(), e), e, void 0, n ?? {});
	}
	return i._$AI(e), i;
}, Pe = globalThis, j = class extends v {
	constructor() {
		super(...arguments), this.renderOptions = { host: this }, this._$Do = void 0;
	}
	createRenderRoot() {
		let e = super.createRenderRoot();
		return this.renderOptions.renderBefore ??= e.firstChild, e;
	}
	update(e) {
		let t = this.render();
		this.hasUpdated || (this.renderOptions.isConnected = this.isConnected), super.update(e), this._$Do = Ne(t, this.renderRoot, this.renderOptions);
	}
	connectedCallback() {
		super.connectedCallback(), this._$Do?.setConnected(!0);
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._$Do?.setConnected(!1);
	}
	render() {
		return D;
	}
};
j._$litElement$ = !0, j.finalized = !0, Pe.litElementHydrateSupport?.({ LitElement: j });
var Fe = Pe.litElementPolyfillSupport;
Fe?.({ LitElement: j }), (Pe.litElementVersions ??= []).push("4.2.2");
// src/lib/api.ts
var M = "annotations", Ie = `${M}_changed`;
function N(e, t) {
	return e.connection.sendMessagePromise(t);
}
async function Le(e, t = {}) {
	let n = Object.fromEntries(Object.entries(t).filter(([, e]) => e !== void 0 && e !== ""));
	return (await N(e, {
		type: `${M}/list`,
		...n
	})).annotations ?? [];
}
function Re(e) {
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
async function ze(e, t) {
	return (t.id ? await N(e, {
		type: `${M}/update`,
		annotation_id: t.id,
		...Re(t)
	}) : await N(e, {
		type: `${M}/create`,
		...Re(t)
	})).annotation;
}
function Be(e, t) {
	return N(e, {
		type: `${M}/delete`,
		annotation_id: t
	});
}
async function Ve(e) {
	let t = await N(e, { type: `${M}/labels` });
	return {
		labels: t.labels ?? [],
		tags: t.tags ?? []
	};
}
async function He(e, t, n, r) {
	return (await N(e, {
		type: `${M}/propose`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).spans ?? [];
}
async function Ue(e) {
	return (await N(e, { type: `${M}/pending` })).pending ?? [];
}
function We(e, t, n) {
	return N(e, {
		type: `${M}/answer`,
		pending_id: t,
		label: n.trim()
	});
}
function Ge(e, t) {
	return N(e, {
		type: `${M}/dismiss`,
		pending_id: t
	});
}
async function Ke(e) {
	return (await N(e, { type: `${M}/watched` })).watched ?? [];
}
async function qe(e, t, n) {
	return (await N(e, {
		type: `${M}/set_watched`,
		entity_id: t,
		...n
	})).watched ?? [];
}
async function Je(e) {
	return N(e, { type: `${M}/datapoints_status` });
}
async function Ye(e) {
	return (await N(e, { type: `${M}/datapoints_sync` })).status;
}
async function Xe(e) {
	return (await N(e, { type: `${M}/datapoints_export` })).events ?? [];
}
async function Ze(e, t, n, r) {
	if (!t.length) return {};
	let i = await N(e, {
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
async function Qe(e) {
	return (await N(e, { type: `${M}/library` })).library ?? {
		known: [],
		starters: []
	};
}
async function $e(e, t, n, r, i) {
	let a = {
		type: `${M}/suggest`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: r === null ? null : Math.round(r)
	};
	return i != null && (a.amount = i), (await N(e, a)).suggestions ?? [];
}
async function et(e, t, n, r, i) {
	return (await N(e, {
		type: `${M}/changes`,
		entity_id: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r),
		...i ? { limit: i } : {}
	})).changes ?? [];
}
function tt(e, t, n, r) {
	return N(e, {
		type: `${M}/set_prompt`,
		entity_id: t,
		label: n,
		mode: r
	});
}
async function nt(e, t, n, r) {
	return t.length < 2 ? [] : (await N(e, {
		type: `${M}/changes_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).groups ?? [];
}
async function rt(e, t, n, r) {
	return t.length ? (await N(e, {
		type: `${M}/parts`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).parts ?? {} : {};
}
async function it(e, t, n, r) {
	return (await N(e, {
		type: `${M}/suggest_together`,
		entity_ids: t,
		start_ms: Math.round(n),
		end_ms: Math.round(r)
	})).suggestions ?? [];
}
async function at(e, t, n, r) {
	return (await N(e, {
		type: `${M}/rename_label`,
		label: t,
		new_label: n,
		...r ? { entity_id: r } : {}
	})).renamed ?? 0;
}
async function ot(e, t, n, r) {
	await N(e, {
		type: `${M}/forget`,
		entity_id: t,
		label: n,
		forgotten: r
	});
}
async function st(e) {
	return (await N(e, { type: `${M}/options` })).options;
}
async function ct(e, t) {
	return (await N(e, {
		type: `${M}/set_options`,
		...t
	})).options;
}
// src/lib/timeline.ts
var P = 36e5, lt = [
	{
		label: "6 h",
		ms: 6 * P
	},
	{
		label: "24 h",
		ms: 24 * P
	},
	{
		label: "7 d",
		ms: 168 * P
	},
	{
		label: "30 d",
		ms: 720 * P
	}
], ut = 6e5, dt = 8784 * P;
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
function mt(e, t) {
	return {
		from: t - e,
		to: t
	};
}
var F = (e, t, n) => (e - t.from) / Math.max(1, t.to - t.from) * n, ht = (e, t, n) => t.from + e / Math.max(1, n) * (t.to - t.from);
function gt(e, t, n, r, i = 4) {
	let a = Math.max(0, Math.min(r, Math.min(e, t))), o = Math.max(0, Math.min(r, Math.max(e, t))), s = Math.round(ht(a, n, r));
	return o - a < i ? {
		start: s,
		end: null
	} : {
		start: s,
		end: Math.round(ht(o, n, r))
	};
}
var _t = (e) => e.entity_ids.length === 0;
function vt(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start - t.start)) for (let e of n.entity_ids) t.includes(e) || t.push(e);
	return t;
}
function yt(e, t, n) {
	return [...e, ...t.filter((t) => !e.includes(t))].filter((e) => !n.includes(e));
}
var bt = [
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
	return bt[Math.abs(t) % bt.length];
}
function xt(e, t) {
	let n = [];
	for (let r of e) r[0] <= t.to && n.push(r);
	let r = n.filter(([e]) => e >= t.from), i = n.filter(([e]) => e < t.from).pop();
	return i ? [i, ...r] : r;
}
function St(e, t, n, r = 4) {
	let i = xt(e, t);
	if (!i.length) return null;
	let a = i.map(([, e]) => e), o = Math.min(...a), s = Math.max(...a);
	return (e) => s === o ? n / 2 : Math.round((r + (1 - (e - o) / (s - o)) * (n - 2 * r)) * 10) / 10;
}
function Ct(e, t, n, r, i = 4, a) {
	let o = xt(e, t), s = a ?? St(e, t, r, i);
	if (!o.length || !s) return "";
	let c = "";
	for (let [e, r] of o) {
		let i = Math.round(Math.max(0, F(e, t, n)) * 10) / 10;
		c += c ? `H${i}V${s(r)}` : `M${i} ${s(r)}`;
	}
	return `${c}H${n}`;
}
function wt(e, t, n, r) {
	let i = n.map((e, t) => ({
		start: e,
		end: n[t + 1] ?? e + r,
		amount: 0
	})), a = xt(e, t);
	for (let e = 1; e < a.length; e++) {
		let [t, n] = a[e], r = n - a[e - 1][1];
		if (r <= 0) continue;
		let o = i.find((e) => t >= e.start && t < e.end);
		o && (o.amount += r);
	}
	for (let e of i) e.amount = Math.round(e.amount * 1e3) / 1e3;
	return i;
}
function Tt(e, t) {
	if (e.to - e.from > 6912e5) {
		let n = t(e);
		return {
			starts: [(n[0] ?? e.from) - 24 * P, ...n].filter((t) => t + 24 * P > e.from),
			size: 24 * P
		};
	}
	let n = [];
	for (let t = Math.floor(e.from / P) * P; t < e.to; t += P) n.push(t);
	return {
		starts: n,
		size: P
	};
}
// src/lib/axis.ts
function L(e) {
	let t = e?.locale, n = t?.time_format, r = n === "12" ? !0 : n === "24" ? !1 : n === "system" ? new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 : void 0, i = t?.time_zone === "local" ? void 0 : e?.config?.time_zone;
	return {
		language: t?.language,
		timeZone: i,
		hour12: r
	};
}
var Et = /* @__PURE__ */ new Map();
function R(e, t) {
	let n = JSON.stringify([e, t]), r = Et.get(n);
	if (!r) {
		let i = t.hour ? t.hourCycle ? {} : Dt(e) ? { hour12: !0 } : {
			hourCycle: "h23",
			hour: "2-digit"
		} : {};
		r = new Intl.DateTimeFormat(e.language, {
			...t,
			...i,
			timeZone: e.timeZone
		}), Et.set(n, r);
	}
	return r;
}
function Dt(e) {
	return e.hour12 === void 0 ? !!new Intl.DateTimeFormat(e.language, { hour: "numeric" }).resolvedOptions().hour12 : e.hour12;
}
function z(e, t) {
	let n = R({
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
function Ot(e, t) {
	let n = z(e, t);
	return Date.UTC(n.y, n.mo - 1, n.d, n.h, n.mi) - Math.floor(e / 6e4) * 6e4;
}
function kt(e, t, n, r, i) {
	let a = Date.UTC(e, t - 1, n, r), o = Ot(a, i), s = a - o, c = Ot(s, i);
	return c === o ? s : a - c;
}
function At(e, t) {
	let n = [], r = z(e.from, t);
	for (let i = Date.UTC(r.y, r.mo - 1, r.d);; i += 24 * P) {
		let r = new Date(i), a = kt(r.getUTCFullYear(), r.getUTCMonth() + 1, r.getUTCDate(), 0, t);
		if (a > e.to || (a >= e.from && n.push(a), n.length > 400)) break;
	}
	return n;
}
var jt = 5.6, B = 10, Mt = [
	1,
	2,
	3,
	6,
	12
], Nt = [
	1,
	2,
	7,
	14
], V = {
	hour: "numeric",
	minute: "2-digit"
}, Pt = [{
	weekday: "short",
	month: "short",
	day: "numeric"
}, {
	month: "short",
	day: "numeric"
}], H = (e) => e.length * jt;
function Ft(e, t, n = {}, r) {
	let i = Math.max(1, e.to - e.from), a = i <= 53568e5 ? At(e, n.timeZone) : [], o = (e) => e / i * t, s = i <= 50 * P, c = R(n, V).format(kt(2026, 12, 9, 22, n.timeZone)), l = R(n, Pt[1]), u = l.format(Date.UTC(2026, 11, 29, 12)), d, f, p = l;
	if (s) {
		let t = Math.max(H(c), H(u)), r = Mt.find((e) => o(e * 36e5) >= t + B) ?? 24;
		d = r * P, f = Lt(e, r, n.timeZone);
	} else {
		let e = Nt.find((e) => o(e * 24 * 36e5) >= H(u) + B) ?? Math.ceil(i / 864e5 / Math.max(1, t / 80));
		d = e * 24 * P, f = a.filter((t) => It(t, n.timeZone) % e === 0);
		let r = R(n, Pt[0]), s = r.format(Date.UTC(2026, 11, 30, 12));
		o(d) >= H(s) + B && (p = r);
	}
	let m = f.map((r) => {
		let i = a.includes(r);
		return {
			ms: r,
			day: i,
			label: i || !s ? p.format(r) : R(n, V).format(r),
			x: F(r, e, t),
			anchor: "middle"
		};
	}), h = null, g = [], ee = (e, n) => e >= 0 && n <= t && g.every(([t, r]) => n + B / 2 <= t || e >= r + B / 2);
	if (r !== void 0 && r >= e.from && r <= e.to) {
		let n = F(r, e, t), i = H("now"), a = n + i / 2 > t ? "end" : n - i / 2 < 0 ? "start" : "middle", o = a === "end" ? n - i : a === "start" ? n : n - i / 2;
		g.push([o, o + i]), h = {
			x: n,
			label: "now",
			anchor: a
		};
	}
	let te = [...m.keys()].sort((e, t) => Number(m[t].day) - Number(m[e].day) || e - t);
	for (let e of te) {
		let n = m[e], r = H(n.label), i = n.x - r / 2;
		i < 0 && n.x >= 0 && n.x < r / 2 + 2 ? (i = n.x, n.anchor = "start") : i + r > t && n.x <= t && n.x > t - r / 2 - 2 && (i = n.x - r, n.anchor = "end"), ee(i, i + r) ? g.push([i, i + r]) : n.label = "";
	}
	return {
		ticks: m,
		days: a,
		now: h,
		step: d
	};
}
function It(e, t) {
	let n = z(e, t);
	return Math.round(Date.UTC(n.y, n.mo - 1, n.d) / (24 * P)) + 3;
}
function Lt(e, t, n) {
	let r = [], i = z(e.from, n);
	for (let a = Date.UTC(i.y, i.mo - 1, i.d); a <= e.to + 24 * P; a += 24 * P) {
		let i = new Date(a), [o, s, c] = [
			i.getUTCFullYear(),
			i.getUTCMonth() + 1,
			i.getUTCDate()
		];
		for (let i = 0; i < 24; i += t) {
			let t = kt(o, s, c, i, n);
			if (t < e.from || t > e.to) continue;
			let a = z(t, n);
			a.h === i && a.d === c && (r.includes(t) || r.push(t));
		}
	}
	return r.sort((e, t) => e - t);
}
function Rt(e, t, n = 5) {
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
			let l = zt(o), u = [];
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
function zt(e) {
	let t = 0;
	for (; t < 8 && Math.abs(Math.round(e * 10 ** t) - e * 10 ** t) > 1e-6;) t++;
	return t;
}
function Bt(e, t, n, r, i = {}) {
	let a = xt(e, t);
	if (!a.length) return null;
	let o = i.cumulative ? a[0][1] : 0, s = a.map(([, e]) => e - o), c = Math.min(...s), l = Math.max(...s), u = Math.max(3, Math.min(5, Math.floor(r / 18) + 1)), { ticks: d, decimals: f } = Rt(i.cumulative ? Math.min(0, c) : c, l, u), p = d[0], m = d[d.length - 1], h = (e) => Math.round((n + (1 - (e - o - p) / (m - p)) * r) * 10) / 10, g = new Intl.NumberFormat(i.language, {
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
function U(e, t = {}) {
	return R(t, V).format(e);
}
function Vt(e, t = {}) {
	return R(t, {
		weekday: "short",
		month: "short",
		day: "numeric",
		...V
	}).format(e);
}
function W(e, t, n = {}) {
	if (t === null || t <= e) return U(e, n);
	let r = z(e, n.timeZone), i = z(t, n.timeZone);
	if (r.y !== i.y || r.mo !== i.mo || r.d !== i.d) return `${U(e, n)}–${Vt(t, n)}`;
	let a = R(n, V), o = (e) => a.formatToParts(e).find((e) => e.type === "dayPeriod")?.value;
	return `${o(e) && o(e) === o(t) ? a.formatToParts(e).filter((e) => e.type === "hour" || e.type === "minute" || e.type === "literal").map((e) => e.value).join("").trim() : U(e, n)}–${U(t, n)}`;
}
function G(e) {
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
function Ht(e, t, n) {
	let r = new Intl.NumberFormat(n, { maximumFractionDigits: Math.abs(e) >= 100 ? 1 : 2 }).format(e);
	return t ? `${r} ${t}` : r;
}
function Ut(e, t = {}) {
	return R(t, { weekday: "short" }).format(e);
}
function Wt(e, t, n, r) {
	let i = W(e, t, n);
	return r ? `${Ut(e, n)} ${i}` : i;
}
function Gt(e) {
	return e.to - e.from > 26 * P;
}
function Kt(e, t = {}) {
	return R(t, {
		weekday: "short",
		month: "short",
		day: "numeric",
		...z(e, t.timeZone).y === z(Date.now(), t.timeZone).y ? {} : { year: "numeric" }
	}).format(e);
}
// src/lib/format.ts
function K(e, t) {
	let n = e.states[t]?.attributes.friendly_name;
	return typeof n == "string" && n ? n.replace(/_/g, " ") : t;
}
function q(e, t) {
	let n = e.states[t]?.attributes.unit_of_measurement;
	return typeof n == "string" ? n : "";
}
function qt(e, t) {
	let n = e.states[t]?.attributes.state_class;
	return n === "total" || n === "total_increasing";
}
function Jt(e) {
	return Object.values(e.states).filter((e) => /^(sensor|number|input_number)\./.test(e.entity_id) && e.state !== "" && Number.isFinite(Number(e.state))).map((e) => e.entity_id).sort();
}
function J(e, t) {
	let n = Math.round(e * 100) / 100;
	return t ? `${n} ${t}` : `${n}`;
}
function Yt(e, t, n) {
	return new Date(e).toLocaleTimeString(t, {
		hour: "2-digit",
		minute: "2-digit",
		timeZone: n
	});
}
function Xt(e, t, n, r) {
	let i = new Date(e).toLocaleDateString(n, {
		weekday: "short",
		day: "numeric",
		month: "short",
		timeZone: r
	}), a = Yt(e, n, r);
	return t === null || t <= e ? `${i}, ${a}` : `${i}, ${a}–${new Date(e).toDateString() === new Date(t).toDateString() ? Yt(t, n, r) : Xt(t, null, n, r)}`;
}
function Zt(e, t) {
	let n;
	for (let [r, i] of e) {
		if (r > t) break;
		n = i;
	}
	return n;
}
function Qt(e, t, n) {
	let r = Zt(e, t), i = Zt(e, n);
	return r === void 0 || i === void 0 || i < r ? null : Math.round((i - r) * 1e3) / 1e3;
}
function $t(e) {
	let t = /* @__PURE__ */ new Set(), n = [];
	for (let r of e.split(",")) {
		let e = r.trim().replace(/\s+/g, " ");
		e && !t.has(e.toLowerCase()) && (t.add(e.toLowerCase()), n.push(e));
	}
	return n;
}
function en(e) {
	let t = new Date(e), n = (e) => String(e).padStart(2, "0");
	return `${t.getFullYear()}-${n(t.getMonth() + 1)}-${n(t.getDate())}T${n(t.getHours())}:${n(t.getMinutes())}`;
}
function tn(e) {
	if (!e) return null;
	let t = new Date(e).getTime();
	return Number.isFinite(t) ? t : null;
}
function Y(e, t) {
	return t === "W" && Math.abs(e) >= 1e3 ? `${(e / 1e3).toFixed(1)} kW` : `${Math.round(e)} ${t}`.trim();
}
function nn(e) {
	let [t, ...n] = e;
	return t ? [...t.why ? [t.why] : [], ...n.filter((e) => e.missing?.length && e.why).map((e) => `${e.label}: ${e.why}`)] : [];
}
function rn(e) {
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
`, an = class extends j {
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
		this.hass && (this._items = await Le(this.hass, {
			entity_ids: this._entity ? [this._entity] : void 0,
			label: this._label || void 0,
			tag: this._tag || void 0,
			general: this._general || void 0,
			limit: 500
		}));
	}
	_filter(e, t) {
		return T`<input
      placeholder=${t}
      aria-label=${t}
      .value=${this[e]}
      @change=${(t) => this[e] = t.target.value.trim()}
    />`;
	}
	render() {
		let e = this.hass;
		return e ? T`<div class="filters">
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
      ${this._items === null ? T`<div class="empty muted">Loading…</div>` : this._items.length ? T`<ul>
              ${this._items.map((t) => T`<li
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
                        · ${on(e, t)}
                        ${t.entity_ids.length ? t.entity_ids.map((n) => `· ${sn(e, t, n)}`).join(" ") : "· General"}
                        ${t.tags.length ? `· #${t.tags.join(" #")}` : ""}
                      </span>
                    </span>
                  </li>`)}
            </ul>` : T`<div class="empty muted">No annotations match.</div>`}` : O;
	}
};
function on(e, t) {
	let n = L(e);
	return `${Kt(t.start, n)}, ${W(t.start, t.end, n)}`;
}
function sn(e, t, n) {
	let r = K(e, n), i = q(e, n), a = t.parts?.[n], o = t.entity_ids[0] === n;
	if (t.entity_ids.length > 1 && a?.amount === 0 && a.start === null) return `${r} no change`;
	let s = a?.amount ?? (o ? t.amount : null) ?? null, c = s ?? t.estimated?.[n] ?? null;
	if (c == null) return r;
	let l = s == null ? "≈" : "";
	if (/^k?W$/.test(i)) {
		let e = a?.start ?? t.start, n = a?.end ?? t.end;
		return n === null || n <= e ? r : `${r} ${l}${Y(c / ((n - e) / 36e5), i)}`;
	}
	return `${r} ${l}${J(c, i)}`;
}
customElements.get("annotations-list") || customElements.define("annotations-list", an);
// src/components/annotations-prompts.ts
var cn = class extends j {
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
			e && e.call(this.hass.connection, () => void this.refresh(), Ie).then((e) => this._unsubscribe = e).catch(() => void 0);
		}
	}
	async refresh() {
		if (!this.hass) return;
		let e = await st(this.hass).catch(() => null);
		this._on = e ? e.detect : null;
		try {
			this._items = await Ue(this.hass), this._error = "";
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
		return !this.hass || !t.trim() ? Promise.resolve() : this._act(e, () => We(this.hass, e, t));
	}
	dismiss(e) {
		return this.hass ? this._act(e, () => Ge(this.hass, e)) : Promise.resolve();
	}
	_renderItem(e) {
		let t = this._busy.has(e.id), n = e.suggestions[0];
		return T`<div class="item" data-id=${e.id}>
      <div class="what">${this._what(e)}</div>
      ${n && n.confidence >= .1 ? T`<div class="guess muted">
            Looks like:
            ${e.suggestions.map((e) => `${e.source === "typical" ? "maybe " : ""}${e.label} (${Math.round(e.confidence * 100)}%)`).join(", ")}
            ${nn(e.suggestions).map((e) => T`<div class="why">${e}</div>`)}
          </div>` : O}
      <div class="chips">
        ${e.labels.length ? T`<span class="muted">Label as:</span>` : O}
        ${e.labels.map((n) => T`<button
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
		let t = L(this.hass);
		return `${e.what} · ${Kt(e.start, t)}, ${W(e.start, e.end, t)}`;
	}
	async turnOn() {
		if (!this.hass) return;
		let e = await ct(this.hass, { detect: !0 });
		this._on = e.detect, this.refresh();
	}
	render() {
		return this._items === null ? T`<div class="empty muted">Loading…</div>` : this._on === !1 ? T`<div class="empty off">
        <p>
          <strong>“What was that?” is off.</strong> Nothing is queued here while
          it is off, and you are never asked. Turn it on to have changes on the
          entities you have annotated collected here (and, if you choose phones
          in the options, sent as notifications).
        </p>
        ${this.hass?.user?.is_admin === !1 ? T`<p class="muted">An administrator can turn it on.</p>` : T`<button class="turn-on" @click=${() => this.turnOn()}>
              Turn on “What was that?”
            </button>`}
      </div>` : T`${this._error ? T`<div class="empty error" role="alert">${this._error}</div>` : O}
    ${this._items.length ? this._items.map((e) => this._renderItem(e)) : T`<div class="empty muted">
          Nothing to answer. Changes on entities you have annotated show up here
          (turn this on or off in the integration's options).
        </div>`}`;
	}
};
customElements.get("annotations-prompts") || customElements.define("annotations-prompts", cn);
// src/components/annotations-settings.ts
var ln = class extends j {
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
			Ke(e),
			Je(e).catch((e) => (this._syncError = `Could not check sync with Data Points: ${un(e)}`, null)),
			st(e).catch(() => null)
		]);
		this._options = r, this._watched = t, this._sync = n, n && (this._syncError = "");
	}
	async _set(e, t) {
		this.hass && (this._watched = await qe(this.hass, e, t));
	}
	async _setOption(e) {
		this.hass && (this._options = await ct(this.hass, e));
	}
	_suggestions(e) {
		let t = this._options;
		return t ? T`<section class="suggestions">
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
    </section>` : O;
	}
	async syncNow() {
		if (this.hass) {
			this._busy = !0;
			try {
				this._sync = await Ye(this.hass), this._syncError = "";
			} catch (e) {
				this._syncError = `Could not sync with Data Points: ${un(e)}`;
			} finally {
				this._busy = !1;
			}
		}
	}
	async exportJson() {
		if (!this.hass) return "";
		let e = await Xe(this.hass), t = JSON.stringify({ events: e }, null, 2), n = URL.createObjectURL(new Blob([t], { type: "application/json" })), r = document.createElement("a");
		return r.href = n, r.download = "annotations-datapoints.json", r.click(), setTimeout(() => URL.revokeObjectURL(n), 1e3), this._message = `Exported ${e.length} annotations.`, t;
	}
	_syncLine() {
		let e = this._sync;
		if (!e?.installed && !this._syncError) return O;
		let t = e?.last_checked ? ` · last checked ${dn(e.last_checked)}` : "";
		return T`<section class="datapoints">
      <h3>Data Points</h3>
      <p class="sync-status" role="status">
        ${this._syncError ? this._syncError : e?.state === "paused" ? "Sync with Data Points paused: Data Points isn't loaded" : e?.state === "limited" ? `New notes sync with Data Points; edits and deletes can't (see the log) · ${e.notes} notes${t}` : `In sync with Data Points · ${e?.notes ?? 0} notes${t}`}
        ${e?.state === "paused" && !this._syncError ? O : T`<button
              class="quiet sync-now"
              ?disabled=${this._busy}
              @click=${() => this.syncNow()}
            >
              Sync now
            </button>`}
      </p>
      ${e?.last_error ? T`<p class="muted">Last problem: ${e.last_error}</p>` : O}
    </section>`;
	}
	render() {
		let e = this.hass;
		if (!e) return O;
		let t = e.user?.is_admin !== !1, n = this._options?.detect !== !1;
		return T`${this._suggestions(t)}
      <section>
        <h3>"What was that?" prompts per entity</h3>
        <p class="muted">
          Entities are watched once you have annotated them. Prompts, phones,
          quiet hours and the default size are in Settings → Devices & services
          → Annotations → Configure.
        </p>
        ${n ? O : T`<p class="prompts-off" role="note">
              “What was that?” is off, so these don't apply. Turn it on above to
              choose which entities to ask about.
            </p>`}
        ${this._watched === null ? T`<p class="muted">Loading…</p>` : this._watched.length ? T`<div class="table">
                <table>
                  <tr>
                    <th>Entity</th>
                    <th>Ask</th>
                    <th>Smallest change</th>
                  </tr>
                  ${this._watched.map((r) => T`<tr class=${n ? "" : "off"}>
                        <td>${K(e, r.entity_id)}</td>
                        <td>
                          <input
                            type="checkbox"
                            aria-label="Ask about ${K(e, r.entity_id)}"
                            .checked=${r.enabled}
                            ?disabled=${!t || !n}
                            @change=${(e) => this._set(r.entity_id, { enabled: e.target.checked })}
                          />
                        </td>
                        <td>
                          ${fn(e, r.entity_id) ? T`<input
                                  type="number"
                                  min="0"
                                  step="10"
                                  placeholder="300"
                                  aria-label="Smallest appliance to ask about on ${K(e, r.entity_id)}"
                                  .value=${r.min_power == null ? "" : String(r.min_power)}
                                  ?disabled=${!t || !n}
                                  @change=${(e) => {
			let t = e.target.value;
			this._set(r.entity_id, { min_power: t === "" ? null : Number(t) });
		}}
                                />
                                W` : T`<input
                                  type="number"
                                  min="1"
                                  max="100"
                                  placeholder="default"
                                  aria-label="Smallest change for ${K(e, r.entity_id)}"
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
              </div>` : T`<p class="muted">No entities annotated yet.</p>`}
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
        ${this._message ? T`<p role="status">${this._message}</p>` : O}
      </section>`;
	}
};
function un(e) {
	return e?.message ?? String(e);
}
function dn(e) {
	let t = Math.round((Date.now() - e) / 6e4);
	if (t < 1) return "just now";
	if (t < 60) return `${t} min ago`;
	let n = Math.round(t / 60);
	return n < 24 ? `${n} h ago` : `${Math.round(n / 24)} d ago`;
}
function fn(e, t) {
	let n = e.states[t]?.attributes ?? {}, r = String(n.unit_of_measurement ?? "").toLowerCase();
	return n.device_class === "power" || r === "w" || r === "kw";
}
customElements.get("annotations-settings") || customElements.define("annotations-settings", ln);
// src/components/annotations-library.ts
var pn = {
	gas: "Gas",
	water: "Water",
	electricity: "Electricity"
}, mn = class extends j {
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
			this._unsubscribe = await e.call(this.hass.connection, () => void this.reload(), Ie);
		} catch {}
	}
	updated() {
		this.hass && !this._loaded && (this._loaded = !0, this.reload(), this._subscribe());
	}
	async reload() {
		if (this.hass) try {
			this._library = await Qe(this.hass), this._error = "";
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
				let t = await at(this.hass, e.label, n, e.entity_id);
				this._message = `${t} annotation${t === 1 ? "" : "s"} now labelled “${n}”.`;
			} catch (e) {
				this._error = e?.message ?? String(e);
			}
			await this.reload();
		}
	}
	async setPrompt(e, t) {
		this.hass && (await tt(this.hass, e.entity_id, e.label, t === e.prompt_default ? null : t), this._message = t === "ask" ? `A change like “${e.label}” will ask “What was that?”.` : `A change like “${e.label}” will only be suggested, without asking.`, await this.reload());
	}
	async forget(e, t) {
		this.hass && (await ot(this.hass, e.entity_id, e.label, t), this._message = t ? `“${e.label}” won't be suggested for ${K(this.hass, e.entity_id)}. Its annotations are kept.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	async _showGroup(e) {
		if (!this.hass) return;
		let [t] = await Le(this.hass, {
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
		this.hass && (await ot(this.hass, [...e.entity_ids].sort().join("+"), e.label, t), this._message = t ? `“${e.label}” won't be suggested for these meters together.` : `“${e.label}” will be suggested again.`, await this.reload());
	}
	_renderTogether(e) {
		let t = this.hass;
		return T`<section class="together">
      <h3>Changes together</h3>
      <div class="muted">
        Labels you gave to several meters at once. A new change on the same
        meters is compared with all of them together.
      </div>
      <table>
        ${e.map((e) => T`<tr class=${e.forgotten ? "forgotten" : ""}>
              <td class="count">×${e.count}</td>
              <td>
                <span class="label">${e.label}</span>
                <span class="muted">
                  ·
                  ${e.entity_ids.map((e) => K(t, e)).join(" + ")}</span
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
		let [t] = await Le(this.hass, {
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
		return T`<tr class=${e.forgotten ? "forgotten" : ""} data-key=${r}>
      <td class="count">×${e.count}</td>
      <td>
        ${this._renaming === r ? T`<input
              name="rename"
              aria-label="New label"
              .value=${e.label}
              @keydown=${(t) => {
			t.key === "Enter" && this.rename(e, t.target.value), t.key === "Escape" && (this._renaming = "");
		}}
              @blur=${(t) => void this.rename(e, t.target.value)}
            />` : T`<span class="label">${e.label}</span>`}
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
          ${i.length ? T`<select
                aria-label="Merge ${e.label} into"
                @change=${(t) => {
			let n = t.target, r = n.value;
			n.value = "", r && confirm(`Relabel every “${e.label}” here as “${r}”?`) && this.rename(e, r);
		}}
              >
                <option value="">Merge into…</option>
                ${i.map((e) => T`<option value=${e.label}>${e.label}</option>`)}
              </select>` : O}
          ${e.prompt && !e.forgotten ? T`<select
                class="prompt"
                aria-label="When a change looks like ${e.label}"
                .value=${e.prompt}
                @change=${(t) => void this.setPrompt(e, t.target.value)}
              >
                <option value="ask">Ask when seen</option>
                <option value="suggest">Just suggest</option>
              </select>` : O}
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
		if (!e) return O;
		let t = this._library;
		if (!t) return T`<div class="intro muted">${this._error || "Loading…"}</div>`;
		let n = /* @__PURE__ */ new Map();
		for (let e of t.known) n.set(e.entity_id, [...n.get(e.entity_id) ?? [], e]);
		let r = [...new Set(t.starters.map((e) => e.family))];
		return T`
      <div class="intro muted">
        Known changes are learned from your annotations. New changes are
        compared with them to suggest what they were. Nothing is saved until you
        choose a label.
      </div>
      ${this._message ? T`<div class="message" role="status">${this._message}</div>` : O}
      ${this._error ? T`<div class="message error" role="alert">${this._error}</div>` : O}
      ${t.together?.length ? this._renderTogether(t.together) : O}
      ${n.size ? [...n].map(([t, n]) => T`<section>
                <h3>${K(e, t)}</h3>
                <table>
                  ${n.map((e) => this._row(e, n))}
                </table>
              </section>`) : T`<section class="muted">
            No known changes yet. Annotate a change on the timeline and it
            appears here.
          </section>`}
      ${r.length ? T`<section class="starters">
            <h3>Starter guesses</h3>
            <div class="muted">
              Typical changes suggested as “maybe …” until you have your own.
            </div>
            ${r.map((e) => T`<h3>${pn[e]}</h3>
                  <ul>
                    ${t.starters.filter((t) => t.family === e).map((e) => T`<li>
                            ${e.label} <span class="muted">${e.typical}</span>
                          </li>`)}
                  </ul>`)}
            ${t.starters_together?.length ? T`<h3>Together</h3>
                  <ul>
                    ${t.starters_together.map((e) => T`<li>
                          ${e.label} <span class="muted">${e.typical}</span>
                        </li>`)}
                  </ul>` : O}
          </section>` : O}
    `;
	}
};
customElements.get("annotations-library") || customElements.define("annotations-library", mn);
// src/lib/labels.ts
var hn = (e) => /^(m|k|M)?W$/.test(e);
function gn(e, t) {
	if (hn(t)) {
		if (e.step !== void 0) return Y(e.step, t);
		let n = e.end_ms === null ? 0 : (e.end_ms - e.start_ms) / 36e5;
		return e.amount == null || n <= 0 ? null : Y(e.amount / n, t);
	}
	if (e.kind === "rise" || e.kind === "drop") {
		let n = e.change ?? e.amount;
		return n == null ? null : `${n > 0 ? "+" : n < 0 ? "−" : ""}${J(Math.abs(n), t)}`;
	}
	let n = e.amount ?? e.change;
	return n == null ? null : J(n, t);
}
var _n = 6.2;
function vn(e, t, { rows: n = 2, char: r = _n, gap: i = 6 } = {}) {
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
function yn(e) {
	return e.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0] || e;
}
function bn(e, t, n, r = "") {
	let i = e.endsWith("?") ? `${yn(e.slice(0, -1))}?` : yn(e), a = (...e) => e.filter((e) => e).join(" · "), o = [
		r ? a(`${e} ${r}`, t, n) : "",
		a(e, t, n),
		a(e, t),
		a(i, t),
		e,
		i
	];
	return o.filter((e, t) => e && o.indexOf(e) === t);
}
function xn(e, { examples: t = 3, confidence: n = .6 } = {}) {
	let r = e[0];
	return !r || r.source !== "yours" || r.confidence < n || (r.count ?? r.examples.length) < t ? null : r;
}
function Z(e) {
	return Math.abs(e.amount ?? e.change ?? 0);
}
var Sn = 36e5;
function Cn(e) {
	let t = [];
	for (let n of [...e].sort((e, t) => e.start_ms - t.start_ms)) {
		let e = t[t.length - 1];
		e && n.start_ms - e.end <= Sn ? (e.end = Math.max(e.end, n.end_ms), e.count++) : t.push({
			start: n.start_ms,
			end: n.end_ms,
			count: 1
		});
	}
	return t;
}
function wn(e) {
	return e.length ? {
		count: e.length,
		start: Math.min(...e.map((e) => e.start_ms)),
		end: Math.max(...e.map((e) => e.end_ms)),
		typical: En(e.map(Z)),
		items: e,
		stretches: Cn(e)
	} : null;
}
function Tn(e, { cap: t = 8, all: n = !1, background: r = 6, labelled: i = (e) => !!xn(e.suggestions) } = {}) {
	let a = e.filter((e) => i(e)), o = e.filter((e) => !i(e)), s = o.filter((e) => !e.group && Z(e) > 0), c = null;
	if (e.some((e) => e.background !== void 0)) c = wn(o.filter((e) => e.background && !e.group));
	else if (s.length >= r) {
		let t = En(s.map(Z)), n = s.filter((e) => Z(e) <= t * 2.5 && Z(e) >= t / 2.5), i = Math.max(...e.map(Z)), a = En(n.map(Z)) <= i / 2;
		n.length >= r && (a || n.length >= 2 * r) && (c = wn(n));
	}
	let l = new Set(c?.items ?? []), u = o.filter((e) => !l.has(e)).sort((e, t) => Z(t) - Z(e)), d = n ? u.length : Math.max(0, t - a.length);
	return {
		shown: [...a, ...u.slice(0, d)].sort((e, t) => e.start_ms - t.start_ms),
		background: c,
		hidden: Math.max(0, u.length - d)
	};
}
function En(e) {
	if (!e.length) return 0;
	let t = [...e].sort((e, t) => e - t), n = Math.floor(t.length / 2);
	return t.length % 2 ? t[n] : (t[n - 1] + t[n]) / 2;
}
// src/components/annotation-chart.ts
var Q = 28, $ = 76, Dn = 122, On = 36, kn = 11, An = 13, jn = 16, Mn = 450, Nn = 8, Pn = 4, Fn = class extends j {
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
			_drag: { state: !0 },
			_width: { state: !0 },
			_cursor: { state: !0 },
			_all: { state: !0 }
		};
	}
	constructor() {
		super(), this.entityId = "", this.range = {
			from: 0,
			to: 1
		}, this.points = [], this.annotations = [], this.general = [], this.lane = !1, this.highlight = null, this.changes = [], this.unit = "", this.cumulative = !1, this.rate = !1, this.time = {}, this._drag = null, this._width = 600, this._cursor = null, this._all = !1;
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
      height: ${Dn}px;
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
      height: ${On}px;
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
      top: ${Q}px;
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
		super.connectedCallback(), typeof ResizeObserver < "u" && (this._observer = new ResizeObserver((e) => {
			let t = Math.round(e[0]?.contentRect.width ?? 0);
			t > 0 && t !== this._width && (this._width = t);
		}), this._observer.observe(this));
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._observer?.disconnect(), this._cancelHold();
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
			"lane"
		].some((t) => e.has(t))) && (this._layout = this._makeLayout());
	}
	get _days() {
		return Gt(this.range);
	}
	_makeLayout() {
		let e = this._pw, t = Ft(this.range, e, this.time, Date.now()), n = this._buckets(), r = n ? Bt([[this.range.from, 0], ...n.map((e) => [e.start, e.amount])], this.range, 32, 68, { language: this.time.language }) : Bt(this.points, this.range, 32, 68, {
			cumulative: this.cumulative,
			language: this.time.language
		}), i = Tn(this.changes, {
			cap: Nn,
			all: this._all
		}), a = this.annotations.map((e) => ({
			a: e,
			variants: bn(e.label, this._annotationAmount(e), null),
			...this._band(e.start, e.end)
		})), o = i.shown.map((e) => {
			let t = xn(e.suggestions), n = gn(e, this.unit), r = this._days ? `${Ut(e.start_ms, this.time)} ${U(e.start_ms, this.time)}` : U(e.start_ms, this.time), i = e.group ? e.group.parts.filter((e) => e.entity_id !== this.entityId).map((e) => this.names?.[e.entity_id] ?? e.entity_id) : [], a = i.length ? `(with ${i.join(", ")})` : "", o = t ? `${t.label}?` : null;
			return {
				c: e,
				guess: o,
				variants: o ? bn(o, n, r, a) : [],
				...this._band(e.start_ms, e.end_ms)
			};
		}), s = o.filter((e) => e.variants.length), c = vn([...a, ...s].map((e) => ({
			x0: e.x,
			x1: e.x + e.w,
			variants: e.variants
		})), e);
		return {
			axis: t,
			values: r,
			calm: i,
			bands: a.map((e, t) => ({
				a: e.a,
				label: c[t]
			})),
			changes: o.map((e) => {
				let t = s.indexOf(e);
				return {
					c: e.c,
					guess: e.guess,
					label: t < 0 ? null : c[a.length + t],
					full: e.variants[0] ?? ""
				};
			}),
			buckets: n
		};
	}
	_buckets() {
		if (!this.rate || !this.cumulative || !this.points.length) return null;
		let { starts: e, size: t } = Tt(this.range, (e) => At(e, this.time.timeZone));
		return wt(this.points, this.range, e, t);
	}
	_annotationAmount(e) {
		let t = e.parts?.[this.entityId], n = t?.amount ?? (e.entity_ids.length <= 1 ? e.amount ?? null : null), r = "";
		if (n == null && e.estimated?.[this.entityId] != null && (n = e.estimated[this.entityId], r = "≈"), n == null) return null;
		let i = gn({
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
	_msAt(e) {
		let t = this._pw;
		return ht(Math.max(0, Math.min(t, e)), this.range, t);
	}
	_cancelHold() {
		this._hold && clearTimeout(this._hold.timer), this._hold = void 0;
	}
	_down(e) {
		if (e.button !== 0) return;
		this._cursor?.via === "hold" && (this._cursor = null);
		let t = e.target, n = t.closest?.("[data-annotation]"), r = t.closest?.("[data-change]");
		this._press = {
			annotation: n ? [...this.annotations].find((e) => e.id === n.getAttribute("data-annotation")) : void 0,
			change: r ? this._layout?.changes[Number(r.getAttribute("data-i"))]?.c : void 0
		};
		let i = this._x(e);
		e.pointerType === "touch" && (this._cancelHold(), this._hold = {
			x: i,
			timer: setTimeout(() => {
				this._hold = void 0, this._drag = null, this._cursor = {
					ms: this._msAt(i),
					via: "hold"
				};
			}, Mn)
		}), e.currentTarget.setPointerCapture?.(e.pointerId), this._drag = {
			x0: i,
			x1: i
		};
	}
	_move(e) {
		let t = this._x(e);
		this._hold && Math.abs(t - this._hold.x) > 8 && this._cancelHold(), this._cursor?.via === "hold" ? this._cursor = {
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
	_up(e) {
		this._cancelHold();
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
		if (this._drag = null, Math.abs(n.x1 - n.x0) < Pn) {
			if (t?.annotation) return this._edit(t.annotation, e);
			if (t?.change) return this._annotateChange(t.change, e);
		}
		let { start: r, end: i } = gt(n.x0, n.x1, this.range, this._pw), a = i === null ? this._changeAt(n.x1) : void 0;
		a ? this._annotateChange(a, e) : this._emitAnnotate(r, i);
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
		else if (e.key === "Home") i = this.range.from;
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
	_hitBox(e) {
		let { x: t, w: n } = this._band(e.start_ms, e.end_ms), r = Math.max(jn, n);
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
		let n = this._pw, r = F(e, this.range, n), i = t === null ? r : F(t, this.range, n);
		return {
			x: r,
			w: Math.max(3, i - r)
		};
	}
	_describe(e, t, n, r) {
		let i = Wt(t, n, this.time, this._days), a = n !== null && n > t ? G(n - t) : null;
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
		let t = F(e, this.range, this._pw), n = this._layout, r = null, i = this._changeAt(t), a = this.annotations.filter((t) => e >= t.start && e <= (t.end ?? t.start) + 1).sort((e, t) => (e.end ?? e.start) - e.start - ((t.end ?? t.start) - t.start));
		if (i) {
			let e = n.changes.find((e) => e.c === i);
			r = this._describe(e?.guess ?? null, i.start_ms, i.end_ms, gn(i, this.unit));
		} else if (a[0]) {
			let e = a[0];
			r = this._describe(e.label, e.start, e.end, this._annotationAmount(e));
		} else {
			let t = n.calm.background?.stretches.find((t) => e >= t.start && e <= t.end);
			t && (r = `${t.count} small ${t.count === 1 ? "change" : "changes"} · ${Wt(t.start, t.end, this.time, this._days)}`);
		}
		let o = Zt(this.points, e), s = "", c = n.buckets?.find((t) => e >= t.start && e < t.end);
		if (c) s = `${J(c.amount, this.unit)} used ${W(c.start, c.end - c.start > 72e5 ? null : c.end, this.time)}`;
		else if (o !== void 0 && (s = Ht(o, this.unit, this.time.language), this.cumulative && n.values)) {
			let e = Math.max(0, o - n.values.base), t = this._days ? `${Ut(this.range.from, this.time)} ${U(this.range.from, this.time)}` : U(this.range.from, this.time);
			s += ` (+${J(e, this.unit)} since ${t})`;
		}
		return {
			what: r,
			when: [Vt(e, this.time), s].filter((e) => e).join(" · ")
		};
	}
	_backgroundText() {
		let e = this._layout?.calm.background;
		if (!e) return "";
		let t = gn({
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
				let i = F(n.start, this.range, this._pw);
				return E`<line class="general" data-general=${n.id} x1=${i} x2=${i} y1=${e} y2=${e + t}
          stroke=${r} stroke-opacity="0.55" stroke-width="1" stroke-dasharray="3 2"><title>${n.label}</title></line>`;
			}
			let { x: i, w: a } = this._band(n.start, n.end);
			return E`<rect class="general" data-general=${n.id} x=${i} y=${e} width=${a} height=${t}
        fill=${r} fill-opacity="0.08"><title>${n.label}</title></rect>`;
		});
	}
	_renderAxes(e) {
		let t = this._pw, { axis: n, values: r } = e, i = n.now ? Math.min(t - .75, n.now.x) : 0;
		return E`
      ${n.days.map((e) => {
			let n = Math.round(F(e, this.range, t)) + .5;
			return E`<line class="day" x1=${n} x2=${n} y1=${Q} y2=${104}></line>`;
		})}
      ${(r?.ticks ?? []).map((e) => {
			let n = Math.round(e.y) + .5;
			return E`<line class="grid" x1="0" x2=${t} y1=${n} y2=${n}></line>`;
		})}
      <line class="grid" x1="0" x2=${t} y1=${103.5} y2=${103.5}></line>
      ${n.ticks.map((e) => E`
          <line class="tick" x1=${e.x} x2=${e.x} y1=${104} y2=${104 + (e.day ? 5 : 3)}></line>
          ${e.label ? E`<text class="axis ${e.day ? "day-label" : ""}" x=${e.x} y=${119}
                  text-anchor=${e.anchor}>${e.label}</text>` : O}`)}
      ${n.now ? E`
            ${n.now.x < t - 1 ? E`<rect class="future" x=${n.now.x} y=${Q} width=${t - n.now.x} height=${$}></rect>` : O}
            <line class="now" x1=${i} x2=${i} y1=${Q} y2=${108}></line>
            <text class="axis now-label" x=${n.now.x} y=${119}
              text-anchor=${n.now.anchor}>${n.now.label}</text>` : O}`;
	}
	_renderBars(e, t) {
		let n = this._pw, r = t.y(0);
		return e.filter((e) => e.amount > 0).map((e) => {
			let i = Math.max(0, F(e.start, this.range, n)), a = Math.min(n, F(e.end, this.range, n)), o = t.y(e.amount);
			return E`<rect class="bar" x=${i + .5} y=${o}
          width=${Math.max(1, a - i - 1)} height=${Math.max(1, r - o)}></rect>`;
		});
	}
	_renderValues(e) {
		if (!e) return O;
		let t = this._layout?.buckets ? this._layout.buckets[0] && this._layout.buckets[0].end - this._layout.buckets[0].start > 72e5 ? "/day" : "/h" : "";
		return E`
      ${this.unit ? E`<text class="unit" x=${38} y=${22} text-anchor="end">${this.unit}${t}</text>` : O}
      ${e.ticks.map((e) => E`<text class="value" x=${38} y=${e.y + 3.5} text-anchor="end">${e.label}</text>`)}`;
	}
	_renderChanges(e) {
		let t = e.values?.y ?? null;
		return e.changes.map(({ c: e, label: n, full: r, guess: i }, a) => {
			let { x: o, w: s } = this._band(e.start_ms, e.end_ms), c = this._hitBox(e), l = e.group, u = 29, d = 74;
			if (e.kind === "on_off" && t && e.base !== void 0 && e.step !== void 0) {
				let n = t(e.base), r = t(e.base + e.step);
				u = Math.min(n, r), d = Math.max(4, Math.abs(n - r));
			}
			let f = e.kind === "on_off", p = l ? `group g${l.index}` : i ? "yours" : "", m = this._describe(i, e.start_ms, e.end_ms, gn(e, this.unit));
			return E`<g data-change=${e.start_ms} data-i=${a} data-group=${l ? l.index : ""}
        tabindex="0" role="button" aria-label=${`What was this? ${m}`}
        @click=${(t) => In(t) && this._annotateChange(e, t)}
        @keydown=${(t) => Rn(t, () => this._annotateChange(e, t))}>
        <rect class="change ${f ? "" : "outline"} ${p}" x=${o} y=${u} width=${Math.max(6, s)} height=${d}></rect>
        <rect class="hit" x=${c.x} y=${f ? u : Q} width=${c.w} height=${f ? d : 16}>
          <title>${r || m}</title>
        </rect>
        ${n?.text ? E`<text class="change-label" x=${n.x} y=${kn + An * n.row}>${n.text}</text>` : n ? E`<path class="marker" d="M${o + s / 2 - 3} ${23}h6l-3 4z"></path>` : O}
      </g>`;
		});
	}
	_renderBackground(e) {
		let t = e.calm.background;
		if (!t) return O;
		let n = this._pw;
		return E`<g class="background-strip">
      ${t.stretches.map((e) => {
			let { x: t, w: n } = this._band(e.start, e.end);
			return E`<rect class="background-wash" x=${t} y=${Q} width=${n} height=${$}></rect>
          <rect class="background" x=${t} y=${99} width=${n} height="4" rx="2">
            <title>${e.count} small ${e.count === 1 ? "change" : "changes"}</title>
          </rect>`;
		})}
      ${t.items.length <= n / 6 ? t.items.map((e) => {
			let t = F(e.start_ms, this.range, n);
			return E`<line class="background-tick" x1=${t} x2=${t} y1=${97} y2=${105}></line>`;
		}) : O}
    </g>`;
	}
	_renderReadout() {
		let e = this._cursor;
		if (!e || !this._layout) return {
			line: O,
			box: O
		};
		let t = this._pw, n = F(e.ms, this.range, t), r = this._layout.buckets ? this._layout.buckets.find((t) => e.ms >= t.start && e.ms < t.end)?.amount : Zt(this.points, e.ms), i = r !== void 0 && this._layout.values ? this._layout.values.y(r) : null, { what: a, when: o } = this._readout(e.ms), s = n > t / 2 ? `right: ${Math.max(0, this._width - (44 + n) + 8)}px` : `left: ${44 + n + 8}px`, c = e.via === "key";
		return {
			line: E`<line class="cursor" x1=${n} x2=${n} y1=${Q} y2=${104}></line>
        ${i === null ? O : E`<circle class="cursor-dot" cx=${n} cy=${i} r="3"></circle>`}`,
			box: T`<div
        class="readout"
        style=${s}
        role=${c ? "status" : O}
        aria-live=${c ? "polite" : O}
      >
        ${a ? T`<div class="what">${a}</div>` : O}
        <div class="muted">${o}</div>
      </div>`
		};
	}
	updated() {
		let e = this.renderRoot.querySelector(".readout");
		e && Ln(e, this._width);
	}
	_renderSummary(e) {
		let { background: t, hidden: n, shown: r } = e.calm;
		if (!t && !n && !this._all) return O;
		let i = r.length;
		return T`<div class="summary">
      <span class="background-text"
        >${n ? `The ${i} biggest changes are marked` : `${i} ${i === 1 ? "change is" : "changes are"} marked`}${t ? `; ${this._backgroundText()}` : ""}.</span
      >
      ${n ? T`<button class="more" @click=${() => this._all = !0}>
            Mark ${n} more
          </button>` : this._all ? T`<button class="more" @click=${() => this._all = !1}>
              Mark fewer
            </button>` : O}
    </div>`;
	}
	render() {
		if (this.lane) return this._renderLane(this._width, On);
		let e = this._width, t = this._pw, n = this._layout ?? this._makeLayout(), r = n.values && !n.buckets ? Ct(this.points, this.range, t, Dn, 0, n.values.y) : "", i = this._drag, a = this._renderReadout(), o = this.names?.[this.entityId] ?? this.entityId, s = this.time;
		return T`<svg
        viewBox="0 0 ${e} ${Dn}"
        preserveAspectRatio="none"
        role="group"
        tabindex="0"
        aria-label=${`${o} history. Drag across it to annotate a span, or tap for a moment. Arrow keys read the value at a time; Enter notes a moment there.`}
        @pointerdown=${this._down}
        @pointermove=${this._move}
        @pointerup=${this._up}
        @pointerleave=${this._leave}
        @pointercancel=${() => {
			this._drag = null, this._cancelHold();
		}}
        @contextmenu=${(e) => e.preventDefault()}
        @keydown=${this._key}
        @blur=${() => {
			this._cursor?.via === "key" && (this._cursor = null);
		}}
      >
        ${this._renderValues(n.values)}
        <g transform="translate(${44} 0)">
          ${this._general(Q, $)} ${this._renderAxes(n)}
          ${this.annotations.map((e) => {
			let { x: t, w: n } = this._band(e.start, e.end);
			return E`<rect class="band" data-annotation=${e.id} x=${t} y=${Q} width=${n} height=${$}
            fill=${I(e)} fill-opacity="0.22" stroke=${I(e)} stroke-opacity="0.6"
            tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${Xt(e.start, e.end, s.language, s.timeZone)}`}
            @click=${(t) => In(t) && this._edit(e, t)}
            @keydown=${(t) => Rn(t, () => this._edit(e, t))}
            ><title>${this._describe(e.label, e.start, e.end, this._annotationAmount(e))}</title></rect>`;
		})}
          ${this._renderBackground(n)} ${this._renderChanges(n)}
          ${n.bands.map(({ a: e, label: t }) => {
			if (t.text) return E`<text class="band-label" x=${t.x} y=${kn + An * t.row}>${t.text}</text>`;
			let { x: n, w: r } = this._band(e.start, e.end);
			return E`<path class="marker" d="M${n + r / 2 - 3} ${23}h6l-3 4z"
              fill=${I(e)}></path>`;
		})}
          ${this.highlight ? (() => {
			let { x: e, w: t } = this._band(this.highlight.start, this.highlight.end);
			return E`<rect class="selection" x=${e} y=${Q} width=${t} height=${$}></rect>`;
		})() : O}
          ${n.buckets && n.values ? this._renderBars(n.buckets, n.values) : r ? E`<path class="line" d=${r}></path>` : E`<text class="empty" x="8" y=${66}>No numeric history in this period</text>`}
          ${a.line}
          ${i ? E`<rect class="selection" x=${Math.min(i.x0, i.x1)} y=${Q}
              width=${Math.max(1, Math.abs(i.x1 - i.x0))} height=${$}></rect>` : O}
        </g>
      </svg>
      ${a.box} ${this._renderSummary(n)}`;
	}
	_renderLane(e, t) {
		let n = this._drag, r = this._pw, i = this.time;
		return T`<svg
      viewBox="0 0 ${e} ${t}"
      preserveAspectRatio="none"
      role="img"
      aria-label="General annotations, on no entity. Drag to add one for a span; tap for a moment."
      @pointerdown=${this._down}
      @pointermove=${this._move}
      @pointerup=${this._up}
      @pointercancel=${() => {
			this._drag = null, this._cancelHold();
		}}
    >
      <g transform="translate(${44} 0)">
        ${this.annotations.map((e) => {
			let { x: n, w: a } = this._band(e.start, e.end), o = e.end === null ? r - n - 6 : a - 6;
			return E`<g>
            <rect class="band" data-annotation=${e.id} x=${n} y="4" width=${a} height=${t - 8} rx="3"
              fill=${I(e)} fill-opacity="0.35" stroke=${I(e)} stroke-opacity="0.8"
              tabindex="0" role="button" aria-label=${`Edit ${e.label}, ${Xt(e.start, e.end, i.language, i.timeZone)}`}
              @click=${(t) => In(t) && this._edit(e, t)}
              @keydown=${(t) => Rn(t, () => this._edit(e, t))}
              ><title>${e.label}</title></rect>
            ${o > e.label.length * 6.2 ? E`<text class="band-label" x=${n + (e.end === null ? 6 : 4)} y=${t / 2 + 4}>${e.label}</text>` : O}
          </g>`;
		})}
        ${this.highlight ? (() => {
			let { x: e, w: n } = this._band(this.highlight.start, this.highlight.end);
			return E`<rect class="selection" x=${e} y="0" width=${n} height=${t}></rect>`;
		})() : O}
        ${n ? E`<rect class="selection" x=${Math.min(n.x0, n.x1)} y="0"
              width=${Math.max(1, Math.abs(n.x1 - n.x0))} height=${t}></rect>` : O}
      </g>
    </svg>`;
	}
};
function In(e) {
	return !e.detail;
}
function Ln(e, t) {
	let n = e.offsetWidth;
	if (!n || !t) return;
	let r = e.style.left ? parseFloat(e.style.left) : t - parseFloat(e.style.right || "0") - n, i = Math.max(0, Math.min(t - n, r));
	(i !== r || e.style.right) && (e.style.left = `${i}px`, e.style.right = "auto");
}
function Rn(e, t) {
	(e.key === "Enter" || e.key === " ") && (e.preventDefault(), t());
}
customElements.get("annotation-chart") || customElements.define("annotation-chart", Fn);
// src/components/annotation-editor.ts
var zn = class extends j {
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
			let r = await rt(this.hass, [t, ...n], e.start, e.end);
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
		r && !n[r] && this._hintAnchor?.start_ms != null && (n[r] = Bn({ [r]: this._hintAnchor })[r]), n[e] = Bn({ [e]: t.part })[e], this._parts = n, this._entities = [...this._entities, e];
	}
	async _loadGuesses() {
		if (!this.hass || !this.draft || this.draft.id || !this._entities.length) return;
		let e = `${this._entities.join(",")}|${this._start}|${this._end}|${this._amount}`;
		if (e === this._guessFor) return;
		this._guessFor = e;
		let t = this.draft;
		if (t.suggestions?.length && this._start === t.start && this._end === t.end && [...this._entities].sort().join() === [...t.entity_ids].sort().join()) this._guesses = t.suggestions;
		else try {
			let t = this._entities.length > 1 && this._end !== null ? await it(this.hass, this._entities, this._start, this._end) : [];
			t.length || (t = await $e(this.hass, this._entities[0], this._start, this._end, this._amount)), e === this._guessFor && (this._guesses = t);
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
					let e = await ze(this.hass, {
						id: this.draft?.id,
						start: this._start,
						end: this._end,
						label: this._label,
						note: this._note,
						tags: $t(this._tags),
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
					await Be(this.hass, e), this._emit("deleted", { id: e });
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
			let [r] = await He(this.hass, e, n, t);
			if (this._entities.length > 1) {
				let e = r && r.end_ms > r.start_ms;
				await this._snapParts(e ? r.start_ms : n, e ? r.end_ms : t);
			} else if (r) {
				this._start = r.start_ms, this._end = r.end_ms > r.start_ms ? r.end_ms : null;
				let t = r.amount ?? r.change;
				r.amount !== void 0 && (this._amount = r.amount), this._snapped = r.kind === "on_off" && r.step !== void 0 ? `Snapped to one appliance's on and off: ${Y(r.step, q(this.hass, e))} for ${Math.round((r.end_ms - r.start_ms) / 6e4)} min.` : t === void 0 ? `Snapped to the ${r.kind}.` : `Snapped to the ${r.kind}: ${J(t, q(this.hass, e))}.`;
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
		let n = await rt(this.hass, this._entities, e, t), r = Object.values(n).filter((e) => e.amount && e.start_ms !== null && e.end_ms !== null);
		r.length ? (this._parts = Bn(n), this._start = Math.min(...r.map((e) => e.start_ms)), this._end = Math.max(...r.map((e) => e.end_ms)), this._amount = n[this._entities[0]]?.amount ?? null, this._snapped = `Snapped to each meter's own change: ${this._entities.map((e) => `${K(this.hass, e)} ${this._partAmount(e)}`).join(" · ")}.`) : this._snapped = "No clear change in that span.";
	}
	async _tick(e, t) {
		if (this._entities = t ? [...this._entities, e] : this._entities.filter((t) => t !== e), !t || !this.hass || this._end === null || this._entities.length < 2) return;
		let n = this._entities.filter((e) => !this._parts?.[e]);
		if (!n.length) return;
		let r = [this._start, this._end];
		try {
			let e = await rt(this.hass, this._entities, this._start, this._end);
			if (r[0] !== this._start || r[1] !== this._end) return;
			let t = Bn(e), i = { ...this._parts ?? {} };
			for (let e of n) t[e] && (i[e] = t[e]);
			this._parts = i, this.requestUpdate();
		} catch {}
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
		let n = q(this.hass, e);
		if (/^k?W$/.test(n) && t.start_ms !== null && t.end_ms !== null && t.end_ms > t.start_ms) {
			let e = (t.end_ms - t.start_ms) / 36e5;
			return Y(t.amount / e, n);
		}
		return J(t.amount, n);
	}
	_partText(e) {
		let t = this._partAmount(e);
		return t ? ` · ${t}` : "";
	}
	render() {
		let e = this.hass;
		if (!e || !this.draft) return O;
		let t = !!this.draft.id;
		return T`<form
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
        ${Kt(this._start, L(e))},
        ${W(this._start, this._end, L(e))}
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
        ${this._guesses.length ? T`<div class="chips wide guesses">
              <span class="muted">Looks like:</span>
              ${this._guesses.map((e) => T`<button
                    type="button"
                    class="chip guess"
                    title=${e.why ?? ""}
                    @click=${() => this._label = e.label}
                  >
                    ${e.source === "typical" ? "maybe " : ""}${e.label}
                    <span class="pct">${Math.round(e.confidence * 100)}%</span>
                  </button>`)}
              ${nn(this._guesses).map((e) => T`<span class="muted why">${e}</span>`)}
            </div>` : O}
        ${this.labels.length ? T`<div class="chips wide">
              <span class="muted">Label as:</span>
              ${this.labels.slice(0, 10).map((e) => T`<button
                      type="button"
                      class="chip"
                      @click=${() => this._label = e}
                    >
                      ${e}
                    </button>`)}
            </div>` : O}
        <label
          >Start
          <input
            type="datetime-local"
            .value=${en(this._start)}
            @change=${(e) => {
			let t = tn(e.target.value);
			t !== null && t !== this._start && (this._start = t, this._amount = null, this._parts = void 0);
		}}
          />
        </label>
        <label
          >End (empty for a moment)
          <input
            type="datetime-local"
            .value=${this._end === null ? "" : en(this._end)}
            @change=${(e) => {
			let t = tn(e.target.value);
			t !== this._end && (this._amount = null, this._parts = void 0), this._end = t;
		}}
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
          ${[...this._entities, ...this.candidates.filter((e) => !this._entities.includes(e))].map((t) => T`<label class="check">
                <input
                  type="checkbox"
                  .checked=${this._entities.includes(t)}
                  @change=${(e) => void this._tick(t, e.target.checked)}
                />
                ${K(e, t)}${this._partText(t)}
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
            ${Object.keys(e.states).filter((e) => !this._entities.includes(e)).sort().map((t) => T`<option value=${t}>${K(e, t)}</option>`)}
          </datalist>
          ${this._entities.length ? O : T`<span class="muted general-hint"
                >General: on no entity, shown across every chart.</span
              >`}
        </fieldset>
        ${this._hints.filter((e) => !this._entities.includes(e.id)).map((t) => T`<div class="wide muted together-hint" role="note">
                <span
                  >${K(e, t.id)} changed too
                  (${this._partAmount(t.id, t.part)},
                  ${W(t.part.start_ms, t.part.end_ms, L(e))})</span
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
      ${this._error ? T`<div class="error" role="alert">${this._error}</div>` : O}
      ${this._snapped ? T`<div class="muted">${this._snapped}</div>` : O}
      <div class="actions">
        <button class="primary" type="submit" ?disabled=${this._busy}>
          Save
        </button>
        ${this._entities.length ? T`<button
              type="button"
              @click=${() => this.snap()}
              ?disabled=${this._busy}
            >
              Snap to change
            </button>` : O}
        <button
          type="button"
          class="quiet"
          @click=${() => this._emit("cancel")}
        >
          Cancel
        </button>
        <span class="spacer"></span>
        ${t && this._confirming ? T`<span class="confirm" role="alert"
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
            >` : t ? T`<button
                type="button"
                class="quiet error delete"
                @click=${() => this.remove()}
                ?disabled=${this._busy}
              >
                Delete
              </button>` : O}
      </div>
    </form>`;
	}
};
function Bn(e) {
	return Object.fromEntries(Object.entries(e).map(([e, t]) => [e, {
		amount: t.amount,
		start_ms: t.start_ms,
		end_ms: t.end_ms
	}]));
}
customElements.get("annotation-editor") || customElements.define("annotation-editor", zn);
// src/components/annotations-timeline.ts
var Vn = class extends j {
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
			_addError: { state: !0 },
			_rate: { state: !0 },
			_hint: { state: !0 },
			_live: { state: !0 }
		};
	}
	constructor() {
		super(), this._loadedKey = "", this._reloads = 0, this._order = [], this._subscribed = !1, this._laneWidth = 1e3, this._openedEditor = !1, this.entities = null, this.hours = 24, this.range = mt(24 * P, Date.now()), this._annotations = [], this._history = {}, this._added = [], this._removed = [], this._draft = null, this._live = null, this._labels = [], this._adding = !1, this._loading = !1, this._changes = {}, this._showChanges = !1, this._editorAt = null, this._addError = "", this._rate = [], this._hint = !1;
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
		super.connectedCallback(), this._subscribed = !1, typeof ResizeObserver < "u" && (this._laneObserver = new ResizeObserver((e) => {
			let t = Math.round((e[0]?.contentRect.width ?? 0) - 32 - 44);
			t > 0 && t !== this._laneWidth && (this._laneWidth = t, this.requestUpdate());
		}), this._laneObserver.observe(this)), this.entities || this._loadRows();
	}
	_loadRows() {
		try {
			let e = JSON.parse(window.localStorage.getItem(Wn) ?? "null");
			if (this._hint = window.localStorage.getItem(Gn) === null, !e) return;
			this._rate = e.rate ?? [], this._added = e.added ?? [], this._removed = e.removed ?? [], this._order = e.order ?? [], this._showChanges = e.changes === !0;
		} catch {}
	}
	_saveRows() {
		if (!this.entities) try {
			window.localStorage.setItem(Wn, JSON.stringify({
				added: this._added,
				removed: this._removed,
				order: this._order.slice(-50),
				changes: this._showChanges,
				rate: this._rate
			}));
		} catch {}
	}
	disconnectedCallback() {
		super.disconnectedCallback(), this._laneObserver?.disconnect(), this._unsubscribe?.(), this._unsubscribe = void 0;
	}
	willUpdate(e) {
		let t = e.has("range") && e.get("range") !== void 0;
		e.has("hours") && !t && this.hours && (this.range = mt(this.hours * P, Date.now()));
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
			}, Ie);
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
		let e = yt(vt(this._annotations), this._added, this._removed), t = e.filter((e) => !this._order.includes(e));
		return t.length && (this._order = [...this._order, ...t], this._saveRows()), e.sort((e, t) => this._order.indexOf(e) - this._order.indexOf(t));
	}
	async reload() {
		if (!this.hass) return;
		let e = this.hass, { from: t, to: n } = this.range, r = ++this._reloads;
		this._loading = !0;
		try {
			let [i, a] = await Promise.all([Le(e, {
				start_ms: Math.floor(t),
				end_ms: Math.ceil(n),
				entity_ids: this.entities ?? void 0,
				include_general: this.entities ? !0 : void 0,
				limit: 2e3
			}), Ve(e).catch(() => ({
				labels: [],
				tags: []
			}))]);
			if (r !== this._reloads) return;
			this._annotations = i, this._labels = a.labels;
			let o = await Ze(e, this.rows(), t, n).catch(() => ({}));
			if (r !== this._reloads) return;
			this._history = o;
		} finally {
			r === this._reloads && (this._loading = !1);
		}
		this._loadChanges();
	}
	async _loadChanges() {
		let e = this.hass, { from: t, to: n } = this.range;
		if (!e || !this._showChanges || n - t > 6912e5) {
			this._changes = {};
			return;
		}
		let r = this.rows(), i = Math.min(n, Date.now()), [a, o] = await Promise.all([Promise.all(r.map((n) => et(e, n, t, i, 100).catch(() => []))), nt(e, r, t, i).catch(() => [])]);
		this._changes = Kn(Object.fromEntries(r.map((e, t) => [e, a[t]])), o);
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
		this.range = mt(e, Date.now());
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
		let s = this.hass, c = this._history[t] ?? [], l = i ?? (s && r !== null && qt(s, t) ? Qt(c, n, r) : null);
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
		let r = n.parts?.[e];
		return r && r.start_ms !== null && r.end_ms !== null && r.end_ms > r.start_ms ? {
			start: r.start_ms,
			end: r.end_ms
		} : {
			start: n.start,
			end: n.end
		};
	}
	_closeEditor() {
		this._draft = null, this._editorAt = null, this._loadedKey = "", this.reload();
	}
	_addEntity(e) {
		let t = e.trim();
		if (!t || !this.hass) return;
		let n = Hn(this.hass, t);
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
		}), a = Ft(t, e, L(this.hass), Date.now());
		return T`<svg
      class="lane"
      viewBox="0 0 ${e} 40"
      role="group"
      aria-label="All annotations in this period"
    >
      ${a.ticks.map((e) => e.label ? E`<text class="axis ${e.day ? "day" : ""}" x=${e.x} y="39" text-anchor=${e.anchor}>${e.label}</text>` : O)}
      ${a.now ? E`<text class="axis now" x=${a.now.x} y="39" text-anchor=${a.now.anchor}>now</text>` : O}
      ${i.map(({ a: n, track: r }) => {
			let i = Math.max(0, F(n.start, t, e)), a = Math.min(e, F(n.end ?? n.start, t, e)), o = Math.max(3, a - i), s = 2 + r * 10;
			return E`<g tabindex="0" role="button"
          aria-label=${`Edit ${n.label}, ${Xt(n.start, n.end, this.hass?.locale?.language)}`}
          @click=${() => this.edit(n)}
          @keydown=${(e) => {
				(e.key === "Enter" || e.key === " ") && (e.preventDefault(), this.edit(n));
			}}>
          <rect x=${i} y=${s} width=${o} height="9" rx="2" fill=${I(n)} fill-opacity="0.8"><title>${n.label}</title></rect>
          ${o > n.label.length * 6.2 + 6 ? E`<text x=${i + 3} y=${s + 8}>${n.label}</text>` : O}
        </g>`;
		})}
    </svg>`;
	}
	_periodNote(e) {
		let t = this.hass;
		if (!t || !qt(t, e)) return O;
		let n = xt(this._history[e] ?? [], this.range);
		if (!n.length) return O;
		let r = q(t, e), i = n[0][1], a = n[n.length - 1][1];
		return T`<span class="muted period"
      >+${Ht(Math.max(0, a - i), r, t.locale?.language)}
      in this period · reads
      ${Ht(a, r, t.locale?.language)}</span
    >`;
	}
	_rateToggle(e) {
		let t = this.hass;
		if (!t || !qt(t, e)) return O;
		let n = this._rate.includes(e), r = this.range.to - this.range.from > 6912e5 ? "day" : "hour";
		return T`<button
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
		return T`<div class="legend muted" role="note">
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
			window.localStorage.setItem(Gn, "1");
		} catch {}
	}
	_renderEditor(e) {
		let t = this._editorAt ? e.indexOf(this._editorAt) : -1;
		return T`<annotation-editor
      ?hidden=${!this._draft}
      style="order: ${t < 0 ? -1 : 2 * t + 1}"
      .hass=${this.hass}
      .draft=${this._draft}
      .labels=${this._labelsFor(this._draft?.entity_ids[0])}
      .candidates=${e}
      @editor-change=${(e) => this._live = e.detail}
      @saved=${this._closeEditor}
      @deleted=${this._closeEditor}
      @cancel=${() => {
			this._draft = null, this._editorAt = null;
		}}
    ></annotation-editor>`;
	}
	render() {
		let e = this.hass;
		if (!e) return O;
		let t = this.range, n = this.rows(), r = this._annotations.filter(_t), i = t.to - t.from, a = L(e), o = (e, t) => new Date(e).toLocaleString(a.language, {
			...t ? {
				weekday: "short",
				month: "short",
				day: "numeric"
			} : {},
			hour: "numeric",
			minute: "2-digit",
			hour12: a.hour12,
			timeZone: a.timeZone
		}), [s, c] = [z(t.from, a.timeZone), z(t.to, a.timeZone)], l = s.y === c.y && s.mo === c.mo && s.d === c.d, u = `${o(t.from, !0)} – ${o(t.to, !l)}`;
		return T`<nav aria-label="Period">
        ${lt.map((e) => T`<button
              aria-pressed=${Math.abs(i - e.ms) < 6e4 ? "true" : "false"}
              @click=${() => this._period(e.ms)}
            >
              ${e.label}
            </button>`)}
        <span class="range">${u}</span>
        <span class="steps">
          <button
            aria-label="Back ${G(i / 2)}"
            title="Back ${G(i / 2)}"
            @click=${() => this.range = pt(t, -.5)}
          >
            ‹
          </button>
          <button
            aria-label="Zoom out to ${G(i * 2)}"
            title="Zoom out to ${G(i * 2)}"
            @click=${() => this.range = ft(t, 2)}
          >
            −
          </button>
          <button
            aria-label="Zoom in to ${G(i / 2)}"
            title="Zoom in to ${G(i / 2)}"
            @click=${() => this.range = ft(t, .5)}
          >
            +
          </button>
          <button
            aria-label="Forward ${G(i / 2)}"
            title="Forward ${G(i / 2)}"
            @click=${() => this.range = pt(t, .5)}
          >
            ›
          </button>
        </span>
      </nav>
      ${this._renderLane()}
      ${this.entities ? O : T`<div class="row general-row">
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
              .time=${a}
              .annotations=${r}
              .highlight=${this.highlightFor("")}
              @annotate=${this._onAnnotate}
              @edit-annotation=${this._onEdit}
            ></annotation-chart>
          </div>`}
      ${this._hint && !this.entities ? T`<div class="hint" role="note">
            <span
              >Drag across a chart to annotate. Hover, or press and hold on a
              phone, to read the values.</span
            >
            <button class="quiet" @click=${() => this._dismissHint()}>
              Got it
            </button>
          </div>` : O}
      <div class="rows">
        ${this._renderEditor(n)}
        ${n.length ? n.map((i, o) => T`<div class="row" style="order: ${2 * o}">
                  <header>
                    <span class="name">${K(e, i)}</span>
                    ${this._periodNote(i)} ${this._rateToggle(i)}
                    ${this.entities ? O : T`<button
                          class="quiet remove"
                          aria-label="Remove ${K(e, i)} from the graph"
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
                    .highlight=${this.highlightFor(i)}
                    .changes=${this._showChanges ? this._changes[i] ?? [] : []}
                    .names=${Object.fromEntries(n.map((t) => [t, K(e, t)]))}
                    .unit=${q(e, i)}
                    .cumulative=${qt(e, i)}
                    .rate=${this._rate.includes(i)}
                    .time=${a}
                    @annotate=${this._onAnnotate}
                    @edit-annotation=${this._onEdit}
                  ></annotation-chart>
                </div>`) : T`<div class="empty muted">
              ${this._loading ? "Loading…" : "No annotations in this period. Add an entity below, then drag across its chart to annotate."}
            </div>`}
      </div>
      ${this.entities ? O : T`<div class="add">
            ${this._adding ? T`<input
                    list="annotations-entities"
                    placeholder="sensor.…"
                    aria-label="Entity to add"
                    @keydown=${(e) => {
			e.key === "Enter" && this._addEntity(e.target.value);
		}}
                    @change=${(e) => this._addEntity(e.target.value)}
                  />
                  ${this._addError ? T`<span class="error" role="alert"
                        >${this._addError}</span
                      >` : O}
                  <datalist id="annotations-entities">
                    ${Jt(e).map((t) => T`<option value=${t}>
                          ${K(e, t)}
                        </option>`)}
                  </datalist>` : T`<button @click=${() => this._adding = !0}>
                  + Add entity
                </button>`}
            ${n.length ? T`<button @click=${() => this._newAnnotation(n[0])}>
                  + New annotation
                </button>` : O}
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
            ${this._showChanges ? this._legend() : O}
            <span class="muted"
              >Drag across a chart to annotate a span; tap for a moment; tap a
              dashed change to say what it was. Use the General lane for things
              on no entity, like a holiday.</span
            >
          </div>`}`;
	}
};
function Hn(e, t) {
	if (e.states[t]) return t;
	let n = t.toLowerCase(), r = Jt(e), i = r.filter((t) => K(e, t).toLowerCase() === n);
	if (i.length === 1) return i[0];
	let a = r.filter((t) => t.toLowerCase().includes(n) || K(e, t).toLowerCase().includes(n));
	return a.length === 1 ? a[0] : null;
}
var Un = 6, Wn = "annotations.timeline.rows", Gn = "annotations.timeline.hint";
function Kn(e, t) {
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
					index: t % Un,
					parts: e.parts,
					start_ms: e.start_ms,
					end_ms: e.end_ms
				}
			}), n[r.entity_id] = a.sort((e, t) => e.start_ms - t.start_ms);
		}
	}), n;
}
customElements.get("annotations-timeline") || customElements.define("annotations-timeline", Vn);
// src/panel.ts
var qn = class extends j {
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
		this.style.colorScheme = rn(this.hass);
	}
	updated() {
		this.hass && !this._synced && (this._synced = !0, Ye(this.hass).catch(() => void 0));
	}
	_tabButton(e, t, n = 0) {
		return T`<button
      role="tab"
      aria-selected=${this._tab === e ? "true" : "false"}
      @click=${() => this._tab = e}
    >
      ${t} ${n ? T`<span class="badge">${n}</span>` : ""}
    </button>`;
	}
	async _show(e) {
		this._tab = "timeline", await this.updateComplete;
		let t = this.renderRoot.querySelector("annotations-timeline");
		if (!t) return;
		let n = e.end ?? e.start, r = Math.max(2 * P, (n - e.start) * 2);
		t.setRange({
			from: e.start - r,
			to: n + r
		}), t.edit(e);
	}
	_body() {
		switch (this._tab) {
			case "prompts": return T`<annotations-prompts
          .hass=${this.hass}
        ></annotations-prompts>`;
			case "list": return T`<annotations-list
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-list>`;
			case "library": return T`<annotations-library
          .hass=${this.hass}
          @show-annotation=${(e) => this._show(e.detail.annotation)}
        ></annotations-library>`;
			case "settings": return T`<annotations-settings
          .hass=${this.hass}
        ></annotations-settings>`;
			default: return T`<annotations-timeline
          .hass=${this.hass}
        ></annotations-timeline>`;
		}
	}
	render() {
		return T`<header>
        ${this.narrow ? T`<ha-menu-button
              .hass=${this.hass}
              .narrow=${this.narrow}
            ></ha-menu-button>` : O}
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
customElements.get("annotations-panel") || customElements.define("annotations-panel", qn);
// src/card.ts
var Jn = class extends j {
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
		return 2 + (this._config?.entities?.length ?? 2) * 3;
	}
	willUpdate() {
		this.style.colorScheme = rn(this.hass);
	}
	render() {
		return T`<ha-card>
      ${this._config?.title ? T`<div class="header">${this._config.title}</div>` : ""}
      <annotations-timeline
        .hass=${this.hass}
        .entities=${this._config?.entities?.length ? this._config.entities : null}
        .hours=${this._config?.hours_to_show ?? 24}
      ></annotations-timeline>
    </ha-card>`;
	}
};
customElements.get("annotations-card") || customElements.define("annotations-card", Jn);
var Yn = window;
Yn.customCards = Yn.customCards ?? [], Yn.customCards.some((e) => e.type === "annotations-card") || Yn.customCards.push({
	type: "annotations-card",
	name: "Annotations",
	description: "History with annotations as bands; drag to annotate."
});
