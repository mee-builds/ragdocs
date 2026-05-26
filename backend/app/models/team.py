from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from ..database import Base

class Team(Base):
    __tablename__ = "teams"
    id = Column(Integer, primary_key=True)
    name = Column(String, unique=True, nullable=False)

    members = relationship("User", back_populates="team", foreign_keys="User.team_id")
    projects = relationship("Project", back_populates="team")
