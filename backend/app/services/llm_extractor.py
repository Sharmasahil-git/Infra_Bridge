import google.generativeai as genai
from app.core.config import settings
import json

# Configure Gemini
if settings.GEMINI_API_KEY:
    genai.configure(api_key=settings.GEMINI_API_KEY)

def extract_progress_from_text(raw_text: str) -> dict:
    """
    Uses Gemini to extract structured actual start/end dates and activity descriptions
    from unstructured daily reports or voice transcripts.
    """
    if not settings.GEMINI_API_KEY:
        return {
            "extracted_description": "Mock Extracted Activity",
            "progress": 50,
            "start_date": "2024-05-10",
            "end_date": "2024-05-11",
            "confidence": 0.85
        }

    prompt = f"""
    You are an expert construction project controller. 
    A site supervisor has submitted the following unstructured report:
    
    "{raw_text}"
    
    Please extract the activity that was worked on, its completion percentage (if mentioned), and the actual start and actual end dates if mentioned.
    If a date or progress is not explicitly mentioned, return null for it. 
    Also, provide a confidence score between 0.0 and 1.0 based on how explicitly the activity and dates are stated.
    
    Respond STRICTLY in JSON format with exactly these keys:
    {{
        "extracted_description": "the physical activity described",
        "progress": 100, // integer 0-100 or null
        "start_date": "YYYY-MM-DD or null",
        "end_date": "YYYY-MM-DD or null",
        "confidence": 0.95
    }}
    """
    
    try:
        model = genai.GenerativeModel('gemini-3.1-flash-lite')
        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
            )
        )
        
        # Parse the JSON response
        result = json.loads(response.text)
        return result
        
    except Exception as e:
        print(f"Error during LLM extraction: {e}")
        # Fallback or error handling
        return {
            "extracted_description": raw_text[:50],
            "progress": None,
            "start_date": None,
            "end_date": None,
            "confidence": 0.0
        }

def extract_bulk_progress_from_text(raw_text: str) -> list[dict]:
    """
    Uses Gemini to extract a list of structured progress updates from a full text report.
    Returns a list of dictionaries.
    """
    if not settings.GEMINI_API_KEY:
        # Mock response
        return [
            {
                "task_name": "Mock Extracted Task 1",
                "progress": 50,
                "start_date": "2024-05-10",
                "end_date": None,
                "confidence": 90
            }
        ]

    prompt = f"""
    You are an expert construction project controller. 
    A site supervisor has submitted the following unstructured progress report:
    
    "{raw_text}"
    
    Extract all activities mentioned in this report and their reported progress.
    For each activity, provide:
    - "task_name": The physical activity described.
    - "progress": The cumulative completion percentage (0-100) if mentioned, otherwise estimate based on text (e.g., "finished" = 100, "started" = 10, "halfway" = 50).
    - "start_date": Actual start date (YYYY-MM-DD), or null if not mentioned.
    - "end_date": Actual end date (YYYY-MM-DD), or null if not mentioned.
    - "confidence": An integer score between 0 and 100 representing how confident you are in this extraction.
    
    Respond STRICTLY with a JSON array of objects. Example:
    [
        {{
            "task_name": "Pile Driving",
            "progress": 100,
            "start_date": "2024-05-01",
            "end_date": "2024-05-05",
            "confidence": 95
        }}
    ]
    """
    
    try:
        model = genai.GenerativeModel('gemini-3.1-flash-lite')
        response = model.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
            )
        )
        
        result = json.loads(response.text)
        if isinstance(result, dict) and len(result.keys()) == 1:
            # Sometimes models wrap array in an object {"updates": [...]}
            key = list(result.keys())[0]
            if isinstance(result[key], list):
                return result[key]
        if isinstance(result, list):
            return result
        return []
        
    except Exception as e:
        print(f"Error during bulk LLM extraction: {e}")
        return []

def extract_bulk_progress_from_image(image_bytes: bytes, mime_type: str) -> list:
    """
    Uses Gemini Vision model (3.5-flash-lite) to extract structured progress updates
    directly from an image of a handwritten or printed report.
    """
    if not settings.GEMINI_API_KEY:
        print("GEMINI_API_KEY not found. Skipping image extraction.")
        return []
        
    prompt = """
    You are an expert construction project controller and data entry specialist.
    The attached image contains a progress report (likely handwritten).
    
    Please read the image carefully and extract EVERY individual task or activity mentioned.
    Extract the activity name, the completion percentage (if mentioned), and the actual start/end dates if mentioned.
    If a date or progress is not explicitly mentioned, return null for it. 
    
    Respond STRICTLY with a JSON Array of objects matching this schema exactly. 
    Do not include markdown formatting like ```json.
    
    [
        {
            "task_name": "the physical activity described",
            "progress": 100,
            "start_date": "YYYY-MM-DD or null",
            "end_date": "YYYY-MM-DD or null"
        }
    ]
    """
    
    try:
        model = genai.GenerativeModel('models/gemini-3.5-flash-lite')
        
        image_part = {
            "mime_type": mime_type,
            "data": image_bytes
        }
        
        response = model.generate_content(
            [prompt, image_part],
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
                temperature=0.1
            )
        )
        
        text_resp = response.text
        if not text_resp:
            return []
            
        result = json.loads(text_resp)
        if isinstance(result, dict) and len(result.keys()) == 1:
            key = list(result.keys())[0]
            if isinstance(result[key], list):
                return result[key]
        if isinstance(result, list):
            return result
        return []
        
    except Exception as e:
        print(f"Error during bulk LLM image extraction: {e}")
        return []

def extract_bulk_progress_from_audio(audio_bytes: bytes, mime_type: str) -> list:
    """
    Uses Gemini (3.5-flash-lite) natively to transcribe audio and extract structured progress updates.
    """
    if not settings.GEMINI_API_KEY:
        print("GEMINI_API_KEY not found. Skipping audio extraction.")
        return []
        
    prompt = """
    You are an expert construction project controller.
    The attached audio file contains a spoken progress report.
    
    Please listen to the audio carefully and extract EVERY individual task or activity mentioned.
    Extract the activity name, the completion percentage (if mentioned), and the actual start/end dates if mentioned.
    If a date or progress is not explicitly mentioned, return null for it. 
    
    Respond STRICTLY with a JSON Array of objects matching this schema exactly. 
    Do not include markdown formatting like ```json.
    
    [
        {
            "task_name": "the physical activity described",
            "progress": 100,
            "start_date": "YYYY-MM-DD or null",
            "end_date": "YYYY-MM-DD or null"
        }
    ]
    """
    
    try:
        model = genai.GenerativeModel('models/gemini-3.5-flash-lite')
        
        audio_part = {
            "mime_type": mime_type,
            "data": audio_bytes
        }
        
        response = model.generate_content(
            [prompt, audio_part],
            generation_config=genai.GenerationConfig(
                response_mime_type="application/json",
                temperature=0.1
            )
        )
        
        text_resp = response.text
        if not text_resp:
            return []
            
        result = json.loads(text_resp)
        if isinstance(result, dict) and len(result.keys()) == 1:
            key = list(result.keys())[0]
            if isinstance(result[key], list):
                return result[key]
        if isinstance(result, list):
            return result
        return []
        
    except Exception as e:
        print(f"Error during bulk LLM audio extraction: {e}")
        return []
