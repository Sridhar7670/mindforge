from providers.base import LLMProvider
from providers.gemini import GeminiProvider
from providers.openai_compat import OpenAICompatibleProvider

NVIDIA_DEFAULT_BASE_URL = "https://integrate.api.nvidia.com/v1"
OPENROUTER_DEFAULT_BASE_URL = "https://openrouter.ai/api/v1"
OPENAI_DEFAULT_BASE_URL = "https://api.openai.com/v1"


def create_provider(
    provider_name: str,
    api_key: str,
    model: str,
    base_url: str | None = None,
) -> LLMProvider:
    if provider_name == "gemini":
        return GeminiProvider(api_key=api_key, model=model or "gemini-2.0-flash")
    if provider_name == "openrouter":
        return OpenAICompatibleProvider(
            api_key=api_key,
            model=model or "openrouter/free",
            base_url=base_url or OPENROUTER_DEFAULT_BASE_URL,
        )
    if provider_name == "nvidia":
        return OpenAICompatibleProvider(
            api_key=api_key,
            model=model or "meta/llama-3.1-8b-instruct",
            base_url=base_url or NVIDIA_DEFAULT_BASE_URL,
        )
    if provider_name == "openai_compatible":
        return OpenAICompatibleProvider(
            api_key=api_key,
            model=model or "gpt-4o-mini",
            base_url=base_url or OPENAI_DEFAULT_BASE_URL,
        )
    raise ValueError(f"Unsupported LLM provider: {provider_name}")
