import { Page, Row } from "./data";
import { Mode } from "./settings";
import { attrs, fluentIcon, fluentPaths, follow, h, hideLayer, onScreen, ownTab, showLayer, trackLayer, uniqueId, watchVisible } from "./ui";
import { Actions, Model, modelKey, pageRun, sameRow, selectedText, View } from "./view";

interface Entry {
    key: string;
    row?: Row;
    text: string;
    selected: boolean;
    disabled: boolean;
    more?: boolean;
}

interface Trigger {
    wrap: HTMLDivElement;
    button: HTMLButtonElement;
    text: HTMLSpanElement;
    chevron: HTMLSpanElement;
    clear: HTMLButtonElement;
}

function pressOnce(el: HTMLElement): void {
    el.addEventListener("keydown", event => {
        if (event.repeat && event.key === "Enter") event.preventDefault();
    });
}

export class ChoiceView implements View {
    private model!: Model;
    private key = "";
    private source?: string;
    private options?: { row: Row; text: string }[];
    private more = false;
    private failed = false;
    private slow = false;
    private request = 0;
    private loading = 0;
    private extended?: number;
    private retried = false;
    private page?: Page;
    private body?: HTMLElement;
    private trigger?: Trigger;
    private note?: HTMLElement;
    private alert?: HTMLElement;
    private noteKey = "";
    private described?: string;
    private spoken?: string;
    private list?: HTMLDivElement;
    private listeners?: AbortController;
    private active?: string;
    private keyboard = false;
    private refocus?: AbortController;
    private sayTimer = 0;
    private typed = "";
    private typedAt = 0;
    private seek = "";
    private destroyed = false;
    private readonly id = uniqueId("c");
    private readonly status = h("div", { class: "flx-sr", role: "status", "aria-atomic": "true" });

    constructor(private readonly root: HTMLElement, private readonly actions: Actions) {
        root.append(this.status);
    }

    private get multi(): boolean { return this.model.max > 1; }
    private get full(): boolean { return this.model.items.length >= this.model.limit; }
    private get mode(): Mode { return this.model.settings.mode; }

    update(model: Model): void {
        const key = modelKey(model);
        const reload = model.source !== this.source;
        this.model = model;
        if (reload) {
            this.source = model.source;
            this.options = undefined;
            this.failed = false;
            this.more = false;
            this.page = undefined;
            this.request++;
            if (this.mode !== "dropdown" || this.list) this.load();
        }
        if (key === this.key) return;
        this.key = key;
        if (model.readOnly) this.close();
        this.render();
        if (this.list) this.renderList();
    }

    destroy(): void {
        this.destroyed = true;
        this.request++;
        window.clearTimeout(this.sayTimer);
        this.keepFocus(false);
        this.close();
        this.root.replaceChildren();
    }

    private load(): void {
        const id = this.loading = ++this.request;
        const m = this.model;
        this.extended = undefined;
        this.failed = false;
        this.more = false;
        this.slow = false;
        this.page = undefined;
        if (m.blocked) {
            this.options = [];
            this.retried = false;
            if (!this.list) this.say("");
            return;
        }
        this.options = undefined;
        const limit = m.settings.optionLimit;
        const slow = window.setTimeout(() => {
            if (id !== this.request || this.options) return;
            this.slow = true;
            this.refresh();
        }, 300);
        this.fill(id, limit).finally(() => window.clearTimeout(slow));
    }

    private extend(): void {
        const known = new Map((this.options ?? []).map(option => [option.row.id, option.row]));
        this.failed = false;
        this.extended = this.options?.length ?? 0;
        void this.fill(++this.request, this.model.settings.optionLimit, this.page, known);
    }

    private fill(id: number, limit: number, start?: Page, known = new Map<string, Row>()): Promise<void> {
        return this.distinct(id, limit, start, known).then(result => {
            if (!result || id !== this.request || this.destroyed) return;
            this.more = result.more;
            this.page = result.rows.length < limit ? result.next : undefined;
            this.options = result.rows.slice(0, limit).map(row => ({ row, text: this.actions.text(row) }));
        }, () => {
            if (id !== this.request || this.destroyed) return;
            this.failed = true;
        }).finally(() => {
            if (id !== this.request || this.destroyed) return;
            this.refresh();
            if ((this.retried || start) && this.failed) this.say(this.caption() ?? "");
            else if (!this.list) this.say("");
            this.retried = false;
        });
    }

