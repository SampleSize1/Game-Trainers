// @ts-check
/* Blackjack Trainer: card counting. The systems' tags, the index plays, the bet spread and the long run. No page code:
 * the unit tests check it (tests/unit/blackjack-trainer/). What each system is like in words is 'system_note.<id>' in
 * text.js. */

import { isRed, newDecks, shuffle, val } from './cards.js';

// Tag of each card value: ace, 2..9, ten. start(decks): where an unbalanced count starts a shoe.
export const SYSTEMS = {
	hilo: { name: 'Hi-Lo', tags: [-1, 1, 1, 1, 1, 1, 0, 0, 0, -1] },
	ko: { name: 'KO (Knock-Out)', tags: [-1, 1, 1, 1, 1, 1, 1, 0, 0, -1], start: (d) => 4 - 4 * d },
	red7: { name: 'Red Seven', tags: [-1, 1, 1, 1, 1, 1, 0, 0, 0, -1], red7: true, start: (d) => -2 * d },
	hiopt1: { name: 'Hi-Opt I', tags: [0, 0, 1, 1, 1, 1, 0, 0, 0, -1] },
	hiopt2: { name: 'Hi-Opt II', tags: [0, 1, 1, 2, 2, 1, 1, 0, 0, -2] },
	omega2: { name: 'Omega II', tags: [0, 1, 1, 2, 2, 2, 1, 0, -1, -2] },
	zen: { name: 'Zen Count', tags: [-1, 1, 1, 2, 2, 2, 1, 0, 0, -2] },
};

/** A card's tag in a system (Red Seven counts a red 7 as +1 and a black one as 0) */
export const tagOf = (c, system) => {
	if (system.red7 && c.r === 6) return isRed(c) ? 1 : 0;
	return system.tags[val(c)];
};
/** The tags of one whole deck added up: 0 for a balanced system */
export const deckSum = (system) => newDecks(1).reduce((n, c) => n + tagOf(c, system), 0);
export const balanced = (system) => deckSum(system) === 0;
/** The tags a system uses, lowest first */
export const tagValues = (system) => {
	const set = new Set(system.tags);
	if (system.red7) set.add(1);
	return [...set].sort((a, b) => a - b);
};

// Don Schlesinger's Illustrious 18 and Fab 4 (Hi-Lo, shoe game, dealer stands on soft 17): at a true count of `at` or
// more make the `hi` play, below it the `lo` play. up: the dealer's card as an index into UPS (0 = 2 … 8 = 10, 9 = A).
// (Y and N, taking insurance or not, are plays too: 'play.Y' in text.js)
export const INDEX_PLAYS = [
	{ id: 'ins', up: 9, at: 3, hi: 'Y', lo: 'N' },
	{ id: '16vT', total: 16, up: 8, at: 0, hi: 'S', lo: 'H' },
	{ id: '15vT', total: 15, up: 8, at: 4, hi: 'S', lo: 'H' },
	{ id: 'TTv5', pair: 9, up: 3, at: 5, hi: 'P', lo: 'S' },
	{ id: 'TTv6', pair: 9, up: 4, at: 4, hi: 'P', lo: 'S' },
	{ id: '10vT', total: 10, up: 8, at: 4, hi: 'D', lo: 'H' },
	{ id: '12v3', total: 12, up: 1, at: 2, hi: 'S', lo: 'H' },
	{ id: '12v2', total: 12, up: 0, at: 3, hi: 'S', lo: 'H' },
	{ id: '11vA', total: 11, up: 9, at: 1, hi: 'D', lo: 'H' },
	{ id: '9v2', total: 9, up: 0, at: 1, hi: 'D', lo: 'H' },
	{ id: '10vA', total: 10, up: 9, at: 4, hi: 'D', lo: 'H' },
	{ id: '9v7', total: 9, up: 5, at: 3, hi: 'D', lo: 'H' },
	{ id: '16v9', total: 16, up: 7, at: 5, hi: 'S', lo: 'H' },
	{ id: '13v2', total: 13, up: 0, at: -1, hi: 'S', lo: 'H' },
	{ id: '12v4', total: 12, up: 2, at: 0, hi: 'S', lo: 'H' },
	{ id: '12v5', total: 12, up: 3, at: -2, hi: 'S', lo: 'H' },
	{ id: '12v6', total: 12, up: 4, at: -1, hi: 'S', lo: 'H' },
	{ id: '13v3', total: 13, up: 1, at: -2, hi: 'S', lo: 'H' },
	{ id: 's14vT', total: 14, up: 8, at: 3, hi: 'R', lo: 'H', fab: true },
	{ id: 's15vT', total: 15, up: 8, at: 0, hi: 'R', lo: 'H', fab: true },
	{ id: 's15v9', total: 15, up: 7, at: 2, hi: 'R', lo: 'H', fab: true },
	{ id: 's15vA', total: 15, up: 9, at: 1, hi: 'R', lo: 'H', fab: true },
];

// How much to bet at each true count, in units: [true count at or above, units]. Below the first rung: 1 unit.
// A 1–8 spread for double deck, 1–12 for a shoe: the ramps most counting courses teach.
export const spreadFor = (decks) => (decks <= 2 ? [[1, 1], [2, 2], [3, 4], [4, 8]] : [[1, 1], [2, 2], [3, 4], [4, 8], [5, 12]]);
export function betUnits(tc, decks) {
	let u = 1;
	for (const [at, n] of spreadFor(decks)) if (tc >= at) u = n;
	return u;
}
/** The bets of the spread, smallest first */
export const rungs = (decks) => [1].concat(spreadFor(decks).map((r) => r[1]).filter((n) => n > 1));

/** How often each true count (Hi-Lo) comes up at the start of a round, from dealing out many shoes. */
export function trueCountFreq(decks, players, random = Math.random, shoes = 1500) {
	const freq = {};
	const perRound = 2.8 + 2.7 * players; // cards a round uses, on average
	let rounds = 0;
	for (let shoe = 0; shoe < shoes; shoe++) {
		const cards = shuffle(newDecks(decks), random);
		const cut = Math.floor(cards.length * 0.75);
		let pos = 0;
		let rc = 0;
		while (pos < cut) {
			const tc = Math.floor(rc / Math.max(0.5, Math.round(((cards.length - pos) / 52) * 2) / 2));
			freq[tc] = (freq[tc] || 0) + 1;
			rounds++;
			const take = Math.max(3, Math.round(perRound + (random() - 0.5) * 3));
			for (let i = 0; i < take && pos < cards.length; i++) rc += SYSTEMS.hilo.tags[val(cards[pos++])];
		}
	}
	for (const k in freq) freq[k] /= rounds;
	return freq;
}

export const EDGE_PER_TC = 0.005; // rule of thumb: each true count point is worth about half a percent to the player
export const edgeAt = (base, tc) => base + EDGE_PER_TC * tc;
