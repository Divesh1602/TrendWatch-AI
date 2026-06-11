import re

# Tracked tech vocabulary. Keys are canonical topic names; values are
# alternative surface forms matched as whole words in titles/summaries.
TECH_TOPICS: dict[str, list[str]] = {
    "python": ["python"],
    "javascript": ["javascript", "js"],
    "typescript": ["typescript", "ts"],
    "react": ["react", "reactjs", "react.js"],
    "nextjs": ["nextjs", "next.js"],
    "vue": ["vue", "vuejs", "vue.js"],
    "svelte": ["svelte", "sveltekit"],
    "angular": ["angular"],
    "nodejs": ["node", "nodejs", "node.js"],
    "deno": ["deno"],
    "bun": ["bun"],
    "rust": ["rust", "rustlang"],
    "go": ["golang"],
    "java": ["java"],
    "kotlin": ["kotlin"],
    "swift": ["swift", "swiftui"],
    "c++": ["c++", "cpp"],
    "zig": ["zig"],
    "ai": ["ai", "artificial intelligence", "genai"],
    "llm": ["llm", "llms", "large language model"],
    "openai": ["openai", "gpt-4", "gpt-5", "chatgpt"],
    "anthropic": ["anthropic", "claude"],
    "gemini": ["gemini"],
    "ollama": ["ollama"],
    "machine-learning": ["machine learning", "deep learning", "neural network"],
    "agents": ["ai agent", "ai agents", "agentic"],
    "rag": ["rag", "retrieval augmented"],
    "kubernetes": ["kubernetes", "k8s"],
    "docker": ["docker", "containers"],
    "aws": ["aws", "amazon web services"],
    "azure": ["azure"],
    "gcp": ["gcp", "google cloud"],
    "serverless": ["serverless", "lambda"],
    "postgres": ["postgres", "postgresql"],
    "sqlite": ["sqlite"],
    "mongodb": ["mongodb", "mongo"],
    "redis": ["redis"],
    "graphql": ["graphql"],
    "fastapi": ["fastapi"],
    "django": ["django"],
    "flask": ["flask"],
    "rails": ["rails", "ruby on rails"],
    "laravel": ["laravel"],
    "tailwind": ["tailwind", "tailwindcss"],
    "wasm": ["wasm", "webassembly"],
    "web3": ["web3", "blockchain", "crypto", "ethereum", "bitcoin"],
    "security": ["security", "vulnerability", "cve", "exploit", "breach"],
    "linux": ["linux"],
    "apple": ["apple", "macos", "ios", "iphone"],
    "google": ["google"],
    "microsoft": ["microsoft", "windows"],
    "meta": ["meta", "facebook"],
    "startups": ["startup", "startups", "yc", "y combinator", "funding round"],
    "devops": ["devops", "ci/cd", "terraform"],
    "vscode": ["vscode", "vs code"],
    "git": ["git", "github", "gitlab"],
}

_PATTERNS = {
    topic: re.compile(
        r"(?<![\w.+#])(" + "|".join(re.escape(a) for a in aliases) + r")(?![\w+])",
        re.IGNORECASE,
    )
    for topic, aliases in TECH_TOPICS.items()
}


def build_pattern(name: str) -> re.Pattern:
    """Whole-word pattern for a user-defined keyword (same rules as built-ins)."""
    return re.compile(r"(?<![\w.+#])(" + re.escape(name) + r")(?![\w+])", re.IGNORECASE)


def extract_topics(text: str, custom: dict[str, re.Pattern] | None = None) -> list[str]:
    found = [topic for topic, pattern in _PATTERNS.items() if pattern.search(text)]
    if custom:
        found += [name for name, pattern in custom.items() if name not in found and pattern.search(text)]
    return found
