from typing import Any

from pydantic import BaseModel, ConfigDict


class TopicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    description: str | None = None
    sort_order: int


class PatternSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    name: str
    summary: str
    viz_engine_key: str | None = None
    sort_order: int


class PatternDetailOut(PatternSummaryOut):
    when_to_use: str | None = None
    invariant: str | None = None
    expected_complexity: dict[str, Any] | None = None
    template_code: dict[str, Any] | None = None


class SampleTestCaseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    input: Any
    expected_output: Any
    sort_order: int


class ProblemSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    difficulty: str
    estimated_minutes: int | None = None
    viz_engine_key: str | None = None
    topics: list[TopicOut] = []
    patterns: list[PatternSummaryOut] = []
    is_bookmarked: bool = False


class ProblemDetailOut(ProblemSummaryOut):
    statement_md: str
    objectives: list[Any]
    constraints_md: str | None = None
    examples: list[Any]
    starter_code: dict[str, Any]
    function_signature: dict[str, Any] | None = None
    expected_complexity: dict[str, Any]
    hints: list[Any]
    sample_test_cases: list[SampleTestCaseOut] = []


class PathNodeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    position: int
    node_type: str
    title: str
    problem_id: int | None = None
    pattern_id: int | None = None
    prerequisite_node_id: int | None = None


class LearningPathSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    slug: str
    title: str
    description: str | None = None
    level: str


class LearningPathDetailOut(LearningPathSummaryOut):
    nodes: list[PathNodeOut] = []
