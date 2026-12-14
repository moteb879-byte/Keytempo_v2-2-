// An approved adapter may be supplied by the publisher on article pages only.
// A missing or withdrawn consent decision must never initiate a request.
export function mountAd(slot, { enabled, consent, adapter }) {
  if (
    enabled !== true ||
    slot?.dataset.adSlot !== "article-end" ||
    !slot.closest("article") ||
    slot.ownerDocument.querySelector("#capture") ||
    typeof adapter !== "function"
  )
    return;
  const update = () => {
    slot.replaceChildren();
    slot.hidden = true;
    if (consent?.granted() === true) {
      slot.hidden = false;
      adapter(slot);
    }
  };
  consent?.subscribe(update);
  update();
}
