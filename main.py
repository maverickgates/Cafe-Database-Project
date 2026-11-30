"""CaféIQ demo API. All training and example data is synthetic."""
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import base64
import binascii
import hmac
import json
import os
import sqlite3
from contextlib import contextmanager

import numpy as np
import pandas as pd
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
try:
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.pipeline import make_pipeline
    SKLEARN_AVAILABLE = True
except (ImportError, OSError):
    # Some managed Windows installations block third-party native extensions.
    # The API remains usable with explicitly identified deterministic fallbacks.
    SKLEARN_AVAILABLE = False

ROOT = Path(__file__).parent
DB = Path(os.environ.get("CAFEIQ_DB_PATH", ROOT / "cafeiq.sqlite3"))
app = FastAPI(title="CaféIQ Demo API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET", "POST", "PATCH", "OPTIONS"], allow_headers=["*"])

STAFF_PASSWORD = os.environ.get("CAFEIQ_STAFF_PASSWORD") or ("local-demo-only" if not os.environ.get("RENDER") else "")

def require_staff(authorization: str | None) -> None:
    if not STAFF_PASSWORD:
        raise HTTPException(status_code=503, detail="Staff access is not configured")
    if not authorization or not authorization.startswith("Basic "):
        raise HTTPException(status_code=401, detail="Staff sign-in required")
    try:
        decoded = base64.b64decode(authorization[6:], validate=True).decode("utf-8")
        username, password = decoded.split(":", 1)
    except (binascii.Error, UnicodeDecodeError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid staff credentials")
    if not hmac.compare_digest(username, "staff") or not hmac.compare_digest(password, STAFF_PASSWORD):
        raise HTTPException(status_code=401, detail="Invalid staff credentials")

@contextmanager
def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    try:
        yield db
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

with connect() as db:
    db.execute("CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, items TEXT NOT NULL, total REAL NOT NULL, status TEXT NOT NULL CHECK(status IN ('Pending','Preparing','Completed')))" )
    db.execute("CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), comment TEXT NOT NULL, order_id INTEGER, sentiment TEXT, sentiment_score REAL)")
    feedback_columns = {row[1] for row in db.execute("PRAGMA table_info(feedback)")}
    if "sentiment" not in feedback_columns:
        db.execute("ALTER TABLE feedback ADD COLUMN sentiment TEXT")
    if "sentiment_score" not in feedback_columns:
        db.execute("ALTER TABLE feedback ADD COLUMN sentiment_score REAL")
    db.execute("CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, message TEXT NOT NULL, related_id INTEGER, is_read INTEGER NOT NULL DEFAULT 0, read_at TEXT)")

MENU = [
    {"name": "Espresso", "category": "Coffee", "price": 100},
    {"name": "Americano", "category": "Coffee", "price": 130},
    {"name": "Cappuccino", "category": "Coffee", "price": 160},
    {"name": "Latte", "category": "Coffee", "price": 170},
    {"name": "Iced Coffee", "category": "Cold drinks", "price": 160},
    {"name": "Hot Chocolate", "category": "Cold drinks", "price": 150},
    {"name": "Masala Chai", "category": "Tea", "price": 80},
    {"name": "Veg Sandwich", "category": "Food", "price": 140},
    {"name": "Grilled Cheese", "category": "Food", "price": 180},
    {"name": "Chocolate Croissant", "category": "Bakery", "price": 120},
]
MENU_PRICES = {item["name"]: item["price"] for item in MENU}

# Reproducible synthetic daily demand; weekday and seasonal features are learned by a real estimator.
rng = np.random.default_rng(42)
dates = pd.date_range("2024-01-01", periods=730, freq="D")
frame = pd.DataFrame({"date": dates})
frame["weekday"] = frame.date.dt.dayofweek
frame["month"] = frame.date.dt.month
frame["day_of_year"] = frame.date.dt.dayofyear
frame["orders"] = (35 + 8 * np.sin(2*np.pi*frame.weekday/7) + 5*np.sin(2*np.pi*frame.day_of_year/365) + rng.normal(0, 3, len(frame))).clip(8).round().astype(int)
X = frame[["weekday", "month", "day_of_year"]]
forecast_model = RandomForestRegressor(n_estimators=120, min_samples_leaf=3, random_state=42, n_jobs=1).fit(X, frame.orders) if SKLEARN_AVAILABLE else None

examples = [
 ("coffee was wonderful and the staff were friendly", "positive"), ("delicious latte and lovely service", "positive"), ("great atmosphere and excellent cappuccino", "positive"), ("fresh tasty sandwich, I will return", "positive"), ("quick service and amazing coffee", "positive"), ("very happy with my order", "positive"), ("warm welcoming team and great drinks", "positive"), ("best coffee in town", "positive"),
 ("coffee was cold and service was very slow", "negative"), ("rude staff and a terrible experience", "negative"), ("overpriced sandwich and poor quality", "negative"), ("my order was wrong and disappointing", "negative"), ("long wait and burnt espresso", "negative"), ("not fresh and not worth the price", "negative"), ("unfriendly service, will not return", "negative"), ("the drink tasted awful", "negative"),
 ("coffee was okay, nothing special", "neutral"), ("the sandwich was average", "neutral"), ("it was fine for a quick stop", "neutral"), ("reasonable drink and usual service", "neutral"), ("an ordinary cup of tea", "neutral"), ("decent but could be better", "neutral"),
]
sentiment_model = make_pipeline(TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True), LogisticRegression(max_iter=1000, random_state=42)) if SKLEARN_AVAILABLE else None
if sentiment_model:
    sentiment_model.fit([x[0] for x in examples], [x[1] for x in examples])

