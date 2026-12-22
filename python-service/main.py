"""
Sentinel IPR Python Code Analysis Service
-----------------------------------------
Yeh FastAPI service static code analysis aur AI-powered explanations
detect karne ke liye hai.

Endpoints:
- GET  /health
- POST /analyze  {code, language} -> {issues, qualityScore, summary, aiExplanation, aiFixSuggestions}
- POST /explain  {code, language} -> {explanation}
- POST /fix  {code, language} -> {fixedCode, explanation}

Supported languages: javascript, python, java

Agar GEMINI_API_KEY available ho, toh real AI (Google Gemini) use hoga.
Nahi toh static regex-based analysis fallback rahega.
"""

import ast
import os
import re
import httpx
from typing import List, Dict, Any, Callable, Optional

from dotenv import load_dotenv
load_dotenv()  # .env file se environment variables load karein (GEMINI_API_KEY etc.)

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Environment variables
# ---------------------------------------------------------------------------
# GEMINI_API_KEY: Google Gemini AI ka secret key. Yeh .env file se load hota hai.
# Agar key na ho, toh AI integration skip ho jayegi aur static analysis use hoga.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")
GEMINI_API_URL = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"

# Shared httpx client for Gemini API calls (reuse connection across requests).
_gemini_client: Optional[httpx.AsyncClient] = None


def _get_gemini_client() -> httpx.AsyncClient:
    """Lazy-init aur reuse karein shared httpx AsyncClient."""
    global _gemini_client
    if _gemini_client is None:
        _gemini_client = httpx.AsyncClient(timeout=30.0)
    return _gemini_client


# ---------------------------------------------------------------------------
# Request / response models
# ---------------------------------------------------------------------------

class AnalyzeRequest(BaseModel):
    code: str = Field(..., description="Analyze karne wala source code")
    language: str = Field(..., description="Code ki language: javascript, python, java")


class Issue(BaseModel):
    type: str
    severity: str
    title: str
    description: str
    line: int
    suggestion: str


class AnalyzeResponse(BaseModel):
    issues: List[Issue]
    qualityScore: int
    summary: str
    aiExplanation: str
    aiFixSuggestions: Optional[List[str]] = None


class ExplainRequest(BaseModel):
    code: str = Field(..., description="Explain karne wala source code")
    language: str = Field(..., description="Code ki language")


class ExplainResponse(BaseModel):
    explanation: str


class FixRequest(BaseModel):
    code: str = Field(..., description="Fix karne wala source code")
    language: str = Field(..., description="Code ki language")


class FixResponse(BaseModel):
    fixedCode: str
    explanation: str


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

app = FastAPI(
    title="Sentinel IPR Python Service",
    description="Static code analysis + AI-powered code explanations and fix suggestions.",
    version="2.0.0",
)


@app.on_event("shutdown")
async def _shutdown_gemini_client():
    """Shared httpx client ko band karein jab service shut down ho."""
    global _gemini_client
    if _gemini_client is not None:
        await _gemini_client.aclose()
        _gemini_client = None


# ---------------------------------------------------------------------------
# Gemini AI helpers
# ---------------------------------------------------------------------------

async def _call_gemini(prompt: str) -> str:
    """
    Google Gemini API call karein aur response wapas karein.
    Agar API key na ho ya error aaye, toh empty string wapas kare.
    """
    if not GEMINI_API_KEY:
        return ""

    try:
        client = _get_gemini_client()
        payload = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt}
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.3,
                "maxOutputTokens": 1000,
            }
        }
        headers = {"Content-Type": "application/json"}
        url = f"{GEMINI_API_URL}?key={GEMINI_API_KEY}"
        response = await client.post(url, json=payload, headers=headers)
        if response.status_code == 200:
            data = response.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts:
                    return parts[0].get("text", "")
        return ""
    except Exception:
        return ""


async def _get_ai_explanation(code: str, language: str) -> str:
    """
   Request an English code explanation from Gemini, with a static fallback.
    """
    prompt = f"""
You are a senior code reviewer. Explain the following {language} code in clear, simple English.

Code:
```{language}
{code}
```

Please:
1. Explain what the code does in 2-3 sentences.
2. Describe the purpose of important functions and classes.
3. Mention any potential issues.

Respond only in English, without Markdown formatting.
"""
    ai_response = await _call_gemini(prompt)
    if ai_response:
        return ai_response.strip()
    return _explain_code_static(code, language.lower())


