from datetime import datetime
from pydantic import BaseModel

class DocumentOut(BaseModel):
    id: int
    filename: str
    project_id: int
    uploaded_by: int
    upload_time: datetime
    class Config: from_attributes = True
