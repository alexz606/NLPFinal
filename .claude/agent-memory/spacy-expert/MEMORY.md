# spacy-expert memory
- T3 done: pipeline/spacy_features.py + entity_patterns.jsonl (21 ORTH token patterns, ids, case-sensitive) + tests (18 pass).
- Small model on inaugurals: mislabels Fellow-Citizens/Nation/Government as ORG, Normandy/Khe Sahn as PERSON; ruler can't delete, so ENTITY_BLOCKLIST (keys) in code.
- Ruler before ner; ent.ent_id_ set => source "ruler". Section counts in extract() = mentions (not distinct).
- Pipeline dir/tests may lack __init__.py; test inserts repo root in sys.path.
