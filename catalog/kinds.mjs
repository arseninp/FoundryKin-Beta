/* catalog/kinds.mjs — card kinds: the Find filter category of each kind of card. Map: docs/index.md */
/* A card belongs to one kind, and the source of its id decides which: blocks.json gives block cards, the inventory section gives item cards. The kind decides which filter category lists the card. Other kinds are added here when their data is loaded. */
export const KINDS = Object.freeze({
  block: Object.freeze({category: 'blocks'}),
  item: Object.freeze({category: 'items'})
});
