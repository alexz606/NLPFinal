# spacy-expert memory
- T3 done: pipeline/spacy_features.py + entity_patterns.jsonl (21 ORTH token patterns, ids, case-sensitive) + tests (18 pass).
- Small model on inaugurals: mislabels Fellow-Citizens/Nation/Government as ORG, Normandy/Khe Sahn as PERSON; ruler can't delete, so ENTITY_BLOCKLIST (keys) in code.
- Ruler before ner; ent.ent_id_ set => source "ruler". Section counts in extract() = mentions (not distinct).
- Pipeline dir/tests may lack __init__.py; test inserts repo root in sys.path.
- Fix round: ruler cut to 7 patterns (united-states, god, the-lord, the-union, khe-sahn, normandy, reese-witherspoon); bare-token patterns clip longer names (South America, Soviet Union, Lord Nelson) so require context or drop. Evidence in pipeline/entity_patterns.md; regenerate with scratchpad ev.py-style compare (model-only vs ruler).
- Blocklist is now dict key->provenance; LABEL_OVERRIDES, KEY_ALIASES, ASPECT_BLOCKLIST in code. _clean_entity strips possessives/unbalanced brackets. Section counts use winning label. Sections sorted internally.
- Build can fail on curator's in-flight manifest schema (source field); test with a scratch script reading base build JSON text+sections instead.
