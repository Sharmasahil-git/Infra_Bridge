import re
from difflib import SequenceMatcher
import google.generativeai as genai
from sqlalchemy.orm import Session
from app.db.models import Activity
from app.core.config import settings

import math

_EMBEDDING_CACHE = {}

def get_gemini_embeddings_batch(texts: list[str]) -> list[list[float]]:
    """Get text embeddings using Gemini in batch."""
    if not settings.GEMINI_API_KEY or not texts:
        return [[0.0] * 768 for _ in texts]
        
    try:
        result = genai.embed_content(
            model="models/gemini-embedding-001",
            content=texts,
            task_type="retrieval_document"
        )
        if isinstance(texts, list) and isinstance(result['embedding'], list):
            if len(result['embedding']) > 0 and isinstance(result['embedding'][0], float):
                return [result['embedding']]
            return result['embedding']
        return [[0.0] * 768 for _ in texts]
    except Exception as e:
        print(f"Error getting embeddings: {e}")
        return [[0.0] * 768 for _ in texts]

def compute_semantic_similarity(vec1: list[float], vec2: list[float]) -> float:
    dot_product = sum(a * b for a, b in zip(vec1, vec2))
    norm1 = math.sqrt(sum(a * a for a in vec1))
    norm2 = math.sqrt(sum(b * b for b in vec2))
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return dot_product / (norm1 * norm2)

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
    using hybrid token and sequence fuzzy similarity on both description and activity_id.
    """
    activities = db.query(Activity).filter(Activity.project_id == project_id).all()
    if not activities:
        return None, 0.0
        
    best_match = None
    highest_score = -1.0
    
    query_norm = normalize_text(extracted_description)
    query_words = set(query_norm.split())
    
    # 1. Get query embedding
    query_emb = get_gemini_embeddings_batch([extracted_description])[0]
    
    # 2. Get missing activity embeddings in batch (chunked to avoid limits)
    missing_texts = []
    missing_acts = []
    for activity in activities:
        cache_key = f"act_{activity.id}"
        if cache_key not in _EMBEDDING_CACHE:
            missing_texts.append(f"{activity.activity_id} {activity.description}")
            missing_acts.append(cache_key)
            
    if missing_texts:
        # Gemini handles a reasonable batch size
        embs = get_gemini_embeddings_batch(missing_texts)
        for i, key in enumerate(missing_acts):
            if i < len(embs):
                _EMBEDDING_CACHE[key] = embs[i]
    
    for activity in activities:
        # Check against description
        desc_score = compute_similarity(extracted_description, activity.description)
        
        # Check against activity_id
        id_score = compute_similarity(extracted_description, activity.activity_id)
        
        # Check against a combined string
        combined_text = f"{activity.activity_id} {activity.description}"
        combined_score = compute_similarity(extracted_description, combined_text)
        
        # Semantic score
        cache_key = f"act_{activity.id}"
        act_emb = _EMBEDDING_CACHE.get(cache_key, [0.0] * 768)
        sem_score = compute_semantic_similarity(query_emb, act_emb)
        
        # Boost semantic score slightly to make it competitive with lexical matches
        # and cap it at 1.0
        boosted_sem_score = min(1.0, sem_score * 1.1)
        
        score = max(desc_score, id_score, combined_score, boosted_sem_score)
        
        # Huge boost if the normalized activity ID is present in the query words
        act_id_norm = normalize_text(activity.activity_id)
        if act_id_norm and act_id_norm in query_words:
            score = max(score, 0.95)
            
        if score > highest_score:
            highest_score = score
            best_match = activity
            
    return best_match, max(0.0, highest_score)

