import { IInputs, IOutputs } from "./generated/ManifestTypes";
import { ChoiceView } from "./choice";
import {
    defaultView, dialogFilter, fetchView, fillTokens, filterOf, findByIds, findRecords, forgetExtras, guid, isBadQuery, isKnown, isSearchable, loadExtras, loadTable, loadView, mismatched, Page,
    quickFind, RecentSource, recentIds, Reference, Result, Row, sameReference, SettingsError, Source, Table, TokenValue, typeaheadDefaults, typeaheadSettings, ValueSlot, valueSlots,
} from "./data";
import { LookupView } from "./lookup";
import { Issue, readSettings, Settings, Slot } from "./settings";
import { Key, Translate, translator } from "./strings";
import { applyTheme, h } from "./ui";
import { Actions, Model, View } from "./view";

type Context = ComponentFramework.Context<IInputs>;
type Values = (Reference | undefined)[];

interface Pending {
    values: Values;
    outputs: IOutputs;
    previous: Values[];
    timer: number;
}

interface Resolved {
    source: Source;
    viewId: string;
    dialogSafe: boolean;
}

interface Dialogs {
    navigateTo(page: object, options: object): PromiseLike<{ savedEntityReference?: unknown } | undefined>;
}

interface FormControl {
    getVisible?(): boolean;
    getDisabled?(): boolean;
}

interface Platform {
    Page?: {
        getAttribute?(name: string): { controls?: { get?(): FormControl[] } } | null;
        ui?: { getFormType?(): unknown };
        data?: { entity?: { getEntityName?(): unknown; getId?(): unknown } };
    };
    Navigation?: Partial<Dialogs>;
    WebApi?: { online?: Partial<RecentSource> };
    Utility?: {
        getGlobalContext?(): { getCurrentAppProperties?(): PromiseLike<{ appId?: unknown }> };
        lookupObjects?(options: object): PromiseLike<unknown>;
    };
}

interface Scope {
    tokens: Record<string, TokenValue>;
    filter: Source["filter"];
    where?: string;
    raw: string;
}

interface Recent {
    key: string;
    at: number;
    rows: Promise<Row[]>;
}

const lookupTypes = [1, 6, 9];
const bulkEditForm = 6;
const typedLookups = [1, 9];
const dialogOptions = { target: 2, position: 1 };
const recentLife = 60000;
const confirmWait = 5000;
const echoDepth = 12;
const checkTries = 3;
const retryLimit = 5;
const retryDelay = 2000;
const mask = "********";
let currentApp: Promise<string | undefined> | undefined;
let customizing: Promise<boolean> | undefined;

function sameSlots(left: Values, right: Values): boolean {
    return left.length === right.length && left.every((value, i) => sameReference(value, right[i]));
}

function platform(): Platform | undefined {
    return (window as unknown as { Xrm?: Platform }).Xrm;
}

function dialogs(): Dialogs | undefined {
    const navigation = platform()?.Navigation;
    return typeof navigation?.navigateTo === "function" ? navigation as Dialogs : undefined;
}

function canCustomize(utils: ComponentFramework.Utility): Promise<boolean> {
    customizing ??= Promise.resolve()
        .then(() => utils.getEntityMetadata("systemform", []))
        .then(() => utils.hasEntityPrivilege("systemform", 3, 3) || utils.hasEntityPrivilege("systemform", 3, 0))
        .catch(() => {
            customizing = undefined;
            return false;
        });
    return customizing;
}

function lookupDialog(): ((options: object) => PromiseLike<unknown>) | undefined {
    const utility = platform()?.Utility;
    return typeof utility?.lookupObjects === "function" ? options => utility.lookupObjects!(options) : undefined;
}

function recentSource(): RecentSource | undefined {
    const online = platform()?.WebApi?.online;
    return typeof online?.execute === "function" ? online as RecentSource : undefined;
}

function appId(): Promise<string | undefined> {
    currentApp ??= Promise.resolve()
        .then(() => platform()?.Utility?.getGlobalContext?.().getCurrentAppProperties?.())
        .then(app => guid(app?.appId), () => undefined)
        .then(id => {
            if (!id) currentApp = undefined;
            return id;
        });
    return currentApp;
}

function everyControl(column: string | undefined, test: (control: FormControl) => boolean): boolean {
    try {
        const controls = column ? platform()?.Page?.getAttribute?.(column)?.controls?.get?.() ?? [] : [];
        return controls.length > 0 && controls.every(test);
    } catch {
        return false;
    }
}

const hiddenOnForm = (column?: string) => everyControl(column, control => control.getVisible?.() === false);
const lockedOnForm = (column?: string) => everyControl(column, control => control.getDisabled?.() === true);

function bulkEdit(): boolean {
    try {
        return platform()?.Page?.ui?.getFormType?.() === bulkEditForm;
    } catch {
        return false;
    }
}

