"""
Redis client for caching, pub/sub, and task queue
Following Suna architecture pattern
"""
import json
from typing import Optional, Any, Dict
import structlog
from redis.asyncio import Redis, ConnectionPool
from redis.exceptions import RedisError

from config import settings

logger = structlog.get_logger()


class RedisClient:
    """Async Redis client wrapper with connection pooling"""
    
    def __init__(self):
        self._pool: Optional[ConnectionPool] = None
        self._client: Optional[Redis] = None
    
    async def connect(self) -> None:
        """Initialize Redis connection pool"""
        try:
            self._pool = ConnectionPool.from_url(
                settings.redis_url,
                decode_responses=True,
                max_connections=50,
            )
            self._client = Redis(connection_pool=self._pool)
            
            # Test connection
            await self._client.ping()
            logger.info("Redis client initialized successfully")
            
        except RedisError as e:
            logger.error("Failed to connect to Redis", error=str(e))
            raise
    
    async def close(self) -> None:
        """Close Redis connection pool"""
        if self._client:
            await self._client.aclose()
            logger.info("Redis client closed")
    
    @property
    def client(self) -> Redis:
        """Get Redis client instance"""
        if not self._client:
            raise RuntimeError("Redis client not initialized. Call connect() first.")
        return self._client
    
    # ----- Key-Value Operations -----
    
    async def get(self, key: str) -> Optional[str]:
        """Get value by key"""
        try:
            return await self.client.get(key)
        except RedisError as e:
            logger.error("Redis GET error", key=key, error=str(e))
            return None
    
    async def set(
        self, 
        key: str, 
        value: str, 
        ex: Optional[int] = None
    ) -> bool:
        """
        Set key-value pair
        
        Args:
            key: Redis key
            value: Value to store
            ex: Expiration time in seconds (optional)
        """
        try:
            await self.client.set(key, value, ex=ex)
            return True
        except RedisError as e:
            logger.error("Redis SET error", key=key, error=str(e))
            return False
    
    async def delete(self, key: str) -> bool:
        """Delete key"""
        try:
            await self.client.delete(key)
            return True
        except RedisError as e:
            logger.error("Redis DELETE error", key=key, error=str(e))
            return False
    
    async def exists(self, key: str) -> bool:
        """Check if key exists"""
        try:
            return bool(await self.client.exists(key))
        except RedisError as e:
            logger.error("Redis EXISTS error", key=key, error=str(e))
            return False
    
    # ----- JSON Operations -----
    
    async def get_json(self, key: str) -> Optional[Dict[str, Any]]:
        """Get JSON value by key"""
        value = await self.get(key)
        if value:
            try:
                return json.loads(value)
            except json.JSONDecodeError as e:
                logger.error("JSON decode error", key=key, error=str(e))
        return None
    
    async def set_json(
        self, 
        key: str, 
        value: Dict[str, Any], 
        ex: Optional[int] = None
    ) -> bool:
        """Set JSON value"""
        try:
            json_str = json.dumps(value)
            return await self.set(key, json_str, ex=ex)
        except (TypeError, json.JSONEncodeError) as e:
            logger.error("JSON encode error", key=key, error=str(e))
            return False
    
    # ----- List Operations (for message queues) -----
    
    async def lpush(self, key: str, *values: str) -> int:
        """Push values to the head of a list"""
        try:
            return await self.client.lpush(key, *values)
        except RedisError as e:
            logger.error("Redis LPUSH error", key=key, error=str(e))
            return 0
    
    async def rpush(self, key: str, *values: str) -> int:
        """Push values to the tail of a list"""
        try:
            return await self.client.rpush(key, *values)
        except RedisError as e:
            logger.error("Redis RPUSH error", key=key, error=str(e))
            return 0
    
    async def lrange(self, key: str, start: int = 0, end: int = -1) -> list:
        """Get a range of elements from a list"""
        try:
            return await self.client.lrange(key, start, end)
        except RedisError as e:
            logger.error("Redis LRANGE error", key=key, error=str(e))
            return []
    
    async def lpop(self, key: str) -> Optional[str]:
        """Pop value from the head of a list"""
        try:
            return await self.client.lpop(key)
        except RedisError as e:
            logger.error("Redis LPOP error", key=key, error=str(e))
            return None
    
    # ----- Pub/Sub Operations (for SSE streaming) -----
    
    async def publish(self, channel: str, message: str) -> int:
        """
        Publish message to a channel
        
        Returns:
            Number of subscribers that received the message
        """
        try:
            return await self.client.publish(channel, message)
        except RedisError as e:
            logger.error("Redis PUBLISH error", channel=channel, error=str(e))
            return 0
    
    async def subscribe(self, *channels: str):
        """
        Subscribe to channels
        
        Returns:
            PubSub object for receiving messages
        """
        pubsub = self.client.pubsub()
        await pubsub.subscribe(*channels)
        return pubsub
    
    # ----- Lock Operations (for idempotency) -----
    
    async def acquire_lock(
        self, 
        lock_key: str, 
        timeout: int = 300,
        blocking: bool = False
    ) -> bool:
        """
        Acquire a distributed lock
        
        Args:
            lock_key: Lock identifier
            timeout: Lock expiration time in seconds
            blocking: Wait for lock if True
        """
        try:
            result = await self.client.set(
                lock_key, 
                "locked", 
                nx=True,  # Only set if not exists
                ex=timeout
            )
            return bool(result)
        except RedisError as e:
            logger.error("Redis LOCK error", lock_key=lock_key, error=str(e))
            return False
    
    async def release_lock(self, lock_key: str) -> bool:
        """Release a distributed lock"""
        return await self.delete(lock_key)


# Global Redis client instance
redis_client = RedisClient()

