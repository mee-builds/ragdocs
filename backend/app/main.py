from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine, SessionLocal
from .models import User, RoleEnum
from .utils.security import hash_password
from .routes import auth, admin, documents, chat

app = FastAPI(title="Secure RAG Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "admin@example.com").first():
            db.add(User(
                name="Admin",
                email="admin@example.com",
                hashed_password=hash_password("admin123"),
                role=RoleEnum.ADMIN,
            ))
            db.commit()
            print("Seeded default admin: admin@example.com / admin123")
    finally:
        db.close()

app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(documents.router)
app.include_router(chat.router)

@app.get("/")
def root():
    return {"name": "Secure RAG Platform", "status": "ok"}
