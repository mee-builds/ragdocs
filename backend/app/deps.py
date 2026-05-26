from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session
from .database import get_db
from .models import User, Project, RoleEnum
from .utils.security import decode_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    cred_exc = HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    try:
        payload = decode_token(token)
        email: str = payload.get("sub")
        if not email:
            raise cred_exc
    except Exception:
        raise cred_exc
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise cred_exc
    return user

def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != RoleEnum.ADMIN:
        raise HTTPException(403, "Admin only")
    return user

def require_admin_or_tl(user: User = Depends(get_current_user)) -> User:
    if user.role not in (RoleEnum.ADMIN, RoleEnum.TL):
        raise HTTPException(403, "Admin or Team Lead only")
    return user

def allowed_project_ids(user: User, db: Session) -> list[int]:
    """Compute set of project IDs the user can access. Enforced BEFORE retrieval."""
    if user.role == RoleEnum.ADMIN:
        return [p.id for p in db.query(Project.id).all()]
    if user.role == RoleEnum.TL:
        if not user.team_id:
            return []
        return [p.id for p in db.query(Project.id).filter(Project.team_id == user.team_id).all()]
    # USER: only explicitly assigned projects
    return [p.id for p in user.__dict__.get("assigned_projects", [])] if False else \
        [p.id for p in db.query(Project).join(Project.assigned_users).filter(User.id == user.id).all()]
