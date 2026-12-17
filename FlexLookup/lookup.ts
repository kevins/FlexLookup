import { matchRange, needsRefining, Page, Row, searchLength } from "./data";
import { ownPlaceholder } from "./strings";
import { attrs, follow, h, hasSymbolFont, hideLayer, icon, ownTab, showLayer, tableIcon, trackLayer, uniqueId, watchVisible } from "./ui";
import { Actions, Item, Model, modelKey, pageRun, sameRow, selectedText, View } from "./view";

type State = "" | "type" | "loading" | "recalling" | "results" | "recent" | "none" | "refine" | "error" | "blocked";
type Chip = { key: string; li: HTMLLIElement };

const recentMax = 10;
const leastSpace = 131, headSpace = 36, footSpace = 43;

const ids = (model: Model) => model.items.map(item => item.ref.id).sort().join();

const tabStops = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>("a[href], button, input, [tabindex]"))
    .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length > 0);

function arrange(parent: Element, children: (Element | undefined)[]): void {
    const wanted = children.filter((child): child is Element => !!child);
    for (const child of Array.from(parent.children)) if (!wanted.includes(child)) child.remove();
    wanted.forEach((child, i) => {
        if (parent.children[i] !== child) parent.insertBefore(child, parent.children[i] ?? null);
    });
}

export class LookupView implements View {
    private model!: Model;
    private key = "";
    private readonly box = h("div", { class: "flx-box" });
    private readonly line = h("div", { class: "flx-line" });
    private readonly chips = h("ul", { class: "flx-chips" });
    private readonly plus = h("button", { type: "button", class: "flx-btn flx-plus", "aria-haspopup": "tree" });
    private readonly searchButton = h("button", { type: "button", class: "flx-btn flx-search", "aria-haspopup": "tree" }, h("i", null, icon("search")));
    private readonly field = h("input", { class: "flx-input", type: "text", role: "combobox", "aria-haspopup": "tree", "aria-autocomplete": "list", autocomplete: "off" });
    private readonly inputRow = h("div", { class: "flx-inputrow" }, this.field, this.searchButton);
    private readonly emptyBox = h("div", { class: "flx-empty-ro" });
    private corner?: HTMLButtonElement;
    private input?: HTMLInputElement;
    private note?: HTMLElement;
    private noteText?: string;
    private pop?: HTMLDivElement;
    private list?: HTMLUListElement;
    private listeners?: AbortController;
    private state: State = "";
    private term = "";
    private rows: Row[] = [];
    private recents?: Row[];
    private next?: Page;
    private request = 0;
    private timer = 0;
    private loadingMore = false;
    private kept = new Map<string, Chip>();
    private expanded = false;
    private destroyed = false;
    private down?: boolean;
    private lateOpen = 0;
    private acting = false;
    private hold?: AbortController;
    private textWatch?: AbortController;
    private holding = false;
    private holdTimer = 0;
    private sayTimer = 0;
    private typed = "";
    private failedMore = false;
    private readonly id = uniqueId("l");
    private readonly status = h("div", { class: "flx-sr", role: "status", "aria-atomic": "true" });
    private readonly found = h("div", { class: "flx-sr flx-found", role: "status", "aria-atomic": "true" });
    private readonly description = h("div", { id: `${this.id}-desc`, hidden: true });
    private readonly hint = h("div", { id: `${this.id}-hint`, hidden: true });
    private readonly resize: ResizeObserver;

    constructor(private readonly root: HTMLElement, private readonly actions: Actions) {
        root.append(this.box, this.status, this.found, this.description, this.hint);
        this.wire();
        this.resize = new ResizeObserver(() => {
            if (!this.model) return;
            this.fit();
            this.place();
        });
        this.resize.observe(root);
    }

    private get multi(): boolean { return this.model.max > 1; }
    private get checks(): boolean { return this.multi && this.model.settings.checkboxes; }
    private get full(): boolean { return this.model.items.length >= this.model.limit; }
    private get hidesRow(): boolean {
        const m = this.model;
        return this.multi && m.items.length > 0 && m.settings.searchRow !== "always" && !m.readOnly && (!this.full || this.checks);
    }
    private get listed(): boolean { return this.state === "results" || this.state === "recent"; }
    private get noteId(): string | undefined { return this.model.message ? `${this.id}-note` : undefined; }
    private get hasRecents(): boolean { return this.model.recent && !!this.recents && this.unpicked(this.recents).length > 0; }
    private has(row: Row): boolean { return this.model.items.some(item => sameRow(item, row)); }
    private shown(rows: Row[]): Row[] { return rows.filter(row => this.checks || !this.multi || !this.has(row)); }
    private unpicked(rows: Row[]): Row[] { return rows.filter(row => this.checks || !this.has(row)); }

    update(model: Model): void {
        const key = modelKey(model), last = this.model;
        this.model = model;
        if (key === this.key) return;
        this.key = key;
        const rescoped = !!last && last.source !== model.source, reshaped = !!last && (last.max > 1) !== (model.max > 1);
        if (rescoped) this.recents = undefined;
        if (!model.items.length) this.expanded = false;
        const inside = !!this.pop?.contains(document.activeElement);
        if (model.readOnly || reshaped || (this.multi && !this.checks && this.full)) this.close();
        this.render();
        if (this.pop) this.refreshRows();
        else if (inside) this.home(!this.acting);
        const follow = !!last && this.multi && !this.checks && (this.listed || this.state === "none") && ids(last) !== ids(model);
        if (this.pop && (rescoped || follow)) this.requery();
    }

