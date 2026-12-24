"""Private roadmap instances and their shared, ordered conversation."""

import json
from typing import Literal

from .roadmap_schema import AdaptiveInstruction, RoadmapCreationRequest, VerifiedRoadmap
from .roadmaps import get_template


def initialize_student_roadmaps(db, postgres: bool):
    # Called in the same transaction as initialize_templates and covered by its lock.
    payload_type = 'JSONB' if postgres else 'TEXT'
    message_order = 'BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY' if postgres else 'INTEGER PRIMARY KEY'
    db.execute(f"""CREATE TABLE IF NOT EXISTS student_roadmaps (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        template_id TEXT,
        template_version INTEGER,
        schema_version INTEGER NOT NULL CHECK(schema_version > 0),
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        grade INTEGER,
        goal TEXT NOT NULL,
        creation_request {payload_type},
        knowledge_instruction {payload_type},
        adaptive_instruction {payload_type} NOT NULL,
        completed_objective_ids {payload_type} NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(template_id, template_version) REFERENCES roadmap_templates(id, version),
        UNIQUE(owner_id, template_id),
        CHECK (
            (template_id IS NOT NULL AND template_version IS NOT NULL AND knowledge_instruction IS NULL AND creation_request IS NULL)
            OR
            (template_id IS NULL AND template_version IS NULL AND knowledge_instruction IS NOT NULL AND creation_request IS NOT NULL)
        )
    )""")
    db.execute(f"""CREATE TABLE IF NOT EXISTS roadmap_messages (
        message_order {message_order},
        roadmap_id TEXT NOT NULL REFERENCES student_roadmaps(id) ON DELETE CASCADE,
        id TEXT NOT NULL,
        objective_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
        content TEXT NOT NULL CHECK(length(trim(content)) > 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(roadmap_id, id)
    )""")
    db.execute(f"""CREATE TABLE IF NOT EXISTS roadmap_generation_jobs (
        id TEXT PRIMARY KEY NOT NULL,
        owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        grade INTEGER,
        request_json {payload_type} NOT NULL,
        checkpoint {payload_type} NOT NULL,
        status TEXT NOT NULL CHECK(status IN ('active','failed','complete')),
        error TEXT,
        retryable INTEGER NOT NULL DEFAULT 1,
        lease_until BIGINT NOT NULL DEFAULT 0,
        lease_token TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )""")
    db.execute("""CREATE UNIQUE INDEX IF NOT EXISTS idx_roadmap_one_active_job
        ON roadmap_generation_jobs(owner_id) WHERE status='active'""")
    db.execute('CREATE INDEX IF NOT EXISTS idx_student_roadmaps_owner ON student_roadmaps(owner_id, created_at, id)')
    db.execute('CREATE INDEX IF NOT EXISTS idx_roadmap_messages_order ON roadmap_messages(roadmap_id, message_order)')
    if postgres:
        roles = [
            role for role in ('anon', 'authenticated')
            if db.execute('SELECT 1 FROM pg_roles WHERE rolname=?', (role,)).fetchone()
        ]
        for table in ('student_roadmaps', 'roadmap_messages', 'roadmap_generation_jobs'):
            db.execute(f'ALTER TABLE {table} ENABLE ROW LEVEL SECURITY')
            db.execute(f'REVOKE ALL ON {table} FROM PUBLIC')
            for role in roles:
                db.execute(f'REVOKE ALL ON {table} FROM {role}')


def decode_row(row, *fields):
    result = dict(row)
    for field in fields:
        if isinstance(result[field], str):
            result[field] = json.loads(result[field])
    return result


def get_student_roadmap(db, owner_id: str, roadmap_id: str):
    row = db.execute(
        'SELECT * FROM student_roadmaps WHERE owner_id=? AND id=?', (owner_id, roadmap_id),
    ).fetchone()
    if row is None:
        return None
    roadmap = decode_row(row, 'knowledge_instruction', 'adaptive_instruction',
                         'completed_objective_ids', 'creation_request')
    if roadmap['template_id'] is not None:
        template = get_template(db, roadmap['template_id'], roadmap['template_version'])
        roadmap['knowledge_instruction'] = template['knowledge_instruction']
    return roadmap


def list_student_roadmaps(db, owner_id: str, postgres: bool = False):
    content = 'COALESCE(sr.knowledge_instruction, rt.knowledge_instruction)'
    count = f"jsonb_array_length({content}->'objectives')" if postgres else f"json_array_length({content}, '$.objectives')"
    rows = db.execute(
        f"""SELECT sr.id, sr.template_id, sr.template_version, sr.title, sr.subject, sr.grade, sr.goal,
            sr.completed_objective_ids, sr.created_at, sr.updated_at, {count} AS objective_count
            FROM student_roadmaps AS sr LEFT JOIN roadmap_templates AS rt
            ON rt.id=sr.template_id AND rt.version=sr.template_version
            WHERE sr.owner_id=? ORDER BY sr.created_at DESC, sr.id""",
        (owner_id,),
    ).fetchall()
    return [decode_row(row, 'completed_objective_ids') for row in rows]


