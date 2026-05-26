from pydantic import BaseModel

class TeamIn(BaseModel):
    name: str

class TeamOut(BaseModel):
    id: int
    name: str
    class Config: from_attributes = True

class ProjectIn(BaseModel):
    name: str
    description: str = ""
    team_id: int

class ProjectOut(BaseModel):
    id: int
    name: str
    description: str
    team_id: int
    class Config: from_attributes = True

class AssignUserIn(BaseModel):
    user_id: int
    team_id: int

class AssignProjectIn(BaseModel):
    project_id: int
    user_id: int
