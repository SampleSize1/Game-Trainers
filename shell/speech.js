// @ts-check
/* Says a letter, a word or a sentence in the device's own voice for its language (the Web Speech API): nothing
 * downloaded, nothing to license. For the tools whose subject is a language (Writing Systems, First 500 Words): it is
 * in the shell so that they share one, not because every tool speaks. Where a device has no voice for a language
 * (Georgian on most phones, say), there is no Hear button, and Explore says so.
 *
 * A device can list a voice it can't use (Chrome on Android lists languages, not the voices installed), so a voice is
 * trusted only until it fails: one that reports it can't speak, or is asked to twice running and never starts, isn't
 * offered again on this visit (`dead`), and the page is told so its Hear buttons go (onVoices). (Twice, because a
 * browser that speaks without ever saying it started must not lose its buttons to one slow start.) */

/** @type {SpeechSynthesisVoice[]} */
let voices = [];
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
/** languages whose voice failed on this visit */
const dead = new Set();
/** @type {Record<string, number>} how many times running each language's voice was asked to speak and never started */
const silent = {};
/** how long a voice asked to speak may take to start before it is given up on (a voice fetched over the network is slow) */
export const START_WITHIN = 5000;
// the errors that mean the voice can't be used (not the ones that mean we stopped it, or the browser wants a tap first)
const CANT = new Set(['language-unavailable', 'voice-unavailable', 'synthesis-unavailable', 'synthesis-failed']);
let known = false; // whether the device's list of voices has come in
function load() {
	try { voices = synth ? synth.getVoices() : []; } catch (e) { voices = []; }
	if (voices.length) known = true;
}
load();
/** @type {(() => void)[]} */
const waiting = [];
const tell = () => waiting.forEach((fn) => fn());
if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', () => { load(); known = true; tell(); });
// a device with no voices at all never says so: after a moment, what there is is what there is
if (typeof window !== 'undefined') window.setTimeout(() => { if (!known) { load(); known = true; tell(); } }, 1500);

/** Calls fn when what the device can say changes: its voices have loaded (late, in some browsers), or one has failed */
export const onVoices = (fn) => { waiting.push(fn); };
/** Whether the device's voices are known yet (until then, a missing voice may only be a late one) */
export const voicesKnown = () => known;

const base = (lang) => (lang || '').toLowerCase().replace('_', '-').split('-')[0];
/** The device's voice for a language ('ru', 'ko'…), preferring one made on the device */
export function voiceFor(lang) {
	const want = base(lang);
	if (dead.has(want)) return null;
	const all = voices.filter((v) => base(v.lang) === want);
	return all.find((v) => v.localService) || all[0] || null;
}
export const canSay = (lang) => !!voiceFor(lang);

let turn = 0;
/** Says text in a language, a little slower than normal; stops whatever was being said */
export function speak(text, lang) {
	const v = voiceFor(lang);
	if (!synth || !v || !text) return;
	synth.cancel();
	const mine = ++turn;
	const u = new SpeechSynthesisUtterance(text);
	u.voice = v;
	u.lang = v.lang;
	u.rate = 0.85;
	let begun = false;
	const failed = () => {
		if (begun || dead.has(base(lang))) return;
		dead.add(base(lang));
		tell();
	};
	const heard = () => { begun = true; silent[base(lang)] = 0; };
	u.onstart = heard;
	u.onend = heard;
	u.onerror = (e) => { if (CANT.has(/** @type {any} */ (e).error)) failed(); else begun = true; };
	// never started, and nothing else was asked for since: the voice is listed but isn't there
	window.setTimeout(() => {
		if (mine !== turn || begun) return;
		silent[base(lang)] = (silent[base(lang)] || 0) + 1;
		if (silent[base(lang)] >= 2) failed();
	}, START_WITHIN);
	synth.speak(u);
}
export const hush = () => { turn++; if (synth) synth.cancel(); };
