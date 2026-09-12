import pandas as pd
import io
from typing import List, Dict, Any, Tuple
from app.schemas.schedule import MappingConfig

def _read_file_to_df(file_content: bytes, filename: str) -> pd.DataFrame:
    filename_lower = filename.lower()
    if filename_lower.endswith(".csv"):
        return pd.read_csv(io.BytesIO(file_content))
    elif filename_lower.endswith(".xlsx"):
        return pd.read_excel(io.BytesIO(file_content))
    else:
        raise ValueError("Currently only CSV and XLSX formats are supported for dynamic mapping.")

def analyze_file(file_content: bytes, filename: str) -> Tuple[List[str], List[Dict[str, Any]]]:
    """
    Reads the file and extracts headers and the first 3 rows as sample data.
    """
    try:
        df = _read_file_to_df(file_content, filename)
        
        # Clean headers slightly (strip spaces)
        df.columns = [str(c).strip() for c in df.columns]
        headers = list(df.columns)
        
        # Get first 3 rows as sample
        sample_df = df.head(3).fillna("")
        sample_data = sample_df.to_dict(orient="records")
        
        return headers, sample_data
    except Exception as e:
        raise ValueError(f"Failed to analyze file: {e}")

def import_with_mapping(file_content: bytes, filename: str, mapping: MappingConfig) -> List[Dict[str, Any]]:
    """
    Parses the file using the provided mapping configuration.
    """
    try:
        df = _read_file_to_df(file_content, filename)
        df.columns = [str(c).strip() for c in df.columns]
        
        activities = []
        
        mapped_cols = {
            mapping.activity_id,
            mapping.description,
            mapping.wbs_section,
            mapping.planned_start,
            mapping.planned_end,
            mapping.baseline_duration,
            mapping.planned_weightage
        }
        mapped_cols = {c for c in mapped_cols if c}
        
        for _, row in df.iterrows():
            # Mandatory fields
            act_id = row.get(mapping.activity_id) if mapping.activity_id in df.columns else None
            desc = row.get(mapping.description) if mapping.description in df.columns else None
            
            if pd.isna(act_id) or pd.isna(desc):
                continue # Skip rows without basic IDs
                
            # Optional fields with safe fallback
            wbs = row.get(mapping.wbs_section) if mapping.wbs_section and mapping.wbs_section in df.columns else None
            p_start = row.get(mapping.planned_start) if mapping.planned_start and mapping.planned_start in df.columns else None
            p_end = row.get(mapping.planned_end) if mapping.planned_end and mapping.planned_end in df.columns else None
            duration = row.get(mapping.baseline_duration) if mapping.baseline_duration and mapping.baseline_duration in df.columns else None
            weightage = row.get(mapping.planned_weightage) if mapping.planned_weightage and mapping.planned_weightage in df.columns else None

            # Type conversions
            try:
                parsed_start = pd.to_datetime(p_start).date() if not pd.isna(p_start) and p_start != "" else None
            except: parsed_start = None
            
            try:
                parsed_end = pd.to_datetime(p_end).date() if not pd.isna(p_end) and p_end != "" else None
            except: parsed_end = None
            
            try:
                parsed_dur = float(duration) if not pd.isna(duration) and duration != "" else None
            except: parsed_dur = None
            
            try:
                parsed_weight = float(weightage) if not pd.isna(weightage) and weightage != "" else None
            except: parsed_weight = None

            extra_metadata = {}
            for col in df.columns:
                if col not in mapped_cols:
                    val = row.get(col)
                    if not pd.isna(val):
                        extra_metadata[col] = str(val) if not isinstance(val, (int, float, str, bool)) else val

            activities.append({
                "activity_id": str(act_id),
                "description": str(desc),
                "wbs_section": str(wbs).strip() if not pd.isna(wbs) and str(wbs).strip() else None,
                "planned_start": parsed_start,
                "planned_end": parsed_end,
                "baseline_duration": parsed_dur,
                "planned_weightage": parsed_weight,
                "extra_metadata": extra_metadata if extra_metadata else None
            })
            
        return activities
    except Exception as e:
        raise ValueError(f"Failed to import file with mapping: {e}")

def auto_detect_columns(df: pd.DataFrame) -> dict:
    cols = list(df.columns)
    cols_normalized = {c: str(c).strip().lower().replace("_", " ") for c in cols}

    def find_match(candidates):
        for candidate in candidates:
            for original, norm in cols_normalized.items():
                if norm == candidate:
                    return original
        for candidate in candidates:
            for original, norm in cols_normalized.items():
                if candidate in norm:
                    return original
        return None

    act_id_col = find_match([
        "activity id", "task id", "act id", "activity code", "task code", "id", "code"
    ]) or (cols[0] if cols else "activity_id")

    desc_col = find_match([
        "activity name", "task name", "description", "activity description", "name", "desc", "task"
    ]) or (cols[1] if len(cols) > 1 else (cols[0] if cols else "description"))

    wbs_col = find_match([
        "discipline", "wbs", "wbs name", "wbs path", "wbs code", "wbs section", "section", "phase", "summary", "category", "work package"
    ])

    start_col = find_match([
        "planned start", "start date", "baseline start", "target start", "start", "early start"
    ])

    end_col = find_match([
        "planned finish", "planned end", "finish date", "end date", "baseline finish", "target finish", "finish", "end", "early finish"
    ])

    dur_col = find_match([
        "planned duration", "baseline duration", "duration", "dur", "original duration", "days"
    ])

    weight_col = find_match([
        "planned weightage", "weightage", "weight", "cost", "planned cost", "quantity", "qty"
    ])

    return {
        "activity_id": act_id_col,
        "description": desc_col,
        "wbs_section": wbs_col,
        "planned_start": start_col,
        "planned_end": end_col,
        "baseline_duration": dur_col,
        "planned_weightage": weight_col
    }

def auto_import_schedule(file_content: bytes, filename: str) -> List[Dict[str, Any]]:
    """
    Directly parses activities from the schedule using its headers automatically.
    No manual column mapping needed.
    """
    df = _read_file_to_df(file_content, filename)
    df.columns = [str(c).strip() for c in df.columns]
    mapping_dict = auto_detect_columns(df)
    mapping = MappingConfig(**mapping_dict)
    return import_with_mapping(file_content, filename, mapping)

