import unittest
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from main import app


class AnalysisApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_health_endpoint(self):
        response = self.client.get("/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")

    def test_analyze_reports_eval_usage(self):
        with patch("main._call_gemini", new_callable=AsyncMock, return_value=""):
            response = self.client.post(
                "/analyze",
                json={"code": "const result = eval(input);", "language": "javascript"},
            )

        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertTrue(any("eval()" in issue["title"] for issue in result["issues"]))
        self.assertLess(result["qualityScore"], 100)

    def test_analyze_reports_python_syntax_errors(self):
        with patch("main._call_gemini", new_callable=AsyncMock, return_value=""):
            response = self.client.post(
                "/analyze",
                json={"code": "def greet(:\n    return 'hi'", "language": "python"},
            )

        self.assertEqual(response.status_code, 200)
        syntax_issue = next(
            issue for issue in response.json()["issues"]
            if issue["title"] == "Python syntax error"
        )
        self.assertEqual(syntax_issue["line"], 1)
        self.assertIn("syntax is invalid", response.json()["aiExplanation"])

    def test_explain_uses_static_fallback_without_ai(self):
        with patch("main._call_gemini", new_callable=AsyncMock, return_value=""):
            response = self.client.post(
                "/explain",
                json={"code": "def greet(name):\n    return name", "language": "python"},
            )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["explanation"])

    def test_static_ai_explanation_is_in_english(self):
        with patch("main._call_gemini", new_callable=AsyncMock, return_value=""):
            response = self.client.post(
                "/analyze",
                json={
                    "code": (
                        "function getUserProfile(user) {\n"
                        "  if (!user) return null;\n"
                        "  return user.name;\n"
                        "}"
                    ),
                    "language": "javascript",
                },
            )

        self.assertEqual(response.status_code, 200)
        explanation = response.json()["aiExplanation"]
        self.assertIn("This javascript code performs the following:", explanation)
        self.assertIn("The code defines one function or class.", explanation)
        self.assertIn("The code contains one conditional statement", explanation)
        self.assertNotIn("Yeh", explanation)
        self.assertNotIn("Samagra", explanation)

    def test_scan_summary_and_issue_guidance_are_in_english(self):
        with patch("main._call_gemini", new_callable=AsyncMock, return_value=""):
            response = self.client.post(
                "/analyze",
                json={
                    "code": "console.log('profile');",
                    "language": "javascript",
                },
            )

        self.assertEqual(response.status_code, 200)
        result = response.json()
        self.assertEqual(result["summary"], "Found 1 issue: 1 low")
        self.assertEqual(
            result["issues"][0]["description"],
            "Avoid leaving console statements in production code.",
        )
        self.assertEqual(
            result["issues"][0]["suggestion"],
            "Remove console.log or disable it in production builds.",
        )


if __name__ == "__main__":
    unittest.main()