function tokenValue(property: ComponentFramework.PropertyTypes.Property | undefined, offset: (date: Date) => number): TokenValue {
    const raw = property?.raw;
    if (Array.isArray(raw)) {
        if (raw.every(item => typeof item === "number")) return raw.length ? raw.map(String) : undefined;
        return guid((raw[0] as { id?: unknown } | undefined)?.id);
    }
    if (raw instanceof Date) {
        if (Number.isNaN(raw.getTime())) return undefined;
        const dateOnly = property?.type === "DateAndTime.DateOnly", behavior = (property?.attributes as { Behavior?: unknown } | undefined)?.Behavior;
        return { date: raw, behavior: dateOnly && behavior !== 1 ? 2 : Number(behavior ?? 1), offset: offset(raw), dateOnly };
    }
    if (typeof raw === "boolean") return raw ? "1" : "0";
    if (typeof raw === "number") return Number.isFinite(raw) ? Number.isInteger(raw) ? String(raw) : raw.toFixed(10).replace(/\.?0+$/, "") : undefined;
    return typeof raw === "string" && raw.trim() ? raw : undefined;
}

function targetsOf(property?: ComponentFramework.PropertyTypes.LookupProperty): string[] {
    const listed = (property?.attributes as { Targets?: unknown } | undefined)?.Targets;
    const names: unknown[] = Array.isArray(listed) && listed.length ? listed : [property?.getTargetEntityType?.()];
    return names.filter((name): name is string => typeof name === "string" && !!name).map(name => name.toLowerCase());
}

export class FlexLookup implements ComponentFramework.StandardControl<IInputs, IOutputs> {
    private context!: Context;
    private notify!: () => void;
    private root!: HTMLDivElement;
    private view?: View;
    private settings?: Settings;
    private bound: Values = [];
    private badValue = false;
    private bulk = false;
    private where?: string;
    private whereRaw?: string;
    private summary?: string;
    private summaryDue = false;
    private whereIssue?: Issue;
    private unreadable = 0;
    private parent?: Reference;
    private lastParent?: string;
    private unchecked?: string;
    private due = false;
    private checkId = 0;
    private pending?: Pending;
    private unconfirmed?: Values;
    private message?: string;
    private problem?: Key;
    private issue?: Issue;
    private rejected?: string;
    private customizer?: boolean | null;
    private resolving?: Promise<Resolved>;
    private resolved?: Resolved;
    private retryTimer = 0;
    private shownLimit?: number;
    private failures = 0;
    private createAllowed?: boolean;
    private typeahead = typeaheadDefaults;
    private typeaheadRequested = false;
    private readonly extras = new Map<string, string[]>();
    private readonly requested = new Set<string>();
    private recentRows?: Recent;
    private theme?: object;
    private busy = false;
    private destroyed = false;
    private t: Translate = translator(undefined);
    private readonly actions: Actions = {
        search: (term, page, count) => this.search(term, page, count),
        recent: () => this.recent(),
        text: row => this.text(row.name, row.extra),
        pick: row => this.pick(row),
        toggle: row => this.toggle(row),
        remove: index => this.change(this.refs().filter((_, i) => i !== index)),
        clear: () => this.change([]),
        open: (index, newWindow) => void this.open(index, newWindow),
        create: term => this.create(term),
        advanced: () => this.advanced(),
        dismiss: () => this.dismiss(),
    };

    init(context: Context, notifyOutputChanged: () => void, _state: ComponentFramework.Dictionary, container: HTMLDivElement): void {
        this.context = context;
        this.notify = notifyOutputChanged;
        this.root = h("div", { class: "flx" });
        this.root.addEventListener("mouseenter", event => this.recheck(event));
        this.root.addEventListener("focusin", event => this.recheck(event));
        container.append(this.root);
    }

    updateView(context: Context): void {
        this.context = context;
        this.t = translator(context.userSettings?.languageId);
        const settings = readSettings(context.parameters, context.parameters.lookup1?.getViewId?.());
        if (settings.key !== this.settings?.key) this.reset(settings);
        this.settings = settings;
        this.read();
        this.reconcile();
        this.resync();
        this.watchParent();
        this.render();
    }

    getOutputs(): IOutputs {
        return this.summary === undefined ? this.pending?.outputs ?? {} : { ...this.pending?.outputs, summary: this.summary || undefined };
    }

    destroy(): void {
        this.destroyed = true;
        this.cancelPending();
        window.clearTimeout(this.retryTimer);
        this.view?.destroy();
        this.root.remove();
    }

    private recheck(event: MouseEvent | FocusEvent): void {
        const s = this.settings;
        if (!s) return;
        if (s.stopAtHidden && this.limit() !== this.shownLimit) this.render();
        if (this.root.contains(event.relatedTarget as Node | null)) return;
        if (!s.problem && !this.resolving) void this.source().catch(() => undefined);
        if (this.unchecked === (this.parent?.id ?? "") && !this.readOnly) void this.dropUnmatched(s, this.unchecked, true);
    }

