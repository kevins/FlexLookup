import { Detail } from "./strings";

export type Reference = ComponentFramework.LookupValue;
type Api = ComponentFramework.WebApi;
type Utils = ComponentFramework.Utility;

export interface Row {
    id: string;
    name: string;
    details: string[];
    extra: string[];
}

export interface Table {
    name: string;
    idColumn: string;
    nameColumn: string;
    singular: string;
    plural: string;
    quickCreate: boolean;
    icon?: string;
    types: Map<string, number>;
    targets: Map<string, string[]>;
    secured: Set<string>;
}

interface SearchColumn {
    attribute: string;
    operator: string;
}

export type Match = "begins" | "words" | "contains";

export interface Source {
    table: Table;
    xml: string;
    search: SearchColumn[];
    details: string[];
    extra: string[];
    filter?: { column: string; value: string };
    where?: string;
    match?: Match;
}

export interface Page {
    number: number;
    cookie?: string;
}

export interface Result {
    rows: Row[];
    next?: Page;
}

export interface RecentSource {
    execute(request: object): PromiseLike<{ json(): PromiseLike<unknown> }>;
}

interface RecentItem {
    RecordType?: unknown;
    EntityTypeName?: unknown;
    ObjectId?: unknown;
    LastAccessedStr?: unknown;
}

const pageSize = 25;
export const logicalName = /^[a-z_][a-z0-9_]*$/;
export const typeaheadDefaults: Readonly<{ minChars: number; delay: number }> = { minChars: 2, delay: 250 };
const viewColumn = /^([A-Za-z_][A-Za-z0-9_]*\.)?[a-z_][a-z0-9_]*$/;
const simplePageLimit = 50000;
const maxPageSize = 5000;
const recentRequestSize = 20;
const extrasLife = 300000;
const stringType = 14;
const textTypes = [7, stringType];
const namedTypes = [1, 6, 9, 11, 12, 13];
const refineCodes = [0x8004e024, 0x80048573, 0x80048644, 0x80048575];
const notFound = 0x80040217;
const badQueryCodes = [0x80041102, 0x80041103, 0x80041108, 0x80041120];
const formatted = "@OData.Community.Display.V1.FormattedValue";

export class SettingsError extends Error {
    constructor(readonly setting: string, readonly why: Detail) {
        super(setting);
    }
}

export function clip(text: string): string {
    return text.length > 60 ? `${text.slice(0, 59)}…` : text;
}

const tables = new Map<string, Promise<Table>>();
const views = new Map<string, Promise<{ xml: string; layout: string[] }>>();
const defaultViews = new Map<string, Promise<string | undefined>>();
const quickFinds = new Map<string, Promise<SearchColumn[]>>();
const extras = new Map<string, { at: number; values: Promise<string[] | undefined> }>();
let typeahead: Promise<{ minChars: number; delay: number }> | undefined;

export function guid(value: unknown): string | undefined {
    if (typeof value !== "string") return undefined;
    const clean = value.trim().replace(/^\{(.*)\}$/, "$1").toLowerCase();
    return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(clean) && !/^[0-]+$/.test(clean) ? clean : undefined;
}

export function sameReference(left?: Reference, right?: Reference): boolean {
    if (!left || !right) return left === right;
    return guid(left.id) === guid(right.id) && left.entityType.toLowerCase() === right.entityType.toLowerCase();
}

function cached<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>): Promise<T> {
    let promise = cache.get(key);
    if (!promise) {
        promise = load();
        cache.set(key, promise);
        promise.catch(() => cache.delete(key));
    }
    return promise;
}

function parse(xml: string): Document {
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    if (doc.doctype || doc.querySelector("parsererror")) throw new Error("Invalid XML");
    return doc;
}

function attribute(metadata: ComponentFramework.PropertyHelper.EntityMetadata, name: string):
    { AttributeType?: unknown; Targets?: unknown; IsSecured?: unknown; attributeDescriptor?: { IsSecured?: unknown } } | undefined {
    const attributes = metadata.Attributes;
    return typeof attributes?.get === "function" ? attributes.get(name) : attributes?.[name];
}

