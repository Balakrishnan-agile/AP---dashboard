"""block truncate on audit log

Revision ID: 85f7043a05c9
Revises: 6cb56c3546a5
Create Date: 2026-12-18 08:25:11.336052

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '85f7043a05c9'
down_revision: Union[str, Sequence[str], None] = '6cb56c3546a5'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        CREATE OR REPLACE FUNCTION block_audit_truncate() RETURNS trigger AS $$
        BEGIN
            RAISE EXCEPTION 'audit_log cannot be truncated';
        END;
        $$ LANGUAGE plpgsql;
    """)
    op.execute("""
        CREATE TRIGGER audit_log_no_truncate
        BEFORE TRUNCATE ON audit_log
        FOR EACH STATEMENT EXECUTE FUNCTION block_audit_truncate();
    """)


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS audit_log_no_truncate ON audit_log;")
    op.execute("DROP FUNCTION IF EXISTS block_audit_truncate();")