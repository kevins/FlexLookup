import { IInputs } from "./generated/ManifestTypes";
import { clip, guid, logicalName, Match, tokensIn, valueSlots } from "./data";
import { Detail, Key } from "./strings";

export type Slot = Extract<keyof IInputs, `lookup${number}`>;
const slots = Array.from({ length: 20 }, (_, i) => `lookup${i + 1}` as Slot);
export type Mode = "lookup" | "dropdown" | "radio" | "buttons";

export interface Issue {
    setting: string;
    why: Detail;
}

export interface Settings {
    key: string;
    slots: Slot[];
    table: string;
    viewId?: string;
    fetchXml?: string;
    mode: Mode;
    chipColumns: string[];
    brackets: boolean;
    separator: string;
    rowColumns: string[];
    collapse: boolean;
    checkboxes: boolean;
    searchRow: "always" | "hover" | "click";
    cornerSearch: boolean;
    listHeader: string;
    placeholder: string;
    openOnClick: boolean;
    recent: boolean;
    minChars?: number;
    delay?: number;
    searchColumns: string[];
    match: Match;
    filterColumn?: string;
    clearOnFilter: boolean;
    emptyFilterShowsNone: boolean;
    newButton: "default" | "dialog" | "quick" | "window" | "hide" | "nostrip";
    advanced: "show" | "hide" | "filtered";
    chipClick: "same" | "new" | "dialog" | "off";
    showIcon: boolean;
    layout: "default" | "vertical" | "horizontal";
    optionLimit: number;
    stopAtHidden: boolean;
    tokens: string[];
    problem?: Key;
    issue?: Issue;
}

type Parameters = ComponentFramework.Context<IInputs>["parameters"];

function pick<T extends string>(raw: unknown, options: readonly T[]): T {
    const index = Number(raw ?? 0);
    return options[Number.isInteger(index) ? index : 0] ?? options[0];
}

function parseList(raw: string | null | undefined): string[] {
    return [...new Set((raw ?? "").split(/[,;]/).map(column => column.trim().toLowerCase()).filter(Boolean))];
}

function columns(raw: string | null | undefined, limit: number): string[] | undefined {
    const list = parseList(raw);
    return list.length <= limit && list.every(column => logicalName.test(column)) ? list : undefined;
}

function listIssue(raw: string | null | undefined, limit: number): Detail {
    const list = parseList(raw);
    const bad = list.find(column => !logicalName.test(column));
    return bad !== undefined ? t => t("BadName", clip(bad)) : t => t("TooMany", list.length, limit);
}

function separatorOf(raw: string | null | undefined, brackets: boolean): string {
    const text = (raw ?? "").trim();
    if (!text) return brackets ? ", " : " - ";
    return /^[,;]$/.test(text) ? `${text} ` : ` ${text} `;
}

function whole(raw: number | null | undefined, min: number, max: number): number | undefined {
    return typeof raw === "number" && Number.isFinite(raw) ? Math.min(max, Math.max(min, Math.round(raw))) : undefined;
}