async def _get_ai_fix_suggestions(code: str, language: str, issues: List[Dict[str, Any]]) -> List[str]:
    """
    Gemini AI se fix suggestions mangwayein detected issues ke liye.
    """
    if not issues:
        return []

    issues_summary = "\n".join([
        f"- Line {i.get('line', '?')}: {i.get('title', '')} ({i.get('severity', '')}) - {i.get('description', '')}"
        for i in issues[:10]
    ])

    prompt = f"""
You are a senior code reviewer. The following {language} code has detected issues. Provide a practical fix for each issue in clear English.

Code:
```{language}
{code}
```

Detected Issues:
{issues_summary}

For each issue, provide a concrete fix with a code snippet and explanation. Respond only in English, without Markdown formatting.
"""
    ai_response = await _call_gemini(prompt)
    if ai_response:
        suggestions = [s.strip() for s in ai_response.split("\n") if s.strip()]
        return suggestions[:10]
    return []


# ---------------------------------------------------------------------------
# Severity weights (quality score ghisane ke liye)
# ---------------------------------------------------------------------------

SEVERITY_WEIGHTS: Dict[str, int] = {
    "critical": 30,
    "high": 20,
    "medium": 10,
    "low": 5,
}

# Jab ek hi severity ke kai issues hon, toh har extra issue ka penalty kam ho jata hai
# taaki 10 low-severity issues ek critical issue ke barabar na hon.
SEVERITY_DIMINISHING_FACTOR: Dict[str, float] = {
    "critical": 1.0,
    "high": 0.75,
    "medium": 0.5,
    "low": 0.25,
}


# ---------------------------------------------------------------------------
# Helpers (static analysis)
# ---------------------------------------------------------------------------

def _lines(code: str) -> List[str]:
    """Code ko lines mein tod dein (1-based line numbers ke liye)."""
    return code.splitlines()


def _find_regex_lines(pattern: re.Pattern, code_lines: List[str]) -> List[int]:
    """Un line numbers wapas karein jahan pattern match hota hai."""
    hits: List[int] = []
    for idx, line in enumerate(code_lines, start=1):
        if pattern.search(line):
            hits.append(idx)
    return hits


# ---------------------------------------------------------------------------
# Common patterns (all languages)
# ---------------------------------------------------------------------------

_PATTERN_EVAL = re.compile(r"\beval\s*\(")
_PATTERN_SECRET = re.compile(
    r"(?i)\b(password|passwd|pwd|api[_-]?key|apikey|secret|access[_-]?token|private[_-]?key)\b\s*[:=]\s*[\"'][^\"']+[\"']"
)
_PATTERN_SQL_KEYWORD = re.compile(r"(?i)\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\b")
_PATTERN_CONSOLE = re.compile(r"\bconsole\.(log|debug|warn|error)\s*\(")
_PATTERN_VAR = re.compile(r"^\s*var\s+\w")


# ---------------------------------------------------------------------------
# Python-specific patterns
# ---------------------------------------------------------------------------

_PATTERN_PY_IMPORT = re.compile(r"^\s*(?:import|from)\s+(\w+)")
_PATTERN_PY_BARE_EXCEPT = re.compile(r"except\s*:\s*(.*)?$")


# ---------------------------------------------------------------------------
# Java-specific patterns
# ---------------------------------------------------------------------------

_PATTERN_JAVA_SYSOUT = re.compile(r"\bSystem\.out\.(println|print)\s*\(")


# ---------------------------------------------------------------------------
# Rule builders (static analysis)
# ---------------------------------------------------------------------------