    private requery(): void {
        const term = this.typedTerm();
        if (this.model.blocked) {
            this.cancel();
            this.show("blocked");
        } else if (this.state === "recent" && this.recents) {
            this.showRecents(this.recents, !!term);
        } else if (this.state === "recent" || this.state === "recalling") {
            this.recall(!!term);
        } else if (this.state === "blocked" && term && (!/[^*]/.test(term) || searchLength(term, this.model.settings.match) < this.model.minChars)) {
            this.show("type");
        } else if (["results", "none", "refine", "error", "loading", "blocked"].includes(this.state)) {
            this.cancel();
            this.show("loading");
            void this.query(false);
        }
    }

    destroy(): void {
        this.destroyed = true;
        window.clearTimeout(this.sayTimer);
        this.unwatchText();
        this.close();
        this.holdRow(false);
        this.resize.disconnect();
        this.root.replaceChildren();
    }

    private render(): void {
        const m = this.model, t = m.t, s = m.settings, ro = m.readOnly, open = !!this.pop, controls = open ? `${this.id}-pop` : undefined;
        const active = this.box.contains(document.activeElement) ? document.activeElement as HTMLElement : undefined;
        const chip = active?.closest(".flx-chip"), focused = chip && [...this.kept].find(([, kept]) => kept.li === chip)?.[0];
        const single = !this.multi && m.items.length > 0, row = !ro && (!m.items.length || (this.multi && (!this.full || this.checks)));
        this.box.className = "flx-box" + (ro ? " flx-readonly" : "") + (this.expanded || !s.collapse ? " flx-all" : "") +
            (this.hidesRow ? ` flx-on-${s.searchRow}` : "") + (open ? " flx-active" : "") + (this.holding ? " flx-hold" : "");
        this.chips.title = m.label;
        const kept = new Map<string, Chip>();
        let masked = 0;
        arrange(this.chips, m.items.map((item, i) => {
            const key = item.ref.id || `#${masked++}`, chip = this.chip(item, i, this.kept.get(key));
            kept.set(key, chip);
            return chip.li;
        }));
        this.kept = kept;
        if (s.cornerSearch) this.corner ??= this.cornerButton();
        arrange(this.line, single ? (ro ? [] : [this.chips, this.searchButton]) : [this.chips, this.multi && s.collapse ? this.plus : undefined, this.hidesRow ? this.corner : undefined]);
        arrange(this.inputRow, [this.field, single ? undefined : this.searchButton]);
        arrange(this.box, !m.items.length ? [ro ? this.emptyBox : this.inputRow] : single ? [ro ? this.chips : this.line] : [this.line, row ? this.inputRow : undefined]);
        if (this.input && !row) {
            if (!this.field.classList.contains("flx-dash")) this.field.value = "";
            this.typed = "";
            if (!this.pop) this.term = "";
            this.unwatchText();
        }
        this.input = row ? this.field : undefined;
        attrs(this.searchButton, { title: t("Search"), "aria-label": t("SearchLabel", m.label), "aria-expanded": String(open), "aria-controls": controls });
        attrs(this.field, {
            "aria-label": t(this.multi ? "MultiLabel" : "LookupLabel", m.label), "aria-expanded": String(open), "aria-controls": controls,
            "aria-required": m.min > 0 ? "true" : undefined, "aria-describedby": this.noteId, title: this.multi ? t("EnterData") : "",
        });
        if (this.corner) this.corner.title = t("Search");
        const noteText = m.message && `${m.dismissable ? "+" : "-"}${m.message}`;
        if (noteText !== this.noteText) {
            const focused = !!this.note?.contains(document.activeElement);
            this.noteText = noteText;
            this.note?.remove();
            this.note = m.message ? this.noteFor(m.message, !!m.dismissable) : undefined;
            if (focused) this.home(!this.acting);
        }
        const before = this.pop ?? this.box;
        if (this.note && before.nextElementSibling !== this.note) before.after(this.note);
        let description = t(this.multi ? "MultiLabel" : "LookupLabel", m.label);
        if (m.min) description = t("Required", description);
        this.description.textContent = ro ? t("Readonly", description) : description;
        this.hint.textContent = t("DetailsHint");
        this.fit();
        if (active && !this.box.contains(document.activeElement)) {
            const link = focused ? kept.get(focused)?.li.querySelector<HTMLElement>(".flx-chip-link") : undefined;
            if (link && !link.closest("[hidden]")) link.focus({ preventScroll: true });
            else this.home(!this.acting);
        }
        this.holdRow(this.hidesRow);
        this.idle();
        this.place();
    }

    private noteFor(text: string, dismissable: boolean): HTMLElement {
        const note = h("div", { class: "flx-note", role: "alert", id: `${this.id}-note` }, text);
        if (!dismissable) return note;
        const dismiss = h("button", { type: "button", class: "flx-dismiss" }, this.model.t("Dismiss"));
        dismiss.addEventListener("click", () => {
            const focused = document.activeElement === dismiss;
            this.act(() => this.actions.dismiss());
            if (focused) this.home();
        });
        return h("div", { class: "flx-notes" }, note, dismiss);
    }

