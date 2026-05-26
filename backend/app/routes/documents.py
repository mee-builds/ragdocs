import os
import io
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_user, require_admin_or_tl, allowed_project_ids
from ..models import User, Document, Project, RoleEnum
from ..schemas import DocumentOut
from ..rag.ingest import ingest_file

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_EXT = {".pdf", ".docx", ".txt"}

CONTENT_TYPE_MAP = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain",
}

@router.post("/upload", response_model=DocumentOut)
async def upload(
    project_id: int = Form(...), 
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_admin_or_tl)
):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, "Only PDF, DOCX, TXT supported")
        
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(404, "Project not found")
        
    if user.role == RoleEnum.TL and project.team_id != user.team_id:
        raise HTTPException(403, "Cannot upload to a project outside your team")
        
    data = await file.read()
    try:
        doc = ingest_file(db, data, file.filename, project_id, user.id)
    except Exception as e:
        import traceback
        traceback.print_exc()
        print("REAL ERROR:", repr(e))
        raise HTTPException(400, f"Ingest failed: {str(e)}")
    
    return doc

@router.get("", response_model=list[DocumentOut])
def list_docs(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ids = allowed_project_ids(user, db)
    if not ids: 
        return []
    return db.query(Document).filter(Document.project_id.in_(ids)).all()

@router.get("/{doc_id}", response_model=DocumentOut)
def get_doc(doc_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    d = db.query(Document).filter(Document.id == doc_id).first()
    if not d: 
        raise HTTPException(404, "Not found")
    if d.project_id not in allowed_project_ids(user, db):
        raise HTTPException(403, "Forbidden")
    return d

@router.get("/download/{doc_id}")
def download_doc(
    doc_id: int, 
    db: Session = Depends(get_db), 
    user: User = Depends(get_current_user)
):
    d = db.query(Document).filter(Document.id == doc_id).first()
    if not d: 
        raise HTTPException(404, "Document entry not found")
        
    if d.project_id not in allowed_project_ids(user, db):
        raise HTTPException(403, "Access forbidden")

    # Dynamic fallback checks to capture data across variations of SQLAlchemy models
    file_bytes = getattr(d, "file_data", None) or getattr(d, "content", None) or getattr(d, "data", None)
    
    if not file_bytes:
        raise HTTPException(400, "The requested file entry has no binary payload data stored in the database.")

    ext = os.path.splitext(d.filename)[1].lower()
    media_type = CONTENT_TYPE_MAP.get(ext, "application/octet-stream")

    return StreamingResponse(
        io.BytesIO(file_bytes),
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{d.filename}"',
            "Access-Control-Expose-Headers": "Content-Disposition"
        }
    )

@router.delete("/{doc_id}")
def delete_doc(
    doc_id: int, 
    db: Session = Depends(get_db), 
    user: User = Depends(require_admin_or_tl)
):
    d = db.query(Document).filter(Document.id == doc_id).first()
    if not d: 
        raise HTTPException(404, "Document entry not found")

    if user.role == RoleEnum.TL:
        project = db.query(Project).filter(Project.id == d.project_id).first()
        if not project or project.team_id != user.team_id:
            raise HTTPException(403, "Cannot delete documents outside your team assignment")

    try:
        db.delete(d)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(500, f"Database delete operation failed: {str(e)}")

    return {"detail": "Document successfully deleted"}