    private reset(settings: Settings): void {
        this.cancelPending();
        window.clearTimeout(this.retryTimer);
        this.view?.destroy();
        this.settings = settings;
        this.view = settings.mode === "lookup" ? new LookupView(this.root, this.actions) : new ChoiceView(this.root, this.actions);
        this.message = undefined;
        this.unconfirmed = undefined;
        this.problem = undefined;
        this.issue = undefined;
        this.rejected = undefined;
        this.resolving = undefined;
        this.resolved = undefined;
        this.failures = 0;
        this.createAllowed = undefined;
        this.lastParent = undefined;
        this.unchecked = undefined;
        this.due = false;
        this.recentRows = undefined;
        this.summary = undefined;
        this.extras.clear();
        this.requested.clear();
        if (!settings.problem) void this.source().catch(() => undefined);
        if (settings.mode === "lookup" && (settings.minChars === undefined || settings.delay === undefined) && !this.typeaheadRequested) {
            this.typeaheadRequested = true;
            void typeaheadSettings(this.context.webAPI).then(found => {
                this.typeahead = found;
                this.render();
            });
        }
    }

    private toReference(value: unknown): Reference | undefined {
        const ref = value as Partial<Reference> | null | undefined, id = guid(ref?.id), table = this.settings!.table;
        return ref && id && ref.entityType?.toLowerCase() === table ? { id, name: typeof ref.name === "string" ? ref.name : "", entityType: table } : undefined;
    }

    private read(): void {
        const s = this.settings!, p = this.context.parameters;
        this.badValue = false;
        this.unreadable = 0;
        this.bulk = bulkEdit();
        this.bound = s.slots.map(slot => {
            const property = p[slot];
            if (property?.security?.readable === false) {
                this.unreadable++;
                return undefined;
            }
            const raw: unknown = property?.raw;
            if (raw == null || (Array.isArray(raw) && !raw.length)) return undefined;
            const ref = Array.isArray(raw) && raw.length === 1 ? this.toReference(raw[0]) : undefined;
            if (!ref) this.badValue = true;
            return ref;
        });
        const where = p.extraFilter?.raw ?? "";
        if (this.rejected !== undefined && this.rejected !== where) {
            this.problem = this.issue = this.rejected = undefined;
        }
        if (where !== this.whereRaw) {
            this.whereRaw = where;
            try {
                this.where = filterOf(where);
                this.whereIssue = undefined;
            } catch (error) {
                this.where = undefined;
                this.whereIssue = error instanceof SettingsError ? error : undefined;
            }
        }
        const parent = s.filterColumn ? p.filterField?.raw?.[0] : undefined;
        const parentId = guid(parent?.id);
        this.parent = parent && parentId ? { id: parentId, name: parent.name ?? "", entityType: parent.entityType } : undefined;
    }

    private fault(): [Key, Issue?] | undefined {
        const s = this.settings;
        if (s?.problem) return [s.problem, s.issue];
        if (this.problem) return [this.problem, this.issue];
        if (this.badValue) return ["BadValue"];
        if (this.whereIssue) return ["BadSettings", this.whereIssue];
        return this.bulk ? ["BulkEdit"] : undefined;
    }

    private get readOnly(): boolean {
        const s = this.settings, p = this.context.parameters;
        return !s || !!this.fault() || !!this.unreadable || this.context.mode.isControlDisabled || s.slots.every(slot => p[slot]?.security?.editable === false);
    }

    private get blocked(): boolean {
        const s = this.settings;
        return !!s?.emptyFilterShowsNone && ((!!s.filterColumn && !this.parent) || !!this.emptyToken());
    }

    private get record(): { entityTypeName?: unknown; entityId?: unknown } | undefined {
        return (this.context as unknown as { page?: { entityTypeName?: unknown; entityId?: unknown } }).page;
    }

    private tokens(): Record<string, TokenValue> {
        const p = this.context.parameters, user = this.context.userSettings, values: Record<string, TokenValue> = {};
        const offset = (date: Date) => user?.getTimeZoneOffsetMinutes?.(date) ?? -date.getTimezoneOffset();
        for (const token of this.settings?.tokens ?? []) {
            const slot = valueSlots.get(token);
            values[token] = token === "currentuser" ? guid(user?.userId) : token === "recordid" ? guid(this.record?.entityId)
                : slot && tokenValue(p[slot], offset);
        }
        return values;
    }

    private emptyToken(): string | undefined {
        const values = this.tokens();
        return this.settings?.tokens.find(token => values[token] === undefined);
    }

    private blockedText(): string {
        const token = this.settings?.filterColumn && !this.parent ? undefined : this.emptyToken();
        if (token === "recordid") return this.t("SaveFirst");
        const slot = token ? valueSlots.get(token) : "filterField";
        return slot ? this.t("SelectFirst", this.columnName(slot)) : this.t("NoRecords");
    }

    private scope(): Scope {
        return { tokens: this.tokens(), filter: this.parentCondition(), where: this.where, raw: this.whereRaw ?? "" };
    }

    private scoped(source: Source, scope: Scope): Source {
        return { ...source, xml: this.settings?.fetchXml ? fillTokens(source.xml, scope.tokens) : source.xml, filter: scope.filter, where: scope.where };
    }

    private filtered(scope = this.scope()): boolean {
        return !!this.settings?.fetchXml || !!scope.filter || !!scope.where;
    }