def _common_issues(code_lines: List[str]) -> List[Issue]:
    """Sab languages ke liye common issues."""
    issues: List[Issue] = []

    for line_no in _find_regex_lines(_PATTERN_EVAL, code_lines):
        issues.append(Issue(
            type="security",
            severity="high",
            title="eval() usage detected",
            description="eval() can execute arbitrary code, creating a significant code-injection risk.",
            line=line_no,
            suggestion="Avoid eval(); use safe parsing methods such as JSON.parse().",
        ))

    for line_no in _find_regex_lines(_PATTERN_SECRET, code_lines):
        issues.append(Issue(
            type="security",
            severity="high",
            title="Hardcoded secret detected",
            description="A password, API key, or secret is hardcoded and may be exposed.",
            line=line_no,
            suggestion="Load secrets from environment variables or a secret manager.",
        ))

    for idx, line in enumerate(code_lines, start=1):
        # SQL keyword ke saath string concatenation (+) check karein —
        # Static analysis conservative hota hai: SQL keyword + '+' ek saath line par
        # hone ka matlab hai ki query string concatenation se bani ho sakti hai,
        # jo SQL injection ka potential risk hai. False positives possible hain
        # lekin security ke liye over-detect under-detect se behtar hai.
        if _PATTERN_SQL_KEYWORD.search(line) and "+" in line:
            issues.append(Issue(
                type="security",
                severity="high",
                title="Possible SQL injection via string concatenation",
                description="Building an SQL query through string concatenation can expose it to injection attacks.",
                line=idx,
                suggestion="Use parameterized queries or prepared statements.",
            ))

    for line_no in _find_regex_lines(_PATTERN_CONSOLE, code_lines):
        issues.append(Issue(
            type="style",
            severity="low",
            title="console.log / debug statement",
            description="Avoid leaving console statements in production code.",
            line=line_no,
            suggestion="Remove console.log or disable it in production builds.",
        ))

    for line_no in _find_regex_lines(_PATTERN_VAR, code_lines):
        issues.append(Issue(
            type="style",
            severity="medium",
            title="var usage detected",
            description="var is function-scoped rather than block-scoped and can lead to bugs.",
            line=line_no,
            suggestion="Use let or const instead of var.",
        ))

    return issues


def _python_issues(code_lines: List[str]) -> List[Issue]:
    """Python-specific issues."""
    issues: List[Issue] = []

    imported: List[tuple[str, int]] = []
    for idx, line in enumerate(code_lines, start=1):
        m = _PATTERN_PY_IMPORT.match(line)
        if m:
            imported.append((m.group(1), idx))

    for name, line_no in imported:
        name_pattern = re.compile(r"\b" + re.escape(name) + r"\b")
        appears_elsewhere = any(
            name_pattern.search(line) and i + 1 != line_no
            for i, line in enumerate(code_lines)
        )
        if not appears_elsewhere:
            issues.append(Issue(
                type="style",
                severity="low",
                title="Unused import",
                description=f"The import `{name}` is not used.",
                line=line_no,
                suggestion=f"Remove the unused import `{name}`.",
            ))

    for line_no in _find_regex_lines(_PATTERN_PY_BARE_EXCEPT, code_lines):
        issues.append(Issue(
            type="style",
            severity="medium",
            title="Bare except clause",
            description="`except:` catches every exception, including KeyboardInterrupt.",
            line=line_no,
            suggestion="Catch a specific exception, such as `except ValueError:`.",
        ))

    return issues


def _javascript_issues(code_lines: List[str]) -> List[Issue]:
    """JavaScript-specific issues."""
    issues: List[Issue] = []

    # Loop ke andar sequential await detect karein — brace depth track karke
    # nested loops, arrow functions aur dynamically constructed loops ko handle karein.
    in_loop = False
    brace_depth = 0
    for idx, line in enumerate(code_lines, start=1):
        stripped = line.strip()
        if re.search(r"\b(for|while|for await)\s*\(", stripped):
            in_loop = True
            brace_depth = stripped.count("{") - stripped.count("}")
            continue
        if in_loop:
            brace_depth += stripped.count("{") - stripped.count("}")
            if re.search(r"\bawait\b", stripped):
                issues.append(Issue(
                    type="performance",
                    severity="medium",
                    title="Sequential await in loop",
                    description="Awaiting sequentially inside a loop can slow down the code.",
                    line=idx,
                    suggestion="Use Promise.all() to run independent operations in parallel.",
                ))
            if brace_depth <= 0:
                in_loop = False
                brace_depth = 0

    return issues