    private chip(item: Item, i: number, old?: Chip): Chip {
        const m = this.model, t = m.t, ro = m.readOnly;
        const plain = m.settings.chipClick === "off" || !item.ref.id;
        const label = ro ? t("Readonly", item.text) : m.min > i ? t("Required", item.text) : item.text;
        const key = JSON.stringify([item.text, label, plain, ro, m.settings.showIcon && (m.iconVector ?? ""), hasSymbolFont()]);
        const chip = old?.key === key ? old : {
            key,
            li: h("li", { class: "flx-chip" },
                m.settings.showIcon ? h("div", { class: "flx-chip-icon" }, tableIcon(m.table, m.iconVector)) : undefined,
                h("div", {
                    class: "flx-chip-link" + (plain ? " flx-plain" : ""), role: "link", "aria-disabled": plain ? "true" : undefined,
                    "data-id": item.ref.id, title: item.text, "aria-label": label,
                }, h("div", { class: "flx-chip-text" }, item.text)),
                ro ? undefined : h("button", { type: "button", class: "flx-chip-del", tabindex: -1, "data-id": item.ref.id, "aria-label": t("Delete", item.text) },
                    icon("cancel", "flx-x"))),
        };
        attrs(chip.li.querySelector(".flx-chip-link")!, {
            tabindex: i ? "-1" : "0", "aria-describedby": this.noteId ? `${this.description.id} ${this.noteId}` : this.description.id,
        });
        return chip;
    }

    private at(el: HTMLElement): number {
        return this.model.items.findIndex(item => item.ref.id === el.dataset.id);
    }

    private fit(): void {
        const lis = Array.from(this.box.querySelectorAll<HTMLLIElement>(".flx-chip"));
        lis.forEach(li => (li.hidden = false));
        const plus = this.box.querySelector<HTMLButtonElement>(".flx-plus");
        if (!plus) return;
        const t = this.model.t, active = document.activeElement;
        const label = (count: number) => plus.replaceChildren(h("label", null, `+${count}`));
        const wrapped = (li: HTMLLIElement) => li.offsetTop > lis[0].offsetTop;
        plus.style.position = "absolute";
        let hidden = 0;
        if (!this.expanded && lis.some(wrapped)) {
            plus.hidden = false;
            plus.style.position = "";
            label(lis.length);
            const first = lis.findIndex(wrapped);
            if (first > 0) {
                lis.slice(first).forEach(li => (li.hidden = true));
                hidden = lis.length - first;
                label(hidden);
                for (let last = first - 1; last > 0 && wrapped(lis[last]); last--) {
                    lis[last].hidden = true;
                    label(++hidden);
                }
            }
        }
        const wraps = this.expanded && lis.some(wrapped);
        plus.style.position = "";
        plus.hidden = this.expanded ? !wraps : !hidden;
        if (active instanceof HTMLElement && this.box.contains(active) && active.closest("[hidden]")) this.home(!this.acting);
        if (this.expanded) plus.replaceChildren(icon("up"));
        plus.setAttribute("aria-label", this.expanded ? t("Collapse") : t("Expand", hidden));
        plus.classList.toggle("flx-end", this.expanded);
    }

    private idle(): void {
        const input = this.input, box = this.box;
        if (!input) return;
        const t = this.model.t;
        const active = box.matches(":hover") || box.contains(document.activeElement) || !!this.pop;
        if (active) {
            if (input.classList.contains("flx-dash")) input.value = "";
            input.classList.remove("flx-dash");
            const custom = this.model.settings.placeholder;
            input.placeholder = custom ? ownPlaceholder(custom) ? t("SelectOrSearch") : custom : this.multi ? t("SelectOrSearch") : t("LookFor", this.model.column);
        } else if (!input.value || input.classList.contains("flx-dash")) {
            input.value = t("Empty");
            input.placeholder = "";
            input.classList.add("flx-dash");
        }
    }