class Comment(BaseModel):
    text: str = Field(min_length=3, max_length=1000)

class Metrics(BaseModel):
    revenue: float = 0
    orders: int = 0
    low_stock: int = 0
    top_item: str = "Cappuccino"

class OrderLine(BaseModel):
    name: str
    price: int = Field(ge=0)
    quantity: int = Field(ge=1, le=50)

class NewOrder(BaseModel):
    items: list[OrderLine] = Field(min_length=1)
    total: float = Field(ge=0)
    status: str = "Pending"

class FeedbackSubmission(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=1000)
    order_id: int | None = None

@app.get("/api/health")
def health():
    return {"status": "ok", "data": "simulated", "database": "SQLite"}

@app.get("/api/menu")
def menu():
    return MENU

@app.get("/api/forecast")
def forecast():
    today = date.today()
    future = pd.date_range(today, periods=7, freq="D")
    features = pd.DataFrame({"weekday": future.dayofweek, "month": future.month, "day_of_year": future.dayofyear})
    values = np.maximum(0, np.rint(forecast_model.predict(features))).astype(int) if forecast_model else np.maximum(0, np.rint(frame.groupby("weekday").orders.mean().reindex(future.dayofweek).to_numpy())).astype(int)
    return {"model": "RandomForestRegressor" if forecast_model else "weekday-average fallback (scikit-learn unavailable)", "training_rows": int(len(frame)), "data": "synthetic", "forecast": [{"day": d.strftime("%a %d %b"), "predicted_orders": int(v)} for d,v in zip(future, values)]}

@app.post("/api/sentiment")
def sentiment(body: Comment):
    return predict_sentiment(body.text)

def predict_sentiment(text: str):
    if sentiment_model:
        probs = sentiment_model.predict_proba([text])[0]
        idx = int(np.argmax(probs))
        return {"model": "TF-IDF + LogisticRegression", "label": str(sentiment_model.classes_[idx]), "score": float(probs[idx]), "data": "trained on labeled synthetic examples"}
    words = set(text.lower().split())
    positive = {"great", "lovely", "excellent", "wonderful", "friendly", "delicious", "amazing", "happy", "best", "fresh"}
    negative = {"cold", "slow", "rude", "terrible", "poor", "wrong", "disappointing", "burnt", "awful", "overpriced"}
    delta = len(words & positive) - len(words & negative)
    return {"model": "transparent keyword fallback (scikit-learn unavailable)", "label": "positive" if delta > 0 else "negative" if delta < 0 else "neutral", "data": "rule-based fallback; not a trained-model output"}

@app.post("/api/advisor")
def advisor(metrics: Metrics):
    actions = []
    if metrics.low_stock > 0:
        actions.append(f"Review {metrics.low_stock} low-stock ingredient(s) and reorder before the next service.")
    if metrics.orders > 0:
        average = metrics.revenue / metrics.orders
        actions.append(f"Average order value is ₹{average:,.2f}; consider a measured add-on offer alongside {metrics.top_item}.")
    if not actions:
        actions.append("Add recent revenue, order count, and stock figures to generate a useful review.")
    return {"message": " ".join(actions), "method": "transparent metric-based rules", "data": "simulated inputs"}