export function readSettings(p: Parameters, formViewId?: string): Settings {
    const names = slots.map(slot => p[slot]?.attributes?.LogicalName?.toLowerCase());
    const count = names.reduce((last, name, index) => name ? index + 1 : last, 1);
    const bound = slots.slice(0, count);
    const table = p.lookup1?.getTargetEntityType?.()?.toLowerCase() ?? "";
    const brackets = pick(p.chipFormat?.raw, ["0", "1"]) === "1";
    const chipColumns = columns(p.chipColumns?.raw, 5);
    const rowColumns = columns(p.rowColumns?.raw, 5);
    const searchColumns = columns(p.searchColumns?.raw, 10);
    const filterColumn = (p.filterColumn?.raw ?? "").trim().toLowerCase() || undefined;
    const filterBound = !!p.filterField?.attributes?.LogicalName;
    const viewSetting = (p.viewId?.raw ?? "").trim();
    const viewId = viewSetting ? guid(viewSetting) : guid(formViewId);
    const fetchXml = (p.fetchXml?.raw ?? "").trim() || undefined;
    const settings: Settings = {
        key: "",
        slots: bound,
        table,
        viewId,
        fetchXml,
        mode: pick(p.displayMode?.raw, ["lookup", "dropdown", "radio", "buttons"] as const),
        chipColumns: chipColumns ?? [],
        brackets,
        separator: separatorOf(p.separator?.raw, brackets),
        rowColumns: rowColumns ?? [],
        collapse: pick(p.moreChips?.raw, ["on", "off"] as const) === "on",
        checkboxes: pick(p.checkboxes?.raw, ["off", "on"] as const) === "on",
        searchRow: pick(p.searchRow?.raw, ["always", "hover", "click"] as const),
        cornerSearch: pick(p.searchIcon?.raw, ["row", "corner"] as const) === "corner",
        listHeader: (p.listHeader?.raw ?? "").trim(),
        placeholder: (p.placeholder?.raw ?? "").trim(),
        openOnClick: pick(p.openOnClick?.raw, ["off", "on"] as const) === "on",
        recent: pick(p.recentRecords?.raw, ["show", "hide"] as const) === "show",
        minChars: [undefined, 1, 2, 3][Number(p.searchFrom?.raw ?? 0)],
        delay: whole(p.searchDelay?.raw, 250, 3000),
        searchColumns: searchColumns ?? [],
        match: pick(p.match?.raw, ["begins", "words", "contains"] as const),
        filterColumn: filterBound ? filterColumn : undefined,
        clearOnFilter: pick(p.filterChange?.raw, ["keep", "clear"] as const) === "clear",
        emptyFilterShowsNone: pick(p.filterEmpty?.raw, ["all", "none"] as const) === "none",
        newButton: pick(p.newButton?.raw, ["default", "dialog", "quick", "window", "hide", "nostrip"] as const),
        advanced: pick(p.advancedLookup?.raw, ["show", "hide", "filtered"] as const),
        chipClick: pick(p.chipClick?.raw, ["same", "new", "dialog", "off"] as const),
        showIcon: pick(p.showIcon?.raw, ["show", "hide"] as const) === "show",
        layout: pick(p.layout?.raw, ["default", "vertical", "horizontal"] as const),
        optionLimit: whole(p.optionLimit?.raw, 1, 200) ?? 100,
        stopAtHidden: pick(p.hiddenColumns?.raw, ["fill", "stop"] as const) === "stop",
        tokens: fetchXml ? tokensIn(fetchXml) : [],
    };
    const targets = bound.map(slot => p[slot]?.getTargetEntityType?.()?.toLowerCase());
    const listed = names.slice(0, count);
    const gap = listed.findIndex(name => !name);
    const same = listed.findIndex((name, i) => listed.indexOf(name) !== i);
    const multi = bound.findIndex(slot => ((p[slot]?.attributes as { Targets?: unknown[] } | undefined)?.Targets?.length ?? 1) !== 1);
    const other = targets.findIndex(target => target !== table);
    const unknown = settings.tokens.find(token => !valueSlots.has(token) && token !== "currentuser" && token !== "recordid");
    const unbound = settings.tokens.find(token => valueSlots.has(token) && !p[valueSlots.get(token)!]?.attributes?.LogicalName);
    const fail = (problem: Key, setting: string, why: Detail) => {
        settings.problem = problem;
        settings.issue = { setting, why };
    };
    if (gap >= 0) fail("BadBinding", slots[gap], t => gap < count - 1 ? t("Gap", count) : t("NotBound"));
    else if (same >= 0) fail("BadBinding", slots[same], t => t("SameColumn", listed[same] ?? "", listed.indexOf(listed[same]) + 1));
    else if (multi >= 0) fail("BadBinding", slots[multi], t => t("ManyTables", listed[multi] ?? ""));
    else if (!logicalName.test(table)) fail("BadBinding", "lookup1", t => t("NoTable"));
    else if (other >= 0) fail("BadBinding", slots[other], t => t("OtherTable", listed[other] ?? "", targets[other] ?? "", table));
    else if (!chipColumns) fail("BadSettings", "chipColumns", listIssue(p.chipColumns?.raw, 5));
    else if (!rowColumns) fail("BadSettings", "rowColumns", listIssue(p.rowColumns?.raw, 5));
    else if (viewSetting && fetchXml) fail("BadSettings", "fetchXml", t => t("ViewAndFetch"));
    else if (viewSetting && !viewId) fail("BadSettings", "viewId", t => t("NotGuid", clip(viewSetting)));
    else if (unknown) fail("BadSettings", "fetchXml", t => t("UnknownToken", `{${unknown}}`));
    else if (unbound) fail("BadSettings", valueSlots.get(unbound)!, t => t("UnboundToken", `{${unbound}}`, unbound.slice(5)));
    else if (!searchColumns) fail("BadSettings", "searchColumns", listIssue(p.searchColumns?.raw, 10));
    else if (filterColumn && !logicalName.test(filterColumn)) fail("BadSettings", "filterColumn", t => t("BadName", clip(filterColumn)));
    else if (!!filterColumn !== filterBound) fail("BadSettings", filterColumn ? "filterField" : "filterColumn", t => t("FilterPair"));
    settings.key = JSON.stringify([settings, names.slice(0, count)]);
    return settings;
}