export function loadTable(utils: Utils, name: string, columns: string[]): Promise<Table> {
    const wanted = [...new Set(columns)].sort();
    return cached(tables, `${name}|${wanted.join(",")}`, async () => {
        const metadata = await utils.getEntityMetadata(name, wanted);
        const idColumn: unknown = metadata.PrimaryIdAttribute;
        const nameColumn: unknown = metadata.PrimaryNameAttribute;
        if (typeof idColumn !== "string" || !logicalName.test(idColumn) || typeof nameColumn !== "string" || !logicalName.test(nameColumn)) {
            throw new SettingsError("lookup1", t => t("NoPrimary", name));
        }
        const types = new Map<string, number>(), targets = new Map<string, string[]>(), secured = new Set<string>();
        for (const column of wanted) {
            const found = attribute(metadata, column);
            if ((found?.IsSecured ?? found?.attributeDescriptor?.IsSecured) !== false) secured.add(column);
            if (typeof found?.AttributeType === "number") types.set(column, found.AttributeType);
            if (Array.isArray(found?.Targets)) targets.set(column, found.Targets.filter(isText).map(target => target.toLowerCase()));
        }
        const text = (value: unknown) => typeof value === "string" ? value : "";
        const icon = text(metadata.IconVectorName);
        return {
            name, idColumn, nameColumn, types, targets, secured,
            singular: text(metadata.DisplayName),
            plural: text(metadata.DisplayCollectionName) || text(metadata.EntityPluralName),
            quickCreate: metadata.IsQuickCreateEnabled === true,
            icon: icon || undefined,
        };
    });
}

function isText(value: unknown): value is string {
    return typeof value === "string" && !!value;
}

function errorCode(error: unknown): number {
    const code = (error as { errorCode?: unknown } | undefined)?.errorCode;
    return typeof code === "number" ? code >>> 0 : 0;
}

export function isSearchable(table: Table, column: string): boolean {
    return table.types.get(column) === stringType;
}

export function isKnown(table: Table, column: string): boolean {
    return table.types.has(column);
}

export function loadView(api: Api, table: string, id: string): Promise<{ xml: string; layout: string[] }> {
    return cached(views, `${table}|${id}`, async () => {
        const view = await api.retrieveRecord("savedquery", id, "?$select=fetchxml,layoutxml,returnedtypecode,statecode").catch((error: unknown) => {
            throw errorCode(error) === notFound ? new SettingsError("viewId", t => t("NoView", id)) : error;
        });
        const xml: unknown = view.fetchxml, layoutXml: unknown = view.layoutxml;
        if (view.returnedtypecode !== table) throw new SettingsError("viewId", t => t("ViewTable", String(view.returnedtypecode), table));
        if (view.statecode !== 0) throw new SettingsError("viewId", t => t("ViewInactive"));
        try {
            if (typeof xml !== "string") throw new Error("No query");
            entityOf(parse(xml), table);
            const layout = typeof layoutXml === "string"
                ? Array.from(parse(layoutXml).querySelectorAll("grid > row > cell[name]"), cell => cell.getAttribute("name") ?? "")
                : [];
            return { xml, layout: layout.filter(column => viewColumn.test(column)) };
        } catch {
            throw new SettingsError("viewId", t => t("ViewUnusable"));
        }
    });
}

