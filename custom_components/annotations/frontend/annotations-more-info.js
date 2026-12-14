// src/more-info.ts
var e = "annotations-more-info-annotate", t = null;
function n() {
	return document.querySelector("home-assistant");
}
function r(e = document) {
	return e.querySelector("home-assistant")?.shadowRoot?.querySelector("ha-more-info-dialog") ?? null;
}
function i(e) {
	let n = e;
	return n?._entityId ?? n?.entityId ?? t;
}
async function a(e) {
	let t = n()?.hass;
	if (!t) return;
	await customElements.whenDefined("annotations-quick-annotate");
	let r = document.createElement("annotations-quick-annotate");
	r && (r.hass = t, r.entityId = e, document.body.appendChild(r), await r.show?.());
}
function o(t) {
	let n = t?.shadowRoot?.querySelector("ha-adaptive-dialog");
	if (!n) return !1;
	if (n.querySelector(`.${e}`)) return !0;
	let r = document.createElement("ha-icon-button");
	return r.className = e, r.slot = "headerActionItems", r.path = "M21.4 11.6L12.4 2.6C12 2.2 11.5 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.5 2.2 12 2.6 12.4L11.6 21.4C12 21.8 12.5 22 13 22C13.5 22 14 21.8 14.4 21.4L21.4 14.4C21.8 14 22 13.5 22 13C22 12.5 21.8 12 21.4 11.6M13 20L4 11V4H11L20 13L13 20M6.5 5C7.3 5 8 5.7 8 6.5S7.3 8 6.5 8 5 7.3 5 6.5 5.7 5 6.5 5M10.1 8.9L11.5 7.5L17 13L15.6 14.4L10.1 8.9M7.6 11.4L9 10L13 14L11.6 15.4L7.6 11.4Z", r.label = "Annotate", r.title = "Annotate this entity", r.addEventListener("click", (e) => {
		e.stopPropagation(), a(i(t));
	}), n.insertBefore(r, n.querySelector("[slot=\"headerActionItems\"]")), !0;
}
function s() {
	window.addEventListener("hass-more-info", (e) => {
		let n = e.detail?.entityId;
		if (!n) return;
		t = n;
		let i = 0, a = () => {
			o(r()) || ++i > 20 || setTimeout(a, 100);
		};
		setTimeout(a, 50);
	}, !0);
}
var c = window;
c.__annotationsMoreInfo || (c.__annotationsMoreInfo = !0, s());
export { i as dialogEntity, r as findDialog, o as inject };
