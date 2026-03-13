import httpx
import json
import asyncio
from typing import Optional
from app.core.config import settings


OPENROUTER_BASE = "https://openrouter.ai/api/v1"
GROQ_BASE = "https://api.groq.com/openai/v1"


async def call_model(
    provider: str,
    model_id: str,
    system_prompt: str,
    user_prompt: str,
    api_key: str,
    max_tokens: int = 4096,
) -> dict:
    """Call any model and return parsed JSON output with retries on rate limits."""
    max_retries = 3
    for attempt in range(max_retries):
        try:
            if provider == "openai":
                return await _call_openai(model_id, system_prompt, user_prompt, api_key, max_tokens)
            elif provider == "google":
                return await _call_google(model_id, system_prompt, user_prompt, api_key, max_tokens)
            elif provider == "groq":
                return await _call_openai_compatible(GROQ_BASE, model_id, system_prompt, user_prompt, api_key, max_tokens)
            elif provider == "openrouter":
                return await _call_openrouter(model_id, system_prompt, user_prompt, api_key, max_tokens)
            else:
                return {"error": f"Unknown provider: {provider}"}
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429 and attempt < max_retries - 1:
                wait_time = (attempt + 1) * 2
                await asyncio.sleep(wait_time)
                continue
            return {"error": f"HTTP Error {e.response.status_code}: {e.response.text}"}
        except Exception as e:
            if "429" in str(e) and attempt < max_retries - 1:
                wait_time = (attempt + 1) * 2
                await asyncio.sleep(wait_time)
                continue
            return {"error": str(e)}
    return {"error": "Maximum retries exceeded"}


async def _call_openai(model_id, system_prompt, user_prompt, api_key, max_tokens):
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "max_tokens": max_tokens,
        "temperature": 0.7,
    }
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post("https://api.openai.com/v1/chat/completions", headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        return _parse_json_response(content)


async def _call_google(model_id, system_prompt, user_prompt, api_key, max_tokens):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_id}:generateContent?key={api_key}"
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {"maxOutputTokens": max_tokens, "temperature": 0.7},
    }
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
        content = data["candidates"][0]["content"]["parts"][0]["text"]
        return _parse_json_response(content)


async def _call_openai_compatible(base_url, model_id, system_prompt, user_prompt, api_key, max_tokens):
    headers = {"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"}
    payload = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "max_tokens": max_tokens,
        "temperature": 0.7,
    }
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(f"{base_url}/chat/completions", headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        return _parse_json_response(content)


async def _call_openrouter(model_id, system_prompt, user_prompt, api_key, max_tokens):
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://dataset-studio.local",
        "X-Title": "Dataset Studio",
    }
    payload = {
        "model": model_id,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "max_tokens": max_tokens,
        "temperature": 0.7,
    }
    async with httpx.AsyncClient(timeout=120) as client:
        resp = await client.post(f"{OPENROUTER_BASE}/chat/completions", headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        content = data["choices"][0]["message"]["content"]
        return _parse_json_response(content)


def _parse_json_response(content: str) -> dict:
    """Safely parse JSON from model response, stripping markdown fences."""
    cleaned = content.strip()
    if cleaned.startswith("```"):
        lines = cleaned.split("\n")
        cleaned = "\n".join(lines[1:-1]) if len(lines) > 2 else cleaned
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        # Try to extract JSON object from response
        start = cleaned.find("{")
        end = cleaned.rfind("}") + 1
        if start != -1 and end > start:
            try:
                return json.loads(cleaned[start:end])
            except Exception:
                pass
        return {"error": "Failed to parse JSON response", "raw": content}