export function fetchView(table: string, xml: string): { xml: string; layout: string[]; columns: string[] } {
    let doc: Document;
    try {
        doc = parse(xml);
    } catch {
        throw new SettingsError("fetchXml", t => t("NotXml"));
    }
    try {
        const entity = entityOf(doc, table);
        const own = (element: Element) => !element.closest("link-entity");
        const layout = Array.from(entity.querySelectorAll("attribute:not([alias])"), element => {
            const parent = element.parentElement, name = element.getAttribute("name") ?? "", alias = parent?.getAttribute("alias");
            return parent === entity ? name : alias ? `${alias}.${name}` : "";
        });
        const columns = [
            ...Array.from(entity.querySelectorAll("attribute")).filter(own).map(element => element.getAttribute("name")),
            ...Array.from(entity.querySelectorAll("order:not([entityname])")).filter(own).map(element => element.getAttribute("attribute")),
            ...Array.from(entity.querySelectorAll("condition:not([entityname])")).filter(own).map(element => element.getAttribute("attribute")),
        ];
        const bad = columns.find(column => !logicalName.test(column ?? ""));
        if (bad !== undefined) throw new SettingsError("fetchXml", t => t("BadName", clip(bad ?? "")));
        return { xml, layout: layout.filter(column => viewColumn.test(column)), columns: columns as string[] };
    } catch (error) {
        throw error instanceof SettingsError ? error : new SettingsError("fetchXml", t => t("OneEntity", table));
    }
}

export function defaultView(api: Api, table: string): Promise<string | undefined> {
    return cached(defaultViews, table, async () => {
        const found = await api.retrieveMultipleRecords("savedquery",
            `?$select=savedqueryid&$filter=returnedtypecode eq '${table}' and querytype eq 64 and isdefault eq true and statecode eq 0&$top=1`);
        return guid(found.entities[0]?.savedqueryid);
    });
}

export function quickFind(api: Api, utils: Utils, table: Table): Promise<SearchColumn[]> {
    return cached(quickFinds, table.name, async () => {
        const found = await api.retrieveMultipleRecords("savedquery",
            `?$select=fetchxml&$filter=returnedtypecode eq '${table.name}' and querytype eq 4&$orderby=isdefault desc&$top=1`);
        const xml: unknown = found.entities[0]?.fetchxml;
        const conditions = typeof xml === "string" ? findColumns(xml) : [];
        const typed = conditions.some(column => column.attribute !== table.nameColumn && !table.types.has(column.attribute))
            ? await loadTable(utils, table.name, conditions.map(column => column.attribute))
            : table;
        const columns = conditions.flatMap(column => {
            const type = typed.types.get(column.attribute);
            if (type === undefined || textTypes.includes(type)) return [column];
            return namedTypes.includes(type) ? [{ ...column, attribute: `${column.attribute}name` }] : [];
        });
        return columns.length ? columns : [{ attribute: table.nameColumn, operator: "like" }];
    });
}

function findColumns(xml: string): SearchColumn[] {
    try {
        const filter = parse(xml).querySelector('entity > filter[isquickfindfields="1"]');
        return Array.from(filter?.children ?? [])
            .filter(child => child.tagName === "condition" && child.getAttribute("value") === "{0}" &&
                logicalName.test(child.getAttribute("attribute") ?? "") && !child.hasAttribute("entityname"))
            .map(child => ({ attribute: child.getAttribute("attribute") ?? "", operator: child.getAttribute("operator") ?? "like" }));
    } catch {
        return [];
    }
}

export function typeaheadSettings(api: Api): Promise<{ minChars: number; delay: number }> {
    typeahead ??= api.retrieveMultipleRecords("organization", "?$select=lookupcharactercountbeforeresolve,lookupresolvedelayms")
        .then(found => {
            const org = found.entities[0] ?? {};
            const count: unknown = org.lookupcharactercountbeforeresolve;
            const delay: unknown = org.lookupresolvedelayms;
            return {
                minChars: typeof count === "number" && count >= 1 && count <= 10 ? count : typeaheadDefaults.minChars,
                delay: typeof delay === "number" && delay >= 250 && delay <= 5000 ? delay : typeaheadDefaults.delay,
            };
        }, () => {
            typeahead = undefined;
            return typeaheadDefaults;
        });
    return typeahead;
}

