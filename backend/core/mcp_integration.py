"""
MCP (Model Context Protocol) Integration
Provides MCP server interface for tool integration
Following Suna/Kortix MCP architecture
"""
import asyncio
from typing import Dict, Any, List, Optional, Callable
import structlog
from enum import Enum

logger = structlog.get_logger()


class MCPTransportType(str, Enum):
    """MCP transport types"""
    STDIO = "stdio"
    SSE = "sse"
    HTTP = "http"


class MCPServer:
    """
    MCP Server wrapper
    
    Represents a Model Context Protocol server that provides tools
    """
    
    def __init__(
        self,
        name: str,
        transport: MCPTransportType,
        config: Dict[str, Any],
        tools: List[Dict[str, Any]],
    ):
        self.name = name
        self.transport = transport
        self.config = config
        self.tools = tools
        self._initialized = False
        
        logger.info("MCP Server created", name=name, transport=transport, tool_count=len(tools))
    
    async def initialize(self):
        """Initialize MCP server connection"""
        if self._initialized:
            return
        
        try:
            # In a full implementation, this would establish connection
            # For now, we just validate configuration
            if not self.tools:
                logger.warning("MCP server has no tools", name=self.name)
            
            self._initialized = True
            logger.info("MCP server initialized", name=self.name)
        
        except Exception as e:
            logger.error("Failed to initialize MCP server", name=self.name, error=str(e))
            raise
    
    async def call_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """
        Call a tool on this MCP server
        
        Args:
            tool_name: Name of the tool
            arguments: Tool arguments
        
        Returns:
            Tool execution result
        """
        if not self._initialized:
            await self.initialize()
        
        # Find tool definition
        tool_def = next((t for t in self.tools if t["function"]["name"] == tool_name), None)
        if not tool_def:
            raise ValueError(f"Tool '{tool_name}' not found on MCP server '{self.name}'")
        
        logger.info("Calling MCP tool", server=self.name, tool=tool_name, args=arguments)
        
        # In a full implementation, this would make the actual MCP call
        # For now, return a placeholder
        return {
            "success": True,
            "server": self.name,
            "tool": tool_name,
            "result": f"Tool {tool_name} executed on {self.name}",
        }
    
    def get_tool_definitions(self) -> List[Dict[str, Any]]:
        """Get all tool definitions from this server"""
        return self.tools


class MCPRegistry:
    """
    Registry for MCP servers
    
    Manages multiple MCP servers and routes tool calls
    """
    
    def __init__(self):
        self.servers: Dict[str, MCPServer] = {}
        self._tool_to_server_map: Dict[str, str] = {}
        
        # Register built-in MCP servers
        self._register_builtin_servers()
        
        logger.info("MCP Registry initialized")
    
    def _register_builtin_servers(self):
        """Register built-in MCP servers"""
        # Playwright MCP server
        playwright_tools = [
            {
                "type": "function",
                "function": {
                    "name": "playwright_navigate",
                    "description": "Navigate to URL with Playwright browser",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "url": {
                                "type": "string",
                                "description": "Target URL"
                            }
                        },
                        "required": ["url"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "playwright_screenshot",
                    "description": "Take screenshot of current page",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "full_page": {
                                "type": "boolean",
                                "description": "Capture full page",
                                "default": False
                            }
                        }
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "playwright_extract",
                    "description": "Extract text from page elements",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "selector": {
                                "type": "string",
                                "description": "CSS selector"
                            }
                        },
                        "required": ["selector"]
                    }
                }
            },
        ]
        
        playwright_server = MCPServer(
            name="playwright-mcp",
            transport=MCPTransportType.STDIO,
            config={
                "command": "npx",
                "args": ["-y", "@modelcontextprotocol/server-playwright"],
            },
            tools=playwright_tools,
        )
        
        self.register_server(playwright_server)
    
    def register_server(self, server: MCPServer):
        """
        Register an MCP server
        
        Args:
            server: MCP server instance
        """
        self.servers[server.name] = server
        
        # Update tool-to-server mapping
        for tool in server.tools:
            tool_name = tool["function"]["name"]
            self._tool_to_server_map[tool_name] = server.name
        
        logger.info("MCP server registered", name=server.name, tool_count=len(server.tools))
    
    def get_server(self, name: str) -> Optional[MCPServer]:
        """Get MCP server by name"""
        return self.servers.get(name)
    
    def get_all_tool_definitions(self) -> List[Dict[str, Any]]:
        """
        Get all tool definitions from all registered servers
        
        Returns:
            List of all tool definitions
        """
        all_tools = []
        for server in self.servers.values():
            all_tools.extend(server.get_tool_definitions())
        return all_tools
    
    async def execute_tool(self, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
        """
        Execute a tool on the appropriate MCP server
        
        Args:
            tool_name: Name of the tool
            arguments: Tool arguments
        
        Returns:
            Tool execution result
        """
        # Find which server has this tool
        server_name = self._tool_to_server_map.get(tool_name)
        if not server_name:
            raise ValueError(f"Tool '{tool_name}' not found in any registered MCP server")
        
        server = self.servers.get(server_name)
        if not server:
            raise ValueError(f"MCP server '{server_name}' not found")
        
        # Execute tool on server
        return await server.call_tool(tool_name, arguments)
    
    def list_servers(self) -> List[str]:
        """List all registered server names"""
        return list(self.servers.keys())
    
    def get_server_info(self, name: str) -> Optional[Dict[str, Any]]:
        """
        Get information about an MCP server
        
        Args:
            name: Server name
        
        Returns:
            Server information
        """
        server = self.servers.get(name)
        if not server:
            return None
        
        return {
            "name": server.name,
            "transport": server.transport,
            "initialized": server._initialized,
            "tool_count": len(server.tools),
            "tools": [t["function"]["name"] for t in server.tools],
        }


# Global MCP registry instance
mcp_registry = MCPRegistry()


# Helper function to add custom MCP server
def register_custom_mcp_server(
    name: str,
    transport: str,
    config: Dict[str, Any],
    tools: List[Dict[str, Any]],
):
    """
    Register a custom MCP server
    
    Args:
        name: Server name
        transport: Transport type (stdio, sse, http)
        config: Server configuration
        tools: Tool definitions
    """
    transport_type = MCPTransportType(transport)
    server = MCPServer(name, transport_type, config, tools)
    mcp_registry.register_server(server)
    logger.info("Custom MCP server registered", name=name)


