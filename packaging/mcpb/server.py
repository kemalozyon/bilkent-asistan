"""Claude Desktop eklentisinin (.mcpb, server.type = "uv") giriş noktası: `bilkent mcp` ile aynı.

Claude Desktop paketi açar, `pyproject.toml`'daki bağımlılıkları uv ile kurar ve bu dosyayı
çalıştırır. Giriş bilgileri burada sorulmaz; kurulum terminalde `uvx bilkent-asistan init` ile yapılır.
"""

from bilkent_asistan.interfaces.cli import app

if __name__ == "__main__":
    app(["mcp"], prog_name="bilkent")
