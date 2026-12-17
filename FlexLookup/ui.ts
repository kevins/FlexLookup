const glyphs = {
    search: ["\u{E721}", "M1296 2h90l96 11l100 28l84 37l72 42l72 57l81 85l36 48l28 44l40 80l29 84l19 100l5 92l-5 80l-20 100l-32 92l-48 92l-36 52l-65 75l-60 54l-44 33l-72 42l-64 29l-72 25l-76 16l-72 7h-64l-84 -8l-76 -16l-100 -36l-56 -28l-52 -32l-56 -41l-786 784l-18 12l-16 6l-24 -1l-24 -12l-16 -17l-9 -24v-24l12 -24l789 -792l-41 -56l-28 -44l-29 -56l-23 -56l-28 -104l-10 -76l-2 -104l16 -108l20 -72l16 -44l47 -92l41 -60l67 -76l58 -53l88 -60l72 -36l92 -33l72 -15zM1305 130l41 -2l68 4l52 8l44 12l56 21l56 27l84 57l46 41l39 44l57 84l28 56l19 52l12 48l9 52l4 72l-4 60l-9 60l-12 48l-20 52l-25 52l-31 52l-27 36l-42 46l-44 39l-84 57l-56 28l-52 19l-48 13l-52 8l-68 4l-72 -4l-52 -8l-48 -13l-52 -19l-56 -28l-84 -57l-44 -39l-42 -46l-27 -36l-31 -52l-26 -52l-19 -52l-12 -48l-9 -52l-4 -72l4 -60l9 -60l12 -48l19 -52l28 -56l57 -84l41 -46l44 -39l84 -57l56 -27l56 -21l44 -12z"],
    add: ["\u{E710}", "M960 2h128l2 958l958 2l-2 126l-958 2l-2 958l-126 -2l-2 -958l-958 -2l2 -126l958 -2z"],
    cancel: ["\u{E711}", "M330 246h6l686 685h4l688 -687l88 86v6l-685 686v4l687 688l-86 88h-6l-686 -685h-4l-688 687l-88 -86v-6l685 -686l-1 -5l-686 -687z"],
    down: ["\u{E70D}", "M106 470h6l910 910l6 -2l910 -910l90 90l-1002 1002h-4l-1002 -1002z"],
    up: ["\u{E70E}", "M1019 426l7 -3l1018 1019l-86 88h-6l-926 -925h-4l-928 927l-88 -86l-2 -4l14 -14z"],
    entity: ["\u{EFF7}", "M1 -2h2044l-1 2048h-2042zM129 126h1788l-1 1792h-1786zM513 386l381 -2l2 162l10 48l23 36l25 22l36 15l32 5l36 -4l36 -16l25 -22l23 -36l6 -16l4 -32l2 -162l380 2v380l52 7l52 16l44 23l36 30l29 36l24 44l16 60l3 44l-3 40l-16 60l-24 44l-29 36l-36 30l-52 27l-40 12l-56 7v380l-380 2l-2 -170l-10 -40l-14 -24l-34 -33l-24 -12l-44 -9l-48 9l-24 12l-21 17l-25 36l-7 20l-5 28l-2 166l-381 -2v-380l-51 -7l-52 -16l-48 -27l-30 -26l-27 -32l-28 -48l-16 -52l-5 -52l5 -48l16 -52l28 -48l29 -33l40 -32l36 -20l52 -16l51 -7zM641 514l125 -2l3 62l12 52l20 44l28 40l45 41l48 28l52 17l48 4l52 -4l52 -17l48 -28l45 -41l28 -40l20 -44l12 -52l3 -62l124 2v380l136 2l48 10l32 22l21 26l12 28l7 40l-2 28l-16 44l-18 23l-28 21l-40 13l-152 3v380l-124 2l-3 -58l-11 -52l-21 -48l-28 -40l-45 -41l-48 -28l-52 -17l-48 -4l-52 4l-52 17l-48 27l-45 42l-28 40l-21 48l-11 52l-3 58l-125 -2v-380l-151 -4l-48 -18l-20 -16l-18 -22l-15 -36l-5 -36l5 -32l16 -36l17 -21l36 -25l24 -8l28 -4l131 -2z"],
    contact: ["\u{E8D4}", "M128 130l1790 -2l2 1790l-382 2l-11 -102l-12 -48l-20 -56l-44 -84l-27 -36l-36 -40l-38 -34l-44 -31l-84 -44l-48 -16l-48 -12l-52 -7l-52 -2l-100 10l-60 15l-40 15l-88 48l-72 60l-62 74l-26 44l-21 44l-19 52l-12 48l-12 102h-380zM256 258l1534 -2l2 1534h-140l-20 -76l-29 -72l-32 -60l-44 -64l-51 -56l-66 -57l-60 -40l-59 -31l74 -56l66 -72l20 -28l33 -56l23 -56l13 -40l12 -60l3 -36l-3 -100l-9 -48l-12 -44l-36 -84l-52 -80l-36 -40l-41 -37l-52 -36l-68 -36l-56 -20l-48 -12l-100 -9l-96 9l-60 15l-44 17l-68 36l-52 36l-41 37l-36 40l-53 80l-35 84l-12 44l-9 48l-3 100l4 40l11 56l13 40l23 56l49 80l65 73l40 32l41 27l-65 35l-64 44l-56 50l-54 59l-39 56l-37 68l-27 68l-21 76l-138 2zM986 514h72l76 14l76 33l52 35l49 46l28 36l20 32l32 72l15 76v76l-15 76l-32 72l-32 48l-49 53l-36 28l-32 20l-72 32l-76 16h-76l-76 -16l-72 -32l-55 -37l-49 -48l-45 -64l-32 -72l-15 -76v-76l15 -76l32 -72l32 -48l45 -49l40 -32l32 -20l76 -33z"],
    account: ["\u{EED6}", "M384 2h1408v1276l128 4l-2 766l-1790 -2v-1404l128 -4v-380l128 -4zM512 130l1150 -2l2 1150h-128l-2 -1022h-1020zM384 386l1022 -2l2 894l-38 1l-640 -639h-344zM256 770l422 -1l640 639h472l2 510l-1534 2z"],
    team: ["\u{E902}", "M352 258l58 -1l24 4l48 15l32 17l28 19l25 22l29 36l24 44l11 32l8 44v44l-8 44l-16 44l-15 28l-28 36l2 5l36 22l32 27l37 38l23 31h4l27 -35l37 -37l36 -29l40 -24l80 -32l40 -7l56 -5l60 5l40 7l80 32l40 24l36 29l37 37l27 35h4l23 -31l37 -38l32 -27l36 -22l2 -5l-28 -36l-24 -48l-11 -40l-5 -60l5 -40l17 -52l22 -40l34 -41l48 -36l52 -25l52 -11h52l52 12l52 24l48 36l25 29l23 36l18 40l11 52v48l-8 44l-16 44l-15 28l-28 36l2 5l56 38l24 23l34 38l27 40l24 48l16 48l9 40l4 56l-126 2l-7 -50l-7 -28l-32 -64l-34 -41l-36 -29l-28 -16l-48 -19l-44 -8h-48l-24 3l-40 13l-40 20l-30 21l-38 38l-21 30l-20 40l-12 40l-14 132l-24 72l-27 52l-29 40l-65 64l64 39l50 41l47 48l48 68l28 52l28 80l12 60l4 36l-1 34l-126 -2l-4 -56l-9 -40l-16 -48l-20 -40l-20 -32l-32 -40l-65 -57l-64 -36l-44 -17l-52 -11l-56 -5l-80 8l-68 22l-72 39l-52 43l-45 54l-40 72l-20 64l-11 82l-126 -2l5 -72l15 -68l25 -68l32 -60l44 -60l57 -57l52 -41l52 -30l-65 -64l-29 -40l-27 -52l-24 -72l-8 -52l-2 -56l-8 -40l-13 -36l-22 -40l-29 -36l-25 -22l-28 -19l-32 -17l-48 -15l-24 -4h-52l-24 3l-48 16l-32 17l-48 36l-25 29l-23 36l-18 40l-7 28l-7 50l-126 -2l4 -56l9 -40l16 -48l24 -48l27 -40l36 -40l22 -21l56 -38l2 -5l-20 -24l-19 -32l-13 -28l-11 -40l-4 -28v-48l8 -40l13 -36l31 -52l25 -29l24 -20l56 -33l32 -11zM367 386l19 -2l28 4l20 6l20 11l20 17l17 20l13 24l6 24l2 24l-4 32l-17 36l-15 20l-22 18l-24 12l-24 7l-48 -1l-44 -18l-22 -18l-15 -20l-13 -24l-6 -28l-1 -40l9 -28l14 -24l34 -33l24 -12zM1647 386l19 -2l28 4l20 6l20 11l20 17l17 20l13 24l6 24l2 24l-4 32l-17 36l-15 20l-22 18l-24 12l-24 7l-48 -1l-44 -18l-22 -18l-15 -20l-13 -24l-6 -28l-1 -40l9 -28l14 -24l34 -33l24 -12zM992 770l54 -1l28 4l48 15l56 33l44 43l26 38l20 44l11 52v52l-11 52l-21 48l-28 40l-29 28l-48 33l-40 17l-52 11h-52l-56 -12l-44 -20l-40 -28l-29 -29l-32 -48l-17 -40l-11 -52v-48l8 -44l21 -52l23 -36l25 -29l48 -36l52 -24z"],
    check: ["\u{E73E}", "M1744 468h6l86 86v6l-1066 1066h-4l-462 -464l-92 -90v-6l86 -86h6l462 464h4z"],
} satisfies Record<string, [string, string]>;