    private dialogReady(): boolean {
        return !this.filtered() || (this.settings?.advanced === "filtered" && !!lookupDialog() && !!this.resolved?.dialogSafe);
    }

    private advancedFilter(): string | null | undefined {
        const s = this.settings!, scope = this.scope();
        if (!this.filtered(scope)) return undefined;
        if (!this.dialogReady() || !this.resolved) return null;
        return dialogFilter(s.table, { xml: s.fetchXml && fillTokens(this.resolved.source.xml, scope.tokens), filter: scope.filter, where: scope.where });
    }

    private onPageForm(): boolean {
        try {
            const entity = platform()?.Page?.data?.entity, record = this.record;
            return !!entity && entity.getEntityName?.() === record?.entityTypeName && guid(entity.getId?.()) === guid(record?.entityId);
        } catch {
            return false;
        }
    }

    private refs(): Reference[] {
        const refs: Reference[] = [];
        for (const value of this.pending?.values ?? this.bound) if (value && !refs.some(ref => ref.id === value.id)) refs.push(value);
        return refs;
    }

    private limit(): number {
        const s = this.settings!, p = this.context.parameters, raw: unknown = p.maxSelections?.raw;
        const hidden = s.stopAtHidden && this.onPageForm() ? s.slots.findIndex((slot, i) => i > 0 && hiddenOnForm(p[slot]?.attributes?.LogicalName)) : -1;
        const room = hidden > 0 ? hidden : s.slots.length;
        return typeof raw === "number" && Number.isFinite(raw) ? Math.min(room, Math.max(1, Math.floor(raw))) : room;
    }

    private single(count: number, limit: number): boolean {
        return this.settings!.slots.length === 1 || (limit === 1 && count <= 1);
    }

    private text(name: string, extra: string[] = []): string {
        const s = this.settings!, parts = extra.filter(Boolean), shown = name.trim() ? name : this.t("NoName");
        if (!parts.length) return shown;
        return s.brackets ? `${shown} (${parts.join(s.separator)})` : [shown, ...parts].join(s.separator);
    }

    private columnName(slot: Slot | "filterField" | "summary" | ValueSlot): string {
        return this.context.parameters[slot]?.attributes?.DisplayName ?? "";
    }

    private render(): void {
        const s = this.settings, view = this.view;
        if (!s || !view || this.destroyed) return;
        const p = this.context.parameters, t = this.t;
        const theme = this.context.fluentDesignLanguage?.tokenTheme;
        if (theme !== this.theme) {
            this.theme = theme;
            applyTheme(this.root, theme);
        }
        const rtl = !!this.context.userSettings?.isRTL;
        if (rtl !== (this.root.dir === "rtl")) {
            if (rtl) this.root.dir = "rtl";
            else this.root.removeAttribute("dir");
        }
        const table = this.resolved?.source.table;
        const [problem, issue]: [Key?, Issue?] = this.fault() ?? [];
        const readOnly = this.readOnly, blocked = this.blocked, refs = this.refs(), limit = this.limit();
        const items = refs.map(ref => ({ ref, text: this.text(ref.name ?? "", this.extras.get(ref.id)) }));
        for (let i = 0; i < this.unreadable; i++) items.push({ ref: { id: "", name: "", entityType: s.table }, text: mask });
        const single = this.single(items.length, limit), room = single || refs.length < limit;
        this.shownLimit = limit;
        const online = !this.context.client?.isOffline?.();
        const column = this.columnName("lookup1");
        const model: Model = {
            settings: s,
            items,
            max: single ? 1 : s.slots.length,
            limit,
            min: s.slots.reduce((last, slot, i) => [1, 2].includes(p[slot]?.attributes?.RequiredLevel ?? 0) ? i + 1 : last, 0),
            readOnly,
            label: this.context.mode.label || column,
            column,
            plural: table?.plural || table?.singular || "",
            minChars: s.minChars ?? this.typeahead.minChars,
            delay: s.delay ?? this.typeahead.delay,
            canCreate: !readOnly && !blocked && room && s.newButton !== "hide" && s.newButton !== "nostrip" && this.canCreate(),
            canAdvanced: s.mode !== "lookup" && !readOnly && !blocked && room && s.advanced !== "hide" && online && this.dialogReady() &&
                (!s.fetchXml || !!this.resolved?.viewId),
            recent: !readOnly && !blocked && s.recent && online && !!recentSource(),
            blocked: blocked ? this.blockedText() : undefined,
            source: JSON.stringify([this.scope(), blocked]),
            message: problem ? this.explain(problem, issue) : this.message,
            dismissable: !problem && !!this.message,
            rtl,
            table: s.table,
            iconVector: table?.icon,
            t,
        };
        view.update(model);
        this.hydrate();
    }

    private explain(problem: Key, issue?: Issue): string {
        const t = this.t;
        if (!issue) return t(problem);
        if (this.customizer === undefined) {
            this.customizer = null;
            void canCustomize(this.context.utils).then(yes => {
                this.customizer = yes;
                if (!this.destroyed) this.render();
            });
        }
        if (this.customizer === null) return "";
        if (!this.customizer) return t(problem);
        const key = `${issue.setting}_Name`, label = this.context.resources?.getString?.(key);
        return `${t(problem)} ${t("Problem", label && label !== key ? label : issue.setting, issue.why(t))}`;
    }