def _java_issues(code_lines: List[str]) -> List[Issue]:
    """Java-specific issues."""
    issues: List[Issue] = []

    for line_no in _find_regex_lines(_PATTERN_JAVA_SYSOUT, code_lines):
        issues.append(Issue(
            type="style",
            severity="low",
            title="System.out.println statement",
            description="Avoid leaving System.out.println statements in production code.",
            line=line_no,
            suggestion="Use a logging framework such as SLF4J or java.util.logging.",
        ))

    return issues


LANGUAGE_RULES: Dict[str, Callable[[List[str]], List[Issue]]] = {
    "python": _python_issues,
    "javascript": _javascript_issues,
    "js": _javascript_issues,
    "java": _java_issues,
}


# ---------------------------------------------------------------------------
# Static explanation (fallback when AI not available)
# ---------------------------------------------------------------------------

def _explain_code_static(code: str, language: str) -> str:
    """Create a deterministic plain-language explanation without AI.

    Count each construct only once per line to avoid double-counting.
    """
    code_lines = _lines(code)
    analyzed_lines: set[int] = set()  # Un lines ka set jo pehle hi count ho chuke hain

    sentences: List[str] = []

    def _count_unique_lines(
        pattern: re.Pattern,
        description_one: str,
        description_many: str,
    ) -> int:
        """Pattern match karne wali unique lines ginni — double-counting se bachne ke liye."""
        matches: List[int] = []
        for idx, line in enumerate(code_lines, start=1):
            if pattern.search(line) and idx not in analyzed_lines:
                analyzed_lines.add(idx)
                matches.append(idx)
        count = len(matches)
        if count == 1:
            sentences.append(description_one)
        elif count > 1:
            sentences.append(description_many.format(count=count))
        return count

    # Detect imports.
    if language == "python":
        for line in code_lines:
            m = re.match(r"^\s*import\s+(\w+)", line)
            if m:
                sentences.append(f"The code imports the `{m.group(1)}` module.")
                break
        else:
            for line in code_lines:
                m2 = re.match(r"^\s*from\s+(\w+)\s+import\s+(.+)", line)
                if m2:
                    sentences.append(f"The code imports `{m2.group(2)}` from `{m2.group(1)}`.")
                    break
    elif language in ("javascript", "js"):
        for line in code_lines:
            if re.search(r"^\s*import\s", line) or re.search(r"^\s*require\s*\(", line):
                sentences.append("The code imports other modules.")
                break
    elif language == "java":
        for line in code_lines:
            if re.match(r"^\s*import\s", line):
                sentences.append("The code imports Java packages.")
                break

    # Count function and class definitions on unique lines.
    _count_unique_lines(
        re.compile(r"\bdef\s+\w+|function\s+\w+|const\s+\w+\s*=\s*\(|=>|\b(class|interface)\s+\w+"),
        "The code defines one function or class.",
        "The code defines {count} functions or classes.",
    )

    # Count loops on unique lines.
    _count_unique_lines(
        re.compile(r"\b(for|while|for await|for of|for in)\s*\("),
        "The code contains one loop that executes repeatedly.",
        "The code contains {count} loops that execute repeatedly.",
    )

    # Count conditionals on unique lines.
    _count_unique_lines(
        re.compile(r"\bif\b|\belif\b|\belse\b|\bswitch\b"),
        "The code contains one conditional statement that makes a decision.",
        "The code contains {count} conditional statements that make decisions.",
    )

    # Count return statements on unique lines.
    _count_unique_lines(
        re.compile(r"\breturn\b"),
        "The code contains one return statement that returns a value.",
        "The code contains {count} return statements that return values.",
    )

    if not sentences:
        return "This code executes a few basic statements. No functions, loops, or classes were found."

    intro = f"This {language} code performs the following:"
    conclusion = "Overall, it is a structured program intended to process input and produce output."
    return " ".join([intro] + sentences + [conclusion])


# ---------------------------------------------------------------------------
# Main analyze function
# ---------------------------------------------------------------------------

