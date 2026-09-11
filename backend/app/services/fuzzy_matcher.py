import re
from difflib import SequenceMatcher
import google.generativeai as genai
from sqlalchemy.orm import Session
from app.db.models import Activity
from app.core.config import settings

def get_gemini_embedding(text: str) -> list[float]:
    """Get text embedding using Gemini."""
    if not settings.GEMINI_API_KEY:
        return [0.0] * 768
        
    try:
        result = genai.embed_content(
            model="models/gemini-embedding-001",
            content=text,
            task_type="retrieval_document"
        )
        return result['embedding']
    except Exception as e:
        print(f"Error getting embedding: {e}")
        return [0.0] * 768

def normalize_text(text: str) -> str:
    if not text:
        return ""
    return re.sub(r'[^a-z0-9\s]', ' ', text.lower()).strip()

def compute_similarity(query: str, target: str) -> float:
    q_norm = normalize_text(query)
    t_norm = normalize_text(target)
    
    if not q_norm or not t_norm:
        return 0.0
        
    if q_norm == t_norm:
        return 1.0
        
    # Check if query is substring of target or target substring of query
    if q_norm in t_norm or t_norm in q_norm:
        len_ratio = min(len(q_norm), len(t_norm)) / max(len(q_norm), len(t_norm))
        return 0.75 + (0.25 * len_ratio)
        
    # Sequence Matcher ratio
    seq_ratio = SequenceMatcher(None, q_norm, t_norm).ratio()
    
    # Token Overlap
    q_words = set(q_norm.split())
    t_words = set(t_norm.split())
    
    if not q_words or not t_words:
        return seq_ratio
        
    overlap = len(q_words & t_words)
    token_recall = overlap / len(q_words)
    token_jaccard = overlap / len(q_words | t_words)
    
    score = (0.5 * token_recall) + (0.3 * token_jaccard) + (0.2 * seq_ratio)
    return min(1.0, score)

def match_activity(db: Session, project_id: int, extracted_description: str):
    """
    Finds the closest Activity from the baseline schedule 
    using hybrid token and sequence fuzzy similarity.
    """
    activities = db.query(Activity).filter(Activity.project_id == project_id).all()
    if not activities:
        return None, 0.0
        
    best_match = None
    highest_score = -1.0
    
    for activity in activities:
        score = compute_similarity(extracted_description, activity.description)
        if score > highest_score:
            highest_score = score
            best_match = activity
            
    return best_match, max(0.0, highest_score)

