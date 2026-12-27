"""TicketIQ FastAPI backend: Auth, AI Ticket Triage, Similarity Search & Admin API."""

import array
import hashlib
import hmac
import json
import logging
import math
import os
import secrets
import time
from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal

import joblib
import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from pydantic import BaseModel, Field
from sklearn.feature_extraction.text import HashingVectorizer
from sqlalchemy import JSON, ForeignKey, Identity, String, Text as Clob, create_engine, func, literal, select, text
from sqlalchemy.dialects.oracle import VECTOR, VectorStorageFormat
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column as col

import ml  # Keep imported so joblib can deserialize ml.Embed
from data import D

# ---------------------------------------------------------------------------
# Configuration & Environment
# ---------------------------------------------------------------------------
load_dotenv()
logger = logging.getLogger("ticketiq")

SECRET = os.getenv("JWT_SECRET", "").strip()
if not SECRET:
    SECRET = "dev-only-insecure-secret-change-me-in-env"
    logger.warning("JWT_SECRET is not set; using a temporary development secret.")

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///ticketiq.db").strip()
MODEL_PATH = "models/category.joblib"
METRICS_PATH = "models/metrics.json"
REVIEW_THRESHOLD = float(os.getenv("REVIEW_BELOW", "0.5"))

engine_kwargs = {"pool_pre_ping": True}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs = {"connect_args": {"check_same_thread": False}}

engine = create_engine(DATABASE_URL, **engine_kwargs)
now = lambda: datetime.now(timezone.utc)


# ---------------------------------------------------------------------------
# Database Models (Works on both SQLite and Oracle 23ai+)
# ---------------------------------------------------------------------------
VEC = VECTOR(384, VectorStorageFormat.FLOAT32)


class Base(DeclarativeBase):
    pass


class Category(Base):
    __tablename__ = "categories"
    name: Mapped[str] = col(String(50), primary_key=True)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = col(Identity(), primary_key=True)
    email: Mapped[str] = col(String(254), unique=True)
    password: Mapped[str] = col(String(200))
    role: Mapped[str] = col(String(10), default="user")


class Ticket(Base):
    __tablename__ = "tickets"
    id: Mapped[int] = col(Identity(), primary_key=True)
    title: Mapped[str] = col(String(800))
    description: Mapped[str] = col(Clob)
    category: Mapped[str] = col(String(50))
    priority: Mapped[str] = col(String(10))
    confidence: Mapped[float]
    needs_review: Mapped[bool]
    corrected: Mapped[bool] = col(default=False)
    status: Mapped[str] = col(String(20), default="Open")
    resolution: Mapped[str | None] = col(Clob)
    owner_id: Mapped[int] = col(ForeignKey("users.id"))
    agent_id: Mapped[int | None] = col(ForeignKey("users.id"))
    created: Mapped[datetime] = col(default=now)
    resolved: Mapped[datetime | None]
    # Uses Oracle AI Vector (384-dim FLOAT32) on Oracle DB, JSON list on SQLite
    embedding: Mapped[list | None] = col(JSON().with_variant(VEC, "oracle"))


Base.metadata.create_all(engine)


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.scrypt(password.encode(), salt=salt.encode(), n=2**14, r=8, p=1).hex()
    return f"{salt}${digest}"


# Seed default categories and optional admin user on startup
with Session(engine) as session:
    if not session.scalar(select(Category)):
        session.add_all(Category(name=name) for name in D)
        session.commit()

    admin_email = os.getenv("ADMIN_EMAIL", "").strip().lower()
    admin_password = os.getenv("ADMIN_PASSWORD", "").strip()
    if admin_email and admin_password:
        if not session.scalar(select(User).where(User.email == admin_email)):
            session.add(User(email=admin_email, password=hash_password(admin_password), role="admin"))
            session.commit()


# ---------------------------------------------------------------------------
# ML Model & Vector Similarity Search
# ---------------------------------------------------------------------------
if not os.path.exists(MODEL_PATH):
    logger.info("Trained model not found at %s; running initial training...", MODEL_PATH)
    ml.train()

model = joblib.load(MODEL_PATH)
_hasher = HashingVectorizer(n_features=384, stop_words="english")


