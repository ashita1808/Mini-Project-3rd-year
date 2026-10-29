"""
main.py - Top-level runner wrapper for CareBridge AI Backend API.
Delegates to app.main for clean architecture while maintaining backwards compatibility.
"""

from app.main import app

if __name__ == "__main__":
    import uvicorn
    from app.config import settings

    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=settings.DEBUG)
