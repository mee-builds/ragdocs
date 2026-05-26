from pydantic import BaseModel

class ChatIn(BaseModel):
    question: str

class Source(BaseModel):
    document_id: int
    filename: str
    project_id: int

class ChatOut(BaseModel):
    answer: str
    sources: list[Source] = []
