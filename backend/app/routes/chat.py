from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_user, allowed_project_ids
from ..models import User
from ..schemas import ChatIn, ChatOut
from ..rag.chain import answer

router = APIRouter(prefix="/chat", tags=["chat"])

@router.post("", response_model=ChatOut)
def chat(data: ChatIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    ids = allowed_project_ids(user, db)
    result = answer(data.question, ids)
    return result