    private async distinct(id: number, limit: number, start: Page | undefined, rows: Map<string, Row>): Promise<{ rows: Row[]; more: boolean; next?: Page } | undefined> {
        let page = start;
        for (let pages = 0; rows.size < limit && pages < pageRun; pages++) {
            const result = await this.actions.search("", page, limit + 1);
            if (id !== this.request || this.destroyed) return undefined;
            for (const row of result.rows) if (!rows.has(row.id)) rows.set(row.id, row);
            page = result.next;
            if (!page) break;
        }
        return { rows: [...rows.values()], more: rows.size > limit || !!page, next: page };
    }

    private moreRecords(): void {
        if (this.page) this.extend();
        else void this.actions.advanced();
    }

    private retry(): void {
        this.retried = true;
        this.load();
    }

    private refresh(): void {
        this.render();
        const first = this.extended;
        this.extended = undefined;
        if (!this.list) return;
        if (first !== undefined) {
            if (this.active === "more" && !this.entries().some(entry => entry.more)) this.active = (this.options?.[first] ?? this.options?.[this.options.length - 1])?.row.id;
            return this.renderList();
        }
        if (!this.keyboard) this.active = undefined;
        const seek = this.options ? this.seek : "";
        if (seek) {
            this.seek = "";
            this.typed = seek;
            if (this.match()) return;
        }
        this.renderList(true);
    }

    private entries(): Entry[] {
        const m = this.model;
        const loaded = this.options ?? [];
        const pinned = m.items.filter(item => !loaded.some(option => sameRow(item, option.row)))
            .map(item => ({ row: { id: item.ref.id.toLowerCase(), name: item.ref.name ?? "", details: [], extra: [] }, text: item.text }));
        const entries: Entry[] = [...pinned, ...loaded].map(option => {
            const selected = m.items.some(item => sameRow(item, option.row));
            return { key: option.row.id, row: option.row, text: option.text, selected, disabled: this.multi && !selected && this.full };
        });
        if (this.more && (m.canAdvanced || (!m.readOnly && !!this.page))) entries.push({ key: "more", text: m.t("More"), selected: false, disabled: false, more: true });
        return entries;
    }

    private single(entries: Entry[]): Entry[] {
        return this.multi ? entries : [{ key: "none", text: this.model.t("Empty"), selected: !this.model.items.length, disabled: false }, ...entries];
    }

    private activeIndex(entries: Entry[]): number {
        const at = entries.findIndex(entry => entry.key === this.active);
        return at >= 0 ? at : Math.max(0, entries.findIndex(entry => entry.selected));
    }

    private caption(): string | undefined {
        const m = this.model, t = m.t;
        if (m.blocked) return m.blocked;
        if (this.failed) return t("LoadError");
        if (!this.options) return this.slow ? t("Loading") : undefined;
        if (!this.options.length && !m.items.length) return t("NoRecords");
        return undefined;
    }

    private captionNode(text: string, inList: boolean): HTMLElement {
        const id = inList ? undefined : `${this.id}-cap`;
        const node = h("div", { class: inList ? "flx-opt-msg" : "flx-caption", "aria-hidden": inList ? "true" : undefined }, h("span", { id }, text));
        if (this.failed && !this.model.blocked) {
            const retry = h("button", { type: "button", class: "flx-retry", tabindex: inList ? -1 : undefined, "aria-describedby": id }, this.model.t("Retry"));
            retry.addEventListener("click", () => this.retry());
            pressOnce(retry);
            node.append(" ", retry);
        }
        return node;
    }

    private say(text: string): void {
        this.status.textContent = "";
        window.clearTimeout(this.sayTimer);
        if (text) this.sayTimer = window.setTimeout(() => (this.status.textContent = text), 30);
    }

    private keepFocus(on: boolean): void {
        if (on === !!this.refocus) return;
        this.refocus?.abort();
        this.refocus = on ? new AbortController() : undefined;
        if (on) document.addEventListener("pointerdown", () => this.keepFocus(false), { capture: true, signal: this.refocus!.signal });
    }

