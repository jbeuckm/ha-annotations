// src/lib/recall.ts
var e = "annotations_recalled", t = "annotations-recalled", n = /* @__PURE__ */ new WeakMap(), r = /* @__PURE__ */ new WeakMap(), i = /* @__PURE__ */ new WeakMap(), a = /* @__PURE__ */ new WeakMap();
function o(e) {
	let t = n.get(e.connection);
	return t || n.set(e.connection, t = /* @__PURE__ */ new Map()), t;
}
function s(n, i = []) {
	let s = r.get(n.connection) ?? /* @__PURE__ */ new Set();
	r.set(n.connection, s);
	let c = !s.has("*"), l = i.filter((e) => !s.has(e) && !n.states[e]);
	if (!c && !l.length) return Promise.resolve(!1);
	s.add("*"), l.forEach((e) => s.add(e));
	let u = (a.get(n.connection) ?? Promise.resolve(!1)).then(async () => {
		try {
			let r = await n.connection.sendMessagePromise({
				type: "annotations/recall",
				...l.length ? { entity_ids: l } : {}
			}), i = o(n), a = !1;
			for (let [t, n] of Object.entries(r?.entities ?? {})) i.has(t) || (i.set(t, {
				entity_id: t,
				state: n.state,
				attributes: {
					...n.attributes,
					[e]: !0
				},
				last_changed: n.last_changed == null ? void 0 : new Date(n.last_changed).toISOString()
			}), a = !0);
			return a && window.dispatchEvent(new CustomEvent(t)), a;
		} catch {
			return !1;
		}
	});
	return a.set(n.connection, u), u;
}
function c(e) {
	if (!e?.connection) return e;
	let t = n.get(e.connection);
	if (!t?.size) return e;
	let r = [...t.values()].filter((t) => !e.states[t.entity_id]);
	if (!r.length) return e;
	let a = i.get(e);
	if (a && a.size === r.length) return a.hass;
	let o = { ...e.states };
	for (let e of r) o[e.entity_id] = e;
	let s = Object.assign(Object.create(Object.getPrototypeOf(e)), e, { states: o });
	return i.set(e, {
		size: r.length,
		hass: s
	}), s;
}
function l(t, n) {
	return !!t?.states[n]?.attributes?.[e];
}
export { c as i, l as n, s as r, t };
