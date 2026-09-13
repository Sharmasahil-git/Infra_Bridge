import re
import json
from difflib import SequenceMatcher
import google.generativeai as genai
from sqlalchemy.orm import Session
from app.db.models import Activity
from app.core.config import settings

import math

_EMBEDDING_CACHE = {}

_encoder = None

def _get_encoder():
    global _encoder
    if _encoder is None:
        try:
            from sentence_transformers import SentenceTransformer
            _encoder = SentenceTransformer('all-MiniLM-L6-v2')
        except ImportError:
            print("Warning: sentence-transformers not installed. Returning zero vectors.")
            return None
    return _encoder

def get_local_embeddings_batch(texts: list[str]) -> list[list[float]]:
    """Get text embeddings using local sentence-transformers model."""
    if not texts:
        return []
        
    encoder = _get_encoder()
    if not encoder:
        return [[0.0] * 384 for _ in texts]
        
    try:
        embeddings = encoder.encode(texts)
        return embeddings.tolist()
    except Exception as e:
        print(f"Error getting local embeddings: {e}")
        return [[0.0] * 384 for _ in texts]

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
        
    if q_norm in t_norm or t_norm in q_norm:
        len_ratio = min(len(q_norm), len(t_norm)) / max(len(q_norm), len(t_norm))
        return 0.75 + (0.25 * len_ratio)
        
    seq_ratio = SequenceMatcher(None, q_norm, t_norm).ratio()
    
    q_words = set(q_norm.split())
    t_words = set(t_norm.split())
    
    if not q_words or not t_words:
        return seq_ratio
        
    overlap = len(q_words & t_words)
    token_recall = overlap / len(q_words)
    token_jaccard = overlap / len(q_words | t_words)
    
    score = (0.5 * token_recall) + (0.3 * token_jaccard) + (0.2 * seq_ratio)
    return min(1.0, score)

def match_activity(db: Session, project_id: int, raw_text: str, extracted_data: dict):
    """
    Two-Pass AI Reranking Matcher
    1. Gets Top 10 closest matches using embedding and lexical similarity.
    2. Uses Gemini 3.5 Flash Lite to logically pick the best match using full context.
    """
    activities = db.query(Activity).filter(Activity.project_id == project_id).all()
    if not activities:
        return None, 0.0
        
    extracted_description = extracted_data.get("extracted_description", "")
    if not extracted_description:
        extracted_description = raw_text

    query_norm = normalize_text(extracted_description)
    query_words = set(query_norm.split())
    
    # 1. Get query embedding
    query_emb = get_local_embeddings_batch([extracted_description])[0]
    
    # 2. Get missing activity embeddings in batch
    missing_texts = []
    missing_acts = []
    for activity in activities:
        cache_key = f"act_{activity.id}"
        if cache_key not in _EMBEDDING_CACHE:
            missing_texts.append(f"{activity.activity_id} {activity.description}")
            missing_acts.append(cache_key)
            
    if missing_texts:
        embs = get_local_embeddings_batch(missing_texts)
        for i, key in enumerate(missing_acts):
            if i < len(embs):
                _EMBEDDING_CACHE[key] = embs[i]
                
    # 3. Score all activities
    scored_activities = []
    for activity in activities:
        desc_score = compute_similarity(extracted_description, activity.description)
        id_score = compute_similarity(extracted_description, activity.activity_id)
        combined_text = f"{activity.activity_id} {activity.description}"
        combined_score = compute_similarity(extracted_description, combined_text)
        
        cache_key = f"act_{activity.id}"
        act_emb = _EMBEDDING_CACHE.get(cache_key, [0.0] * 384)
        sem_score = compute_semantic_similarity(query_emb, act_emb)
        boosted_sem_score = min(1.0, sem_score * 1.1)
        
        score = max(desc_score, id_score, combined_score, boosted_sem_score)
        act_id_norm = normalize_text(activity.activity_id)
        if act_id_norm and act_id_norm in query_words:
            score = max(score, 0.95)
            
        scored_activities.append((score, activity))
        
    # Sort descending by score
    scored_activities.sort(key=lambda x: x[0], reverse=True)
    
    # Get Top 10
    top_10 = scored_activities[:10]
    
    # 4. Pass 2: LLM Reranking
    candidates_json = []
    for score, act in top_10:
        candidates_json.append({
            "db_id": act.id,
            "activity_id": act.activity_id,
            "description": act.description,
            "wbs_section": act.wbs_section,
            "planned_start": str(act.planned_start) if act.planned_start else None,
            "planned_end": str(act.planned_end) if act.planned_end else None,
            "status": act.status,
            "vector_score": round(score, 2)
        })
        
    prompt = f"""
You are an expert project controller AI.
I have a daily report text and some extracted data. I need you to find the exact matching activity from the baseline schedule.

RAW REPORT: "{raw_text}"
EXTRACTED DATA: {json.dumps(extracted_data)}

CANDIDATES:
{json.dumps(candidates_json, indent=2)}

Analyze the raw report, extracted data (like dates and progress), and the candidates' full context (description, WBS, dates, status).
Return the 'db_id' of the best match. Also provide a confidence score between 0.0 and 1.0.
If none of the candidates match at all, return db_id as null.

You MUST respond ONLY with valid JSON exactly matching this format:
{{
  "db_id": 123,
  "confidence": 0.95,
  "reasoning": "Brief explanation of why this was the best match considering WBS, dates, or ID."
}}
"""

    try:
        model = genai.GenerativeModel('models/gemini-3.5-flash-lite')
        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
                temperature=0.1
            )
        )
        result = json.loads(response.text)
        best_db_id = result.get("db_id")
        confidence = result.get("confidence", 0.0)
        
        if best_db_id is not None:
            for score, act in top_10:
                if act.id == best_db_id:
                    return act, confidence
                    
        return None, 0.0
    except Exception as e:
        print(f"LLM Reranking failed: {e}")
        # Fallback to the top vector match if LLM fails
        return top_10[0][1], top_10[0][0]