    private canCreate(): boolean {
        if (!this.resolved) return false;
        if (this.createAllowed === undefined) {
            try {
                this.createAllowed = this.context.utils.hasEntityPrivilege(this.settings!.table, 1, 0);
            } catch {
                this.createAllowed = true;
            }
        }
        return this.createAllowed;
    }

    private source(): Promise<Resolved> {
        if (!this.resolving) {
            window.clearTimeout(this.retryTimer);
            const promise = this.resolve(this.settings!);
            this.resolving = promise;
            promise.then(resolved => {
                if (this.resolving !== promise || this.destroyed) return;
                this.failures = 0;
                this.resolved = resolved;
                this.render();
            }, error => {
                if (this.resolving !== promise || this.destroyed) return;
                if (error instanceof SettingsError) {
                    this.problem = "BadSettings";
                    this.issue = error;
                    this.render();
                    return;
                }
                this.resolving = undefined;
                if (this.failures >= retryLimit) return;
                this.retryTimer = window.setTimeout(() => void this.source().catch(() => undefined), retryDelay * 2 ** this.failures);
                this.failures++;
            });
        }
        return this.resolving;
    }

    private async resolve(s: Settings): Promise<Resolved> {
        const api = this.context.webAPI;
        const fetch = s.fetchXml ? fetchView(s.table, s.fetchXml) : undefined;
        const lists: [string, string[]][] = [
            ["chipColumns", s.chipColumns], ["rowColumns", s.rowColumns], ["fetchXml", fetch?.columns ?? []],
            ["searchColumns", s.searchColumns], ["filterColumn", s.filterColumn ? [s.filterColumn] : []],
        ];
        const table = await loadTable(this.context.utils, s.table, lists.flatMap(([, list]) => list));
        for (const [setting, list] of lists) {
            const missing = list.find(column => !isKnown(table, column));
            if (missing) throw new SettingsError(setting, t => t("NotColumn", missing, table.singular || table.name));
        }
        const text = s.searchColumns.find(column => !isSearchable(table, column));
        if (text) throw new SettingsError("searchColumns", t => t("NotText", text));
        if (s.filterColumn && !this.pointsToParent(table, s.filterColumn)) throw new SettingsError("filterColumn", t => t("NotLookup", s.filterColumn!));
        const dialog = s.mode !== "lookup" && s.advanced === "filtered";
        const id = fetch && dialog ? await this.pickView(s).then(found => found.id, () => "") : "";
        const view = fetch ? { id, ...fetch } : await this.pickView(s);
        const search = s.searchColumns.length
            ? s.searchColumns.map(attribute => ({ attribute, operator: "like" }))
            : s.mode === "lookup" ? await quickFind(api, this.context.utils, table) : [];
        const details = s.rowColumns.length ? s.rowColumns : view.layout.filter(column => column !== table.idColumn && column !== table.nameColumn);
        const dialogSafe = dialog && (!s.fetchXml || dialogFilter(s.table, { xml: s.fetchXml }) !== null);
        return { viewId: view.id, dialogSafe, source: { table, xml: view.xml, search, details, extra: s.chipColumns, match: s.match } };
    }

    private async pickView(s: Settings): Promise<{ id: string; xml: string; layout: string[] }> {
        const api = this.context.webAPI, configured = !!this.context.parameters.viewId?.raw?.trim();
        const chosen = s.viewId ? await loadView(api, s.table, s.viewId).catch((error: unknown) => {
            if (configured || !(error instanceof SettingsError)) throw error;
            return undefined;
        }) : undefined;
        if (chosen) return { id: s.viewId!, ...chosen };
        const id = await defaultView(api, s.table);
        if (!id) throw new SettingsError("viewId", t => t("NoDefaultView", s.table));
        return { id, ...await loadView(api, s.table, id) };
    }

    private pointsToParent(table: Table, column: string): boolean {
        const targets = table.targets.get(column), parents = targetsOf(this.context.parameters.filterField);
        return lookupTypes.includes(table.types.get(column) ?? -1) &&
            (!targets?.length || !parents.length || parents.some(parent => targets.includes(parent)));
    }

    private hydrate(): void {
        const resolved = this.resolved;
        if (!resolved?.source.extra.length) return;
        const ids = this.refs().map(ref => ref.id).filter(id => !this.extras.has(id) && !this.requested.has(id));
        if (!ids.length) return;
        ids.forEach(id => this.requested.add(id));
        const { table, extra } = resolved.source;
        loadExtras(this.context.webAPI, table, extra, ids).then(found => {
            if (this.destroyed || this.resolved !== resolved) return;
            ids.forEach(id => this.extras.set(id, found.get(id) ?? []));
            if (this.summaryDue && this.summarize(this.refs())) this.notify();
            this.render();
        }, () => ids.forEach(id => this.requested.delete(id)));
    }

