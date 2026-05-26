from pydantic import BaseModel, EmailStr
from ..models.user import RoleEnum

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: RoleEnum = RoleEnum.USER
    team_id: int | None = None

class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: RoleEnum
    team_id: int | None = None
    class Config: from_attributes = True

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut
