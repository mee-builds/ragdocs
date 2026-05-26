from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import User, RoleEnum
from ..schemas import LoginIn, TokenOut, UserOut, RegisterIn
from ..utils.security import verify_password, hash_password, create_access_token
from ..deps import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

@router.post("/login", response_model=TokenOut)
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Incorrect email or password")
    token = create_access_token(user.email)
    return TokenOut(access_token=token, user=UserOut.model_validate(user))

@router.post("/register", response_model=UserOut)
def register(data: RegisterIn, db: Session = Depends(get_db)):
    # public self-register creates a basic USER. Admin-created users use /admin/users.
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "Email already registered")
    u = User(name=data.name, email=data.email, hashed_password=hash_password(data.password),
             role=RoleEnum.USER, team_id=None)
    db.add(u); db.commit(); db.refresh(u)
    return u

@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user