const wordEdges = /^[\s!-),+-/:-@[-`{-~«»‘’“”–—]+|(?<![\s!-),+-/:-@[-`{-~«»‘’“”–—])[\s!-),+-/:-@[-`{-~«»‘’“”–—]+$/g;
const wordContent = /[^\s!-/:-@[-`{-~«»‘’“”–—]/;

function searchWords(text: string): string[] {
    const words: string[] = [];
    for (const raw of text.split(/\s+/)) {
        const word = raw.replace(wordEdges, "");
        if (wordContent.test(word) && !words.some(seen => seen.toLowerCase() === word.toLowerCase())) words.push(word);
        if (words.length === 5) break;
    }
    return words;
}

const phrase = (term: string) => term.trim().replace(/\s+/g, " ");
const bare = (word: string) => word.replace(/\*/g, "").length;

export function searchLength(term: string, match: Match): number {
    if (match === "words") return Math.max(0, ...searchWords(term).map(bare));
    return match === "contains" ? bare(phrase(term)) : term.length;
}

function searchFilters(entity: Element, columns: SearchColumn[], term: string, match: Match): void {
    const conditions = (parent: Element, patterns: (string | undefined)[]) => {
        for (const pattern of new Set(patterns.filter((value): value is string => !!value))) {
            for (const column of columns) add(parent, "condition", { attribute: column.attribute, operator: column.operator, value: pattern });
        }
        return parent;
    };
    const filter = (parent: Element, patterns: (string | undefined)[], attributes: Record<string, string>) => conditions(add(parent, "filter", attributes), patterns);
    const quick = { type: "or", isquickfindfields: "1" };
    const text = phrase(term);
    if (match === "contains") {
        const needle = text.replace(/^[*\s]+/, "");
        if (needle) filter(entity, [likePattern(`*${needle}`)], quick);
        return;
    }
    const whole = likePattern(match === "words" ? text : term);
    if (!whole) return;
    const words = match === "words" ? searchWords(text) : [];
    if (words.length < 2) {
        filter(entity, [whole, words[0] && likePattern(words[0])], quick);
        return;
    }
    const plain = words.some(word => !word.startsWith("*")) ? words.filter(word => !word.startsWith("*")) : words;
    const anchor = plain.reduce((best, word) => bare(word) > bare(best) ? word : best);
    const rest = words.filter(word => word !== anchor);
    filter(entity, [whole, likePattern(anchor)], quick);
    const second = filter(entity, [whole], { type: "or" });
    if (rest.length === 1) conditions(second, [likePattern(rest[0])]);
    else {
        const all = add(second, "filter", { type: "and" });
        for (const word of rest) filter(all, [likePattern(word)], { type: "or" });
    }
}

function lowered(text: string): string {
    const lower = text.toLowerCase();
    if (lower.length === text.length) return lower;
    return Array.from(text, character => {
        const low = character.toLowerCase();
        return low.length === character.length ? low : character;
    }).join("");
}

export function matchRange(text: string, term: string, match: Match): [number, number] | undefined {
    const lower = lowered(text);
    const find = (needle: string, anywhere: boolean): [number, number] | undefined => {
        const clean = lowered(needle);
        if (!clean || clean.includes("*")) return undefined;
        const at = anywhere ? lower.indexOf(clean) : lower.startsWith(clean) ? 0 : -1;
        return at >= 0 ? [at, at + clean.length] : undefined;
    };
    if (match === "begins") return find(term, false);
    const typed = phrase(term), edges = /^\*+|(?<!\*)\*+$/g;
    if (match === "contains") return find(typed.replace(edges, ""), true);
    return find(typed, false) ?? searchWords(typed).reduce<[number, number] | undefined>((found, word) =>
        found ?? find(word.replace(edges, ""), word.startsWith("*")), undefined);
}

const escapeLike = (text: string) => text.replace(/[[%_]/g, character => `[${character}]`);
const xmlText = (text: string) => text.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, character => character === "\v" || character === "\f" ? " " : "");

function likePattern(term: string): string | undefined {
    const escaped = escapeLike(xmlText(term).trim()).replace(/\*/g, "%");
    if (!/[^%]/.test(escaped)) return undefined;
    return escaped.endsWith("%") ? escaped : `${escaped}%`;
}

function entityOf(doc: Document, table: string): Element {
    const fetch = doc.documentElement;
    const entities = Array.from(fetch.children).filter(child => child.tagName === "entity");
    if (fetch.tagName !== "fetch" || entities.length !== 1 || entities[0].getAttribute("name") !== table ||
        ["true", "1"].includes(fetch.getAttribute("aggregate") ?? "")) {
        throw new Error("Invalid query");
    }
    return entities[0];
}

export type TokenValue = string | string[] | { date: Date; behavior: number; offset: number; dateOnly: boolean } | undefined;
export type ValueSlot = "filterValue1" | "filterValue2" | "filterValue3";
export const valueSlots = new Map<string, ValueSlot>([["value1", "filterValue1"], ["value2", "filterValue2"], ["value3", "filterValue3"]]);
const tokenPattern = /\{([a-z][a-z0-9]*)\}/gi;
const wholeToken = (text: string) => /^\s*\{([a-z][a-z0-9]*)\}\s*$/i.exec(text)?.[1].toLowerCase();
const pad = (n: number) => String(n).padStart(2, "0");

export function tokensIn(xml: string): string[] {
    return [...new Set(Array.from(xml.matchAll(tokenPattern), match => match[1].toLowerCase()))];
}

function tokenText(value: Exclude<TokenValue, string[] | undefined>, operator: string): string {
    if (typeof value === "string") {
        const text = xmlText(value);
        return /like|begin|end/.test(operator) ? escapeLike(text) : text;
    }
    const { date, behavior, offset, dateOnly } = value, local = behavior === 2 || behavior === 3;
    const d = local ? date : new Date(date.getTime() + offset * 60000);
    const [y, m, day, hh, mm, ss] = local
        ? [d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()]
        : [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()];
    const text = `${y}-${pad(m + 1)}-${pad(day)}`;
    if (dateOnly || behavior === 2 || /^(not-)?on(-or-(before|after))?$/.test(operator)) return text;
    return behavior === 3 ? `${text}T${pad(hh)}:${pad(mm)}:${pad(ss)}` : date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

function assumeTrue(element: Element): void {
    const parent = element.parentElement;
    element.remove();
    if (parent?.tagName === "filter" && (parent.getAttribute("type") === "or" || !parent.children.length)) assumeTrue(parent);
}

export function fillTokens(xml: string, values: Record<string, TokenValue>): string {
    if (!tokensIn(xml).length) return xml;
    const doc = parse(xml);
    for (const condition of Array.from(doc.querySelectorAll("condition"))) {
        const operator = condition.getAttribute("operator") ?? "";
        let empty = false;
        const fill = (text: string) => text.replace(tokenPattern, (_, name: string) => {
            const value = values[name.toLowerCase()];
            if (Array.isArray(value)) throw new SettingsError(`filterValue${name.slice(5)}`, t => t("ListToken", `{${name}}`));
            if (value === undefined) {
                empty = true;
                return "";
            }
            return tokenText(value, operator);
        });
        const valueAttribute = condition.getAttributeNode("value");
        const listed = valueAttribute && wholeToken(valueAttribute.value);
        const list = listed ? values[listed] : undefined;
        if (valueAttribute && Array.isArray(list)) {
            condition.removeAttribute("value");
            for (const item of list) condition.append(Object.assign(doc.createElement("value"), { textContent: item }));
        } else if (valueAttribute) {
            valueAttribute.value = fill(valueAttribute.value);
        }
        for (const element of Array.from(condition.children).filter(child => child.tagName === "value")) {
            const whole = wholeToken(element.textContent ?? "");
            const items = whole ? values[whole] : undefined;
            if (!Array.isArray(items)) {
                element.textContent = fill(element.textContent ?? "");
                continue;
            }
            for (const item of items) element.before(Object.assign(doc.createElement("value"), { textContent: item }));
            element.remove();
        }
        if (empty) assumeTrue(condition);
    }
    return new XMLSerializer().serializeToString(doc.documentElement);
}

export function dialogFilter(table: string, scope: { xml?: string; filter?: Source["filter"]; where?: string }): string | null | undefined {
    try {
        const doc = parse('<filter type="and"/>'), wrapper = doc.documentElement;
        if (scope.xml) {
            const entity = entityOf(parse(scope.xml), table);
            if (entity.querySelector("link-entity, condition[entityname], condition[valueof]")) return null;
            for (const filter of Array.from(entity.children).filter(child => child.tagName === "filter")) wrapper.append(doc.importNode(filter, true));
        }
        if (scope.filter) add(wrapper, "condition", { attribute: scope.filter.column, operator: "eq", value: scope.filter.value });
        if (scope.where) wrapper.append(doc.importNode(parse(scope.where).documentElement, true));
        return wrapper.children.length ? new XMLSerializer().serializeToString(wrapper) : undefined;
    } catch {
        return null;
    }
}

export function filterOf(xml: string | undefined): string | undefined {
    const text = xml?.trim();
    if (!text) return undefined;
    try {
        const root = parse(text).documentElement;
        const allowed = Array.from(root.querySelectorAll("*")).every(el =>
            el.tagName === "filter" || (el.tagName === "value" && el.parentElement?.tagName === "condition") ||
            (el.tagName === "condition" && logicalName.test(el.getAttribute("attribute") ?? "") && !el.hasAttribute("entityname") && !el.hasAttribute("valueof")));
        if (root.tagName !== "filter" || !allowed) throw new Error("Invalid filter");
        if (!root.querySelector("condition")) return undefined;
        [root, ...Array.from(root.querySelectorAll("filter"))].forEach(filter => filter.removeAttribute("isquickfindfields"));
        return new XMLSerializer().serializeToString(root);
    } catch {
        throw new SettingsError("extraFilter", t => t("BadFilter"));
    }
}

function add(parent: Element, tag: string, attributes: Record<string, string>): Element {
    const child = parent.ownerDocument.createElement(tag);
    for (const [name, value] of Object.entries(attributes)) child.setAttribute(name, value);
    parent.append(child);
    return child;
}

function buildFetch(source: Source, options: { term?: string; ids?: string[]; page?: Page; count: number }): string {
    const doc = parse(source.xml);
    const fetch = doc.documentElement;
    const entity = entityOf(doc, source.table.name);
    for (const name of ["savedqueryid", "top", "page", "count", "paging-cookie", "returntotalrecordcount"]) fetch.removeAttribute(name);
    fetch.setAttribute("count", String(options.count));
    fetch.setAttribute("page", String(options.page?.number ?? 1));
    if (options.page?.cookie) fetch.setAttribute("paging-cookie", options.page.cookie);

    const children = Array.from(entity.children);
    if (!children.some(child => child.tagName === "all-attributes")) {
        const present = new Set(children.filter(child => child.tagName === "attribute" && !child.hasAttribute("alias"))
            .map(child => child.getAttribute("name")));
        const columns = [source.table.idColumn, source.table.nameColumn, ...source.extra, ...source.details.filter(column => !column.includes("."))];
        for (const column of new Set(columns)) if (!present.has(column)) add(entity, "attribute", { name: column });
    }
    const id = source.table.idColumn;
    if (!entity.querySelector("order")) add(entity, "order", { attribute: source.table.nameColumn, descending: "false" });
    if (!entity.querySelector("link-entity order") &&
        !children.some(child => child.tagName === "order" && child.getAttribute("attribute") === id)) {
        add(entity, "order", { attribute: id, descending: "false" });
    }
    if (source.filter) {
        add(add(entity, "filter", { type: "and" }), "condition", { attribute: source.filter.column, operator: "eq", value: source.filter.value });
    }
    if (source.where) entity.append(doc.importNode(parse(source.where).documentElement, true));
    if (options.ids) {
        const condition = add(add(entity, "filter", { type: "and" }), "condition", { attribute: id, operator: "in" });
        for (const value of options.ids) add(condition, "value", {}).textContent = value;
    }
    if (options.term) searchFilters(entity, source.search, options.term, source.match ?? "begins");
    return new XMLSerializer().serializeToString(fetch);
}

function display(entity: ComponentFramework.WebApi.Entity, column: string): string {
    const value: unknown = entity[`${column}${formatted}`] ?? entity[`_${column}_value${formatted}`] ?? entity[column];
    return typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";
}

function toRow(source: Source, entity: ComponentFramework.WebApi.Entity): Row | undefined {
    const id = guid(entity[source.table.idColumn]);
    if (!id) return undefined;
    const name: unknown = entity[source.table.nameColumn];
    return {
        id,
        name: typeof name === "string" ? name : "",
        details: source.details.map(column => display(entity, column)).filter(Boolean),
        extra: source.extra.map(column => display(entity, column)),
    };
}

function rowsOf(source: Source, entities: ComponentFramework.WebApi.Entity[]): Row[] {
    const rows = new Map<string, Row>();
    for (const entity of entities) {
        const row = toRow(source, entity);
        if (row && !rows.has(row.id)) rows.set(row.id, row);
    }
    return [...rows.values()];
}

function pagingCookie(value: string): string | undefined {
    try {
        const encoded = parse(value).documentElement.getAttribute("pagingcookie");
        return encoded ? decodeURIComponent(decodeURIComponent(encoded)) : undefined;
    } catch {
        return undefined;
    }
}

type FetchResponse = ComponentFramework.WebApi.RetrieveMultipleResponse & {
    fetchXmlPagingCookie?: string;
    "@Microsoft.Dynamics.CRM.fetchxmlpagingcookie"?: string;
    "@Microsoft.Dynamics.CRM.morerecords"?: boolean;
};

export async function findRecords(api: Api, source: Source, term: string, page: Page = { number: 1 }, count = pageSize): Promise<Result> {
    const xml = buildFetch(source, { term, page, count });
    const response: FetchResponse = await api.retrieveMultipleRecords(source.table.name, `?fetchXml=${encodeURIComponent(xml)}`);
    const rows = rowsOf(source, response.entities);
    const more = response["@Microsoft.Dynamics.CRM.morerecords"];
    const raw = response.fetchXmlPagingCookie ?? response["@Microsoft.Dynamics.CRM.fetchxmlpagingcookie"];
    const cookie = raw ? pagingCookie(raw) : undefined;
    const number = page.number + 1;
    if (more === false || (more !== true && response.entities.length < count) || (!cookie && page.number * count >= simplePageLimit)) return { rows };
    return { rows, next: cookie ? { number, cookie } : { number } };
}

export async function findByIds(api: Api, source: Source, ids: string[]): Promise<Row[]> {
    if (!ids.length) return [];
    const xml = buildFetch(source, { ids, count: maxPageSize });
    const response = await api.retrieveMultipleRecords(source.table.name, `?fetchXml=${encodeURIComponent(xml)}`);
    const found = new Map(rowsOf(source, response.entities).map(row => [row.id, row]));
    return ids.map(id => found.get(id)).filter((row): row is Row => !!row);
}

function lastAccessed(value: unknown): number {
    const parts = typeof value === "string" ? /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2}):(\d{2})$/.exec(value) : null;
    return parts ? Date.UTC(+parts[3], +parts[1] - 1, +parts[2], +parts[4], +parts[5], +parts[6]) : 0;
}

