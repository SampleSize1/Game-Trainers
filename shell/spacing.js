// @ts-check
/* How far apart Learn asks a thing again, in every tool that brings one back: one rule, so that no tool asks a thing
 * again while it is still in short-term memory. Counted in questions; where fewer are left (a small lesson, the end of
 * a round), it comes at the end.
 *
 * A miss comes back twice: BACK_SOON questions on, then once more, further on (BACK_LATER; each tool's code says whether
 * it counts from the miss or from the first comeback). A thing shown before it is asked (a new name to copy in the 3D
 * atlases, a new sign) is asked BACK_SOON questions after it was shown, and in the atlases' Name it a name typed with
 * its first letter on show comes back BACK_LATER questions on with nothing.
 *
 * Why these: a thing asked again a few questions after it was seen is answered from short-term memory, which feels like
 * learning and isn't. Waiting longer before the first recall, and longer between recalls, is remembered better days
 * later, as long as the thing can still be recalled (Karpicke & Roediger 2007; Pyc & Rawson 2009; Kornell 2009). Six
 * questions is a minute or two of other things in between, fifteen several. (They were 2 and 5, or 3 and 8, until
 * Dec 11, 2026: the decision is in claude/learn-memory-plan.md.) The longer term, days, is the 3D atlases' memory
 * (atlas-engine/memory.js).
 */
export const BACK_SOON = 6;
export const BACK_LATER = 15;