    private render(): void {
        const before = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
        const keys = before && this.body?.contains(before) ? Array.from(this.body.querySelectorAll<HTMLElement>("[data-key]")) : [];
        const focusedAt = before ? keys.indexOf(before) : -1;
        const focusedKey = focusedAt >= 0 ? before!.dataset.key : undefined, inNote = !!before && !!this.note?.contains(before);
        const body = this.mode === "dropdown" ? this.dropdown() : this.mode === "radio" ? this.radios() : this.buttons();
        const seen = body !== this.body && (focusedAt >= 0 || inNote) && onScreen(before!);
        if (body !== this.body) {
            if (this.body) this.body.replaceWith(body);
            else this.root.prepend(body);
            this.body = body;
        }
        this.renderNote();
        attrs(this.mode === "dropdown" ? this.trigger!.button : body, { "aria-describedby": this.described });
        if (document.activeElement && document.activeElement !== document.body) return this.keepFocus(false);
        const found = Array.from(body.querySelectorAll<HTMLElement>("[data-key]")), lost = !!this.refocus || inNote || focusedAt >= 0;
        const added = focusedKey === "more" && this.extended !== undefined ? this.options?.[this.extended]?.row.id : undefined;
        const target = found.find(el => focusedKey !== undefined && el.dataset.key === focusedKey) ??
            found.find(el => added !== undefined && el.dataset.key === added) ??
            (focusedAt >= 0 ? found[Math.min(focusedAt, found.length - 1)] : undefined) ??
            (lost ? found[0] ?? this.note?.querySelector<HTMLElement>("button") ?? undefined : undefined);
        target?.focus({ preventScroll: !seen });
        this.keepFocus(!target && lost);
    }

    private renderNote(): void {
        const m = this.model, dropdown = this.mode === "dropdown", failed = this.failed && !m.blocked;
        const caption = dropdown ? m.blocked : this.caption();
        const shown = m.message && (dropdown || !failed || m.readOnly) ? undefined : caption;
        const key = JSON.stringify([m.message, shown]);
        if (key === this.noteKey && (!this.note || this.note.isConnected)) return;
        this.noteKey = key;
        const info = shown ? this.captionNode(shown, false) : undefined;
        this.described = [m.message && `${this.id}-note`, info && `${this.id}-cap`].filter(Boolean).join(" ") || undefined;
        if (m.message && this.alert?.isConnected && this.alert.textContent === m.message) {
            this.alert.nextElementSibling?.remove();
            if (info) this.alert.after(info);
            return;
        }
        this.note?.remove();
        this.alert = m.message ? h("div", { class: "flx-note", role: "alert", id: `${this.id}-note` }, m.message) : undefined;
        this.note = this.alert ? h("div", null, this.alert, info) : info;
        if (this.note) this.body!.after(this.note);
    }

    private dropdown(): HTMLElement {
        const m = this.model, t = m.t, ro = m.readOnly, open = !!this.list, empty = !m.items.length;
        const d = this.trigger ??= this.createTrigger();
        const text = empty ? t("Empty") : m.items.map(item => item.text).join(", ");
        d.wrap.className = "flx-dd" + (ro ? " flx-readonly" : "") + (open ? " flx-active" : "");
        attrs(d.button, {
            "aria-expanded": String(open), "aria-label": m.label, "aria-required": m.min ? "true" : undefined,
            "aria-readonly": ro ? "true" : undefined, "aria-controls": open ? `${this.id}-lb` : undefined, title: text,
        });
        if (!open) d.button.removeAttribute("aria-activedescendant");
        d.text.className = "flx-dd-text" + (empty ? " flx-ph" : "");
        d.text.textContent = text;
        d.chevron.hidden = ro || !empty;
        if ((ro || empty) && document.activeElement === d.clear) d.button.focus({ preventScroll: !onScreen(d.clear) });
        d.clear.hidden = ro || empty;
        d.clear.setAttribute("aria-label", t("Clear"));
        return d.wrap;
    }

    private createTrigger(): Trigger {
        const text = h("span", { class: "flx-dd-text" });
        const chevron = h("span", { class: "flx-dd-chev" }, fluentIcon(fluentPaths.chevron, "flx-fi"));
        const button = h("button", { type: "button", role: "combobox", class: "flx-dd-btn", "data-key": "button", "aria-haspopup": "listbox" }, text, chevron);
        const clear = h("button", { type: "button", class: "flx-dd-clear", "data-key": "clear" }, fluentIcon(fluentPaths.dismiss, "flx-fi"));
        button.addEventListener("click", () => {
            if (this.list) this.close();
            else this.openList();
        });
        button.addEventListener("keydown", event => {
            if (!this.model.readOnly) this.dropdownKey(event);
        });
        clear.addEventListener("click", () => {
            this.close();
            this.actions.clear();
            button.focus();
        });
        return { wrap: h("div", { class: "flx-dd" }, button, clear), button, text, chevron, clear };
    }

