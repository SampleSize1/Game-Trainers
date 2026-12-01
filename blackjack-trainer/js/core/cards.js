// @ts-check
/* Blackjack Trainer: the cards. No page code: the unit tests run it (tests/unit/blackjack-trainer/).
 *
 * A card is { r, s }: r the rank (0 ace, 1..8 = 2..9, 9..12 = 10, J, Q, K), s the suit (0 spades, 1 hearts,
 * 2 diamonds, 3 clubs). A card value (val) folds the tens together: 0 ace, 1..8 = 2..9, 9 = any ten. */

export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUITS = ['s', 'h', 'd', 'c'];

/** Blackjack value, an ace as 11 */
export const pip = (c) => (c.r === 0 ? 11 : Math.min(c.r + 1, 10));
/** 0 ace, 1..8 = 2..9, 9 = any ten */
export const val = (c) => Math.min(c.r, 9);
export const isRed = (c) => c.s === 1 || c.s === 2;

/** n full decks, in order */
export function newDecks(n) {
	const out = [];
	for (let d = 0; d < n; d++) for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) out.push({ r, s });
	return out;
}

/** Shuffles arr in place (Fisher–Yates) and returns it. random: () => [0, 1) */
export function shuffle(arr, random = Math.random) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

/** A card worth `v` (0 ace, 1..8 = 2..9, 9 = ten) in a random suit; tens come as 10, J, Q or K. */
export const cardOf = (v, random = Math.random) => ({ r: v === 9 ? 9 + Math.floor(random() * 4) : v, s: Math.floor(random() * 4) });

/** A hand's total, and whether it is soft (an ace counted as 11) */
export function handTotal(cards) {
	let sum = 0;
	let aces = 0;
	for (const c of cards) {
		sum += c.r === 0 ? 1 : pip(c);
		if (c.r === 0) aces++;
	}
	const soft = aces > 0 && sum + 10 <= 21;
	return { t: soft ? sum + 10 : sum, soft };
}

/** Which row of the strategy charts a hand belongs to: { kind: hard | soft | pair, key }, or null at 21 or over. */
export function describe(cards) {
	const { t: total, soft } = handTotal(cards);
	if (cards.length === 2 && pip(cards[0]) === pip(cards[1])) {
		const p = pip(cards[0]);
		return { kind: 'pair', key: p === 11 ? 'A' : p === 10 ? 'T' : String(p) };
	}
	if (total >= 21) return null;
	return { kind: soft ? 'soft' : 'hard', key: total };
}