def create_student_roadmap(
    db, postgres: bool, owner_id: str, roadmap_id: str, *,
    generated: VerifiedRoadmap | None = None,
    creation_request: RoadmapCreationRequest | None = None,
    template_id: str | None = None,
    template_version: int | None = None,
):
    """Internal write path. The generator must verify the content before publishing."""
    if template_id is not None:
        if generated is not None or creation_request is not None:
            raise ValueError('A template instance cannot also contain generated content')
        source = get_template(db, template_id, template_version)
        if source is None:
            raise ValueError('Unknown roadmap template version')
        template_version = source['version']
        knowledge = None
        adaptive = AdaptiveInstruction.model_validate(source['default_adaptive_instruction'])
    else:
        if not isinstance(generated, VerifiedRoadmap) or creation_request is None or template_version is not None:
            raise ValueError('Personal content requires the verified roadmap and creation request')
        source = generated.model_dump(mode='json', exclude_none=True)
        knowledge = json.dumps(source['knowledge_instruction'], ensure_ascii=False)
        preferences = creation_request.preferences.strip()
        adaptive = AdaptiveInstruction(learning_preferences=[preferences] if preferences else [])

    field = 'CAST(? AS JSONB)' if postgres else '?'
    db.execute(f"""INSERT INTO student_roadmaps (
        id, owner_id, template_id, template_version, schema_version, title, subject, grade, goal,
        creation_request, knowledge_instruction, adaptive_instruction, completed_objective_ids
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, {field}, {field}, {field}, {field})
    ON CONFLICT DO NOTHING""", (
        roadmap_id, owner_id, template_id, template_version, source['schema_version'],
        source['title'], source['subject'], source.get('grade'), source['goal'],
        creation_request.model_dump_json() if creation_request else None, knowledge,
        adaptive.model_dump_json(), '[]',
    ))
    if template_id is not None:
        row = db.execute(
            'SELECT id FROM student_roadmaps WHERE owner_id=? AND template_id=?', (owner_id, template_id),
        ).fetchone()
        if row is None:
            raise ValueError('Roadmap ID unavailable')
        roadmap_id = row['id']
    roadmap = get_student_roadmap(db, owner_id, roadmap_id)
    if roadmap is None or roadmap['template_id'] != template_id:
        raise ValueError('Roadmap ID unavailable')
    if creation_request is not None and roadmap['creation_request'] != creation_request.model_dump(mode='json'):
        raise ValueError('Roadmap ID already belongs to a different request')
    return roadmap


def update_roadmap_progress(db, postgres: bool, owner_id: str, roadmap_id: str, completed_ids: list[str]):
    roadmap = get_student_roadmap(db, owner_id, roadmap_id)
    if roadmap is None:
        return None
    requested = set(completed_ids)
    completed = set()
    ordered = []
    for objective in roadmap['knowledge_instruction']['objectives']:
        if objective['id'] in requested and set(objective['unlock_after']) <= completed:
            completed.add(objective['id'])
            ordered.append(objective['id'])
    if completed != requested:
        raise ValueError('Unknown objective or unmet completion requirements')
    field = 'CAST(? AS JSONB)' if postgres else '?'
    db.execute(f"""UPDATE student_roadmaps SET completed_objective_ids={field}, updated_at=CURRENT_TIMESTAMP
        WHERE id=? AND owner_id=?""", (json.dumps(ordered), roadmap_id, owner_id))
    return ordered


def append_roadmap_message(
    db, owner_id: str, roadmap_id: str, message_id: str, objective_id: str,
    role: Literal['user', 'assistant'], content: str,
):
    roadmap = get_student_roadmap(db, owner_id, roadmap_id)
    if roadmap is None:
        return False
    if not any(objective['id'] == objective_id for objective in roadmap['knowledge_instruction']['objectives']):
        raise ValueError('Unknown roadmap objective')
    db.execute("""INSERT INTO roadmap_messages(roadmap_id, id, objective_id, role, content)
        VALUES (?, ?, ?, ?, ?) ON CONFLICT(roadmap_id, id) DO NOTHING""",
        (roadmap_id, message_id, objective_id, role, content))
    return True


def list_roadmap_messages(db, owner_id: str, roadmap_id: str):
    if not db.execute(
        'SELECT 1 FROM student_roadmaps WHERE id=? AND owner_id=?', (roadmap_id, owner_id),
    ).fetchone():
        return None
    rows = db.execute("""SELECT m.id, m.objective_id, m.role, m.content, m.created_at
        FROM roadmap_messages m JOIN student_roadmaps sr ON sr.id=m.roadmap_id
        WHERE sr.id=? AND sr.owner_id=? ORDER BY m.message_order""", (roadmap_id, owner_id)).fetchall()
    return [dict(row) for row in rows]
