"""`python -m bilkent_asistan` = `bilkent` (Windows görevleri pencere açmamak için pythonw ile çağırır)."""

from bilkent_asistan.interfaces.cli import app

if __name__ == "__main__":
    app(prog_name="bilkent")