    private openList(): void {
        if (this.list || this.model.readOnly) return;
        if (this.keyboard) this.body!.scrollIntoView({ block: "nearest" });
        const m = this.model;
        const list = h("div", { class: "flx-lb", role: "listbox", id: `${this.id}-lb`, "aria-label": m.label });
        list.addEventListener("mousedown", event => event.preventDefault());
        this.root.append(list);
        showLayer(list);
        this.list = list;
        this.trigger?.wrap.setAttribute("data-tabster", ownTab);
        this.active = undefined;
        if (!this.options && (this.failed || this.loading !== this.request)) this.load();
        this.listeners = trackLayer(list, () => this.place(), () => this.close(),
            node => list.contains(node) || !!this.body?.contains(node), node => this.root.contains(node));
        follow(this.body!, () => this.place(), this.listeners.signal);
        watchVisible(this.body!, () => this.close(), this.listeners.signal);
        this.render();
        this.renderList(true);
    }

    private renderList(reveal = false): void {
        const list = this.list;
        if (!list) return;
        const entries = this.single(this.entries()), at = this.activeIndex(entries);
        const caption = this.caption() ?? (!entries.length && !this.options ? this.model.t("Loading") : undefined);
        attrs(list, { "aria-multiselectable": this.multi ? "true" : undefined });
        const children: HTMLElement[] = entries.map((entry, i) => {
            const option = h("div", {
                role: "option", id: `${this.id}-o${i}`, class: "flx-opt" + (i === at && this.keyboard ? " flx-act" : "") +
                    (entry.disabled ? " flx-off" : "") + (entry.more ? " flx-more" : ""),
                "aria-selected": entry.more ? undefined : String(entry.selected), "aria-disabled": entry.disabled ? "true" : undefined,
            }, entry.more ? undefined : this.multi
                ? h("span", { class: "flx-opt-box" + (entry.selected ? " flx-sel" : "") }, fluentIcon(fluentPaths.checkSmall, "flx-fi", 12))
                : h("span", { class: "flx-opt-check" + (entry.selected ? " flx-sel" : "") }, fluentIcon(fluentPaths.check, "flx-fi")), entry.text);
            option.addEventListener("click", () => {
                this.active = entry.key;
                this.choose(entry);
            });
            option.addEventListener("mousemove", () => {
                if (this.keyboard) {
                    this.keyboard = false;
                    list.querySelector(".flx-act")?.classList.remove("flx-act");
                }
            });
            return option;
        });
        if (caption) children.push(this.captionNode(caption, true));
        list.replaceChildren(...children);
        if (caption !== this.spoken) {
            this.spoken = caption;
            this.say(caption ?? "");
        }
        const button = this.trigger?.button;
        if (children[at]?.getAttribute("role") === "option") {
            button?.setAttribute("aria-activedescendant", children[at].id);
            if (this.keyboard || reveal) children[at].scrollIntoView({ block: "nearest" });
        } else button?.removeAttribute("aria-activedescendant");
        this.place();
    }