async def analyze_code(code: str, language: str) -> AnalyzeResponse:
    """
    Code analyze karein aur issues + quality score + AI explanation wapas karein.

    Flow:
    1. Static analysis se issues detect karein (regex-based).
    2. Quality score calculate karein (100 - penalties).
    3. AI se explanation mangwayein (agar available ho, nahi toh static fallback).
    4. AI se fix suggestions mangwayein (agar issues hon).
    """
    code_lines = _lines(code)
    issues: List[Issue] = []
    python_syntax_error = False

    if language.lower() == "python":
        try:
            ast.parse(code)
        except (SyntaxError, ValueError) as error:
            python_syntax_error = True
            issues.append(Issue(
                type="bug",
                severity="high",
                title="Python syntax error",
                description=getattr(error, "msg", str(error)),
                line=getattr(error, "lineno", None) or 1,
                suggestion="Fix the syntax error before relying on this code.",
            ))

    issues.extend(_common_issues(code_lines))
    rule_fn = LANGUAGE_RULES.get(language.lower())
    if rule_fn:
        issues.extend(rule_fn(code_lines))

    # Penalty calculate karein with diminishing returns — har extra issue ka contribution
    # kam ho jata hai taake 10 low issues ek critical issue ke barabar na hon.
    severity_counts: Dict[str, int] = {}
    for issue in issues:
        severity_counts[issue.severity] = severity_counts.get(issue.severity, 0) + 1

    penalty = 0
    for severity, count in severity_counts.items():
        weight = SEVERITY_WEIGHTS.get(severity, 5)
        # Diminishing factor: pehla issue full weight deta hai, extra issues ka impact kam ho jata hai.
        # Yeh 10 low-severity issues ko ek critical issue ke barabar hone se bachata hai.
        diminishing = SEVERITY_DIMINISHING_FACTOR.get(severity, 0.5)
        if count == 1:
            penalty += weight
        else:
            penalty += weight * (1 + (count - 1) * diminishing)

    quality_score = max(0, 100 - penalty)
    # Quality score integer banayein (Pydantic model requirement)
    quality_score = int(quality_score)

    if not issues:
        summary = "No issues found."
    else:
        counts: Dict[str, int] = {}
        for issue in issues:
            counts[issue.severity] = counts.get(issue.severity, 0) + 1
        parts = [f"{v} {k}" for k, v in counts.items()]
        issue_word = "issue" if len(issues) == 1 else "issues"
        summary = f"Found {len(issues)} {issue_word}: " + ", ".join(parts)

    if python_syntax_error:
        ai_explanation = "Python syntax is invalid; fix the syntax error before relying on an explanation."
    else:
        ai_explanation = await _get_ai_explanation(code, language)

    issues_dict = [issue.model_dump() for issue in issues]
    ai_fix_suggestions = await _get_ai_fix_suggestions(code, language, issues_dict) if issues else None

    return AnalyzeResponse(
        issues=issues,
        qualityScore=quality_score,
        summary=summary,
        aiExplanation=ai_explanation,
        aiFixSuggestions=ai_fix_suggestions,
    )


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health():
    """Service health check."""
    return {"status": "ok", "service": "sentinel-ipr-python-service", "ai_enabled": bool(GEMINI_API_KEY)}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest):
    """Code analyze karein aur issues + quality score + AI explanation return karein."""
    return await analyze_code(req.code, req.language)


@app.post("/explain", response_model=ExplainResponse)
async def explain(req: ExplainRequest):
    """Code ka AI-powered plain-language explanation return karein."""
    explanation = await _get_ai_explanation(req.code, req.language.lower())
    return ExplainResponse(explanation=explanation)


@app.post("/fix", response_model=FixResponse)
async def fix(req: FixRequest):
    """Code ke liye AI-powered fix suggestions return karein."""
    code_lines = _lines(req.code)
    issues: List[Issue] = []
    issues.extend(_common_issues(code_lines))
    rule_fn = LANGUAGE_RULES.get(req.language.lower())
    if rule_fn:
        issues.extend(rule_fn(code_lines))

    ai_fix_suggestions = await _get_ai_fix_suggestions(req.code, req.language, [i.model_dump() for i in issues])

    if ai_fix_suggestions:
        explanation = "\n".join(ai_fix_suggestions)
    else:
        explanation = _explain_code_static(req.code, req.language.lower())

    return FixResponse(
        fixedCode=req.code,
        explanation=explanation,
    )