type Glyph = keyof typeof glyphs;
type Child = Node | string | false | null | undefined;
type Props = Record<string, string | number | boolean | undefined>;

const svgNs = "http://www.w3.org/2000/svg";
const tableGlyphs: Record<string, Glyph> = { account: "account", contact: "contact", team: "team" };
const brokenIcons = new Set<string>();
const idScope = Math.random().toString(36).slice(2, 8);
let symbolFont: boolean | undefined;

export const ownTab = '{"focusable":{"ignoreKeydown":{"Tab":true}}}';
let made = 0;

export function uniqueId(kind: string): string {
    return `flx-${idScope}-${kind}${++made}`;
}

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props?: Props | null, ...children: Child[]): HTMLElementTagNameMap[K] {
    const el = document.createElement(tag);
    for (const [key, value] of Object.entries(props ?? {})) {
        if (value === undefined || value === false) continue;
        if (key === "class") el.className = String(value);
        else el.setAttribute(key, value === true ? "" : String(value));
    }
    for (const child of children) if (child || child === "") el.append(child);
    return el;
}

export function hasSymbolFont(): boolean {
    if (symbolFont !== undefined || !document.fonts) return !!symbolFont;
    let found = false;
    document.fonts.forEach(face => {
        if (face.status === "loaded" && face.family.replace(/["']/g, "") === "Dyn CRM Symbol") found = true;
    });
    symbolFont = found;
    if (!found) document.fonts.addEventListener("loadingdone", () => (symbolFont = undefined), { once: true });
    return found;
}

export function attrs(el: Element, values: Record<string, string | undefined>): void {
    for (const [name, value] of Object.entries(values)) {
        if (value === undefined) el.removeAttribute(name);
        else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
    }
}

export function icon(name: Glyph, cls?: string): HTMLElement {
    const el = h("i", { class: cls ? `flx-g ${cls}` : "flx-g", "aria-hidden": "true" });
    const [char, path] = glyphs[name];
    if (hasSymbolFont()) {
        el.classList.add("flx-font");
        el.textContent = char;
        return el;
    }
    const svg = document.createElementNS(svgNs, "svg");
    svg.setAttribute("viewBox", "0 0 2048 2048");
    const shape = document.createElementNS(svgNs, "path");
    shape.setAttribute("d", path);
    shape.setAttribute("fill-rule", "evenodd");
    svg.append(shape);
    el.append(svg);
    return el;
}

export function fluentIcon(path: string, cls: string, size = 20): SVGSVGElement {
    const svg = document.createElementNS(svgNs, "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("class", cls);
    svg.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS(svgNs, "path");
    shape.setAttribute("d", path);
    svg.append(shape);
    return svg;
}

export const fluentPaths = {
    chevron: "M15.85 7.65c.2.2.2.5 0 .7l-5.46 5.49a.55.55 0 0 1-.78 0L4.15 8.35a.5.5 0 1 1 .7-.7L10 12.8l5.15-5.16c.2-.2.5-.2.7 0Z",
    dismiss: "m4.09 4.22.06-.07a.5.5 0 0 1 .63-.06l.07.06L10 9.29l5.15-5.14a.5.5 0 0 1 .63-.06l.07.06c.18.17.2.44.06.63l-.06.07L10.71 10l5.14 5.15c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L10 10.71l-5.15 5.14a.5.5 0 0 1-.63.06l-.07-.06a.5.5 0 0 1-.06-.63l.06-.07L9.29 10 4.15 4.85a.5.5 0 0 1-.06-.63l.06-.07-.06.07Z",
    check: "M7.03 13.9 3.56 10a.75.75 0 0 0-1.12 1l4 4.5c.29.32.79.34 1.09.03l10.5-10.5a.75.75 0 0 0-1.06-1.06l-9.94 9.94Z",
    checkSmall: "M9.76 3.2c.3.29.32.76.04 1.06l-4.25 4.5a.75.75 0 0 1-1.08.02L2.22 6.53a.75.75 0 0 1 1.06-1.06l1.7 1.7L8.7 3.24a.75.75 0 0 1 1.06-.04Z",
};

export function tableIcon(table: string, vector: string | undefined): HTMLElement {
    const glyph = () => icon(tableGlyphs[table] ?? "entity");
    if (!vector || !/^[\w.-]+(\/[\w.-]+)*$/.test(vector) || vector.includes("..") || brokenIcons.has(vector)) return glyph();
    const el = h("i", { class: "flx-g flx-img", "aria-hidden": "true" });
    const img = h("img", { src: `/WebResources/${vector}`, alt: "" });
    img.addEventListener("error", () => {
        brokenIcons.add(vector);
        const fallback = glyph();
        el.className = fallback.className;
        el.replaceChildren(...Array.from(fallback.childNodes));
    }, { once: true });
    el.append(img);
    return el;
}

const themeTokens: [string, string][] = [
    ["--flx-bg", "colorNeutralBackground3"],
    ["--flx-surface", "colorNeutralBackground1"],
    ["--flx-surface-hover", "colorNeutralBackground1Hover"],
    ["--flx-surface-pressed", "colorNeutralBackground1Pressed"],
    ["--flx-surface-selected", "colorNeutralBackground1Selected"],
    ["--flx-head", "colorNeutralBackground2"],
    ["--flx-fg", "colorNeutralForeground1"],
    ["--flx-fg2", "colorNeutralForeground2"],
    ["--flx-fg3", "colorNeutralForeground3"],
    ["--flx-fg4", "colorNeutralForeground4"],
    ["--flx-disabled", "colorNeutralForegroundDisabled"],
    ["--flx-stroke", "colorNeutralStroke1"],
    ["--flx-stroke-disabled", "colorNeutralStrokeDisabled"],
    ["--flx-stroke-accessible", "colorNeutralStrokeAccessible"],
    ["--flx-stroke-accessible-hover", "colorNeutralStrokeAccessibleHover"],
    ["--flx-brand", "colorBrandForeground1"],
    ["--flx-brand-pressed", "colorBrandForeground2"],
    ["--flx-brand-bg", "colorBrandBackground"],
    ["--flx-brand-bg-hover", "colorBrandBackgroundHover"],
    ["--flx-brand-bg-pressed", "colorBrandBackgroundPressed"],
    ["--flx-on-brand", "colorNeutralForegroundOnBrand"],
    ["--flx-link", "colorBrandForegroundLink"],
    ["--flx-chip", "colorBrandBackground2"],
    ["--flx-chip-hover", "colorBrandBackground2Hover"],
    ["--flx-underline", "colorCompoundBrandStroke"],
    ["--flx-check", "colorCompoundBrandBackground"],
    ["--flx-check-hover", "colorCompoundBrandBackgroundHover"],
    ["--flx-inverted", "colorNeutralForegroundInverted"],
    ["--flx-focus", "colorStrokeFocus2"],
    ["--flx-error", "colorPaletteRedForeground1"],
    ["--flx-shadow-ambient", "colorNeutralShadowAmbient"],
    ["--flx-shadow-key", "colorNeutralShadowKey"],
    ["--flx-bg-disabled", "colorNeutralBackgroundDisabled"],
    ["--flx-stroke-hover", "colorNeutralStroke1Hover"],
    ["--flx-stroke-pressed", "colorNeutralStroke1Pressed"],
    ["--flx-link-hover", "colorBrandForegroundLinkHover"],
];

export function applyTheme(el: HTMLElement, theme: object | undefined): void {
    const values = theme as Record<string, unknown> | undefined;
    for (const [variable, token] of themeTokens) {
        const value = values?.[token];
        if (typeof value === "string" && value && !/[;{}]/.test(value)) el.style.setProperty(variable, value);
        else el.style.removeProperty(variable);
    }
}

export function showLayer(el: HTMLElement): void {
    if (typeof el.showPopover !== "function") return;
    el.popover = "manual";
    if (!el.matches(":popover-open")) el.showPopover();
}

export function hideLayer(el: HTMLElement): void {
    if (typeof el.hidePopover === "function" && el.matches(":popover-open")) el.hidePopover();
}

export function trackLayer(layer: HTMLElement, place: () => void, close: () => void, inside: (node: Node) => boolean, focusInside = inside): AbortController {
    const listeners = new AbortController(), signal = listeners.signal;
    for (const type of ["mousedown", "pointerdown"]) {
        document.addEventListener(type, event => {
            if (!inside(event.target as Node)) close();
        }, { capture: true, signal });
    }
    document.addEventListener("focusin", event => {
        if (!focusInside(event.target as Node)) close();
    }, { signal });
    window.addEventListener("scroll", event => {
        if (!(event.target instanceof Node && layer.contains(event.target))) place();
    }, { capture: true, signal });
    window.addEventListener("resize", place, { signal });
    window.addEventListener("blur", close, { signal });
    window.visualViewport?.addEventListener("resize", place, { signal });
    window.visualViewport?.addEventListener("scroll", place, { signal });
    return listeners;
}

export function follow(anchor: Element, place: () => void, signal: AbortSignal): void {
    let observer: IntersectionObserver | undefined;
    const watch = (level = 1) => {
        observer?.disconnect();
        const rect = anchor.getBoundingClientRect(), doc = anchor.ownerDocument, { clientWidth, clientHeight } = doc.documentElement;
        if (signal.aborted || !rect.width || !rect.height) return;
        const rootMargin = [rect.top, clientWidth - rect.right, clientHeight - rect.bottom, rect.left].map(edge => `${-Math.floor(edge)}px`).join(" ");
        let first = true;
        observer = new IntersectionObserver(entries => {
            const now = anchor.getBoundingClientRect(), ratio = entries[entries.length - 1].intersectionRatio;
            const moved = now.x !== rect.x || now.y !== rect.y || now.width !== rect.width || now.height !== rect.height;
            if (moved || !first || (ratio && ratio < level)) watch(moved || ratio === 1 ? 1 : ratio * 0.999);
            if (moved) place();
            first = false;
        }, { root: doc, rootMargin, threshold: level });
        observer.observe(anchor);
    };
    const sized = new ResizeObserver(() => {
        watch();
        place();
    });
    watch();
    sized.observe(anchor);
    window.addEventListener("resize", () => watch(), { signal });
    signal.addEventListener("abort", () => {
        observer?.disconnect();
        sized.disconnect();
    }, { once: true });
}

export function onScreen(el: Element): boolean {
    const { left, top, width, height } = el.getBoundingClientRect(), x = left + width / 2;
    return [top + 1, top + height / 2, top + height - 1].some(y => el.contains(el.ownerDocument.elementFromPoint(x, y)));
}

export function watchVisible(target: Element, hidden: () => void, signal: AbortSignal): void {
    const { left, top, width, height } = target.getBoundingClientRect();
    let seen = target.contains(target.ownerDocument.elementFromPoint(left + width / 2, top + height / 2));
    const watch = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.isIntersecting) seen = true;
            else if (seen || !entry.boundingClientRect.height) return hidden();
        }
    });
    watch.observe(target);
    signal.addEventListener("abort", () => watch.disconnect(), { once: true });
}