def match_activities_bulk(db: Session, project_id: int, updates: list[dict]):
    """
    Batch AI Reranking Matcher
    Processes multiple updates at once to hit the Gemini API only 1 time.
    """
    activities = db.query(Activity).filter(Activity.project_id == project_id).all()
    if not activities:
        return [(None, 0.0) for _ in updates]
        
    # Get all embeddings we need
    missing_texts = []
    missing_acts = []
    for activity in activities:
        cache_key = f"act_{activity.id}"
        if cache_key not in _EMBEDDING_CACHE:
            missing_texts.append(f"{activity.activity_id} {activity.description}")
            missing_acts.append(cache_key)
            
    if missing_texts:
        embs = get_local_embeddings_batch(missing_texts)
        for i, key in enumerate(missing_acts):
            if i < len(embs):
                _EMBEDDING_CACHE[key] = embs[i]
                
    # Prepare batch data
    batch_prompts_data = []
    fallback_results = []
    
    for update_index, update in enumerate(updates):
        raw_text = update.get("task_name", "")
        if not raw_text:
            fallback_results.append((None, 0.0))
            continue
            
        query_norm = normalize_text(raw_text)
        query_words = set(query_norm.split())
        query_emb = get_local_embeddings_batch([raw_text])[0]
        
        scored_activities = []
        for activity in activities:
            desc_score = compute_similarity(raw_text, activity.description)
            id_score = compute_similarity(raw_text, activity.activity_id)
            combined_text = f"{activity.activity_id} {activity.description}"
            combined_score = compute_similarity(raw_text, combined_text)
            
            cache_key = f"act_{activity.id}"
            act_emb = _EMBEDDING_CACHE.get(cache_key, [0.0] * 384)
            sem_score = compute_semantic_similarity(query_emb, act_emb)
            boosted_sem_score = min(1.0, sem_score * 1.1)
            
            score = max(desc_score, id_score, combined_score, boosted_sem_score)
            act_id_norm = normalize_text(activity.activity_id)
            if act_id_norm and act_id_norm in query_words:
                score = max(score, 0.95)
                
            scored_activities.append((score, activity))
            
        scored_activities.sort(key=lambda x: x[0], reverse=True)
        top_10 = scored_activities[:10]
        
        fallback_results.append((top_10[0][1], top_10[0][0]) if top_10 else (None, 0.0))
        
        candidates_json = []
        for score, act in top_10:
            candidates_json.append({
                "db_id": act.id,
                "activity_id": act.activity_id,
                "description": act.description,
                "wbs_section": act.wbs_section,
                "planned_start": str(act.planned_start) if act.planned_start else None,
                "status": act.status,
                "vector_score": round(score, 2)
            })
            
        batch_prompts_data.append({
            "update_index": update_index,
            "extracted_data": update,
            "candidates": candidates_json
        })
        
    if not batch_prompts_data:
        return fallback_results
        
    # Bulk LLM Call
    prompt = f"""
You are an expert project controller AI processing a BATCH of updates.
For each update in the list, you must find the exact matching activity from its Candidates.

BATCH DATA:
{json.dumps(batch_prompts_data, indent=2)}

Return a JSON array of objects, one for each update, in exactly this format:
[
  {{
    "update_index": 0,
    "db_id": 123,
    "confidence": 0.95,
    "reasoning": "Brief reason"
  }}
]
"""
    try:
        model = genai.GenerativeModel('models/gemini-3.5-flash-lite')
        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
                temperature=0.1
            )
        )
        results = json.loads(response.text)
        
        final_results = list(fallback_results)
        
        for res in results:
            idx = res.get("update_index")
            best_db_id = res.get("db_id")
            conf = res.get("confidence", 0.0)
            
            if idx is not None and 0 <= idx < len(updates) and best_db_id is not None:
                matched_act = None
                for act in activities:
                    if act.id == best_db_id:
                        matched_act = act
                        break
                if matched_act:
                    final_results[idx] = (matched_act, conf)
                    
        return final_results
    except Exception as e:
        print(f"Bulk LLM Reranking failed: {e}")
        return fallback_results
