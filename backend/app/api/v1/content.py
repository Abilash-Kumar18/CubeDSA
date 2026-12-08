from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.common.errors import ApiException
from app.dependencies import get_current_user, get_optional_user
from app.schemas.content import (
    LearningPathDetailOut,
    LearningPathSummaryOut,
    PatternDetailOut,
    PatternSummaryOut,
    ProblemDetailOut,
    ProblemSummaryOut,
    SampleTestCaseOut,
    TopicOut,
)
from db.models import (
    Bookmark,
    Difficulty,
    LearningPath,
    Pattern,
    Problem,
    TestCase,
    Topic,
    User,
)
from db.session import get_db

router = APIRouter(tags=["content"])


@router.get("/topics", response_model=list[TopicOut])
async def list_topics(db: Annotated[AsyncSession, Depends(get_db)]) -> list[TopicOut]:
    result = await db.execute(select(Topic).order_by(Topic.sort_order, Topic.id))
    return [TopicOut.model_validate(t) for t in result.scalars().all()]


@router.get("/patterns", response_model=list[PatternSummaryOut])
async def list_patterns(db: Annotated[AsyncSession, Depends(get_db)]) -> list[PatternSummaryOut]:
    result = await db.execute(select(Pattern).order_by(Pattern.sort_order, Pattern.id))
    return [PatternSummaryOut.model_validate(p) for p in result.scalars().all()]


@router.get("/patterns/{slug}", response_model=PatternDetailOut)
async def get_pattern(
    slug: str, db: Annotated[AsyncSession, Depends(get_db)]
) -> PatternDetailOut:
    result = await db.execute(select(Pattern).where(Pattern.slug == slug))
    pattern = result.scalar_one_or_none()
    if pattern is None:
        raise ApiException(404, "PATTERN_NOT_FOUND", f"Pattern '{slug}' was not found.")
    return PatternDetailOut.model_validate(pattern)


@router.get("/paths", response_model=list[LearningPathSummaryOut])
async def list_paths(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[LearningPathSummaryOut]:
    result = await db.execute(
        select(LearningPath).where(LearningPath.is_published.is_(True)).order_by(LearningPath.id)
    )
    return [LearningPathSummaryOut.model_validate(p) for p in result.scalars().all()]


@router.get("/paths/{slug}", response_model=LearningPathDetailOut)
async def get_path(
    slug: str, db: Annotated[AsyncSession, Depends(get_db)]
) -> LearningPathDetailOut:
    result = await db.execute(
        select(LearningPath)
        .options(selectinload(LearningPath.nodes))
        .where(LearningPath.slug == slug, LearningPath.is_published.is_(True))
    )
    path = result.scalar_one_or_none()
    if path is None:
        raise ApiException(404, "PATH_NOT_FOUND", f"Learning path '{slug}' was not found.")
    return LearningPathDetailOut.model_validate(path)


@router.get("/problems", response_model=list[ProblemSummaryOut])
async def list_problems(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)],
    q: str | None = Query(default=None, max_length=100),
    topic: str | None = Query(default=None, max_length=60),
    pattern: str | None = Query(default=None, max_length=80),
    difficulty: Difficulty | None = Query(default=None),
) -> list[ProblemSummaryOut]:
    stmt = (
        select(Problem)
        .options(selectinload(Problem.topics), selectinload(Problem.patterns))
        .where(Problem.is_published.is_(True))
        .order_by(Problem.id)
    )

    if q:
        stmt = stmt.where(Problem.title.ilike(f"%{q.strip()}%"))
    if difficulty:
        stmt = stmt.where(Problem.difficulty == difficulty)
    if topic:
        stmt = stmt.where(Problem.topics.any(Topic.slug == topic))
    if pattern:
        stmt = stmt.where(Problem.patterns.any(Pattern.slug == pattern))

    problems = (await db.execute(stmt)).scalars().all()

    bookmarked_ids: set[int] = set()
    if current_user is not None:
        bm_result = await db.execute(
            select(Bookmark.problem_id).where(Bookmark.user_id == current_user.id)
        )
        bookmarked_ids = set(bm_result.scalars().all())

    return [
        ProblemSummaryOut(
            id=p.id,
            slug=p.slug,
            title=p.title,
            difficulty=p.difficulty.value,
            estimated_minutes=p.estimated_minutes,
            viz_engine_key=p.viz_engine_key,
            topics=[TopicOut.model_validate(t) for t in p.topics],
            patterns=[PatternSummaryOut.model_validate(pt) for pt in p.patterns],
            is_bookmarked=p.id in bookmarked_ids,
        )
        for p in problems
    ]


@router.get("/problems/{slug}", response_model=ProblemDetailOut)
async def get_problem(
    slug: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_optional_user)],
) -> ProblemDetailOut:
    result = await db.execute(
        select(Problem)
        .options(selectinload(Problem.topics), selectinload(Problem.patterns))
        .where(Problem.slug == slug, Problem.is_published.is_(True))
    )
    problem = result.scalar_one_or_none()
    if problem is None:
        raise ApiException(404, "PROBLEM_NOT_FOUND", f"Problem '{slug}' was not found.")

    # Security: never query or serialize hidden test cases on learner-facing endpoints.
    sample_tc_result = await db.execute(
        select(TestCase)
        .where(
            TestCase.problem_id == problem.id,
            TestCase.is_sample.is_(True),
            TestCase.is_hidden.is_(False),
        )
        .order_by(TestCase.sort_order, TestCase.id)
    )
    sample_cases = [
        SampleTestCaseOut.model_validate(tc) for tc in sample_tc_result.scalars().all()
    ]

    is_bookmarked = False
    if current_user is not None:
        bm = await db.execute(
            select(Bookmark).where(
                Bookmark.user_id == current_user.id, Bookmark.problem_id == problem.id
            )
        )
        is_bookmarked = bm.scalar_one_or_none() is not None

    return ProblemDetailOut(
        id=problem.id,
        slug=problem.slug,
        title=problem.title,
        difficulty=problem.difficulty.value,
        estimated_minutes=problem.estimated_minutes,
        viz_engine_key=problem.viz_engine_key,
        topics=[TopicOut.model_validate(t) for t in problem.topics],
        patterns=[PatternSummaryOut.model_validate(pt) for pt in problem.patterns],
        is_bookmarked=is_bookmarked,
        statement_md=problem.statement_md,
        objectives=problem.objectives,
        constraints_md=problem.constraints_md,
        examples=problem.examples,
        starter_code=problem.starter_code,
        function_signature=problem.function_signature,
        expected_complexity=problem.expected_complexity,
        hints=problem.hints,
        sample_test_cases=sample_cases,
    )


@router.post("/bookmarks/{problem_id}", status_code=status.HTTP_204_NO_CONTENT)
async def add_bookmark(
    problem_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    prob = (
        await db.execute(
            select(Problem).where(Problem.id == problem_id, Problem.is_published.is_(True))
        )
    ).scalar_one_or_none()
    if prob is None:
        raise ApiException(404, "PROBLEM_NOT_FOUND", "Problem not found.")

    existing = (
        await db.execute(
            select(Bookmark).where(
                Bookmark.user_id == current_user.id, Bookmark.problem_id == problem_id
            )
        )
    ).scalar_one_or_none()
    if existing is None:
        db.add(Bookmark(user_id=current_user.id, problem_id=problem_id))
        await db.commit()


@router.delete("/bookmarks/{problem_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_bookmark(
    problem_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    existing = (
        await db.execute(
            select(Bookmark).where(
                Bookmark.user_id == current_user.id, Bookmark.problem_id == problem_id
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        await db.delete(existing)
        await db.commit()
