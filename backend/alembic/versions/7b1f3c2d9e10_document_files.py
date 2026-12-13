"""document_files: a database copy of each original upload

Revision ID: 7b1f3c2d9e10
Revises: cea72e2267bf
Create Date: 2026-12-13 15:40:00

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = '7b1f3c2d9e10'
down_revision: Union[str, None] = 'cea72e2267bf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'document_files',
        sa.Column('document_id', sa.Uuid(), sa.ForeignKey('documents.id', ondelete='CASCADE'), primary_key=True),
        sa.Column('data', sa.LargeBinary(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table('document_files')