    private async search(term: string, page?: Page, count?: number): Promise<Result> {
        const key = this.settings?.key;
        if (this.settings?.problem) return { rows: [] };
        const { source } = await this.source();
        if (this.blocked) return { rows: [] };
        return this.checked(key, source, this.scope(), scoped => findRecords(this.context.webAPI, scoped, term, page, count));
    }

    private checked<T>(key: string | undefined, source: Source, scope: Scope, query: (source: Source) => Promise<T>): Promise<T> {
        const run = (where?: string) => Promise.resolve().then(() => query({ ...this.scoped(source, scope), where }));
        const stale = () => this.destroyed || this.settings?.key !== key || scope.raw !== (this.whereRaw ?? "");
        return run(scope.where).catch(async (error: unknown) => {
            if (stale()) throw error;
            if (error instanceof SettingsError) {
                this.problem = "BadSettings";
                this.issue = error;
                this.render();
            } else if (isBadQuery(error)) {
                const s = this.settings!, why = String((error as { message?: unknown }).message ?? "").split(/(?<=\.)\s/)[0].slice(0, 200);
                const filterAtFault = !!scope.where && await run().then(() => true, (failure: unknown) => !isBadQuery(failure));
                if (stale()) throw error;
                this.problem = "BadSettings";
                this.issue = { setting: filterAtFault ? "extraFilter" : s.fetchXml ? "fetchXml" : "viewId", why: t => t("Rejected", why) };
                this.rejected = filterAtFault ? scope.raw : undefined;
                this.render();
            }
            throw error;
        });
    }

    private parentCondition(): Source["filter"] {
        const s = this.settings!;
        return s.filterColumn && this.parent ? { column: s.filterColumn, value: this.parent.id } : undefined;
    }

    private recent(): Promise<Row[]> {
        const scope = this.scope(), key = JSON.stringify([this.settings?.key, scope]);
        if (this.recentRows?.key !== key || Date.now() - this.recentRows.at >= recentLife) {
            this.recentRows = { key, at: Date.now(), rows: this.loadRecent(scope).catch(() => []) };
        }
        return this.recentRows.rows;
    }

    private async loadRecent(scope: Scope): Promise<Row[]> {
        const s = this.settings!, source = recentSource(), app = await appId();
        if (!source || !app) return [];
        const record = this.record;
        const current = record?.entityTypeName === s.table ? guid(record.entityId) : undefined;
        const ids = (await recentIds(source, app, s.table)).filter(id => id !== current);
        if (!ids.length) return [];
        const resolved = await this.source();
        return this.checked(s.key, resolved.source, scope, scoped => findByIds(this.context.webAPI, scoped, ids));
    }

    private reference(row: Row): Reference {
        this.extras.set(row.id, row.extra);
        return { id: row.id, name: row.name, entityType: this.settings!.table };
    }

    private pick(row: Row): void {
        const refs = this.refs(), limit = this.limit();
        if (limit !== this.shownLimit) return this.render();
        if (this.single(refs.length, limit)) this.change([this.reference(row)]);
        else if (!refs.some(ref => ref.id === row.id) && refs.length < limit) this.change([...refs, this.reference(row)]);
    }

    private toggle(row: Row): void {
        const refs = this.refs();
        if (refs.some(ref => ref.id === row.id)) this.change(refs.filter(ref => ref.id !== row.id));
        else this.pick(row);
    }

    private add(found: unknown, unmatched = false): void {
        const refs = this.refs(), limit = this.limit(), additions: Reference[] = [];
        for (const value of Array.isArray(found) ? found as unknown[] : []) {
            const ref = this.toReference(value);
            if (ref && ![...refs, ...additions].some(other => other.id === ref.id)) additions.push(ref);
        }
        let text = "";
        if (additions.length && limit === this.shownLimit && this.single(refs.length, limit)) {
            if (!this.change([additions[0]])) return;
        } else if (additions.length) {
            const fit = additions.slice(0, Math.max(0, limit - refs.length));
            if (fit.length && !this.change([...refs, ...fit])) return;
            if (fit.length < additions.length) text = this.t(fit.length < 2 ? "PartAddedOne" : "PartAdded", fit.length, additions.length);
        }
        if (unmatched) text = [text, this.t("Unmatched")].filter(Boolean).join(" ");
        if (text) this.note(text);
    }

