"""Small, parameterized SQLite data layer. One connection per transaction."""
import os
import sqlite3
from contextlib import contextmanager
from . import config
from .roadmaps import initialize_templates
from .student_roadmaps import initialize_student_roadmaps

USE_POSTGRES = os.getenv('DB_BACKEND') == 'postgres'
CHAT_ORDER_COLUMN = 'message_order' if USE_POSTGRES else 'rowid'


class PostgresConnection:
    def __init__(self, conn):
        self.conn = conn

    def execute(self, sql, params=()):
        return self.conn.execute(sql.replace('?', '%s'), params)

SCHEMA = '''
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
 password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('student','teacher')),
 grade INTEGER, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS student_profiles (
 user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 profile_text TEXT NOT NULL DEFAULT '',
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS classrooms (
 id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES users(id),
 title TEXT NOT NULL, grade INTEGER NOT NULL, join_code TEXT NOT NULL UNIQUE,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS enrollments (
 classroom_id TEXT NOT NULL REFERENCES classrooms(id) ON DELETE CASCADE,
 student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY(classroom_id,student_id)
);
CREATE TABLE IF NOT EXISTS files (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id),
 filename TEXT NOT NULL, mime TEXT NOT NULL, kind TEXT NOT NULL,
 extracted TEXT, size INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS chat_messages (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
 role TEXT NOT NULL CHECK(role IN ('user','assistant')),
 content TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS learning_profile_events (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 message_id TEXT NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
 card_index INTEGER NOT NULL,
 PRIMARY KEY(user_id,message_id,card_index)
);
CREATE TABLE IF NOT EXISTS favorites (
    owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    domain TEXT NOT NULL CHECK (domain IN ('physics', 'chemistry')),
    item_id TEXT NOT NULL,
    PRIMARY KEY (owner_id, domain, item_id)
);
CREATE TABLE IF NOT EXISTS saved_models (
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES users(id),
 title TEXT NOT NULL, kind TEXT NOT NULL, data_json TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS exams (
 id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES users(id),
 classroom_id TEXT REFERENCES classrooms(id), title TEXT NOT NULL,
 subject TEXT NOT NULL, grade INTEGER NOT NULL, duration_minutes INTEGER NOT NULL,
 questions_json TEXT NOT NULL, access_code TEXT UNIQUE,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','closed')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS attempts (
 id TEXT PRIMARY KEY, exam_id TEXT NOT NULL REFERENCES exams(id),
 student_id TEXT NOT NULL REFERENCES users(id), answers_json TEXT NOT NULL DEFAULT '{}',
 status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','submitted')),
 started_at INTEGER NOT NULL, submitted_at INTEGER,
 auto_score REAL, final_score REAL, feedback TEXT,
 UNIQUE(exam_id,student_id)
);
CREATE TABLE IF NOT EXISTS exam_events (
 id TEXT PRIMARY KEY, attempt_id TEXT NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
 event_type TEXT NOT NULL, occurred_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS ai_usage (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, used_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user ON ai_usage(user_id,kind,used_at);
CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_messages(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_exam_teacher ON exams(teacher_id);
CREATE INDEX IF NOT EXISTS idx_attempt_exam ON attempts(exam_id);
'''

@contextmanager
def connection():
    if USE_POSTGRES:
        import psycopg
        from psycopg.rows import dict_row

        with psycopg.connect(
            os.environ['DATABASE_URL'],
            connect_timeout=5,
            sslmode='require',
            prepare_threshold=None,
            row_factory=dict_row,
        ) as conn:
            yield PostgresConnection(conn)
        return
     
    conn = sqlite3.connect(config.DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    conn.execute('PRAGMA busy_timeout = 10000')
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def init_db():
    if USE_POSTGRES:
        with connection() as db:
            db.execute('ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS file_id TEXT REFERENCES files(id) ON DELETE SET NULL')
            db.execute('ALTER TABLE files ADD COLUMN IF NOT EXISTS chat_upload INTEGER NOT NULL DEFAULT 0')
            db.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS ui_language TEXT NOT NULL DEFAULT 'vi'")
            db.execute("""CREATE TABLE IF NOT EXISTS student_profiles (
                user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                profile_text TEXT NOT NULL DEFAULT '',
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )""")
            db.execute("""CREATE TABLE IF NOT EXISTS learning_profile_events (
                user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                message_id TEXT NOT NULL REFERENCES chat_messages(id) ON DELETE CASCADE,
                card_index INTEGER NOT NULL,
                PRIMARY KEY(user_id,message_id,card_index)
            )""")
            initialize_templates(db, postgres=True)
            initialize_student_roadmaps(db, postgres=True)
        return
    with connection() as db:
        db.executescript(SCHEMA)
        columns = {row['name'] for row in db.execute('PRAGMA table_info(chat_messages)')}
        if 'file_id' not in columns:
            db.execute('ALTER TABLE chat_messages ADD COLUMN file_id TEXT REFERENCES files(id) ON DELETE SET NULL')
        file_columns = {row['name'] for row in db.execute('PRAGMA table_info(files)')}
        if 'chat_upload' not in file_columns:
            db.execute('ALTER TABLE files ADD COLUMN chat_upload INTEGER NOT NULL DEFAULT 0')
        user_columns = {row['name'] for row in db.execute('PRAGMA table_info(users)')}
        if 'ui_language' not in user_columns:
            db.execute("ALTER TABLE users ADD COLUMN ui_language TEXT NOT NULL DEFAULT 'vi'")
        initialize_templates(db, postgres=False)
        initialize_student_roadmaps(db, postgres=False)