    private dropdownKey(event: KeyboardEvent): void {
        const key = event.key, printable = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
        if (event.repeat && (key === "Enter" || key === " ")) return event.preventDefault();
        if (!this.list) {
            if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
                event.preventDefault();
                this.keyboard = true;
                this.openList();
            } else if (printable) {
                this.keyboard = true;
                this.openList();
                this.typeAhead(key);
            }
            return;
        }
        const entries = this.single(this.entries()), at = this.activeIndex(entries), last = entries.length - 1;
        let next: number;
        if (key === "ArrowDown" && !event.altKey) next = Math.min(last, at + 1);
        else if (key === "ArrowUp" && !event.altKey) next = Math.max(0, at - 1);
        else if (key === "Home") next = 0;
        else if (key === "End") next = last;
        else if (key === "PageDown") next = Math.min(last, at + 10);
        else if (key === "PageUp") next = Math.max(0, at - 10);
        else if (key === "Enter" || key === " ") {
            event.preventDefault();
            if (entries[at]) this.choose(entries[at]);
            return;
        } else if (key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            this.close();
            return;
        } else if ((key === "ArrowUp" && event.altKey) || key === "Tab") {
            if (key !== "Tab") event.preventDefault();
            const entry = entries[at];
            if (!this.multi && entry && !entry.more && !entry.selected) this.choose(entry, key === "ArrowUp");
            else this.close();
            return;
        } else if (printable) {
            this.typeAhead(key);
            return;
        } else return;
        event.preventDefault();
        this.seek = "";
        this.keyboard = true;
        this.active = entries[next]?.key;
        this.highlight(next);
    }

    private highlight(at: number): void {
        const list = this.list, option = list?.children[at];
        if (!list || option?.getAttribute("role") !== "option") return this.renderList();
        list.querySelector(".flx-act")?.classList.remove("flx-act");
        option.classList.add("flx-act");
        this.trigger?.button.setAttribute("aria-activedescendant", option.id);
        option.scrollIntoView({ block: "nearest" });
    }

    private typeAhead(key: string): void {
        const now = Date.now();
        this.typed = now - this.typedAt > 500 ? key.toLowerCase() : this.typed + key.toLowerCase();
        this.typedAt = now;
        const matched = this.match();
        this.seek = matched || this.options ? "" : this.typed;
    }

    private match(): boolean {
        const entries = this.single(this.entries()), at = this.activeIndex(entries);
        const find = (text: string, start: number) => [...entries.slice(start), ...entries.slice(0, start)]
            .find(entry => !entry.more && entry.text.toLowerCase().startsWith(text));
        const found = find(this.typed, this.typed.length === 1 ? at + 1 : at) ?? (/^(.)\1+$/u.test(this.typed) ? find(this.typed[0], at + 1) : undefined);
        if (!found) return false;
        this.active = found.key;
        this.keyboard = true;
        this.renderList();
        return true;
    }

    private choose(entry: Entry, refocus = true): void {
        if (this.model.readOnly) return;
        if (entry.disabled) return this.say(selectedText(this.model));
        if (entry.more) {
            if (!this.page) this.close();
            return this.moreRecords();
        }
        if (this.multi) {
            const key = this.key, row = entry.row, alert = this.alert;
            if (row) this.actions.toggle(row);
            if (row && this.alert && this.alert !== alert && this.model.items.some(item => sameRow(item, row)) === entry.selected) {
                this.close();
                this.trigger?.button.focus();
            } else if (this.list && this.key === key) this.renderList();
            return;
        }
        this.close();
        this.commit(entry);
        if (refocus) this.trigger?.button.focus();
    }

    private commit(entry: Entry): void {
        if (this.model.readOnly) return;
        if (!entry.row) {
            if (this.model.items.length) this.actions.clear();
        } else if (!this.model.items.some(item => sameRow(item, entry.row!))) this.actions.pick(entry.row);
    }

    private close(): void {
        if (!this.list) return;
        this.listeners?.abort();
        this.listeners = undefined;
        hideLayer(this.list);
        this.list.remove();
        this.list = undefined;
        this.trigger?.wrap.removeAttribute("data-tabster");
        this.keyboard = false;
        this.active = undefined;
        this.seek = "";
        this.spoken = undefined;
        this.say("");
        if (this.body && !this.destroyed && this.model) this.render();
    }

    private place(): void {
        const list = this.list, body = this.body;
        if (!list || !body) return;
        const field = body.getBoundingClientRect(), style = list.style;
        const viewport = window.visualViewport, top = viewport?.offsetTop ?? 0, bottom = viewport ? top + viewport.height : window.innerHeight;
        const below = bottom - field.bottom - 2, above = field.top - top - 2;
        const down = below >= Math.min(list.scrollHeight, 300) || below >= above;
        const width = Math.max(field.width, 160), start = this.model.rtl ? field.right - width : field.left;
        style.left = `${Math.max(0, Math.min(start, document.documentElement.clientWidth - width))}px`;
        style.width = `${field.width}px`;
        style.top = down ? `${field.bottom + 2}px` : "";
        style.bottom = down ? "" : `${document.documentElement.clientHeight - field.top + 2}px`;
        style.maxHeight = `${Math.max(0, down ? below : above)}px`;
    }

    private group(cls: string): HTMLDivElement {
        const m = this.model, multi = this.multi, ro = m.readOnly, layout = m.settings.layout;
        const horizontal = layout === "horizontal" || (layout === "default" && this.mode === "buttons");
        const group = h("div", {
            role: multi ? "group" : "radiogroup", class: cls + (horizontal ? " flx-horizontal" : "") + (ro ? " flx-readonly" : ""),
            "aria-label": multi && m.min ? m.t("Required", m.label) : m.label, "aria-required": !multi && m.min ? "true" : undefined,
            "aria-readonly": !multi && ro ? "true" : undefined,
        });
        pressOnce(group);
        return group;
    }

    private radios(): HTMLElement {
        const m = this.model, ro = m.readOnly, multi = this.multi;
        const entries = this.entries();
        const more = entries.findIndex(entry => entry.more);
        if (!multi && this.options) {
            entries.splice(more < 0 ? entries.length : more, 0, { key: "none", text: m.t("None"), selected: !m.items.length, disabled: false });
        }
        const group = this.group("flx-group");
        entries.forEach((entry, i) => {
            const id = `${this.id}-r${i}`;
            if (entry.more) {
                const link = h("button", { type: "button", class: "flx-link", "data-key": entry.key }, entry.text);
                link.addEventListener("click", () => this.moreRecords());
                group.append(link);
                return;
            }
            const input = h("input", {
                type: multi ? "checkbox" : "radio", class: "flx-input-hidden", id, name: this.id, "data-key": entry.key,
                checked: entry.selected, "aria-disabled": entry.disabled ? "true" : undefined, "aria-readonly": multi && ro ? "true" : undefined,
            });
            const indicator = multi
                ? h("div", { class: "flx-check-ind", "aria-hidden": "true" }, fluentIcon(fluentPaths.checkSmall, "flx-fi", 12))
                : h("div", { class: "flx-radio-ind", "aria-hidden": "true" });
            group.append(h("span", { class: (multi ? "flx-check" : "flx-radio") + (entry.selected ? " flx-sel" : "") + (entry.disabled ? " flx-off" : "") },
                input, indicator, h("label", { class: "flx-label", for: id }, entry.text)));
            input.addEventListener("click", event => {
                if (ro || entry.disabled) event.preventDefault();
                if (entry.disabled && !ro) this.say(selectedText(this.model));
            });
            input.addEventListener("keydown", event => {
                if (ro && event.key.startsWith("Arrow")) event.preventDefault();
            });
            input.addEventListener("change", () => {
                const key = this.key;
                if (!multi) this.commit(entry);
                else if (entry.row) this.actions.toggle(entry.row);
                if (this.key === key) this.render();
            });
        });
        return group;
    }

    private buttons(): HTMLElement {
        const m = this.model, ro = m.readOnly, multi = this.multi;
        const entries = this.entries(), group = this.group("flx-buttons");
        const focusable = Math.max(0, entries.findIndex(entry => entry.selected));
        const buttons = entries.map((entry, i) => {
            const button = h("button", {
                type: "button", class: entry.more ? "flx-link" : "flx-tb" + (entry.selected ? " flx-sel" : ""), "data-key": entry.key,
                role: multi || entry.more ? undefined : "radio", "aria-checked": multi || entry.more ? undefined : String(entry.selected),
                "aria-pressed": multi && !entry.more ? String(entry.selected) : undefined,
                "aria-disabled": entry.disabled || (ro && !entry.more) ? "true" : undefined,
                "aria-keyshortcuts": !multi && !ro && entry.selected ? "Delete" : undefined,
                tabindex: multi || entry.more || i === focusable ? 0 : -1,
            }, entry.text);
            button.addEventListener("click", event => {
                if (entry.more) return this.moreRecords();
                if (ro || !entry.row) return;
                if (entry.disabled) return this.say(selectedText(this.model));
                if (multi) this.actions.toggle(entry.row);
                else if (!entry.selected) this.actions.pick(entry.row);
                else if (event.detail === 1) this.actions.clear();
            });
            if (!multi && !entry.more) button.addEventListener("keydown", event => this.radioKey(event, buttons, i));
            return button;
        });
        group.append(...buttons);
        return group;
    }

    private radioKey(event: KeyboardEvent, buttons: HTMLButtonElement[], i: number): void {
        const radios = buttons.filter(button => button.getAttribute("role") === "radio");
        const at = radios.indexOf(buttons[i]);
        const back = this.model.rtl ? "ArrowRight" : "ArrowLeft";
        const forward = this.model.rtl ? "ArrowLeft" : "ArrowRight";
        let next = at;
        if (event.key === "ArrowDown" || event.key === forward) next = (at + 1) % radios.length;
        else if (event.key === "ArrowUp" || event.key === back) next = (at - 1 + radios.length) % radios.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = radios.length - 1;
        else if ((event.key === "Delete" || event.key === "Backspace") && !this.model.readOnly && this.model.items.length) {
            event.preventDefault();
            this.actions.clear();
            return;
        } else return;
        event.preventDefault();
        radios.forEach((radio, j) => (radio.tabIndex = j === next ? 0 : -1));
        radios[next].focus();
        if (!this.model.readOnly && radios[next].getAttribute("aria-checked") !== "true") radios[next].click();
    }
}