    private change(ordered: Reference[]): boolean {
        const s = this.settings;
        if (!this.bulk && bulkEdit()) {
            this.bulk = true;
            this.render();
        }
        if (!s || this.readOnly || ordered.length > s.slots.length || (ordered.length > this.refs().length && ordered.length > this.limit())) return false;
        const prior = this.pending?.values ?? this.bound;
        const values = s.slots.map((_, i) => ordered[i]);
        if (sameSlots(values, prior)) return true;
        const p = this.context.parameters, summary = p.summary;
        const locked = s.slots.find((slot, i) => !sameReference(values[i], prior[i]) && p[slot]?.security?.editable === false) ??
            (summary?.attributes?.LogicalName && summary.security?.editable === false ? "summary" : undefined);
        const disabled = locked ? undefined :
            s.slots.find((slot, i) => i > 0 && !sameReference(values[i], prior[i]) && this.onPageForm() && lockedOnForm(p[slot]?.attributes?.LogicalName));
        const refusal = locked ? this.t("NoEdit", this.columnName(locked)) : disabled && this.t("Locked", this.columnName(disabled));
        if (refusal) {
            this.note(refusal);
            return false;
        }
        const outputs: IOutputs = {};
        s.slots.forEach((slot, i) => {
            const value = values[i];
            if (this.pending?.outputs[slot] !== undefined || !sameReference(value, this.bound[i]) || !sameReference(value, prior[i])) {
                outputs[slot] = value ? [value] : [];
            }
        });
        const previous = [...(this.pending?.previous ?? []), prior].slice(-echoDepth);
        this.cancelPending();
        this.pending = {
            values, outputs, previous,
            timer: window.setTimeout(() => {
                this.pending = undefined;
                this.unconfirmed = values;
                this.resync();
                this.note(this.t("HostChanged"));
            }, confirmWait),
        };
        if (this.message !== this.t("NotChecked") || !ordered.length) this.message = undefined;
        this.unconfirmed = undefined;
        this.summarize(ordered);
        this.render();
        this.notify();
        return true;
    }

    private summarize(refs: Reference[]): boolean {
        const property = this.context.parameters.summary, attributes = property?.attributes as { LogicalName?: string; MaxLength?: unknown } | undefined;
        if (!attributes?.LogicalName || property.security?.editable === false) return false;
        this.summaryDue = this.settings!.chipColumns.length > 0 && refs.some(ref => !this.extras.has(ref.id));
        const s = this.settings!, secured = this.resolved?.source.table.secured;
        const shown = (extra: string[] = []) => secured ? extra.filter((_, i) => !secured.has(s.chipColumns[i])) : [];
        const text = refs.map(ref => this.text(ref.name ?? "", shown(this.extras.get(ref.id)))).join("; ");
        const max = typeof attributes.MaxLength === "number" && attributes.MaxLength > 0 ? attributes.MaxLength : property.type === "Multiple" ? 1048576 : 4000;
        const cut = text.length > max ? text.slice(0, max - 1).replace(/[\uD800-\uDBFF]$/, "") + "…" : text;
        if (cut === this.summary) return false;
        this.summary = cut;
        return true;
    }

    private resync(): void {
        if (!this.pending && this.summary !== undefined && this.summarize(this.refs())) this.notify();
    }

    private reconcile(): void {
        if (this.unconfirmed && sameSlots(this.bound, this.unconfirmed)) {
            this.unconfirmed = undefined;
            if (this.message === this.t("HostChanged")) this.message = undefined;
        }
        const pending = this.pending;
        if (!pending) return;
        const incoming = this.bound;
        if (this.readOnly || this.settings!.slots.every((slot, i) => pending.outputs[slot] === undefined || sameReference(incoming[i], pending.values[i]))) {
            this.cancelPending();
        } else if (!incoming.every((value, i) =>
            sameReference(value, pending.values[i]) || pending.previous.some(snapshot => sameReference(value, snapshot[i])))) {
            this.cancelPending();
            this.message = this.t("HostChanged");
        }
    }

    private cancelPending(): void {
        window.clearTimeout(this.pending?.timer);
        this.pending = undefined;
    }

    private watchParent(): void {
        const s = this.settings!, key = this.parent?.id ?? "";
        const changed = this.lastParent !== undefined && this.lastParent !== key;
        if ((changed && !key) || !this.refs().length) this.dismiss("NotChecked");
        this.lastParent = key;
        this.due ||= changed;
        if (!this.due || this.readOnly) return;
        this.due = false;
        if (s.clearOnFilter && s.filterColumn && !s.problem) void this.dropUnmatched(s, key);
    }

    private async dropUnmatched(s: Settings, key: string, retry = false): Promise<void> {
        const id = ++this.checkId;
        this.unchecked = undefined;
        const refs = this.refs();
        if (!refs.length || !key) {
            if (!key && s.emptyFilterShowsNone) this.change([]);
            return this.dismiss("NotChecked");
        }
        const dropped = await this.source()
            .then(({ source }) => mismatched(this.context.webAPI, source.table, { column: s.filterColumn!, value: key }, refs.map(ref => ref.id)))
            .catch(() => undefined);
        if (this.destroyed || id !== this.checkId || this.settings?.key !== s.key || (this.parent?.id ?? "") !== key) return;
        if (!this.refs().length) return this.dismiss("NotChecked");
        if (!dropped) {
            if (!retry) this.note(this.t("NotChecked"));
            this.unchecked = key;
            return;
        }
        if (this.readOnly) {
            this.due = true;
            return;
        }
        this.dismiss("NotChecked");
        const kept = this.refs().filter(ref => !dropped.has(ref.id));
        if (kept.length !== this.refs().length) this.change(kept);
    }

