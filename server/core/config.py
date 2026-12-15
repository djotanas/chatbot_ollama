from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Configuração por ambiente: variáveis de ambiente ou server/.env."""

    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    ollama_model: str = "qwen3:8b"
    ollama_url: str = "http://localhost:11434"
    rick_and_morty_url: str = "https://rickandmortyapi.com/api"


settings = Settings()