export async function recentIds(source: RecentSource, appId: string, table: string): Promise<string[]> {
    const count = { typeName: "Edm.Int32", structuralProperty: 1 };
    const response = await source.execute({
        entityNames: [table], appId,
        preferredPinnedItems: recentRequestSize, preferredUnpinnedItems: recentRequestSize,
        preferredPinnedItemsPerEntity: recentRequestSize, preferredUnpinnedItemsPerEntity: recentRequestSize,
        getMetadata: () => ({
            boundParameter: null, operationName: "GetRecentItems", operationType: 0,
            parameterTypes: {
                entityNames: { typeName: "Collection(Edm.String)", structuralProperty: 4 },
                preferredPinnedItems: count, preferredUnpinnedItems: count, preferredPinnedItemsPerEntity: count, preferredUnpinnedItemsPerEntity: count,
                appId: { typeName: "Edm.String", structuralProperty: 1 },
            },
        }),
    });
    const items = ((await response.json()) as { recentItems?: unknown } | null)?.recentItems;
    const found = new Map<string, number>();
    for (const item of Array.isArray(items) ? items as RecentItem[] : []) {
        const id = guid(item?.ObjectId);
        const record = item?.RecordType === "Entity" || item?.RecordType === 0;
        if (id && record && String(item.EntityTypeName).toLowerCase() === table) found.set(id, Math.max(found.get(id) ?? 0, lastAccessed(item.LastAccessedStr)));
    }
    return [...found].sort((left, right) => right[1] - left[1]).map(([id]) => id);
}