    private wire(): void {
        const box = this.box, input = this.field, sync = () => this.idle(), enter = () => {
            sync();
            this.warm();
        };
        box.addEventListener("mouseenter", enter);
        box.addEventListener("mouseleave", sync);
        box.addEventListener("focusin", enter);
        box.addEventListener("focusout", () => window.setTimeout(sync));
        box.addEventListener("keydown", event => {
            if (event.key === "Escape") window.clearTimeout(this.lateOpen);
            if (event.repeat && event.key === "Enter" && (event.target as Element).closest("button")) event.preventDefault();
            this.loop(event);
        });
        box.addEventListener("mousedown", event => {
            const m = this.model, pressed = event.target as Element;
            if (!m || pressed.closest("button, input, .flx-chip-link")) return;
            if (this.pop) return event.preventDefault();
            const target = this.input ?? (this.searchButton.isConnected ? this.searchButton : undefined);
            if (event.button || m.readOnly || !target || !(this.hidesRow || m.settings.openOnClick) || pressed.closest(".flx-chip")) return;
            event.preventDefault();
            if (this.inCorner(event)) return this.find();
            target.focus();
            if (target.isConnected && !this.typedTerm()) this.start();
        });
        this.chips.addEventListener("click", event => {
            if (event.detail > 1) return;
            const target = event.target as Element, remove = target.closest<HTMLElement>(".flx-chip-del"), link = target.closest<HTMLElement>(".flx-chip-link");
            if (remove) this.remove(this.at(remove));
            else if (link) this.openChip(this.at(link), event);
        });
        this.chips.addEventListener("auxclick", event => {
            const link = (event.target as Element).closest<HTMLElement>(".flx-chip-link");
            if (link && event.button === 1 && event.detail < 2) this.openChip(this.at(link), event);
        });
        this.chips.addEventListener("keydown", event => {
            const link = (event.target as Element).closest<HTMLElement>(".flx-chip-link");
            if (link) this.chipKey(event, link);
        });
        this.line.addEventListener("keydown", event => {
            if (event.key !== "Escape" || !this.pop) return;
            event.preventDefault();
            event.stopPropagation();
            this.close();
        });
        this.plus.addEventListener("click", () => {
            this.expanded = !this.expanded;
            this.render();
            (this.expanded ? this.plus : this.input ?? this.firstChip())?.focus();
        });
        this.searchButton.addEventListener("click", event => this.find(!event.detail));
        this.searchButton.addEventListener("keydown", event => this.navKey(event));
        input.addEventListener("mousedown", event => {
            if (event.button || this.pop || this.model.readOnly || this.typedTerm()) return;
            window.clearTimeout(this.lateOpen);
            this.lateOpen = window.setTimeout(() => {
                if (!this.pop && !this.destroyed && !this.model.readOnly && this.input && this.box.contains(document.activeElement)) this.start();
            });
        });
        input.addEventListener("input", () => {
            const term = input.value.trim();
            if (input.value) this.watchText();
            if (this.pop && term === this.typed) return;
            this.typed = term;
            this.search(term);
        });
        input.addEventListener("keydown", event => {
            if (event.isComposing || event.keyCode === 229) return;
            if (event.key !== "Enter") return this.navKey(event);
            event.preventDefault();
            if (event.repeat) return;
            if (this.state === "results" && this.rows[0]) {
                if (!this.checks || !this.has(this.rows[0])) this.choose(this.rows[0]);
            } else if (!this.typedTerm()) {
                input.scrollIntoView({ block: "nearest" });
                this.browse();
            }
        });
    }

    private cornerButton(): HTMLButtonElement {
        const corner = h("button", { type: "button", class: "flx-btn flx-corner", tabindex: -1, "aria-hidden": "true" }, h("i", null, icon("search")));
        corner.addEventListener("mousedown", event => event.preventDefault());
        corner.addEventListener("click", () => this.find());
        return corner;
    }

    private find(keyboard = false): void {
        const input = this.input;
        if (!input && keyboard) this.box.scrollIntoView({ block: "nearest" });
        input?.focus();
        if (input && !input.isConnected) return;
        this.browse(this.typedTerm());
    }

    private firstChip(): HTMLElement | undefined {
        return this.box.querySelector<HTMLElement>(".flx-chip-link") ?? undefined;
    }

    private home(preventScroll = false): void {
        const search = this.box.querySelector<HTMLElement>(".flx-search") ?? undefined;
        (this.input ?? (this.pop && search) ?? this.firstChip() ?? search)?.focus({ preventScroll });
    }

    private typedTerm(): string {
        return this.input?.classList.contains("flx-dash") ? "" : this.input?.value.trim() ?? "";
    }

    private clearTerm(): void {
        this.term = "";
        this.typed = "";
        if (this.input && !this.input.classList.contains("flx-dash")) this.input.value = "";
        this.unwatchText();
    }

    private watchText(): void {
        if (this.textWatch) return;
        this.textWatch = new AbortController();
        document.addEventListener("pointerdown", event => {
            if (this.root.contains(event.target as Node)) return;
            this.clearTerm();
            this.idle();
        }, { capture: true, signal: this.textWatch.signal });
    }

    private unwatchText(): void {
        this.textWatch?.abort();
        this.textWatch = undefined;
    }

    private start(): void {
        if (this.model.recent && this.input) this.recall();
        else this.browseOrPrompt();
    }

    private browseOrPrompt(): void {
        if (this.model.settings.openOnClick) this.browse();
        else this.show("type");
    }

    private warm(): void {
        if (!this.model.recent || !this.input) return;
        const source = this.model.source;
        void this.actions.recent().then(rows => {
            if (this.destroyed || this.model.source !== source) return;
            this.recents = rows;
            this.syncScope();
        });
    }

    private recall(typing = false): void {
        if (this.model.readOnly) return;
        this.cancel();
        if (!typing) this.clearTerm();
        if (this.model.blocked) return this.show("blocked");
        const id = this.request;
        this.show("recalling");
        void this.actions.recent().then(rows => {
            if (id !== this.request || !this.pop || this.destroyed) return;
            this.recents = rows;
            this.showRecents(rows, typing);
        });
    }

    private showRecents(rows: Row[], typing = false): void {
        const shown = this.unpicked(rows).slice(0, recentMax);
        if (!shown.length) return typing ? this.show("type") : this.browseOrPrompt();
        this.rows = shown;
        this.next = undefined;
        this.show("recent");
    }

    private syncScope(): void {
        const scope = this.pop?.querySelector<HTMLElement>(":scope > .flx-head .flx-scope");
        if (scope) this.hide(scope, !this.hasRecents);
    }

    private hide(el: HTMLElement, hidden: boolean): void {
        const focused = el.contains(document.activeElement);
        el.hidden = hidden;
        if (hidden && focused) this.home(!this.acting);
    }

    private navKey(event: KeyboardEvent): void {
        if (event.key === "ArrowDown" && this.listed) {
            event.preventDefault();
            this.focusRow(0);
        } else if (event.key === "Escape" && this.pop) {
            event.preventDefault();
            event.stopPropagation();
            this.close();
        }
    }

