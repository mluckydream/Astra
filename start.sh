#!/bin/bash
# Astra AI Startup Script
# 
# Usage:
#   ./start.sh          # Start all services
#   ./start.sh backend  # Start backend only
#   ./start.sh frontend # Start frontend only
#   ./start.sh stop     # Stop all services

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions
print_header() {
    echo -e "${BLUE}=================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}=================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# Check if .env exists
check_env_file() {
    if [ ! -f .env ]; then
        print_error ".env file not found!"
        print_info "Creating from template..."
        cp env.template .env
        print_warning "Please edit .env file and add your API keys"
        print_info "Required: At least one LLM API key (ANTHROPIC_API_KEY, OPENAI_API_KEY, or GEMINI_API_KEY)"
        exit 1
    fi
    
    # Check if at least one LLM API key is configured
    if ! grep -q "ANTHROPIC_API_KEY=sk-" .env && \
       ! grep -q "OPENAI_API_KEY=sk-" .env && \
       ! grep -q "GEMINI_API_KEY=[^$]" .env; then
        print_warning "No LLM API key found in .env"
        print_info "Please configure at least one API key in .env file"
        exit 1
    fi
    
    print_success ".env file configured"
}

# Start backend
start_backend() {
    print_header "Starting Backend Services"
    
    # Check Docker
    if ! command -v docker-compose &> /dev/null; then
        print_error "docker-compose not found. Please install Docker Desktop."
        exit 1
    fi
    
    # Start services
    print_info "Starting Redis and Backend..."
    docker-compose up -d
    
    # Wait for backend to be ready
    print_info "Waiting for backend to be ready..."
    max_attempts=30
    attempt=0
    
    while [ $attempt -lt $max_attempts ]; do
        if curl -s http://localhost:8000/api/health > /dev/null 2>&1; then
            print_success "Backend is ready!"
            break
        fi
        
        attempt=$((attempt + 1))
        echo -n "."
        sleep 1
    done
    
    if [ $attempt -eq $max_attempts ]; then
        print_error "Backend failed to start"
        print_info "Check logs: docker-compose logs backend"
        exit 1
    fi
    
    # Show status
    echo ""
    print_success "Backend Status:"
    curl -s http://localhost:8000/api/health | python3 -m json.tool || true
    echo ""
}

# Start frontend (extension)
start_frontend() {
    print_header "Starting Frontend (Browser Extension)"
    
    # Check if node_modules exists
    if [ ! -d "node_modules" ]; then
        print_info "Installing dependencies..."
        pnpm install
    fi
    
    print_info "Starting development server..."
    print_warning "Press Ctrl+C to stop"
    
    # Start in foreground
    pnpm dev
}

# Stop all services
stop_services() {
    print_header "Stopping All Services"
    
    print_info "Stopping Docker services..."
    docker-compose down
    
    print_success "All services stopped"
}

# Show status
show_status() {
    print_header "Service Status"
    
    # Check backend
    if curl -s http://localhost:8000/api/health > /dev/null 2>&1; then
        print_success "Backend: Running at http://localhost:8000"
        echo "  Health: http://localhost:8000/api/health"
        echo "  API Docs: http://localhost:8000/docs"
    else
        print_error "Backend: Not running"
    fi
    
    # Check Redis
    if docker-compose ps | grep redis | grep Up > /dev/null 2>&1; then
        print_success "Redis: Running"
    else
        print_error "Redis: Not running"
    fi
    
    # Check extension build
    if [ -d "build/chrome-mv3-dev" ]; then
        print_success "Extension: Built (load from chrome://extensions/)"
    else
        print_warning "Extension: Not built (run: pnpm dev)"
    fi
    
    echo ""
    print_info "Quick commands:"
    echo "  Backend logs: docker-compose logs -f backend"
    echo "  Redis logs:   docker-compose logs -f redis"
    echo "  Stop all:     ./start.sh stop"
}

# Main script
main() {
    cd "$(dirname "$0")"
    
    print_header "🚀 Astra AI Startup"
    
    # Check environment
    check_env_file
    
    case "${1:-all}" in
        backend)
            start_backend
            ;;
        frontend)
            start_frontend
            ;;
        stop)
            stop_services
            ;;
        status)
            show_status
            ;;
        all)
            start_backend
            echo ""
            print_info "Backend is running!"
            print_info "Now you can start the frontend with: pnpm dev"
            print_info "Or run in new terminal: ./start.sh frontend"
            echo ""
            show_status
            ;;
        *)
            echo "Usage: $0 {all|backend|frontend|stop|status}"
            echo ""
            echo "Commands:"
            echo "  all       - Start backend and show instructions"
            echo "  backend   - Start backend services (Docker)"
            echo "  frontend  - Start extension development"
            echo "  stop      - Stop all services"
            echo "  status    - Show service status"
            exit 1
            ;;
    esac
}

# Run main
main "$@"

