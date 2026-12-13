"""The original file comes back from the database when the disk copy is gone."""
from pathlib import Path

from app.db.models import Document, DocumentFile
from app.services.storage import read_document_bytes


def test_missing_disk_file_is_restored_from_database(db, tmp_path):
    doc = Document(filename='a.csv', size_bytes=3, sha256='f' * 64,
                   storage_path=str(tmp_path / 'gone' / 'file'), status='queued')
    db.add(doc)
    db.flush()
    db.add(DocumentFile(document_id=doc.id, data=b'a,b'))
    db.flush()

    assert read_document_bytes(db, doc) == b'a,b'
    assert Path(doc.storage_path).read_bytes() == b'a,b'     # written back for the next read
