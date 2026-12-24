"""Versioned roadmap templates, shared by learners through the application API."""
import json
from functools import lru_cache
from pathlib import Path

TEMPLATE_FILE = Path(__file__).with_name('data') / 'pythagore_template.json'


@lru_cache(maxsize=1)
def pythagore_seed():
    with TEMPLATE_FILE.open(encoding='utf-8') as file:
        return json.load(file)


def initialize_templates(db, postgres: bool):
    if postgres:
        db.execute('SELECT pg_advisory_xact_lock(?)', (531023817,))
    payload_type = 'JSONB' if postgres else 'TEXT'
    db.execute(f"""CREATE TABLE IF NOT EXISTS roadmap_templates (
        id TEXT NOT NULL,
        version INTEGER NOT NULL CHECK(version > 0),
        schema_version INTEGER NOT NULL CHECK(schema_version > 0),
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        grade INTEGER,
        goal TEXT NOT NULL,
        knowledge_instruction {payload_type} NOT NULL,
        default_adaptive_instruction {payload_type} NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY(id, version)
    )""")
    seed = pythagore_seed()
    if db.execute('SELECT 1 FROM roadmap_templates WHERE id=? AND version=?',
                  (seed['id'],seed['version'])).fetchone():
        return
    if postgres:
        # Teachers and students use the application's authenticated backend.
        db.execute('ALTER TABLE roadmap_templates ENABLE ROW LEVEL SECURITY')
        for role in ('anon', 'authenticated'):
            if db.execute('SELECT 1 FROM pg_roles WHERE rolname=?', (role,)).fetchone():
                db.execute(f'REVOKE ALL ON roadmap_templates FROM {role}')
    # Existing published versions are immutable; deploy a new version for edits.
    json_value = 'CAST(? AS JSONB)' if postgres else '?'
    db.execute(f"""INSERT INTO roadmap_templates (
        id, version, schema_version, title, subject, grade, goal,
        knowledge_instruction, default_adaptive_instruction
    ) VALUES (?, ?, ?, ?, ?, ?, ?, {json_value}, {json_value})
    ON CONFLICT (id, version) DO NOTHING""", (
        seed['id'], seed['version'], seed['schema_version'], seed['title'],
        seed['subject'], seed['grade'], seed['goal'],
        json.dumps(seed['knowledge_instruction'], ensure_ascii=False),
        json.dumps(seed['default_adaptive_instruction'], ensure_ascii=False),
    ))


def get_template(db, template_id: str, version: int | None = None):
    if version is None:
        row = db.execute(
            'SELECT * FROM roadmap_templates WHERE id=? ORDER BY version DESC LIMIT 1',
            (template_id,),
        ).fetchone()
    else:
        row = db.execute(
            'SELECT * FROM roadmap_templates WHERE id=? AND version=?',
            (template_id, version),
        ).fetchone()
    if row is None:
        return None
    template = dict(row)
    for field in ('knowledge_instruction', 'default_adaptive_instruction'):
        if isinstance(template[field], str):
            template[field] = json.loads(template[field])
    return template
