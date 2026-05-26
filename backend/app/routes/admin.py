from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import require_admin, require_admin_or_tl, get_current_user
from ..models import User, Team, Project, RoleEnum
from ..schemas import (TeamIn, TeamOut, ProjectIn, ProjectOut,
                       AssignUserIn, AssignProjectIn, RegisterIn, UserOut)
from ..utils.security import hash_password

router = APIRouter(tags=["admin"])

# ---- Teams ----
@router.post("/teams", response_model=TeamOut)
def create_team(data: TeamIn, db: Session = Depends(get_db), _=Depends(require_admin)):
    if db.query(Team).filter(Team.name == data.name).first():
        raise HTTPException(400, "Team exists")
    t = Team(name=data.name); db.add(t); db.commit(); db.refresh(t); return t

@router.get("/teams", response_model=list[TeamOut])
def list_teams(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role == RoleEnum.ADMIN:
        return db.query(Team).all()
    if user.role == RoleEnum.TL and user.team_id:
        return db.query(Team).filter(Team.id == user.team_id).all()
    return []

# ---- Projects ----
@router.post("/projects", response_model=ProjectOut)
def create_project(data: ProjectIn, db: Session = Depends(get_db),
                   user: User = Depends(require_admin_or_tl)):
    if user.role == RoleEnum.TL and data.team_id != user.team_id:
        raise HTTPException(403, "TL can only create projects in own team")
    if not db.query(Team).filter(Team.id == data.team_id).first():
        raise HTTPException(404, "Team not found")
    p = Project(**data.model_dump()); db.add(p); db.commit(); db.refresh(p); return p

@router.get("/projects", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    q = db.query(Project)
    if user.role == RoleEnum.ADMIN:
        return q.all()
    if user.role == RoleEnum.TL:
        return q.filter(Project.team_id == user.team_id).all() if user.team_id else []
    # USER
    return db.query(Project).join(Project.assigned_users).filter(User.id == user.id).all()

# ---- Users ----
@router.post("/users", response_model=UserOut)
def create_user(data: RegisterIn, db: Session = Depends(get_db), _=Depends(require_admin)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email taken")
    u = User(name=data.name, email=data.email, role=data.role, team_id=data.team_id,
             hashed_password=hash_password(data.password))
    db.add(u); db.commit(); db.refresh(u); return u

@router.get("/users", response_model=list[UserOut])
def list_users(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if user.role == RoleEnum.ADMIN:
        return db.query(User).all()
    if user.role == RoleEnum.TL and user.team_id:
        return db.query(User).filter(User.team_id == user.team_id).all()
    return [user]

# ---- Assignments ----
@router.post("/assign-user")
def assign_user(data: AssignUserIn, db: Session = Depends(get_db),
                actor: User = Depends(require_admin_or_tl)):
    if actor.role == RoleEnum.TL and data.team_id != actor.team_id:
        raise HTTPException(403, "TL can only add users to own team")
    u = db.query(User).filter(User.id == data.user_id).first()
    if not u: raise HTTPException(404, "User not found")
    u.team_id = data.team_id; db.commit(); return {"ok": True}

@router.post("/assign-project")
def assign_project(data: AssignProjectIn, db: Session = Depends(get_db),
                   actor: User = Depends(require_admin_or_tl)):
    p = db.query(Project).filter(Project.id == data.project_id).first()
    u = db.query(User).filter(User.id == data.user_id).first()
    if not p or not u: raise HTTPException(404, "Not found")
    if actor.role == RoleEnum.TL and p.team_id != actor.team_id:
        raise HTTPException(403, "TL can only assign own-team projects")
    if u not in p.assigned_users:
        p.assigned_users.append(u); db.commit()
    return {"ok": True}