    private async open(index: number, newWindow: boolean): Promise<void> {
        const s = this.settings, ref = this.refs()[index];
        if (!s || !ref || s.chipClick === "off") return;
        if (this.message !== this.t("NotChecked")) this.dismiss();
        const navigation = dialogs();
        try {
            if (s.chipClick === "dialog" && !newWindow && navigation) {
                await navigation.navigateTo({ pageType: "entityrecord", entityName: s.table, entityId: ref.id }, dialogOptions);
                forgetExtras(s.table);
                this.recentRows = undefined;
                this.extras.delete(ref.id);
                this.requested.delete(ref.id);
                if (this.summary !== undefined) this.summaryDue = true;
                this.render();
            } else {
                await this.context.navigation.openForm({ entityName: s.table, entityId: ref.id, openInNewWindow: newWindow || s.chipClick !== "same" });
            }
        } catch {
            if (!this.destroyed) this.note(this.t("OpenError"));
        }
    }

    private async addMatching(found: unknown, source: Source, key: string, failed: Key): Promise<void> {
        if (!this.filtered() && !this.blocked) return this.add(found);
        const ids = (Array.isArray(found) ? found as unknown[] : []).map(value => this.toReference(value)?.id).filter((id): id is string => !!id);
        for (let attempt = 0; ; attempt++) {
            if (this.blocked || !ids.length) return this.add([], ids.length > 0);
            const scope = this.scope(), scopeKey = JSON.stringify(scope);
            const rows = attempt < checkTries
                ? await Promise.resolve().then(() => findByIds(this.context.webAPI, this.scoped(source, scope), ids)).catch(() => undefined)
                : undefined;
            if (this.destroyed || this.settings?.key !== key) return;
            if (!rows) return this.note(this.t(failed));
            if (JSON.stringify(this.scope()) !== scopeKey) continue;
            rows.forEach(row => this.extras.set(row.id, row.extra));
            return this.add(rows.map(row => ({ id: row.id, name: row.name, entityType: source.table.name })), rows.length < ids.length);
        }
    }

    private create(term: string): Promise<void> {
        return this.exclusive("CreateError", async s => {
            const { source } = await this.source(), { table } = source;
            const how = s.newButton === "default" ? (table.quickCreate ? "quick" : "dialog") : s.newButton;
            const quick = how === "quick" && table.quickCreate;
            const data: Record<string, string> = {};
            if (term && quick) data[table.nameColumn] = term.slice(0, 100);
            if (s.filterColumn && this.parent) {
                data[s.filterColumn] = this.parent.id;
                data[`${s.filterColumn}name`] = this.parent.name ?? "";
                const typed = typedLookups.includes(table.types.get(s.filterColumn) ?? -1) || (table.targets.get(s.filterColumn)?.length ?? 0) > 1;
                if (typed) data[`${s.filterColumn}type`] = this.parent.entityType;
            }
            const navigation = dialogs();
            let saved: unknown;
            if (quick) {
                saved = (await this.context.navigation.openForm({ entityName: s.table, useQuickCreateForm: true }, data))?.savedEntityReference;
            } else if (how !== "window" && navigation) {
                saved = (await navigation.navigateTo({ pageType: "entityrecord", entityName: s.table, data }, dialogOptions))?.savedEntityReference;
            } else {
                await this.context.navigation.openForm({ entityName: s.table, openInNewWindow: true }, data);
            }
            this.recentRows = undefined;
            if (!this.destroyed && this.settings?.key === s.key) await this.addMatching(saved, source, s.key, "NotAdded");
        });
    }

    private advanced(): Promise<void> {
        return this.exclusive("AdvancedError", async s => {
            const { viewId, source } = await this.source();
            const filterXml = this.advancedFilter(), dialog = lookupDialog();
            if (filterXml === null) return;
            const options = {
                allowMultiSelect: this.limit() - this.refs().length > 1, defaultEntityType: s.table, entityTypes: [s.table],
                defaultViewId: viewId, viewIds: [viewId], searchText: "",
            } satisfies ComponentFramework.UtilityApi.LookupOptions & { searchText: string };
            const found = filterXml && dialog
                ? await dialog({ ...options, filters: [{ entityLogicalName: s.table, filterXml }], disableMru: true })
                : await this.context.utils.lookupObjects(options);
            if (!this.destroyed && this.settings?.key === s.key) await this.addMatching(found, source, s.key, "SearchError");
        });
    }

    private async exclusive(failed: Key, work: (s: Settings) => Promise<void>): Promise<void> {
        const s = this.settings;
        if (!s || this.readOnly || this.blocked || this.busy) return;
        this.busy = true;
        if (this.message !== this.t("NotChecked")) this.dismiss();
        try {
            await work(s);
        } catch {
            if (!this.destroyed) this.note(this.t(failed));
        } finally {
            this.busy = false;
        }
    }

    private note(text: string): void {
        if (this.message === text) {
            this.message = undefined;
            this.render();
        }
        this.message = text;
        this.render();
    }

    private dismiss(only?: Key): void {
        if (!this.message || (only && this.message !== this.t(only))) return;
        this.message = undefined;
        this.render();
    }
}
