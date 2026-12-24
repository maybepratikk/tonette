/** Puts text on the clipboard, and says whether it could. */
export async function copy(text: string, root: ShadowRoot) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Only secure addresses have it, and a phone on the network isn't on one.
    const { activeElement } = root;
    const field = document.createElement("textarea");
    field.value = text;
    field.style.cssText = "position: fixed; top: 0; opacity: 0";
    root.append(field);
    field.focus({ preventScroll: true });
    field.select();
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {}
    field.remove();
    (activeElement as HTMLElement | null)?.focus({ preventScroll: true });
    return done;
  }
}
