def escape_like(term: str) -> str:
    """Escape LIKE/ILIKE metacharacters so user input is matched literally."""
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