    private loop(event: KeyboardEvent): void {
        if (event.key !== "Tab" || !this.pop || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.keyCode === 229) return;
        const stops = [...tabStops(this.box), ...tabStops(this.pop)], target = event.target as Node;
        const side = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
        if (!stops.length || stops.some(stop => target.compareDocumentPosition(stop) & side)) return;
        event.preventDefault();
        stops[event.shiftKey ? stops.length - 1 : 0].focus();
    }

    private chipKey(event: KeyboardEvent, link: HTMLElement): void {
        const links = Array.from(this.box.querySelectorAll<HTMLElement>(".flx-chip-link")).filter(other => !other.closest("li")?.hidden);
        const at = links.indexOf(link), step = this.model.rtl ? -1 : 1;
        if ((event.key === "Backspace" || event.key === "Delete") && !this.model.readOnly) {
            event.preventDefault();
            if (!event.repeat) this.remove(this.at(link));
        } else if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && links.length) {
            const to = links[at + (event.key === "ArrowRight" ? step : -step)];
            if (to) {
                event.preventDefault();
                to.focus();
            }
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) this.openChip(this.at(link), event);
        }
    }

    private inCorner(event: MouseEvent): boolean {
        const r = this.box.querySelector(".flx-corner")?.getBoundingClientRect();
        return !!r?.width && event.clientX >= r.left && event.clientX < r.right && event.clientY >= r.top && event.clientY < r.bottom;
    }

    private openChip(i: number, event: MouseEvent | KeyboardEvent): void {
        if (this.model.settings.chipClick === "off") return;
        event.preventDefault();
        const newWindow = event.ctrlKey || event.metaKey || event.shiftKey || (event instanceof MouseEvent && event.button === 1);
        this.actions.open(i, newWindow);
    }

    private say(text: string): void {
        this.status.textContent = "";
        window.clearTimeout(this.sayTimer);
        this.sayTimer = window.setTimeout(() => (this.status.textContent = text), 30);
    }

    private remove(i: number): void {
        const item = this.model.items[i];
        if (!item || this.model.readOnly) return;
        this.act(() => this.actions.remove(i));
        const kept = this.model.items.some(other => other.ref.id === item.ref.id);
        if (kept && this.model.message) this.close();
        this.home();
        if (!kept) this.say(this.model.t("Removed", item.text));
        this.refreshRows();
    }

    private choose(row: Row | undefined): void {
        if (!row || this.model.readOnly) return;
        if (this.checks) this.toggle(row);
        else this.pick(row);
    }

    private pick(row: Row): void {
        this.clearTerm();
        this.close();
        if (!this.has(row)) {
            this.act(() => this.actions.pick(row));
            if (this.has(row)) this.say(this.model.t("Added", this.actions.text(row)));
        }
        (this.multi && this.input ? this.input : this.firstChip() ?? this.input)?.focus();
    }

    private act(action: () => void): void {
        this.acting = true;
        try {
            action();
        } finally {
            this.acting = false;
        }
    }

    private toggle(row: Row): void {
        const on = this.has(row), note = this.note;
        if (!on && this.full) return this.say(selectedText(this.model));
        this.act(() => this.actions.toggle(row));
        if (this.has(row) !== on) this.say(this.model.t(on ? "Removed" : "Added", this.actions.text(row)));
        else if (this.note && this.note !== note) {
            this.close();
            this.home();
        }
        this.refreshRows();
    }

    private createRecord(): void {
        const term = this.typedTerm();
        this.clearTerm();
        this.close();
        void this.actions.create(term).then(() => this.home());
    }

    private cancel(): void {
        window.clearTimeout(this.timer);
        this.request++;
        this.loadingMore = false;
    }

    private search(term: string): void {
        const m = this.model;
        if (m.blocked) {
            this.cancel();
            this.term = term;
            return this.show("blocked");
        }
        if (term && searchLength(term, m.settings.match) < m.minChars) {
            if (!this.pop || this.state === "loading" || this.state === "recalling") {
                this.cancel();
                this.show("type");
            }
            return;
        }
        this.cancel();
        this.term = term;
        if (!term && m.recent) return this.recall(true);
        if (!/[^*]/.test(term)) return this.show("type");
        this.show("loading");
        this.timer = window.setTimeout(() => void this.query(false), m.delay);
    }

    private browse(term = ""): void {
        if (this.model.readOnly) return;
        this.cancel();
        if (term) this.term = term;
        else this.clearTerm();
        if (this.model.blocked) return this.show("blocked");
        this.show("loading");
        void this.query(false);
    }

    private async query(append: boolean): Promise<void> {
        if (append && (!this.next || this.loadingMore)) return;
        const id = ++this.request;
        let page = append ? this.next : undefined, fresh: Row[] = [];
        this.loadingMore = append;
        this.failedMore = false;
        this.list?.querySelector(".flx-fail")?.remove();
        try {
            const seen = new Set(append ? this.rows.map(row => row.id) : []);
            for (let pages = 0; !fresh.length && pages < pageRun; pages++) {
                const result = await this.actions.search(this.term, page);
                if (id !== this.request || !this.pop || this.destroyed) return;
                fresh = this.shown(result.rows).filter(row => !seen.has(row.id));
                page = result.next;
                if (!page) break;
            }
            this.next = page;
            if (append) {
                this.rows = [...this.rows, ...fresh];
                this.appendRows(fresh, this.rows.length - fresh.length);
            } else {
                this.rows = fresh;
                this.show(fresh.length ? "results" : page ? "refine" : "none");
            }
        } catch (error) {
            if (id !== this.request || !this.pop || this.destroyed) return;
            if (!append) return this.show(needsRefining(error) ? "refine" : "error");
            this.next = page;
            this.failedMore = true;
            this.list?.append(h("li", { class: "flx-msg flx-fail", role: "presentation", "aria-hidden": "true" }, this.model.t("MoreError")));
            this.found.textContent = this.model.t("MoreError");
        } finally {
            if (id === this.request) {
                this.loadingMore = false;
                if (fresh.length) this.more();
                if (this.pop) this.syncCommands();
            }
        }
    }

    private more(): void {
        const list = this.list;
        if (list?.clientHeight && this.next && !this.loadingMore && list.scrollTop + list.clientHeight >= list.scrollHeight - 4) void this.query(true);
    }

    private stuck(): boolean {
        const list = this.list;
        return !!this.next && !this.loadingMore && (this.failedMore || (!!list?.clientHeight && list.scrollHeight <= list.clientHeight));
    }

    private caption(state: State): string | undefined {
        const t = this.model.t;
        switch (state) {
            case "type": return t("TypeToSearch");
            case "loading":
            case "recalling": return t("Loading");
            case "none": return this.model.canCreate ? t("NoRecordsCreate") : t("NoRecords");
            case "refine": return t("Refine");
            case "error": return t("SearchError");
            case "blocked": return this.model.blocked;
            default: return undefined;
        }
    }

    private show(state: State): void {
        const m = this.model, t = m.t;
        this.state = state;
        if (!this.pop) this.open();
        const pop = this.pop!, body = pop.querySelector<HTMLElement>(":scope > .flx-results") ?? pop.appendChild(this.results()), foot = body.lastElementChild!;
        if (pop.contains(document.activeElement) && !foot.contains(document.activeElement)) this.home(!this.acting);
        const listed = this.listed, recent = state === "recent";
        if (!listed) {
            this.rows = [];
            this.next = undefined;
        }
        const caption = this.caption(state);
        const head = state === "results" && m.settings.listHeader.toLowerCase() !== "none" ? this.heading(false) : undefined;
        this.list = listed ? h("ul", {
            class: "flx-list", role: "tree", "aria-label": t(recent ? "RecentResults" : "Results"), "aria-multiselectable": this.checks ? "true" : undefined,
        }, recent ? h("div", { tabindex: -1 }, this.heading(true)) : undefined) : undefined;
        this.list?.addEventListener("scroll", () => this.more());
        while (foot.previousSibling) foot.previousSibling.remove();
        if (caption) foot.before(h("span", { class: "flx-msg" }, caption));
        if (this.list) foot.before(this.list);
        pop.querySelector(":scope > .flx-head")?.remove();
        if (head) pop.prepend(head);
        attrs(body, { "aria-label": t("ResultsFor", m.column) });
        this.found.textContent = listed ? t(this.next ? "FoundMore" : "Found", this.rows.length) : caption ?? "";
        if (this.list) this.appendRows(this.rows, 0);
        this.refreshRows();
    }

    private results(): HTMLElement {
        const t = this.model.t;
        const create = h("button", { type: "button", class: "flx-cmd flx-new", "aria-label": t("New") }, icon("add"), h("span", null, t("New")));
        const load = h("button", { type: "button", class: "flx-cmd flx-load", "aria-label": t("More") }, h("span", null, t("More")));
        load.addEventListener("click", () => {
            this.home();
            void this.query(true);
        });
        this.escapes(load);
        create.addEventListener("click", () => this.createRecord());
        this.escapes(create);
        return h("div", { class: "flx-results" }, h("div", { role: "presentation", tabindex: -1 }, h("ul", { class: "flx-foot", role: "presentation" }, create, load)));
    }

    private heading(recent: boolean): HTMLElement {
        const m = this.model, t = m.t;
        let scope: HTMLElement | undefined;
        if (m.recent && this.input) {
            const button = h("a", { href: "#", role: "button", class: "flx-scope-btn" }, t(recent ? "AllRecords" : "RecentRecords"));
            button.addEventListener("click", event => {
                event.preventDefault();
                this.act(() => {
                    if (recent) this.browse();
                    else this.recall();
                });
            });
            this.pressable(button);
            this.escapes(button);
            scope = h("div", { class: "flx-scope", role: "presentation", hidden: !recent && !this.hasRecents }, button);
        }
        const header = m.settings.listHeader, key = header.toLowerCase();
        const text = key === "blank" ? "" : key === "label" ? m.label : key === "none" || !header ? m.plural : header;
        return h("div", { class: "flx-head", role: "presentation" },
            h("div", { class: "flx-head-text" }, recent && text ? t("RecentHead", text) : text), scope,
            this.checks ? h("div", { class: "flx-head-note" }) : undefined);
    }

    private escapes(el: HTMLElement): void {
        el.addEventListener("keydown", event => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            event.stopPropagation();
            this.close();
            this.home();
        });
    }

    private pressable(el: HTMLElement): void {
        el.addEventListener("keydown", event => {
            if (event.key !== " ") return;
            event.preventDefault();
            el.click();
        });
    }

    private appendRows(rows: Row[], offset: number): void {
        const list = this.list;
        if (!list) return;
        const m = this.model, t = m.t;
        const range = (text: string) => this.term ? matchRange(text, this.term, m.settings.match) : undefined;
        rows.forEach((row, n) => {
            const i = offset + n;
            const details = [...row.details];
            const hit = details.findIndex(detail => range(detail));
            if (hit > 0) details.unshift(...details.splice(hit, 1));
            const title = row.name.trim() ? row.name : t("NoName"), bold = range(row.name);
            const name = bold
                ? h("span", null, row.name.slice(0, bold[0]), h("b", null, row.name.slice(bold[0], bold[1])), row.name.slice(bold[1]))
                : h("span", null, title);
            const more = details.length > 1 ? h("button", {
                type: "button", class: "flx-row-more", tabindex: -1, "aria-label": t("MoreDetails", title), "aria-expanded": "false",
            }, icon("down")) : undefined;
            const li = h("li", {
                class: "flx-row" + (m.settings.showIcon ? "" : " flx-noicon"), role: "treeitem", tabindex: i ? -1 : 0,
                "aria-selected": "false", "aria-label": [title, ...details].join(", "), "aria-describedby": more ? this.hint.id : undefined,
            },
            this.checks ? h("div", { class: "flx-row-check", "aria-hidden": "true" }, h("span", { class: "flx-cb" }, icon("check", "flx-tick"))) : undefined,
            m.settings.showIcon ? h("div", { class: "flx-row-icon", "aria-hidden": "true" }, tableIcon(m.table, m.iconVector)) : undefined,
            h("div", { class: "flx-row-info", role: "presentation" }, name, ...details.map((detail, j) => h("span", { hidden: j > 0 }, detail))),
            more);
            li.addEventListener("click", event => {
                if ((event.target as Element).closest(".flx-row-more")) this.details(li);
                else this.choose(this.rows[i]);
            });
            li.addEventListener("keydown", event => this.rowKey(event, i));
            list.append(li);
        });
        if (offset) this.found.textContent = t(this.next ? "FoundMore" : "Found", this.rows.length);
        if (offset) this.refreshRows();
    }

    private refreshRows(): void {
        const pop = this.pop;
        if (!pop) return;
        if (this.checks) {
            pop.querySelectorAll<HTMLElement>(".flx-row").forEach((li, i) => {
                const row = this.rows[i];
                const on = !!row && this.has(row);
                li.setAttribute("aria-selected", String(on));
                li.setAttribute("aria-disabled", String(!on && this.full));
                li.querySelector(".flx-cb")?.classList.toggle("flx-sel", on);
            });
            const note = pop.querySelector(".flx-head-note");
            if (note) note.textContent = selectedText(this.model);
        }
        this.syncScope();
        this.syncCommands();
        const none = this.state === "none" ? pop.querySelector(".flx-msg") : null, text = this.caption("none") ?? "";
        if (none && none.textContent !== text) none.textContent = this.found.textContent = text;
        this.place();
    }

    private syncCommands(): void {
        const m = this.model, pop = this.pop!;
        const create = pop.querySelector<HTMLElement>(".flx-new"), load = pop.querySelector<HTMLElement>(".flx-load"), foot = pop.querySelector<HTMLElement>(".flx-foot");
        if (create) this.hide(create, !m.canCreate);
        if (load) this.hide(load, !this.stuck());
        if (foot) this.hide(foot, m.settings.newButton === "nostrip" && !m.canCreate && !!load?.hidden);
    }

    private details(li: HTMLElement, force?: boolean): void {
        const button = li.querySelector(".flx-row-more");
        if (!button) return;
        const open = force ?? button.getAttribute("aria-expanded") !== "true";
        button.setAttribute("aria-expanded", String(open));
        li.setAttribute("aria-expanded", String(open));
        button.replaceChildren(icon(open ? "up" : "down"));
        Array.from(li.querySelectorAll<HTMLElement>(".flx-row-info > span")).slice(2).forEach(span => (span.hidden = !open));
    }

    private rowKey(event: KeyboardEvent, i: number): void {
        const lis = Array.from(this.pop?.querySelectorAll<HTMLElement>(".flx-row") ?? []);
        const forward = this.model.rtl ? "ArrowLeft" : "ArrowRight";
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (lis[i + 1]) this.focusRow(i + 1);
            else if (this.next) void this.query(true);
        } else if (event.key === "ArrowUp") {
            event.preventDefault();
            if (i) this.focusRow(i - 1);
            else this.home();
        } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
            event.preventDefault();
            this.details(lis[i], event.key === forward);
        } else if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (event.repeat) return;
            if ((event.target as Element).closest(".flx-row-more")) return this.details(lis[i]);
            if (!this.checks) this.swallow(event.key);
            this.choose(this.rows[i]);
        } else if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            this.close();
            this.home();
        } else if (this.input && /^.$/u.test(event.key) && (event.getModifierState("AltGraph") || !(event.ctrlKey || event.altKey || event.metaKey))) {
            const end = this.input.value.length;
            this.input.focus();
            this.input.setSelectionRange(end, end);
        }
    }

    private swallow(key: string): void {
        const listeners = new AbortController(), options = { capture: true, signal: listeners.signal };
        document.addEventListener("keydown", event => {
            if (event.key === key && event.repeat) event.preventDefault();
        }, options);
        document.addEventListener("keyup", event => {
            if (event.key === key) listeners.abort();
        }, options);
        window.addEventListener("blur", () => listeners.abort(), { signal: listeners.signal });
    }

    private focusRow(i: number): void {
        const lis = Array.from(this.pop?.querySelectorAll<HTMLElement>(".flx-row") ?? []);
        lis.forEach((li, j) => (li.tabIndex = j === i ? 0 : -1));
        lis[i]?.focus();
        if (i >= lis.length - 3) void this.query(true);
    }

    private open(): void {
        const pop = h("div", { class: "flx-pop", id: `${this.id}-pop`, "aria-label": this.model.t("Results"), "data-tabster": ownTab });
        this.box.after(pop);
        this.pop = pop;
        this.box.setAttribute("data-tabster", ownTab);
        window.clearTimeout(this.lateOpen);
        showLayer(pop);
        pop.addEventListener("mousedown", event => {
            if (!(event.target as Element).closest(this.checks ? "button" : "button, .flx-row")) event.preventDefault();
        });
        pop.addEventListener("keydown", event => this.loop(event));
        const shut = () => {
            const inside = !!this.pop?.contains(document.activeElement);
            this.close();
            if (inside) this.home(true);
        };
        this.listeners = trackLayer(pop, () => this.place(), () => (document.hasFocus() ? this.close() : shut()), node => pop.contains(node) || this.box.contains(node));
        follow(this.box, () => this.place(), this.listeners.signal);
        watchVisible(this.box, shut, this.listeners.signal);
        this.box.classList.add("flx-active");
        this.expand(true);
    }

    private close(): void {
        this.cancel();
        if (!this.pop) return;
        this.listeners?.abort();
        this.listeners = undefined;
        this.down = undefined;
        hideLayer(this.pop);
        this.pop.remove();
        this.pop = undefined;
        this.found.textContent = "";
        this.list = undefined;
        this.state = "";
        this.rows = [];
        this.next = undefined;
        this.box.removeAttribute("data-tabster");
        this.box.classList.remove("flx-active");
        this.expand(false);
        this.idle();
    }

    private expand(open: boolean): void {
        this.box.querySelectorAll(".flx-input, .flx-search").forEach(el => {
            el.setAttribute("aria-expanded", String(open));
            if (open) el.setAttribute("aria-controls", `${this.id}-pop`);
            else el.removeAttribute("aria-controls");
        });
    }

    private place(): void {
        const pop = this.pop, box = this.box;
        if (!pop) return;
        const field = box.getBoundingClientRect(), style = pop.style, s = this.model.settings, rtl = this.model.rtl;
        const viewport = window.visualViewport, top = viewport?.offsetTop ?? 0, bottom = viewport ? top + viewport.height : window.innerHeight;
        const least = leastSpace - (s.listHeader.toLowerCase() === "none" && !(this.model.recent && this.input) ? headSpace : 0) - (s.newButton === "nostrip" ? footSpace : 0);
        const room = (down: boolean) => down ? bottom - field.bottom - 1 : field.top - top + 1;
        if (this.down === undefined || room(this.down) < least) {
            const half = bottom - field.top >= field.top - top;
            this.down = room(half) >= least || room(half) >= room(!half) ? half : !half;
        }
        const down = this.down;
        const across = document.documentElement.clientWidth, width = Math.min(Math.max(field.width, 350), across);
        const start = rtl ? field.right - width : field.left, end = rtl ? field.left : field.right - width;
        const fits = (left: number) => left >= 0 && left + width <= across;
        style.left = `${Math.round(fits(start) ? start : fits(end) ? end : Math.max(0, Math.min(start, across - width)))}px`;
        style.width = `${width}px`;
        style.top = down ? `${Math.round(field.bottom)}px` : "";
        style.bottom = down ? "" : `${Math.round(document.documentElement.clientHeight - field.top - 1)}px`;
        style.maxHeight = `${Math.max(0, room(down))}px`;
    }

    private holdRow(on: boolean): void {
        if (!on) {
            this.hold?.abort();
            this.hold = undefined;
            window.clearTimeout(this.holdTimer);
            this.holding = false;
            return;
        }
        if (this.hold) return;
        this.hold = new AbortController();
        const options = { capture: true, signal: this.hold.signal };
        let pointer: number | undefined;
        const release = (delay: number) => () => {
            if (!this.holding) return;
            window.clearTimeout(this.holdTimer);
            this.holdTimer = window.setTimeout(() => {
                this.holding = false;
                this.box.classList.remove("flx-hold");
            }, delay);
        };
        const end = release(0);
        const own = (then: () => void) => (event: PointerEvent) => {
            if (event.pointerId !== pointer) return;
            pointer = undefined;
            then();
        };
        window.addEventListener("pointerdown", event => {
            const target = event.target as Node, box = this.box;
            if (box.contains(target) || this.pop?.contains(target)) return;
            if (!this.pop && !box.contains(document.activeElement)) return;
            window.clearTimeout(this.holdTimer);
            this.holding = true;
            box.classList.add("flx-hold");
            pointer = event.pointerId;
        }, options);
        document.addEventListener("pointerup", own(release(600)), options);
        document.addEventListener("pointercancel", own(end), options);
        document.addEventListener("click", end, options);
        document.addEventListener("pointermove", event => {
            if (event.pointerId === pointer && !event.buttons) end();
        }, options);
        window.addEventListener("blur", end, { signal: this.hold.signal });
    }
}
