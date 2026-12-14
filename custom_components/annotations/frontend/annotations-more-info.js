import { i as e, r as t } from "./recall-DUS-lW9t.js";
// src/more-info.ts
var n = "annotations-more-info-annotate", r = "M21.4 11.6L12.4 2.6C12 2.2 11.5 2 11 2H4C2.9 2 2 2.9 2 4V11C2 11.5 2.2 12 2.6 12.4L11.6 21.4C12 21.8 12.5 22 13 22C13.5 22 14 21.8 14.4 21.4L21.4 14.4C21.8 14 22 13.5 22 13C22 12.5 21.8 12 21.4 11.6M13 20L4 11V4H11L20 13L13 20M6.5 5C7.3 5 8 5.7 8 6.5S7.3 8 6.5 8 5 7.3 5 6.5 5.7 5 6.5 5M10.1 8.9L11.5 7.5L17 13L15.6 14.4L10.1 8.9M7.6 11.4L9 10L13 14L11.6 15.4L7.6 11.4Z", i = null;
function a() {
	return document.querySelector("home-assistant");
}
function o(e = document) {
	return e.querySelector("home-assistant")?.shadowRoot?.querySelector("ha-more-info-dialog") ?? null;
}
function s(e) {
	let t = e;
	return t?._entityId ?? t?.entityId ?? i;
}
async function c(n) {
	let r = a()?.hass;
	if (!r) return;
	await customElements.whenDefined("annotations-quick-annotate");
	let i = document.createElement("annotations-quick-annotate");
	i && (await t(r, n ? [n] : []), i.hass = e(r), i.entityId = n, document.body.appendChild(i), await i.show?.());
}
function l(e) {
	let t = e?.shadowRoot?.querySelector("ha-adaptive-dialog");
	if (!t) return !1;
	if (t.querySelector(`.${n}`)) return !0;
	let i = document.createElement("ha-icon-button");
	return i.className = n, i.slot = "headerActionItems", i.path = r, i.label = "Annotate", i.title = "Annotate this entity", i.addEventListener("click", (t) => {
		t.stopPropagation(), c(s(e));
	}), t.insertBefore(i, t.querySelector("[slot=\"headerActionItems\"]")), !0;
}
function u() {
	window.addEventListener("hass-more-info", (e) => {
		let t = e.detail?.entityId;
		if (!t) return;
		i = t;
		let n = 0, r = () => {
			l(o()) || ++n > 20 || setTimeout(r, 100);
		};
		setTimeout(r, 50);
	}, !0);
}
var d = window;
d.__annotationsMoreInfo || (d.__annotationsMoreInfo = !0, u());
export { s as dialogEntity, o as findDialog, l as inject };