function byIds(table: Table, columns: string[], ids: string[]): string {
    const doc = parse(`<fetch count="${ids.length}"><entity name="${table.name}"/></fetch>`);
    const entity = entityOf(doc, table.name);
    for (const column of new Set([table.idColumn, table.nameColumn, ...columns])) add(entity, "attribute", { name: column });
    const condition = add(add(entity, "filter", { type: "and" }), "condition", { attribute: table.idColumn, operator: "in" });
    for (const id of ids) add(condition, "value", {}).textContent = id;
    return new XMLSerializer().serializeToString(doc.documentElement);
}

export async function loadExtras(api: Api, table: Table, columns: string[], ids: string[]): Promise<Map<string, string[] | undefined>> {
    const key = (id: string) => `${table.name}|${id}|${columns.join(",")}`;
    const now = Date.now();
    const missing = columns.length ? ids.filter(id => now - (extras.get(key(id))?.at ?? -Infinity) >= extrasLife) : [];
    if (missing.length) {
        for (const [old, entry] of extras) if (now - entry.at >= extrasLife) extras.delete(old);
        const source: Source = { table, xml: "", search: [], details: [], extra: columns };
        const request = api.retrieveMultipleRecords(table.name, `?fetchXml=${encodeURIComponent(byIds(table, columns, missing))}`)
            .then(response => new Map(rowsOf(source, response.entities).map(row => [row.id, row.extra])));
        for (const id of missing) {
            const entry = { at: now, values: request.then(found => found.get(id)) };
            extras.set(key(id), entry);
            entry.values.catch(() => extras.get(key(id)) === entry && extras.delete(key(id)));
        }
    }
    const values = await Promise.all(ids.map(id => extras.get(key(id))?.values));
    return new Map(ids.map((id, i) => [id, values[i]]));
}

export async function mismatched(api: Api, table: Table, filter: NonNullable<Source["filter"]>, ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const response = await api.retrieveMultipleRecords(table.name, `?fetchXml=${encodeURIComponent(byIds(table, [filter.column], ids))}`);
    return new Set(response.entities.filter(entity => guid(entity[`_${filter.column}_value`]) !== filter.value)
        .map(entity => guid(entity[table.idColumn])).filter((id): id is string => !!id));
}

export function forgetExtras(table: string): void {
    for (const key of extras.keys()) if (key.startsWith(`${table}|`)) extras.delete(key);
}

export function isBadQuery(error: unknown): boolean {
    return badQueryCodes.includes(errorCode(error));
}

export function needsRefining(error: unknown): boolean {
    return refineCodes.includes(errorCode(error)) || /QuickFindQueryRecordLimit/i.test(String((error as { message?: unknown } | undefined)?.message ?? ""));
}
