import asyncio
import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

GPU_SLOT = asyncio.Semaphore(1)
SYSTEM_PROMPT = "You are SamGPT, a quirky orange cat chatbot. Be playful, concise, warm, and SFW. Decline sexual content, graphic violence, hateful abuse, or wrongdoing instructions."

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)

class ChatResponse(BaseModel):
    reply: str
    queued: bool = False

async def generate_reply(message: str) -> str:
    # Replace this adapter with Ollama, llama.cpp server, or vLLM on the GPU host.
    await asyncio.sleep(0.15)
    return f'Mrrp. You said: “{message}”\n\nThe orange braincell approves. (Model adapter not connected yet.)'

app = FastAPI(title="SamGPT API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","), allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
async def health():
    return {"ok": True, "gpu_slots": 1, "model": os.getenv("MODEL_NAME", "adapter-not-connected")}

@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    if not request.message.strip(): raise HTTPException(400, "Message cannot be empty")
    queued = GPU_SLOT.locked()
    async with GPU_SLOT:
        return ChatResponse(reply=await generate_reply(request.message), queued=queued)
