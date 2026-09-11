import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "InfraBridge API"
    
    # Supabase / PostgreSQL Local connection string
    # E.g. postgresql://postgres:postgres@localhost:5432/infrabridge
    # We default to sqlite for absolute local testing out of the box if no URL is provided,
    # but the problem statement assumes Postgres for pgvector.
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./infrabridge_local.db")
    
    # Gemini API Key
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    model_config = SettingsConfigDict(env_file=".env")

settings = Settings()