def embed(text_value: str) -> list[float] | None:
    """Create a 384-dim embedding using MiniLM, falling back to HashingVectorizer."""
    try:
        vec = ml.Embed().transform([text_value])[0]
    except Exception:
        vec = _hasher.transform([text_value]).toarray()[0]
    floats = [float(x) for x in vec]
    return floats if any(floats) else None


def _cosine_similarity(a: list[float], b: list[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return dot / (norm_a * norm_b)


def nearest(session: Session, query, vector: list[float] | None) -> list[Ticket]:
    """Find top-5 similar tickets via Oracle AI Vector Search or Python cosine fallback."""
    if vector is None:
        return []
    query = query.where(Ticket.embedding.is_not(None)).order_by(None)
    if engine.dialect.name == "oracle":
        distance = func.vector_distance(
            Ticket.embedding,
            literal(array.array("f", vector), VEC),
            text("COSINE"),
        )
        return list(session.scalars(query.order_by(distance).limit(5)))
    candidates = list(session.scalars(query))
    return sorted(candidates, key=lambda t: -_cosine_similarity(t.embedding, vector))[:5]


# ---------------------------------------------------------------------------
# FastAPI App, Auth & Dependencies
# ---------------------------------------------------------------------------
app = FastAPI(title="TicketIQ API", version="1.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_methods=["*"],
    allow_headers=["*"],
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
)


def get_db():
    with Session(engine) as session:
        yield session


DB = Annotated[Session, Depends(get_db)]


def get_current_user(session: DB, cred=Depends(HTTPBearer())) -> User:
    try:
        uid = int(jwt.decode(cred.credentials, SECRET, algorithms=["HS256"])["sub"])
    except Exception as exc:
        raise HTTPException(401, "Invalid or expired token") from exc
    user = session.get(User, uid)
    if not user:
        raise HTTPException(401, "Unknown user")
    return user


Me = Annotated[User, Depends(get_current_user)]


def require_role(user: User, *roles: str) -> None:
    if user.role not in roles:
        raise HTTPException(403, "Not allowed for your role")


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------
class Creds(BaseModel):
    email: str = Field(pattern=r"^\S+@\S+\.\S+$")
    password: str = Field(min_length=8, max_length=128)


TicketText = Annotated[str, Field(min_length=10, max_length=3000)]


class NewTicket(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: TicketText


class Texts(BaseModel):
    texts: list[TicketText] = Field(min_length=1, max_length=100)


Priority = Literal["Critical", "High", "Medium", "Low"]


class TicketPatch(BaseModel):
    status: Literal["Open", "In Progress", "Resolved", "Closed"] | None = None
    agent_id: int | None = None
    category: str | None = None
    priority: Priority | None = None
    resolution: str | None = Field(None, max_length=3000)


class RoleUpdate(BaseModel):
    role: Literal["user", "agent", "admin"]


class CategoryName(BaseModel):
    name: str = Field(min_length=2, max_length=50, pattern=r"^[\w ]+$")


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def classify(texts: list[str]) -> list[dict]:
    results = []
    for text_val, probs in zip(texts, model.predict_proba(texts)):
        best_idx = int(probs.argmax())
        conf = round(float(probs[best_idx]), 3)
        results.append(
            {
                "category": str(model.classes_[best_idx]),
                "priority": ml.priority(text_val),
                "confidence": conf,
                "needs_review": bool(probs[best_idx] < REVIEW_THRESHOLD),
            }
        )
    return results


def make_token(user: User) -> dict:
    payload = {"sub": str(user.id), "exp": now() + timedelta(hours=8)}
    return {
        "token": jwt.encode(payload, SECRET, algorithm="HS256"),
        "role": user.role,
        "email": user.email,
    }


def serialize_ticket(ticket_obj: Ticket, session: Session, agent_map: dict[int, str] | None = None) -> dict:
    if ticket_obj.agent_id is None:
        assignee = None
    elif agent_map is not None:
        assignee = agent_map.get(ticket_obj.agent_id)
    else:
        agent = session.get(User, ticket_obj.agent_id)
        assignee = agent.email if agent else None

    base = {c.name: getattr(ticket_obj, c.name) for c in Ticket.__table__.columns if c.name != "embedding"}
    dates = {
        k: v.replace(tzinfo=timezone.utc)
        for k in ("created", "resolved")
        if (v := getattr(ticket_obj, k)) is not None
    }
    return base | dates | {"assignee": assignee}


def visible_tickets_query(me: User):
    query = select(Ticket).order_by(Ticket.id.desc())
    return query.where(Ticket.owner_id == me.id) if me.role == "user" else query


def get_visible_ticket(session: Session, me: User, ticket_id: int) -> Ticket:
    ticket_obj = session.scalar(visible_tickets_query(me).where(Ticket.id == ticket_id))
    if not ticket_obj:
        raise HTTPException(404, "Ticket not found")
    return ticket_obj


# ---------------------------------------------------------------------------
# Routes: Health & Auth
# ---------------------------------------------------------------------------
@app.get("/health")
def health():
    return {
        "status": "ok",
        "database": engine.dialect.name,
        "model_loaded": model is not None,
    }


_login_attempts: dict[str, list[float]] = {}


@app.post("/register")
def register(creds: Creds, session: DB):
    email = creds.email.lower()
    if session.scalar(select(User).where(User.email == email)):
        raise HTTPException(409, "Email already registered")
    user = User(email=email, password=hash_password(creds.password))
    session.add(user)
    session.commit()
    return make_token(user)


@app.post("/login")
def login(creds: Creds, session: DB):
    email = creds.email.lower()
    timestamp = time.time()
    recent = [t for t in _login_attempts.get(email, []) if timestamp - t < 60]
    if len(recent) >= 5:
        raise HTTPException(429, "Too many attempts. Wait a minute.")

    user = session.scalar(select(User).where(User.email == email))
    if not user or not hmac.compare_digest(user.password, hash_password(creds.password, user.password.split("$")[0])):
        _login_attempts[email] = recent + [timestamp]
        raise HTTPException(401, "Wrong email or password")

    _login_attempts.pop(email, None)
    return make_token(user)


# ---------------------------------------------------------------------------
# Routes: Classification & Tickets
# ---------------------------------------------------------------------------
@app.post("/predict")
def predict(body: Texts, me: Me):
    return classify(body.texts)



@app.post("/tickets")
def create_ticket(body: NewTicket, session: DB, me: Me):
    combined = f"{body.title}. {body.description}"

    # 1. Predict category and priority
    prediction = classify([combined])[0]

    # 2. Generate 384-dimensional embedding
    vector = embed(combined)

    # 3. Oracle VECTOR requires an array.array value.
    # SQLite continues using a normal Python list.
    if vector is not None and engine.dialect.name == "oracle":
        vector = array.array("f", vector)

    # 4. Create ticket
    ticket_obj = Ticket(
        **body.model_dump(),
        **prediction,
        owner_id=me.id,
        embedding=vector,
    )

    # 5. Save to database
    try:
        session.add(ticket_obj)
        session.commit()
        session.refresh(ticket_obj)
    except Exception:
        session.rollback()
        logger.exception("Failed to create ticket")
        raise HTTPException(
            status_code=500,
            detail="Failed to save ticket. Check backend logs."
        )

    # 6. Return ticket response
    return serialize_ticket(ticket_obj, session)



@app.get("/tickets")
def list_tickets(session: DB, me: Me, q: str = "", status: str = "", priority: str = "", category: str = ""):
    stmt = visible_tickets_query(me)
    if q:
        stmt = stmt.where(Ticket.title.icontains(q) | Ticket.description.icontains(q))
    if status:
        stmt = stmt.where(Ticket.status == status)
    if priority:
        stmt = stmt.where(Ticket.priority == priority)
    if category:
        stmt = stmt.where(Ticket.category == category)

    tickets_list = list(session.scalars(stmt.limit(1000)))
    agent_ids = {t.agent_id for t in tickets_list if t.agent_id is not None}
    agent_map = {}
    if agent_ids:
        agent_map = {
            u.id: u.email
            for u in session.scalars(select(User).where(User.id.in_(agent_ids)))
        }
    return [serialize_ticket(t, session, agent_map) for t in tickets_list]


@app.get("/tickets/{ticket_id}")
def get_ticket(ticket_id: int, session: DB, me: Me):
    return serialize_ticket(get_visible_ticket(session, me, ticket_id), session)


@app.get("/tickets/{ticket_id}/similar")
def similar_tickets(ticket_id: int, session: DB, me: Me):
    ticket_obj = get_visible_ticket(session, me, ticket_id)
    matches = nearest(session, visible_tickets_query(me).where(Ticket.id != ticket_id), ticket_obj.embedding)
    return [serialize_ticket(t, session) for t in matches]


@app.post("/similar")
def similar_by_text(body: NewTicket, session: DB, me: Me):
    matches = nearest(session, visible_tickets_query(me), embed(f"{body.title}. {body.description}"))
    return [serialize_ticket(t, session) for t in matches]


@app.patch("/tickets/{ticket_id}")
def update_ticket(ticket_id: int, patch: TicketPatch, session: DB, me: Me):
    require_role(me, "agent", "admin")
    ticket_obj = get_visible_ticket(session, me, ticket_id)
    data = patch.model_dump(exclude_none=True)

    if {"category", "priority"} & data.keys():
        require_role(me, "admin")
        if "category" in data and data["category"] not in list_categories(session, me):
            raise HTTPException(422, "Unknown category")
        ticket_obj.corrected = True
        ticket_obj.needs_review = False

    if "agent_id" in data:
        assignee = session.get(User, data["agent_id"])
        if not assignee or assignee.role == "user":
            raise HTTPException(422, "Assignee must be an agent or admin")

    for key, value in data.items():
        setattr(ticket_obj, key, value)

    if "status" in data:
        ticket_obj.resolved = (ticket_obj.resolved or now()) if ticket_obj.status in ("Resolved", "Closed") else None

    session.commit()
    return serialize_ticket(ticket_obj, session)


# ---------------------------------------------------------------------------
# Routes: Reports, Categories, Users & Retraining
# ---------------------------------------------------------------------------
@app.get("/stats")
def stats(session: DB, me: Me):
    require_role(me, "agent", "admin")

    def group_count(column):
        return {str(k): v for k, v in session.execute(select(column, func.count()).group_by(column).order_by(column))}

    model_metrics = {}
    if os.path.exists(METRICS_PATH):
        with open(METRICS_PATH, encoding="utf-8") as f:
            model_metrics = json.load(f)

    return {
        "total": session.scalar(select(func.count(Ticket.id))),
        "status": group_count(Ticket.status),
        "priority": group_count(Ticket.priority),
        "category": group_count(Ticket.category),
        "agents": {
            email: count
            for email, count in session.execute(
                select(User.email, func.count()).join(Ticket, Ticket.agent_id == User.id).group_by(User.email)
            )
        },
        "corrected": group_count(Ticket.corrected),
        "model": model_metrics,
    }


@app.get("/categories")
def list_categories(session: DB, me: Me):
    return list(session.scalars(select(Category.name).order_by(Category.name)))


@app.post("/categories")
def add_category(body: CategoryName, session: DB, me: Me):
    require_role(me, "admin")
    session.merge(Category(name=body.name.strip()))
    session.commit()
    return {"ok": True}


@app.delete("/categories/{name}")
def delete_category(name: str, session: DB, me: Me):
    require_role(me, "admin")
    if name in model.classes_ or session.scalar(select(Ticket.id).where(Ticket.category == name)):
        raise HTTPException(409, "Category is used by the model or by tickets")
    category_obj = session.get(Category, name)
    if category_obj:
        session.delete(category_obj)
        session.commit()
    return {"ok": True}


@app.get("/agents")
def list_agents(session: DB, me: Me):
    require_role(me, "agent", "admin")
    return [{"id": u.id, "email": u.email} for u in session.scalars(select(User).where(User.role != "user"))]


@app.get("/users")
def list_users(session: DB, me: Me):
    require_role(me, "admin")
    return [{"id": u.id, "email": u.email, "role": u.role} for u in session.scalars(select(User))]


@app.patch("/users/{user_id}")
def set_user_role(user_id: int, body: RoleUpdate, session: DB, me: Me):
    require_role(me, "admin")
    user = session.get(User, user_id)
    if not user or user.id == me.id:
        raise HTTPException(422, "Cannot change this user")
    user.role = body.role
    session.commit()
    return {"ok": True}


@app.post("/retrain")
def retrain(session: DB, me: Me):
    global model
    require_role(me, "admin")
    feedback = [(f"{t.title}. {t.description}", t.category) for t in session.scalars(select(Ticket).where(Ticket.corrected))]
    metrics = ml.train(feedback)
    model = joblib.load(MODEL_PATH)
    return {"ok": True, "metrics": metrics}