@app.get("/api/orders")
def list_orders(authorization: str | None = Header(default=None)):
    require_staff(authorization)
    with connect() as db:
        rows = db.execute("SELECT * FROM orders ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]

@app.post("/api/orders")
def create_order(order: NewOrder):
    if order.status != "Pending":
        raise HTTPException(status_code=400, detail="New orders must start as Pending")
    clean_items = []
    for item in order.items:
        if item.name not in MENU_PRICES or MENU_PRICES[item.name] != item.price:
            raise HTTPException(status_code=400, detail="Choose a valid menu item at its listed price")
        clean_items.append({"name": item.name, "price": MENU_PRICES[item.name], "quantity": item.quantity})
    accurate_total = sum(item["price"] * item["quantity"] for item in clean_items)
    if round(order.total, 2) != accurate_total:
        raise HTTPException(status_code=400, detail="Order total does not match the menu prices")
    with connect() as db:
        cur = db.execute("INSERT INTO orders(created_at,items,total,status) VALUES(?,?,?,?)", (datetime.now(timezone.utc).isoformat(timespec="seconds"), json.dumps(clean_items), accurate_total, "Pending"))
        order_id = cur.lastrowid
        item_count = sum(item["quantity"] for item in clean_items)
        db.execute("INSERT INTO notifications(created_at,kind,title,message,related_id) VALUES(?,?,?,?,?)", (datetime.now(timezone.utc).isoformat(timespec="seconds"), "order", "New customer order", f"Order #{order_id} · {item_count} {('item' if item_count == 1 else 'items')} · ₹{accurate_total:,.0f}", order_id))
        return dict(db.execute("SELECT * FROM orders WHERE id=?", (order_id,)).fetchone())

@app.get("/api/feedback")
def list_feedback(authorization: str | None = Header(default=None)):
    require_staff(authorization)
    with connect() as db:
        rows = db.execute("SELECT id, created_at, rating, comment, order_id, sentiment, sentiment_score FROM feedback ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]

@app.post("/api/feedback")
def create_feedback(feedback: FeedbackSubmission):
    comment = feedback.comment.strip()
    if len(comment) < 3:
        raise HTTPException(status_code=422, detail="Feedback must contain at least 3 non-space characters")
    prediction = predict_sentiment(comment)
    with connect() as db:
        if feedback.order_id is not None and db.execute("SELECT 1 FROM orders WHERE id=?", (feedback.order_id,)).fetchone() is None:
            raise HTTPException(status_code=404, detail="That order could not be found")
        cursor = db.execute("INSERT INTO feedback(created_at,rating,comment,order_id,sentiment,sentiment_score) VALUES(?,?,?,?,?,?)", (datetime.now(timezone.utc).isoformat(timespec="seconds"), feedback.rating, comment, feedback.order_id, prediction["label"], prediction.get("score")))
        feedback_id = cursor.lastrowid
        db.execute("INSERT INTO notifications(created_at,kind,title,message,related_id) VALUES(?,?,?,?,?)", (datetime.now(timezone.utc).isoformat(timespec="seconds"), "feedback", "New customer feedback", f"{feedback.rating}/5 stars · {comment[:100]}", feedback_id))
        return dict(db.execute("SELECT id, created_at, rating, comment, order_id, sentiment, sentiment_score FROM feedback WHERE id=?", (feedback_id,)).fetchone())

@app.get("/api/notifications")
def list_notifications(authorization: str | None = Header(default=None)):
    require_staff(authorization)
    with connect() as db:
        rows = db.execute("SELECT id, created_at, kind, title, message, related_id, is_read, read_at FROM notifications ORDER BY id DESC").fetchall()
    return [dict(row) for row in rows]

@app.patch("/api/notifications/{notification_id}/read")
def mark_notification_read(notification_id: int, authorization: str | None = Header(default=None)):
    require_staff(authorization)
    with connect() as db:
        row = db.execute("SELECT id FROM notifications WHERE id=?", (notification_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Notification not found")
        db.execute("UPDATE notifications SET is_read=1, read_at=? WHERE id=?", (datetime.now(timezone.utc).isoformat(timespec="seconds"), notification_id))
        return dict(db.execute("SELECT id, created_at, kind, title, message, related_id, is_read, read_at FROM notifications WHERE id=?", (notification_id,)).fetchone())


