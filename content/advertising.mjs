// Offline article template only. No provider code is included in the site build.
export function mountAd(slot, { enabled, consent, adapter } = {}) {
  if (
    enabled !== true ||
    slot?.dataset?.adSlot !== "article-end" ||
    !slot.closest("article") ||
    typeof adapter !== "function" ||
    typeof consent?.granted !== "function" ||
    typeof consent.subscribe !== "function"
  )
    return;
  let active = false,
    disposed = false,
    cleanup;
  const clear = () => {
    active = false;
    const release = cleanup;
    cleanup = undefined;
    try {
      if (typeof release === "function") release();
    } finally {
      slot.replaceChildren();
      slot.hidden = true;
    }
  };
  const update = () => {
    if (disposed) return;
    if (
      !slot.isConnected ||
      slot.ownerDocument.querySelector('#capture, .zen-writing, [data-phase="running"]') ||
      consent.granted() !== true
    )
      return clear();
    if (active) return;
    active = true;
    slot.hidden = false;
    try {
      cleanup = adapter(slot);
    } catch (error) {
      clear();
      throw error;
    }
  };
  const unsubscribe = consent.subscribe(update);
  update();
  return () => {
    disposed = true;
    clear();
    if (typeof unsubscribe === "function") unsubscribe();
  };
}
