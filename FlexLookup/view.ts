import { Page, Reference, Result, Row } from "./data";
import { Settings } from "./settings";
import { Translate } from "./strings";

export interface Item {
    ref: Reference;
    text: string;
}

export interface Model {
    settings: Settings;
    items: Item[];
    max: number;
    limit: number;
    min: number;
    readOnly: boolean;
    label: string;
    column: string;
    plural: string;
    minChars: number;
    delay: number;
    canCreate: boolean;
    canAdvanced: boolean;
    recent: boolean;
    blocked?: string;
    source: string;
    message?: string;
    dismissable?: boolean;
    rtl: boolean;
    table: string;
    iconVector?: string;
    t: Translate;
}

export interface Actions {
    search(term: string, page?: Page, count?: number): Promise<Result>;
    recent(): Promise<Row[]>;
    text(row: Row): string;
    pick(row: Row): void;
    toggle(row: Row): void;
    remove(index: number): void;
    clear(): void;
    open(index: number, newWindow: boolean): void;
    create(term: string): Promise<void>;
    advanced(): Promise<void>;
    dismiss(): void;
}

export interface View {
    update(model: Model): void;
    destroy(): void;
}

export const pageRun = 10;

export function modelKey(model: Model): string {
    return JSON.stringify([
        model.settings.key, model.items.map(item => [item.ref.id, item.text]), model.max, model.limit, model.min, model.readOnly,
        model.label, model.column, model.plural, model.canCreate, model.canAdvanced, model.recent, model.blocked, model.source, model.message, model.dismissable, model.rtl, model.iconVector,
    ]);
}

export function selectedText(model: Model): string {
    const count = model.items.length;
    return count > model.limit ? model.t("SelectedCount", count) : model.t(count < 2 ? "SelectedOne" : "Selected", count, model.limit);
}

export function sameRow(item: Item, row: Row): boolean {
    return item.ref.id.toLowerCase() === row.id;
}
