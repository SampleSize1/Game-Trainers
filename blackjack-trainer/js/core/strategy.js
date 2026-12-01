// @ts-check
/* Blackjack Trainer: basic strategy, read off the expected value of every play (data/ev.js, window.BJ_EV, generated
 * by tools-src/blackjack-trainer/build/make_data.mjs), so the chart, the quiz answers and the "that cost you X%" notes
 * can never disagree. No page code: the unit tests hold the chart to the published one (tests/unit/blackjack-trainer/).
 *
 * table: BJ_EV. rules: { decks, h17, das, surrender }. A hand is kind + key as in the table (hard 5..20, soft 13..20,
 * pair 2..9, T, A); ui is the dealer's upcard as an index into UPS. */

import { pip } from './cards.js';

export const UPS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
export const PAIRS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'A'];
/** The upcard index of a card */
export const upIndex = (c) => (c.r === 0 ? 9 : pip(c) - 2);

const rowOf = (table, rules, kind, key) => table[rules.decks + (rules.h17 ? 'H' : 'S')][kind][key];

/**
 * The best play and the value of each one, for a hand against upcard ui.
 * avail says what the rules allow right now: { double, split, surrender }.
 */
export function decide(table, rules, kind, key, ui, avail) {
	const row = rowOf(table, rules, kind, key);
	const a = Object.assign({ double: true, split: kind === 'pair', surrender: rules.surrender }, avail);
	const ev = { H: row.H[ui], S: row.S[ui] };
	if (a.double) ev.D = row.D[ui];
	if (a.split && kind === 'pair') ev.P = (rules.das ? row.P : row.N)[ui];
	if (a.surrender) ev.R = -0.5;
	let best = 'H';
	for (const k in ev) if (ev[k] > ev[best]) best = k;
	return { best, ev };
}

/** Chart code for a cell: H, S, D (else hit), Ds (else stand), P, Rh / Rs / Rp (surrender, else ...). */
export function chartCode(table, rules, kind, key, ui) {
	const full = decide(table, rules, kind, key, ui);
	const noR = decide(table, rules, kind, key, ui, { surrender: false });
	const basic = decide(table, rules, kind, key, ui, { double: false, split: false, surrender: false }).best;
	let code = noR.best === 'D' ? (basic === 'H' ? 'D' : 'Ds') : noR.best;
	if (full.best === 'R') code = 'R' + (noR.best === 'P' ? 'p' : basic.toLowerCase());
	return code;
}

/** The whole chart: { hard: {5..20: [10 codes]}, soft: {13..20: …}, pair: {'2'..'A': …} } */
export function chart(table, rules) {
	const row = (kind, key) => UPS.map((_, i) => chartCode(table, rules, kind, key, i));
	const out = { hard: {}, soft: {}, pair: {} };
	for (let t = 5; t <= 20; t++) out.hard[t] = row('hard', t);
	for (let t = 13; t <= 20; t++) out.soft[t] = row('soft', t);
	for (const k of PAIRS) out.pair[k] = row('pair', k);
	return out;
}

/**
 * The house edge for these rules, playing perfect basic strategy from a full shoe: the average result of a hand, in
 * bets (negative: the house is ahead). Worked out from the same numbers as the chart.
 */
export function houseEdge(table, rules) {
	const n = rules.decks * 52;
	const count = (v) => (v === 9 ? 16 : 4) * rules.decks; // cards of each value in the shoe
	let total = 0;
	for (let u = 0; u < 10; u++) {
		const pUp = count(u) / n;
		const bar = u === 0 ? 9 : u === 9 ? 0 : -1; // the hole card that makes a dealer blackjack
		const pBJ = bar < 0 ? 0 : count(bar) / (n - 1);
		const ui = u === 0 ? 9 : u - 1;
		let ev = 0;
		for (let a = 0; a < 10; a++)
			for (let b = a; b < 10; b++) {
				const ca = count(a) - (a === u ? 1 : 0);
				const cb = count(b) - (b === u ? 1 : 0) - (a === b ? 1 : 0);
				const p = (a === b ? (ca * cb) / 2 : ca * cb) / (((n - 1) * (n - 2)) / 2);
				if (a === 0 && b === 9) {
					ev += p * 1.5 * (1 - pBJ); // blackjack: paid 3:2 unless the dealer has one too (push)
					continue;
				}
				const kind = a === b ? 'pair' : a === 0 ? 'soft' : 'hard';
				const key = kind === 'pair' ? PAIRS[a === 0 ? 9 : a === 9 ? 8 : a - 1] : kind === 'soft' ? 12 + b : a + b + 2;
				const d = decide(table, rules, kind, key, ui);
				ev += p * (d.ev[d.best] * (1 - pBJ) - pBJ);
			}
		total += pUp * ev;
	}
	return total;
}
