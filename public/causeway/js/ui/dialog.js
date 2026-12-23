import { getElement } from "../core/dom.js";
import { state } from "../game/state.js";
import { clearInput } from "../input.js";
/** A dialog ignores input this long, so that keys pressed while fighting choose nothing. */
const INPUT_DELAY_MILLISECONDS = 280;
export const dialogElement = getElement('#dialog');
/** When the open dialog starts to react, as given by performance.now(). */
let acceptsInputAt = 0;
/** Makes the open dialog ignore clicks and keys for this long. */
export function acceptInputAfter(milliseconds) {
    acceptsInputAt = performance.now() + milliseconds;
}
/** Shows a dialog in place of any other. See the top of this file for how actions work. */
export function openDialog(html, actions) {
    state.dialogActions = actions;
    state.isShopOpen = false;
    state.openScreen = '';
    state.choices = null;
    // line breaks between tags are only there for whoever reads the code, and would show as gaps
    const compactHtml = html.replace(/>\n\s*</g, '><');
    dialogElement.innerHTML = `<div class="dialog-box">${compactHtml}</div>`;
    dialogElement.classList.add('is-open');
    acceptInputAfter(INPUT_DELAY_MILLISECONDS);
    clearInput();
    for (const button of dialogElement.querySelectorAll('[data-action]')) {
        button.onclick = () => chooseAction(button.dataset.action);
    }
}
/** Closes the dialog and does what was chosen. Unknown keys do nothing. */
export function chooseAction(key) {
    const action = state.dialogActions?.[key];
    if (!action || performance.now() < acceptsInputAt) {
        return;
    }
    state.dialogActions = null;
    dialogElement.classList.remove('is-open');
    action();
}
