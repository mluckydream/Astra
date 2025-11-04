"""
Health check endpoints
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import structlog

from config import settings
from core.redis_client import redis_client

logger = structlog.get_logger()
router = APIRouter()


class HealthResponse(BaseModel):
    """Health check response model"""
    status: str
    version: str
    redis: str
    llm_configured: bool


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """
    Health check endpoint
    
    Returns service status and connectivity checks
    """
    redis_status = "connected"
    
    # Check Redis connection
    try:
        await redis_client.client.ping()
    except Exception as e:
        logger.error("Redis health check failed", error=str(e))
        redis_status = "disconnected"
    
    # Check LLM configuration
    llm_configured = settings.validate_llm_config()
    
    return HealthResponse(
        status="healthy" if redis_status == "connected" else "degraded",
        version="0.1.0",
        redis=redis_status,
        llm_configured=llm_configured,
    )


@router.get("/health/ready")
async def readiness_check():
    """
    Readiness check for Kubernetes/Docker
    
    Returns 200 if service is ready to accept traffic
    """
    try:
        await redis_client.client.ping()
        
        if not settings.validate_llm_config():
            raise HTTPException(
                status_code=503,
                detail="No LLM provider configured"
            )
        
        return {"status": "ready"}
    
    except Exception as e:
        logger.error("Readiness check failed", error=str(e))
        raise HTTPException(
            status_code=503,
            detail=f"Service not ready: {str(e)}"
        )


@router.get("/health/live")
async def liveness_check():
    """
    Liveness check for Kubernetes/Docker
    
    Returns 200 if service is alive
    """
    return {"status": "alive"}

