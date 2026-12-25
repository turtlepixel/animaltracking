# Movebank ingest

Turns a Movebank **Data Repository** DOI into Wanderling SQL: a `data_sources`
row, one `animals` row per tracked individual, and their `journey_points` —
with **real coordinates** pulled straight from the study CSV.

```
node ingest-movebank.mjs <doi> --species <species-uuid> [options]
```

The tool verifies the license via the DSpace REST API and **refuses CC-BY-NC**
(non-commercial) data. CC0 needs no attribution; CC-BY stores the required
citation in `data_sources.attribution_text` (rendered in-app).

### Typical flow

1. Find the individuals: `node ingest-movebank.mjs <doi> --list-individuals`
2. Pick one (usually the most fixes) and generate SQL:
   ```
   node ingest-movebank.mjs <doi> \
     --species <uuid> --name <local-id> --rename <local-id>=Luna \
     --rarity rare --max-points 200 --category land
   ```
3. The species row (editorial content: facts, threats, IUCN, habitat) is
   authored by hand — the tool only references an existing `species.id`.
4. Fold the generated `out/*.sql` into a numbered migration and apply.

`.cache/` (downloaded CSVs) and `out/` (generated SQL) are gitignored — the SQL
of record lives in `supabase/migrations/`.

### Pick a *continuous* individual, not just the one with the most fixes

Thinning can't create straight-line "teleports" — but a raw track with a long
silent gap (tag dropped signal, or a multi-year bird whose annual migrations
have gaps) will draw a straight line across that gap on the journey map. Always
sanity-check the **max single-step distance** after generating, and prefer an
individual whose raw consecutive-fix gaps stay small over a single clean
journey. Long multi-year tracks (e.g. a 5-year osprey with 9 round trips) look
worse than one tidy migration even though the total km is "real". For the launch
roster the osprey/vulture were switched to continuous individuals (os_86, Prado)
for exactly this reason.

### Verified datasets (PROJECT_SPEC §4, all CC0)

| Animal | DOI |
|---|---|
| Humpback whale | 10.5441/001/1.294 ✅ proven |
| Galápagos tortoise | 10.5441/001/1.2cp86266 |
| White stork | 10.5441/001/1.ck04mn78_2 |
| African elephant | 10.5441/001/1.403h24q5 |
| Loggerhead sea turtle | 10.5441/001/1.1f1h87r8 |
| Osprey | 10.5441/001/1.sv6335t3 |
| Gray wolf | 10.5441/001/1.7vr1k987 |
| Turkey vulture | 10.5441/001/1.46ft1k05 |
