import os, tempfile
from langchain_community.document_loaders import PyPDFLoader, Docx2txtLoader, TextLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from sqlalchemy.orm import Session
from ..models import Document, DocumentChunk, Project
from .faiss_store import store

splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)

def _load(path: str, ext: str) -> str:
    ext = ext.lower()
    if ext == ".pdf":
        docs = PyPDFLoader(path).load()
    elif ext == ".docx":
        docs = Docx2txtLoader(path).load()
    elif ext == ".txt":
        docs = TextLoader(path, encoding="utf-8").load()
    else:
        raise ValueError(f"Unsupported file type: {ext}")
    return "\n".join(d.page_content for d in docs)

def ingest_file(db: Session, file_bytes: bytes, filename: str, project_id: int, user_id: int) -> Document:
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise ValueError("Project not found")

    ext = os.path.splitext(filename)[1]
    with tempfile.NamedTemporaryFile(delete=False, suffix=ext) as tmp:
        tmp.write(file_bytes)
        tmp_path = tmp.name
    try:
        text = _load(tmp_path, ext)
    finally:
        os.unlink(tmp_path)

    chunks = splitter.split_text(text)
    if not chunks:
        raise ValueError("No extractable text")

    doc = Document(filename=filename, project_id=project_id, uploaded_by=user_id)
    db.add(doc); db.commit(); db.refresh(doc)

    metas = []
    for i, c in enumerate(chunks):
        db.add(DocumentChunk(
            chunk_id=i, document_id=doc.id,
            project_id=project_id, team_id=project.team_id, text=c,
        ))
        metas.append({
            "document_id": doc.id, "chunk_id": i,
            "project_id": project_id, "team_id": project.team_id,
            "filename": filename, "text": c,
        })
    db.commit()
    store.add(chunks, metas)
    return doc
