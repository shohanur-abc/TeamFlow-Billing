export function requireRow<TRow>(row: TRow | undefined, entity: string): TRow {
    if (!row) throw new Error(`Database did not return the created ${entity}`);
    return row;
}
